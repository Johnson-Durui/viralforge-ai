import asyncio
import json
from collections.abc import AsyncIterator
from datetime import UTC, datetime

from app.agents.prompts import build_campaign_system_prompt, build_campaign_user_prompt
from app.agents.registry import get_agent_definition, resolve_agent_key
from app.core.config import get_settings
from app.orchestration.crew import build_crewai_blueprint, get_runtime_status
from app.schemas.campaign import (
    AgentMessage,
    CampaignAsset,
    CampaignCreateRequest,
    CampaignRun,
)
from app.services.store import CampaignStore
from app.services.strategy_engine import AdaptiveStrategyEngine, PipelineStageEvent
from app.services.xai_client import (
    XAIClient,
    XAIClientError,
    extract_json_object,
    extract_output_text,
)

_engine = AdaptiveStrategyEngine()


def build_campaign_run(
    payload: CampaignCreateRequest,
    *,
    store: CampaignStore | None = None,
) -> CampaignRun:
    client = XAIClient()
    if not client.is_configured:
        _, adaptive_run = _engine.execute_pipeline(payload, provider="adaptive-engine")
        adaptive_run.runtime["blueprint"] = build_crewai_blueprint(payload)
        if store is not None:
            store.save(adaptive_run)
        return adaptive_run

    try:
        live_run = build_live_campaign_run(payload, client)
    except XAIClientError as exc:
        _, fallback_run = _engine.execute_pipeline(
            payload,
            provider="adaptive-fallback",
            fallback_reason=str(exc),
        )
        fallback_run.runtime["blueprint"] = build_crewai_blueprint(payload)
        if store is not None:
            store.save(fallback_run)
        return fallback_run

    if store is not None:
        store.save(live_run)
    return live_run


def build_live_campaign_run(payload: CampaignCreateRequest, client: XAIClient) -> CampaignRun:
    raw_response = client.create_response(
        system_prompt=build_campaign_system_prompt(),
        user_prompt=build_campaign_user_prompt(payload),
    )
    parsed = extract_json_object(extract_output_text(raw_response))

    # Build rich structured baseline via Context-Adaptive Strategy Engine,
    # then overlay live LLM outputs so no structured field is ever missing.
    _, baseline = _engine.execute_pipeline(payload, provider="xai-live")
    runtime_status = get_runtime_status()
    blueprint = build_crewai_blueprint(payload)
    settings = get_settings()

    agent_overrides = {
        resolve_agent_key(str(item["key"])): item
        for item in parsed.get("agents", [])
        if isinstance(item, dict) and item.get("key")
    }

    for card in baseline.agents:
        override = agent_overrides.get(card.key)
        if isinstance(override, dict):
            if override.get("status"):
                card.status = str(override["status"])
            if override.get("focus"):
                card.focus = str(override["focus"])

    live_messages = [
        AgentMessage(
            id=f"msg-{index + 1}",
            agent_key=resolve_agent_key(str(message["agent_key"])),
            agent_name=_agent_name_for_key(str(message["agent_key"])),
            stage=str(message.get("stage", "update")),
            content=str(message["content"]),
            timestamp=f"00:{index + 1:02d}",
        )
        for index, message in enumerate(parsed.get("messages", []))
        if isinstance(message, dict) and message.get("agent_key") and message.get("content")
    ]

    live_assets = [
        CampaignAsset(
            id=f"asset-live-{index + 1}",
            title=str(asset["title"]),
            asset_type=str(asset.get("asset_type", "copy")),
            channel=str(asset.get("channel", "general")),
            status=str(asset.get("status", "ready")),
            summary=str(asset["summary"]),
            content=str(asset.get("content", asset["summary"])),
            call_to_action=str(asset.get("call_to_action", "")),
            tags=[str(t) for t in asset.get("tags", []) if isinstance(t, str)],
        )
        for index, asset in enumerate(parsed.get("assets", []))
        if isinstance(asset, dict) and asset.get("title") and asset.get("summary")
    ]

    analytics_raw = parsed.get("analytics")
    if isinstance(analytics_raw, dict):
        if analytics_raw.get("projected_reach"):
            baseline.analytics.projected_reach = str(analytics_raw["projected_reach"])
        if analytics_raw.get("estimated_ctr"):
            baseline.analytics.estimated_ctr = str(analytics_raw["estimated_ctr"])
        if analytics_raw.get("projected_roas"):
            baseline.analytics.projected_roas = str(analytics_raw["projected_roas"])
        if "active_experiments" in analytics_raw:
            baseline.analytics.active_experiments = _coerce_int(
                analytics_raw.get("active_experiments"),
                baseline.analytics.active_experiments,
            )
        if "readiness_score" in analytics_raw:
            baseline.analytics.readiness_score = max(
                0,
                min(
                    100,
                    _coerce_int(
                        analytics_raw.get("readiness_score"),
                        baseline.analytics.readiness_score,
                    ),
                ),
            )

    channel_mix = parsed.get("channel_mix")
    citations = parsed.get("citations")

    baseline.title = str(parsed.get("title") or baseline.title)
    baseline.status = str(parsed.get("status") or "completed")
    if live_messages:
        baseline.messages = live_messages
    if live_assets:
        # Preserve any missing channel studio tabs from baseline so all 6 tabs stay populated
        seen_channels = {a.channel for a in live_assets}
        merged_assets = list(live_assets)
        for base_asset in baseline.assets:
            if base_asset.channel not in seen_channels:
                merged_assets.append(base_asset)
        baseline.assets = merged_assets

    baseline.runtime.update(
        {
            **runtime_status,
            "provider": "xai",
            "mode": "xai-live",
            "model": settings.xai_model,
            "tools": client.build_tools(),
            "blueprint": blueprint,
            "response_id": raw_response.get("id"),
            "strategy_summary": str(
                parsed.get("strategy_summary") or baseline.runtime.get("strategy_summary", "")
            ),
            "channel_mix": (
                [str(ch) for ch in channel_mix]
                if isinstance(channel_mix, list) and channel_mix
                else baseline.runtime.get("channel_mix", [])
            ),
            "citations": citations if isinstance(citations, list) else [],
        }
    )
    return baseline


async def stream_campaign_events(
    payload: CampaignCreateRequest,
    *,
    store: CampaignStore | None = None,
    delay_ms: int = 120,
) -> AsyncIterator[dict[str, str]]:
    """Yield SSE event dicts across all 7 marketing agents and persist the completed run."""
    started_at = datetime.now(UTC).isoformat().replace("+00:00", "Z")
    provider = "xai-live" if get_settings().has_live_xai_key else "adaptive-engine"

    yield {
        "event": "run_started",
        "data": json.dumps(
            {
                "brand_name": payload.brand_name,
                "total_agents": 7,
                "provider": provider,
                "tone": payload.tone,
                "started_at": started_at,
            },
            ensure_ascii=False,
        ),
    }

    final_run: CampaignRun | None = None

    for item in _engine.iter_pipeline(payload, provider="adaptive-engine"):
        if isinstance(item, PipelineStageEvent):
            agent = item.agent
            yield {
                "event": "agent_started",
                "data": json.dumps(
                    {
                        "step": item.step,
                        "total_steps": item.total_steps,
                        "agent_key": agent.key,
                        "agent_name": agent.name,
                        "role": agent.role,
                        "zh_role": agent.zh_role,
                        "focus": agent.focus,
                    },
                    ensure_ascii=False,
                ),
            }

            if delay_ms > 0:
                await asyncio.sleep(delay_ms / 2000.0)

            progress_pct = round((item.step - 0.4) / item.total_steps * 100)
            yield {
                "event": "agent_progress",
                "data": json.dumps(
                    {
                        "step": item.step,
                        "total_steps": item.total_steps,
                        "agent_key": agent.key,
                        "agent_name": agent.name,
                        "progress_pct": progress_pct,
                        "message": item.message.model_dump(mode="json"),
                    },
                    ensure_ascii=False,
                ),
            }

            yield {
                "event": "agent_artifact",
                "data": json.dumps(
                    {
                        "step": item.step,
                        "agent_key": agent.key,
                        "stage": agent.stage,
                        "headline": item.stage_output.headline,
                        "summary": item.stage_output.summary,
                        "deliverables": item.stage_output.deliverables,
                        "assets": [a.model_dump(mode="json") for a in item.new_assets],
                    },
                    ensure_ascii=False,
                ),
            }

            if delay_ms > 0:
                await asyncio.sleep(delay_ms / 2000.0)

            yield {
                "event": "agent_completed",
                "data": json.dumps(
                    {
                        "step": item.step,
                        "total_steps": item.total_steps,
                        "agent_key": agent.key,
                        "agent_name": agent.name,
                        "status": "completed",
                        "duration_ms": item.stage_output.duration_ms,
                        "progress_pct": round(item.step / item.total_steps * 100),
                    },
                    ensure_ascii=False,
                ),
            }
        else:
            final_run = item

    assert final_run is not None

    # If live xAI is configured, enrich the final run before saving (with safe fallback)
    client = XAIClient()
    if client.is_configured:
        try:
            final_run = await asyncio.to_thread(build_live_campaign_run, payload, client)
        except XAIClientError as exc:
            final_run.runtime["provider"] = "adaptive-fallback"
            final_run.runtime["mode"] = "adaptive-fallback"
            final_run.runtime["fallback_reason"] = str(exc)

    final_run.runtime["blueprint"] = build_crewai_blueprint(payload)

    if store is not None:
        store.save(final_run)

    yield {
        "event": "run_completed",
        "data": json.dumps(
            {
                "campaign_id": final_run.campaign_id,
                "status": final_run.status,
                "readiness_score": final_run.analytics.readiness_score,
                "run": final_run.model_dump(mode="json"),
            },
            ensure_ascii=False,
        ),
    }


def _agent_name_for_key(agent_key: str) -> str:
    defn = get_agent_definition(agent_key)
    if defn is not None:
        return defn.name
    return agent_key.replace("_", " ").title()


def _coerce_int(value: object, default: int) -> int:
    try:
        if value is None:
            return default
        if isinstance(value, int | float | str):
            return int(value)
        return default
    except (TypeError, ValueError):
        return default

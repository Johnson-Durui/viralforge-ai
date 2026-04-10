from uuid import uuid4

from app.agents.prompts import build_campaign_system_prompt, build_campaign_user_prompt
from app.agents.registry import AGENT_REGISTRY
from app.core.config import get_settings
from app.orchestration.crew import build_crewai_blueprint, get_runtime_status
from app.schemas.campaign import (
    AgentCard,
    AgentMessage,
    AnalyticsSnapshot,
    CampaignAsset,
    CampaignCreateRequest,
    CampaignRun,
)
from app.services.demo_campaigns import build_demo_campaign_run
from app.services.xai_client import (
    XAIClient,
    XAIClientError,
    extract_json_object,
    extract_output_text,
)


def build_campaign_run(payload: CampaignCreateRequest) -> CampaignRun:
    client = XAIClient()
    if not client.is_configured:
        fallback = build_demo_campaign_run(payload)
        fallback.runtime["provider"] = "demo"
        fallback.runtime["fallback_reason"] = "XAI_API_KEY is not configured."
        return fallback

    try:
        return build_live_campaign_run(payload, client)
    except XAIClientError as exc:
        fallback = build_demo_campaign_run(payload)
        fallback.runtime["provider"] = "demo-fallback"
        fallback.runtime["fallback_reason"] = str(exc)
        return fallback


def build_live_campaign_run(payload: CampaignCreateRequest, client: XAIClient) -> CampaignRun:
    raw_response = client.create_response(
        system_prompt=build_campaign_system_prompt(),
        user_prompt=build_campaign_user_prompt(payload),
    )
    parsed = extract_json_object(extract_output_text(raw_response))
    runtime_status = get_runtime_status()
    blueprint = build_crewai_blueprint(payload)
    settings = get_settings()
    campaign_id = str(uuid4())

    agent_status_by_key = {
        str(item["key"]): item
        for item in parsed.get("agents", [])
        if isinstance(item, dict) and item.get("key")
    }

    messages = [
        AgentMessage(
            id=f"msg-{index + 1}",
            agent_key=str(message["agent_key"]),
            agent_name=_agent_name_for_key(str(message["agent_key"])),
            stage=str(message.get("stage", "update")),
            content=str(message["content"]),
            timestamp=f"20:{10 + index:02d}",
        )
        for index, message in enumerate(parsed.get("messages", []))
        if isinstance(message, dict)
        and message.get("agent_key")
        and message.get("content")
    ]

    assets = [
        CampaignAsset(
            id=f"asset-{index + 1}",
            title=str(asset["title"]),
            asset_type=str(asset["asset_type"]),
            status=str(asset["status"]),
            summary=str(asset["summary"]),
        )
        for index, asset in enumerate(parsed.get("assets", []))
        if isinstance(asset, dict)
        and asset.get("title")
        and asset.get("asset_type")
        and asset.get("status")
        and asset.get("summary")
    ]

    analytics = parsed.get("analytics", {})
    if not isinstance(analytics, dict):
        analytics = {}

    channel_mix = parsed.get("channel_mix", [])
    citations = parsed.get("citations", [])
    demo_fallback = build_demo_campaign_run(payload)

    return CampaignRun(
        campaign_id=campaign_id,
        title=str(parsed.get("title") or f"{payload.brand_name} Live xAI Campaign"),
        status=str(parsed.get("status") or "running"),
        brief=payload,
        runtime={
            **runtime_status,
            "provider": "xai",
            "mode": "xai-live",
            "model": settings.xai_text_model,
            "tools": client.build_tools(),
            "blueprint": blueprint,
            "response_id": raw_response.get("id"),
            "strategy_summary": parsed.get("strategy_summary", ""),
            "channel_mix": channel_mix if isinstance(channel_mix, list) else [],
            "citations": citations if isinstance(citations, list) else [],
        },
        agents=[
            AgentCard(
                key=agent.key,
                name=agent.name,
                role=agent.role,
                status=str(agent_status_by_key.get(agent.key, {}).get("status", "active")),
                goal=agent.goal,
                focus=str(agent_status_by_key.get(agent.key, {}).get("focus", agent.focus)),
                backstory=agent.backstory,
                tools=list(agent.tools),
            )
            for agent in AGENT_REGISTRY
        ],
        messages=messages or demo_fallback.messages,
        assets=assets or demo_fallback.assets,
        analytics=AnalyticsSnapshot(
            projected_reach=str(analytics.get("projected_reach", "1.8M")),
            estimated_ctr=str(analytics.get("estimated_ctr", "4.9%")),
            projected_roas=str(analytics.get("projected_roas", "4.7x")),
            active_experiments=_coerce_int(analytics.get("active_experiments"), 12),
        ),
    )


def _agent_name_for_key(agent_key: str) -> str:
    for agent in AGENT_REGISTRY:
        if agent.key == agent_key:
            return agent.name
    return agent_key.title()


def _coerce_int(value: object, default: int) -> int:
    try:
        if value is None:
            return default
        return int(value)
    except (TypeError, ValueError):
        return default

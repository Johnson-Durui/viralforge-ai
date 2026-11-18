import json
from typing import Any

import httpx
import pytest

from app.schemas.campaign import CampaignCreateRequest
from app.services.campaign_runner import build_campaign_run
from app.services.store import CampaignStore
from app.services.xai_client import (
    XAIClient,
    XAIClientError,
    extract_json_object,
    extract_output_text,
)


def _parse_sse_events(raw_body: str) -> list[tuple[str, dict[str, Any]]]:
    events: list[tuple[str, dict[str, Any]]] = []
    for block in raw_body.replace("\r\n", "\n").split("\n\n"):
        if not block.strip():
            continue
        event_name = "message"
        data_lines: list[str] = []
        for line in block.split("\n"):
            if line.startswith("event:"):
                event_name = line[6:].strip()
            elif line.startswith("data:"):
                data_lines.append(line[5:].strip())
        if data_lines:
            events.append((event_name, json.loads("\n".join(data_lines))))
    return events


def test_campaign_store_crud_lifecycle(isolated_store: CampaignStore) -> None:
    assert isolated_store.list_summaries(include_demo=False) == []

    payload = CampaignCreateRequest(
        brand_name="StoreVerify AI",
        product_summary="自动化多渠道内容生成与归因套件。",
        target_audience="SaaS 增长团队",
        budget_usd=4500,
        channels=["小红书", "X"],
    )
    run = build_campaign_run(payload, store=isolated_store)

    fetched = isolated_store.get(run.campaign_id)
    assert fetched is not None
    assert fetched.campaign_id == run.campaign_id
    assert fetched.brief.brand_name == "StoreVerify AI"

    summaries = isolated_store.list_summaries(include_demo=False)
    assert len(summaries) == 1
    assert summaries[0].campaign_id == run.campaign_id

    assert isolated_store.delete(run.campaign_id) is True
    assert isolated_store.get(run.campaign_id) is None
    assert isolated_store.delete("nonexistent-id") is False


def test_preview_persists_and_exports_markdown_and_json(client: httpx.Client) -> None:
    create_resp = client.post(
        "/api/campaigns/preview",
        json={
            "brand_name": "ExportCraft",
            "product_summary": "一键将播客转换为小红书图文与抖音高光切片的创作者增长平台。",
            "target_audience": "播客主理人、知识付费创作者",
            "budget_usd": 5200,
            "goals": ["首周新增 1000 创作者注册", "冲刺 Product Hunt Top 5"],
            "channels": ["小红书", "抖音", "Product Hunt", "X"],
            "tone": "playful-viral",
        },
    )
    assert create_resp.status_code == 200
    created = create_resp.json()
    campaign_id = created["campaign_id"]

    # Retrieve via GET /api/campaigns and GET /api/campaigns/{id}
    list_resp = client.get("/api/campaigns")
    assert list_resp.status_code == 200
    assert any(item["campaign_id"] == campaign_id for item in list_resp.json())

    detail_resp = client.get(f"/api/campaigns/{campaign_id}")
    assert detail_resp.status_code == 200
    assert detail_resp.json()["title"] == created["title"]

    # Markdown Playbook Export
    md_resp = client.get(f"/api/campaigns/{campaign_id}/export?format=markdown")
    assert md_resp.status_code == 200
    assert "text/markdown" in md_resp.headers["content-type"]
    assert f"{campaign_id}-playbook.md" in md_resp.headers["content-disposition"]
    md_text = md_resp.text
    assert "# ExportCraft" in md_text
    assert "Market Strategist" in md_text
    assert "Hook Architect" in md_text
    assert "Channel Growth Planner" in md_text
    assert "Performance Analyst" in md_text
    assert "$5,200" in md_text

    # JSON Playbook Export
    json_resp = client.get(f"/api/campaigns/{campaign_id}/export?format=json")
    assert json_resp.status_code == 200
    json_body = json_resp.json()
    assert json_body["schema_version"] == "0.2.0"
    assert json_body["campaign_id"] == campaign_id
    assert json_body["playbook"]["brief"]["brand_name"] == "ExportCraft"

    # Missing campaign returns 404; invalid format returns 422
    assert client.get("/api/campaigns/cmp-does-not-exist").status_code == 404
    assert client.get("/api/campaigns/cmp-does-not-exist/export").status_code == 404
    assert client.get(f"/api/campaigns/{campaign_id}/export?format=xml").status_code == 422


def test_sse_stream_emits_ordered_seven_agent_events_and_persists(
    client: httpx.Client,
    isolated_store: CampaignStore,
) -> None:
    response = client.post(
        "/api/campaigns/stream?delay_ms=0",
        json={
            "brand_name": "StreamPulse AI",
            "product_summary": "实时多智能体营销协同流测试产品。",
            "target_audience": "独立开发者、创业团队",
            "budget_usd": 6000,
            "channels": ["X", "小红书", "抖音"],
            "tone": "bold-founder",
        },
    )
    assert response.status_code == 200
    assert "text/event-stream" in response.headers["content-type"]

    parsed_events = _parse_sse_events(response.text)
    event_names = [name for name, _ in parsed_events]

    assert event_names[0] == "run_started"
    assert event_names[-1] == "run_completed"

    started_steps = [data["step"] for name, data in parsed_events if name == "agent_started"]
    completed_steps = [data["step"] for name, data in parsed_events if name == "agent_completed"]
    progress_events = [data for name, data in parsed_events if name == "agent_progress"]
    artifact_events = [data for name, data in parsed_events if name == "agent_artifact"]

    assert started_steps == [1, 2, 3, 4, 5, 6, 7]
    assert completed_steps == [1, 2, 3, 4, 5, 6, 7]
    assert len(progress_events) == 7
    assert len(artifact_events) == 7

    final_payload = parsed_events[-1][1]
    streamed_id = final_payload["campaign_id"]
    assert final_payload["status"] == "completed"
    assert isolated_store.get(streamed_id) is not None


def test_live_provider_overlay_and_error_fallback(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("XAI_API_KEY", "xai-live-unit-test-key")
    from app.core.config import get_settings

    get_settings.cache_clear()

    def _mock_live_response(
        self: XAIClient,
        system_prompt: str,
        user_prompt: str,
    ) -> dict[str, Any]:
        mock_json = {
            "title": "Live xAI Synthesized Launch",
            "status": "completed",
            "strategy_summary": "由实时模型驱动的差异化增长总纲。",
            "channel_mix": ["X", "Product Hunt"],
            "agents": [{"key": "strategist", "status": "completed", "focus": "实时策略聚焦"}],
            "messages": [
                {
                    "agent_key": "strategist",
                    "stage": "strategy",
                    "content": "实时推理节点已完成策略对齐。",
                }
            ],
            "assets": [
                {
                    "title": "Live X Launch Thread",
                    "asset_type": "copy",
                    "channel": "x_thread",
                    "status": "ready",
                    "summary": "实时生成的 7 段式线程。",
                    "content": "1/7 Live thread content...",
                }
            ],
            "analytics": {
                "projected_reach": "920K",
                "estimated_ctr": "5.4%",
                "projected_roas": "5.1x",
                "active_experiments": 4,
                "readiness_score": 95,
            },
        }
        return {"id": "resp-test-123", "choices": [{"message": {"content": json.dumps(mock_json)}}]}

    monkeypatch.setattr(XAIClient, "create_response", _mock_live_response)

    payload = CampaignCreateRequest(
        brand_name="LiveBrand",
        product_summary="实时模型协同验证。",
        target_audience="AI 创业者",
        budget_usd=5000,
    )
    live_run = build_campaign_run(payload)
    assert live_run.title == "Live xAI Synthesized Launch"
    assert live_run.runtime["provider"] == "xai"
    assert live_run.analytics.readiness_score == 95
    assert live_run.budget_plan is not None
    assert len(live_run.assets) >= 6  # Live x_thread + preserved baseline studio tabs

    # Verify graceful fallback when live provider raises XAIClientError
    def _mock_failing_response(
        self: XAIClient, system_prompt: str, user_prompt: str
    ) -> dict[str, Any]:
        raise XAIClientError("Simulated upstream timeout")

    monkeypatch.setattr(XAIClient, "create_response", _mock_failing_response)
    fallback_run = build_campaign_run(payload)
    assert fallback_run.runtime["provider"] == "adaptive-fallback"
    assert "Simulated upstream timeout" in str(fallback_run.runtime["fallback_reason"])

    # Also verify JSON fence extraction helper
    fenced = '```json\n{"ok": true}\n```'
    assert extract_json_object(extract_output_text({"output_text": fenced})) == {"ok": True}


def test_history_endpoint_and_placeholder_api_key_handling(
    client: httpx.Client,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("XAI_API_KEY", "your-xai-key")
    from app.core.config import get_settings

    get_settings.cache_clear()
    assert XAIClient().is_configured is False

    history_resp = client.get("/api/campaigns/history")
    assert history_resp.status_code == 200
    items = history_resp.json()
    assert len(items) >= 2
    assert items[0]["status"] == "completed"

    empty_list_resp = client.get("/api/campaigns?include_demo=false")
    assert empty_list_resp.status_code == 200
    assert empty_list_resp.json() == []

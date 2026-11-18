import httpx

from app.agents.registry import AGENT_REGISTRY


def test_root_meta_is_operational_v020(client: httpx.Client) -> None:
    response = client.get("/")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ready"
    assert body["mode"] == "operational"
    assert body["version"] == "0.2.0"
    assert body["agents_count"] == 7
    assert "sse-realtime-stream" in body["capabilities"]
    assert "markdown-json-playbook-export" in body["capabilities"]


def test_healthcheck_reports_operational(client: httpx.Client) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["service"] == "viralforge-api"
    assert body["version"] == "0.2.0"
    assert body["mode"] == "operational"
    assert body["provider"] == "adaptive-engine"


def test_runtime_status_lists_seven_agent_pipeline(client: httpx.Client) -> None:
    response = client.get("/api/campaigns/runtime")
    assert response.status_code == 200
    body = response.json()
    assert body["available"] is True
    assert body["mode"] == "operational"
    assert body["agents"] == 7
    assert body["pipeline_stages"] == [agent.key for agent in AGENT_REGISTRY]

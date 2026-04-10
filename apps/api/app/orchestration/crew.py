from typing import Any

from app.agents.registry import AGENT_REGISTRY, list_agent_definitions
from app.core.config import get_settings
from app.schemas.campaign import CampaignCreateRequest


def get_runtime_status() -> dict[str, object]:
    settings = get_settings()

    try:
        from crewai import Agent, Crew, Process, Task  # noqa: F401
    except Exception as exc:
        return {
            "available": False,
            "mode": "demo",
            "reason": str(exc),
            "xai_configured": bool(settings.xai_api_key),
            "xai_model": settings.xai_text_model,
        }

    return {
        "available": True,
        "mode": "crewai",
        "agents": len(AGENT_REGISTRY),
        "xai_configured": bool(settings.xai_api_key),
        "xai_model": settings.xai_text_model,
    }


def build_crewai_blueprint(payload: CampaignCreateRequest) -> dict[str, Any]:
    return {
        "campaign_title": f"{payload.brand_name} Growth Campaign",
        "objective": f"Reach {payload.target_audience} with a premium multi-channel narrative.",
        "agent_manifest": list_agent_definitions(),
        "handoff_sequence": [
            "strategist -> researcher",
            "researcher -> copywriter",
            "copywriter -> visual-designer",
            "visual-designer -> distributor",
            "distributor -> analyst",
            "analyst -> optimizer",
        ],
    }

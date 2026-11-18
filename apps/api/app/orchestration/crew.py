from typing import Any

from app.agents.registry import AGENT_REGISTRY, list_agent_definitions
from app.core.config import get_settings
from app.schemas.campaign import CampaignCreateRequest


def get_runtime_status() -> dict[str, object]:
    settings = get_settings()
    crewai_installed = False
    crewai_note = (
        "Optional extra (`pip install -e '.[crew]'`). Core 7-agent pipeline runs natively."
    )

    try:
        import crewai  # type: ignore[import-not-found] # noqa: F401

        crewai_installed = True
        crewai_note = "CrewAI optional extra installed and available."
    except Exception:
        crewai_installed = False

    provider = "xai-live" if settings.has_live_xai_key else "adaptive-engine"

    return {
        "available": True,
        "version": settings.version,
        "mode": "operational",
        "provider": provider,
        "agents": len(AGENT_REGISTRY),
        "pipeline_stages": [agent.key for agent in AGENT_REGISTRY],
        "crewai_extra_installed": crewai_installed,
        "crewai_note": crewai_note,
        "xai_configured": settings.has_live_xai_key,
        "xai_model": settings.xai_model,
    }


def build_crewai_blueprint(payload: CampaignCreateRequest) -> dict[str, Any]:
    handoffs = [
        f"{AGENT_REGISTRY[i].key} -> {AGENT_REGISTRY[i + 1].key}"
        for i in range(len(AGENT_REGISTRY) - 1)
    ]
    return {
        "campaign_title": f"{payload.brand_name} Growth Campaign",
        "objective": (
            f"Engage {payload.target_audience} with a {payload.tone} multi-channel narrative."
        ),
        "agent_manifest": list_agent_definitions(),
        "handoff_sequence": handoffs,
    }

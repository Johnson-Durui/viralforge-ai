from fastapi import APIRouter

from app.orchestration.crew import get_runtime_status
from app.schemas.campaign import CampaignCreateRequest, CampaignRun, CampaignSummary
from app.services.campaign_runner import build_campaign_run
from app.services.demo_campaigns import list_demo_history

router = APIRouter(prefix="/campaigns", tags=["campaigns"])


@router.get("/history", response_model=list[CampaignSummary])
def get_campaign_history() -> list[CampaignSummary]:
    return list_demo_history()


@router.post("/preview", response_model=CampaignRun)
def preview_campaign(payload: CampaignCreateRequest) -> CampaignRun:
    return build_campaign_run(payload)


@router.get("/runtime")
def runtime_status() -> dict[str, object]:
    return get_runtime_status()

from pydantic import BaseModel, Field


class CampaignCreateRequest(BaseModel):
    brand_name: str = Field(..., examples=["ViralForge AI"])
    product_summary: str = Field(
        ...,
        examples=["An autonomous AI marketing crew for growth teams."],
    )
    target_audience: str = Field(
        ...,
        examples=["Indie hackers, startup founders, and lean growth operators."],
    )
    budget_usd: int = Field(..., ge=0, examples=[6000])
    goals: list[str] = Field(default_factory=list)
    channels: list[str] = Field(default_factory=list)


class AgentCard(BaseModel):
    key: str
    name: str
    role: str
    status: str
    goal: str
    focus: str
    backstory: str
    tools: list[str]


class AgentMessage(BaseModel):
    id: str
    agent_key: str
    agent_name: str
    stage: str
    content: str
    timestamp: str


class CampaignAsset(BaseModel):
    id: str
    title: str
    asset_type: str
    status: str
    summary: str
    preview_url: str | None = None


class AnalyticsSnapshot(BaseModel):
    projected_reach: str
    estimated_ctr: str
    projected_roas: str
    active_experiments: int


class CampaignRun(BaseModel):
    campaign_id: str
    title: str
    status: str
    brief: CampaignCreateRequest
    runtime: dict[str, object]
    agents: list[AgentCard]
    messages: list[AgentMessage]
    assets: list[CampaignAsset]
    analytics: AnalyticsSnapshot


class CampaignSummary(BaseModel):
    campaign_id: str
    title: str
    status: str
    created_at: str
    channel_mix: list[str]
    headline_metric: str


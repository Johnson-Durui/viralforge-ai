from typing import Any

from pydantic import BaseModel, Field, model_validator


class CampaignCreateRequest(BaseModel):
    brand_name: str = Field(..., min_length=1, examples=["ViralForge AI"])
    product_summary: str = Field(
        default="An autonomous 7-agent AI marketing engine for high-velocity launches.",
        examples=["An autonomous AI marketing crew for growth teams."],
    )
    target_audience: str = Field(
        default="Indie hackers, startup founders, and lean growth operators.",
        examples=["Indie hackers, startup founders, and lean growth operators."],
    )
    budget_usd: int = Field(default=6000, ge=0, examples=[6000])
    goals: list[str] = Field(default_factory=list)
    channels: list[str] = Field(default_factory=list)
    tone: str = Field(
        default="cinematic-authoritative",
        examples=[
            "cinematic-authoritative",
            "bold-founder",
            "playful-viral",
            "technical-sharp",
            "warm-lifestyle",
        ],
    )
    primary_goal: str = Field(default="product_launch", examples=["product_launch"])

    @model_validator(mode="before")
    @classmethod
    def normalize_aliases(cls, values: Any) -> Any:
        if not isinstance(values, dict):
            return values
        data = dict(values)
        if not data.get("product_summary") and data.get("brief"):
            data["product_summary"] = str(data["brief"])
        if not data.get("target_audience") and data.get("audience"):
            data["target_audience"] = str(data["audience"])
        if "budget_usd" not in data and "budget" in data:
            raw_budget = data["budget"]
            if isinstance(raw_budget, int | float):
                data["budget_usd"] = max(0, int(raw_budget))
            elif isinstance(raw_budget, str):
                digits = "".join(ch for ch in raw_budget if ch.isdigit())
                data["budget_usd"] = int(digits) if digits else 0
        return data


class PositioningThesis(BaseModel):
    category_frame: str
    competitive_wedge: str
    campaign_thesis: str
    elevator_pitch: str
    value_pillars: list[str] = Field(default_factory=list)


class PersonaSegment(BaseModel):
    name: str
    segment_tag: str
    profile: str
    core_pain: str
    desire_trigger: str
    buying_objection: str
    winning_angle: str


class AudiencePsychology(BaseModel):
    psychographic_summary: str
    personas: list[PersonaSegment] = Field(default_factory=list)
    pain_triggers: list[str] = Field(default_factory=list)
    desire_hooks: list[str] = Field(default_factory=list)


class ViralHook(BaseModel):
    id: str
    angle: str
    text: str
    target_channel: str
    curiosity_score: int = Field(..., ge=0, le=100)
    urgency_score: int = Field(..., ge=0, le=100)
    clarity_score: int = Field(..., ge=0, le=100)
    composite_score: float = Field(..., ge=0, le=100)


class CampaignAsset(BaseModel):
    id: str
    title: str
    asset_type: str
    status: str
    summary: str
    preview_url: str | None = None
    channel: str = "general"
    content: str = ""
    call_to_action: str = ""
    tags: list[str] = Field(default_factory=list)
    estimated_engagement: str = ""


class ColorSwatch(BaseModel):
    name: str
    hex: str
    usage: str


class StoryboardFrame(BaseModel):
    scene: int
    window: str
    visual_prompt: str
    camera_motion: str
    voiceover: str


class VisualDirection(BaseModel):
    creative_concept: str
    mood_keywords: list[str] = Field(default_factory=list)
    color_palette: list[ColorSwatch] = Field(default_factory=list)
    hero_image_prompt: str = ""
    storyboard_frames: list[StoryboardFrame] = Field(default_factory=list)


class ChannelBudgetSlice(BaseModel):
    channel: str
    label: str
    percentage: float
    amount_usd: int
    role_in_funnel: str
    expected_kpi: str
    pacing: str


class TimelinePhase(BaseModel):
    phase: str
    window: str
    focus: str
    deliverables: list[str] = Field(default_factory=list)


class BudgetAllocationPlan(BaseModel):
    total_budget_usd: int
    budget_tier: str
    strategy_note: str
    allocations: list[ChannelBudgetSlice] = Field(default_factory=list)
    launch_timeline: list[TimelinePhase] = Field(default_factory=list)


class ABExperiment(BaseModel):
    id: str
    channel: str
    variable: str
    hypothesis: str
    variant_a: str
    variant_b: str
    primary_metric: str
    target_uplift: str


class AnalyticsSnapshot(BaseModel):
    projected_reach: str
    estimated_ctr: str
    projected_roas: str
    active_experiments: int
    projected_impressions_range: str = ""
    estimated_ctr_range: str = ""
    projected_cpa_usd: str = ""
    projected_roas_range: str = ""
    readiness_score: int = Field(default=85, ge=0, le=100)
    risk_flags: list[str] = Field(default_factory=list)
    ab_test_matrix: list[ABExperiment] = Field(default_factory=list)


class AgentCard(BaseModel):
    key: str
    name: str
    role: str
    zh_role: str = ""
    order: int = 1
    status: str
    goal: str
    focus: str
    backstory: str
    tools: list[str]
    duration_ms: int = 0
    headline_output: str = ""


class AgentMessage(BaseModel):
    id: str
    agent_key: str
    agent_name: str
    stage: str
    content: str
    timestamp: str


class AgentStageOutput(BaseModel):
    agent_key: str
    agent_name: str
    role: str
    zh_role: str
    order: int
    status: str
    duration_ms: int
    headline: str
    summary: str
    deliverables: list[str] = Field(default_factory=list)


class CampaignRun(BaseModel):
    campaign_id: str
    created_at: str = ""
    title: str
    status: str
    brief: CampaignCreateRequest
    runtime: dict[str, object]
    agents: list[AgentCard]
    messages: list[AgentMessage]
    assets: list[CampaignAsset]
    positioning: PositioningThesis | None = None
    audience_insights: AudiencePsychology | None = None
    viral_hooks: list[ViralHook] = Field(default_factory=list)
    visual_direction: VisualDirection | None = None
    budget_plan: BudgetAllocationPlan | None = None
    analytics: AnalyticsSnapshot
    agent_outputs: list[AgentStageOutput] = Field(default_factory=list)


class CampaignSummary(BaseModel):
    campaign_id: str
    title: str
    brand_name: str = ""
    status: str
    created_at: str
    budget_usd: int = 0
    tone: str = "cinematic-authoritative"
    readiness_score: int = 85
    channel_mix: list[str]
    headline_metric: str

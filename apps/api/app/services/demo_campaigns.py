from app.schemas.campaign import CampaignCreateRequest, CampaignRun, CampaignSummary
from app.services.strategy_engine import AdaptiveStrategyEngine

_engine = AdaptiveStrategyEngine()


def build_demo_campaign_run(payload: CampaignCreateRequest) -> CampaignRun:
    _, run = _engine.execute_pipeline(payload, provider="adaptive-engine")
    return run


def list_demo_history() -> list[CampaignSummary]:
    return [
        CampaignSummary(
            campaign_id="cmp-showcase-001",
            title="ViralForge AI · Product Hunt 全球首发战役",
            brand_name="ViralForge AI",
            status="completed",
            created_at="2026-04-08T22:10:00Z",
            budget_usd=6000,
            tone="cinematic-authoritative",
            readiness_score=93,
            channel_mix=[
                "Product Hunt",
                "X / Twitter",
                "小红书 (Xiaohongshu)",
                "抖音 / TikTok 短视频",
            ],
            headline_metric="就绪度 93/100 · 预估 ROAS 4.6x",
        ),
        CampaignSummary(
            campaign_id="cmp-showcase-002",
            title="Lumina Note · 创作者增长种草冲刺",
            brand_name="Lumina Note",
            status="completed",
            created_at="2026-04-09T08:35:00Z",
            budget_usd=3500,
            tone="playful-viral",
            readiness_score=89,
            channel_mix=["小红书 (Xiaohongshu)", "抖音 / TikTok 短视频", "Email / Newsletter"],
            headline_metric="就绪度 89/100 · 预估 CTR 4.9%",
        ),
    ]

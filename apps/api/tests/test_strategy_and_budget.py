import pytest

from app.schemas.campaign import CampaignCreateRequest
from app.services.strategy_engine import AdaptiveStrategyEngine


def test_seven_agent_pipeline_populates_all_domain_sections() -> None:
    engine = AdaptiveStrategyEngine()
    payload = CampaignCreateRequest(
        brand_name="NebulaFlow",
        product_summary="专为跨境独立站团队打造的 AI 实时素材归因与预算自动调优系统。",
        target_audience="DTC 品牌主理人、海外投放投手、独立站增长总监",
        budget_usd=8500,
        goals=["提升首月 ROAS 至 4.0x 以上", "打透小红书与 X 行业口碑"],
        channels=["小红书", "抖音", "X", "Product Hunt"],
        tone="cinematic-authoritative",
    )

    events, run = engine.execute_pipeline(payload)

    assert len(events) == 7
    assert len(run.agents) == 7
    assert len(run.agent_outputs) == 7
    assert [ag.key for ag in run.agents] == [
        "market_strategist",
        "audience_psychologist",
        "hook_architect",
        "copywriter",
        "visual_director",
        "channel_growth_planner",
        "performance_analyst",
    ]

    assert run.positioning is not None
    assert "NebulaFlow" in run.positioning.category_frame
    assert len(run.positioning.value_pillars) == 3

    assert run.audience_insights is not None
    assert len(run.audience_insights.personas) == 3
    assert "DTC 品牌主理人" in run.audience_insights.personas[0].name

    assert len(run.viral_hooks) >= 4
    scores = [h.composite_score for h in run.viral_hooks]
    assert scores == sorted(scores, reverse=True)

    channels_generated = {asset.channel for asset in run.assets}
    assert {
        "xiaohongshu",
        "douyin_script",
        "x_thread",
        "product_hunt",
        "landing_hero",
        "visual_storyboard",
    }.issubset(channels_generated)
    for asset in run.assets:
        assert "NebulaFlow" in asset.title
        assert len(asset.content) > 80

    assert run.visual_direction is not None
    assert len(run.visual_direction.color_palette) == 4
    assert len(run.visual_direction.storyboard_frames) == 4


@pytest.mark.parametrize(
    ("budget_usd", "channels", "expected_tier"),
    [
        (0, ["X", "Product Hunt", "YouTube"], "bootstrap-organic"),
        (1999, ["小红书", "抖音", "Email"], "lean-seed"),
        (7777, ["小红书", "抖音", "X", "Product Hunt", "LinkedIn"], "growth-launch"),
        (25000, ["抖音", "小红书", "YouTube", "Instagram"], "scale-blitz"),
    ],
)
def test_budget_allocation_math_is_exact(
    budget_usd: int,
    channels: list[str],
    expected_tier: str,
) -> None:
    engine = AdaptiveStrategyEngine()
    payload = CampaignCreateRequest(
        brand_name="PrecisionBrand",
        product_summary="高精度增长实验与跨平台归因引擎。",
        target_audience="增长负责人、投放经理",
        budget_usd=budget_usd,
        goals=["提升线索转化率"],
        channels=channels,
    )
    _, run = engine.execute_pipeline(payload)

    assert run.budget_plan is not None
    assert run.budget_plan.budget_tier == expected_tier
    assert run.budget_plan.total_budget_usd == budget_usd
    assert len(run.budget_plan.allocations) == len(channels)

    total_allocated_usd = sum(item.amount_usd for item in run.budget_plan.allocations)
    total_pct = round(sum(item.percentage for item in run.budget_plan.allocations), 1)

    assert total_allocated_usd == budget_usd
    assert total_pct == 100.0


def test_tone_and_context_dynamically_change_outputs() -> None:
    engine = AdaptiveStrategyEngine()
    geek_payload = CampaignCreateRequest(
        brand_name="TraceCore SDK",
        product_summary="低延迟微服务链路追踪开源 CLI 与 SDK，零侵入定位性能瓶颈。",
        target_audience="后端架构师、SRE 工程师",
        budget_usd=3000,
        channels=["X", "Product Hunt"],
        tone="technical-sharp",
    )
    viral_payload = CampaignCreateRequest(
        brand_name="蜜桃气泡发光饮",
        product_summary="零糖胶原蛋白晚安微醺果味饮品，熬夜追剧也能拥有透亮好气色。",
        target_audience="Z世代女生、美妆生活博主",
        budget_usd=3000,
        channels=["小红书", "抖音"],
        tone="playful-viral",
    )

    _, geek_run = engine.execute_pipeline(geek_payload)
    _, viral_run = engine.execute_pipeline(viral_payload)

    assert geek_run.positioning is not None and viral_run.positioning is not None
    assert geek_run.positioning.category_frame != viral_run.positioning.category_frame
    assert geek_run.viral_hooks[0].text != viral_run.viral_hooks[0].text

    assert geek_run.visual_direction is not None and viral_run.visual_direction is not None
    assert (
        geek_run.visual_direction.color_palette[1].hex
        != viral_run.visual_direction.color_palette[1].hex
    )


def test_kpi_risk_flags_and_request_aliases() -> None:
    engine = AdaptiveStrategyEngine()
    payload = CampaignCreateRequest.model_validate(
        {
            "brand_name": "LeanApp",
            "brief": "极简效率工具",
            "audience": "自由职业者",
            "budget": "$1,200 USD",
            "channels": ["小红书", "抖音", "X", "LinkedIn", "YouTube"],
        }
    )
    assert payload.budget_usd == 1200
    assert payload.product_summary == "极简效率工具"
    assert payload.target_audience == "自由职业者"

    _, run = engine.execute_pipeline(payload)
    assert 55 <= run.analytics.readiness_score <= 98
    assert len(run.analytics.ab_test_matrix) == 4
    assert any("渠道分散风险" in flag for flag in run.analytics.risk_flags)

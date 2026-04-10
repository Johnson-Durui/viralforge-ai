from uuid import uuid4

from app.agents.registry import AGENT_REGISTRY
from app.orchestration.crew import build_crewai_blueprint, get_runtime_status
from app.schemas.campaign import (
    AgentCard,
    AgentMessage,
    AnalyticsSnapshot,
    CampaignAsset,
    CampaignCreateRequest,
    CampaignRun,
    CampaignSummary,
)


def build_demo_campaign_run(payload: CampaignCreateRequest) -> CampaignRun:
    runtime = get_runtime_status()
    blueprint = build_crewai_blueprint(payload)
    campaign_id = str(uuid4())

    return CampaignRun(
        campaign_id=campaign_id,
        title=f"{payload.brand_name} 发布指挥序列",
        status="running",
        brief=payload,
        runtime={**runtime, "blueprint": blueprint},
        agents=[
            AgentCard(
                key=agent.key,
                name=agent.name,
                role=agent.role,
                status="active",
                goal=agent.goal,
                focus=agent.focus,
                backstory=agent.backstory,
                tools=list(agent.tools),
            )
            for agent in AGENT_REGISTRY
        ],
        messages=[
            AgentMessage(
                id="msg-strategy",
                agent_key="strategist",
                agent_name="Nova",
                stage="strategy",
                content=(
                    f"这次活动会围绕“{payload.brand_name} 是一个电影级营销指挥中心”来展开，"
                    "让用户在看功能前先感受到产品的高级感。"
                ),
                timestamp="19:42",
            ),
            AgentMessage(
                id="msg-research",
                agent_key="researcher",
                agent_name="Echo",
                stage="research",
                content=(
                    "创始人社区更偏好有视觉证明、能体现公开构建过程的表达，"
                    "相比之下，泛泛的“AI 自动化”叙事吸引力更弱。"
                ),
                timestamp="19:45",
            ),
            AgentMessage(
                id="msg-copy",
                agent_key="copywriter",
                agent_name="Lyra",
                stage="copy",
                content=(
                    "正在起草一条从营销失控到团队协同掌控的发布线程，并把预算输入作为明确钩子放进去。"
                ),
                timestamp="19:47",
            ),
            AgentMessage(
                id="msg-analytics",
                agent_key="analyst",
                agent_name="Pulse",
                stage="analysis",
                content=(
                    "如果先展示社交证明和团队协作画面，再讲功能细节，整体触达预期会更高。"
                ),
                timestamp="19:54",
            ),
        ],
        assets=[
            CampaignAsset(
                id="asset-thread",
                title="发布线程蓝图",
                asset_type="copy",
                status="ready",
                summary="包含钩子推进、可信证明和 waitlist CTA 的 7 段式 X 发布线程。",
            ),
            CampaignAsset(
                id="asset-hero-video",
                title="首页动效提示词",
                asset_type="video",
                status="rendering",
                summary="用于首页和预热视频的短循环电影级看板揭示镜头。",
            ),
            CampaignAsset(
                id="asset-social-card",
                title="实时团队社交卡片",
                asset_type="image",
                status="queued",
                summary="用深色玻璃风格展示智能体协作和效果预测的社交传播卡片。",
            ),
        ],
        analytics=AnalyticsSnapshot(
            projected_reach="1.8M",
            estimated_ctr="4.9%",
            projected_roas="4.7x",
            active_experiments=12,
        ),
    )


def list_demo_history() -> list[CampaignSummary]:
    return [
        CampaignSummary(
            campaign_id="cmp-demo-001",
            title="ViralForge AI 创始人发布场",
            status="completed",
            created_at="2026-04-08T22:10:00Z",
            channel_mix=["X", "LinkedIn", "Email"],
            headline_metric="14.2% 等候名单转化率",
        ),
        CampaignSummary(
            campaign_id="cmp-demo-002",
            title="AI 创作者增长冲刺",
            status="optimizing",
            created_at="2026-04-09T08:35:00Z",
            channel_mix=["TikTok", "Instagram", "X"],
            headline_metric="3.8x 预计 ROAS",
        ),
    ]

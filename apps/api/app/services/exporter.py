from datetime import UTC, datetime

from app.schemas.campaign import CampaignRun


def export_campaign_markdown(run: CampaignRun) -> str:
    """Render an executive-grade Markdown Campaign Playbook from a CampaignRun."""
    lines: list[str] = []
    provider = str(run.runtime.get("provider", "adaptive-engine"))
    tone_label = str(run.runtime.get("tone_label", run.brief.tone))

    lines.append(f"# {run.title}")
    lines.append("")
    lines.append("> **ViralForge AI v0.2.0 Executive Campaign Playbook**")
    lines.append(f"> - **Campaign ID**: `{run.campaign_id}`")
    lines.append(f"> - **Created At**: `{run.created_at or 'N/A'}`")
    lines.append(f"> - **Engine Mode**: `{provider}`")
    lines.append(f"> - **Brand Tone**: {tone_label} (`{run.brief.tone}`)")
    lines.append(f"> - **Total Budget**: ${run.brief.budget_usd:,} USD")
    lines.append(f"> - **Campaign Readiness Score**: **{run.analytics.readiness_score} / 100**")
    lines.append("")

    # Brief
    lines.append("## 0. 战役简报 (Campaign Brief)")
    lines.append("")
    lines.append(f"- **品牌 / 产品名**: {run.brief.brand_name}")
    lines.append(f"- **产品核心简述**: {run.brief.product_summary}")
    lines.append(f"- **目标受众人群**: {run.brief.target_audience}")
    lines.append(f"- **启动预算**: ${run.brief.budget_usd:,} USD")
    if run.brief.goals:
        lines.append(f"- **核心目标**: {' / '.join(run.brief.goals)}")
    if run.brief.channels:
        lines.append(f"- **优选渠道**: {' / '.join(run.brief.channels)}")
    lines.append("")

    # 1. Positioning
    if run.positioning:
        pos = run.positioning
        lines.append("## 1. 市场定位与破局主张 (Market Strategist)")
        lines.append("")
        lines.append(f"- **品类锚点**: {pos.category_frame}")
        lines.append(f"- **差异化竞争楔子**: {pos.competitive_wedge}")
        lines.append(f"- **战役总纲**: {pos.campaign_thesis}")
        lines.append(f"- **30秒电梯演讲**: {pos.elevator_pitch}")
        lines.append("")
        lines.append("### 三大价值支柱")
        for pillar in pos.value_pillars:
            lines.append(f"- {pillar}")
        lines.append("")

    # 2. Audience Psychology
    if run.audience_insights:
        psy = run.audience_insights
        lines.append("## 2. 受众心理与核心画像 (Audience Psychologist)")
        lines.append("")
        lines.append(f"{psy.psychographic_summary}")
        lines.append("")
        for persona in psy.personas:
            lines.append(f"### {persona.name} (`{persona.segment_tag}`)")
            lines.append(f"- **人群特征**: {persona.profile}")
            lines.append(f"- **核心痛点**: {persona.core_pain}")
            lines.append(f"- **渴望触发器**: {persona.desire_trigger}")
            lines.append(f"- **购买顾虑**: {persona.buying_objection}")
            lines.append(f"- **制胜切角**: {persona.winning_angle}")
            lines.append("")

    # 3. Viral Hooks
    if run.viral_hooks:
        lines.append("## 3. 高转化病毒钩子矩阵 (Hook Architect)")
        lines.append("")
        lines.append(
            "| 排名 | 切角类型 | 适配阵地 | 好奇心 | 紧迫感 | 清晰度 | 综合分 | 钩子文案 |"
        )
        lines.append("| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :--- |")
        for idx, hook in enumerate(run.viral_hooks, start=1):
            escaped_text = hook.text.replace("|", "\\|")
            lines.append(
                f"| #{idx} | {hook.angle} | {hook.target_channel} | "
                f"{hook.curiosity_score} | {hook.urgency_score} | {hook.clarity_score} | "
                f"**{hook.composite_score}** | {escaped_text} |"
            )
        lines.append("")

    # 4. Multi-Channel Copy Assets
    lines.append("## 4. 全渠道原生内容资产 (Copywriter & Visual Studio)")
    lines.append("")
    for asset in run.assets:
        lines.append(f"### {asset.title} (`{asset.channel}`)")
        lines.append(f"- **摘要**: {asset.summary}")
        if asset.estimated_engagement:
            lines.append(f"- **预期表现**: {asset.estimated_engagement}")
        if asset.call_to_action:
            lines.append(f"- **核心 CTA**: {asset.call_to_action}")
        if asset.tags:
            lines.append(f"- **推荐标签**: {' '.join(asset.tags)}")
        lines.append("")
        if asset.content:
            lines.append("```text")
            lines.append(asset.content)
            lines.append("```")
            lines.append("")

    # 5. Visual Direction
    if run.visual_direction:
        vis = run.visual_direction
        lines.append("## 5. 视觉导演规范与动态分镜 (Visual Director)")
        lines.append("")
        lines.append(f"- **创意母体**: {vis.creative_concept}")
        lines.append(f"- **情绪关键词**: {' / '.join(vis.mood_keywords)}")
        lines.append("")
        lines.append("### 品牌色彩系统")
        lines.append("| 色板名称 | Hex | 应用场景 |")
        lines.append("| :--- | :--- | :--- |")
        for swatch in vis.color_palette:
            lines.append(f"| {swatch.name} | `{swatch.hex}` | {swatch.usage} |")
        lines.append("")
        if vis.hero_image_prompt:
            lines.append("### 主视觉 AI 生成提示词 (Hero Prompt)")
            lines.append(f"`{vis.hero_image_prompt}`")
            lines.append("")

    # 6. Budget Plan
    if run.budget_plan:
        plan = run.budget_plan
        lines.append("## 6. 渠道预算精算与上线排期 (Channel Growth Planner)")
        lines.append("")
        lines.append(f"> {plan.strategy_note}")
        lines.append("")
        lines.append("| 渠道阵地 | 配比 | 预算金额 (USD) | 漏斗角色 | 核心考核 KPI | 投放节奏 |")
        lines.append("| :--- | :---: | :---: | :--- | :--- | :--- |")
        for item in plan.allocations:
            lines.append(
                f"| {item.label} | {item.percentage:.1f}% | ${item.amount_usd:,} | "
                f"{item.role_in_funnel} | {item.expected_kpi} | {item.pacing} |"
            )
        lines.append("")
        lines.append("### 三阶段推进时间表")
        for phase in plan.launch_timeline:
            lines.append(f"- **{phase.phase} ({phase.window})** — {phase.focus}")
            for deliverable in phase.deliverables:
                lines.append(f"  - {deliverable}")
        lines.append("")

    # 7. Performance Analytics & A/B Matrix
    ana = run.analytics
    lines.append("## 7. 效果预测、风险预警与 A/B 实验矩阵 (Performance Analyst)")
    lines.append("")
    lines.append(f"- **Campaign Readiness Score**: **{ana.readiness_score} / 100**")
    impr_range = ana.projected_impressions_range or ana.projected_reach
    ctr_range = ana.estimated_ctr_range or ana.estimated_ctr
    roas_range = ana.projected_roas_range or ana.projected_roas
    lines.append(f"- **预计总触达 / 曝光区间**: {ana.projected_reach} ({impr_range})")
    lines.append(f"- **预估点击率 (CTR)**: {ana.estimated_ctr} ({ctr_range})")
    lines.append(f"- **预估转化单价 (CPA)**: {ana.projected_cpa_usd or 'N/A'}")
    lines.append(f"- **预估投资回报率 (ROAS)**: {ana.projected_roas} ({roas_range})")
    lines.append("")

    if ana.risk_flags:
        lines.append("### 关键风险诊断")
        for flag in ana.risk_flags:
            lines.append(f"- ⚠️ {flag}")
        lines.append("")

    if ana.ab_test_matrix:
        lines.append("### A/B 增长实验矩阵")
        lines.append("| 实验 ID | 渠道 | 测试变量 | A 组方案 | B 组方案 | 核心指标 | 目标提升 |")
        lines.append("| :--- | :--- | :--- | :--- | :--- | :--- | :---: |")
        for exp in ana.ab_test_matrix:
            lines.append(
                f"| `{exp.id}` | {exp.channel} | {exp.variable} | "
                f"{exp.variant_a} | {exp.variant_b} | "
                f"{exp.primary_metric} | **{exp.target_uplift}** |"
            )
        lines.append("")

    return "\n".join(lines).strip() + "\n"


def export_campaign_json(run: CampaignRun) -> dict[str, object]:
    return {
        "schema_version": "0.2.0",
        "exported_at": datetime.now(UTC).isoformat().replace("+00:00", "Z"),
        "campaign_id": run.campaign_id,
        "title": run.title,
        "readiness_score": run.analytics.readiness_score,
        "playbook": run.model_dump(mode="json"),
    }

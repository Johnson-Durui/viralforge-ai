from __future__ import annotations

import re
from collections.abc import Iterator
from dataclasses import dataclass
from datetime import UTC, datetime
from uuid import uuid4

from app.agents.registry import AGENT_REGISTRY, AgentDefinition
from app.core.config import get_settings
from app.schemas.campaign import (
    ABExperiment,
    AgentCard,
    AgentMessage,
    AgentStageOutput,
    AnalyticsSnapshot,
    AudiencePsychology,
    BudgetAllocationPlan,
    CampaignAsset,
    CampaignCreateRequest,
    CampaignRun,
    ChannelBudgetSlice,
    ColorSwatch,
    PersonaSegment,
    PositioningThesis,
    StoryboardFrame,
    TimelinePhase,
    ViralHook,
    VisualDirection,
)


@dataclass(frozen=True)
class ToneProfile:
    key: str
    zh_label: str
    en_label: str
    hook_prefix: str
    voice_descriptor: str
    cta_verb: str
    curiosity_bias: int
    urgency_bias: int
    clarity_bias: int
    palette: tuple[tuple[str, str, str], ...]
    mood_keywords: tuple[str, ...]


TONE_PROFILES: dict[str, ToneProfile] = {
    "cinematic-authoritative": ToneProfile(
        key="cinematic-authoritative",
        zh_label="电影级权威指挥感",
        en_label="Cinematic Authoritative",
        hook_prefix="别再用零散工具拼凑增长：",
        voice_descriptor="高对比度品类权威感、玻璃驾驶舱视觉叙事、数据与掌控力并重",
        cta_verb="立即开启实时指挥舱",
        curiosity_bias=88,
        urgency_bias=84,
        clarity_bias=92,
        palette=(
            ("Obsidian Cockpit", "#050816", "深色主背景与沉浸底板"),
            ("Signal Cyan", "#67E8F9", "高优实时信号与核心高亮"),
            ("Solar Amber", "#FFD166", "ROI 与关键收益锚点"),
            ("Pulse Coral", "#FF7B72", "行动召唤与紧迫感提示"),
        ),
        mood_keywords=("深空玻璃拟态", "实时指挥中心", "高精度数据流", "大厂首发质感"),
    ),
    "bold-founder": ToneProfile(
        key="bold-founder",
        zh_label="犀利创始人直言",
        en_label="Bold Founder Manifesto",
        hook_prefix="说句得罪同行的大实话：",
        voice_descriptor="反套路公开构建（Build in Public）、直击行业假大空、真实数字背书",
        cta_verb="加入首批创始人内测",
        curiosity_bias=92,
        urgency_bias=89,
        clarity_bias=88,
        palette=(
            ("Carbon Slate", "#090D16", "极简叙事底色"),
            ("Founder Flame", "#FF6B4A", "观点锋芒与核心转化按钮"),
            ("Electric Lime", "#A3E635", "增长曲线与正反馈信号"),
            ("Pure Chalk", "#F8FAFC", "高可读长文排版"),
        ),
        mood_keywords=("公开构建", "创始人手记", "反臃肿宣言", "高密度干货"),
    ),
    "playful-viral": ToneProfile(
        key="playful-viral",
        zh_label="高网感破圈种草",
        en_label="Playful Viral Seeding",
        hook_prefix="救命！原来真的有人把这件事做成了自动挡：",
        voice_descriptor="强情绪共鸣、口语化反转钩子、高评论互动诱饵与社交货币属性",
        cta_verb="评论区扣“求链接”领同款方案",
        curiosity_bias=95,
        urgency_bias=86,
        clarity_bias=85,
        palette=(
            ("Midnight Pop", "#0F1026", "高饱和对比舞台底色"),
            ("Neon Rose", "#FB7185", "情绪爆点与点赞视觉引导"),
            ("Cyber Mint", "#34D399", "反差爽感与解决方案高亮"),
            ("Lemon Spark", "#FACC15", "前三秒字幕暴击字色"),
        ),
        mood_keywords=("黄金3秒反转", "高赞神评感", "截图社交货币", "多巴胺微光"),
    ),
    "technical-sharp": ToneProfile(
        key="technical-sharp",
        zh_label="硬核极客工程风",
        en_label="Technical & Quantitative",
        hook_prefix="拆解底层工作流后，我们砍掉了 78% 的无效动作：",
        voice_descriptor="架构透明、指标可验证、零废话工程美学、面向技术与增长极客",
        cta_verb="查看完整架构与实测基准",
        curiosity_bias=83,
        urgency_bias=80,
        clarity_bias=96,
        palette=(
            ("Terminal Void", "#030712", "低噪终端深色画布"),
            ("Matrix Emerald", "#10B981", "通过态与性能提升指标"),
            ("Ice Blue", "#38BDF8", "管线拓扑与节点连线"),
            ("Steel Mist", "#94A3B8", "技术参数与二级注释"),
        ),
        mood_keywords=("低延迟拓扑", "可观测性面板", "硬核基准测试", "极简工程美学"),
    ),
    "warm-lifestyle": ToneProfile(
        key="warm-lifestyle",
        zh_label="真实温度感种草",
        en_label="Warm Empathetic Lifestyle",
        hook_prefix="把焦虑留给过去，这才是团队真正需要的从容节奏：",
        voice_descriptor="真实场景代入、克制不贩卖焦虑、长期主义信任感与审美共鸣",
        cta_verb="领取你的专属温和增长手册",
        curiosity_bias=84,
        urgency_bias=77,
        clarity_bias=91,
        palette=(
            ("Warm Espresso", "#14110F", "温润暗调画布"),
            ("Champagne Gold", "#FCD34D", "品质感主视觉点缀"),
            ("Terracotta Blush", "#FDBA74", "人文故事卡片高光"),
            ("Sage Glow", "#6EE7B7", "安心感与可持续增长标签"),
        ),
        mood_keywords=("松弛感生产力", "真实用户故事", "高信任口碑", "杂志级排版"),
    ),
}


@dataclass(frozen=True)
class ChannelSpec:
    slug: str
    label: str
    cpm_usd: float
    base_ctr_pct: float
    conv_rate_pct: float
    funnel_role: str
    kpi_label: str
    default_weight: float


CHANNEL_CATALOG: dict[str, ChannelSpec] = {
    "xiaohongshu": ChannelSpec(
        slug="xiaohongshu",
        label="小红书 (Xiaohongshu)",
        cpm_usd=9.5,
        base_ctr_pct=4.8,
        conv_rate_pct=3.6,
        funnel_role="高意向搜索卡位 + 痛点场景种草沉淀",
        kpi_label="笔记收藏率 > 8.5% / 搜索长尾进店",
        default_weight=0.26,
    ),
    "douyin": ChannelSpec(
        slug="douyin",
        label="抖音 / TikTok 短视频",
        cpm_usd=7.2,
        base_ctr_pct=3.9,
        conv_rate_pct=2.4,
        funnel_role="黄金3秒破圈拉新 + 算法兴趣推荐放量",
        kpi_label="3秒完播率 > 46% / 组件点击率",
        default_weight=0.25,
    ),
    "x": ChannelSpec(
        slug="x",
        label="X / Twitter",
        cpm_usd=11.0,
        base_ctr_pct=4.4,
        conv_rate_pct=3.9,
        funnel_role="创始人叙事发酵 + 科技圈意见领袖转发裂变",
        kpi_label="Thread 展开率 > 12% / 主页外链点击",
        default_weight=0.20,
    ),
    "product_hunt": ChannelSpec(
        slug="product_hunt",
        label="Product Hunt",
        cpm_usd=6.0,
        base_ctr_pct=6.4,
        conv_rate_pct=7.2,
        funnel_role="首发冲榜背书 + 全球早期尝鲜者高转化获客",
        kpi_label="当日 Top 3 排名 / 首周注册转化率 > 11%",
        default_weight=0.16,
    ),
    "linkedin": ChannelSpec(
        slug="linkedin",
        label="LinkedIn",
        cpm_usd=18.5,
        base_ctr_pct=2.9,
        conv_rate_pct=4.8,
        funnel_role="B2B 决策者建立信任 + 高客单线索捕获",
        kpi_label="决策层互动率 / Demo 预约单价",
        default_weight=0.15,
    ),
    "email": ChannelSpec(
        slug="email",
        label="Email / Newsletter",
        cpm_usd=4.5,
        base_ctr_pct=7.1,
        conv_rate_pct=6.5,
        funnel_role="Waitlist 激活与高留存私域成交闭环",
        kpi_label="打开率 > 42% / 序列激活转化率",
        default_weight=0.12,
    ),
    "youtube": ChannelSpec(
        slug="youtube",
        label="YouTube / 深度评测",
        cpm_usd=14.0,
        base_ctr_pct=3.5,
        conv_rate_pct=4.5,
        funnel_role="中长视频深度拆解 + 高信任长尾转化",
        kpi_label="平均观看时长 > 4:20 / 描述栏专属链接转化",
        default_weight=0.15,
    ),
    "instagram": ChannelSpec(
        slug="instagram",
        label="Instagram Reels & Carousel",
        cpm_usd=10.5,
        base_ctr_pct=3.8,
        conv_rate_pct=2.9,
        funnel_role="高审美视觉轮播传播 + 品牌质感心智占领",
        kpi_label="轮播完读保存率 / Bio 链接点击",
        default_weight=0.14,
    ),
}

CHANNEL_ALIASES: dict[str, str] = {
    "小红书": "xiaohongshu",
    "xiaohongshu": "xiaohongshu",
    "xhs": "xiaohongshu",
    "red": "xiaohongshu",
    "rednote": "xiaohongshu",
    "抖音": "douyin",
    "douyin": "douyin",
    "tiktok": "douyin",
    "短视频": "douyin",
    "视频号": "douyin",
    "x": "x",
    "twitter": "x",
    "x/twitter": "x",
    "product hunt": "product_hunt",
    "producthunt": "product_hunt",
    "ph": "product_hunt",
    "linkedin": "linkedin",
    "领英": "linkedin",
    "email": "email",
    "newsletter": "email",
    "邮件": "email",
    "edm": "email",
    "youtube": "youtube",
    "yt": "youtube",
    "b站": "youtube",
    "bilibili": "youtube",
    "instagram": "instagram",
    "ig": "instagram",
    "ins": "instagram",
}


def resolve_tone_profile(raw_tone: str) -> ToneProfile:
    normalized = raw_tone.strip().lower().replace("_", "-")
    if normalized in TONE_PROFILES:
        return TONE_PROFILES[normalized]
    for key, profile in TONE_PROFILES.items():
        if normalized in key or normalized in profile.zh_label:
            return profile
    return TONE_PROFILES["cinematic-authoritative"]


def normalize_channels(raw_channels: list[str]) -> list[ChannelSpec]:
    resolved: list[ChannelSpec] = []
    seen: set[str] = set()

    for raw in raw_channels:
        for token in re.split(r"[,，、/\n]+", raw):
            cleaned = token.strip()
            if not cleaned:
                continue
            lookup = cleaned.lower()
            slug = CHANNEL_ALIASES.get(lookup)
            if slug is None:
                for alias_key, alias_slug in CHANNEL_ALIASES.items():
                    if alias_key in lookup and len(alias_key) >= 2:
                        slug = alias_slug
                        break
            if slug and slug in CHANNEL_CATALOG:
                spec = CHANNEL_CATALOG[slug]
            else:
                custom_slug = re.sub(r"[^a-z0-9]+", "_", lookup).strip("_") or "custom_channel"
                spec = ChannelSpec(
                    slug=custom_slug,
                    label=cleaned,
                    cpm_usd=10.0,
                    base_ctr_pct=4.0,
                    conv_rate_pct=3.5,
                    funnel_role=f"{cleaned} 核心目标人群精准触达与口碑扩散",
                    kpi_label=f"{cleaned} 有效点击率与注册转化成本",
                    default_weight=0.18,
                )
            if spec.slug not in seen:
                seen.add(spec.slug)
                resolved.append(spec)

    if not resolved:
        resolved = [
            CHANNEL_CATALOG["xiaohongshu"],
            CHANNEL_CATALOG["douyin"],
            CHANNEL_CATALOG["x"],
            CHANNEL_CATALOG["product_hunt"],
        ]

    return resolved


def _split_audience_segments(target_audience: str) -> list[str]:
    parts = [
        item.strip(" 。.；;")
        for item in re.split(r"[,，、；;/\n]+|以及|和|与|\band\b", target_audience)
        if item.strip(" 。.；;")
    ]
    unique: list[str] = []
    for part in parts:
        if part not in unique:
            unique.append(part)
    return unique


def _detect_vertical(payload: CampaignCreateRequest) -> dict[str, str]:
    corpus = f"{payload.brand_name} {payload.product_summary} {payload.target_audience}".lower()
    if any(
        k in corpus
        for k in ("电商", "护肤", "消费", "品牌", "dtc", "ecommerce", "retail", "饮品", "美妆")
    ):
        return {
            "category": "新锐消费品牌数字增长体系",
            "incumbent_flaw": (
                "传统买量素材同质化严重、达人种草缺乏统一转化叙事、ROI 随竞价水涨船高"
            ),
            "avg_order_value": "68",
        }
    if any(
        k in corpus
        for k in ("开发", "api", "sdk", "devops", "code", "developer", "开源", "infra", "cli")
    ):
        return {
            "category": "开发者原生智能生产力基础设施",
            "incumbent_flaw": "传统企业软件配置繁琐、黑盒不可控且强行捆绑冗长销售流程",
            "avg_order_value": "140",
        }
    if any(
        k in corpus for k in ("教育", "课程", "学习", "社群", "creator", "创作者", "知识", "播客")
    ):
        return {
            "category": "创作者商业化与高粘性增长飞轮",
            "incumbent_flaw": "单靠人工高频日更极易枯竭，内容曝光难以沉淀为高复购私域资产",
            "avg_order_value": "85",
        }
    return {
        "category": "新一代 AI 原生增长操作系统",
        "incumbent_flaw": "传统方案割裂在策略文档、外包执行与滞后复盘之间，错失最佳首发窗口期",
        "avg_order_value": "115",
    }


def _stage_strategist(
    payload: CampaignCreateRequest,
    tone: ToneProfile,
    vertical: dict[str, str],
    channels: list[ChannelSpec],
) -> PositioningThesis:
    primary_goal_text = payload.goals[0] if payload.goals else "打造高密度首发声量与可持续获客闭环"
    channel_names = " × ".join(ch.label.split(" ")[0] for ch in channels[:4])

    return PositioningThesis(
        category_frame=f"{payload.brand_name} · {vertical['category']}",
        competitive_wedge=(
            f"直击“{vertical['incumbent_flaw']}”痛点，将“{payload.product_summary.strip('。.')}”"
            f"重塑为立即可感知的结果交付，而非又一个需要漫长学习成本的工具。"
        ),
        campaign_thesis=(
            f"以【{tone.zh_label}】为核心调性，面向 {payload.target_audience} 发起一场"
            f"“从低效试错到确定性增长”的跨渠道战役（{channel_names}），"
            f"全力打穿“{primary_goal_text}”核心战役目标。"
        ),
        elevator_pitch=(
            f"{payload.brand_name} 专为 {payload.target_audience} 打造："
            f"{payload.product_summary.strip('。.')}。"
            f"在 ${payload.budget_usd:,} 预算约束下实现策略、内容与转化闭环同频共振。"
        ),
        value_pillars=[
            f"品类新锚点：围绕“{payload.brand_name}”建立差异化心智，拒绝同质化功能堆砌",
            f"即时获得感：30 秒内向 {payload.target_audience} 证明核心价值闭环",
            f"跨平台原生共振：{channel_names} 协同放大社交证明与自然裂变势能",
        ],
    )


def _stage_psychologist(
    payload: CampaignCreateRequest,
    tone: ToneProfile,
    vertical: dict[str, str],
) -> AudiencePsychology:
    raw_segments = _split_audience_segments(payload.target_audience)
    s1 = raw_segments[0] if len(raw_segments) >= 1 else payload.target_audience
    s2 = raw_segments[1] if len(raw_segments) >= 2 else f"{s1}中的结果导向决策者"
    s3 = raw_segments[2] if len(raw_segments) >= 3 else f"追求效率跃迁的先锋{s1}"

    personas = [
        PersonaSegment(
            name=f"先锋破局者 · {s1}",
            segment_tag="Core Early Adopter",
            profile=f"处于高速试错期、对新工具敏感但极度厌恶空洞概念的 {s1}",
            core_pain=f"每周投入大量精力却受困于：{vertical['incumbent_flaw']}",
            desire_trigger=f"用 {payload.brand_name} 在首周跑出可截图分享的标杆数据",
            buying_objection="担心上手门槛高，迁移现有流程耗费额外精力",
            winning_angle=f"{tone.hook_prefix}真实演示从输入需求到完整交付的零摩擦体验",
        ),
        PersonaSegment(
            name=f"增长操盘手 · {s2}",
            segment_tag="ROI Accountability Owner",
            profile=f"对预算效率与转化漏斗直接负责、看重可复用SOP的 {s2}",
            core_pain=f"${payload.budget_usd:,} 级别预算容错率有限，试错成本高且渠道归因模糊",
            desire_trigger="拥有清晰可量化的渠道配比、高转化钩子与 A/B 测试护城河",
            buying_objection="怀疑实际转化率能否跑赢现有人工/外包基准",
            winning_angle="直接摊开单元经济模型、对比前后工时与获客成本差值",
        ),
        PersonaSegment(
            name=f"口碑传播节点 · {s3}",
            segment_tag="Community Amplifier",
            profile=f"活跃在小红书、X 与垂直社群，乐于分享神仙工作流的 {s3}",
            core_pain="市面上套壳产品太多，缺乏真正值得向同行背书的惊艳产品",
            desire_trigger=f"第一时间上手 {payload.brand_name} 获得行业信息差与高赞专业形象",
            buying_objection="若产品界面与交付质感平庸，则缺乏主动转发动力",
            winning_angle="输出极具视觉冲击力的对比卡与可直接抄作业的实战模板",
        ),
    ]

    return AudiencePsychology(
        psychographic_summary=(
            f"目标受众（{payload.target_audience}）对泛泛的功能罗列已经免疫；"
            f"真正触发行动的是“具象痛点共鸣 + 可视化结果证明 + 低风险立即验证”。"
        ),
        personas=personas,
        pain_triggers=[
            f"时间黑洞：{s1} 把 70% 精力耗在重复低杠杆环节，真正核心的创意与增长动作被一拖再拖",
            f"预算焦虑：${payload.budget_usd:,} 预算一旦撒胡椒面式投放，极易只有曝光没有留资与复购",
            "信任疲劳：看腻了千篇一律的口号式宣传，急需看得见的实战工作流拆解",
        ],
        desire_hooks=[
            f"掌控感跃迁：让 {payload.brand_name} 成为团队 7×24 在线的增长特种部队",
            "确定性预期：上线前即锁定高分爆款钩子、分渠道排期与止损放大阈值",
            f"社交货币化：每一次输出都自带【{tone.zh_label}】高级质感，天然吸引同行追问",
        ],
    )


def _stage_hook_architect(
    payload: CampaignCreateRequest,
    tone: ToneProfile,
    channels: list[ChannelSpec],
) -> list[ViralHook]:
    primary_channel = channels[0].label.split(" ")[0]
    secondary_channel = channels[1].label.split(" ")[0] if len(channels) > 1 else primary_channel
    goal_focus = payload.goals[0] if payload.goals else "冷启动破局"
    budget_tag = f"${payload.budget_usd:,}" if payload.budget_usd > 0 else "0预算冷启动"

    raw_hooks = [
        (
            "反常识认知颠覆 (Contrarian Wedge)",
            f"{tone.hook_prefix}为什么 90% 的 {payload.target_audience} 做不好「{goal_focus}」？"
            f"不是不够努力，而是缺了一套像 {payload.brand_name} 这样的自动化增长闭环。",
            primary_channel,
            min(99, tone.curiosity_bias + 4),
            min(98, tone.urgency_bias + 1),
            min(98, tone.clarity_bias - 1),
        ),
        (
            "预算与ROI实测锚点 (Budget Proof)",
            f"如果只给 {budget_tag} 做「{payload.brand_name}」首发，怎么跑出十倍团队的声量？"
            f"公开我们面向 {payload.target_audience} 的完整拆解清单。",
            secondary_channel,
            min(99, tone.curiosity_bias + 1),
            min(98, tone.urgency_bias + 4),
            min(99, tone.clarity_bias + 3),
        ),
        (
            "前后对比痛点暴击 (Before / After)",
            f"以前全组熬夜一周憋方案，现在 {payload.brand_name} "
            f"用一套核心逻辑（{payload.product_summary[:28]}…）"
            "把策略、种草与投放一次拉满。",
            "抖音 / 小红书",
            min(99, tone.curiosity_bias + 3),
            min(98, tone.urgency_bias + 3),
            min(99, tone.clarity_bias + 2),
        ),
        (
            "稀缺内幕拆解 (Insider Playbook)",
            f"研究了 50 个爆款案例后，我们把最适合 {payload.target_audience} 的增长方法论"
            f"直接做进了 {payload.brand_name} —— {tone.cta_verb}。",
            "X / Product Hunt",
            min(98, tone.curiosity_bias),
            min(97, tone.urgency_bias - 1),
            min(99, tone.clarity_bias + 4),
        ),
    ]

    hooks: list[ViralHook] = []
    for idx, (angle, text, ch, cur, urg, cla) in enumerate(raw_hooks, start=1):
        composite = round(cur * 0.38 + urg * 0.27 + cla * 0.35, 1)
        hooks.append(
            ViralHook(
                id=f"hook-{idx}",
                angle=angle,
                text=text,
                target_channel=ch,
                curiosity_score=cur,
                urgency_score=urg,
                clarity_score=cla,
                composite_score=composite,
            )
        )

    hooks.sort(key=lambda h: h.composite_score, reverse=True)
    return hooks


def _stage_copywriter(
    payload: CampaignCreateRequest,
    tone: ToneProfile,
    positioning: PositioningThesis,
    psychology: AudiencePsychology,
    hooks: list[ViralHook],
) -> list[CampaignAsset]:
    top_hook = hooks[0].text
    second_hook = hooks[1].text if len(hooks) > 1 else top_hook
    goals_bullet = (
        " / ".join(payload.goals[:3]) if payload.goals else "冷启动冲榜 / 高意向留资 / 社交裂变"
    )
    persona_main = psychology.personas[0]
    brand_tag = re.sub(r"\s+", "", payload.brand_name)

    xhs_content = (
        f"📌 标题：{top_hook[:36]}🔥（附实操模板）\n\n"
        f"姐妹们/同行们说实话，身为 {payload.target_audience}，"
        "最怕的就是每天忙到飞起，结果增长数据一动不动😭！\n"
        f"直到我们把工作流彻底切到 **{payload.brand_name}** ——\n"
        f"一句话讲清楚它有多香：{payload.product_summary}\n\n"
        f"✨ 为什么它能精准戳中我们？\n"
        f"1️⃣ 告别盲目试错：{positioning.value_pillars[0]}\n"
        f"2️⃣ 极速落地交付：{positioning.value_pillars[1]}\n"
        f"3️⃣ 全链路协同放大：{positioning.value_pillars[2]}\n\n"
        f"💡 实测体感：以前最头疼「{persona_main.core_pain}」，"
        f"现在按照 {payload.brand_name} 给出的节奏走，"
        f"连【{goals_bullet}】都有了清晰抓手！\n\n"
        f"👇 互动福利：{tone.cta_verb}！评论区留【{brand_tag}】，抽 20 位同行直接发完整作战 SOP！"
    )

    douyin_content = (
        f"🎬 《{payload.brand_name} · 40秒黄金转化短视频脚本》（调性：{tone.zh_label}）\n\n"
        f"【00:00 - 00:03 黄金3秒视觉钩子】\n"
        f"• 画面：特写主角盯着满屏杂乱表格叹气，屏幕突然切入 {payload.brand_name} 流光界面。\n"
        f"• 口播/大字暴击：“{second_hook}”\n\n"
        f"【00:03 - 00:12 痛点放大与共鸣】\n"
        f"• 画面：快切 3 个高频踩坑瞬间（改稿崩溃、预算打水漂、渠道零互动）。\n"
        f"• 口播：“做 {payload.target_audience} 最扎心的是什么？{persona_main.core_pain}！”\n\n"
        f"【00:12 - 00:28 产品高光实机演示】\n"
        f"• 画面：一镜到底推轨展示 {payload.brand_name} 核心能力 —— {payload.product_summary}\n"
        f"• 口播：“看好了，输入目标和 ${payload.budget_usd:,} 预算，"
        "策略、钩子、分渠道脚本和预算表一次自动对齐！”\n\n"
        f"【00:28 - 00:40 社交证明与强指令收口】\n"
        f"• 画面：展示关键增长预测卡片 + 左下角锚点闪烁引导。\n"
        f"• 口播：“别再靠感觉盲投了，点击左下角或主页，{tone.cta_verb}！”\n"
        f"• BGM建议：124 BPM 现代电子脉冲节拍，03秒与12秒重音卡点。"
    )

    x_thread_content = (
        f"1/7 🧵 {top_hook}\n\n"
        f"今天正式揭晓我们为 {payload.target_audience} 打磨的核心武器："
        f"**{payload.brand_name}**。\n\n"
        f"2/7 痛点很残酷：\n{persona_main.core_pain}。\n"
        f"市面上大多数方案只给零散碎片，却没人替最终的「{goals_bullet}」结果负责。\n\n"
        f"3/7 所以我们换了一种解法：\n{payload.product_summary}\n"
        f"核心切角只有一句话：{positioning.competitive_wedge}\n\n"
        f"4/7 在 ${payload.budget_usd:,} 启动预算下，{payload.brand_name} 直接打通：\n"
        "• 精准受众心理拆解\n• 好奇心/紧迫感量化评分钩子\n"
        "• 跨平台原生文案矩阵\n• 动态渠道预算与 A/B 实验矩阵\n\n"
        "5/7 最让我们兴奋的不是省下多少工时，而是让小团队第一次拥有顶级增长团队的作战密度"
        f"（风格：{tone.en_label}）。\n\n"
        f"6/7 首批内测阶段，重点攻克：{goals_bullet}。\n\n"
        f"7/7 轮到你了 ⚡\n👉 {tone.cta_verb}\n"
        "转发首条推文并回复你的使用场景，我们将为前 15 个团队提供一对一增长诊断！"
    )

    ph_content = (
        f"🚀 Product Hunt Launch Kit — {payload.brand_name}\n\n"
        f"• Name: {payload.brand_name}\n"
        f"• Tagline (<=60 chars): Autonomous 7-agent growth engine for modern teams\n"
        f"• One-Liner Pitch: {positioning.elevator_pitch}\n\n"
        f"💬 Maker's First Comment:\n"
        f"Hey Product Hunt! 👋\n"
        f"We built **{payload.brand_name}** for **{payload.target_audience}** "
        "who are tired of juggling disconnected docs, "
        "generic prompts, and guesswork spreadsheets.\n\n"
        f"**What {payload.brand_name} does differently:**\n"
        f"1. {positioning.value_pillars[0]}\n"
        f"2. {positioning.value_pillars[1]}\n"
        f"3. {positioning.value_pillars[2]}\n\n"
        "**Launch Day Exclusive:** Try a full campaign run today with zero setup friction — "
        f"{tone.cta_verb}!"
    )

    landing_hero_content = (
        f"🌐 Landing Page Hero Blueprint — {payload.brand_name}\n\n"
        f"[Eyebrow Badge] 专为 {payload.target_audience} 打造 · {tone.zh_label}\n"
        f"[H1 主标题] 用 {payload.brand_name} 把每一分预算变成可复制的增长飞轮\n"
        f"[Subheadline 副标题] {payload.product_summary} "
        "从市场定位、爆款钩子到全渠道脚本与预算精算，一站式实时交付。\n\n"
        f"[Primary CTA] {tone.cta_verb} →\n"
        f"[Secondary CTA] 浏览 60 秒实机演示与实战案例\n\n"
        f"[Social Proof Strip] 已助力先锋 {payload.target_audience} 缩短 75% 筹备周期 · "
        f"覆盖目标：{goals_bullet}"
    )

    return [
        CampaignAsset(
            id="asset-xiaohongshu",
            title=f"{payload.brand_name} · 小红书高赞种草笔记",
            asset_type="copy",
            channel="xiaohongshu",
            status="ready",
            summary="含痛点场景切入、三大核心卖点拆解、真实体感背书与评论区钩子互动词。",
            content=xhs_content,
            call_to_action=f"评论区回复【{brand_tag}】领取完整作战模板",
            tags=[f"#{brand_tag}", "#增长黑客", "#效率神器", "#创业实战", "#搞钱工作流"],
            estimated_engagement="预计收藏率 8.6% - 11.4%",
        ),
        CampaignAsset(
            id="asset-douyin",
            title=f"{payload.brand_name} · 抖音/短视频黄金3秒分镜脚本",
            asset_type="video",
            channel="douyin_script",
            status="ready",
            summary=(
                "按 0-3s 钩子、3-12s 冲突、12-28s 实机演示、28-40s 强转化收口编排的完整拍摄脚本。"
            ),
            content=douyin_content,
            call_to_action=tone.cta_verb,
            tags=[f"#{brand_tag}", "#短视频脚本", "#工作流揭秘", "#效率翻倍"],
            estimated_engagement="预计3秒完播率 47% - 55%",
        ),
        CampaignAsset(
            id="asset-x-thread",
            title=f"{payload.brand_name} · X / Twitter 7段式首发线程",
            asset_type="copy",
            channel="x_thread",
            status="ready",
            summary="融合反常识开篇、行业真痛点、差异化架构揭秘与转发裂变钩子的 7 段式发布线程。",
            content=x_thread_content,
            call_to_action=f"{tone.cta_verb} + 转发首推解锁专属诊断",
            tags=["#BuildInPublic", "#ProductLaunch", "#GrowthMarketing", f"#{brand_tag}"],
            estimated_engagement="预计线程展开率 11.5% - 15.2%",
        ),
        CampaignAsset(
            id="asset-product-hunt",
            title=f"{payload.brand_name} · Product Hunt 冲榜首发套装",
            asset_type="copy",
            channel="product_hunt",
            status="ready",
            summary="包含 60 字符精炼 Tagline、Maker 首评故事模板与首发日冲榜权益话术。",
            content=ph_content,
            call_to_action=tone.cta_verb,
            tags=["#ProductHunt", "#LaunchDay", "#AIWorkflow"],
            estimated_engagement="目标冲刺当日 Top 3 Product of the Day",
        ),
        CampaignAsset(
            id="asset-landing-hero",
            title=f"{payload.brand_name} · 高转化着陆页首屏方案",
            asset_type="landing",
            channel="landing_hero",
            status="ready",
            summary=(
                "完整定义首屏 Eyebrow、H1 价值主张、副标题解释力、双按钮主次 CTA 与信任背书条。"
            ),
            content=landing_hero_content,
            call_to_action=tone.cta_verb,
            tags=["#LandingPage", "#CRO", "#HeroCopy"],
            estimated_engagement="预计首屏注册点击率 12.8% - 17.5%",
        ),
    ]


def _stage_visual_director(
    payload: CampaignCreateRequest,
    tone: ToneProfile,
    positioning: PositioningThesis,
) -> tuple[VisualDirection, CampaignAsset]:
    palette = [
        ColorSwatch(name=name, hex=hex_code, usage=usage) for name, hex_code, usage in tone.palette
    ]
    hero_prompt = (
        f"Ultra-crisp product launch key visual for '{payload.brand_name}', "
        f"{tone.en_label} aesthetic, floating dark glassmorphic command interface "
        f"with luminous {palette[1].hex} and {palette[2].hex} telemetry arcs, "
        "depth-of-field studio lighting, editorial typography, 8k octane render, --ar 16:9 --v 6.1"
    )

    frames = [
        StoryboardFrame(
            scene=1,
            window="00:00 - 00:03",
            visual_prompt=(
                f"暗场聚光灯瞬间点亮 {payload.brand_name} 核心徽标与痛点反差对比卡，"
                "高对比青金流光扫过边框"
            ),
            camera_motion="快速推进 (Snap Zoom-in) + 微震动卡点",
            voiceover=f"还在用旧方式死磕增长？看看 {payload.brand_name} 怎么重构全局。",
        ),
        StoryboardFrame(
            scene=2,
            window="00:03 - 00:12",
            visual_prompt=(
                f"分屏对比：左侧传统混乱多窗口切换，右侧 {payload.brand_name} "
                "一体化智能体协同拓扑自动点亮"
            ),
            camera_motion="水平平滑横移 (Smooth Truck Right) 聚焦右侧主工作台",
            voiceover=f"面向 {payload.target_audience}，把繁琐拆解收拢进同一个指挥中心。",
        ),
        StoryboardFrame(
            scene=3,
            window="00:12 - 00:26",
            visual_prompt="近景微距扫过爆款钩子评分条、多渠道种草稿与实时预算分配进度环，数字动态跳升",
            camera_motion="45度仰角环绕运镜 (Orbital Parallax Drift)",
            voiceover=f"{positioning.value_pillars[1]}，每一笔预算都有迹可循。",
        ),
        StoryboardFrame(
            scene=4,
            window="00:26 - 00:36",
            visual_prompt=(
                f"定格品牌主视觉卡片与清晰行动按钮（主色 {palette[1].hex}），"
                "底部浮现首发专属权益徽章"
            ),
            camera_motion="缓慢拉远定格 (Slow Pull-back Lock)",
            voiceover=f"{tone.cta_verb}，开启你的确定性增长战役。",
        ),
    ]

    direction = VisualDirection(
        creative_concept=(
            f"围绕「{tone.zh_label}」构建高辨识度视觉母体：以 {palette[0].hex} 为沉浸底色，"
            f"{palette[1].hex} 与 {palette[2].hex} 勾勒关键数据流，"
            "让每一张产品截图都具备社交平台原生高级感。"
        ),
        mood_keywords=list(tone.mood_keywords),
        color_palette=palette,
        hero_image_prompt=hero_prompt,
        storyboard_frames=frames,
    )

    storyboard_lines = "\n".join(
        f"• Scene {f.scene} ({f.window}) | 运镜：{f.camera_motion}\n"
        f"  画面：{f.visual_prompt}\n"
        f"  旁白：“{f.voiceover}”"
        for f in frames
    )
    palette_lines = " | ".join(f"{c.name} ({c.hex})" for c in palette)

    visual_asset = CampaignAsset(
        id="asset-visual-storyboard",
        title=f"{payload.brand_name} · 视觉导演美术规范与 AI 分镜提示词",
        asset_type="image",
        channel="visual_storyboard",
        status="ready",
        summary="包含品牌四色 Token 系统、Midjourney/Flux 主视觉提示词与 4 幕动态视频分镜表。",
        content=(
            f"🎨 视觉母体概念：{direction.creative_concept}\n\n"
            f"🌈 色彩系统：{palette_lines}\n"
            f"✨ 情绪关键词：{' / '.join(direction.mood_keywords)}\n\n"
            f"🖼️ Hero Key Visual Prompt:\n{hero_prompt}\n\n"
            f"🎞️ 四幕动态分镜表：\n{storyboard_lines}"
        ),
        call_to_action="复制 Prompt 至 Midjourney / Flux / Runway 生成首发视觉包",
        tags=["#ArtDirection", "#Storyboard", "#DesignSystem", "#AIVisual"],
        estimated_engagement="提升社交卡片停留时长 32%+",
    )

    return direction, visual_asset


def _stage_growth_planner(
    payload: CampaignCreateRequest,
    channels: list[ChannelSpec],
) -> BudgetAllocationPlan:
    budget = max(0, payload.budget_usd)
    if budget == 0:
        tier = "bootstrap-organic"
        tier_note = (
            "当前为 $0 纯自然流量冷启动模式：100% 精力聚焦创始人IP内容、"
            "社群口碑裂变与冲榜自然杠杆（金额显示为 $0，百分比代表团队精力配比）。"
        )
    elif budget < 3000:
        tier = "lean-seed"
        tier_note = (
            f"当前为 ${budget:,} 精益冷启动预算：严控泛流量买量，"
            "集中 70%+ 弹药打透高转化核心种子渠道与高赞内容加热。"
        )
    elif budget <= 15000:
        tier = "growth-launch"
        tier_note = (
            f"当前为 ${budget:,} 标准增长首发预算："
            "采用“60% 主力种草破圈 + 25% 精准搜索/重定向收口 + 15% 赛马实验池”黄金配比。"
        )
    else:
        tier = "scale-blitz"
        tier_note = (
            f"当前为 ${budget:,} 规模化全域冲刺预算："
            "多渠道并行放量，结合头部达人矩阵、信息流赛马投流与全漏斗再营销。"
        )

    goals_corpus = " ".join(payload.goals).lower() + " " + payload.primary_goal.lower()
    raw_weights: list[float] = []

    for idx, ch in enumerate(channels):
        weight = ch.default_weight
        if idx == 0:
            weight *= 1.22
        if ("product hunt" in goals_corpus or "冲榜" in goals_corpus) and ch.slug == "product_hunt":
            weight *= 1.35
        if (
            "转化" in goals_corpus or "roi" in goals_corpus or "线索" in goals_corpus
        ) and ch.slug in {
            "xiaohongshu",
            "linkedin",
            "email",
        }:
            weight *= 1.25
        if (
            "声量" in goals_corpus or "破圈" in goals_corpus or "viral" in goals_corpus
        ) and ch.slug in {
            "douyin",
            "x",
            "xiaohongshu",
        }:
            weight *= 1.25
        if budget < 2000 and ch.cpm_usd > 15.0:
            weight *= 0.78
        raw_weights.append(weight)

    total_weight = sum(raw_weights) or 1.0
    exact_pcts = [(w / total_weight) * 100.0 for w in raw_weights]

    # Largest-remainder method for clean 1-decimal percentages summing to 100.0
    floor_tenths = [int(p * 10) for p in exact_pcts]
    remainder_tenths = 1000 - sum(floor_tenths)
    ranked_pct_indices = sorted(
        range(len(channels)),
        key=lambda i: exact_pcts[i] * 10 - floor_tenths[i],
        reverse=True,
    )
    for idx in ranked_pct_indices[: max(0, remainder_tenths)]:
        floor_tenths[idx] += 1
    percentages = [round(t / 10.0, 1) for t in floor_tenths]

    # Largest-remainder method for exact integer USD amounts summing to budget
    if budget == 0:
        amounts = [0 for _ in channels]
    else:
        exact_amounts = [budget * (w / total_weight) for w in raw_weights]
        floor_amounts = [int(a) for a in exact_amounts]
        remainder_usd = budget - sum(floor_amounts)
        ranked_amt_indices = sorted(
            range(len(channels)),
            key=lambda i: exact_amounts[i] - floor_amounts[i],
            reverse=True,
        )
        for idx in ranked_amt_indices[: max(0, remainder_usd)]:
            floor_amounts[idx] += 1
        amounts = floor_amounts

    allocations: list[ChannelBudgetSlice] = []
    for ch, pct, amt in zip(channels, percentages, amounts, strict=True):
        if budget == 0:
            pacing = f"投入 {pct:.1f}% 团队内容产能 · 每日高频原生互动"
        else:
            weekly = max(1, round(amt / 2))
            pacing = f"首周测试池 ${weekly:,} · 跑赢基准后第2周追投剩余 ${amt - weekly:,}"

        allocations.append(
            ChannelBudgetSlice(
                channel=ch.slug,
                label=ch.label,
                percentage=pct,
                amount_usd=amt,
                role_in_funnel=ch.funnel_role,
                expected_kpi=ch.kpi_label,
                pacing=pacing,
            )
        )

    timeline = [
        TimelinePhase(
            phase="Phase 1 · 预热蓄水期",
            window="T-7 至 T-1",
            focus="痛点话题铺垫、种子用户名单预热与高分钩子小流量灰测",
            deliverables=[
                f"发布 {payload.brand_name} 幕后构建悬念帖与痛点投票",
                "完成着陆页首屏埋点与 Waitlist 自动化欢迎序列联调",
                "锁定前 3 条高分钩子素材完成多尺寸视觉渲染",
            ],
        ),
        TimelinePhase(
            phase="Phase 2 · 首发引爆日",
            window="Launch Day (T+0)",
            focus="多平台同步首发冲榜、核心社群集中互动助推与实时战报发酵",
            deliverables=[
                f"按时区推进 {allocations[0].label} 与首发阵地主帖上线",
                "每 2 小时播报真实注册/互动里程碑制造从众势能",
                "创始人与核心团队全天高频回复前 100 条高价值评论",
            ],
        ),
        TimelinePhase(
            phase="Phase 3 · 赛马放量期",
            window="T+1 至 T+14",
            focus="关停低效创意、加注冠军素材并沉淀长尾搜索与口碑案例",
            deliverables=[
                "基于首 48 小时 CTR 与留资单价执行首次预算动态重分配",
                "将真实早期用户反馈二次剪辑为口碑证言笔记/短视频",
                "输出双周复盘报告并固化下一轮常规增长飞轮",
            ],
        ),
    ]

    return BudgetAllocationPlan(
        total_budget_usd=budget,
        budget_tier=tier,
        strategy_note=tier_note,
        allocations=allocations,
        launch_timeline=timeline,
    )


def _format_compact_number(value: float) -> str:
    if value >= 1_000_000:
        return f"{value / 1_000_000:.2f}M"
    if value >= 1_000:
        return f"{value / 1_000:.1f}K"
    return str(max(1, int(round(value))))


def _stage_performance_analyst(
    payload: CampaignCreateRequest,
    tone: ToneProfile,
    channels: list[ChannelSpec],
    budget_plan: BudgetAllocationPlan,
    hooks: list[ViralHook],
    vertical: dict[str, str],
) -> AnalyticsSnapshot:
    weights = [s.percentage / 100.0 for s in budget_plan.allocations]
    weighted_cpm = sum(ch.cpm_usd * w for ch, w in zip(channels, weights, strict=True))
    weighted_ctr = sum(ch.base_ctr_pct * w for ch, w in zip(channels, weights, strict=True))
    weighted_conv = sum(ch.conv_rate_pct * w for ch, w in zip(channels, weights, strict=True))

    hook_lift = 1.0 + max(0.0, (hooks[0].composite_score - 85.0) * 0.012)
    organic_base_impressions = (18_000 + len(channels) * 6_500) * hook_lift
    paid_impressions = (
        (payload.budget_usd / max(4.0, weighted_cpm)) * 1_000.0 * hook_lift
        if payload.budget_usd > 0
        else 0.0
    )

    mid_impressions = organic_base_impressions + paid_impressions
    low_impressions = mid_impressions * 0.82
    high_impressions = mid_impressions * 1.24

    ctr_mid = round(weighted_ctr * hook_lift, 2)
    ctr_low = round(max(1.1, ctr_mid * 0.84), 1)
    ctr_high = round(min(14.5, ctr_mid * 1.18), 1)

    est_clicks = max(50.0, mid_impressions * (ctr_mid / 100.0))
    est_conversions = max(5.0, est_clicks * (weighted_conv / 100.0))
    aov = float(vertical["avg_order_value"])

    if payload.budget_usd == 0:
        cpa_str = "$0.00 (纯自然获客)"
        roas_mid_str = "∞ (零买量有机增长)"
        roas_range_str = "有机冷启动 (预计首批转化 " + f"{int(round(est_conversions))}+ 种子用户)"
    else:
        cpa_mid = payload.budget_usd / est_conversions
        cpa_low = max(1.5, cpa_mid * 0.78)
        cpa_high = cpa_mid * 1.25
        cpa_str = f"${cpa_low:.1f} - ${cpa_high:.1f}"

        est_revenue = est_conversions * aov
        roas_mid = max(1.4, min(9.8, est_revenue / max(1.0, float(payload.budget_usd))))
        roas_low = round(roas_mid * 0.82, 1)
        roas_high = round(roas_mid * 1.22, 1)
        roas_mid_str = f"{roas_mid:.1f}x"
        roas_range_str = f"{roas_low:.1f}x - {roas_high:.1f}x"

    # Readiness Score & Risk Diagnostics
    score = 76
    risk_flags: list[str] = []

    if len(payload.product_summary.strip()) >= 25:
        score += 6
    else:
        risk_flags.append("产品简报较简短：建议补充具体量化卖点或客户证言以提升转化说服力。")

    if len(payload.target_audience.strip()) >= 10:
        score += 5
    else:
        risk_flags.append("目标受众颗粒度偏粗：建议进一步收敛至明确岗位或高频使用场景。")

    if payload.goals:
        score += 4
    else:
        risk_flags.append("未显式指定阶段性目标：已默认按“首发冲榜 + 留资转化”配置漏斗。")

    if payload.budget_usd == 0:
        score += 2
        risk_flags.append("零买量预算提醒：冷启动高度依赖前 3 天创始人互动密度与内容完播率。")
    elif payload.budget_usd < 2500 and len(channels) >= 4:
        score -= 3
        risk_flags.append(
            f"渠道分散风险：${payload.budget_usd:,} 预算同时覆盖 {len(channels)} 个渠道，"
            f"建议优先跑通前 2 个核心阵地再横向扩列。"
        )
    else:
        score += 6

    if len(channels) == 1:
        risk_flags.append(
            f"单渠道依赖风险：当前仅选择 {channels[0].label}，建议搭配至少 1 个私域或长尾承接阵地。"
        )

    if not risk_flags:
        risk_flags.append(
            "首48小时素材衰减监控：若主力钩子前3秒完播或展开率低于基准 20%，立即切换备选钩子 B。"
        )

    readiness_score = max(55, min(98, score))

    ch_primary = channels[0].label.split(" ")[0]
    ch_secondary = channels[1].label.split(" ")[0] if len(channels) > 1 else ch_primary

    ab_matrix = [
        ABExperiment(
            id="exp-hook-angle",
            channel=ch_primary,
            variable="首屏 3 秒开篇钩子切角",
            hypothesis=(
                f"面向 {payload.target_audience}，"
                f"“{hooks[0].angle}”比常规功能介绍更能激发点击与收藏"
            ),
            variant_a=f"A组（冠军候选）：{hooks[0].text[:38]}…",
            variant_b=f"B组（对照切角）：{hooks[1].text[:38]}…",
            primary_metric="3秒留存率 / 首条展开率",
            target_uplift="+24% CTR",
        ),
        ABExperiment(
            id="exp-landing-cta",
            channel="着陆页首屏 (Landing Hero)",
            variable="主 CTA 按钮承诺颗粒度",
            hypothesis=f"结合【{tone.zh_label}】的低门槛即时体验承诺能显著降低跳出率",
            variant_a=f"A组：“{tone.cta_verb}”",
            variant_b="B组：“免费注册并预约演示”",
            primary_metric="首屏 CTA 点击转化率 (CVR)",
            target_uplift="+18% 注册率",
        ),
        ABExperiment(
            id="exp-proof-format",
            channel=ch_secondary,
            variable="核心信任状呈现形态",
            hypothesis="真实工作流前后耗时/ROI对比实录优于纯文字特性列表",
            variant_a=f"A组：30秒 {payload.brand_name} 实机一镜到底对比演示",
            variant_b="B组：3张高密度功能亮点信息图轮播",
            primary_metric="有效留资成本 (CPA)",
            target_uplift="-21% CPA",
        ),
        ABExperiment(
            id="exp-budget-pacing",
            channel="跨渠道预算池",
            variable="种草拉新 vs 高意向收口配比",
            hypothesis="首周提高高搜索意向/口碑阵地权重可提升整体首月回本速度",
            variant_a="A组：65% 破圈种草 + 35% 搜索与重定向收口",
            variant_b="B组：85% 全量宽泛兴趣拉新投放",
            primary_metric="7日累计 ROAS",
            target_uplift="+0.8x ROAS",
        ),
    ]

    low_str = _format_compact_number(low_impressions)
    high_str = _format_compact_number(high_impressions)
    return AnalyticsSnapshot(
        projected_reach=_format_compact_number(mid_impressions),
        estimated_ctr=f"{ctr_mid:.1f}%",
        projected_roas=roas_mid_str,
        active_experiments=len(ab_matrix),
        projected_impressions_range=f"{low_str} - {high_str}",
        estimated_ctr_range=f"{ctr_low:.1f}% - {ctr_high:.1f}%",
        projected_cpa_usd=cpa_str,
        projected_roas_range=roas_range_str,
        readiness_score=readiness_score,
        risk_flags=risk_flags,
        ab_test_matrix=ab_matrix,
    )


@dataclass
class PipelineStageEvent:
    step: int
    total_steps: int
    agent: AgentDefinition
    stage_output: AgentStageOutput
    message: AgentMessage
    new_assets: list[CampaignAsset]


class AdaptiveStrategyEngine:
    """Context-Adaptive 7-Agent Marketing Strategy Engine."""

    def execute_pipeline(
        self,
        payload: CampaignCreateRequest,
        *,
        provider: str = "adaptive-engine",
        fallback_reason: str | None = None,
    ) -> tuple[list[PipelineStageEvent], CampaignRun]:
        events: list[PipelineStageEvent] = []
        final_run: CampaignRun | None = None

        for item in self.iter_pipeline(
            payload,
            provider=provider,
            fallback_reason=fallback_reason,
        ):
            if isinstance(item, PipelineStageEvent):
                events.append(item)
            else:
                final_run = item

        assert final_run is not None
        return events, final_run

    def iter_pipeline(
        self,
        payload: CampaignCreateRequest,
        *,
        provider: str = "adaptive-engine",
        fallback_reason: str | None = None,
    ) -> Iterator[PipelineStageEvent | CampaignRun]:
        campaign_id = f"cmp-{uuid4().hex[:12]}"
        created_at = datetime.now(UTC).isoformat().replace("+00:00", "Z")
        tone = resolve_tone_profile(payload.tone)
        channels = normalize_channels(payload.channels)
        vertical = _detect_vertical(payload)
        settings = get_settings()

        messages: list[AgentMessage] = []
        stage_outputs: list[AgentStageOutput] = []
        all_assets: list[CampaignAsset] = []

        # Stage 1: Market Strategist
        ag1 = AGENT_REGISTRY[0]
        positioning = _stage_strategist(payload, tone, vertical, channels)
        out1 = AgentStageOutput(
            agent_key=ag1.key,
            agent_name=ag1.name,
            role=ag1.role,
            zh_role=ag1.zh_role,
            order=1,
            status="completed",
            duration_ms=210,
            headline=positioning.category_frame,
            summary=positioning.campaign_thesis,
            deliverables=[positioning.competitive_wedge, *positioning.value_pillars],
        )
        msg1 = AgentMessage(
            id="msg-1",
            agent_key=ag1.key,
            agent_name=ag1.name,
            stage=ag1.stage,
            content=f"已锁定差异化破局楔子：{positioning.competitive_wedge}",
            timestamp="00:01",
        )
        stage_outputs.append(out1)
        messages.append(msg1)
        yield PipelineStageEvent(1, 7, ag1, out1, msg1, [])

        # Stage 2: Audience Psychologist
        ag2 = AGENT_REGISTRY[1]
        psychology = _stage_psychologist(payload, tone, vertical)
        out2 = AgentStageOutput(
            agent_key=ag2.key,
            agent_name=ag2.name,
            role=ag2.role,
            zh_role=ag2.zh_role,
            order=2,
            status="completed",
            duration_ms=240,
            headline=f"完成 {len(psychology.personas)} 类核心受众画像与痛点触发器建模",
            summary=psychology.psychographic_summary,
            deliverables=[p.name + "：" + p.winning_angle for p in psychology.personas],
        )
        msg2 = AgentMessage(
            id="msg-2",
            agent_key=ag2.key,
            agent_name=ag2.name,
            stage=ag2.stage,
            content=(
                f"已完成受众深层心理拆解：{psychology.psychographic_summary} "
                f"重点攻克「{psychology.personas[0].name}」。"
            ),
            timestamp="00:02",
        )
        stage_outputs.append(out2)
        messages.append(msg2)
        yield PipelineStageEvent(2, 7, ag2, out2, msg2, [])

        # Stage 3: Hook Architect
        ag3 = AGENT_REGISTRY[2]
        hooks = _stage_hook_architect(payload, tone, channels)
        out3 = AgentStageOutput(
            agent_key=ag3.key,
            agent_name=ag3.name,
            role=ag3.role,
            zh_role=ag3.zh_role,
            order=3,
            status="completed",
            duration_ms=195,
            headline=f"冠军钩子综合得分 {hooks[0].composite_score}/100（{hooks[0].angle}）",
            summary=hooks[0].text,
            deliverables=[f"[{h.composite_score}分] {h.text}" for h in hooks],
        )
        msg3 = AgentMessage(
            id="msg-3",
            agent_key=ag3.key,
            agent_name=ag3.name,
            stage=ag3.stage,
            content=(
                f"生成 {len(hooks)} 组高转化病毒钩子，"
                f"榜首钩子（综合分 {hooks[0].composite_score}）：“{hooks[0].text}”"
            ),
            timestamp="00:03",
        )
        stage_outputs.append(out3)
        messages.append(msg3)
        yield PipelineStageEvent(3, 7, ag3, out3, msg3, [])

        # Stage 4: Copywriter
        ag4 = AGENT_REGISTRY[3]
        copy_assets = _stage_copywriter(payload, tone, positioning, psychology, hooks)
        all_assets.extend(copy_assets)
        out4 = AgentStageOutput(
            agent_key=ag4.key,
            agent_name=ag4.name,
            role=ag4.role,
            zh_role=ag4.zh_role,
            order=4,
            status="completed",
            duration_ms=320,
            headline=f"交付 {len(copy_assets)} 套跨平台原生发布资产（小红书/抖音/X/PH/着陆页）",
            summary=f"全部文案已按【{tone.zh_label}】语态对齐冠军钩子与行动召唤。",
            deliverables=[asset.title for asset in copy_assets],
        )
        msg4 = AgentMessage(
            id="msg-4",
            agent_key=ag4.key,
            agent_name=ag4.name,
            stage=ag4.stage,
            content=(
                "已完成小红书种草笔记、抖音40秒分镜脚本、"
                "X 7段式线程、Product Hunt 冲榜包及着陆页首屏文案。"
            ),
            timestamp="00:04",
        )
        stage_outputs.append(out4)
        messages.append(msg4)
        yield PipelineStageEvent(4, 7, ag4, out4, msg4, copy_assets)

        # Stage 5: Visual Director
        ag5 = AGENT_REGISTRY[4]
        visual_direction, visual_asset = _stage_visual_director(payload, tone, positioning)
        all_assets.append(visual_asset)
        frame_count = len(visual_direction.storyboard_frames)
        out5 = AgentStageOutput(
            agent_key=ag5.key,
            agent_name=ag5.name,
            role=ag5.role,
            zh_role=ag5.zh_role,
            order=5,
            status="completed",
            duration_ms=250,
            headline=f"确立 4 色品牌视觉系统与 {frame_count} 幕动态分镜",
            summary=visual_direction.creative_concept,
            deliverables=[
                f"主视觉色板：{' / '.join(c.hex for c in visual_direction.color_palette)}",
                f"Hero Prompt：{visual_direction.hero_image_prompt[:72]}...",
            ],
        )
        msg5 = AgentMessage(
            id="msg-5",
            agent_key=ag5.key,
            agent_name=ag5.name,
            stage=ag5.stage,
            content=(
                f"视觉指导就绪：采用 {', '.join(visual_direction.mood_keywords[:3])} 风格，"
                f"主高亮色锁定 {visual_direction.color_palette[1].hex}。"
            ),
            timestamp="00:05",
        )
        stage_outputs.append(out5)
        messages.append(msg5)
        yield PipelineStageEvent(5, 7, ag5, out5, msg5, [visual_asset])

        # Stage 6: Channel Growth Planner
        ag6 = AGENT_REGISTRY[5]
        budget_plan = _stage_growth_planner(payload, channels)
        top_slice = budget_plan.allocations[0]
        out6 = AgentStageOutput(
            agent_key=ag6.key,
            agent_name=ag6.name,
            role=ag6.role,
            zh_role=ag6.zh_role,
            order=6,
            status="completed",
            duration_ms=225,
            headline=(
                f"${payload.budget_usd:,} 预算精确拆解至 {len(budget_plan.allocations)} 大渠道"
                f"（主力：{top_slice.label} {top_slice.percentage}%）"
            ),
            summary=budget_plan.strategy_note,
            deliverables=[
                f"{s.label}: ${s.amount_usd:,} ({s.percentage}%)" for s in budget_plan.allocations
            ],
        )
        msg6 = AgentMessage(
            id="msg-6",
            agent_key=ag6.key,
            agent_name=ag6.name,
            stage=ag6.stage,
            content=(
                f"完成 ${payload.budget_usd:,} 渠道配比与三阶段排期：主力阵地 {top_slice.label} "
                f"分配 {top_slice.percentage}%（${top_slice.amount_usd:,}）。"
            ),
            timestamp="00:06",
        )
        stage_outputs.append(out6)
        messages.append(msg6)
        yield PipelineStageEvent(6, 7, ag6, out6, msg6, [])

        # Stage 7: Performance Analyst
        ag7 = AGENT_REGISTRY[6]
        analytics = _stage_performance_analyst(
            payload, tone, channels, budget_plan, hooks, vertical
        )
        out7 = AgentStageOutput(
            agent_key=ag7.key,
            agent_name=ag7.name,
            role=ag7.role,
            zh_role=ag7.zh_role,
            order=7,
            status="completed",
            duration_ms=260,
            headline=(
                f"战役就绪度 {analytics.readiness_score}/100 · "
                f"预计曝光 {analytics.projected_impressions_range} · "
                f"ROAS {analytics.projected_roas}"
            ),
            summary=(
                f"预估 CTR {analytics.estimated_ctr_range}，CPA {analytics.projected_cpa_usd}，"
                f"已部署 {len(analytics.ab_test_matrix)} 组高杠杆 A/B 实验。"
            ),
            deliverables=[
                f"Campaign Readiness Score: {analytics.readiness_score}/100",
                *[
                    f"实验 {exp.id}: {exp.variable} ({exp.target_uplift})"
                    for exp in analytics.ab_test_matrix
                ],
            ],
        )
        msg7 = AgentMessage(
            id="msg-7",
            agent_key=ag7.key,
            agent_name=ag7.name,
            stage=ag7.stage,
            content=(
                f"效果精算完成：战役就绪度评分 {analytics.readiness_score}/100，"
                f"预计曝光区间 {analytics.projected_impressions_range}，"
                f"预估 ROAS {analytics.projected_roas_range}。"
            ),
            timestamp="00:07",
        )
        stage_outputs.append(out7)
        messages.append(msg7)
        yield PipelineStageEvent(7, 7, ag7, out7, msg7, [])

        output_by_key = {o.agent_key: o for o in stage_outputs}
        agent_cards = [
            AgentCard(
                key=agent.key,
                name=agent.name,
                role=agent.role,
                zh_role=agent.zh_role,
                order=agent.order,
                status="completed",
                goal=agent.goal,
                focus=output_by_key[agent.key].headline,
                backstory=agent.backstory,
                tools=list(agent.tools),
                duration_ms=output_by_key[agent.key].duration_ms,
                headline_output=output_by_key[agent.key].headline,
            )
            for agent in AGENT_REGISTRY
        ]

        runtime_meta: dict[str, object] = {
            "engine_version": settings.version,
            "provider": provider,
            "mode": provider,
            "tone": tone.key,
            "tone_label": tone.zh_label,
            "strategy_summary": positioning.campaign_thesis,
            "channel_mix": [ch.label for ch in channels],
            "readiness_score": analytics.readiness_score,
            "citations": [],
            "xai_configured": settings.has_live_xai_key,
            "xai_model": settings.xai_model,
        }
        if fallback_reason:
            runtime_meta["fallback_reason"] = fallback_reason

        yield CampaignRun(
            campaign_id=campaign_id,
            created_at=created_at,
            title=f"{payload.brand_name} · 全域爆款增长作战方案",
            status="completed",
            brief=payload,
            runtime=runtime_meta,
            agents=agent_cards,
            messages=messages,
            assets=all_assets,
            positioning=positioning,
            audience_insights=psychology,
            viral_hooks=hooks,
            visual_direction=visual_direction,
            budget_plan=budget_plan,
            analytics=analytics,
            agent_outputs=stage_outputs,
        )

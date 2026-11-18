import type {
  ABExperiment,
  CampaignCreateRequest,
  CampaignRun,
  CampaignRunAsset,
  CampaignSummary,
  ChannelBudgetSlice,
  StreamCallbacks,
  ViralHook,
} from "@/lib/api/campaigns";

const TONE_META: Record<
  string,
  {
    zh: string;
    cta: string;
    prefix: string;
    colors: { name: string; hex: string; usage: string }[];
  }
> = {
  "cinematic-authoritative": {
    zh: "电影级权威指挥感",
    cta: "立即开启实时指挥舱",
    prefix: "别再用零散工具拼凑增长：",
    colors: [
      { name: "Obsidian Cockpit", hex: "#050816", usage: "深空主画布底板" },
      { name: "Signal Cyan", hex: "#67E8F9", usage: "实时信号高亮" },
      { name: "Solar Amber", hex: "#FFD166", usage: "ROI 收益锚点" },
      { name: "Pulse Coral", hex: "#FF7B72", usage: "关键转化召唤" },
    ],
  },
  "bold-founder": {
    zh: "犀利创始人直言",
    cta: "加入首批创始人内测",
    prefix: "说句得罪同行的大实话：",
    colors: [
      { name: "Carbon Slate", hex: "#090D16", usage: "极简叙事底色" },
      { name: "Founder Flame", hex: "#FF6B4A", usage: "核心观点锋芒" },
      { name: "Electric Lime", hex: "#A3E635", usage: "正向增长曲线" },
      { name: "Pure Chalk", hex: "#F8FAFC", usage: "高密度长文排版" },
    ],
  },
  "playful-viral": {
    zh: "高网感破圈种草",
    cta: "评论区扣“求同款”领方案",
    prefix: "救命！原来真的有人把这件事做成了自动挡：",
    colors: [
      { name: "Midnight Pop", hex: "#0F1026", usage: "高对比舞台背景" },
      { name: "Neon Rose", hex: "#FB7185", usage: "情绪反转爆点" },
      { name: "Cyber Mint", hex: "#34D399", usage: "爽感结果高亮" },
      { name: "Lemon Spark", hex: "#FACC15", usage: "前3秒大字字幕" },
    ],
  },
  "technical-sharp": {
    zh: "硬核极客工程风",
    cta: "查看完整架构与实测基准",
    prefix: "拆解底层工作流后，我们砍掉了 78% 的无效动作：",
    colors: [
      { name: "Terminal Void", hex: "#030712", usage: "低噪终端画布" },
      { name: "Matrix Emerald", hex: "#10B981", usage: "基准跑分通过态" },
      { name: "Ice Blue", hex: "#38BDF8", usage: "管线拓扑连线" },
      { name: "Steel Mist", hex: "#94A3B8", usage: "技术参数指标" },
    ],
  },
  "warm-lifestyle": {
    zh: "真实温度感种草",
    cta: "领取你的专属温和增长手册",
    prefix: "把焦虑留给过去，这才是团队真正需要的从容节奏：",
    colors: [
      { name: "Warm Espresso", hex: "#14110F", usage: "温润暗调画布" },
      { name: "Champagne Gold", hex: "#FCD34D", usage: "品质视觉高光" },
      { name: "Terracotta Blush", hex: "#FDBA74", usage: "故事卡片点缀" },
      { name: "Sage Glow", hex: "#6EE7B7", usage: "可持续信任徽章" },
    ],
  },
};

function computeClientBudgetSlices(
  channels: string[],
  budgetUsd: number,
): ChannelBudgetSlice[] {
  const effectiveChannels =
    channels.length > 0 ? channels : ["小红书", "抖音短视频", "X / Twitter", "Product Hunt"];
  const weights = effectiveChannels.map((_, idx) => Math.max(0.12, 0.34 - idx * 0.05));
  const sumWeights = weights.reduce((acc, v) => acc + v, 0) || 1;

  const exactPcts = weights.map((w) => (w / sumWeights) * 100);
  const floorTenths = exactPcts.map((p) => Math.floor(p * 10));
  const remTenths = 1000 - floorTenths.reduce((a, b) => a + b, 0);
  const pctOrder = effectiveChannels
    .map((_, i) => i)
    .sort((a, b) => exactPcts[b] * 10 - floorTenths[b] - (exactPcts[a] * 10 - floorTenths[a]));
  for (let i = 0; i < remTenths && i < pctOrder.length; i += 1) {
    floorTenths[pctOrder[i]] += 1;
  }

  const exactUsd = weights.map((w) => (budgetUsd * w) / sumWeights);
  const floorUsd = budgetUsd === 0 ? weights.map(() => 0) : exactUsd.map((u) => Math.floor(u));
  const remUsd = budgetUsd === 0 ? 0 : budgetUsd - floorUsd.reduce((a, b) => a + b, 0);
  const usdOrder = effectiveChannels
    .map((_, i) => i)
    .sort((a, b) => exactUsd[b] - floorUsd[b] - (exactUsd[a] - floorUsd[a]));
  for (let i = 0; i < remUsd && i < usdOrder.length; i += 1) {
    floorUsd[usdOrder[i]] += 1;
  }

  return effectiveChannels.map((label, idx) => ({
    channel: label.toLowerCase().replace(/[^a-z0-9]+/g, "_") || `ch_${idx + 1}`,
    label,
    percentage: floorTenths[idx] / 10,
    amount_usd: floorUsd[idx],
    role_in_funnel: idx === 0 ? "主力痛点种草与破圈拉新" : "精准心智强化与高意向转化收口",
    expected_kpi: idx === 0 ? "收藏互动率 > 8.5%" : "有效留资转化率 > 4.2%",
    pacing:
      budgetUsd === 0
        ? `投入 ${(floorTenths[idx] / 10).toFixed(1)}% 内容产能 · 原生高频互动`
        : `首周测试 $${Math.round(floorUsd[idx] / 2).toLocaleString()} · 达标后次周放量`,
  }));
}

export function buildOfflineAdaptiveRun(payload: CampaignCreateRequest): CampaignRun {
  const toneKey = payload.tone ?? "cinematic-authoritative";
  const tone = TONE_META[toneKey] ?? TONE_META["cinematic-authoritative"];
  const budget = Math.max(0, payload.budget_usd || 0);
  const allocations = computeClientBudgetSlices(payload.channels, budget);
  const goalText = payload.goals[0] ?? "首发声量破圈与高意向留资转化";
  const brandSlug = payload.brand_name.replace(/\s+/g, "");

  const hooks: ViralHook[] = [
    {
      id: "hook-1",
      angle: "反常识破局楔子",
      text: `${tone.prefix}为什么 90% 的 ${payload.target_audience} 卡在「${goalText}」？因为缺了一套像 ${payload.brand_name} 这样的端到端闭环。`,
      target_channel: allocations[0]?.label ?? "小红书",
      curiosity_score: 94,
      urgency_score: 88,
      clarity_score: 92,
      composite_score: 91.7,
    },
    {
      id: "hook-2",
      angle: "预算与ROI实证",
      text: `只用 ${budget > 0 ? `$${budget.toLocaleString()}` : "$0 纯自然流量"} 启动 ${payload.brand_name}，如何面向 ${payload.target_audience} 跑出十倍团队声量？`,
      target_channel: allocations[1]?.label ?? "抖音短视频",
      curiosity_score: 90,
      urgency_score: 91,
      clarity_score: 93,
      composite_score: 91.3,
    },
    {
      id: "hook-3",
      angle: "前后对比反差",
      text: `告别熬夜拼凑碎片方案：${payload.brand_name} 把「${payload.product_summary.slice(0, 28)}」直接变成可执行的增长飞轮。`,
      target_channel: "X / Product Hunt",
      curiosity_score: 89,
      urgency_score: 86,
      clarity_score: 94,
      composite_score: 89.9,
    },
  ];

  const assets: CampaignRunAsset[] = [
    {
      id: "asset-xiaohongshu",
      title: `${payload.brand_name} · 小红书高赞种草笔记`,
      asset_type: "copy",
      channel: "xiaohongshu",
      status: "ready",
      summary: "痛点代入 + 三大差异化亮点 + 评论区钩子词。",
      content: `📌 标题：${hooks[0].text.slice(0, 34)}🔥\n\n身为 ${payload.target_audience}，最怕投入大量时间精力却看不到转化闭环！\n直到全面切换至 **${payload.brand_name}** ——\n${payload.product_summary}\n\n✨ 核心亮点：\n1️⃣ 精准定位破局，拒绝盲目试错\n2️⃣ 多渠道种草文案与短视频分镜一键成稿\n3️⃣ 预算精算到每个渠道与 A/B 实验\n\n👇 ${tone.cta}！评论区扣【${brandSlug}】领完整实战模板！`,
      call_to_action: `评论区回复【${brandSlug}】领取模板`,
      tags: [`#${brandSlug}`, "#增长实战", "#效率神器", "#创业干货"],
      estimated_engagement: "预计收藏率 8.8% - 11.5%",
    },
    {
      id: "asset-douyin",
      title: `${payload.brand_name} · 抖音黄金3秒短视频脚本`,
      asset_type: "video",
      channel: "douyin_script",
      status: "ready",
      summary: "0-3s 视觉钩子 + 3-12s 痛点放大 + 12-28s 实机演示 + 28-40s 转化收口。",
      content: `🎬 《${payload.brand_name} · 40秒高转化分镜脚本》（${tone.zh}）\n\n【00:00 - 00:03 黄金3秒】\n画面：满屏杂乱文档瞬间坍缩为 ${payload.brand_name} 实时指挥台\n口播：“${hooks[1].text}”\n\n【00:03 - 00:12 痛点冲突】\n画面：快切改稿崩溃与低效投放后台\n口播：“做 ${payload.target_audience} 最怕预算花出去连水花都没有！”\n\n【00:12 - 00:28 核心演示】\n画面：推轨特写 ${payload.brand_name} —— ${payload.product_summary}\n\n【00:28 - 00:40 行动召唤】\n口播：“点击左下角链接，${tone.cta}！”`,
      call_to_action: tone.cta,
      tags: [`#${brandSlug}`, "#短视频脚本", "#工作流揭秘"],
      estimated_engagement: "预计3秒完播率 48%+",
    },
    {
      id: "asset-x-thread",
      title: `${payload.brand_name} · X / Twitter 7段式首发线程`,
      asset_type: "copy",
      channel: "x_thread",
      status: "ready",
      summary: "7段式创始人叙事线程：痛点、破局楔子、实机亮点与转发钩子。",
      content: `1/7 🧵 ${hooks[0].text}\n\n2/7 我们专为 ${payload.target_audience} 打造了 **${payload.brand_name}**：${payload.product_summary}\n\n3/7 在 $${budget.toLocaleString()} 启动预算下，7 个专业营销智能体协同输出定位、钩子、全渠道脚本与预算排期。\n\n4/7 核心战役目标：${payload.goals.join(" / ") || goalText}\n\n7/7 ⚡ ${tone.cta} —— 转发首推获取专属增长诊断！`,
      call_to_action: tone.cta,
      tags: ["#BuildInPublic", "#ProductLaunch", `#${brandSlug}`],
      estimated_engagement: "预计展开率 12.1%+",
    },
    {
      id: "asset-product-hunt",
      title: `${payload.brand_name} · Product Hunt 冲榜首发包`,
      asset_type: "copy",
      channel: "product_hunt",
      status: "ready",
      summary: "60字符 Tagline + Maker 首评故事模板。",
      content: `🚀 Product Hunt Launch Kit — ${payload.brand_name}\n• Tagline: High-converting 7-agent growth engine for modern teams\n• Maker Comment:\nHey Product Hunt! 👋 We built ${payload.brand_name} for ${payload.target_audience}. ${payload.product_summary}\nTry it live today — ${tone.cta}!`,
      call_to_action: tone.cta,
      tags: ["#ProductHunt", "#LaunchDay"],
      estimated_engagement: "冲刺当日 Top 3",
    },
    {
      id: "asset-landing-hero",
      title: `${payload.brand_name} · 高转化着陆页首屏方案`,
      asset_type: "landing",
      channel: "landing_hero",
      status: "ready",
      summary: "Eyebrow + H1 主标题 + 副标题 + 双按钮 CTA。",
      content: `[Eyebrow] 专为 ${payload.target_audience} 打造 · ${tone.zh}\n[H1] 用 ${payload.brand_name} 把每一分预算变成确定性增长飞轮\n[Subheadline] ${payload.product_summary}\n[Primary CTA] ${tone.cta} →`,
      call_to_action: tone.cta,
      tags: ["#LandingPage", "#CRO"],
      estimated_engagement: "预计首屏注册率 13.5%+",
    },
    {
      id: "asset-visual-storyboard",
      title: `${payload.brand_name} · 视觉导演分镜与色板规范`,
      asset_type: "image",
      channel: "visual_storyboard",
      status: "ready",
      summary: "四色品牌 Token 系统 + AI 主视觉 Prompt + 4幕动态分镜。",
      content: `🎨 风格调性：${tone.zh}\n🌈 品牌色板：${tone.colors.map((c) => `${c.name} (${c.hex})`).join(" | ")}\n🖼️ Hero Prompt: Cinematic dark glassmorphic command interface for ${payload.brand_name}, glowing ${tone.colors[1].hex} telemetry, 8k editorial render --ar 16:9`,
      call_to_action: "复制至 Midjourney / Runway 渲染视觉资产",
      tags: ["#ArtDirection", "#Storyboard"],
      estimated_engagement: "提升停留时长 30%+",
    },
  ];

  const baseImpr = Math.round(28_000 + (budget / 9.2) * 1000);
  const reachStr =
    baseImpr >= 1_000_000
      ? `${(baseImpr / 1_000_000).toFixed(2)}M`
      : `${(baseImpr / 1_000).toFixed(1)}K`;
  const lowStr =
    baseImpr * 0.82 >= 1_000_000
      ? `${((baseImpr * 0.82) / 1_000_000).toFixed(2)}M`
      : `${((baseImpr * 0.82) / 1_000).toFixed(1)}K`;
  const highStr =
    baseImpr * 1.24 >= 1_000_000
      ? `${((baseImpr * 1.24) / 1_000_000).toFixed(2)}M`
      : `${((baseImpr * 1.24) / 1_000).toFixed(1)}K`;

  const abMatrix: ABExperiment[] = [
    {
      id: "exp-hook-angle",
      channel: allocations[0]?.label ?? "小红书",
      variable: "首屏 3 秒钩子切角",
      hypothesis: `反常识认知切角比常规功能罗列更能吸引 ${payload.target_audience}`,
      variant_a: `A组：${hooks[0].text.slice(0, 32)}…`,
      variant_b: `B组：${hooks[1].text.slice(0, 32)}…`,
      primary_metric: "3秒完播 / 展开率",
      target_uplift: "+24% CTR",
    },
    {
      id: "exp-cta-copy",
      channel: "Landing Hero",
      variable: "主行动按钮文案",
      hypothesis: `匹配【${tone.zh}】的低门槛承诺可显著提升首屏转化`,
      variant_a: `A组：“${tone.cta}”`,
      variant_b: "B组：“立即免费注册”",
      primary_metric: "注册转化率",
      target_uplift: "+18% CVR",
    },
  ];

  const agents = [
    {
      key: "market_strategist",
      name: "Nova",
      role: "Market Strategist",
      zh_role: "市场策略总监",
      order: 1,
      status: "completed",
      goal: "确立品类定位、差异化竞争楔子与战役总纲。",
      focus: `${payload.brand_name} 差异化破局定位与跨渠道叙事总纲`,
      backstory: "擅长品类设计与高势能首发的策略架构师。",
      tools: ["category_framing", "competitive_wedge_matrix"],
      duration_ms: 190,
    },
    {
      key: "audience_psychologist",
      name: "Echo",
      role: "Audience Psychologist",
      zh_role: "受众心理洞察官",
      order: 2,
      status: "completed",
      goal: "拆解 ICP 核心画像、痛点触发器与渴望锚点。",
      focus: `深度建模 ${payload.target_audience} 的痛点与决策顾虑`,
      backstory: "专注社区语料挖掘与购买心理动机的洞察专家。",
      tools: ["persona_clustering", "pain_trigger_mining"],
      duration_ms: 210,
    },
    {
      key: "hook_architect",
      name: "Spark",
      role: "Hook Architect",
      zh_role: "爆款钩子架构师",
      order: 3,
      status: "completed",
      goal: "打造高好奇心、高紧迫感、高清晰度的爆款钩子。",
      focus: `榜首钩子综合评分 ${hooks[0].composite_score}/100`,
      backstory: "深谙前三秒留存规律的病毒传播架构师。",
      tools: ["hook_matrix", "curiosity_gap_scorer"],
      duration_ms: 180,
    },
    {
      key: "copywriter",
      name: "Lyra",
      role: "Copywriter",
      zh_role: "多渠道首席文案",
      order: 4,
      status: "completed",
      goal: "输出小红书、抖音脚本、X 线程、Product Hunt 与着陆页文案。",
      focus: `已按【${tone.zh}】生成 5 套原生发布文案`,
      backstory: "精通硅谷冲榜叙事与中文种草生态的双语首席文案。",
      tools: ["xhs_seeding_studio", "script_writer", "social_thread_writer"],
      duration_ms: 290,
    },
    {
      key: "visual_director",
      name: "Astra",
      role: "Visual Director",
      zh_role: "视觉与分镜导演",
      order: 5,
      status: "completed",
      goal: "制定美术指导、四色系统与动态视频分镜表。",
      focus: `主高亮色 ${tone.colors[1].hex} · 4幕实机对比分镜`,
      backstory: "融合暗黑玻璃拟态与高节奏短视频运镜的创意总监。",
      tools: ["art_direction_system", "storyboard_director"],
      duration_ms: 230,
    },
    {
      key: "channel_growth_planner",
      name: "Flux",
      role: "Channel Growth Planner",
      zh_role: "渠道增长与预算规划师",
      order: 6,
      status: "completed",
      goal: "动态测算渠道预算分配与三阶段上线排期。",
      focus: `$${budget.toLocaleString()} 精确分配至 ${allocations.length} 个核心阵地`,
      backstory: "严守单元经济模型的全漏斗增长操盘手。",
      tools: ["budget_allocator", "launch_sequencer"],
      duration_ms: 205,
    },
    {
      key: "performance_analyst",
      name: "Pulse",
      role: "Performance Analyst",
      zh_role: "效果预测与实验分析师",
      order: 7,
      status: "completed",
      goal: "预测曝光/CTR/CPA/ROAS区间，输出风险预警与A/B实验矩阵。",
      focus: `战役就绪度 88/100 · 预计曝光 ${lowStr} - ${highStr}`,
      backstory: "以数据区间校准与快速赛马著称的增长科学家。",
      tools: ["kpi_forecaster", "ab_matrix_designer"],
      duration_ms: 240,
    },
  ];

  const messages = agents.map((ag, idx) => ({
    id: `msg-local-${idx + 1}`,
    agent_key: ag.key,
    agent_name: ag.name,
    stage: ag.key,
    content: ag.focus,
    timestamp: `00:0${idx + 1}`,
  }));

  return {
    campaign_id: `cmp-local-${Date.now().toString(36)}`,
    created_at: new Date().toISOString(),
    title: `${payload.brand_name} · 全域爆款增长作战方案`,
    status: "completed",
    brief: payload,
    runtime: {
      provider: "client-adaptive",
      mode: "client-adaptive",
      tone: toneKey,
      tone_label: tone.zh,
      strategy_summary: `围绕【${tone.zh}】调性，面向 ${payload.target_audience} 打通从高分钩子、跨平台种草到 $${budget.toLocaleString()} 渠道精算的完整增长闭环。`,
      channel_mix: allocations.map((a) => a.label),
      readiness_score: 88,
      citations: [],
    },
    agents,
    messages,
    assets,
    positioning: {
      category_frame: `${payload.brand_name} · 新一代高杠杆增长标杆`,
      competitive_wedge: `告别低效试错，将「${payload.product_summary}」直接转化为可验证的业务增长结果。`,
      campaign_thesis: `以【${tone.zh}】打穿 ${payload.target_audience} 核心心智，集中火力攻克「${goalText}」。`,
      elevator_pitch: `${payload.brand_name} 帮助 ${payload.target_audience} 用更少预算跑出更高转化闭环。`,
      value_pillars: [
        `差异化心智锚点：深度绑定 ${payload.brand_name} 核心能力`,
        "30秒即时价值证明：首屏与前3秒钩子高度同频",
        "全渠道原生适配：小红书、抖音、X 与 Product Hunt 协同放量",
      ],
    },
    audience_insights: {
      psychographic_summary: `${payload.target_audience} 需要具象的结果证明与可直接复用的实战SOP。`,
      personas: [
        {
          name: `核心先锋人群 · ${payload.target_audience}`,
          segment_tag: "Primary ICP",
          profile: `高度关注 ROI 与执行效率的 ${payload.target_audience}`,
          core_pain: "内容产出慢、渠道分散且缺乏可量化的实验闭环",
          desire_trigger: `借助 ${payload.brand_name} 在首周跑出亮眼转化基准`,
          buying_objection: "担心迁移成本与实际落地效果",
          winning_angle: `${tone.prefix}用真实实机演示消除试错顾虑`,
        },
      ],
      pain_triggers: ["重复低效试错消耗团队心力", "渠道预算分配缺乏量化依据"],
      desire_hooks: ["一套方案打通全渠道首发", "清晰可控的 CPA 与 ROAS 预期"],
    },
    viral_hooks: hooks,
    visual_direction: {
      creative_concept: `采用【${tone.zh}】高对比度玻璃驾驶舱视觉体系，强化截图传播力。`,
      mood_keywords: ["深色玻璃拟态", "实时信号流", "高对比排版"],
      color_palette: tone.colors,
      hero_image_prompt: `Cinematic product launch key visual for ${payload.brand_name}, ${tone.colors[1].hex} telemetry accents, studio lighting --ar 16:9`,
      storyboard_frames: [
        {
          scene: 1,
          window: "00:00 - 00:03",
          visual_prompt: `${payload.brand_name} 核心徽标暗场点亮 + 痛点大字反差切入`,
          camera_motion: "Snap Zoom-in 快速推进",
          voiceover: hooks[0].text,
        },
        {
          scene: 2,
          window: "00:03 - 00:18",
          visual_prompt: "7大智能体管线依次点亮并同步展开多渠道种草资产与预算条",
          camera_motion: "Smooth Parallax 平滑横移",
          voiceover: payload.product_summary,
        },
        {
          scene: 3,
          window: "00:18 - 00:35",
          visual_prompt: `定格核心收益指标卡片与主行动按钮（${tone.colors[1].hex}）`,
          camera_motion: "Slow Pull-back 定格收口",
          voiceover: tone.cta,
        },
      ],
    },
    budget_plan: {
      total_budget_usd: budget,
      budget_tier: budget === 0 ? "bootstrap-organic" : budget < 3000 ? "lean-seed" : "growth-launch",
      strategy_note:
        budget === 0
          ? "$0 纯自然流量冷启动模式：聚焦高赞内容与社群裂变（百分比代表精力配比）。"
          : `$${budget.toLocaleString()} 动态精算配比：优先保障核心种草阵地与高意向转化收口。`,
      allocations,
      launch_timeline: [
        {
          phase: "Phase 1 · 预热蓄水",
          window: "T-7 ~ T-1",
          focus: "悬念造势、高分钩子小流量测试与着陆页埋点验收",
          deliverables: ["发布幕后构建预告帖", "锁定冠军钩子与首屏文案"],
        },
        {
          phase: "Phase 2 · 首发引爆",
          window: "Launch Day (T+0)",
          focus: "多渠道同步首发冲榜与评论区高频互动承接",
          deliverables: ["主力渠道首发帖上线", "每2小时战报社交证明扩散"],
        },
        {
          phase: "Phase 3 · 赛马放量",
          window: "T+1 ~ T+14",
          focus: "基于 CTR 与 CPA 淘汰弱势素材，追投高 ROI 渠道",
          deliverables: ["执行首轮 A/B 胜出组加注", "沉淀真实用户口碑案例"],
        },
      ],
    },
    analytics: {
      projected_reach: reachStr,
      estimated_ctr: "4.6%",
      projected_roas: budget > 0 ? "4.3x" : "∞ (有机增长)",
      active_experiments: abMatrix.length,
      projected_impressions_range: `${lowStr} - ${highStr}`,
      estimated_ctr_range: "3.9% - 5.4%",
      projected_cpa_usd: budget > 0 ? "$9.5 - $15.8" : "$0.00 (纯自然获客)",
      projected_roas_range: budget > 0 ? "3.5x - 5.2x" : "纯自然冷启动",
      readiness_score: 88,
      risk_flags: [
        budget === 0
          ? "零买量预算模式：首周需保持高密度创始人社区互动以撬动算法推荐。"
          : "首48小时监控预警：若主力渠道前3秒留存低于预期，立即切换第2顺位钩子。",
      ],
      ab_test_matrix: abMatrix,
    },
    agent_outputs: agents.map((ag) => ({
      agent_key: ag.key,
      agent_name: ag.name,
      role: ag.role,
      zh_role: ag.zh_role,
      order: ag.order,
      status: "completed",
      duration_ms: ag.duration_ms,
      headline: ag.focus,
      summary: ag.goal,
      deliverables: [ag.focus],
    })),
  };
}

export async function simulateOfflineStream(
  payload: CampaignCreateRequest,
  callbacks: StreamCallbacks,
): Promise<CampaignRun> {
  const run = buildOfflineAdaptiveRun(payload);
  callbacks.onRunStarted?.({
    brand_name: payload.brand_name,
    total_agents: run.agents.length,
    provider: "client-adaptive",
  });

  for (let i = 0; i < run.agents.length; i += 1) {
    const ag = run.agents[i];
    const msg = run.messages[i];
    callbacks.onAgentStarted?.({
      step: i + 1,
      total_steps: run.agents.length,
      agent_key: ag.key,
      agent_name: ag.name,
      role: ag.role,
      zh_role: ag.zh_role,
      focus: ag.focus,
    });
    await new Promise((resolve) => setTimeout(resolve, 90));
    if (msg) {
      callbacks.onAgentProgress?.({
        step: i + 1,
        total_steps: run.agents.length,
        agent_key: ag.key,
        agent_name: ag.name,
        progress_pct: Math.round(((i + 0.5) / run.agents.length) * 100),
        message: msg,
      });
    }
    await new Promise((resolve) => setTimeout(resolve, 70));
    callbacks.onAgentCompleted?.({
      step: i + 1,
      total_steps: run.agents.length,
      agent_key: ag.key,
      agent_name: ag.name,
      status: "completed",
      duration_ms: ag.duration_ms ?? 200,
      progress_pct: Math.round(((i + 1) / run.agents.length) * 100),
    });
  }

  callbacks.onRunCompleted?.(run);
  return run;
}

export function synthesizePlaybookMarkdownClient(run: CampaignRun): string {
  const lines: string[] = [
    `# ${run.title}`,
    "",
    `> **Campaign ID**: \`${run.campaign_id}\` | **Budget**: $${run.brief.budget_usd.toLocaleString()} USD | **Readiness**: **${run.analytics.readiness_score ?? 88}/100**`,
    "",
    "## 1. 战役简报与定位 (Positioning)",
    `- **品牌**: ${run.brief.brand_name}`,
    `- **简介**: ${run.brief.product_summary}`,
    `- **受众**: ${run.brief.target_audience}`,
    run.positioning ? `- **核心主张**: ${run.positioning.campaign_thesis}` : "",
    "",
    "## 2. 病毒钩子矩阵 (Viral Hooks)",
    ...(run.viral_hooks ?? []).map(
      (h, idx) => `- **#${idx + 1} [${h.composite_score}分 | ${h.angle}]** ${h.text}`,
    ),
    "",
    "## 3. 全渠道内容资产 (Multi-Channel Assets)",
    ...run.assets.flatMap((a) => [
      `### ${a.title}`,
      a.summary,
      "```text",
      a.content || a.summary,
      "```",
      "",
    ]),
    "## 4. 渠道预算分配 (Budget Plan)",
    ...(run.budget_plan?.allocations ?? []).map(
      (s) => `- **${s.label}**: $${s.amount_usd.toLocaleString()} (${s.percentage}%) — ${s.role_in_funnel}`,
    ),
    "",
    "## 5. 效果预测与 A/B 实验矩阵 (Analytics)",
    `- **预计触达**: ${run.analytics.projected_impressions_range ?? run.analytics.projected_reach}`,
    `- **预计 CTR**: ${run.analytics.estimated_ctr_range ?? run.analytics.estimated_ctr}`,
    `- **预计 ROAS**: ${run.analytics.projected_roas_range ?? run.analytics.projected_roas}`,
  ];
  return lines.filter((line) => line !== undefined).join("\n");
}

export function listOfflineShowcaseSummaries(): CampaignSummary[] {
  return [
    {
      campaign_id: "cmp-showcase-001",
      title: "ViralForge AI · Product Hunt 全球首发战役",
      brand_name: "ViralForge AI",
      status: "completed",
      created_at: "2026-04-08T22:10:00Z",
      budget_usd: 6000,
      tone: "cinematic-authoritative",
      readiness_score: 93,
      channel_mix: ["Product Hunt", "X / Twitter", "小红书", "抖音短视频"],
      headline_metric: "就绪度 93/100 · 预估 ROAS 4.6x",
    },
    {
      campaign_id: "cmp-showcase-002",
      title: "Lumina Note · 创作者增长种草冲刺",
      brand_name: "Lumina Note",
      status: "completed",
      created_at: "2026-04-09T08:35:00Z",
      budget_usd: 3500,
      tone: "playful-viral",
      readiness_score: 89,
      channel_mix: ["小红书", "抖音短视频", "Email"],
      headline_metric: "就绪度 89/100 · 预估 CTR 4.9%",
    },
  ];
}

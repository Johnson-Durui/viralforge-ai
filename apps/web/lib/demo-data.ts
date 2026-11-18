export type DemoAgent = {
  id: string;
  name: string;
  title: string;
  enRole: string;
  avatar: string;
  status: string;
  focus: string;
  description: string;
  tint: string;
};

export type DemoMessage = {
  id: string;
  agentId: string;
  agentName: string;
  content: string;
  timestamp: string;
};

export type DemoAsset = {
  id: string;
  title: string;
  type: string;
  channel: string;
  summary: string;
  content: string;
  status: string;
};

export const demoCampaign = {
  campaignName: "ViralForge AI · 7-Agent 全球首发冲刺",
  agents: [
    {
      id: "market_strategist",
      name: "Nova",
      title: "市场策略总监",
      enRole: "Market Strategist",
      avatar: "N",
      status: "已完成",
      focus: "确立“7-Agent 自治营销指挥舱”品类楔子，击穿传统碎片化工具心智。",
      description:
        "Nova 负责确立市场定位、差异化竞争楔子与统领全渠道的战役总纲。",
      tint: "rgba(103, 232, 249, 0.2)",
    },
    {
      id: "audience_psychologist",
      name: "Echo",
      title: "受众心理洞察官",
      enRole: "Audience Psychologist",
      avatar: "E",
      status: "已完成",
      focus: "拆解独立开发者、创业者与增长操盘手三大 ICP 画像及购买顾虑。",
      description:
        "Echo 深度挖掘受众真实痛点触发器、社交渴望锚点与社区原生黑话。",
      tint: "rgba(255, 209, 102, 0.2)",
    },
    {
      id: "hook_architect",
      name: "Spark",
      title: "爆款钩子架构师",
      enRole: "Hook Architect",
      avatar: "S",
      status: "已完成",
      focus: "冠军钩子综合评分 92.4/100（好奇心 94 / 紧迫感 89 / 清晰度 93）。",
      description:
        "Spark 专精前 1.5 秒注意力截获，按好奇心、紧迫感与清晰度量化输出爆款钩子。",
      tint: "rgba(251, 113, 133, 0.22)",
    },
    {
      id: "copywriter",
      name: "Lyra",
      title: "多渠道首席文案",
      enRole: "Copywriter",
      avatar: "L",
      status: "已完成",
      focus: "输出小红书种草笔记、抖音黄金3秒脚本、X 7段式线程与 PH 冲榜包。",
      description:
        "Lyra 按不同平台原生语法输出可直接复制发布的成稿文案与高转化首屏方案。",
      tint: "rgba(255, 123, 114, 0.2)",
    },
    {
      id: "visual_director",
      name: "Astra",
      title: "视觉与分镜导演",
      enRole: "Visual Director",
      avatar: "A",
      status: "已完成",
      focus: "锁定深空黑 + 信号青四色 Token 与 4 幕高反差实机分镜脚本。",
      description:
        "Astra 负责美术指导、品牌色板定义、AI 绘图提示词与短视频运镜分镜表。",
      tint: "rgba(167, 139, 250, 0.2)",
    },
    {
      id: "channel_growth_planner",
      name: "Flux",
      title: "渠道增长与预算规划师",
      enRole: "Channel Growth Planner",
      avatar: "F",
      status: "已完成",
      focus: "$6,000 预算动态拆解至小红书、抖音、X 与 Product Hunt 四大阵地。",
      description:
        "Flux 基于真实预算体量与战役目标，精算各渠道配比、漏斗角色与三阶段排期。",
      tint: "rgba(52, 211, 153, 0.2)",
    },
    {
      id: "performance_analyst",
      name: "Pulse",
      title: "效果预测与实验分析师",
      enRole: "Performance Analyst",
      avatar: "P",
      status: "已完成",
      focus: "战役就绪度 92/100 · 预估曝光 540K-810K · 部署 4 组 A/B 实验。",
      description:
        "Pulse 校准曝光/CTR/CPA/ROAS 预测区间，输出风险预警与高杠杆 A/B 实验矩阵。",
      tint: "rgba(96, 165, 250, 0.2)",
    },
  ] as DemoAgent[],
  messages: [
    {
      id: "m-1",
      agentId: "market_strategist",
      agentName: "Nova",
      content: "已锁定核心破局楔子：用“可观测的 7-Agent 协同指挥舱”取代零散 Prompt 拼凑。",
      timestamp: "00:01",
    },
    {
      id: "m-2",
      agentId: "audience_psychologist",
      agentName: "Echo",
      content: "受众洞察显示：精益增长团队最渴望“30秒看到跨渠道成稿与清晰预算回报模型”。",
      timestamp: "00:02",
    },
    {
      id: "m-3",
      agentId: "hook_architect",
      agentName: "Spark",
      content: "榜首钩子评分 92.4/100：“为什么 90% 的新产品死在首发周？缺的不是功能，而是这套增长闭环。”",
      timestamp: "00:03",
    },
    {
      id: "m-4",
      agentId: "copywriter",
      agentName: "Lyra",
      content: "小红书种草笔记、抖音 40 秒分镜脚本、X 7段式线程及 Product Hunt 首评已同步就绪。",
      timestamp: "00:04",
    },
  ] as DemoMessage[],
  assets: [
    {
      id: "a-xhs",
      title: "ViralForge AI · 小红书高赞种草笔记",
      type: "copy",
      channel: "xiaohongshu",
      summary: "痛点场景切入 + 三大核心卖点 + 评论区钩子互动词。",
      content: "📌 标题：熬夜一周写的推广方案，被这套 7-Agent 指挥舱 30 秒秒了🔥",
      status: "已就绪",
    },
    {
      id: "a-dy",
      title: "ViralForge AI · 抖音黄金3秒分镜脚本",
      type: "video",
      channel: "douyin_script",
      summary: "0-3s 反转视觉钩子 + 实机一镜到底推轨 + 强转化 CTA 收口。",
      content: "🎬 00:00-00:03 特写杂乱表格瞬间坍缩为流光指挥舱...",
      status: "已就绪",
    },
    {
      id: "a-ph",
      title: "ViralForge AI · Product Hunt 冲榜首发套装",
      type: "copy",
      channel: "product_hunt",
      summary: "Tagline + Maker 首评故事模板 + 首 6 小时冲榜节奏。",
      content: "🚀 Autonomous 7-agent marketing engine for lean growth teams.",
      status: "已就绪",
    },
  ] as DemoAsset[],
  metrics: [
    { label: "战役就绪度", value: "92 / 100" },
    { label: "预计曝光区间", value: "540K - 810K" },
    { label: "预估 CTR", value: "4.8%" },
    { label: "预估 ROAS", value: "4.6x" },
  ],
};

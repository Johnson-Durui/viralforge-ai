export type DemoAgent = {
  id: string;
  name: string;
  title: string;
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
  type: "copy" | "image" | "video";
  summary: string;
  status: string;
};

export const demoCampaign = {
  campaignName: "ViralForge AI 发布冲刺",
  agents: [
    {
      id: "strategist",
      name: "Nova",
      title: "策略师",
      avatar: "N",
      status: "研究中",
      focus: "把 ViralForge 定位成现代增长团队的电影级营销指挥中心。",
      description:
        "Nova 负责把产品简报整理成清晰的发布主张、市场叙事和跨渠道活动主线。",
      tint: "rgba(103, 232, 249, 0.18)",
    },
    {
      id: "researcher",
      name: "Echo",
      title: "研究员",
      avatar: "E",
      status: "研究中",
      focus: "从 X、Reddit 与创业社区中挖掘高传播语境与发布模式。",
      description:
        "Echo 负责整理实时趋势、竞品切角和受众语言，为整个团队持续补充市场上下文。",
      tint: "rgba(255, 209, 102, 0.18)",
    },
    {
      id: "copywriter",
      name: "Lyra",
      title: "文案师",
      avatar: "L",
      status: "创作中",
      focus: "撰写能让人截图传播的钩子文案、线程、落地页内容和发布邮件。",
      description:
        "Lyra 负责输出锋利的发布叙事、短内容资产以及更偏转化的配套文案。",
      tint: "rgba(255, 123, 114, 0.18)",
    },
    {
      id: "visual-designer",
      name: "Astra",
      title: "视觉设计师",
      avatar: "A",
      status: "创作中",
      focus: "为短视频、社交卡片与预览图设计玻璃驾驶舱风格视觉系统。",
      description:
        "Astra 把策略转成可传播视觉、动效提示词和更有高级感的品牌视觉方向。",
      tint: "rgba(167, 139, 250, 0.18)",
    },
    {
      id: "distributor",
      name: "Flux",
      title: "分发官",
      avatar: "F",
      status: "分发中",
      focus: "把资产改写成适合 X、LinkedIn、TikTok、Instagram 和邮件链路的格式。",
      description:
        "Flux 负责让每个资产都符合平台原生格式、发布时间节奏和实际投放要求。",
      tint: "rgba(52, 211, 153, 0.18)",
    },
    {
      id: "analyst",
      name: "Pulse",
      title: "分析师",
      avatar: "P",
      status: "优化中",
      focus: "基于基准数据预测曝光、点击率和早期 ROAS。",
      description:
        "Pulse 负责监控活动信号、识别异常，并在预算浪费前提出实验建议。",
      tint: "rgba(244, 114, 182, 0.18)",
    },
    {
      id: "optimizer",
      name: "Orbit",
      title: "优化师",
      avatar: "O",
      status: "优化中",
      focus: "通过 A/B 建议与下一步动作推荐，持续闭环优化整个发布系统。",
      description:
        "Orbit 会基于团队输出持续优化创意方向、渠道选择和预算分配。",
      tint: "rgba(96, 165, 250, 0.18)",
    },
  ] as DemoAgent[],
  messages: [
    {
      id: "m-1",
      agentId: "researcher",
      agentName: "Echo",
      content:
        "趋势扫描显示，创业者对“把看不见的 AI 工作流可视化”的产品反应很强，这个界面本身就可以成为传播素材。",
      timestamp: "19:42",
    },
    {
      id: "m-2",
      agentId: "strategist",
      agentName: "Nova",
      content:
        "发布叙事正在转向“玻璃驾驶舱里的营销代理公司”，这个框架比泛化的 AI 自动化更容易占位。",
      timestamp: "19:44",
    },
    {
      id: "m-3",
      agentId: "copywriter",
      agentName: "Lyra",
      content:
        "正在起草一条 7 段式 X 发布线程，主线是从营销失控到掌控一支自治营销团队。",
      timestamp: "19:47",
    },
    {
      id: "m-4",
      agentId: "visual-designer",
      agentName: "Astra",
      content:
        "视觉方案会使用深色玻璃面板、青金色信号线和漂浮智能体头像，最大化截图传播效果。",
      timestamp: "19:49",
    },
    {
      id: "m-5",
      agentId: "distributor",
      agentName: "Flux",
      content:
        "LinkedIn 应强调管理者视角的清晰决策，X 和 TikTok 则可以更强化这种科幻协作感。",
      timestamp: "19:52",
    },
    {
      id: "m-6",
      agentId: "analyst",
      agentName: "Pulse",
      content:
        "如果先讲创始人故事、再讲功能拆解，预计首周触达可提升 28%。",
      timestamp: "19:55",
    },
    {
      id: "m-7",
      agentId: "optimizer",
      agentName: "Orbit",
      content:
        "建议在首页主文案、X 线程开头和 waitlist CTA 上测试“AI 团队”与“自治代理公司”两种表述。",
      timestamp: "19:58",
    },
  ] as DemoMessage[],
  assets: [
    {
      id: "a-1",
      title: "发布线程蓝图",
      type: "copy",
      summary: "围绕创始人痛点、视觉冲击与可信证明设计的 7 段式 X 发布叙事。",
      status: "已就绪",
    },
    {
      id: "a-2",
      title: "首页动效提示词",
      type: "video",
      summary: "用于首页 hero 和 Product Hunt 预告的短循环电影级面板动效。",
      status: "生成中",
    },
    {
      id: "a-3",
      title: "活动快照卡片",
      type: "image",
      summary: "展示实时智能体协作与预测指标的玻璃质感社交卡片。",
      status: "排队中",
    },
  ] as DemoAsset[],
  metrics: [
    { label: "预计触达", value: "1.8M" },
    { label: "首页转化率", value: "14.2%" },
    { label: "预计 ROAS", value: "4.7x" },
    { label: "进行中实验", value: "12" },
  ],
};

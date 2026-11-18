import type { CampaignRun } from "@/lib/api/campaigns";
import { buildOfflineAdaptiveRun } from "@/lib/offline-engine";
import { demoCampaign } from "@/lib/demo-data";

export type DashboardAgent = {
  id: string;
  name: string;
  title: string;
  enRole: string;
  avatar: string;
  status: string;
  rawStatus: string;
  focus: string;
  description: string;
  tint: string;
  durationMs: number;
  deliverables: string[];
};

export type DashboardMessage = {
  id: string;
  agentId: string;
  agentName: string;
  content: string;
  timestamp: string;
};

export type DashboardAsset = {
  id: string;
  title: string;
  type: string;
  channel: string;
  summary: string;
  content: string;
  callToAction: string;
  tags: string[];
  estimatedEngagement: string;
  status: string;
};

export type DashboardMetric = {
  label: string;
  value: string;
  subvalue?: string;
};

export type DashboardCampaignView = {
  campaignId: string;
  campaignName: string;
  title: string;
  status: string;
  strategySummary: string;
  providerLabel: string;
  providerMode: string;
  readinessScore: number;
  channelMix: string[];
  citations: { label: string; url: string }[];
  agents: DashboardAgent[];
  messages: DashboardMessage[];
  assets: DashboardAsset[];
  metrics: DashboardMetric[];
  rawRun: CampaignRun;
};

const VISUALS_BY_AGENT = new Map<
  string,
  { avatar: string; tint: string; description: string; title: string; enRole: string }
>(
  demoCampaign.agents.map((agent) => [
    agent.id,
    {
      avatar: agent.avatar,
      tint: agent.tint,
      description: agent.description,
      title: agent.title,
      enRole: agent.enRole,
    },
  ]),
);

const LEGACY_KEY_ALIAS: Record<string, string> = {
  strategist: "market_strategist",
  researcher: "audience_psychologist",
  "visual-designer": "visual_director",
  distributor: "channel_growth_planner",
  analyst: "performance_analyst",
  optimizer: "performance_analyst",
};

const ROLE_LABELS: Record<string, string> = {
  "Market Strategist": "市场策略总监",
  "Audience Psychologist": "受众心理洞察官",
  "Hook Architect": "爆款钩子架构师",
  Copywriter: "多渠道首席文案",
  "Visual Director": "视觉与分镜导演",
  "Channel Growth Planner": "渠道增长与预算规划师",
  "Performance Analyst": "效果预测与实验分析师",
  Strategist: "市场策略总监",
  Researcher: "受众心理洞察官",
  "Visual Designer": "视觉与分镜导演",
  Distributor: "渠道增长与预算规划师",
  Analyst: "效果预测与实验分析师",
};

const STATUS_LABELS: Record<string, string> = {
  idle: "待命",
  queued: "排队中",
  active: "推演中",
  running: "推演中",
  completed: "已完成",
  ready: "已就绪",
  rendering: "生成中",
  optimizing: "优化中",
};

const ASSET_TYPE_LABELS: Record<string, string> = {
  copy: "图文文案",
  video: "短视频分镜",
  image: "视觉指导",
  landing: "着陆页首屏",
};

function localizeStatus(value: string) {
  return STATUS_LABELS[value.toLowerCase()] ?? value;
}

function localizeProvider(provider: string, mode: string): { label: string; modeLabel: string } {
  if (provider === "xai" || mode === "xai-live") {
    return { label: "xAI Live 实时引擎", modeLabel: "xAI 实时推理" };
  }
  if (provider === "adaptive-engine" || mode === "adaptive-engine") {
    return { label: "Adaptive 智能策略引擎", modeLabel: "零密钥自适应推演" };
  }
  if (provider === "adaptive-fallback" || mode === "adaptive-fallback") {
    return { label: "Adaptive 自动容灾引擎", modeLabel: "离线自适应回退" };
  }
  if (provider === "client-adaptive") {
    return { label: "本地自适应沙盒", modeLabel: "浏览器端推演" };
  }
  return { label: "智能策略引擎", modeLabel: mode || "就绪" };
}

export function buildDemoCampaignView(): DashboardCampaignView {
  const seedRun = buildOfflineAdaptiveRun({
    brand_name: "ViralForge AI",
    product_summary:
      "面向现代增长团队的 7-Agent 自治营销引擎，30 秒打通市场定位、爆款钩子、全渠道脚本与预算精算。",
    target_audience: "独立开发者、SaaS 创始人、新消费增长团队",
    budget_usd: 6000,
    goals: ["冲刺 Product Hunt 当日 Top 3", "沉淀小红书与抖音高转化种草资产"],
    channels: ["小红书", "抖音短视频", "X / Twitter", "Product Hunt"],
    tone: "cinematic-authoritative",
  });
  return buildCampaignView(seedRun);
}

export function buildCampaignView(run: CampaignRun): DashboardCampaignView {
  const strategySummary =
    typeof run.runtime.strategy_summary === "string" && run.runtime.strategy_summary
      ? run.runtime.strategy_summary
      : run.positioning?.campaign_thesis ?? "";

  const provider = typeof run.runtime.provider === "string" ? run.runtime.provider : "adaptive-engine";
  const mode = typeof run.runtime.mode === "string" ? run.runtime.mode : provider;
  const providerMeta = localizeProvider(provider, mode);

  const channelMix = Array.isArray(run.runtime.channel_mix)
    ? run.runtime.channel_mix.filter((value): value is string => typeof value === "string")
    : run.budget_plan?.allocations.map((s) => s.label) ?? run.brief.channels;

  const citations = Array.isArray(run.runtime.citations)
    ? run.runtime.citations.filter(
        (c): c is { label: string; url: string } =>
          typeof c === "object" &&
          c !== null &&
          typeof (c as { label?: unknown }).label === "string" &&
          typeof (c as { url?: unknown }).url === "string",
      )
    : [];

  const stageMap = new Map(
    (run.agent_outputs ?? []).map((item) => [item.agent_key, item]),
  );

  const readinessScore = run.analytics.readiness_score ?? 88;

  return {
    campaignId: run.campaign_id,
    campaignName: run.brief.brand_name,
    title: run.title,
    status: localizeStatus(run.status),
    strategySummary,
    providerLabel: providerMeta.label,
    providerMode: providerMeta.modeLabel,
    readinessScore,
    channelMix,
    citations,
    agents: run.agents.map((agent) => {
      const canonicalKey = LEGACY_KEY_ALIAS[agent.key] ?? agent.key;
      const visuals = VISUALS_BY_AGENT.get(canonicalKey);
      const stageOut = stageMap.get(agent.key) ?? stageMap.get(canonicalKey);

      return {
        id: agent.key,
        name: agent.name,
        title: agent.zh_role || ROLE_LABELS[agent.role] || visuals?.title || agent.role,
        enRole: agent.role,
        avatar: visuals?.avatar ?? agent.name.charAt(0).toUpperCase(),
        status: localizeStatus(agent.status),
        rawStatus: agent.status,
        focus: agent.focus,
        description: visuals?.description ?? agent.backstory,
        tint: visuals?.tint ?? "rgba(103, 232, 249, 0.2)",
        durationMs: agent.duration_ms ?? stageOut?.duration_ms ?? 0,
        deliverables: stageOut?.deliverables ?? [agent.focus],
      };
    }),
    messages: run.messages.map((message) => ({
      id: message.id,
      agentId: message.agent_key,
      agentName: message.agent_name,
      content: message.content,
      timestamp: message.timestamp,
    })),
    assets: run.assets.map((asset) => ({
      id: asset.id,
      title: asset.title,
      type: ASSET_TYPE_LABELS[asset.asset_type] ?? asset.asset_type,
      channel: asset.channel ?? "general",
      summary: asset.summary,
      content: asset.content || asset.summary,
      callToAction: asset.call_to_action ?? "",
      tags: asset.tags ?? [],
      estimatedEngagement: asset.estimated_engagement ?? "",
      status: localizeStatus(asset.status),
    })),
    metrics: [
      {
        label: "战役就绪度评分",
        value: `${readinessScore} / 100`,
        subvalue: readinessScore >= 88 ? "全要素齐备 · 可直接首发" : "建议复核风险提示项",
      },
      {
        label: "预计总曝光",
        value: run.analytics.projected_reach,
        subvalue: run.analytics.projected_impressions_range
          ? `预测区间 ${run.analytics.projected_impressions_range}`
          : "跨渠道加权触达",
      },
      {
        label: "预估点击率 (CTR)",
        value: run.analytics.estimated_ctr,
        subvalue: run.analytics.estimated_ctr_range
          ? `基准区间 ${run.analytics.estimated_ctr_range}`
          : "含冠军钩子增益",
      },
      {
        label: "预估投资回报 (ROAS)",
        value: run.analytics.projected_roas,
        subvalue: run.analytics.projected_cpa_usd
          ? `预估 CPA ${run.analytics.projected_cpa_usd}`
          : `运行中实验 ${run.analytics.active_experiments} 组`,
      },
    ],
    rawRun: run,
  };
}

import type { CampaignRun } from "@/lib/api/campaigns";
import { demoCampaign } from "@/lib/demo-data";

export type DashboardAgent = {
  id: string;
  name: string;
  title: string;
  avatar: string;
  status: string;
  focus: string;
  description: string;
  tint: string;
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
  summary: string;
  status: string;
};

export type DashboardMetric = {
  label: string;
  value: string;
};

export type DashboardCampaignView = {
  campaignName: string;
  title: string;
  status: string;
  strategySummary: string;
  providerLabel: string;
  providerMode: string;
  channelMix: string[];
  citations: { label: string; url: string }[];
  agents: DashboardAgent[];
  messages: DashboardMessage[];
  assets: DashboardAsset[];
  metrics: DashboardMetric[];
};

const VISUALS_BY_AGENT = new Map(
  demoCampaign.agents.map((agent) => [
    agent.id,
    {
      avatar: agent.avatar,
      tint: agent.tint,
      description: agent.description,
    },
  ]),
);

const ROLE_LABELS: Record<string, string> = {
  Strategist: "策略师",
  Researcher: "研究员",
  Copywriter: "文案师",
  "Visual Designer": "视觉设计师",
  Distributor: "分发官",
  Analyst: "分析师",
  Optimizer: "优化师",
};

const STATUS_LABELS: Record<string, string> = {
  active: "运行中",
  running: "运行中",
  completed: "已完成",
  optimizing: "优化中",
  researching: "研究中",
  designing: "创作中",
  publishing: "分发中",
  queued: "排队中",
  rendering: "生成中",
  ready: "已就绪",
  demo: "演示模式",
};

const ASSET_TYPE_LABELS: Record<string, string> = {
  copy: "文案",
  image: "图片",
  video: "视频",
};

function localizeStatus(value: string) {
  return STATUS_LABELS[value] ?? value;
}

function localizeRole(value: string) {
  return ROLE_LABELS[value] ?? value;
}

function localizeAssetType(value: string) {
  return ASSET_TYPE_LABELS[value] ?? value;
}

function localizeProviderMode(value: string) {
  if (value === "xai-live") {
    return "xAI 实时生成";
  }
  if (value === "demo") {
    return "演示预览";
  }
  if (value === "demo-fallback") {
    return "演示回退";
  }
  return value;
}

export function buildDemoCampaignView(): DashboardCampaignView {
  return {
    campaignName: demoCampaign.campaignName,
    title: demoCampaign.campaignName,
    status: "演示模式",
    strategySummary:
      "当前展示的是默认演示视图，用来预览电影感营销团队面板在实时运行前的整体效果。",
    providerLabel: "演示模式",
    providerMode: "演示预览",
    channelMix: ["X", "LinkedIn", "TikTok", "Email"],
    citations: [],
    agents: demoCampaign.agents.map((agent) => ({
      ...agent,
        id: agent.id,
    })),
    messages: demoCampaign.messages.map((message) => ({
      id: message.id,
      agentId: message.agentId,
      agentName: message.agentName,
      content: message.content,
      timestamp: message.timestamp,
    })),
    assets: demoCampaign.assets.map((asset) => ({
      id: asset.id,
      title: asset.title,
      type: asset.type,
      summary: asset.summary,
      status: asset.status,
    })),
    metrics: demoCampaign.metrics,
  };
}

export function buildCampaignView(run: CampaignRun): DashboardCampaignView {
  const strategySummary =
    typeof run.runtime.strategy_summary === "string" ? run.runtime.strategy_summary : "";
  const provider = typeof run.runtime.provider === "string" ? run.runtime.provider : "unknown";
  const mode = typeof run.runtime.mode === "string" ? run.runtime.mode : "unknown";
  const channelMix = Array.isArray(run.runtime.channel_mix)
    ? run.runtime.channel_mix.filter((value): value is string => typeof value === "string")
    : [];
  const citations = Array.isArray(run.runtime.citations)
    ? run.runtime.citations
        .filter(
          (
            citation,
          ): citation is {
            label: string;
            url: string;
          } =>
            typeof citation === "object" &&
            citation !== null &&
            typeof citation.label === "string" &&
            typeof citation.url === "string",
        )
    : [];

  return {
    campaignName: run.brief.brand_name,
    title: run.title,
    status: run.status,
    strategySummary,
    providerLabel: provider === "xai" ? "xAI 实时模式" : "演示回退",
    providerMode: localizeProviderMode(mode),
    channelMix,
    citations,
    agents: run.agents.map((agent) => {
      const visuals = VISUALS_BY_AGENT.get(agent.key);

      return {
        id: agent.key,
        name: agent.name,
        title: localizeRole(agent.role),
        avatar: visuals?.avatar ?? agent.name.charAt(0).toUpperCase(),
        status: localizeStatus(agent.status),
        focus: agent.focus,
        description: visuals?.description ?? agent.backstory,
        tint: visuals?.tint ?? "rgba(103, 232, 249, 0.18)",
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
      type: localizeAssetType(asset.asset_type),
      summary: asset.summary,
      status: localizeStatus(asset.status),
    })),
    metrics: [
      { label: "预计触达", value: run.analytics.projected_reach },
      { label: "预计点击率", value: run.analytics.estimated_ctr },
      { label: "预计 ROAS", value: run.analytics.projected_roas },
      { label: "进行中实验", value: String(run.analytics.active_experiments) },
    ],
  };
}

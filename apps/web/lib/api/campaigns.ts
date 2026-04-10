export type CampaignCreateRequest = {
  brand_name: string;
  product_summary: string;
  target_audience: string;
  budget_usd: number;
  goals: string[];
  channels: string[];
};

export type CampaignRunAgent = {
  key: string;
  name: string;
  role: string;
  status: string;
  goal: string;
  focus: string;
  backstory: string;
  tools: string[];
};

export type CampaignRunMessage = {
  id: string;
  agent_key: string;
  agent_name: string;
  stage: string;
  content: string;
  timestamp: string;
};

export type CampaignRunAsset = {
  id: string;
  title: string;
  asset_type: string;
  status: string;
  summary: string;
  preview_url: string | null;
};

export type CampaignRunAnalytics = {
  projected_reach: string;
  estimated_ctr: string;
  projected_roas: string;
  active_experiments: number;
};

export type CampaignRun = {
  campaign_id: string;
  title: string;
  status: string;
  brief: CampaignCreateRequest;
  runtime: Record<string, unknown>;
  agents: CampaignRunAgent[];
  messages: CampaignRunMessage[];
  assets: CampaignRunAsset[];
  analytics: CampaignRunAnalytics;
};

export type CampaignSummary = {
  campaign_id: string;
  title: string;
  status: string;
  created_at: string;
  channel_mix: string[];
  headline_metric: string;
};

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ?? "http://127.0.0.1:8000";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || `Request failed with status ${response.status}`);
  }

  return (await response.json()) as T;
}

export function previewCampaign(payload: CampaignCreateRequest) {
  return requestJson<CampaignRun>("/api/campaigns/preview", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getCampaignHistory() {
  return requestJson<CampaignSummary[]>("/api/campaigns/history");
}


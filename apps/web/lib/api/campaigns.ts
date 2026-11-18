export type BrandTone =
  | "cinematic-authoritative"
  | "bold-founder"
  | "playful-viral"
  | "technical-sharp"
  | "warm-lifestyle";

export type CampaignCreateRequest = {
  brand_name: string;
  product_summary: string;
  target_audience: string;
  budget_usd: number;
  goals: string[];
  channels: string[];
  tone?: BrandTone | string;
  primary_goal?: string;
};

export type PositioningThesis = {
  category_frame: string;
  competitive_wedge: string;
  campaign_thesis: string;
  elevator_pitch: string;
  value_pillars: string[];
};

export type PersonaSegment = {
  name: string;
  segment_tag: string;
  profile: string;
  core_pain: string;
  desire_trigger: string;
  buying_objection: string;
  winning_angle: string;
};

export type AudiencePsychology = {
  psychographic_summary: string;
  personas: PersonaSegment[];
  pain_triggers: string[];
  desire_hooks: string[];
};

export type ViralHook = {
  id: string;
  angle: string;
  text: string;
  target_channel: string;
  curiosity_score: number;
  urgency_score: number;
  clarity_score: number;
  composite_score: number;
};

export type CampaignRunAsset = {
  id: string;
  title: string;
  asset_type: string;
  status: string;
  summary: string;
  preview_url?: string | null;
  channel?: string;
  content?: string;
  call_to_action?: string;
  tags?: string[];
  estimated_engagement?: string;
};

export type ColorSwatch = {
  name: string;
  hex: string;
  usage: string;
};

export type StoryboardFrame = {
  scene: number;
  window: string;
  visual_prompt: string;
  camera_motion: string;
  voiceover: string;
};

export type VisualDirection = {
  creative_concept: string;
  mood_keywords: string[];
  color_palette: ColorSwatch[];
  hero_image_prompt: string;
  storyboard_frames: StoryboardFrame[];
};

export type ChannelBudgetSlice = {
  channel: string;
  label: string;
  percentage: number;
  amount_usd: number;
  role_in_funnel: string;
  expected_kpi: string;
  pacing: string;
};

export type TimelinePhase = {
  phase: string;
  window: string;
  focus: string;
  deliverables: string[];
};

export type BudgetAllocationPlan = {
  total_budget_usd: number;
  budget_tier: string;
  strategy_note: string;
  allocations: ChannelBudgetSlice[];
  launch_timeline: TimelinePhase[];
};

export type ABExperiment = {
  id: string;
  channel: string;
  variable: string;
  hypothesis: string;
  variant_a: string;
  variant_b: string;
  primary_metric: string;
  target_uplift: string;
};

export type CampaignRunAnalytics = {
  projected_reach: string;
  estimated_ctr: string;
  projected_roas: string;
  active_experiments: number;
  projected_impressions_range?: string;
  estimated_ctr_range?: string;
  projected_cpa_usd?: string;
  projected_roas_range?: string;
  readiness_score?: number;
  risk_flags?: string[];
  ab_test_matrix?: ABExperiment[];
};

export type CampaignRunAgent = {
  key: string;
  name: string;
  role: string;
  zh_role?: string;
  order?: number;
  status: string;
  goal: string;
  focus: string;
  backstory: string;
  tools: string[];
  duration_ms?: number;
  headline_output?: string;
};

export type CampaignRunMessage = {
  id: string;
  agent_key: string;
  agent_name: string;
  stage: string;
  content: string;
  timestamp: string;
};

export type AgentStageOutput = {
  agent_key: string;
  agent_name: string;
  role: string;
  zh_role: string;
  order: number;
  status: string;
  duration_ms: number;
  headline: string;
  summary: string;
  deliverables: string[];
};

export type CampaignRun = {
  campaign_id: string;
  created_at?: string;
  title: string;
  status: string;
  brief: CampaignCreateRequest;
  runtime: Record<string, unknown>;
  agents: CampaignRunAgent[];
  messages: CampaignRunMessage[];
  assets: CampaignRunAsset[];
  positioning?: PositioningThesis | null;
  audience_insights?: AudiencePsychology | null;
  viral_hooks?: ViralHook[];
  visual_direction?: VisualDirection | null;
  budget_plan?: BudgetAllocationPlan | null;
  analytics: CampaignRunAnalytics;
  agent_outputs?: AgentStageOutput[];
};

export type CampaignSummary = {
  campaign_id: string;
  title: string;
  brand_name?: string;
  status: string;
  created_at: string;
  budget_usd?: number;
  tone?: string;
  readiness_score?: number;
  channel_mix: string[];
  headline_metric: string;
};

export type StreamAgentStartedPayload = {
  step: number;
  total_steps: number;
  agent_key: string;
  agent_name: string;
  role: string;
  zh_role?: string;
  focus: string;
};

export type StreamAgentProgressPayload = {
  step: number;
  total_steps: number;
  agent_key: string;
  agent_name: string;
  progress_pct: number;
  message: CampaignRunMessage;
};

export type StreamAgentArtifactPayload = {
  step: number;
  agent_key: string;
  stage: string;
  headline: string;
  summary: string;
  deliverables: string[];
  assets: CampaignRunAsset[];
};

export type StreamAgentCompletedPayload = {
  step: number;
  total_steps: number;
  agent_key: string;
  agent_name: string;
  status: string;
  duration_ms: number;
  progress_pct: number;
};

export type StreamCallbacks = {
  onRunStarted?: (data: Record<string, unknown>) => void;
  onAgentStarted?: (data: StreamAgentStartedPayload) => void;
  onAgentProgress?: (data: StreamAgentProgressPayload) => void;
  onAgentArtifact?: (data: StreamAgentArtifactPayload) => void;
  onAgentCompleted?: (data: StreamAgentCompletedPayload) => void;
  onRunCompleted?: (run: CampaignRun) => void;
};

export const API_BASE_URL =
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

export function listCampaigns(includeDemo = true) {
  return requestJson<CampaignSummary[]>(
    `/api/campaigns?include_demo=${includeDemo ? "true" : "false"}`,
  );
}

export function getCampaignHistory() {
  return requestJson<CampaignSummary[]>("/api/campaigns/history");
}

export function getCampaignById(campaignId: string) {
  return requestJson<CampaignRun>(`/api/campaigns/${encodeURIComponent(campaignId)}`);
}

export async function fetchPlaybookExport(
  campaignId: string,
  format: "markdown" | "json" = "markdown",
): Promise<string> {
  const response = await fetch(
    `${API_BASE_URL}/api/campaigns/${encodeURIComponent(campaignId)}/export?format=${format}`,
  );
  if (!response.ok) {
    throw new Error(`Export failed with status ${response.status}`);
  }
  return await response.text();
}

export async function streamCampaign(
  payload: CampaignCreateRequest,
  callbacks: StreamCallbacks,
  signal?: AbortSignal,
): Promise<CampaignRun> {
  const response = await fetch(`${API_BASE_URL}/api/campaigns/stream?delay_ms=140`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok || !response.body) {
    throw new Error(`SSE stream failed with status ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let completedRun: CampaignRun | null = null;

  const dispatchFrame = (rawFrame: string) => {
    const lines = rawFrame.split(/\r?\n/);
    let eventName = "message";
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) {
      return;
    }

    const rawJson = dataLines.join("\n");
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;

    if (eventName === "run_started") {
      callbacks.onRunStarted?.(parsed);
    } else if (eventName === "agent_started") {
      callbacks.onAgentStarted?.(parsed as unknown as StreamAgentStartedPayload);
    } else if (eventName === "agent_progress") {
      callbacks.onAgentProgress?.(parsed as unknown as StreamAgentProgressPayload);
    } else if (eventName === "agent_artifact") {
      callbacks.onAgentArtifact?.(parsed as unknown as StreamAgentArtifactPayload);
    } else if (eventName === "agent_completed") {
      callbacks.onAgentCompleted?.(parsed as unknown as StreamAgentCompletedPayload);
    } else if (eventName === "run_completed" && parsed.run) {
      completedRun = parsed.run as CampaignRun;
      callbacks.onRunCompleted?.(completedRun);
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) {
      buffer += decoder.decode();
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split(/\r?\n\r?\n/);
    buffer = frames.pop() ?? "";
    for (const frame of frames) {
      if (frame.trim()) {
        dispatchFrame(frame);
      }
    }
  }

  if (buffer.trim()) {
    dispatchFrame(buffer);
  }

  if (!completedRun) {
    throw new Error("SSE stream closed before emitting run_completed.");
  }

  return completedRun;
}

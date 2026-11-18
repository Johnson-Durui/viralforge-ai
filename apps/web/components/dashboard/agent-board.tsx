"use client";

import {
  AgentStatusPill,
  Badge,
  MetricCard,
  SectionHeader,
} from "@viralforge/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Copy,
  DollarSign,
  Download,
  ExternalLink,
  FileText,
  FlaskConical,
  History,
  LoaderCircle,
  Palette,
  Rocket,
  Sparkles,
  Target,
  WandSparkles,
  X,
} from "lucide-react";
import { useState } from "react";

import {
  fetchPlaybookExport,
  getCampaignById,
  listCampaigns,
  previewCampaign,
  streamCampaign,
  type CampaignCreateRequest,
  type CampaignRun,
  type CampaignRunMessage,
  type CampaignSummary,
} from "@/lib/api/campaigns";
import {
  buildCampaignView,
  buildDemoCampaignView,
  type DashboardCampaignView,
} from "@/lib/campaign-view";
import {
  listOfflineShowcaseSummaries,
  simulateOfflineStream,
  synthesizePlaybookMarkdownClient,
} from "@/lib/offline-engine";
import {
  CAMPAIGN_PRESETS,
  CHANNEL_OPTIONS,
  TONE_OPTIONS,
  useCampaignWizardStore,
} from "@/lib/store/campaign-wizard";

const STUDIO_TABS: { key: string; label: string }[] = [
  { key: "xiaohongshu", label: "小红书种草笔记" },
  { key: "douyin_script", label: "抖音短视频脚本" },
  { key: "x_thread", label: "X / Twitter 线程" },
  { key: "product_hunt", label: "Product Hunt 首发" },
  { key: "landing_hero", label: "着陆页首屏" },
  { key: "visual_storyboard", label: "视觉导演分镜" },
];

const QUICK_BUDGETS = [0, 2000, 6000, 15000, 30000];

function normalizeLines(value: string): string[] {
  return value
    .split(/\n|,|，/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function AgentBoard() {
  const queryClient = useQueryClient();
  const {
    brandName,
    productSummary,
    targetAudience,
    budgetUsd,
    goals,
    selectedChannels,
    tone,
    selectedAgentId,
    activeStudioTab,
    historyDrawerOpen,
    setBrandName,
    setProductSummary,
    setTargetAudience,
    setBudgetUsd,
    setGoals,
    toggleChannel,
    setTone,
    setSelectedAgentId,
    setActiveStudioTab,
    setHistoryDrawerOpen,
    applyPreset,
  } = useCampaignWizardStore();

  const [activeRun, setActiveRun] = useState<CampaignRun | null>(null);
  const [sessionRuns, setSessionRuns] = useState<Map<string, CampaignRun>>(() => new Map());
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamProgressPct, setStreamProgressPct] = useState<number>(0);
  const [streamBanner, setStreamBanner] = useState<string>("");
  const [liveAgentStates, setLiveAgentStates] = useState<Record<string, string>>({});
  const [liveMessages, setLiveMessages] = useState<CampaignRunMessage[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [exportingFormat, setExportingFormat] = useState<"markdown" | "json" | null>(null);
  const [errorNote, setErrorNote] = useState<string | null>(null);

  const historyQuery = useQuery({
    queryKey: ["campaigns-list"],
    queryFn: async (): Promise<CampaignSummary[]> => {
      try {
        return await listCampaigns(true);
      } catch {
        return listOfflineShowcaseSummaries();
      }
    },
  });

  const campaignView: DashboardCampaignView = activeRun
    ? buildCampaignView(activeRun)
    : buildDemoCampaignView();

  const runData = campaignView.rawRun;

  const selectedAgent =
    campaignView.agents.find((agent) => agent.id === selectedAgentId) ??
    campaignView.agents[0];

  const displayedMessages =
    isStreaming && liveMessages.length > 0
      ? liveMessages.map((m) => ({
          id: m.id,
          agentId: m.agent_key,
          agentName: m.agent_name,
          content: m.content,
          timestamp: m.timestamp,
        }))
      : campaignView.messages;

  const selectedMessages = displayedMessages.filter(
    (message) => message.agentId === selectedAgent.id,
  );

  const activeStudioAsset =
    campaignView.assets.find((asset) => asset.channel === activeStudioTab) ??
    campaignView.assets[0];

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }
  };

  const executePipeline = async () => {
    setErrorNote(null);
    setIsStreaming(true);
    setStreamProgressPct(6);
    setStreamBanner("正在初始化 7-Agent 营销编排管线...");
    setLiveMessages([]);

    const initialStatuses: Record<string, string> = {};
    for (const ag of campaignView.agents) {
      initialStatuses[ag.id] = "queued";
    }
    setLiveAgentStates(initialStatuses);

    const payload: CampaignCreateRequest = {
      brand_name: brandName.trim() || "未命名品牌",
      product_summary:
        productSummary.trim() || "面向核心受众打造的新一代高杠杆解决方案。",
      target_audience: targetAudience.trim() || "核心早期种子用户与决策者",
      budget_usd: Math.max(0, Number.isFinite(budgetUsd) ? budgetUsd : 0),
      goals: normalizeLines(goals),
      channels: selectedChannels.length > 0 ? selectedChannels : ["小红书", "抖音", "X"],
      tone,
      primary_goal: "product_launch",
    };

    const callbacks = {
      onRunStarted: () => {
        setStreamProgressPct(10);
        setStreamBanner("管线已就绪 · 正在按序唤醒 7 位领域专家智能体...");
      },
      onAgentStarted: (evt: {
        step: number;
        total_steps: number;
        agent_key: string;
        agent_name: string;
        zh_role?: string;
        role: string;
      }) => {
        setSelectedAgentId(evt.agent_key);
        setLiveAgentStates((prev) => ({ ...prev, [evt.agent_key]: "running" }));
        setStreamBanner(
          `[${evt.step}/${evt.total_steps}] ${evt.agent_name}（${evt.zh_role ?? evt.role}）正在推演...`,
        );
      },
      onAgentProgress: (evt: { progress_pct: number; message: CampaignRunMessage }) => {
        setStreamProgressPct(evt.progress_pct);
        setLiveMessages((prev) => [...prev, evt.message]);
      },
      onAgentCompleted: (evt: { agent_key: string; progress_pct: number }) => {
        setLiveAgentStates((prev) => ({ ...prev, [evt.agent_key]: "completed" }));
        setStreamProgressPct(evt.progress_pct);
      },
      onRunCompleted: (completed: CampaignRun) => {
        setActiveRun(completed);
        setSessionRuns((prev) => {
          const next = new Map(prev);
          next.set(completed.campaign_id, completed);
          return next;
        });
        setStreamProgressPct(100);
        setStreamBanner("7-Agent 协同战役推演完成！");
      },
    };

    try {
      await streamCampaign(payload, callbacks);
      await queryClient.invalidateQueries({ queryKey: ["campaigns-list"] });
    } catch {
      // Fallback 1: Standard POST /api/campaigns/preview
      try {
        setStreamBanner("SSE 流不可用，正在切换标准 API 同步推演...");
        const previewRun = await previewCampaign(payload);
        setActiveRun(previewRun);
        setSessionRuns((prev) => {
          const next = new Map(prev);
          next.set(previewRun.campaign_id, previewRun);
          return next;
        });
        setStreamProgressPct(100);
        await queryClient.invalidateQueries({ queryKey: ["campaigns-list"] });
      } catch {
        // Fallback 2: Client-side Context-Adaptive Offline Engine
        setErrorNote(
          "未检测到本地 FastAPI 服务（:8000），已自动切换至浏览器端自适应策略引擎完成推演。",
        );
        await simulateOfflineStream(payload, callbacks);
      }
    } finally {
      setIsStreaming(false);
    }
  };

  const handleLoadHistoryItem = async (summary: CampaignSummary) => {
    const cached = sessionRuns.get(summary.campaign_id);
    if (cached) {
      setActiveRun(cached);
      setHistoryDrawerOpen(false);
      return;
    }

    try {
      const loaded = await getCampaignById(summary.campaign_id);
      setActiveRun(loaded);
      setSessionRuns((prev) => {
        const next = new Map(prev);
        next.set(loaded.campaign_id, loaded);
        return next;
      });
      setHistoryDrawerOpen(false);
    } catch {
      setErrorNote(`历史示例「${summary.title}」为内置演示记录；点击“启动 7-Agent 实时流式推演”即可生成并持久化新战役。`);
      setHistoryDrawerOpen(false);
    }
  };

  const handleExportPlaybook = async (format: "markdown" | "json") => {
    setExportingFormat(format);
    const safeSlug = runData.campaign_id.replace(/[^a-zA-Z0-9_-]/g, "") || "campaign";
    try {
      const exported = await fetchPlaybookExport(runData.campaign_id, format);
      triggerFileDownload(
        `${safeSlug}-playbook.${format === "markdown" ? "md" : "json"}`,
        exported,
        format === "markdown" ? "text/markdown;charset=utf-8" : "application/json;charset=utf-8",
      );
    } catch {
      // Client-side export fallback so 1-click export always works
      if (format === "json") {
        triggerFileDownload(
          `${safeSlug}-playbook.json`,
          JSON.stringify(
            {
              schema_version: "0.2.0",
              exported_at: new Date().toISOString(),
              playbook: runData,
            },
            null,
            2,
          ),
          "application/json;charset=utf-8",
        );
      } else {
        triggerFileDownload(
          `${safeSlug}-playbook.md`,
          synthesizePlaybookMarkdownClient(runData),
          "text/markdown;charset=utf-8",
        );
      }
    } finally {
      setExportingFormat(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Action & Export Toolbar */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-[1.75rem] px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="cyan">{campaignView.providerLabel}</Badge>
          <Badge variant="emerald">
            就绪度 {campaignView.readinessScore}/100
          </Badge>
          <span className="text-xs text-white/54">
            战役 ID: <code className="text-white/78">{campaignView.campaignId}</code>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/6 px-4 py-2 text-xs font-medium text-white/85 transition hover:bg-white/12"
            onClick={() => setHistoryDrawerOpen(true)}
            type="button"
          >
            <History className="h-3.5 w-3.5 text-cyan-300" />
            历史战役库 ({(historyQuery.data?.length ?? 0) + sessionRuns.size})
          </button>
          <button
            className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/25 bg-cyan-300/12 px-4 py-2 text-xs font-medium text-cyan-100 transition hover:bg-cyan-300/20 disabled:opacity-50"
            disabled={exportingFormat !== null}
            onClick={() => handleExportPlaybook("markdown")}
            type="button"
          >
            <Download className="h-3.5 w-3.5" />
            {exportingFormat === "markdown" ? "正在导出..." : "导出 Markdown 白皮书 (.md)"}
          </button>
          <button
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-3.5 py-2 text-xs font-medium text-white/75 transition hover:bg-white/10 disabled:opacity-50"
            disabled={exportingFormat !== null}
            onClick={() => handleExportPlaybook("json")}
            type="button"
          >
            <FileText className="h-3.5 w-3.5" />
            导出 JSON
          </button>
        </div>
      </div>

      {errorNote ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300/25 bg-amber-300/10 px-4 py-3 text-xs text-amber-100">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
            <span>{errorNote}</span>
          </div>
          <button
            className="text-amber-200/70 hover:text-white"
            onClick={() => setErrorNote(null)}
            type="button"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* Main Two-Column Command Center */}
      <section className="grid gap-6 xl:grid-cols-[0.88fr_1.12fr]">
        {/* Left Column: Rich Brief Composer + 7-Agent Pipeline Roster */}
        <div className="space-y-6">
          <div className="glass-panel rounded-[2rem] p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.32em] text-cyan-200/80">
                <Sparkles className="h-4 w-4" />
                战役简报配置台 (Brief Composer)
              </div>
              <span className="text-[11px] text-white/46">一键套用行业模板 ↓</span>
            </div>

            {/* Quick Preset Templates */}
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {CAMPAIGN_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-left transition hover:border-cyan-300/30 hover:bg-cyan-300/8"
                  onClick={() => applyPreset(preset)}
                  type="button"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-white">{preset.label}</p>
                    <p className="truncate text-[11px] text-white/48">{preset.brandName}</p>
                  </div>
                  <span className="shrink-0 rounded-full border border-white/10 bg-white/6 px-2 py-0.5 text-[10px] text-cyan-200">
                    {preset.badge}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-5 space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-white/62">品牌或产品名称</span>
                <input
                  className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none transition focus:border-cyan-300/45"
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="例如：ViralForge AI"
                  value={brandName}
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-white/62">产品核心简述 (Brief)</span>
                <textarea
                  className="min-h-24 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm leading-6 text-white outline-none transition focus:border-cyan-300/45"
                  onChange={(e) => setProductSummary(e.target.value)}
                  placeholder="说明核心功能、解决什么痛点、与传统方案的核心差异"
                  value={productSummary}
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-white/62">目标受众人群 (Target Audience)</span>
                <input
                  className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none transition focus:border-cyan-300/45"
                  onChange={(e) => setTargetAudience(e.target.value)}
                  placeholder="例如：独立开发者、新消费主理人、增长负责人（顿号或逗号分隔）"
                  value={targetAudience}
                />
              </label>

              {/* Budget Input + Quick Pills */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-white/62">启动预算 (USD)</span>
                  <span className="text-xs font-semibold text-cyan-200">
                    ${budgetUsd.toLocaleString()} {budgetUsd === 0 ? "(纯自然流冷启动)" : ""}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    className="w-32 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none transition focus:border-cyan-300/45"
                    min={0}
                    onChange={(e) => setBudgetUsd(Number(e.target.value))}
                    step={500}
                    type="number"
                    value={budgetUsd}
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_BUDGETS.map((amt) => (
                      <button
                        key={amt}
                        className={`rounded-xl border px-2.5 py-1.5 text-xs transition ${
                          budgetUsd === amt
                            ? "border-cyan-300/40 bg-cyan-300/15 text-cyan-100"
                            : "border-white/10 bg-white/5 text-white/60 hover:bg-white/10"
                        }`}
                        onClick={() => setBudgetUsd(amt)}
                        type="button"
                      >
                        ${amt.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Primary Channels Multi-Select */}
              <div className="space-y-2">
                <span className="text-xs font-medium text-white/62">
                  主力投放与内容渠道（可多选，动态影响预算拆分）
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {CHANNEL_OPTIONS.map((ch) => {
                    const active = selectedChannels.includes(ch.id);
                    return (
                      <button
                        key={ch.id}
                        className={`rounded-xl border px-3 py-2 text-left transition ${
                          active
                            ? "border-cyan-300/40 bg-cyan-300/14 text-white"
                            : "border-white/8 bg-white/4 text-white/55 hover:bg-white/8"
                        }`}
                        onClick={() => toggleChannel(ch.id)}
                        type="button"
                      >
                        <p className="truncate text-xs font-medium">{ch.label}</p>
                        <p className="truncate text-[10px] text-white/45">{ch.hint}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Brand Tone Selector */}
              <div className="space-y-2">
                <span className="text-xs font-medium text-white/62">品牌叙事调性 (Brand Tone)</span>
                <div className="grid gap-2 sm:grid-cols-2">
                  {TONE_OPTIONS.map((option) => {
                    const active = tone === option.value;
                    return (
                      <button
                        key={option.value}
                        className={`rounded-xl border px-3 py-2 text-left transition ${
                          active
                            ? "border-amber-300/40 bg-amber-300/12 text-white"
                            : "border-white/8 bg-white/4 text-white/60 hover:bg-white/8"
                        }`}
                        onClick={() => setTone(option.value)}
                        type="button"
                      >
                        <p className="text-xs font-medium">{option.label}</p>
                        <p className="mt-0.5 text-[10px] text-white/46">{option.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-white/62">核心战役目标（每行一项）</span>
                <textarea
                  className="min-h-20 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs leading-5 text-white outline-none transition focus:border-cyan-300/45"
                  onChange={(e) => setGoals(e.target.value)}
                  placeholder="每行一个关键战役目标"
                  value={goals}
                />
              </label>

              <button
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-100 disabled:cursor-not-allowed disabled:bg-slate-300"
                disabled={isStreaming}
                onClick={executePipeline}
                type="button"
              >
                {isStreaming ? (
                  <>
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                    正在流式执行 7-Agent 协同管线 ({streamProgressPct}%)
                  </>
                ) : (
                  <>
                    <Rocket className="h-4 w-4" />
                    启动 7-Agent 实时流式推演 (SSE)
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 7-Agent Execution Pipeline Roster */}
          <div className="glass-panel rounded-[2rem] p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-cyan-200/75">
                  7-Agent Pipeline
                </p>
                <h3 className="mt-1 text-lg font-semibold text-white">智能体接力编排拓扑</h3>
              </div>
              <Badge size="sm" variant="neutral">
                {isStreaming ? `${streamProgressPct}% 执行中` : "7 / 7 已就绪"}
              </Badge>
            </div>

            {/* Live Progress Bar */}
            {(isStreaming || streamProgressPct > 0) && (
              <div className="mt-4 space-y-2">
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/8">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-300 via-emerald-300 to-amber-300 transition-all duration-300"
                    style={{ width: `${Math.max(5, streamProgressPct)}%` }}
                  />
                </div>
                {streamBanner ? (
                  <p className="text-xs text-cyan-100/80">{streamBanner}</p>
                ) : null}
              </div>
            )}

            <div className="mt-5 space-y-2.5">
              {campaignView.agents.map((agent, index) => {
                const isSelected = agent.id === selectedAgent.id;
                const liveState = isStreaming
                  ? liveAgentStates[agent.id] ?? "queued"
                  : agent.rawStatus;

                return (
                  <button
                    key={agent.id}
                    className={`flex w-full items-center gap-3.5 rounded-2xl border px-3.5 py-3 text-left transition ${
                      isSelected
                        ? "border-cyan-300/30 bg-cyan-300/12"
                        : "border-white/8 bg-white/4 hover:bg-white/8"
                    }`}
                    onClick={() => setSelectedAgentId(agent.id)}
                    type="button"
                  >
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-semibold text-white"
                      style={{ backgroundColor: agent.tint }}
                    >
                      0{index + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-medium text-white">
                          {agent.name} · {agent.title}
                        </p>
                        <AgentStatusPill status={liveState} />
                      </div>
                      <p className="mt-0.5 truncate text-xs text-white/54">{agent.focus}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-white/36" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Executive Overview, Agent Inspector, Hooks, Multi-Channel Studio */}
        <div className="space-y-6">
          {/* KPI Metric Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {campaignView.metrics.map((metric, idx) => {
              const accents = ["emerald", "cyan", "amber", "coral"] as const;
              return (
                <MetricCard
                  key={metric.label}
                  accent={accents[idx % accents.length]}
                  label={metric.label}
                  subvalue={metric.subvalue}
                  value={metric.value}
                />
              );
            })}
          </div>

          {/* Campaign Thesis + Selected Agent Deliverable Inspector */}
          <div className="glass-panel rounded-[2rem] p-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge size="sm" variant="cyan">
                  {campaignView.providerMode}
                </Badge>
                {campaignView.channelMix.map((ch) => (
                  <Badge key={ch} size="sm" variant="neutral">
                    {ch}
                  </Badge>
                ))}
              </div>
              <h2 className="text-2xl font-semibold text-white sm:text-3xl">
                {campaignView.title}
              </h2>
              <p className="text-sm leading-7 text-white/72">{campaignView.strategySummary}</p>
            </div>

            {runData.positioning ? (
              <div className="mt-5 grid gap-3 md:grid-cols-2">
                <div className="rounded-2xl border border-cyan-300/15 bg-cyan-300/8 p-4">
                  <p className="text-xs font-medium uppercase tracking-[0.2em] text-cyan-200">
                    差异化竞争楔子 (Competitive Wedge)
                  </p>
                  <p className="mt-2 text-xs leading-6 text-white/84">
                    {runData.positioning.competitive_wedge}
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-300/15 bg-amber-300/8 p-4">
                  <p className="text-xs font-medium uppercase tracking-[0.2em] text-amber-200">
                    30秒电梯演讲 (Elevator Pitch)
                  </p>
                  <p className="mt-2 text-xs leading-6 text-white/84">
                    {runData.positioning.elevator_pitch}
                  </p>
                </div>
              </div>
            ) : null}

            {/* Active Agent Output Detail */}
            <div className="mt-6 rounded-[1.5rem] border border-white/8 bg-slate-950/42 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-2xl text-lg font-semibold text-white"
                    style={{ backgroundColor: selectedAgent.tint }}
                  >
                    {selectedAgent.avatar}
                  </div>
                  <div>
                    <p className="text-xs text-white/50">
                      {selectedAgent.title} ({selectedAgent.enRole})
                    </p>
                    <h3 className="text-lg font-semibold text-white">{selectedAgent.name}</h3>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {selectedAgent.durationMs > 0 ? (
                    <span className="text-xs text-white/44">{selectedAgent.durationMs} ms</span>
                  ) : null}
                  <AgentStatusPill status={selectedAgent.rawStatus} />
                </div>
              </div>

              <p className="mt-3 text-xs leading-6 text-white/66">{selectedAgent.description}</p>

              <div className="mt-4 space-y-2">
                <p className="text-xs uppercase tracking-[0.22em] text-cyan-200/75">
                  该节点核心交付物 (Key Deliverables)
                </p>
                <div className="space-y-1.5">
                  {selectedAgent.deliverables.map((item) => (
                    <div
                      key={item}
                      className="flex items-start gap-2 rounded-xl border border-white/6 bg-white/4 px-3 py-2 text-xs text-white/80"
                    >
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {selectedMessages.length > 0 ? (
                <div className="mt-4 space-y-2">
                  <p className="text-xs uppercase tracking-[0.22em] text-white/44">
                    协同日志流
                  </p>
                  {selectedMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className="rounded-xl border border-white/6 bg-white/5 px-3.5 py-2.5 text-xs text-white/70"
                    >
                      <span className="font-medium text-cyan-200">{msg.agentName}</span>
                      <span className="mx-2 text-white/30">·</span>
                      <span>{msg.content}</span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          {/* Audience Personas + Scored Viral Hooks */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Audience Psychology */}
            <div className="glass-panel rounded-[2rem] p-6">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-amber-200/80">
                <Target className="h-4 w-4" />
                ICP 受众心理画像
              </div>
              <div className="mt-4 space-y-3">
                {(runData.audience_insights?.personas ?? []).map((persona) => (
                  <div
                    key={persona.name}
                    className="rounded-2xl border border-white/8 bg-slate-950/36 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-white">{persona.name}</p>
                      <Badge size="sm" variant="amber">
                        {persona.segment_tag}
                      </Badge>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-rose-200/85">
                      痛点：{persona.core_pain}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-emerald-200/85">
                      制胜切角：{persona.winning_angle}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Scored Viral Hooks */}
            <div className="glass-panel rounded-[2rem] p-6">
              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-rose-200/85">
                <WandSparkles className="h-4 w-4" />
                爆款钩子评分榜 (Hook Architect)
              </div>
              <div className="mt-4 space-y-3">
                {(runData.viral_hooks ?? []).map((hook, idx) => (
                  <div
                    key={hook.id}
                    className="rounded-2xl border border-white/8 bg-slate-950/36 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-cyan-200">
                        #{idx + 1} · {hook.angle}
                      </span>
                      <div className="flex items-center gap-2">
                        <Badge size="sm" variant="emerald">
                          {hook.composite_score} 分
                        </Badge>
                        <button
                          className="rounded-lg border border-white/10 bg-white/6 p-1.5 text-white/70 transition hover:bg-white/15 hover:text-white"
                          onClick={() => copyText(hook.id, hook.text)}
                          title="复制钩子文案"
                          type="button"
                        >
                          {copiedId === hook.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-300" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 text-xs leading-6 text-white/86">“{hook.text}”</p>
                    <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] text-white/52">
                      <span>好奇心 {hook.curiosity_score}</span>
                      <span>·</span>
                      <span>紧迫感 {hook.urgency_score}</span>
                      <span>·</span>
                      <span>清晰度 {hook.clarity_score}</span>
                      <span>·</span>
                      <span className="text-cyan-200/80">适配：{hook.target_channel}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Tabbed Multi-Channel Asset Studio */}
          <div className="glass-panel rounded-[2rem] p-6">
            <SectionHeader
              action={
                activeStudioAsset ? (
                  <button
                    className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/25 bg-cyan-300/12 px-4 py-2 text-xs font-medium text-cyan-100 transition hover:bg-cyan-300/20"
                    onClick={() =>
                      copyText(activeStudioAsset.id, activeStudioAsset.content)
                    }
                    type="button"
                  >
                    {copiedId === activeStudioAsset.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                        已复制全稿
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        一键复制当前渠道成稿
                      </>
                    )}
                  </button>
                ) : null
              }
              description="针对不同平台原生算法与阅读习惯深度定制，可直接复制发布或交由设计/拍摄团队执行。"
              eyebrow="Multi-Channel Asset Studio"
              title="多渠道原生内容与分镜工作台"
            />

            <div className="mt-5 flex flex-wrap gap-2">
              {STUDIO_TABS.map((tab) => {
                const isActive = activeStudioTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    className={`rounded-full border px-4 py-2 text-xs font-medium transition ${
                      isActive
                        ? "border-cyan-300/40 bg-cyan-300/18 text-white"
                        : "border-white/10 bg-white/5 text-white/62 hover:bg-white/10"
                    }`}
                    onClick={() => setActiveStudioTab(tab.key)}
                    type="button"
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {activeStudioAsset ? (
              <div className="mt-5 space-y-4 rounded-[1.5rem] border border-white/8 bg-slate-950/46 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-base font-semibold text-white">
                      {activeStudioAsset.title}
                    </h4>
                    <p className="mt-1 text-xs text-white/58">{activeStudioAsset.summary}</p>
                  </div>
                  {activeStudioAsset.estimatedEngagement ? (
                    <Badge size="sm" variant="emerald">
                      {activeStudioAsset.estimatedEngagement}
                    </Badge>
                  ) : null}
                </div>

                <pre className="overflow-x-auto whitespace-pre-wrap rounded-2xl border border-white/8 bg-black/35 p-4 font-sans text-xs leading-6 text-white/88">
                  {activeStudioAsset.content}
                </pre>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {activeStudioAsset.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-cyan-300/15 bg-cyan-300/8 px-2.5 py-0.5 text-[11px] text-cyan-100/85"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  {activeStudioAsset.callToAction ? (
                    <span className="text-xs text-amber-200/90">
                      CTA：{activeStudioAsset.callToAction}
                    </span>
                  ) : null}
                </div>

                {/* Extra Visual Director Swatches & Storyboard when on Visual Tab */}
                {activeStudioTab === "visual_storyboard" && runData.visual_direction ? (
                  <div className="space-y-4 border-t border-white/8 pt-4">
                    <div className="flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-violet-200">
                      <Palette className="h-4 w-4" />
                      品牌四色视觉 Token
                    </div>
                    <div className="grid gap-3 sm:grid-cols-4">
                      {runData.visual_direction.color_palette.map((swatch) => (
                        <div
                          key={swatch.hex}
                          className="rounded-xl border border-white/10 bg-white/4 p-3"
                        >
                          <div
                            className="h-8 w-full rounded-lg border border-white/15"
                            style={{ backgroundColor: swatch.hex }}
                          />
                          <p className="mt-2 text-xs font-medium text-white">{swatch.name}</p>
                          <p className="text-[11px] text-cyan-200">{swatch.hex}</p>
                          <p className="mt-0.5 text-[10px] text-white/50">{swatch.usage}</p>
                        </div>
                      ))}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {runData.visual_direction.storyboard_frames.map((frame) => (
                        <div
                          key={frame.scene}
                          className="rounded-xl border border-white/8 bg-white/4 p-3.5"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-cyan-200">
                              Scene {frame.scene} ({frame.window})
                            </span>
                            <span className="text-[11px] text-white/50">
                              {frame.camera_motion}
                            </span>
                          </div>
                          <p className="mt-2 text-xs leading-5 text-white/80">
                            {frame.visual_prompt}
                          </p>
                          <p className="mt-1.5 text-[11px] italic text-amber-100/80">
                            旁白：“{frame.voiceover}”
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Bottom Full-Width Section: Budget Allocation Bars + Launch Timeline + A/B Matrix */}
      <section className="grid gap-6 lg:grid-cols-[1.02fr_0.98fr]">
        {/* Dynamic Budget Allocation Breakdown */}
        <div className="glass-panel rounded-[2rem] p-6">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-emerald-200/85">
            <DollarSign className="h-4 w-4" />
            Channel Growth Planner · 动态预算拆解与上线节奏
          </div>
          {runData.budget_plan ? (
            <div className="mt-4 space-y-5">
              <p className="rounded-2xl border border-emerald-400/16 bg-emerald-400/8 px-4 py-3 text-xs leading-6 text-emerald-100/90">
                {runData.budget_plan.strategy_note}
              </p>

              <div className="space-y-3.5">
                {runData.budget_plan.allocations.map((slice) => (
                  <div
                    key={slice.channel}
                    className="rounded-2xl border border-white/8 bg-slate-950/38 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white">{slice.label}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-cyan-200">
                          ${slice.amount_usd.toLocaleString()}
                        </span>
                        <Badge size="sm" variant="cyan">
                          {slice.percentage.toFixed(1)}%
                        </Badge>
                      </div>
                    </div>
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/8">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-emerald-300"
                        style={{ width: `${Math.min(100, Math.max(4, slice.percentage))}%` }}
                      />
                    </div>
                    <div className="mt-2.5 flex flex-wrap justify-between gap-2 text-[11px] text-white/56">
                      <span>角色：{slice.role_in_funnel}</span>
                      <span className="text-emerald-200/80">KPI：{slice.expected_kpi}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-white/44">{slice.pacing}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {runData.budget_plan.launch_timeline.map((phase) => (
                  <div
                    key={phase.phase}
                    className="rounded-2xl border border-white/8 bg-white/4 p-3.5"
                  >
                    <p className="text-xs font-semibold text-cyan-200">{phase.phase}</p>
                    <p className="text-[11px] text-white/46">{phase.window}</p>
                    <p className="mt-2 text-xs leading-5 text-white/76">{phase.focus}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Performance Analyst: Risk Diagnostics & A/B Experiment Matrix */}
        <div className="glass-panel rounded-[2rem] p-6">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-cyan-200/85">
            <FlaskConical className="h-4 w-4" />
            Performance Analyst · 风险预警与 A/B 增长实验矩阵
          </div>

          {(runData.analytics.risk_flags ?? []).length > 0 ? (
            <div className="mt-4 space-y-2">
              {(runData.analytics.risk_flags ?? []).map((flag) => (
                <div
                  key={flag}
                  className="flex items-start gap-2.5 rounded-2xl border border-amber-300/20 bg-amber-300/8 px-4 py-3 text-xs leading-5 text-amber-100"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  <span>{flag}</span>
                </div>
              ))}
            </div>
          ) : null}

          <div className="mt-4 space-y-3">
            {(runData.analytics.ab_test_matrix ?? []).map((exp) => (
              <div
                key={exp.id}
                className="rounded-2xl border border-white/8 bg-slate-950/38 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge size="sm" variant="violet">
                      {exp.channel}
                    </Badge>
                    <span className="text-sm font-semibold text-white">{exp.variable}</span>
                  </div>
                  <Badge size="sm" variant="emerald">
                    {exp.target_uplift}
                  </Badge>
                </div>
                <p className="mt-2 text-xs leading-5 text-white/66">假设：{exp.hypothesis}</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-xl border border-cyan-300/15 bg-cyan-300/8 px-3 py-2 text-xs text-cyan-50">
                    {exp.variant_a}
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/72">
                    {exp.variant_b}
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-white/46">
                  核心观测指标：{exp.primary_metric}
                </p>
              </div>
            ))}
          </div>

          {campaignView.citations.length > 0 ? (
            <div className="mt-5 space-y-2 border-t border-white/8 pt-4">
              <p className="text-xs uppercase tracking-[0.22em] text-white/46">实时检索信源</p>
              {campaignView.citations.map((citation) => (
                <a
                  key={`${citation.label}-${citation.url}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/5 px-3.5 py-2.5 text-xs text-white/80 transition hover:bg-white/10"
                  href={citation.url}
                  rel="noreferrer"
                  target="_blank"
                >
                  <span className="truncate">{citation.label}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-white/45" />
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      {/* Slide-Over Campaign History Drawer */}
      {historyDrawerOpen ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-md flex-col border-l border-white/12 bg-slate-950/95 p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-cyan-200/75">
                  Campaign Repository
                </p>
                <h3 className="mt-1 text-lg font-semibold text-white">历史战役归档记录</h3>
              </div>
              <button
                className="rounded-xl border border-white/12 bg-white/6 p-2 text-white/70 hover:bg-white/12 hover:text-white"
                onClick={() => setHistoryDrawerOpen(false)}
                type="button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
              {Array.from(sessionRuns.values()).map((localRun) => (
                <button
                  key={localRun.campaign_id}
                  className="w-full rounded-2xl border border-cyan-300/24 bg-cyan-300/10 p-4 text-left transition hover:bg-cyan-300/16"
                  onClick={() => {
                    setActiveRun(localRun);
                    setHistoryDrawerOpen(false);
                  }}
                  type="button"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-white">
                      {localRun.title}
                    </span>
                    <Badge size="sm" variant="cyan">
                      本次会话
                    </Badge>
                  </div>
                  <p className="mt-1.5 text-xs text-white/68">
                    预算 ${localRun.brief.budget_usd.toLocaleString()} · 就绪度{" "}
                    {localRun.analytics.readiness_score ?? 88}/100
                  </p>
                </button>
              ))}

              {historyQuery.data
                ?.filter((item) => !sessionRuns.has(item.campaign_id))
                .map((item) => (
                  <button
                    key={item.campaign_id}
                    className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-left transition hover:border-white/20 hover:bg-white/10"
                    onClick={() => handleLoadHistoryItem(item)}
                    type="button"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium text-white">
                        {item.title}
                      </span>
                      <span className="text-[11px] text-emerald-200">{item.status}</span>
                    </div>
                    <p className="mt-1.5 text-xs text-white/60">{item.headline_metric}</p>
                    <p className="mt-1.5 text-[11px] text-white/40">
                      {item.channel_mix.join(" / ")}
                    </p>
                  </button>
                ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

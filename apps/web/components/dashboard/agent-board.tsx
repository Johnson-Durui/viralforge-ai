"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ChevronRight,
  ExternalLink,
  LoaderCircle,
  Rocket,
  Sparkles,
  WandSparkles,
} from "lucide-react";

import {
  getCampaignHistory,
  previewCampaign,
  type CampaignCreateRequest,
} from "@/lib/api/campaigns";
import {
  buildCampaignView,
  buildDemoCampaignView,
  type DashboardCampaignView,
} from "@/lib/campaign-view";
import { useCampaignWizardStore } from "@/lib/store/campaign-wizard";

function localizeHistoryStatus(value: string) {
  const map: Record<string, string> = {
    completed: "已完成",
    optimizing: "优化中",
    running: "运行中",
  };

  return map[value] ?? value;
}

function normalizeListInput(value: string) {
  return value
    .split(/\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseBudgetUsd(value: string) {
  const digits = value.replace(/[^\d]/g, "");
  if (!digits) {
    return 0;
  }

  const parsed = Number(digits);
  return Number.isFinite(parsed) ? parsed : 0;
}

function buildPayload(input: {
  brandName: string;
  productSummary: string;
  targetAudience: string;
  budget: string;
  goals: string;
  channels: string;
}): CampaignCreateRequest {
  return {
    brand_name: input.brandName.trim() || "未命名活动",
    product_summary: input.productSummary.trim() || input.brandName.trim() || "AI 产品",
    target_audience: input.targetAudience.trim() || "泛用户人群",
    budget_usd: parseBudgetUsd(input.budget),
    goals: normalizeListInput(input.goals),
    channels: normalizeListInput(input.channels),
  };
}

export function AgentBoard() {
  const {
    brandName,
    productSummary,
    targetAudience,
    budget,
    goals,
    channels,
    setBrandName,
    setProductSummary,
    setTargetAudience,
    setBudget,
    setGoals,
    setChannels,
    selectedAgentId,
    setSelectedAgentId,
  } = useCampaignWizardStore();

  const historyQuery = useQuery({
    queryKey: ["campaign-history"],
    queryFn: getCampaignHistory,
  });

  const previewMutation = useMutation({
    mutationFn: previewCampaign,
  });

  const campaignView: DashboardCampaignView = previewMutation.data
    ? buildCampaignView(previewMutation.data)
    : buildDemoCampaignView();

  const selectedAgent =
    campaignView.agents.find((agent) => agent.id === selectedAgentId) ?? campaignView.agents[0];

  const selectedMessages = campaignView.messages.filter(
    (message) => message.agentId === selectedAgent.id,
  );

  const submitCampaign = () => {
    previewMutation.mutate(
      buildPayload({
        brandName,
        productSummary,
        targetAudience,
        budget,
        goals,
        channels,
      }),
      {
        onSuccess: (run) => {
          if (run.agents[0]?.key) {
            setSelectedAgentId(run.agents[0].key);
          }
        },
      },
    );
  };

  return (
    <section className="grid gap-6 xl:grid-cols-[0.84fr_1.16fr]">
      <div className="space-y-6">
        <div className="glass-panel rounded-[2rem] p-6">
          <div className="flex items-center gap-2 text-sm uppercase tracking-[0.34em] text-cyan-200/72">
            <Sparkles className="h-4 w-4" />
            新建活动
          </div>
          <div className="mt-6 space-y-4">
            <label className="block space-y-2">
              <span className="text-sm text-white/58">品牌或产品名</span>
              <input
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-cyan-300/40"
                onChange={(event) => setBrandName(event.target.value)}
                placeholder="例如：ViralForge AI"
                value={brandName}
              />
            </label>
            <label className="block space-y-2">
              <span className="text-sm text-white/58">产品简介</span>
              <textarea
                className="min-h-24 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-cyan-300/40"
                onChange={(event) => setProductSummary(event.target.value)}
                placeholder="一句话说明它做什么、为什么重要"
                value={productSummary}
              />
            </label>
            <label className="block space-y-2">
              <span className="text-sm text-white/58">目标人群</span>
              <textarea
                className="min-h-24 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-cyan-300/40"
                onChange={(event) => setTargetAudience(event.target.value)}
                placeholder="例如：独立开发者、创业者、增长团队"
                value={targetAudience}
              />
            </label>
            <label className="block space-y-2">
              <span className="text-sm text-white/58">预算范围</span>
              <input
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-cyan-300/40"
                onChange={(event) => setBudget(event.target.value)}
                placeholder="例如：6000 美元启动预算"
                value={budget}
              />
            </label>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block space-y-2">
                <span className="text-sm text-white/58">目标</span>
                <textarea
                  className="min-h-28 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-cyan-300/40"
                  onChange={(event) => setGoals(event.target.value)}
                  placeholder="每行一个目标"
                  value={goals}
                />
              </label>
              <label className="block space-y-2">
                <span className="text-sm text-white/58">渠道</span>
                <textarea
                  className="min-h-28 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-cyan-300/40"
                  onChange={(event) => setChannels(event.target.value)}
                  placeholder="例如：X、LinkedIn、Email"
                  value={channels}
                />
              </label>
            </div>
            <button
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 font-medium text-slate-950 transition hover:bg-cyan-100 disabled:cursor-not-allowed disabled:bg-slate-300"
              disabled={previewMutation.isPending}
              onClick={submitCampaign}
              type="button"
            >
              {previewMutation.isPending ? (
                <>
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  正在运行 xAI 营销团队
                </>
              ) : (
                <>
                  <Rocket className="h-4 w-4" />
                  运行实时活动预览
                </>
              )}
            </button>
          </div>
        </div>

        <div className="glass-panel rounded-[2rem] p-6">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm uppercase tracking-[0.34em] text-white/52">团队成员</p>
            <div className="rounded-full border border-cyan-300/16 bg-cyan-300/10 px-3 py-1 text-xs uppercase tracking-[0.24em] text-cyan-100">
              {campaignView.providerLabel}
            </div>
          </div>
          <div className="mt-5 space-y-3">
            {campaignView.agents.map((agent) => {
              const isActive = agent.id === selectedAgent.id;

              return (
                <button
                  key={agent.id}
                  className={`flex w-full items-center gap-4 rounded-2xl border px-4 py-3 text-left transition ${
                    isActive
                      ? "border-cyan-300/24 bg-cyan-300/10"
                      : "border-white/8 bg-white/5 hover:bg-white/10"
                  } ${previewMutation.isPending ? "animate-pulse" : ""}`}
                  onClick={() => setSelectedAgentId(agent.id)}
                  type="button"
                >
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-2xl text-lg font-semibold"
                    style={{ backgroundColor: agent.tint }}
                  >
                    {agent.avatar}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate font-medium text-white">{agent.name}</p>
                      <span className="text-xs uppercase tracking-[0.24em] text-white/44">
                        {agent.status}
                      </span>
                    </div>
                    <p className="truncate text-sm text-white/56">{agent.title}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-white/40" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="glass-panel rounded-[2rem] p-6">
          <div className="flex items-center gap-2 text-sm uppercase tracking-[0.34em] text-white/52">
            <WandSparkles className="h-4 w-4" />
            活动历史
          </div>
          <div className="mt-5 space-y-3">
            {historyQuery.isLoading && (
              <div className="rounded-2xl border border-white/8 bg-white/5 px-4 py-4 text-sm text-white/62">
                正在加载活动历史...
              </div>
            )}
            {historyQuery.isError && (
              <div className="rounded-2xl border border-rose-400/20 bg-rose-400/10 px-4 py-4 text-sm text-rose-100">
                当前无法从 API 加载历史活动。
              </div>
            )}
            {historyQuery.data?.map((campaign) => (
              <div
                key={campaign.campaign_id}
                className="rounded-2xl border border-white/8 bg-white/5 px-4 py-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-white">{campaign.title}</p>
                  <span className="text-xs uppercase tracking-[0.24em] text-white/42">
                    {localizeHistoryStatus(campaign.status)}
                  </span>
                </div>
                <p className="mt-2 text-sm text-white/58">{campaign.headline_metric}</p>
                <p className="mt-2 text-xs uppercase tracking-[0.24em] text-white/36">
                  {campaign.channel_mix.join(" / ")}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div className="glass-panel rounded-[2rem] p-6">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.24em] text-white/52">
                  {campaignView.providerMode}
                </div>
                <div className="rounded-full border border-emerald-400/18 bg-emerald-400/10 px-3 py-1 text-xs uppercase tracking-[0.24em] text-emerald-200">
                  {campaignView.status}
                </div>
              </div>
              <div>
                <p className="text-sm uppercase tracking-[0.34em] text-cyan-200/72">
                  {campaignView.campaignName}
                </p>
                <h2 className="mt-2 text-3xl font-semibold text-white">{campaignView.title}</h2>
              </div>
              <p className="max-w-3xl text-base leading-7 text-white/70">
                {campaignView.strategySummary}
              </p>
              <div className="flex flex-wrap gap-2">
                {campaignView.channelMix.map((channel) => (
                  <span
                    key={channel}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.24em] text-white/58"
                  >
                    {channel}
                  </span>
                ))}
              </div>
            </div>

            {previewMutation.error && (
              <div className="max-w-sm rounded-2xl border border-rose-400/18 bg-rose-400/10 px-4 py-3 text-sm leading-6 text-rose-100">
                {previewMutation.error.message}
              </div>
            )}
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-[1.5rem] border border-white/8 bg-slate-950/34 p-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div
                    className="flex h-14 w-14 items-center justify-center rounded-[1.25rem] text-xl font-semibold"
                    style={{ backgroundColor: selectedAgent.tint }}
                  >
                    {selectedAgent.avatar}
                  </div>
                  <div>
                <p className="text-sm text-white/52">{selectedAgent.title}</p>
                    <h3 className="text-2xl font-semibold text-white">{selectedAgent.name}</h3>
                  </div>
                </div>
                <div className="rounded-full border border-emerald-400/18 bg-emerald-400/10 px-3 py-1 text-xs uppercase tracking-[0.24em] text-emerald-200">
                  {selectedAgent.status}
                </div>
              </div>
              <p className="mt-5 text-base leading-7 text-white/72">{selectedAgent.description}</p>
              <div className="mt-6 rounded-[1.25rem] border border-cyan-300/12 bg-cyan-300/8 p-4">
                <p className="text-sm uppercase tracking-[0.28em] text-cyan-50/80">当前重点</p>
                <p className="mt-2 text-sm leading-6 text-cyan-50/88">{selectedAgent.focus}</p>
              </div>
              <div className="mt-6">
                <p className="text-sm uppercase tracking-[0.28em] text-white/46">实时消息</p>
                <div className="mt-4 space-y-3">
                  {selectedMessages.map((message) => (
                    <div
                      key={message.id}
                      className="rounded-2xl border border-white/6 bg-white/5 px-4 py-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-medium text-white">{message.agentName}</p>
                        <p className="text-xs text-white/40">{message.timestamp}</p>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-white/62">{message.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-[1.5rem] border border-white/8 bg-slate-950/34 p-5">
                <p className="text-sm uppercase tracking-[0.28em] text-white/46">资产队列</p>
                <div className="mt-4 space-y-3">
                  {campaignView.assets.map((asset) => (
                    <div
                      key={asset.id}
                      className="rounded-2xl border border-white/6 bg-white/5 px-4 py-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-medium text-white">{asset.title}</p>
                        <p className="text-xs uppercase tracking-[0.24em] text-white/44">
                          {asset.status}
                        </p>
                      </div>
                      <p className="mt-2 text-xs uppercase tracking-[0.24em] text-cyan-100/64">
                        {asset.type}
                      </p>
                      <p className="mt-2 text-sm text-white/60">{asset.summary}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-[1.5rem] border border-white/8 bg-slate-950/34 p-5">
                <p className="text-sm uppercase tracking-[0.28em] text-white/46">来源追踪</p>
                <div className="mt-4 space-y-3">
                  {campaignView.citations.length > 0 ? (
                    campaignView.citations.map((citation) => (
                      <a
                        key={`${citation.label}-${citation.url}`}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-white/6 bg-white/5 px-4 py-3 transition hover:bg-white/10"
                        href={citation.url}
                        rel="noreferrer"
                        target="_blank"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-white">{citation.label}</p>
                          <p className="truncate text-sm text-white/54">{citation.url}</p>
                        </div>
                        <ExternalLink className="h-4 w-4 shrink-0 text-white/40" />
                      </a>
                    ))
                  ) : (
                    <div className="rounded-2xl border border-white/6 bg-white/5 px-4 py-4 text-sm text-white/60">
                      这次结果没有返回来源链接。后端可能返回了纯综合生成内容，或当前使用的是演示回退结果。
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          {campaignView.metrics.map((metric) => (
            <div key={metric.label} className="glass-panel rounded-[1.5rem] p-5">
              <p className="text-sm text-white/52">{metric.label}</p>
              <p className="mt-3 text-3xl font-semibold text-white">{metric.value}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

import { AgentStatusPill, Badge } from "@viralforge/ui";
import { Play, Radar, Zap } from "lucide-react";

import { demoCampaign } from "@/lib/demo-data";

export function HeroPreview() {
  return (
    <div className="glass-panel relative overflow-hidden rounded-[2rem] p-6">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(103,232,249,0.16),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(255,123,114,0.16),transparent_26%)]" />
      <div className="relative space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.34em] text-cyan-200/70">
              7-Agent Live SSE Pipeline · v0.2.0
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-white">
              {demoCampaign.campaignName}
            </h2>
          </div>
          <Badge variant="emerald">
            <span className="h-2 w-2 rounded-full bg-emerald-300" />
            实时流式编排就绪
          </Badge>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {demoCampaign.metrics.map((metric) => (
            <div
              key={metric.label}
              className="rounded-2xl border border-white/8 bg-white/5 p-3.5"
            >
              <p className="text-xs text-white/56">{metric.label}</p>
              <p className="mt-2 text-xl font-semibold text-white">{metric.value}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-[0.96fr_1.04fr]">
          <div className="space-y-2.5">
            {demoCampaign.agents.map((agent, idx) => (
              <div
                key={agent.id}
                className="flex items-center gap-3 rounded-2xl border border-white/8 bg-slate-950/38 px-3.5 py-2.5"
              >
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-semibold text-white"
                  style={{ backgroundColor: agent.tint }}
                >
                  {idx + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium text-white">
                      {agent.name} · {agent.title}
                    </p>
                    <AgentStatusPill label={agent.status} status="completed" />
                  </div>
                  <p className="mt-0.5 truncate text-xs text-white/54">{agent.focus}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col justify-between rounded-[1.75rem] border border-white/8 bg-slate-950/40 p-5">
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.24em] text-white/48">
                    SSE Event Stream
                  </p>
                  <p className="mt-1 text-lg font-medium text-white">7-Agent 协同推演日志</p>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-cyan-200/80">
                  <Play className="h-3.5 w-3.5" />
                  逐阶段实时交付
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                {demoCampaign.messages.map((message) => (
                  <div
                    key={message.id}
                    className="rounded-2xl border border-white/6 bg-white/5 px-3.5 py-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-medium text-cyan-100">{message.agentName}</p>
                      <p className="text-[11px] text-white/40">{message.timestamp}</p>
                    </div>
                    <p className="mt-1.5 text-xs leading-5 text-white/68">{message.content}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-cyan-300/14 bg-cyan-300/8 p-3.5">
                <div className="flex items-center gap-2 text-xs font-medium text-cyan-100">
                  <Radar className="h-3.5 w-3.5" />
                  全渠道原生资产台
                </div>
                <p className="mt-1.5 text-xs leading-5 text-cyan-50/84">
                  一次推演直出小红书种草、抖音黄金3秒脚本、X 线程、PH 首评与着陆页首屏。
                </p>
              </div>
              <div className="rounded-2xl border border-amber-300/14 bg-amber-300/8 p-3.5">
                <div className="flex items-center gap-2 text-xs font-medium text-amber-100">
                  <Zap className="h-3.5 w-3.5" />
                  一键导出作战白皮书
                </div>
                <p className="mt-1.5 text-xs leading-5 text-amber-50/84">
                  自动生成含预算配比表、风险诊断与 A/B 实验矩阵的 Markdown / JSON 报告。
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { Play, Radar, Zap } from "lucide-react";

import { demoCampaign } from "@/lib/demo-data";

export function HeroPreview() {
  return (
    <div className="glass-panel relative overflow-hidden rounded-[2rem] p-6">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(103,232,249,0.16),transparent_30%),radial-gradient(circle_at_bottom_left,rgba(255,123,114,0.16),transparent_26%)]" />
      <div className="relative space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.34em] text-white/50">
              实时演示
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-white">
              {demoCampaign.campaignName}
            </h2>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/18 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-200">
            <span className="h-2 w-2 rounded-full bg-emerald-300" />
            智能体运行中
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {demoCampaign.metrics.map((metric) => (
            <div key={metric.label} className="rounded-2xl border border-white/8 bg-white/5 p-4">
              <p className="text-sm text-white/58">{metric.label}</p>
              <p className="mt-3 text-2xl font-semibold text-white">{metric.value}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-[0.92fr_1.08fr]">
          <div className="space-y-3">
            {demoCampaign.agents.slice(0, 4).map((agent) => (
              <div
                key={agent.id}
                className="flex items-center gap-3 rounded-2xl border border-white/8 bg-slate-950/34 px-4 py-3"
              >
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-2xl text-lg font-semibold"
                  style={{ backgroundColor: agent.tint }}
                >
                  {agent.avatar}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate font-medium text-white">{agent.name}</p>
                    <span className="text-xs uppercase tracking-[0.24em] text-white/42">
                      {agent.status}
                    </span>
                  </div>
                  <p className="truncate text-sm text-white/55">{agent.focus}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-[1.75rem] border border-white/8 bg-slate-950/36 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/52">编排流</p>
                <p className="mt-1 text-lg font-medium text-white">团队活动日志</p>
              </div>
              <div className="flex items-center gap-2 text-xs text-white/46">
                <Play className="h-3.5 w-3.5" />
                实时
              </div>
            </div>
            <div className="mt-4 space-y-3">
              {demoCampaign.messages.slice(0, 4).map((message) => (
                <div
                  key={message.id}
                  className="rounded-2xl border border-white/6 bg-white/5 px-4 py-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-white">{message.agentName}</p>
                    <p className="text-xs text-white/40">{message.timestamp}</p>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-white/64">{message.content}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-cyan-300/12 bg-cyan-300/8 p-4">
                <div className="flex items-center gap-2 text-sm text-cyan-100">
                  <Radar className="h-4 w-4" />
                  趋势脉冲
                </div>
                <p className="mt-2 text-sm leading-6 text-cyan-50/84">
                  X 与 Reddit 的信号激增表明，相比泛泛的 AI 效率叙事，面向创作者与
                  创业者的“公开构建”定位更容易形成传播。
                </p>
              </div>
              <div className="rounded-2xl border border-orange-300/12 bg-orange-300/8 p-4">
                <div className="flex items-center gap-2 text-sm text-orange-100">
                  <Zap className="h-4 w-4" />
                  创意方向
                </div>
                <p className="mt-2 text-sm leading-6 text-orange-50/84">
                  强化“玻璃驾驶舱里的营销代理公司”这个核心隐喻，用在发布视频和
                  首页主视觉动效里。
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

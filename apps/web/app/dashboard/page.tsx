import { Badge } from "@viralforge/ui";
import { Home, Sparkles } from "lucide-react";
import Link from "next/link";

import { AgentBoard } from "@/components/dashboard/agent-board";

export default function DashboardPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-6 py-8 lg:px-10">
      <header className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs text-white/72 transition hover:bg-white/10"
              href="/"
            >
              <Home className="h-3.5 w-3.5" />
              返回首页
            </Link>
            <Badge variant="cyan">
              <Sparkles className="h-3 w-3" />
              7-Agent Orchestration Engine v0.2.0
            </Badge>
          </div>
          <p className="text-xs uppercase tracking-[0.28em] text-white/46">
            SSE Live Stream · Multi-Channel Studio · Playbook Export
          </p>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              全域营销智能体实时作战指挥台
            </h1>
            <p className="max-w-3xl text-sm leading-7 text-white/68 sm:text-base">
              市场策略总监、受众心理洞察官、爆款钩子架构师、多渠道首席文案、视觉导演、渠道预算规划师与效果分析师按序接力，实时生成可直接落地的增长战役。
            </p>
          </div>
        </div>
      </header>

      <AgentBoard />
    </main>
  );
}

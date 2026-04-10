import { AgentBoard } from "@/components/dashboard/agent-board";

export default function DashboardPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-6 py-8 lg:px-10">
      <header className="space-y-3">
        <p className="text-sm uppercase tracking-[0.4em] text-cyan-200/72">
          营销作战指挥台
        </p>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <h1 className="text-4xl font-semibold tracking-tight text-white">
              智能体实时协作
            </h1>
            <p className="max-w-3xl text-base leading-7 text-white/68">
              这个面板展示策略师、研究员、文案师、视觉设计师、分发官、分析师和优化师
              如何在同一个高质感协作层里并行工作。
            </p>
          </div>
          <div className="glass-panel rounded-2xl px-4 py-3 text-sm text-white/70">
            实时预览已接通。当前面板会直接调用后端预览 API，并在页面中渲染 xAI 的营销输出。
          </div>
        </div>
      </header>
      <AgentBoard />
    </main>
  );
}

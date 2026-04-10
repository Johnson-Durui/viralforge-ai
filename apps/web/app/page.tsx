import Link from "next/link";
import { ArrowRight, Sparkles, Stars } from "lucide-react";

import { HeroPreview } from "@/components/marketing/hero-preview";

const launchPoints = [
  "7 个营销智能体实时协同作战",
  "适合截图传播的科幻协作界面",
  "从策略到内容到优化形成实时闭环",
];

export default function HomePage() {
  return (
    <main className="relative overflow-hidden">
      <div className="grid-fade absolute inset-x-0 top-0 h-[36rem] opacity-40" />
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col justify-center gap-16 px-6 py-12 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/72 backdrop-blur">
              <Sparkles className="h-4 w-4 text-cyan-300" />
              面向 Product Hunt 爆发式发布的 AI 营销操作系统
            </div>
            <div className="space-y-5">
              <p className="text-sm uppercase tracking-[0.4em] text-cyan-200/72">
                ViralForge AI / 智营Crew
              </p>
              <h1 className="max-w-3xl text-5xl font-semibold tracking-tight text-white sm:text-6xl lg:text-7xl">
                把一句需求直接变成 <span className="text-gradient">爆款增长机器</span> 的智能体团队。
              </h1>
              <p className="max-w-2xl text-lg leading-8 text-white/70">
                输入产品、受众和预算，实时观看一组 AI 营销专家自动完成趋势研究、创意生成、
                渠道分发与持续优化，整个过程像电影里的指挥中心一样展开。
              </p>
            </div>
            <div className="flex flex-col gap-4 sm:flex-row">
              <Link
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 font-medium text-slate-950 transition hover:bg-cyan-100"
                href="/dashboard"
              >
                打开实时作战面板
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/12 bg-white/5 px-6 py-3 font-medium text-white/82 transition hover:bg-white/10"
                href="#launch-pillars"
              >
                查看核心亮点
                <Stars className="h-4 w-4" />
              </a>
            </div>
            <div
              className="grid gap-3 text-sm text-white/72 sm:grid-cols-3"
              id="launch-pillars"
            >
              {launchPoints.map((point) => (
                <div
                  key={point}
                  className="glass-panel rounded-2xl px-4 py-4"
                >
                  {point}
                </div>
              ))}
            </div>
          </div>
          <HeroPreview />
        </div>
      </section>
    </main>
  );
}

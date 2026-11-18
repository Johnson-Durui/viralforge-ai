import { Badge, SectionHeader } from "@viralforge/ui";
import { ArrowRight, Check, Layers, Sparkles, Stars, TrendingUp } from "lucide-react";
import Link from "next/link";

import { HeroPreview } from "@/components/marketing/hero-preview";

const launchPoints = [
  {
    title: "7-Agent 专业营销编排管线",
    detail: "从市场策略、受众心理、爆款钩子到文案、视觉分镜、预算精算与 A/B 矩阵全链路闭环。",
    icon: Layers,
  },
  {
    title: "SSE 实时流式推演 + 零密钥自适应引擎",
    detail: "既支持接入 xAI / OpenAI 实时推理，也内置自适应策略引擎，开箱即用零配置。",
    icon: Sparkles,
  },
  {
    title: "跨平台资产工作台与白皮书导出",
    detail: "小红书、抖音脚本、X 线程、Product Hunt 首发包一键复制，支持下载 Markdown 执行手册。",
    icon: TrendingUp,
  },
];

const pipelineRoles = [
  "01 · Market Strategist 市场策略",
  "02 · Audience Psychologist 受众心理",
  "03 · Hook Architect 爆款钩子评分",
  "04 · Copywriter 全渠道文案",
  "05 · Visual Director 视觉与分镜",
  "06 · Channel Growth Planner 预算排期",
  "07 · Performance Analyst 预测与A/B实验",
];

export default function HomePage() {
  return (
    <main className="relative overflow-hidden">
      <div className="grid-fade absolute inset-x-0 top-0 h-[38rem] opacity-40" />
      <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col justify-center gap-16 px-6 py-12 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:items-center">
          <div className="space-y-8">
            <Badge variant="cyan">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              ViralForge AI v0.2.0 · 7-Agent Multi-Channel Growth OS
            </Badge>

            <div className="space-y-5">
              <p className="text-sm uppercase tracking-[0.4em] text-cyan-200/72">
                ViralForge AI / 智营指挥舱
              </p>
              <h1 className="max-w-3xl text-5xl font-semibold tracking-tight text-white sm:text-6xl lg:text-7xl">
                把一句产品简报实时锻造成 <span className="text-gradient">全域爆款增长战役</span>。
              </h1>
              <p className="max-w-2xl text-lg leading-8 text-white/70">
                输入品牌、受众、预算、目标渠道与品牌调性，实时观看 7 位 AI 营销专家通过 SSE
                流式协同完成品类破局、高分病毒钩子、小红书/抖音/X/PH 原生资产、动态预算拆解与 A/B
                实验矩阵。
              </p>
            </div>

            <div className="flex flex-col gap-4 sm:flex-row">
              <Link
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 font-medium text-slate-950 transition hover:bg-cyan-100"
                href="/dashboard"
              >
                打开 7-Agent 实时作战面板
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/12 bg-white/5 px-6 py-3.5 font-medium text-white/82 transition hover:bg-white/10"
                href="#launch-pillars"
              >
                探索管线架构
                <Stars className="h-4 w-4" />
              </a>
            </div>

            <div className="flex flex-wrap gap-2">
              {pipelineRoles.map((role) => (
                <span
                  key={role}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/68"
                >
                  <Check className="h-3 w-3 text-cyan-300" />
                  {role}
                </span>
              ))}
            </div>
          </div>

          <HeroPreview />
        </div>

        <div className="space-y-6 pt-4" id="launch-pillars">
          <SectionHeader
            description="从单一静态预览全面升级为具备 SSE 实时推演、上下文自适应策略引擎与本地持久化的多智能体营销工作台。"
            eyebrow="v0.2.0 Production Capabilities"
            title="为什么现代增长团队选择 ViralForge AI"
          />
          <div className="grid gap-4 md:grid-cols-3">
            {launchPoints.map((point) => {
              const Icon = point.icon;
              return (
                <div key={point.title} className="glass-panel rounded-[1.75rem] p-6">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-200">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-white">{point.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-white/64">{point.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}

import { create } from "zustand";

import type { BrandTone } from "@/lib/api/campaigns";

export type CampaignPreset = {
  id: string;
  label: string;
  badge: string;
  brandName: string;
  productSummary: string;
  targetAudience: string;
  budgetUsd: number;
  goals: string;
  selectedChannels: string[];
  tone: BrandTone;
};

export const CHANNEL_OPTIONS: { id: string; label: string; hint: string }[] = [
  { id: "小红书", label: "小红书", hint: "痛点种草 / 搜索长尾" },
  { id: "抖音", label: "抖音短视频", hint: "黄金3秒破圈拉新" },
  { id: "X", label: "X / Twitter", hint: "创始人叙事裂变" },
  { id: "Product Hunt", label: "Product Hunt", hint: "全球首发冲榜" },
  { id: "LinkedIn", label: "LinkedIn", hint: "B2B 决策者触达" },
  { id: "Email", label: "Email 私域", hint: "Waitlist 激活转化" },
  { id: "YouTube", label: "YouTube / B站", hint: "深度评测背书" },
  { id: "Instagram", label: "Instagram", hint: "高审美视觉轮播" },
];

export const TONE_OPTIONS: { value: BrandTone; label: string; desc: string }[] = [
  {
    value: "cinematic-authoritative",
    label: "电影级权威",
    desc: "高对比品类掌控感 · 适合旗舰发布",
  },
  {
    value: "bold-founder",
    label: "犀利创始人",
    desc: "反套路直言 · 适合 Build in Public",
  },
  {
    value: "playful-viral",
    label: "高网感破圈",
    desc: "强好奇心钩子 · 适合小红书/抖音裂变",
  },
  {
    value: "technical-sharp",
    label: "硬核极客风",
    desc: "指标可验证 · 适合开发者与效率工具",
  },
  {
    value: "warm-lifestyle",
    label: "温度感种草",
    desc: "真实生活共鸣 · 适合新消费与生活方式",
  },
];

export const CAMPAIGN_PRESETS: CampaignPreset[] = [
  {
    id: "ph-ai-launch",
    label: "AI 产品全球冲榜",
    badge: "$6,000 · 旗舰首发",
    brandName: "ViralForge AI",
    productSummary:
      "面向精益增长团队的 7-Agent 自治营销引擎，30 秒将一句产品简报转化为定位、高分钩子、跨平台脚本与动态预算方案。",
    targetAudience: "独立开发者、AI SaaS 创始人、精益增长负责人",
    budgetUsd: 6000,
    goals: "冲刺 Product Hunt 当日 Top 3\n首周获取 1,500+ 高意向种子注册\n引爆 X 与小红书实机截图口碑",
    selectedChannels: ["Product Hunt", "X", "小红书", "抖音"],
    tone: "cinematic-authoritative",
  },
  {
    id: "dtc-beauty-seed",
    label: "新消费爆品冷启动",
    badge: "$8,500 · 种草放量",
    brandName: "澄光植萃熬夜修护精粹",
    productSummary:
      "专为高压熬夜肌研发的微囊锁鲜修护精华，7天实测改善暗沉粗糙，零酒精温和配方兼顾清爽肤感与长效透亮。",
    targetAudience: "一二线城市熬夜职场女性、成分党护肤控、精致生活博主",
    budgetUsd: 8500,
    goals: "打透小红书“熬夜救急精华”搜索卡位\n抖音短视频测出高 ROI 爆款前3秒素材\n沉淀首批 800 条真实带图好评",
    selectedChannels: ["小红书", "抖音", "Instagram", "Email"],
    tone: "warm-lifestyle",
  },
  {
    id: "oss-devtool-zero",
    label: "开源极客 $0 破圈",
    badge: "$0 · 纯有机增长",
    brandName: "EdgeTrace CLI",
    productSummary:
      "零侵入一行命令定位分布式微服务延迟瓶颈的开源可观测性 CLI，内存占用低于 12MB，支持本地火焰图秒级回放。",
    targetAudience: "后端架构师、DevOps 工程师、云原生全栈开发者",
    budgetUsd: 0,
    goals: "首周突破 1,200 GitHub Stars\n引爆 X 与技术社区硬核基准评测讨论\n吸引 50 位早期企业架构师试用",
    selectedChannels: ["X", "Product Hunt", "YouTube", "Email"],
    tone: "technical-sharp",
  },
  {
    id: "creator-saas-viral",
    label: "创作者工具网感裂变",
    badge: "$2,400 · 精益种草",
    brandName: "ClipPulse 灵感切片舱",
    productSummary:
      "自动识别播客与长视频高能金句，一键生成带动态花字、情绪卡点与多平台封面图的爆款竖屏短视频工具。",
    targetAudience: "知识博主、播客主理人、一人公司自媒体创作者",
    budgetUsd: 2400,
    goals: "单条演示视频突破 20 万自然播放\n通过评论区口令裂变拉新 2,000 创作者\n首月付费订阅转化率突破 6%",
    selectedChannels: ["抖音", "小红书", "X", "YouTube"],
    tone: "playful-viral",
  },
];

type CampaignWizardState = {
  brandName: string;
  productSummary: string;
  targetAudience: string;
  budgetUsd: number;
  goals: string;
  selectedChannels: string[];
  tone: BrandTone;
  selectedAgentId: string;
  activeStudioTab: string;
  historyDrawerOpen: boolean;
  setBrandName: (value: string) => void;
  setProductSummary: (value: string) => void;
  setTargetAudience: (value: string) => void;
  setBudgetUsd: (value: number) => void;
  setGoals: (value: string) => void;
  toggleChannel: (channelId: string) => void;
  setSelectedChannels: (channels: string[]) => void;
  setTone: (tone: BrandTone) => void;
  setSelectedAgentId: (value: string) => void;
  setActiveStudioTab: (tab: string) => void;
  setHistoryDrawerOpen: (open: boolean) => void;
  applyPreset: (preset: CampaignPreset) => void;
};

const defaultPreset = CAMPAIGN_PRESETS[0];

export const useCampaignWizardStore = create<CampaignWizardState>((set) => ({
  brandName: defaultPreset.brandName,
  productSummary: defaultPreset.productSummary,
  targetAudience: defaultPreset.targetAudience,
  budgetUsd: defaultPreset.budgetUsd,
  goals: defaultPreset.goals,
  selectedChannels: defaultPreset.selectedChannels,
  tone: defaultPreset.tone,
  selectedAgentId: "market_strategist",
  activeStudioTab: "xiaohongshu",
  historyDrawerOpen: false,
  setBrandName: (value) => set({ brandName: value }),
  setProductSummary: (value) => set({ productSummary: value }),
  setTargetAudience: (value) => set({ targetAudience: value }),
  setBudgetUsd: (value) => set({ budgetUsd: Math.max(0, Math.round(value || 0)) }),
  setGoals: (value) => set({ goals: value }),
  toggleChannel: (channelId) =>
    set((state) => {
      const exists = state.selectedChannels.includes(channelId);
      if (exists) {
        if (state.selectedChannels.length <= 1) {
          return state;
        }
        return {
          selectedChannels: state.selectedChannels.filter((id) => id !== channelId),
        };
      }
      return { selectedChannels: [...state.selectedChannels, channelId] };
    }),
  setSelectedChannels: (channels) => set({ selectedChannels: channels }),
  setTone: (tone) => set({ tone }),
  setSelectedAgentId: (value) => set({ selectedAgentId: value }),
  setActiveStudioTab: (tab) => set({ activeStudioTab: tab }),
  setHistoryDrawerOpen: (open) => set({ historyDrawerOpen: open }),
  applyPreset: (preset) =>
    set({
      brandName: preset.brandName,
      productSummary: preset.productSummary,
      targetAudience: preset.targetAudience,
      budgetUsd: preset.budgetUsd,
      goals: preset.goals,
      selectedChannels: preset.selectedChannels,
      tone: preset.tone,
    }),
}));

import { create } from "zustand";

type CampaignWizardState = {
  brandName: string;
  productSummary: string;
  targetAudience: string;
  budget: string;
  goals: string;
  channels: string;
  selectedAgentId: string;
  setBrandName: (value: string) => void;
  setProductSummary: (value: string) => void;
  setTargetAudience: (value: string) => void;
  setBudget: (value: string) => void;
  setGoals: (value: string) => void;
  setChannels: (value: string) => void;
  setSelectedAgentId: (value: string) => void;
};

export const useCampaignWizardStore = create<CampaignWizardState>((set) => ({
  brandName: "ViralForge AI",
  productSummary:
    "一个为增长团队打造的 AI 营销智能体团队，能够实时完成研究、创意、分发与优化。",
  targetAudience: "独立开发者、创业者、精益增长团队。",
  budget: "6000 美元启动预算",
  goals: "在 Product Hunt 发布\n提升等候名单注册量\n打造值得截图传播的社交声量",
  channels: "X\nLinkedIn\nEmail\nTikTok",
  selectedAgentId: "strategist",
  setBrandName: (value) => set({ brandName: value }),
  setProductSummary: (value) => set({ productSummary: value }),
  setTargetAudience: (value) => set({ targetAudience: value }),
  setBudget: (value) => set({ budget: value }),
  setGoals: (value) => set({ goals: value }),
  setChannels: (value) => set({ channels: value }),
  setSelectedAgentId: (value) => set({ selectedAgentId: value }),
}));

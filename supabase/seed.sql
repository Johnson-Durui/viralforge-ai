-- ViralForge AI v0.2.0 Seed Data
insert into public.campaigns (
  campaign_id,
  title,
  brand_name,
  product_summary,
  target_audience,
  budget_usd,
  tone,
  primary_goal,
  goals,
  channels,
  status,
  provider,
  readiness_score,
  analytics
)
values (
  'cmp-showcase-001',
  'ViralForge AI · Product Hunt 全球首发战役',
  'ViralForge AI',
  '面向精益增长团队的 7-Agent 自治营销引擎，30 秒打通定位、爆款钩子、全渠道文案与动态预算方案。',
  '独立开发者、AI SaaS 创始人、精益增长负责人',
  6000,
  'cinematic-authoritative',
  'product_launch',
  '["冲刺 Product Hunt 当日 Top 3", "获取 1500+ 早期注册"]'::jsonb,
  '["Product Hunt", "X", "小红书", "抖音"]'::jsonb,
  'completed',
  'adaptive-engine',
  93,
  '{"projected_reach": "680K", "estimated_ctr": "4.8%", "projected_roas": "4.6x", "active_experiments": 4, "readiness_score": 93}'::jsonb
)
on conflict (campaign_id) do nothing;

insert into public.campaign_agent_outputs (
  campaign_id,
  agent_key,
  agent_name,
  role,
  zh_role,
  stage_order,
  status,
  duration_ms,
  headline,
  summary,
  deliverables
)
values
  ('cmp-showcase-001', 'market_strategist', 'Nova', 'Market Strategist', '市场策略总监', 1, 'completed', 210, '7-Agent 自治增长指挥舱定位', '确立高对比度品类楔子与全渠道首发叙事。', '["差异化楔子", "三大价值支柱"]'::jsonb),
  ('cmp-showcase-001', 'hook_architect', 'Spark', 'Hook Architect', '爆款钩子架构师', 3, 'completed', 195, '冠军钩子综合评分 92.4/100', '按好奇心、紧迫感与清晰度量化筛选首屏钩子。', '["反常识破局钩子", "预算实证钩子"]'::jsonb),
  ('cmp-showcase-001', 'performance_analyst', 'Pulse', 'Performance Analyst', '效果预测与实验分析师', 7, 'completed', 260, '就绪度 93/100 · ROAS 4.6x', '校准曝光区间并部署 4 组 A/B 实验。', '["Readiness 93/100", "4组 A/B 实验矩阵"]'::jsonb)
on conflict (campaign_id, agent_key) do nothing;

insert into public.campaign_assets (
  campaign_id,
  asset_key,
  title,
  asset_type,
  channel,
  status,
  summary,
  content,
  call_to_action,
  tags,
  estimated_engagement
)
values (
  'cmp-showcase-001',
  'asset-xiaohongshu',
  'ViralForge AI · 小红书高赞种草笔记',
  'copy',
  'xiaohongshu',
  'ready',
  '痛点场景切入 + 三大核心卖点 + 评论区钩子互动词。',
  '📌 标题：熬夜一周写的推广方案，被这套 7-Agent 指挥舱 30 秒秒了🔥',
  '评论区回复【ViralForge】领取完整作战模板',
  '["#ViralForgeAI", "#增长黑客", "#效率神器"]'::jsonb,
  '预计收藏率 8.8% - 11.4%'
)
on conflict (campaign_id, asset_key) do nothing;

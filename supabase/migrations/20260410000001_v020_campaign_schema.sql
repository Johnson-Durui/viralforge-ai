-- ViralForge AI v0.2.0 Production Schema Migration
-- Core tables: campaigns, campaign_agent_outputs, campaign_assets

create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. Campaigns (Master Run & Domain Intelligence Aggregates)
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  campaign_id text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  title text not null,
  brand_name text not null,
  product_summary text not null,
  target_audience text not null,
  budget_usd integer not null default 0 check (budget_usd >= 0),
  tone text not null default 'cinematic-authoritative',
  primary_goal text not null default 'product_launch',
  goals jsonb not null default '[]'::jsonb,
  channels jsonb not null default '[]'::jsonb,
  status text not null default 'completed',
  provider text not null default 'adaptive-engine',
  readiness_score integer not null default 85 check (readiness_score between 0 and 100),
  positioning jsonb not null default '{}'::jsonb,
  audience_insights jsonb not null default '{}'::jsonb,
  viral_hooks jsonb not null default '[]'::jsonb,
  visual_direction jsonb not null default '{}'::jsonb,
  budget_plan jsonb not null default '{}'::jsonb,
  analytics jsonb not null default '{}'::jsonb,
  runtime jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_campaigns_created_at
  on public.campaigns (created_at desc);

create index if not exists idx_campaigns_user_created
  on public.campaigns (user_id, created_at desc);

drop trigger if exists trg_campaigns_updated_at on public.campaigns;
create trigger trg_campaigns_updated_at
before update on public.campaigns
for each row execute function public.set_updated_at();

-- 2. Campaign Agent Outputs (7-Agent Pipeline Execution Trace)
create table if not exists public.campaign_agent_outputs (
  id uuid primary key default gen_random_uuid(),
  campaign_id text not null references public.campaigns(campaign_id) on delete cascade,
  agent_key text not null,
  agent_name text not null,
  role text not null,
  zh_role text not null default '',
  stage_order integer not null check (stage_order between 1 and 7),
  status text not null default 'completed',
  duration_ms integer not null default 0 check (duration_ms >= 0),
  headline text not null default '',
  summary text not null default '',
  deliverables jsonb not null default '[]'::jsonb,
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  constraint uq_campaign_agent_stage unique (campaign_id, agent_key)
);

create index if not exists idx_campaign_agent_outputs_order
  on public.campaign_agent_outputs (campaign_id, stage_order asc);

-- 3. Campaign Assets (Multi-Channel Copy, Video Scripts, Landing Hero & Visual Storyboards)
create table if not exists public.campaign_assets (
  id uuid primary key default gen_random_uuid(),
  campaign_id text not null references public.campaigns(campaign_id) on delete cascade,
  asset_key text not null,
  title text not null,
  asset_type text not null,
  channel text not null default 'general',
  status text not null default 'ready',
  summary text not null default '',
  content text not null default '',
  call_to_action text not null default '',
  tags jsonb not null default '[]'::jsonb,
  estimated_engagement text not null default '',
  preview_url text,
  created_at timestamptz not null default timezone('utc', now()),
  constraint uq_campaign_asset_key unique (campaign_id, asset_key)
);

create index if not exists idx_campaign_assets_channel
  on public.campaign_assets (campaign_id, channel);

-- Row Level Security (RLS)
alter table public.campaigns enable row level security;
alter table public.campaign_agent_outputs enable row level security;
alter table public.campaign_assets enable row level security;

create policy "Users can view own or public demo campaigns"
  on public.campaigns
  for select
  using (user_id is null or auth.uid() = user_id);

create policy "Authenticated users can insert own campaigns"
  on public.campaigns
  for insert
  with check (auth.uid() = user_id or user_id is null);

create policy "Users can view agent outputs of visible campaigns"
  on public.campaign_agent_outputs
  for select
  using (
    exists (
      select 1
      from public.campaigns c
      where c.campaign_id = campaign_agent_outputs.campaign_id
        and (c.user_id is null or c.user_id = auth.uid())
    )
  );

create policy "Users can view assets of visible campaigns"
  on public.campaign_assets
  for select
  using (
    exists (
      select 1
      from public.campaigns c
      where c.campaign_id = campaign_assets.campaign_id
        and (c.user_id is null or c.user_id = auth.uid())
    )
  );

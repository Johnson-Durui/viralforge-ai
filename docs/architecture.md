# ViralForge AI Architecture (v0.2.0)

## 1. Architectural Vision

ViralForge AI v0.2.0 upgrades the repository from an early UI/API scaffold into an **operational, multi-agent marketing orchestration engine** with real-time Server-Sent Events (SSE), context-adaptive offline intelligence, optional live LLM synthesis, local/cloud campaign persistence, and executive playbook export.

The system is structured around three core architectural principles:

1. **Zero-Friction Operational Readiness**: Core FastAPI dependencies remain lightweight (`fastapi`, `httpx`, `pydantic-settings`, `sse-starlette`, `uvicorn`), isolating heavy agent frameworks (`crewai`) as an optional extra (`[crew]`). New contributors can boot and test the full 7-agent pipeline in seconds without API keys or dependency conflicts.
2. **Deterministic Structure + Live Reasoning Overlay**: `AdaptiveStrategyEngine` guarantees every structured domain contract (exact USD budget conservation, scored viral hooks, 6 channel-native assets, 4-color visual system, KPI ranges, and A/B test matrix) is always populated and tailored to the brief. When `XAI_API_KEY` is configured, `XAIClient` overlays live xAI (`/responses`) or OpenAI-compatible (`/chat/completions`) reasoning onto the structured baseline with automatic fallback on network/API errors.
3. **Triple-Layer Resilience in the Frontend**: `apps/web` streams live agent events over `POST /api/campaigns/stream` (SSE), falls back to `POST /api/campaigns/preview` if streaming is proxied/buffered, and falls back to a browser-native adaptive engine (`apps/web/lib/offline-engine.ts`) if the backend server is offline.

---

## 2. 7-Agent Orchestration Pipeline

Defined in `apps/api/app/agents/registry.py` and executed sequentially in `apps/api/app/services/strategy_engine.py`:

| Order | Key | Agent Persona | Core Responsibility & Structured Output |
| :---: | :--- | :--- | :--- |
| 1 | `market_strategist` | **Nova** · 市场策略总监 | Category frame, competitive wedge, campaign thesis, elevator pitch, 3 value pillars (`PositioningThesis`) |
| 2 | `audience_psychologist` | **Echo** · 受众心理洞察官 | 3 ICP persona segments, pain triggers, desire hooks, buying objections (`AudiencePsychology`) |
| 3 | `hook_architect` | **Spark** · 爆款钩子架构师 | 4+ viral hooks scored on curiosity, urgency, clarity, and weighted composite score (`list[ViralHook]`) |
| 4 | `copywriter` | **Lyra** · 多渠道首席文案 | Publication-ready copy across `xiaohongshu`, `douyin_script`, `x_thread`, `product_hunt`, and `landing_hero` |
| 5 | `visual_director` | **Astra** · 视觉与分镜导演 | Tone-adaptive 4-swatch hex palette, Midjourney/Flux Hero prompt, and 4-scene motion storyboard (`VisualDirection`) |
| 6 | `channel_growth_planner` | **Flux** · 渠道增长与预算规划师 | Largest-remainder channel budget split (`amount_usd` sums to exact `budget_usd`) + 3-phase launch timeline (`BudgetAllocationPlan`) |
| 7 | `performance_analyst` | **Pulse** · 效果预测与实验分析师 | Calibrated Impressions/CTR/CPA/ROAS intervals, risk flags, 4-row A/B matrix & Readiness Score (`AnalyticsSnapshot`) |

---

## 3. SSE Streaming Protocol (`POST /api/campaigns/stream`)

`POST /api/campaigns/stream` returns `text/event-stream` via `sse-starlette` (`EventSourceResponse`) with the following ordered event lifecycle:

1. `run_started` — Emits brand metadata, `total_agents: 7`, active provider, and start timestamp.
2. Per-agent loop (`step = 1..7`):
   - `agent_started` — Identifies active agent key, role, and focus so the UI highlights the current stage.
   - `agent_progress` — Emits incremental `progress_pct` and live collaboration `AgentMessage`.
   - `agent_artifact` — Streams stage headline, summary, deliverables, and newly generated channel `CampaignAsset`s.
   - `agent_completed` — Marks the stage completed with `duration_ms` and updated `progress_pct`.
3. Persistence — Saves the completed `CampaignRun` atomically into `CampaignStore`.
4. `run_completed` — Emits final `campaign_id`, `readiness_score`, and the complete `CampaignRun` payload.

---

## 4. Persistence & Playbook Export Layer

- **Local Repository (`apps/api/app/services/store.py`)**:
  - Thread-safe (`RLock`) atomic temp-file swap JSON store defaulting to `apps/api/.data/campaigns.json` (gitignored).
  - Injectable via `CAMPAIGN_STORE_PATH` or FastAPI `app.dependency_overrides[get_campaign_store]` for isolated testing.
- **Executive Playbook Exporter (`apps/api/app/services/exporter.py`)**:
  - `GET /api/campaigns/{campaign_id}/export?format=markdown` renders a complete, downloadable `.md` executive playbook containing brief metadata, positioning pillars, ICP personas, Markdown tables for viral hooks, fenced channel copy blocks, hex color tokens, budget tables, risk flags, and A/B test matrices.
  - `GET /api/campaigns/{campaign_id}/export?format=json` exports a versioned JSON envelope (`schema_version: "0.2.0"`).
- **Cloud Database Schema (`supabase/migrations/20260410000001_v020_campaign_schema.sql`)**:
  - Defines `public.campaigns`, `public.campaign_agent_outputs`, and `public.campaign_assets` with JSONB domain columns, foreign-key cascades, indexes, `updated_at` triggers, and Row-Level Security (RLS) policies.

---

## 5. Frontend & Shared Design System

- **`packages/ui` (`@viralforge/ui`)**:
  - Provides typed React 19 + Tailwind design-system primitives: `Badge`, `MetricCard`, `AgentStatusPill`, and `SectionHeader`, consumed across both the landing page and `/dashboard` via Next.js `transpilePackages`.
- **`apps/web` (`@viralforge/web`)**:
  - **Brief Composer**: Quick industry preset templates, numeric USD budget selector, multi-channel chips, and 5 brand tone profiles managed via Zustand (`lib/store/campaign-wizard.ts`).
  - **Live Pipeline & Studio**: Real-time SSE progress bar, interactive 7-agent deliverable inspector, scored hook leaderboard with 1-click copy, 6-tab Multi-Channel Asset Studio, dynamic budget breakdown bars, A/B experiment matrix, slide-over Campaign History drawer, and 1-click `.md` / `.json` download.

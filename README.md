# ViralForge AI · 智营指挥舱 (v0.2.0)

<p align="center">
  <img src="https://img.shields.io/badge/version-0.2.0-06b6d4?style=for-the-badge" alt="Version 0.2.0" />
  <img src="https://img.shields.io/badge/Next.js-15_App_Router-000000?style=for-the-badge&logo=next.js" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/FastAPI-Python_3.11+-009688?style=for-the-badge&logo=fastapi" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Pipeline-7_Specialized_Agents-f59e0b?style=for-the-badge" alt="7-Agent Pipeline" />
  <img src="https://img.shields.io/badge/Streaming-SSE_Realtime-10b981?style=for-the-badge" alt="SSE Realtime" />
  <img src="https://img.shields.io/badge/License-MIT-6366f1?style=for-the-badge" alt="MIT License" />
</p>

<p align="center">
  <strong>Production-Grade 7-Agent AI Marketing Operating System · 全域多智能体营销编排引擎</strong><br />
  Turn a single product brief, audience, budget, and brand tone into a live-streamed multi-channel growth campaign — complete with scored viral hooks, ready-to-publish copy across Xiaohongshu / Douyin / X / Product Hunt, dynamic budget math, A/B experiment matrices, and 1-click Markdown Playbook export.
</p>

---

## ✨ Core Highlights | 核心特性

- **🧠 7-Agent Marketing Orchestration Pipeline（七大专业智能体接力编排）**
  1. **Market Strategist (`Nova` · 市场策略总监)** — Category framing, competitive wedge & unified campaign thesis.
  2. **Audience Psychologist (`Echo` · 受众心理洞察官)** — 3 ICP persona segments, visceral pain triggers & buying objections.
  3. **Hook Architect (`Spark` · 爆款钩子架构师)** — High-converting viral hooks quantitatively scored on *Curiosity*, *Urgency*, and *Clarity*.
  4. **Copywriter (`Lyra` · 多渠道首席文案)** — Copy-paste-ready assets for **小红书种草笔记**, **抖音黄金3秒短视频分镜脚本**, **X / Twitter 7-Part Thread**, **Product Hunt Launch Kit**, and **Landing Page Hero**.
  5. **Visual Director (`Astra` · 视觉与分镜导演)** — Brand 4-swatch hex token system, Midjourney/Flux Hero prompts & 4-scene video storyboards.
  6. **Channel Growth Planner (`Flux` · 渠道增长与预算规划师)** — Exact largest-remainder budget allocation across selected channels (`$0` organic bootstrap to `$15,000+` scale blitz) + 3-phase launch calendar.
  7. **Performance Analyst (`Pulse` · 效果预测与实验分析师)** — Calibrated Impressions / CTR / CPA / ROAS ranges, risk diagnostics, 4-row A/B test matrix & **Campaign Readiness Score (`0–100`)**.
- **⚡ Dual-Engine Execution（双模推理引擎：零密钥开箱即用 + xAI/OpenAI 实时模型增强）**
  - **Zero-Key Context-Adaptive Strategy Engine**: Works 100% offline out-of-the-box — dynamically adapts positioning, hooks, copy, hex palettes, budget math, and KPI ranges to your actual brand, brief, audience, budget, channels, and tone.
  - **Live xAI / OpenAI-Compatible Provider**: Set `XAI_API_KEY` (`XAI_BASE_URL`, `XAI_MODEL`) to overlay live LLM reasoning and real-time search citations with automatic graceful fallback.
- **📡 Real-Time SSE Execution Stream (`POST /api/campaigns/stream`)**
  - Streams `run_started` → per-agent `agent_started` / `agent_progress` / `agent_artifact` / `agent_completed` → `run_completed` events directly into the Next.js 15 Command Center.
- **📦 Persistence & 1-Click Executive Playbook Export**
  - Local thread-safe JSON campaign repository (`apps/api/.data/campaigns.json`, plus production Supabase PostgreSQL schema) with 1-click `.md` and `.json` Playbook export.

---

## 🏗️ 7-Agent Orchestration & SSE Dataflow | 系统架构流转图

```mermaid
flowchart LR
    subgraph Web["apps/web · Next.js 15 Command Center"]
        Composer["Rich Brief Composer\nBrand · Audience · Budget · Channels · Tone"]
        Progress["Live SSE Pipeline View\nProgress Bar & Agent Inspector"]
        Studio["Multi-Channel Studio\n小红书 · 抖音 · X · PH · Hero · Visual"]
        ExportBtn["History Drawer &\n1-Click .md / .json Export"]
    end

    subgraph API["apps/api · FastAPI v0.2.0"]
        StreamEP["POST /api/campaigns/stream\nSSE EventSourceResponse"]
        PreviewEP["POST /api/campaigns/preview"]
        Runner["Campaign Runner\nxAI Live + Adaptive Engine"]
        Store[("CampaignStore\nJSON Repo / Supabase SQL")]
        Exporter["Playbook Exporter\nMarkdown & JSON"]
    end

    subgraph Pipeline["7-Agent Sequential Pipeline"]
        A1["1. Market Strategist"] --> A2["2. Audience Psychologist"]
        A2 --> A3["3. Hook Architect"]
        A3 --> A4["4. Copywriter"]
        A4 --> A5["5. Visual Director"]
        A5 --> A6["6. Channel Growth Planner"]
        A6 --> A7["7. Performance Analyst"]
    end

    Composer -->|"POST JSON Brief"| StreamEP
    Composer -.->|"Fallback"| PreviewEP
    StreamEP --> Runner
    PreviewEP --> Runner
    Runner --> Pipeline
    Pipeline -->|"Per-Agent SSE Frames"| Progress
    Pipeline --> Studio
    Runner -->|"Persist Run"| Store
    Store --> Exporter
    Exporter -->|"Download Playbook"| ExportBtn
```

---

## 📂 Monorepo Workspace Map | 仓库目录结构

```text
viralforge-ai/
├── apps/
│   ├── api/                        # FastAPI v0.2.0 Multi-Agent Marketing Engine
│   │   ├── app/
│   │   │   ├── agents/             # 7-Agent registry & system/user prompt builders
│   │   │   ├── api/routes/         # /api/health, /api/campaigns (CRUD, SSE stream, export)
│   │   │   ├── core/               # Pydantic Settings (XAI_*, CAMPAIGN_STORE_PATH)
│   │   │   ├── orchestration/      # Runtime status & optional CrewAI extra bridge
│   │   │   ├── schemas/            # Strict Pydantic v2 domain contracts
│   │   │   └── services/           # AdaptiveStrategyEngine, XAIClient, Store & Exporter
│   │   ├── tests/                  # Comprehensive pytest suite (health, math, SSE, CRUD, export)
│   │   └── pyproject.toml          # Lightweight core deps + optional `[crew]` & `[dev]` extras
│   └── web/                        # Next.js 15 + React 19 + Tailwind v4 Command Center
│       ├── app/                    # Cinematic Landing Page (`/`) & Live Dashboard (`/dashboard`)
│       ├── components/             # Brief Composer, 7-Agent Board, Multi-Channel Studio
│       └── lib/                    # Typed API/SSE client, Zustand store, Offline fallback engine
├── packages/
│   ├── config/                     # Shared strict TypeScript configuration
│   └── ui/                         # `@viralforge/ui` primitives (Badge, MetricCard, AgentStatusPill, SectionHeader)
├── supabase/
│   ├── migrations/                 # PostgreSQL schema (`campaigns`, `campaign_agent_outputs`, `campaign_assets`)
│   └── seed.sql                    # Idempotent showcase seed data
└── docs/
    └── architecture.md             # Deep-dive v0.2.0 system architecture documentation
```

---

## 🚀 Quick Start | 快速启动指南

### 1. Start the FastAPI Backend (`apps/api`)

Core dependencies are intentionally lightweight (`fastapi`, `httpx`, `pydantic-settings`, `sse-starlette`, `uvicorn`) so installation finishes in seconds without heavy dependency conflicts:

```bash
cd apps/api
python -m venv .venv

# macOS / Linux
source .venv/bin/activate
# Windows PowerShell
.\.venv\Scripts\Activate.ps1

pip install -e ".[dev]"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

> **Optional CrewAI Extra**: If you also want the optional CrewAI runtime package installed, run `pip install -e ".[crew,dev]"`.

### 2. Choose Execution Mode (Zero-Key Adaptive vs. Live xAI / OpenAI-Compatible)

- **Mode A — Zero-Key Context-Adaptive Mode (Default, Instant)**:
  No `.env` or API key required! Leave `XAI_API_KEY` empty and the built-in `AdaptiveStrategyEngine` dynamically computes positioning, ICP personas, scored hooks, multi-channel copy, exact budget splits, and KPI projections from your brief.
- **Mode B — Live xAI / OpenAI-Compatible Provider**:
  Copy `apps/api/.env.example` to `apps/api/.env` and configure:
  ```env
  XAI_API_KEY=xai-your-real-key
  XAI_BASE_URL=https://api.x.ai/v1
  XAI_MODEL=grok-4.20-reasoning
  ```
  *(Any OpenAI-compatible `/chat/completions` base URL is also automatically supported.)*

### 3. Start the Next.js 15 Frontend (`apps/web`)

```bash
# From the repository root
npm install
npm run dev --workspace @viralforge/web
```

Open in your browser:
- **Landing Page**: `http://localhost:3000`
- **7-Agent Command Center**: `http://localhost:3000/dashboard`
- **Interactive OpenAPI Docs**: `http://localhost:8000/docs`

---

## 🔌 API Endpoints Reference | 后端接口一览

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Operational service metadata, active engine mode (`operational`), version (`0.2.0`) & capability list |
| `GET` | `/api/health` | Service health check and active provider (`adaptive-engine` or `xai-live`) |
| `GET` | `/api/campaigns/runtime` | 7-agent pipeline manifest, xAI status, and optional CrewAI extra availability |
| `POST` | `/api/campaigns/preview` | Execute full 7-agent campaign pipeline synchronously and persist `CampaignRun` |
| `POST` | `/api/campaigns/stream` | **Real-time SSE stream** (`run_started` → 7 × agent events → `run_completed`) + persistence |
| `GET` | `/api/campaigns` | List persisted campaign summaries (`?limit=20&include_demo=false`) |
| `GET` | `/api/campaigns/history` | List persisted runs combined with showcase history (`?include_demo=true`) |
| `GET` | `/api/campaigns/{campaign_id}` | Fetch a complete persisted `CampaignRun` by ID |
| `GET` | `/api/campaigns/{campaign_id}/export` | Download executive campaign playbook (`?format=markdown` or `?format=json`) |

---

## 🧪 Automated Testing & Linting | 测试与代码质量

Run the automated backend test suite (`pytest`) and linter (`ruff`) from the repository root:

```bash
python -m pytest apps/api/tests -v
python -m ruff check apps/api
```

Typecheck the Next.js 15 & `@viralforge/ui` TypeScript workspace:

```bash
npm run typecheck --workspace @viralforge/web
```

---

## 📄 License

Released under the [MIT License](./LICENSE).

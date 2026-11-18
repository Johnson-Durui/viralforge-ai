# ViralForge AI API (v0.2.0)

FastAPI multi-agent marketing orchestration, SSE execution streaming, local campaign persistence, and executive playbook export service.

## Key Capabilities

- **7-Agent Marketing Pipeline**: `Market Strategist` → `Audience Psychologist` → `Hook Architect` → `Copywriter` → `Visual Director` → `Channel Growth Planner` → `Performance Analyst`.
- **Context-Adaptive Offline Engine**: Generates dynamic positioning, ICP personas, scored hooks, 6 channel-native copy/visual assets, exact USD budget allocations, and KPI/ROAS projections without requiring external API keys.
- **Live xAI / OpenAI-Compatible Provider**: Automatically activates when `XAI_API_KEY` is configured (`XAI_BASE_URL`, `XAI_MODEL`), with graceful fallback to the adaptive engine on upstream errors.
- **Real-Time SSE Stream**: `POST /api/campaigns/stream` emits per-agent start, progress, artifact, and completion events.
- **Persistence & Export**: `GET /api/campaigns`, `GET /api/campaigns/{campaign_id}`, and `GET /api/campaigns/{campaign_id}/export?format=markdown|json`.

## Quick Start

```bash
cd apps/api
python -m venv .venv
source .venv/bin/activate  # Windows: .\.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## Run Tests & Linter

```bash
python -m pytest tests -v
python -m ruff check .
```

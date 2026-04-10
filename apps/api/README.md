# ViralForge API

FastAPI service layer for orchestration, agent execution, campaign history, and realtime events.

## Planned Responsibilities

- Accept new campaign briefs from the Next.js dashboard
- Build the 7-agent CrewAI runtime
- Stream agent progress, messages, and generated assets
- Persist campaign history and analytics to Supabase
- Expose publishing and optimization hooks for future integrations

## Current Upgrade State

- `POST /api/campaigns/preview` now prefers a live xAI response when `XAI_API_KEY` is configured.
- The live orchestration prompt uses the seven ViralForge agents and asks xAI to return structured campaign JSON.
- If xAI is unavailable or returns malformed output, the API falls back to the internal demo campaign payload so the UI still works.

## Local Development

```bash
python -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
uvicorn app.main:app --reload
```

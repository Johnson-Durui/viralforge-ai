# ViralForge AI

ViralForge AI is a cinematic AI marketing operating system scaffolded for a premium, multi-agent MVP.

## Overview

ViralForge AI turns a brief, audience, and budget into a live-feeling multi-agent marketing run.
The current scaffold includes:

- A Next.js dashboard with a premium, Chinese-language collaboration UI
- A FastAPI backend that can call xAI for live campaign previews
- Seven role-based marketing agents with explicit orchestration structure
- Demo-safe fallback responses when the live provider is unavailable

## Workspace Layout

```text
viralforge-ai
├── apps
│   ├── api         # FastAPI + CrewAI orchestration scaffold
│   └── web         # Next.js 15 landing page + dashboard shell
├── docs            # Product and architecture guidance
├── packages
│   ├── config      # Shared TypeScript config
│   └── ui          # Future shared UI library
└── supabase        # Seeds and migration placeholders
```

## Why This Structure

- `apps/web` is optimized for a viral Product Hunt-ready frontend with a premium landing page and live crew dashboard.
- `apps/api` isolates the agent system, orchestration, and platform integrations so we can graduate from demo mode to real agent execution cleanly.
- `packages/*` keeps shared config and future design system primitives reusable across apps.
- `supabase/` gives us a clean lane for auth, storage, campaign history, analytics, and realtime events.

## Local Development

### API

```bash
cd apps/api
python3 -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Web

```bash
cd apps/web
npm install
npm run dev
```

Then open:

- `http://localhost:3000`
- `http://localhost:3000/dashboard`

## Environment Variables

- Copy `.env.example` to `.env` where needed
- `apps/api/.env` is used for the xAI-backed campaign preview flow
- Never commit real API keys or service-role secrets

## Immediate Next Steps

1. Flesh out the landing page visuals and waitlist capture flow.
2. Replace demo campaign orchestration with live CrewAI tasks and tool integrations.
3. Wire Supabase auth, storage, and realtime streams into both apps.
4. Add asset generation integrations for image and short-form video pipelines.

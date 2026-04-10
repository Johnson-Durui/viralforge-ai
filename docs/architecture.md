# ViralForge AI Architecture

## Product Shape

ViralForge AI is designed as a premium autonomous marketing operating system. The product experience is split into two visible layers:

1. A cinematic frontend that makes agent collaboration feel alive and screenshot-worthy.
2. An orchestration backend that turns a campaign brief into coordinated research, strategy, creative, distribution, and optimization work.

## System Layout

### Frontend: `apps/web`

- Next.js 15 App Router
- Tailwind-based visual language with glassmorphism and dark cinematic gradients
- Zustand for lightweight campaign draft state
- TanStack Query for API and realtime data hydration
- shadcn/ui compatibility via `components.json`

### Backend: `apps/api`

- FastAPI service surface
- CrewAI-ready orchestration boundary in `app/orchestration/crew.py`
- Agent definitions in `app/agents/registry.py`
- Demo campaign responses in `app/services/demo_campaigns.py`
- Pydantic schemas for frontend/backend contract stability

### Shared / Infra

- `packages/config` for shared TypeScript configuration
- `packages/ui` reserved for reusable visual primitives
- `supabase/` for future schema, storage, auth, and realtime work

## First MVP Flow

1. User opens landing page and sees a live-feeling crew preview.
2. User enters a campaign brief in the dashboard.
3. Frontend sends the brief to the API.
4. API returns a campaign run object containing agent states, messages, assets, and metrics.
5. Frontend renders the stream as a realtime collaboration experience.
6. Supabase later stores runs, streams updates, and powers analytics history.

## Why This Shape Works

- The frontend can move fast on wow-factor without waiting for the full agent engine.
- The backend can start in demo mode and gradually replace mock services with live tools.
- The agent registry is explicit, making it easy to evolve prompts, roles, and tool access without rewriting the UI contract.

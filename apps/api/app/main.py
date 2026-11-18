from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.agents.registry import AGENT_REGISTRY
from app.api.routes.campaigns import router as campaigns_router
from app.api.routes.health import router as health_router
from app.core.config import APP_VERSION, get_settings

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version=APP_VERSION,
    summary="7-agent marketing orchestration, SSE execution stream, and campaign playbook API.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip() for origin in settings.allowed_origins.split(",") if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)

app.include_router(health_router, prefix="/api")
app.include_router(campaigns_router, prefix="/api")


@app.get("/", tags=["meta"])
async def root() -> dict[str, object]:
    live_settings = get_settings()
    return {
        "name": live_settings.app_name,
        "version": APP_VERSION,
        "status": "ready",
        "mode": "operational",
        "engine": "7-agent-orchestration-pipeline",
        "provider": "xai-live" if live_settings.has_live_xai_key else "adaptive-engine",
        "agents_count": len(AGENT_REGISTRY),
        "capabilities": [
            "7-agent-pipeline",
            "live-xai-openai-compatible-provider",
            "context-adaptive-offline-engine",
            "sse-realtime-stream",
            "campaign-persistence",
            "markdown-json-playbook-export",
        ],
        "docs_url": "/docs",
    }

from fastapi import APIRouter

from app.core.config import get_settings

router = APIRouter(tags=["health"])


@router.get("/health")
async def healthcheck() -> dict[str, str]:
    settings = get_settings()
    return {
        "status": "ok",
        "service": "viralforge-api",
        "version": settings.version,
        "mode": "operational",
        "provider": "xai-live" if settings.has_live_xai_key else "adaptive-engine",
    }

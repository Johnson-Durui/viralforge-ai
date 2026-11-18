from collections.abc import AsyncIterator
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import JSONResponse
from sse_starlette.sse import ServerSentEvent

from app.orchestration.crew import get_runtime_status
from app.schemas.campaign import CampaignCreateRequest, CampaignRun, CampaignSummary
from app.services.campaign_runner import build_campaign_run, stream_campaign_events
from app.services.exporter import export_campaign_json, export_campaign_markdown
from app.services.store import CampaignStore, get_campaign_store

router = APIRouter(prefix="/campaigns", tags=["campaigns"])

StoreDep = Annotated[CampaignStore, Depends(get_campaign_store)]


class SSEResponse(Response):
    """ASGI 3.0 streaming response for Server-Sent Events."""

    media_type = "text/event-stream"

    def __init__(
        self,
        stream: AsyncIterator[bytes],
        headers: dict[str, str] | None = None,
    ) -> None:
        self._stream = stream
        super().__init__(content=b"", status_code=200, headers=headers)

    async def __call__(self, scope: Any, receive: Any, send: Any) -> None:
        raw_headers = [
            (k.lower().encode("latin-1"), v.encode("latin-1"))
            for k, v in self.headers.items()
            if k.lower() != "content-length"
        ]
        await send(
            {
                "type": "http.response.start",
                "status": self.status_code,
                "headers": raw_headers,
            }
        )
        async for chunk in self._stream:
            await send(
                {
                    "type": "http.response.body",
                    "body": chunk,
                    "more_body": True,
                }
            )
        await send(
            {
                "type": "http.response.body",
                "body": b"",
                "more_body": False,
            }
        )


@router.get("", response_model=list[CampaignSummary])
async def list_campaigns(
    store: StoreDep,
    limit: int = Query(default=20, ge=1, le=100),
    include_demo: bool = Query(default=False),
) -> list[CampaignSummary]:
    return store.list_summaries(limit=limit, include_demo=include_demo)


@router.get("/history", response_model=list[CampaignSummary])
async def get_campaign_history(
    store: StoreDep,
    limit: int = Query(default=20, ge=1, le=100),
    include_demo: bool = Query(default=True),
) -> list[CampaignSummary]:
    return store.list_summaries(limit=limit, include_demo=include_demo)


@router.get("/runtime")
async def runtime_status() -> dict[str, object]:
    return get_runtime_status()


@router.post("/preview", response_model=CampaignRun)
async def preview_campaign(payload: CampaignCreateRequest, store: StoreDep) -> CampaignRun:
    return build_campaign_run(payload, store=store)


@router.post("/stream")
async def stream_campaign(
    payload: CampaignCreateRequest,
    store: StoreDep,
    delay_ms: int = Query(default=120, ge=0, le=1000),
) -> SSEResponse:
    async def _encoded_sse() -> AsyncIterator[bytes]:
        async for evt in stream_campaign_events(payload, store=store, delay_ms=delay_ms):
            yield ServerSentEvent(event=evt["event"], data=evt["data"]).encode()

    return SSEResponse(
        _encoded_sse(),
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/{campaign_id}", response_model=CampaignRun)
async def get_campaign_by_id(campaign_id: str, store: StoreDep) -> CampaignRun:
    run = store.get(campaign_id)
    if run is None:
        raise HTTPException(status_code=404, detail=f"Campaign '{campaign_id}' not found.")
    return run


@router.get("/{campaign_id}/export")
async def export_campaign_playbook(
    campaign_id: str,
    store: StoreDep,
    format: Literal["markdown", "json"] = Query(default="markdown"),
) -> Response:
    run = store.get(campaign_id)
    if run is None:
        raise HTTPException(status_code=404, detail=f"Campaign '{campaign_id}' not found.")

    safe_id = "".join(ch for ch in campaign_id if ch.isalnum() or ch in {"-", "_"}) or "campaign"

    if format == "json":
        return JSONResponse(
            content=export_campaign_json(run),
            headers={
                "Content-Disposition": f'attachment; filename="{safe_id}-playbook.json"',
            },
        )

    markdown_body = export_campaign_markdown(run)
    return Response(
        content=markdown_body,
        media_type="text/markdown; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="{safe_id}-playbook.md"',
        },
    )

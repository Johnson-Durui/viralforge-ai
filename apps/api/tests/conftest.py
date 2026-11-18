import sys
from collections.abc import Coroutine, Generator
from pathlib import Path
from typing import Any

import httpx
import pytest

API_DIR = Path(__file__).resolve().parents[1]
if str(API_DIR) not in sys.path:
    sys.path.insert(0, str(API_DIR))

from app.core.config import get_settings  # noqa: E402
from app.main import app  # noqa: E402
from app.services.store import CampaignStore, get_campaign_store  # noqa: E402


def _drive_coroutine(coro: Coroutine[Any, Any, Any]) -> Any:
    """Step an in-memory ASGI coroutine to completion without OS loopback sockets."""
    value: Any = None
    while True:
        try:
            coro.send(value)
            value = None
        except StopIteration as stop:
            return stop.value


class InMemoryASGITransport(httpx.BaseTransport):
    """Socket-free ASGI 3.0 transport for deterministic offline httpx.Client tests."""

    def __init__(self, asgi_app: Any) -> None:
        self.asgi_app = asgi_app

    def handle_request(self, request: httpx.Request) -> httpx.Response:
        body_bytes = request.read()
        raw_path = request.url.path or "/"
        query_bytes = request.url.query or b""

        scope: dict[str, Any] = {
            "type": "http",
            "asgi": {"version": "3.0", "spec_version": "2.3"},
            "http_version": "1.1",
            "method": request.method,
            "scheme": request.url.scheme or "http",
            "path": raw_path,
            "raw_path": raw_path.encode("ascii", errors="ignore"),
            "query_string": query_bytes,
            "root_path": "",
            "headers": [
                (k.lower().encode("latin-1"), v.encode("latin-1"))
                for k, v in request.headers.items()
            ],
            "client": ("127.0.0.1", 50000),
            "server": (request.url.host or "testserver", request.url.port or 80),
            "state": {},
        }

        request_delivered = False
        status_code = 500
        response_headers: list[tuple[bytes, bytes]] = []
        response_chunks: list[bytes] = []

        async def receive() -> dict[str, Any]:
            nonlocal request_delivered
            if not request_delivered:
                request_delivered = True
                return {"type": "http.request", "body": body_bytes, "more_body": False}
            return {"type": "http.disconnect"}

        async def send(message: dict[str, Any]) -> None:
            nonlocal status_code, response_headers
            msg_type = message["type"]
            if msg_type == "http.response.start":
                status_code = int(message["status"])
                response_headers = list(message.get("headers", []))
            elif msg_type == "http.response.body":
                chunk = message.get("body", b"")
                if chunk:
                    response_chunks.append(bytes(chunk))

        _drive_coroutine(self.asgi_app(scope, receive, send))

        decoded_headers = [(k.decode("latin-1"), v.decode("latin-1")) for k, v in response_headers]
        return httpx.Response(
            status_code=status_code,
            headers=decoded_headers,
            content=b"".join(response_chunks),
            request=request,
        )


@pytest.fixture(autouse=True)
def _clean_provider_env(monkeypatch: pytest.MonkeyPatch) -> Generator[None, None, None]:
    monkeypatch.setenv("XAI_API_KEY", "")
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture
def isolated_store(tmp_path: Path) -> CampaignStore:
    return CampaignStore(storage_path=tmp_path / "campaigns_test.json")


@pytest.fixture
def client(isolated_store: CampaignStore) -> Generator[httpx.Client, None, None]:
    async def _override_store() -> CampaignStore:
        return isolated_store

    app.dependency_overrides[get_campaign_store] = _override_store
    transport = InMemoryASGITransport(app)
    with httpx.Client(transport=transport, base_url="http://testserver") as http_client:
        yield http_client
    app.dependency_overrides.clear()

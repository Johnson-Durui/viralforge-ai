import json
from typing import Any

import httpx

from app.core.config import Settings, get_settings


class XAIClientError(RuntimeError):
    """Raised when the xAI integration fails."""


class XAIClient:
    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()

    @property
    def is_configured(self) -> bool:
        return bool(self.settings.xai_api_key)

    def build_tools(self) -> list[dict[str, str]]:
        tools: list[dict[str, str]] = []

        if self.settings.xai_enable_live_search:
            tools.append({"type": "web_search"})
        if self.settings.xai_enable_x_search:
            tools.append({"type": "x_search"})

        return tools

    def create_response(self, system_prompt: str, user_prompt: str) -> dict[str, Any]:
        if not self.is_configured:
            raise XAIClientError("XAI_API_KEY is not configured.")

        payload: dict[str, Any] = {
            "model": self.settings.xai_text_model,
            "input": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "store": self.settings.xai_store_responses,
        }

        tools = self.build_tools()
        if tools:
            payload["tools"] = tools

        try:
            with httpx.Client(timeout=self.settings.xai_request_timeout_seconds) as client:
                response = client.post(
                    f"{self.settings.xai_base_url.rstrip('/')}/responses",
                    headers={
                        "Authorization": f"Bearer {self.settings.xai_api_key}",
                        "Content-Type": "application/json",
                    },
                    json=payload,
                )
                response.raise_for_status()
                return response.json()
        except httpx.HTTPStatusError as exc:
            detail = exc.response.text.strip()
            raise XAIClientError(
                f"xAI API returned {exc.response.status_code}: {detail}"
            ) from exc
        except httpx.HTTPError as exc:
            raise XAIClientError(f"xAI request failed: {exc}") from exc


def extract_output_text(response_payload: dict[str, Any]) -> str:
    output_text = response_payload.get("output_text")
    if isinstance(output_text, str) and output_text.strip():
        return output_text.strip()

    collected: list[str] = []
    for item in response_payload.get("output", []):
        if not isinstance(item, dict):
            continue
        if item.get("type") == "message":
            for content in item.get("content", []):
                if not isinstance(content, dict):
                    continue
                text_value = content.get("text")
                if isinstance(text_value, str) and text_value.strip():
                    collected.append(text_value.strip())
        else:
            text_value = item.get("text")
            if isinstance(text_value, str) and text_value.strip():
                collected.append(text_value.strip())

    return "\n".join(collected).strip()


def extract_json_object(text: str) -> dict[str, Any]:
    stripped = text.strip()

    if stripped.startswith("```"):
        lines = stripped.splitlines()
        stripped = "\n".join(lines[1:-1]).strip()

    try:
        return json.loads(stripped)
    except json.JSONDecodeError:
        start = stripped.find("{")
        end = stripped.rfind("}")
        if start == -1 or end == -1 or end <= start:
            raise XAIClientError("xAI response did not contain a parseable JSON object.")

        try:
            return json.loads(stripped[start : end + 1])
        except json.JSONDecodeError as exc:
            raise XAIClientError("xAI response JSON could not be parsed.") from exc


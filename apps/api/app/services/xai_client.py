import json
from typing import Any

import httpx

from app.core.config import Settings, get_settings


class XAIClientError(RuntimeError):
    """Raised when the xAI or OpenAI-compatible provider integration fails."""


class XAIClient:
    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()

    @property
    def is_configured(self) -> bool:
        return self.settings.has_live_xai_key

    def build_tools(self) -> list[dict[str, str]]:
        if "x.ai" not in self.settings.xai_base_url.lower():
            return []
        tools: list[dict[str, str]] = []
        if self.settings.xai_enable_live_search:
            tools.append({"type": "web_search"})
        if self.settings.xai_enable_x_search:
            tools.append({"type": "x_search"})
        return tools

    def create_response(self, system_prompt: str, user_prompt: str) -> dict[str, Any]:
        if not self.is_configured:
            raise XAIClientError("XAI_API_KEY is not configured.")

        base_url = self.settings.xai_base_url.rstrip("/")
        headers = {
            "Authorization": f"Bearer {self.settings.xai_api_key}",
            "Content-Type": "application/json",
        }

        try:
            with httpx.Client(timeout=self.settings.xai_request_timeout_seconds) as client:
                if "x.ai" in base_url.lower():
                    payload: dict[str, Any] = {
                        "model": self.settings.xai_model,
                        "input": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                        "store": self.settings.xai_store_responses,
                    }
                    tools = self.build_tools()
                    if tools:
                        payload["tools"] = tools

                    response = client.post(f"{base_url}/responses", headers=headers, json=payload)
                    if response.status_code != 404:
                        response.raise_for_status()
                        return response.json()

                chat_payload: dict[str, Any] = {
                    "model": self.settings.xai_model,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    "temperature": 0.6,
                }
                chat_response = client.post(
                    f"{base_url}/chat/completions",
                    headers=headers,
                    json=chat_payload,
                )
                chat_response.raise_for_status()
                return chat_response.json()
        except httpx.HTTPStatusError as exc:
            detail = exc.response.text.strip()
            raise XAIClientError(
                f"Live LLM API returned {exc.response.status_code}: {detail}"
            ) from exc
        except httpx.HTTPError as exc:
            raise XAIClientError(f"Live LLM request failed: {exc}") from exc


def extract_output_text(response_payload: dict[str, Any]) -> str:
    output_text = response_payload.get("output_text")
    if isinstance(output_text, str) and output_text.strip():
        return output_text.strip()

    # OpenAI-compatible chat.completions format
    choices = response_payload.get("choices")
    if isinstance(choices, list) and choices:
        first = choices[0]
        if isinstance(first, dict):
            message = first.get("message")
            if isinstance(message, dict):
                msg_content = message.get("content")
                if isinstance(msg_content, str) and msg_content.strip():
                    return msg_content.strip()

    # xAI / OpenAI Responses API format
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
        if len(lines) >= 3:
            stripped = "\n".join(lines[1:-1]).strip()

    try:
        parsed = json.loads(stripped)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass

    start = stripped.find("{")
    end = stripped.rfind("}")
    if start == -1 or end == -1 or end <= start:
        raise XAIClientError("Provider response did not contain a parseable JSON object.")

    try:
        parsed = json.loads(stripped[start : end + 1])
    except json.JSONDecodeError as exc:
        raise XAIClientError("Provider response JSON could not be parsed.") from exc

    if not isinstance(parsed, dict):
        raise XAIClientError("Provider response JSON root must be an object.")
    return parsed

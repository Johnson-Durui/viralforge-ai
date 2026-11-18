from functools import lru_cache
from pathlib import Path

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict

API_ROOT = Path(__file__).resolve().parents[2]
WORKSPACE_ROOT = API_ROOT.parent.parent
APP_VERSION = "0.2.0"

_PLACEHOLDER_KEYS = {
    "",
    "your-xai-key",
    "your-api-key",
    "placeholder",
    "sk_test_placeholder",
    "changeme",
}


class Settings(BaseSettings):
    app_name: str = "ViralForge AI API"
    version: str = APP_VERSION
    environment: str = Field(default="development", validation_alias="API_ENV")
    host: str = Field(default="0.0.0.0", validation_alias="API_HOST")
    port: int = Field(default=8000, validation_alias="API_PORT")
    allowed_origins: str = Field(
        default="http://localhost:3000,http://127.0.0.1:3000",
        validation_alias="API_ALLOWED_ORIGINS",
    )
    supabase_url: str | None = None
    supabase_service_role_key: str | None = None
    xai_api_key: str | None = None
    claude_api_key: str | None = None
    xai_base_url: str = Field(default="https://api.x.ai/v1", validation_alias="XAI_BASE_URL")
    xai_model: str = Field(
        default="grok-4.20-reasoning",
        validation_alias=AliasChoices("XAI_MODEL", "XAI_TEXT_MODEL"),
    )
    xai_request_timeout_seconds: float = 90.0
    xai_enable_live_search: bool = True
    xai_enable_x_search: bool = True
    xai_store_responses: bool = False
    campaign_store_path: Path = Field(
        default=API_ROOT / ".data" / "campaigns.json",
        validation_alias="CAMPAIGN_STORE_PATH",
    )

    model_config = SettingsConfigDict(
        env_file=(
            API_ROOT / ".env",
            WORKSPACE_ROOT / ".env",
        ),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @property
    def xai_text_model(self) -> str:
        """Backwards-compatible alias for xai_model."""
        return self.xai_model

    @property
    def has_live_xai_key(self) -> bool:
        if not self.xai_api_key:
            return False
        cleaned = self.xai_api_key.strip()
        return bool(cleaned) and cleaned.lower() not in _PLACEHOLDER_KEYS


@lru_cache
def get_settings() -> Settings:
    return Settings()

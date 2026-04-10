from pathlib import Path
from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

API_ROOT = Path(__file__).resolve().parents[2]
WORKSPACE_ROOT = API_ROOT.parent.parent


class Settings(BaseSettings):
    app_name: str = "ViralForge AI API"
    environment: str = Field(default="development", validation_alias="API_ENV")
    host: str = Field(default="0.0.0.0", validation_alias="API_HOST")
    port: int = Field(default=8000, validation_alias="API_PORT")
    allowed_origins: str = Field(
        default="http://localhost:3000",
        validation_alias="API_ALLOWED_ORIGINS",
    )
    supabase_url: str | None = None
    supabase_service_role_key: str | None = None
    xai_api_key: str | None = None
    claude_api_key: str | None = None
    xai_base_url: str = "https://api.x.ai/v1"
    xai_text_model: str = "grok-4.20-reasoning"
    xai_request_timeout_seconds: float = 90.0
    xai_enable_live_search: bool = True
    xai_enable_x_search: bool = True
    xai_store_responses: bool = False

    model_config = SettingsConfigDict(
        env_file=(
            API_ROOT / ".env",
            WORKSPACE_ROOT / ".env",
        ),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()

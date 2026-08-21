from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration loaded from environment variables only."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "ADEMOLA"
    environment: Literal["development", "test", "production"] = "development"
    host: str = "0.0.0.0"
    port: int = Field(default=8000, ge=1, le=65535)
    database_url: str = "sqlite:///./ademola.db"
    secret_key: str = "change-me-in-development"
    allowed_origins: str = "http://localhost:3000,http://localhost:8000"

    openai_api_key: str | None = None
    openai_base_url: str = "https://api.openai.com/v1"
    openai_model: str = "gpt-4o-mini"
    anthropic_api_key: str | None = None
    anthropic_base_url: str = "https://api.anthropic.com"
    anthropic_model: str = "claude-3-5-sonnet-20241022"
    google_api_key: str | None = None
    google_model: str = "gemini-2.0-flash"
    openrouter_api_key: str | None = None
    openrouter_base_url: str = "https://openrouter.ai/api/v1"
    openrouter_model: str = "openai/gpt-4o-mini"

    request_timeout_seconds: float = Field(default=45.0, gt=0, le=300)
    provider_max_retries: int = Field(default=2, ge=0, le=5)
    max_agent_steps: int = Field(default=8, ge=1, le=50)
    require_approval_for_dangerous_actions: bool = True
    workspace_root: str = "./workspace"
    skills_root: str = "./skills"

    telegram_bot_token: str | None = None
    discord_bot_token: str | None = None
    slack_bot_token: str | None = None
    whatsapp_token: str | None = None
    youtube_client_id: str | None = None
    youtube_client_secret: str | None = None
    tiktok_client_key: str | None = None
    tiktok_client_secret: str | None = None
    elevenlabs_api_key: str | None = None

    @property
    def origins(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()

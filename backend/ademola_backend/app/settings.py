from dataclasses import dataclass
from os import getenv


def _csv(value: str | None) -> tuple[str, ...]:
    return tuple(item.strip().rstrip("/") for item in (value or "").split(",") if item.strip())


@dataclass(frozen=True)
class Settings:
    environment: str
    allowed_origins: tuple[str, ...]
    owner_email: str | None
    supabase_url: str | None
    supabase_anon_key: str | None
    anthropic_api_key: str | None
    anthropic_model: str
    elevenlabs_api_key: str | None
    elevenlabs_primary_voice_id: str
    elevenlabs_alternate_voice_id: str

    @property
    def supabase_auth_configured(self) -> bool:
        return bool(self.supabase_url and self.supabase_anon_key)

    @property
    def owner_policy_configured(self) -> bool:
        return bool(self.owner_email)

    @property
    def anthropic_configured(self) -> bool:
        return bool(self.anthropic_api_key)

    @property
    def elevenlabs_configured(self) -> bool:
        return bool(self.elevenlabs_api_key)


def get_settings() -> Settings:
    return Settings(
        environment=getenv("ADEMOLA_ENVIRONMENT", "development"),
        allowed_origins=_csv(getenv("ADEMOLA_ALLOWED_ORIGINS")),
        owner_email=getenv("ADEMOLA_OWNER_EMAIL", "").strip().lower() or None,
        supabase_url=getenv("SUPABASE_URL", "").rstrip("/") or None,
        supabase_anon_key=getenv("SUPABASE_ANON_KEY", "") or None,
        anthropic_api_key=getenv("ANTHROPIC_API_KEY", "") or None,
        anthropic_model=getenv("ANTHROPIC_MODEL", "claude-sonnet-4-5"),
        elevenlabs_api_key=getenv("ELEVENLABS_API_KEY", "") or None,
        elevenlabs_primary_voice_id=getenv("ELEVENLABS_PRIMARY_VOICE_ID", "5hZv9mAOcmcMt1TxA5Iz"),
        elevenlabs_alternate_voice_id=getenv("ELEVENLABS_ALTERNATE_VOICE_ID", "pywu1SUjrxSM1ddFHhM7"),
    )

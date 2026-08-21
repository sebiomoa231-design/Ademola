from typing import Literal

from pydantic import BaseModel, Field


class ConversationMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=12000)


class ChatRequest(BaseModel):
    messages: list[ConversationMessage] = Field(min_length=1, max_length=30)
    project_id: str | None = Field(default=None, max_length=120)


class ChatResponse(BaseModel):
    reply: str
    state: Literal["speaking", "approval", "completed", "error"]
    message: str
    approval_required: bool = False
    trace_id: str


class ProviderReadiness(BaseModel):
    name: str
    state: Literal["configured", "unconfigured"]
    use: str


class ReadinessResponse(BaseModel):
    service: str
    environment: str
    auth: Literal["configured", "unconfigured"]
    owner_policy: Literal["configured", "unconfigured"]
    providers: list[ProviderReadiness]


class VoiceProfile(BaseModel):
    id: str
    label: str
    active: bool


class VoiceRequest(BaseModel):
    text: str = Field(min_length=1, max_length=5000)
    voice_id: str | None = Field(default=None, max_length=120)


class MemoryCreateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    content: str = Field(min_length=1, max_length=12000)
    source: str = Field(default="commander", max_length=120)
    tags: list[str] = Field(default_factory=list, max_length=12)


class ApprovalCreateRequest(BaseModel):
    action: str = Field(min_length=1, max_length=400)
    target: str = Field(min_length=1, max_length=500)
    impact: str = Field(min_length=1, max_length=1200)

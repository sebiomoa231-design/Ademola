import asyncio
import logging
from abc import ABC, abstractmethod
from typing import Any

import httpx
from pydantic import BaseModel, Field

from core.config import Settings, get_settings

logger = logging.getLogger(__name__)


class ProviderError(RuntimeError):
    """Normalized provider failure."""


class ModelResponse(BaseModel):
    content: str = ""
    tool_calls: list[dict[str, Any]] = Field(default_factory=list)
    model_used: str
    provider: str
    usage: dict[str, Any] = Field(default_factory=dict)


class LLMProvider(ABC):
    name: str

    def __init__(self, settings: Settings, client: httpx.AsyncClient | None = None) -> None:
        self.settings = settings
        self._client = client

    @property
    def client(self) -> httpx.AsyncClient:
        if self._client is None:
            self._client = httpx.AsyncClient(timeout=self.settings.request_timeout_seconds)
        return self._client

    @abstractmethod
    async def generate(
        self,
        messages: list[dict[str, Any]],
        tools: list[dict[str, Any]] | None = None,
        model: str | None = None,
    ) -> ModelResponse:
        raise NotImplementedError

    async def close(self) -> None:
        if self._client is not None:
            await self._client.aclose()


class OpenAICompatibleProvider(LLMProvider):
    """Adapter for OpenAI-compatible chat-completions APIs."""

    def __init__(self, name: str, api_key: str, base_url: str, default_model: str, settings: Settings, client: httpx.AsyncClient | None = None) -> None:
        super().__init__(settings, client)
        self.name = name
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.default_model = default_model

    async def generate(self, messages, tools=None, model=None) -> ModelResponse:
        payload: dict[str, Any] = {"model": model or self.default_model, "messages": messages}
        if tools:
            payload["tools"] = tools
        try:
            response = await self.client.post(
                f"{self.base_url}/chat/completions",
                headers={"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"},
                json=payload,
            )
            response.raise_for_status()
            data = response.json()
            choice = data.get("choices", [{}])[0]
            message = choice.get("message", {})
            calls = []
            for call in message.get("tool_calls", []) or []:
                function = call.get("function", {})
                calls.append({"id": call.get("id"), "name": function.get("name"), "arguments": function.get("arguments", "{}")})
            return ModelResponse(
                content=message.get("content") or "",
                tool_calls=calls,
                model_used=data.get("model", payload["model"]),
                provider=self.name,
                usage=data.get("usage", {}),
            )
        except (httpx.HTTPError, ValueError, KeyError) as exc:
            raise ProviderError(f"{self.name} request failed: {exc}") from exc


class AnthropicProvider(LLMProvider):
    name = "anthropic"

    def __init__(self, api_key: str, default_model: str, settings: Settings, client: httpx.AsyncClient | None = None) -> None:
        super().__init__(settings, client)
        self.api_key = api_key
        self.default_model = default_model

    async def generate(self, messages, tools=None, model=None) -> ModelResponse:
        system_messages = [m["content"] for m in messages if m.get("role") == "system"]
        body_messages = [m for m in messages if m.get("role") != "system"]
        payload: dict[str, Any] = {"model": model or self.default_model, "max_tokens": 2048, "messages": body_messages}
        if system_messages:
            payload["system"] = "\n\n".join(system_messages)
        if tools:
            payload["tools"] = tools
        try:
            response = await self.client.post(
                f"{self.settings.anthropic_base_url.rstrip('/')}/v1/messages",
                headers={"x-api-key": self.api_key, "anthropic-version": "2023-06-01", "content-type": "application/json"},
                json=payload,
            )
            response.raise_for_status()
            data = response.json()
            content_blocks = data.get("content", [])
            text = "\n".join(block.get("text", "") for block in content_blocks if block.get("type") == "text")
            calls = [{"id": block.get("id"), "name": block.get("name"), "arguments": block.get("input", {})} for block in content_blocks if block.get("type") == "tool_use"]
            return ModelResponse(content=text, tool_calls=calls, model_used=data.get("model", payload["model"]), provider=self.name, usage=data.get("usage", {}))
        except (httpx.HTTPError, ValueError, KeyError) as exc:
            raise ProviderError(f"anthropic request failed: {exc}") from exc


class GeminiProvider(LLMProvider):
    name = "gemini"

    def __init__(self, api_key: str, default_model: str, settings: Settings, client: httpx.AsyncClient | None = None) -> None:
        super().__init__(settings, client)
        self.api_key = api_key
        self.default_model = default_model

    async def generate(self, messages, tools=None, model=None) -> ModelResponse:
        contents = [{"role": "model" if m.get("role") == "assistant" else "user", "parts": [{"text": str(m.get("content", ""))}]} for m in messages if m.get("role") != "system"]
        system = "\n\n".join(str(m.get("content", "")) for m in messages if m.get("role") == "system")
        payload: dict[str, Any] = {"contents": contents}
        if system:
            payload["systemInstruction"] = {"parts": [{"text": system}]}
        if tools:
            payload["tools"] = [{"function_declarations": tools}]
        selected_model = model or self.default_model
        try:
            response = await self.client.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{selected_model}:generateContent",
                params={"key": self.api_key},
                json=payload,
            )
            response.raise_for_status()
            data = response.json()
            candidate = data.get("candidates", [{}])[0]
            parts = candidate.get("content", {}).get("parts", [])
            text = "\n".join(part.get("text", "") for part in parts if "text" in part)
            calls = [{"name": part["functionCall"].get("name"), "arguments": part["functionCall"].get("args", {})} for part in parts if "functionCall" in part]
            return ModelResponse(content=text, tool_calls=calls, model_used=selected_model, provider=self.name, usage=data.get("usageMetadata", {}))
        except (httpx.HTTPError, ValueError, KeyError) as exc:
            raise ProviderError(f"gemini request failed: {exc}") from exc


class ModelRouter:
    def __init__(self, settings: Settings | None = None, client: httpx.AsyncClient | None = None) -> None:
        self.settings = settings or get_settings()
        self.providers: dict[str, LLMProvider] = {}
        self._client = client
        self._initialize_providers()

    def _initialize_providers(self) -> None:
        if self.settings.openai_api_key:
            self.providers["openai"] = OpenAICompatibleProvider("openai", self.settings.openai_api_key, self.settings.openai_base_url, self.settings.openai_model, self.settings, self._client)
        if self.settings.anthropic_api_key:
            self.providers["anthropic"] = AnthropicProvider(self.settings.anthropic_api_key, self.settings.anthropic_model, self.settings, self._client)
        if self.settings.google_api_key:
            self.providers["gemini"] = GeminiProvider(self.settings.google_api_key, self.settings.google_model, self.settings, self._client)
        if self.settings.openrouter_api_key:
            self.providers["openrouter"] = OpenAICompatibleProvider("openrouter", self.settings.openrouter_api_key, self.settings.openrouter_base_url, self.settings.openrouter_model, self.settings, self._client)

    def available_providers(self) -> list[str]:
        return sorted(self.providers)

    def select_provider(self, task_type: str = "general", requested: str | None = None) -> str:
        if requested and requested in self.providers:
            return requested
        preferences = {"coding": ["anthropic", "openai", "openrouter"], "vision": ["gemini", "openai", "openrouter"], "general": ["openai", "anthropic", "gemini", "openrouter"]}
        for provider in preferences.get(task_type, preferences["general"]):
            if provider in self.providers:
                return provider
        if not self.providers:
            raise ProviderError("No LLM providers configured. Set at least one provider API key.")
        return next(iter(self.providers))

    async def route_request(self, messages, task_type="general", tools=None, requested_provider=None, model=None) -> ModelResponse:
        preferred = self.select_provider(task_type, requested_provider)
        ordered = [preferred] + [name for name in self.providers if name != preferred]
        errors: list[str] = []
        for name in ordered:
            for attempt in range(self.settings.provider_max_retries + 1):
                try:
                    return await self.providers[name].generate(messages, tools=tools, model=model)
                except ProviderError as exc:
                    errors.append(str(exc))
                    if attempt < self.settings.provider_max_retries:
                        await asyncio.sleep(0.25 * (attempt + 1))
        raise ProviderError("All configured providers failed: " + " | ".join(errors))

    async def close(self) -> None:
        for provider in self.providers.values():
            await provider.close()

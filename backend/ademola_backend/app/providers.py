from .schemas import ConversationMessage
from .settings import Settings


class ProviderUnavailableError(RuntimeError):
    pass


async def create_anthropic_reply(messages: list[ConversationMessage], settings: Settings) -> str:
    if not settings.anthropic_configured:
        raise ProviderUnavailableError("The Anthropic provider is not configured on the protected backend.")
    try:
        from anthropic import AsyncAnthropic
    except ImportError as exc:
        raise ProviderUnavailableError("The Anthropic SDK is missing from the backend environment.") from exc

    client = AsyncAnthropic(api_key=settings.anthropic_api_key)
    response = await client.messages.create(
        model=settings.anthropic_model,
        max_tokens=1400,
        system=(
            "You are Ademola Central Commander. Demola Sebiomo is your owner and creator. "
            "Be helpful and concise. Never claim that external actions, files, messages, payments, "
            "or publications happened unless a verified tool result confirms it. Request owner approval "
            "before consequential actions."
        ),
        messages=[{"role": message.role, "content": message.content} for message in messages],
    )
    text = "".join(block.text for block in response.content if getattr(block, "type", None) == "text").strip()
    if not text:
        raise ProviderUnavailableError("The Anthropic provider returned no text response.")
    return text


def create_elevenlabs_speech(text: str, voice_id: str, settings: Settings):
    if not settings.elevenlabs_configured:
        raise ProviderUnavailableError("The ElevenLabs provider is not configured on the protected backend.")
    try:
        from elevenlabs.client import ElevenLabs
    except ImportError as exc:
        raise ProviderUnavailableError("The ElevenLabs SDK is missing from the backend environment.") from exc

    client = ElevenLabs(api_key=settings.elevenlabs_api_key)
    return client.text_to_speech.convert(
        text=text,
        voice_id=voice_id,
        model_id="eleven_multilingual_v2",
        output_format="mp3_44100_128",
    )

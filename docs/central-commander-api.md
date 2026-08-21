# Ademola Central Commander API — First Contract

The first deployed API is deliberately narrow. It exposes a public health/readiness surface, then requires a verified Supabase owner session for conversation, voice, memory, and approval operations. Browser code never receives an Anthropic or ElevenLabs credential.

| Route | Authentication | Current behavior |
|---|---|---|
| `GET /v1/health` | None | Confirms that the FastAPI service is running. |
| `GET /v1/readiness` | None | Reports only configured/unconfigured states for auth and providers; it never returns secrets. |
| `POST /v1/chat` | Owner session | Sends a structured conversation turn to the protected Anthropic adapter when configured. |
| `GET /v1/voices` | Owner session | Returns the two approved non-secret ElevenLabs voice profiles. |
| `POST /v1/voice/speech` | Owner session | Streams the chosen approved voice when ElevenLabs is configured. |
| `GET/POST /v1/memory` | Owner session | Reads and writes only the authenticated owner’s `ademola_memories` records under Supabase RLS. |
| `GET/POST /v1/approvals` | Owner session | Reads and creates owner-scoped approval records; no external action executes from this route. |

## Deployment configuration

The committed `backend/render.yaml` is an **unapplied** Render Blueprint. Before deployment, Render must be given the allowed Central Commander domain, configured owner email, Supabase project URL and publishable key, and only the providers that will actually be used. The `central-commander-web/.env.example` identifies the browser-safe build values. Its local `.env.local` is ignored by Git.

The health integration visible in the preview uses a temporary sandbox URL only. It is not a deployment and will stop when the sandbox is unavailable.

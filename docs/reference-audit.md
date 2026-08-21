# Central Commander Reference Audit

The supplied repositories were reviewed as architecture and SDK references. **Ademola will not copy their full source trees.** The Central Commander needs its own product boundaries: a web command center, a FastAPI orchestration service, Supabase owner scoping, and explicit approval controls.

## Selective adoption decisions

| Reference group | Useful pattern to adapt | Ademola decision |
|---|---|---|
| [Claude SDK for Python](https://github.com/anthropics/anthropic-sdk-python) | Server-side `messages` client with an environment-supplied API key | Use in the FastAPI Anthropic provider adapter only; no key in browser code. |
| [Claude Agent SDK for Python](https://github.com/anthropics/claude-agent-sdk-python) | Structured streamed agent events, explicit options, custom tool registration, hooks | Reserve for a future, tightly sandboxed developer/workspace capability. Do not make Claude Code tools available to normal chat or use permissive tool settings. |
| [Claude Code](https://github.com/anthropics/claude-code) | Developer-oriented coding workflow and plugin concepts | Reference for an eventual owner-approved coding workspace only. It is not the runtime engine for the public Central Commander. |
| [ElevenLabs Python SDK](https://github.com/elevenlabs/elevenlabs-python) | Async server-side TTS, voice lookup, audio streaming, and FastAPI WebSocket integration patterns | Use for authenticated backend TTS and transcription/session endpoints. The ElevenLabs key stays in Render. |
| [ElevenLabs Agents SDK](https://github.com/elevenlabs/packages) | Browser voice session lifecycle and interruption-aware controls | Defer embedded agent sessions. The web commander will own its interface and call its FastAPI voice boundary rather than embedding a third-party agent as the main product. |
| [Model Context Protocol](https://github.com/modelcontextprotocol/modelcontextprotocol) | Typed tools, schemas, and capability boundaries | Treat MCP as an optional integration protocol. Every server must be registered, health-checked, owner-authorized, and permission-scoped before use. |
| [David AI](https://github.com/sebiomoa231-design/David-ademola) | FastAPI layering, bounded run lifecycle, capability registry, provider isolation, Render environment contract, verification discipline | Adapt the architecture pattern only. Rebuild the code under Ademola names and strict owner-scoped Supabase authorization; do not copy David AI source wholesale. |

## Architecture choices now locked for the first web milestone

The backend will start with a versioned FastAPI API, a health/readiness route, CORS restricted to configured Central Commander origins, Supabase JWT verification, owner authorization, a structured conversation route, a provider-readiness surface, and an approval boundary. Provider adapters will be lazy-loaded and report `unconfigured` truthfully until server-side credentials are set in Render.

The initial web commander will call only the safe health/readiness and conversation contracts. It will not claim that a provider, voice session, tool, or agent run exists unless the backend confirms it. The current Android prototype remains separate and unpublished.

## Deliberate exclusions

The first milestone will not embed Claude Code’s broad terminal capabilities, auto-approve SDK tools, copy ElevenLabs widget code as Ademola’s main interface, trust arbitrary MCP servers, or run unbounded background agents. These functions require a later owner-approved workspace, tool allowlists, audit events, and a durable job system.

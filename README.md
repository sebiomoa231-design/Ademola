# Ademola

**Ademola** is an Android-first mobile interface for a premium, holographic personal AI environment. The app is built as a production-oriented client rather than a visual demo: it has a functional mobile navigation system, authenticated owner settings, persisted voice preferences, private file import, and Supabase-backed data contracts. Provider keys remain server-side and are never bundled into the app.

## Current mobile milestone

The application presents a volumetric holographic command core with distinct visual states for standby, listening, thinking, speaking, privacy, approval, and offline operation. Its design language uses an obsidian base, electric-cyan system activity, platinum highlights, violet reasoning states, mint verification, amber approvals, and restrained crimson errors.

| Area | Included now | Requires the future secure backend |
|---|---|---|
| Command environment | Holographic command core, typed command preparation, capability navigation | Live AI reasoning and tool execution |
| Voice Library | Two creator-provided ElevenLabs voice IDs, active/fallback selection, persisted settings | ElevenLabs previews, TTS, STT, wake-word listener |
| Owner controls | Supabase email-link flow, owner-profile records, privacy mode, reduced motion, wake-phrase preference | Identity verification, device management, risk scoring |
| Memory and files | Owner-scoped Supabase schema, private library refresh, document picker, private Supabase Storage import | Semantic search, automatic memory extraction, generated artifacts |
| Provider routing | Primary/fallback/fast/memory/voice roles displayed with safe status | Protected provider adapters and API credentials |
| Permissions | Mixed-permission UI contract | Durable approval and task worker service |

## Secure configuration

Only public client configuration belongs in the mobile build. Configure the following values through secure environment management:

```text
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Do **not** commit provider API keys, Supabase service-role keys, ElevenLabs credentials, GitHub tokens, Render keys, or OAuth secrets. The future backend reads those server-side secrets and exposes only authenticated, permission-scoped endpoints to the app.

## Supabase resources

The associated Supabase project contains dedicated, Row-Level-Security-protected tables for owner profiles, conversations, messages, memories, artifacts, and approval requests. The private `ademola-assets` bucket is scoped so each authenticated user may access only their own path prefix.

## Local development

```bash
pnpm install
pnpm dev
```

Run static and unit checks with:

```bash
pnpm check
pnpm lint
pnpm vitest run --pool=threads --poolOptions.threads.singleThread
```

## Next milestone

The next repository phase adds the protected backend: AI-provider routing, ElevenLabs TTS/STT, hands-free wake-word support, long-term semantic memory, generation workers, and mixed-permission execution. The current mobile app is designed to connect to those services without exposing their credentials.

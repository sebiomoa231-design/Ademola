# Ademola

**Ademola** is a **web-based AI Central Commander**: a desktop-first, holographic command center backed by a secure FastAPI service and owner-scoped Supabase data. It combines a stateful volumetric command core with governed conversations, memory, projects, voice, files, approvals, and provider readiness.

The earlier Android build remains in this repository as an **unpublished companion prototype**, not as the primary product.

## Current Central Commander milestone

The repository now contains `central-commander-web/`, an interactive desktop browser workspace, and `backend/`, a FastAPI foundation prepared for Render. The browser preview uses an obsidian base, electric-cyan system activity, platinum highlights, violet reasoning states, mint verification, amber approvals, and restrained crimson errors.

| Area | Included now | Production gate still required |
|---|---|---|
| Central Commander | Interactive holographic core, capability rail, activity panel, protected command composer, backend health state | Live owner-authenticated conversation and tool execution after Render configuration |
| FastAPI boundary | Health/readiness, owner verification contract, Anthropic adapter, ElevenLabs voice routes, memory and approval routes | Render deployment, configured provider keys, durable jobs, artifacts, and production observability |
| Supabase | Existing owner-scoped schema and Row Level Security; backend passes the owner session to REST operations | Browser-safe deployment values and live owner sign-in configuration |
| Voice | Two approved ElevenLabs voice profiles and protected speech contract | ElevenLabs server configuration, transcription, streaming session, and wake-word service |
| Android prototype | Native permission, capture, local storage, workspace, and Supabase experiments | A later optional companion role after the web system is live |

## Secure configuration

Only browser-safe configuration belongs in `central-commander-web/.env.local`:

```text
VITE_ADEMOLA_API_URL=
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

The backend receives deployment configuration from Render. Its exact environment contract is in `backend/.env.example` and its unapplied Render Blueprint is `backend/render.yaml`.

Do **not** commit provider API keys, Supabase service-role keys, ElevenLabs credentials, GitHub tokens, Render keys, or OAuth secrets. The FastAPI backend reads server-side credentials and exposes only authenticated, permission-scoped endpoints to the browser.

## Supabase resources

The associated Supabase project contains Row-Level-Security-protected tables for owner profiles, conversations, messages, memories, artifacts, and approval requests. The private `ademola-assets` bucket scopes each authenticated user to their own path prefix.

## Local development

Run the browser workspace:

```bash
cd central-commander-web
pnpm install
pnpm dev
```

Build it for production validation:

```bash
cd central-commander-web
pnpm build
```

Run the backend checks:

```bash
cd backend
pip install -r requirements.txt
PYTHONPATH=. pytest -q
```

## Remaining production gates

The next work configures and deploys the Render service, adds browser-safe Supabase sign-in values, validates the configured owner email, connects real provider secrets only in Render, adds durable jobs and artifact transfer, and tests the browser-to-backend-to-Supabase flow with the owner account. No mobile or web product has been published.

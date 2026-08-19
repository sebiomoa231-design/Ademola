# Ademola Android-to-Backend Contract

The Android application is a native React Native and Expo client. It contains no private AI-provider, ElevenLabs, Render, GitHub, or Supabase service-role credentials. It communicates with the dedicated **Ademola FastAPI backend** deployed as a separate Render web service.

## Client configuration

The Android client can include only the public backend origin:

```text
EXPO_PUBLIC_ADEMOLA_BACKEND_URL=https://<ademola-backend>.onrender.com
```

All privileged credentials stay in Render’s server-side environment configuration. The backend must authenticate the Supabase user access token on every owner-scoped request and enforce the mixed-permission policy before external actions.

## Required contract surface

| Route | Mobile request | Backend responsibility | Storage result |
|---|---|---|---|
| `POST /v1/chat` | Conversation messages, selected context, explicit tool consent | Select primary/fallback model, reason, retrieve approved memory, return response and operation state | Conversation and approved memory metadata in Supabase |
| `GET /v1/voices` | Authenticated owner request | Read allowed ElevenLabs voice metadata | Settings only; no API key sent to client |
| `POST /v1/voice/preview` | Voice ID and sample text | Request ElevenLabs preview/TTS and return an expiring audio URL | Optional artifact record |
| `POST /v1/voice/speech` | Approved text and active Voice ID | Generate ElevenLabs speech | Audio returned to client; optional save policy applied by client |
| `POST /v1/voice/transcriptions` | Approved microphone recording upload | Transcribe through the selected STT provider | Transcript becomes a message only after user approval |
| `POST /v1/generation` | Generation request, provider class, storage policy, approval ID | Route image, video, document, code, or audio generation to approved provider | Return artifact URL and metadata without automatically forcing cloud storage |
| `POST /v1/assets/complete` | Artifact URL, name, MIME type, chosen storage mode | Validate the backend result and return a signed cloud upload/download plan when cloud is selected | Client saves Device only locally, Cloud only remotely, or both |
| `POST /v1/memory` | Explicit memory candidate | Apply owner-scoped memory policy and embeddings | Supabase memory data only after approval/rule match |
| `POST /v1/tasks` | Project or task intent | Create/update background-safe task record | Owner-scoped task metadata in Supabase |
| `POST /v1/approvals` | Sensitive action descriptor | Create/check approval request before execution | Immutable approval history in Supabase |

## Operation-state protocol

Every backend response must contain an operation state so the Android holographic core can communicate the truth to the owner:

```json
{
  "state": "processing | generating | saving | downloading | uploading | synchronizing | completed | error | permission_required | approval",
  "message": "Human-readable status",
  "approval_required": false,
  "artifact": null
}
```

## Storage policy

The mobile client remains the final storage dispatcher for generated/downloaded output:

| Requested policy | Android application action | Supabase action |
|---|---|---|
| Device only | Save private copy in the Ademola device vault; save media to the media library only if permission is granted | Do not upload file bytes |
| Cloud only | Do not create a device-vault copy | Upload to the private owner path and record metadata |
| Device + Cloud | Save a private device copy and, when signed in and cloud sync is enabled, upload a private backup | Record cloud metadata |

## Security requirements

The FastAPI backend must reject unauthenticated requests, validate Supabase JWTs, validate artifact content type and size, rate-limit AI and generation routes, redact sensitive values in logs, scope every database/storage lookup to the authenticated owner, and require explicit approval for publishing, payments, deletions, external communication, account changes, and other consequential actions.

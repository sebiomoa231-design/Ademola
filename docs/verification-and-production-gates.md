# Central Commander Verification and Production Gates

## Completed verification

| Check | Result |
|---|---|
| Central Commander production bundle | Passed with `pnpm build`. |
| FastAPI boundary tests | Passed: 5 tests covering health, readiness secrecy, owner authentication requirements, voice-route protection, and owner-scoped persistence-route protection. |
| Local FastAPI contract | `GET /v1/health` returned `200`; `GET /v1/readiness` returned only readiness states; unauthenticated `POST /v1/chat` returned a non-success protected-boundary response. |
| Live preview integration | The browser preview showed the backend as online only after its health request succeeded. |
| Command authorization behavior | A command from the unsigned-in preview was logged as activity but correctly refused before any protected AI request. |
| Source hygiene | No credential-like values were found in authored backend, web source, documentation, README, or backlog files. |

## Intentional current limits

The temporary preview URLs are not deployment URLs. The FastAPI service and browser workspace must be deployed to the confirmed Render workspace before they can be used outside the sandbox. The existing Supabase schema is ready, but browser sign-in remains deliberately unconfigured until the web deployment URL and corresponding Render owner-policy configuration are set.

The Anthropic adapter and ElevenLabs speech adapter are implemented but remain server-side and do not claim readiness unless their Render environment variables are present. No provider key has been put in the browser or committed to Git. The web command center also does not auto-approve any external action; approvals are records only in this milestone.

## Production sequence

| Order | Required action | Why it is a gate |
|---|---|---|
| 1 | Create the Render web service from `backend/render.yaml` after confirming its exact target and cost. | Establishes the protected API origin. |
| 2 | Set the Render origin, owner email, Supabase URL/publishable key, and selected provider keys in the deployment environment. | Enables CORS, owner authorization, persistence, and configured adapters without shipping secrets. |
| 3 | Publish the static web build with `VITE_ADEMOLA_API_URL` and browser-safe Supabase values. | Lets the browser request owner sign-in and call the API. |
| 4 | Run an owner-account end-to-end test for sign-in, chat, memory, approval, and voice. | Confirms the authenticated data and provider boundaries. |
| 5 | Add durable jobs, artifact upload, provider fallback controls, audit events, and a future scoped Windows companion. | Expands capabilities without giving the model unrestricted computer control. |

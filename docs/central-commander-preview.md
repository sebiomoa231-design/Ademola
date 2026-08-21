# Ademola Central Commander Preview

Ademola is now moving to a **desktop-first web command center**. The preview in `central-commander-web/` establishes the interface that the secure FastAPI backend will serve: a central stateful holographic core, persistent capability rail, owner status, approval visibility, live activity stream, and natural-language command composer.

The interface is intentionally truthful in its current state. It records commands as local preview activity, but it does not claim to generate a real AI response until the protected FastAPI orchestration service and provider credentials are deployed server-side.

## Preview verification

The interactive preview was checked with the temporary FastAPI service online. The interface displayed **Protected backend online** only after the health route returned successfully, and selecting the Voice capability changed the active surface and core to its listening state. Browser sign-in and protected command execution remain unavailable until browser-safe Supabase configuration and the Render owner-policy values are supplied.

A test command was then captured in the activity stream but did not produce an invented answer; the preview correctly returned **“Connect the owner profile before sending a protected command.”** This confirms that the browser-to-backend boundary requires authentication before an AI provider call can occur.

## First workspace areas

| Area | Purpose |
|---|---|
| Command | Natural-language conversation, planning, status, and governed tool routing. |
| Projects | Goals, milestones, tasks, activity, decisions, and artifacts. |
| Memory | Owner-scoped preferences, facts, corrections, and review controls. |
| Files | Private inputs, generated artifacts, signed transfer, and storage controls. |
| Voice | ElevenLabs speech and transcription session controls after backend setup. |
| Research and Create | Specialized, approval-aware capabilities rather than arbitrary tool access. |
| Approvals | Clear confirmation queue for external, costly, sensitive, or consequential actions. |

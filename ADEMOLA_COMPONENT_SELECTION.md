# ADEMOLA Component Selection

| COMPONENT | SELECTED SOURCE | REASON | ALTERNATIVES REVIEWED | DEPENDENCIES | LICENSE | MODIFICATIONS REQUIRED | ADEMOLA DESTINATION | TEST STRATEGY |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Agent Orchestrator** | PocketPaw | Clean, event-driven loop (`loop.py`), robust error handling, multi-backend support. | Jarvis (`agent.py`), Core | FastAPI, Pydantic | MIT | Adapt to unified task engine | `agents/orchestrator.py` | Unit tests for planning and tool selection |
| **Model Router** | PocketPaw | Excellent abstraction (`claude-agent-sdk`), fallback support, usage tracking. | Jarvis, Core | httpx | MIT | Implement real provider APIs | `providers/llm.py` | Mock API tests |
| **Memory System** | PocketPaw / Jarvis | PocketPaw's `mem0_store` + Jarvis's semantic knowledge groups. | Core (AGPL - rejected) | SQLite | MIT/Apache | Combine into unified SQLite store | `memory/system.py` | CRUD unit tests |
| **Task Engine** | PocketPaw | `deep_work_planner` and `tasks` provide robust persistent states. | Jarvis, Core | SQLite | MIT | Adapt to unified memory | `core/tasks.py` | State transition tests |
| **Tool Registry** | PocketPaw | `tool_bridge` with strict policies and injection scanning. | Jarvis | None | MIT | Enforce ADEMOLA security policies | `tools/registry.py` | Permission tests |
| **Skills System** | Jarvis | Extensive modular skill architecture (`skills/`). | PocketPaw | None | Apache 2.0 | Adapt to new tool registry | `skills/loader.py` | Skill loading tests |
| **Browser Control** | Jarvis | `browser_control` skill is well-defined. | PocketPaw | Playwright (Phase 3) | Apache 2.0 | Needs live config | `tools/browser.py` | Mock tests |
| **Computer Control** | Jarvis | `desktop_control.py` (Linux xdotool). | PocketPaw | xdotool | Apache 2.0 | Needs local permissions | `tools/desktop.py` | Mock tests |
| **Security/Audit** | PocketPaw / Jarvis | PocketPaw's Guardian + Jarvis's `security_guard`. | Core | None | MIT/Apache | Combine policies | `security/policy.py` | Approval tests |
| **API Layer** | PocketPaw | Robust FastAPI implementation. | Jarvis | FastAPI, Uvicorn | MIT | Adapt endpoints | `api/main.py` | Endpoint integration tests |
| **Web UI** | Jarvis / Custom | Jarvis HTML/JS base, adapted for futuristic Orb design. | PocketPaw (Svelte), Core (React) | None | Apache 2.0 | Full redesign | `frontend/` | Manual E2E |
| **Scheduler** | PocketPaw | APScheduler integration. | Jarvis (`scheduler.py`) | APScheduler/SQLite | MIT | Adapt to unified DB | `core/scheduler.py` | Interval tests |
| **Communication** | PocketPaw | Adapters for Telegram, WhatsApp, Discord. | Jarvis | httpx | MIT | Implement adapters | `integrations/` | Mock tests |
| **Voice/Media** | Custom / Jarvis | Architecture defined, implementation deferred to Phase 3. | PocketPaw, Core | API Keys | N/A | Phase 3 | `creative/` | N/A |

## Architectural Decisions
- **Core (RedPlanetHQ/core)** is excluded from direct code reuse due to its AGPL-3.0 license.
- **PocketPaw** provides the backend foundation (API, agent loop, security, routing).
- **Jarvis** provides the execution capabilities (skills, desktop control, browser control).
- The final architecture fuses these into a single, unified, secure runtime.

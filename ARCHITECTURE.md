# ADEMOLA Master Architecture

ADEMOLA is a unified, coherent, maintainable AI system. Based on the audit of Jarvis, Core, and PocketPaw, and keeping in mind the AGPLv3 license restriction on Core, the architecture is designed as follows:

```
ADEMOLA
|
+-- Agent Orchestrator (Based on PocketPaw's loop.py & deep_agents.py)
|
+-- Model Router (Based on PocketPaw's provider abstraction)
|
+-- Memory System (Unified architecture inspired by Jarvis's memory/knowledge_sync)
|
+-- Planning / Task System (PocketPaw's deep_work_planner / scheduler)
|
+-- Sub-Agent System (Jarvis's subagent approach adapted)
|
+-- Tool Registry (PocketPaw's tool_bridge)
|
+-- Skills System (Jarvis's modular skills structure)
|
+-- MCP Gateway (Jarvis's mcp_client / PocketPaw's mcp_manager)
|
+-- Browser Automation (Jarvis's browser_control)
|
+-- Computer/Desktop Control (Jarvis's desktop_control.py / xdotool)
|
+-- Voice System (Jarvis's voice / stt)
|
+-- Communication Layer (PocketPaw's matrix/telegram/discord adapters)
|
+-- Creative Engine (Independent / Jarvis image_gen)
|
+-- Scheduler (PocketPaw's apscheduler implementation)
|
+-- Security / Permissions (Jarvis's security_guard.py & sandbox_guard.py)
|
+-- Persistence (PocketPaw's Pydantic/SQLAlchemy or pure SQLite)
|
+-- API (PocketPaw's FastAPI implementation)
|
+-- Web UI (PocketPaw's Svelte/Vite client or Jarvis's pure HTML/JS)
|
+-- Mobile/PWA compatibility (Jarvis's PWA manifest / Android app)
|
+-- Observability (PocketPaw's telemetry / traces)
|
+-- Deployment (Jarvis's Docker / systemd run scripts)
```

## Technology Stack
- **Language**: Python 3.11+
- **Framework**: FastAPI (API layer), Uvicorn
- **LLM Clients**: OpenAI, Anthropic, Google GenAI (via PocketPaw's unified interface)
- **Agent Framework**: Custom (derived from PocketPaw's `claude-agent-sdk` and `loop.py`)
- **Database**: SQLite / SQLAlchemy (for persistence)
- **Frontend**: HTML/JS/CSS (from Jarvis) or Svelte (from PocketPaw)

# ADEMOLA: Personal AI Operating System

ADEMOLA is a unified, production-oriented personal AI agent designed to orchestrate tools, manage persistent memory, execute multi-step plans, and provide a futuristic interface for seamless human-AI interaction.

## Core Capabilities
- **One Unified Brain**: A single orchestrator managing context, tasks, and memory.
- **Durable Memory & Tasks**: SQLite-backed storage for persistent conversations, semantic knowledge, and multi-step plans.
- **Secure Tool Execution**: Workspace-isolated file operations, restricted web fetching, and approval-gated terminal execution.
- **Provider Resilience**: Automatic routing and fallback across OpenAI, Anthropic, Gemini, and OpenRouter.
- **Futuristic Interface**: A responsive HTML/CSS/JS frontend featuring an animated AI core and live activity monitoring.

## Architecture
This system selectively fuses architectural concepts from `dev-core-busy/jarvis`, `RedPlanetHQ/core`, and `pocketpaw/pocketpaw` into a single canonical runtime. 
- See [ADEMOLA_ARCHITECTURE.md](ADEMOLA_ARCHITECTURE.md) and [ADEMOLA_COMPONENT_SELECTION.md](ADEMOLA_COMPONENT_SELECTION.md) for design details.
- See [ADEMOLA_FEATURE_MATRIX.md](ADEMOLA_FEATURE_MATRIX.md) for the original source capability analysis.
- See [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md) for licensing information.

## Quickstart
1. Install dependencies: `uv pip install -e ".[dev]"`
2. Configure secrets: `cp .env.example .env` and add your API keys.
3. Start the system: `uvicorn api.main:app --host 0.0.0.0 --port 8000`
4. Access the interface: Open `http://localhost:8000/frontend/index.html` in your browser.

See [ENVIRONMENT.md](ENVIRONMENT.md) for deployment details and [TESTING.md](TESTING.md) for testing instructions.

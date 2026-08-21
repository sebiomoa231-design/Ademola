# ADEMOLA Environment & Deployment Guide

## Prerequisites
- Python 3.11+
- `uv` or `pip` for dependency management

## Environment Variables
Copy `.env.example` to `.env` and configure your keys. ADEMOLA relies exclusively on environment variables for secrets to ensure secure deployment.

```bash
cp .env.example .env
```

### Secrets Policy
- **Never** hardcode API keys in the source code.
- **Never** commit `.env` files.

### Required Keys
At least one LLM provider is required to start the agent:
- `OPENAI_API_KEY`
- `ANTHROPIC_API_KEY`
- `GOOGLE_API_KEY`
- `OPENROUTER_API_KEY`

### Security Configuration
- `REQUIRE_APPROVAL_FOR_DANGEROUS_ACTIONS=true` (Default: true) - Requires explicit user approval before executing terminal commands or modifying files.
- `WORKSPACE_ROOT=./workspace` - The isolated directory where ADEMOLA is allowed to read and write files.

## Local Development

1. Install dependencies:
```bash
uv pip install -e ".[dev]"
```

2. Start the API and Frontend:
```bash
uvicorn api.main:app --host 0.0.0.0 --port 8000 --reload
```

3. Access the UI:
Open `http://localhost:8000/frontend/index.html` (Requires static file mounting in `api.main.py`).

## Production Deployment (Docker)

A `Dockerfile` is provided for containerized deployment.

```bash
docker build -t ademola:latest .
docker run -d -p 8000:8000 -v ./workspace:/app/workspace -v ./ademola.db:/app/ademola.db --env-file .env ademola:latest
```

## Database
ADEMOLA uses a single SQLite database (`ademola.db`) to store:
- Memory (Short-term, Long-term, Semantic)
- Tasks & Plans
- Scheduled Jobs

Ensure the directory containing `ademola.db` is persistent across container restarts.

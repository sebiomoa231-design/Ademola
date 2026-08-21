# Deployment Guide

ADEMOLA is designed to be deployed as a resilient, always-on service.

## Architecture
The deployment consists of:
1. **API Server**: FastAPI backend handling agent orchestration, memory, and tool execution.
2. **Database**: Persistent storage for tasks, memories, and user preferences.
3. **Scheduler**: Background worker process for cron jobs and delayed tasks.
4. **Frontend**: Web interface for interacting with the agent.

## Docker Deployment (Planned)
A standard `docker-compose.yml` will orchestrate the API, database, and background workers.

## Local Development
Run the API server directly using Uvicorn:
```bash
uvicorn api.main:app --reload --host 0.0.0.0 --port 8000
```

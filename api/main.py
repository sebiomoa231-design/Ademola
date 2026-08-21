import logging
import os
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from agents.orchestrator import AgentOrchestrator
from core.config import get_settings
from core.scheduler import Scheduler
from core.tasks import TaskEngine
from memory.system import MemorySystem, MemoryType
from providers.llm import ModelRouter, ProviderError
from security.policy import ApprovalRequired, SecurityPolicy
from skills.loader import SkillLoader
from tools.registry import ToolRegistry, get_default_registry

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger(__name__)
settings = get_settings()
router = ModelRouter(settings)
memory = MemorySystem(settings.database_url)
tasks = TaskEngine(settings.database_url)
policy = SecurityPolicy(settings.workspace_root, settings.require_approval_for_dangerous_actions)
tools: ToolRegistry = get_default_registry(policy)
skills = SkillLoader(settings.skills_root)
scheduler = Scheduler(settings.database_url)
orchestrator = AgentOrchestrator(router, memory, tasks, tools, settings.max_agent_steps)


@asynccontextmanager
async def lifespan(_: FastAPI):
    yield
    await router.close()


app = FastAPI(title="ADEMOLA Core API", version="0.1.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=settings.origins, allow_credentials=True, allow_methods=["GET", "POST", "DELETE"], allow_headers=["*"])


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=20_000)
    task_type: str = Field(default="general", max_length=40)
    approved_actions: set[str] = Field(default_factory=set)


class MemoryRequest(BaseModel):
    content: str = Field(min_length=1, max_length=100_000)
    memory_type: str = MemoryType.LONG_TERM
    importance: int = Field(default=3, ge=1, le=10)
    confidence: float = Field(default=1.0, ge=0.0, le=1.0)


@app.get("/health")
async def health() -> dict:
    return {"status": "healthy", "service": "ademola-api", "providers": router.available_providers()}


@app.get("/status")
async def status() -> dict:
    return {"environment": settings.environment, "providers": router.available_providers(), "tools": tools.describe(), "skills": [skill.name for skill in skills.discover()]}


@app.post("/chat")
async def chat(request: ChatRequest) -> dict[str, str]:
    try:
        response = await orchestrator.process_request(request.message, request.task_type, request.approved_actions)
        return {"response": response}
    except ApprovalRequired as exc:
        raise HTTPException(status_code=409, detail={"code": "approval_required", "message": str(exc)}) from exc
    except ProviderError as exc:
        raise HTTPException(status_code=503, detail={"code": "provider_unavailable", "message": str(exc)}) from exc
    except Exception as exc:
        logger.exception("Chat request failed")
        raise HTTPException(status_code=500, detail={"code": "agent_failure", "message": str(exc)}) from exc


@app.get("/tasks")
async def list_tasks(limit: int = 50) -> list[dict]:
    return [task.model_dump(mode="json") for task in tasks.list_tasks(limit)]


@app.get("/tasks/{task_id}")
async def get_task(task_id: str) -> dict:
    task = tasks.get_task(task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return task.model_dump(mode="json")


@app.get("/memory")
async def search_memory(query: str, limit: int = 5) -> list[dict]:
    return [item.model_dump(mode="json") for item in memory.retrieve(query, limit=limit)]


@app.post("/memory")
async def create_memory(request: MemoryRequest) -> dict:
    item = memory.store(request.memory_type, request.content, source="api", importance=request.importance, confidence=request.confidence)
    return item.model_dump(mode="json")


@app.get("/tools")
async def list_tools() -> list[dict[str, str]]:
    return tools.describe()


frontend_path = os.path.join(os.path.dirname(__file__), "..", "frontend")
if os.path.isdir(frontend_path):
    app.mount("/frontend", StaticFiles(directory=frontend_path), name="frontend")


def run() -> None:
    uvicorn.run(app, host=settings.host, port=settings.port, reload=False)


if __name__ == "__main__":
    run()

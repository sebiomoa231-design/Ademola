import json
import sqlite3
import uuid
from datetime import datetime, timezone
from enum import Enum
from pathlib import Path

from pydantic import BaseModel, Field


class TaskStatus(str, Enum):
    PENDING = "pending"
    PLANNING = "planning"
    RUNNING = "running"
    WAITING = "waiting"
    AWAITING_APPROVAL = "awaiting_approval"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"
    RETRYING = "retrying"


class TaskStep(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    description: str
    status: TaskStatus = TaskStatus.PENDING
    result: str | None = None
    error: str | None = None


class Task(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    request: str
    status: TaskStatus = TaskStatus.PENDING
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    plan: list[TaskStep] = Field(default_factory=list)
    memory_context_ids: list[str] = Field(default_factory=list)
    retry_count: int = 0
    max_retries: int = 3
    error: str | None = None


class TaskEngine:
    """Durable task state using the same SQLite database as the memory system."""

    def __init__(self, database_url: str = "sqlite:///./ademola.db") -> None:
        self.db_path = Path(database_url.removeprefix("sqlite:///")).expanduser()
        if self.db_path.parent != Path("."):
            self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._initialize()

    def _initialize(self) -> None:
        with sqlite3.connect(self.db_path) as connection:
            connection.execute("""
                CREATE TABLE IF NOT EXISTS tasks (
                    id TEXT PRIMARY KEY,
                    request TEXT NOT NULL,
                    status TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    plan TEXT NOT NULL,
                    memory_context_ids TEXT NOT NULL,
                    retry_count INTEGER NOT NULL,
                    max_retries INTEGER NOT NULL,
                    error TEXT
                )
            """)
            connection.execute("CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status)")

    def create_task(self, request: str) -> Task:
        task = Task(request=request)
        self._save(task)
        return task

    def update_task(self, task: Task) -> Task:
        task.updated_at = datetime.now(timezone.utc)
        self._save(task)
        return task

    def update_task_status(self, task_id: str, status: TaskStatus, error: str | None = None) -> Task | None:
        task = self.get_task(task_id)
        if task is None:
            return None
        task.status = status
        task.error = error
        return self.update_task(task)

    def get_task(self, task_id: str) -> Task | None:
        with sqlite3.connect(self.db_path) as connection:
            connection.row_factory = sqlite3.Row
            row = connection.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()
        return self._from_row(row) if row else None

    def list_tasks(self, limit: int = 50, status: TaskStatus | None = None) -> list[Task]:
        limit = max(1, min(limit, 100))
        query = "SELECT * FROM tasks"
        params: list[object] = []
        if status:
            query += " WHERE status = ?"
            params.append(status.value)
        query += " ORDER BY updated_at DESC LIMIT ?"
        params.append(limit)
        with sqlite3.connect(self.db_path) as connection:
            connection.row_factory = sqlite3.Row
            rows = connection.execute(query, params).fetchall()
        return [self._from_row(row) for row in rows]

    def _save(self, task: Task) -> None:
        with sqlite3.connect(self.db_path) as connection:
            connection.execute("""
                INSERT INTO tasks VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET request=excluded.request, status=excluded.status,
                updated_at=excluded.updated_at, plan=excluded.plan, memory_context_ids=excluded.memory_context_ids,
                retry_count=excluded.retry_count, max_retries=excluded.max_retries, error=excluded.error
            """, (task.id, task.request, task.status.value, task.created_at.isoformat(), task.updated_at.isoformat(), json.dumps([step.model_dump() for step in task.plan], default=str), json.dumps(task.memory_context_ids), task.retry_count, task.max_retries, task.error))

    @staticmethod
    def _from_row(row: sqlite3.Row) -> Task:
        return Task(id=row["id"], request=row["request"], status=row["status"], created_at=datetime.fromisoformat(row["created_at"]), updated_at=datetime.fromisoformat(row["updated_at"]), plan=[TaskStep.model_validate(item) for item in json.loads(row["plan"])], memory_context_ids=json.loads(row["memory_context_ids"]), retry_count=row["retry_count"], max_retries=row["max_retries"], error=row["error"])

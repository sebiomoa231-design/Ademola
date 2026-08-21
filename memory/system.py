import json
import sqlite3
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from pydantic import BaseModel, Field


class MemoryType:
    SHORT_TERM = "short_term"
    LONG_TERM = "long_term"
    SEMANTIC = "semantic"
    CONVERSATION = "conversation"
    PREFERENCE = "preference"
    PROJECT = "project"
    TASK = "task"
    DECISION = "decision"
    KNOWLEDGE = "knowledge"


class MemoryItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    memory_type: str
    content: str
    metadata: dict[str, Any] = Field(default_factory=dict)
    confidence: float = Field(default=1.0, ge=0.0, le=1.0)
    importance: int = Field(default=1, ge=1, le=10)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    source: str | None = None


class MemorySystem:
    """Single durable memory store with explicit types and privacy-friendly retrieval."""

    def __init__(self, database_url: str = "sqlite:///./ademola.db") -> None:
        self._lock = threading.RLock()
        db_path = database_url.removeprefix("sqlite:///")
        self.db_path = Path(db_path).expanduser()
        if self.db_path.parent != Path("."):
            self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._initialize()

    def _connect(self) -> sqlite3.Connection:
        connection = sqlite3.connect(self.db_path, check_same_thread=False)
        connection.row_factory = sqlite3.Row
        return connection

    def _initialize(self) -> None:
        with self._connect() as connection:
            connection.execute("""
                CREATE TABLE IF NOT EXISTS memories (
                    id TEXT PRIMARY KEY,
                    memory_type TEXT NOT NULL,
                    content TEXT NOT NULL,
                    metadata TEXT NOT NULL,
                    confidence REAL NOT NULL,
                    importance INTEGER NOT NULL,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    source TEXT
                )
            """)
            connection.execute("CREATE INDEX IF NOT EXISTS idx_memories_type ON memories(memory_type)")
            connection.execute("CREATE INDEX IF NOT EXISTS idx_memories_importance ON memories(importance DESC)")

    def store(self, memory_type: str, content: str, metadata: dict[str, Any] | None = None, source: str | None = None, confidence: float = 1.0, importance: int = 1) -> MemoryItem:
        item = MemoryItem(memory_type=memory_type, content=content, metadata=metadata or {}, source=source, confidence=confidence, importance=importance)
        with self._lock, self._connect() as connection:
            connection.execute("INSERT INTO memories VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", (item.id, item.memory_type, item.content, json.dumps(item.metadata), item.confidence, item.importance, item.created_at.isoformat(), item.updated_at.isoformat(), item.source))
        return item

    def retrieve(self, query: str, memory_type: str | None = None, limit: int = 5) -> list[MemoryItem]:
        limit = max(1, min(limit, 100))
        terms = [term.lower() for term in query.split() if term.strip()]
        if not terms:
            return []
        with self._lock, self._connect() as connection:
            rows = connection.execute("SELECT * FROM memories WHERE (? IS NULL OR memory_type = ?) ORDER BY importance DESC, updated_at DESC LIMIT ?", (memory_type, memory_type, limit * 5)).fetchall()
        results = []
        for row in rows:
            haystack = f"{row['content']} {row['metadata']}".lower()
            if all(term in haystack for term in terms):
                results.append(self._from_row(row))
                if len(results) >= limit:
                    break
        return results

    def get(self, memory_id: str) -> MemoryItem | None:
        with self._lock, self._connect() as connection:
            row = connection.execute("SELECT * FROM memories WHERE id = ?", (memory_id,)).fetchone()
        return self._from_row(row) if row else None

    def update(self, memory_id: str, new_content: str, metadata: dict[str, Any] | None = None) -> MemoryItem | None:
        now = datetime.now(timezone.utc).isoformat()
        with self._lock, self._connect() as connection:
            cursor = connection.execute("UPDATE memories SET content = ?, metadata = COALESCE(?, metadata), updated_at = ? WHERE id = ?", (new_content, json.dumps(metadata) if metadata is not None else None, now, memory_id))
            if cursor.rowcount == 0:
                return None
        return self.get(memory_id)

    def delete(self, memory_id: str) -> bool:
        with self._lock, self._connect() as connection:
            cursor = connection.execute("DELETE FROM memories WHERE id = ?", (memory_id,))
            return cursor.rowcount == 1

    @staticmethod
    def _from_row(row: sqlite3.Row) -> MemoryItem:
        return MemoryItem(id=row["id"], memory_type=row["memory_type"], content=row["content"], metadata=json.loads(row["metadata"]), confidence=row["confidence"], importance=row["importance"], created_at=datetime.fromisoformat(row["created_at"]), updated_at=datetime.fromisoformat(row["updated_at"]), source=row["source"])

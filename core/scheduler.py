import asyncio
import json
import sqlite3
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Awaitable, Callable


class Scheduler:
    """SQLite-backed one-time and interval scheduler for restart-safe jobs."""

    def __init__(self, database_url: str = "sqlite:///./ademola.db") -> None:
        self.db_path = Path(database_url.removeprefix("sqlite:///")).expanduser()
        self.db_path.parent.mkdir(parents=True, exist_ok=True) if self.db_path.parent != Path(".") else None
        self._initialize()
        self._handlers: dict[str, Callable[[dict], Awaitable[None]]] = {}
        self._running = False

    def _initialize(self) -> None:
        with sqlite3.connect(self.db_path) as connection:
            connection.execute("""
                CREATE TABLE IF NOT EXISTS scheduled_jobs (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    run_at TEXT NOT NULL,
                    interval_seconds REAL,
                    payload TEXT NOT NULL,
                    status TEXT NOT NULL,
                    last_error TEXT
                )
            """)
            connection.execute("CREATE INDEX IF NOT EXISTS idx_jobs_due ON scheduled_jobs(status, run_at)")

    def register_handler(self, name: str, handler: Callable[[dict], Awaitable[None]]) -> None:
        self._handlers[name] = handler

    def schedule_once(self, name: str, run_at: datetime, payload: dict | None = None) -> str:
        return self._schedule(name, run_at, None, payload or {})

    def schedule_interval(self, name: str, interval_seconds: float, payload: dict | None = None, first_run: datetime | None = None) -> str:
        if interval_seconds <= 0:
            raise ValueError("interval_seconds must be positive")
        return self._schedule(name, first_run or datetime.now(timezone.utc), interval_seconds, payload or {})

    def _schedule(self, name: str, run_at: datetime, interval_seconds: float | None, payload: dict) -> str:
        job_id = str(uuid.uuid4())
        with sqlite3.connect(self.db_path) as connection:
            connection.execute("INSERT INTO scheduled_jobs VALUES (?, ?, ?, ?, ?, ?, ?)", (job_id, name, run_at.astimezone(timezone.utc).isoformat(), interval_seconds, json.dumps(payload), "pending", None))
        return job_id

    def cancel(self, job_id: str) -> bool:
        with sqlite3.connect(self.db_path) as connection:
            cursor = connection.execute("UPDATE scheduled_jobs SET status = 'cancelled' WHERE id = ? AND status = 'pending'", (job_id,))
        return cursor.rowcount == 1

    async def run_once(self) -> int:
        now = datetime.now(timezone.utc).isoformat()
        with sqlite3.connect(self.db_path) as connection:
            connection.row_factory = sqlite3.Row
            jobs = connection.execute("SELECT * FROM scheduled_jobs WHERE status = 'pending' AND run_at <= ? ORDER BY run_at LIMIT 20", (now,)).fetchall()
        executed = 0
        for job in jobs:
            handler = self._handlers.get(job["name"])
            if handler is None:
                self._mark_failed(job["id"], f"No handler registered for job {job['name']}")
                continue
            try:
                await handler(json.loads(job["payload"]))
                if job["interval_seconds"]:
                    next_run = datetime.now(timezone.utc) + timedelta(seconds=job["interval_seconds"])
                    with sqlite3.connect(self.db_path) as connection:
                        connection.execute("UPDATE scheduled_jobs SET run_at = ?, status = 'pending', last_error = NULL WHERE id = ?", (next_run.isoformat(), job["id"]))
                else:
                    with sqlite3.connect(self.db_path) as connection:
                        connection.execute("UPDATE scheduled_jobs SET status = 'completed', last_error = NULL WHERE id = ?", (job["id"],))
                executed += 1
            except Exception as exc:
                self._mark_failed(job["id"], str(exc))
        return executed

    def _mark_failed(self, job_id: str, error: str) -> None:
        with sqlite3.connect(self.db_path) as connection:
            connection.execute("UPDATE scheduled_jobs SET status = 'failed', last_error = ? WHERE id = ?", (error[:1000], job_id))

    async def run_forever(self, poll_seconds: float = 1.0) -> None:
        self._running = True
        while self._running:
            await self.run_once()
            await asyncio.sleep(max(0.1, poll_seconds))

    def stop(self) -> None:
        self._running = False

import json
import logging
from typing import Any

from core.tasks import Task, TaskEngine, TaskStatus, TaskStep
from memory.system import MemorySystem, MemoryType
from providers.llm import ModelResponse, ModelRouter
from security.policy import ApprovalRequired
from tools.registry import ToolRegistry

logger = logging.getLogger(__name__)


class AgentOrchestrator:
    """Single ADEMOLA brain for planning, tool use, verification, recovery, and memory."""

    def __init__(self, router: ModelRouter, memory: MemorySystem, task_engine: TaskEngine, tools_registry: ToolRegistry, max_steps: int = 8) -> None:
        self.router = router
        self.memory = memory
        self.tasks = task_engine
        self.tools = tools_registry
        self.max_steps = max_steps
        self.events: list[dict[str, Any]] = []

    async def process_request(self, user_request: str, task_type: str = "general", approved_actions: set[str] | None = None) -> str:
        task = self.tasks.create_task(user_request)
        approved_actions = approved_actions or set()
        self._event(task, "task.created", {"request_length": len(user_request)})
        try:
            self.tasks.update_task_status(task.id, TaskStatus.PLANNING)
            context = self.memory.retrieve(user_request, limit=5)
            task.memory_context_ids = [item.id for item in context]
            task.plan = await self._build_plan(user_request, context, task_type)
            self.tasks.update_task(task)
            self._event(task, "task.planned", {"steps": len(task.plan)})
            self.tasks.update_task_status(task.id, TaskStatus.RUNNING)
            messages = self._initial_messages(user_request, context, task.plan)
            final_text = ""
            for step_number in range(self.max_steps):
                response = await self.router.route_request(messages, task_type=task_type, tools=self.tools.get_all_schemas())
                self._event(task, "model.response", {"provider": response.provider, "model": response.model_used, "tool_calls": len(response.tool_calls)})
                if not response.tool_calls:
                    final_text = response.content.strip()
                    break
                tool_results = await self._execute_tool_calls(task, response, approved_actions)
                messages.append(self._assistant_message(response))
                messages.extend(self._tool_messages(tool_results))
            else:
                raise RuntimeError(f"Agent exceeded the {self.max_steps}-step execution limit")
            if not final_text:
                raise RuntimeError("Provider returned no final response")
            self.memory.store(MemoryType.CONVERSATION, f"User: {user_request}\nADEMOLA: {final_text}", source="agent", importance=3)
            self.tasks.update_task_status(task.id, TaskStatus.COMPLETED)
            self._event(task, "task.completed", {"response_length": len(final_text)})
            return final_text
        except ApprovalRequired as exc:
            self.tasks.update_task_status(task.id, TaskStatus.AWAITING_APPROVAL, str(exc))
            self._event(task, "task.awaiting_approval", {"reason": str(exc)})
            raise
        except Exception as exc:
            logger.exception("Task %s failed", task.id)
            self.tasks.update_task_status(task.id, TaskStatus.FAILED, str(exc))
            self._event(task, "task.failed", {"error": str(exc)})
            raise

    async def _build_plan(self, request: str, context: list[Any], task_type: str) -> list[TaskStep]:
        context_text = "\n".join(item.content for item in context)
        plan_prompt = [
            {"role": "system", "content": "Create a concise execution plan. Return one numbered action per line. Do not execute actions."},
            {"role": "user", "content": f"Request: {request}\nTask type: {task_type}\nRelevant memory:\n{context_text}"},
        ]
        response = await self.router.route_request(plan_prompt, task_type=task_type)
        lines = [line.strip(" -\t") for line in response.content.splitlines() if line.strip()]
        steps = [TaskStep(description=line.lstrip("0123456789.) ")) for line in lines[: self.max_steps]]
        return steps or [TaskStep(description="Complete the user request")]

    @staticmethod
    def _initial_messages(request: str, context: list[Any], plan: list[TaskStep]) -> list[dict[str, Any]]:
        context_text = "\n".join(item.content for item in context)
        plan_text = "\n".join(f"{index + 1}. {step.description}" for index, step in enumerate(plan))
        return [{"role": "system", "content": f"You are ADEMOLA. Execute the plan safely. Verify tool results before concluding.\nPlan:\n{plan_text}\nMemory:\n{context_text}"}, {"role": "user", "content": request}]

    async def _execute_tool_calls(self, task: Task, response: ModelResponse, approved_actions: set[str]) -> list[dict[str, Any]]:
        results = []
        for call in response.tool_calls:
            name = call.get("name")
            raw_args = call.get("arguments", {})
            args = json.loads(raw_args) if isinstance(raw_args, str) else raw_args
            try:
                result = await self.tools.execute(name, args, approved=name in approved_actions)
                results.append({"name": name, "result": result})
                self._event(task, "tool.completed", {"name": name})
            except Exception as exc:
                results.append({"name": name, "error": str(exc)})
                self._event(task, "tool.failed", {"name": name, "error": str(exc)})
        return results

    @staticmethod
    def _assistant_message(response: ModelResponse) -> dict[str, Any]:
        return {"role": "assistant", "content": response.content, "tool_calls": response.tool_calls}

    @staticmethod
    def _tool_messages(results: list[dict[str, Any]]) -> list[dict[str, Any]]:
        return [{"role": "tool", "content": json.dumps(result, default=str)} for result in results]

    def _event(self, task: Task, name: str, data: dict[str, Any]) -> None:
        self.events.append({"task_id": task.id, "name": name, "data": data})

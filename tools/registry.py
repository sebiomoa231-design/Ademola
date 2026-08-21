import asyncio
import subprocess
from dataclasses import dataclass
from typing import Any, Awaitable, Callable
from urllib.parse import urlparse

import httpx
from pydantic import BaseModel, Field, ValidationError

from security.policy import SecurityPolicy


class ToolPermission:
    SAFE = "safe"
    REQUIRES_APPROVAL = "requires_approval"


class ToolCallError(RuntimeError):
    """A tool failed after input and permission checks."""


@dataclass(frozen=True)
class Tool:
    name: str
    description: str
    schema: dict[str, Any]
    handler: Callable[..., Any]
    permission: str = ToolPermission.SAFE


class FileInput(BaseModel):
    path: str = Field(min_length=1, max_length=512)


class WriteFileInput(FileInput):
    content: str = Field(max_length=2_000_000)


class SearchInput(BaseModel):
    query: str = Field(min_length=2, max_length=300)


class FetchInput(BaseModel):
    url: str = Field(min_length=8, max_length=2048)


class CommandInput(BaseModel):
    command: str = Field(min_length=1, max_length=2000)
    approved: bool = False


class ToolRegistry:
    def __init__(self, policy: SecurityPolicy) -> None:
        self.policy = policy
        self._tools: dict[str, Tool] = {}

    def register(self, tool: Tool) -> None:
        if tool.name in self._tools:
            raise ValueError(f"Tool already registered: {tool.name}")
        self._tools[tool.name] = tool

    def get_all_schemas(self) -> list[dict[str, Any]]:
        return [{"type": "function", "function": {"name": tool.name, "description": tool.description, "parameters": tool.schema}} for tool in self._tools.values()]

    def describe(self) -> list[dict[str, str]]:
        return [{"name": tool.name, "permission": tool.permission, "description": tool.description} for tool in self._tools.values()]

    async def execute(self, name: str, args: dict[str, Any], approved: bool = False) -> Any:
        tool = self._tools.get(name)
        if tool is None:
            raise ToolCallError(f"Tool not found: {name}")
        self.policy.require_approval_for(name, approved)
        try:
            result = tool.handler(**args)
            return await result if isinstance(result, Awaitable) else result
        except (ValidationError, PermissionError) as exc:
            raise ToolCallError(str(exc)) from exc


def _read_file(policy: SecurityPolicy, path: str) -> str:
    validated = FileInput(path=path)
    target = policy.resolve_workspace_path(validated.path)
    if not target.is_file():
        raise FileNotFoundError(f"File does not exist: {validated.path}")
    if target.stat().st_size > 2_000_000:
        raise ValueError("File exceeds the 2 MB tool limit")
    return target.read_text(encoding="utf-8")


def _write_file(policy: SecurityPolicy, path: str, content: str) -> str:
    validated = WriteFileInput(path=path, content=content)
    target = policy.resolve_workspace_path(validated.path)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(validated.content, encoding="utf-8")
    return str(target.relative_to(policy.workspace))


def _validate_public_url(url: str) -> str:
    parsed = urlparse(url)
    if parsed.scheme not in {"http", "https"} or not parsed.hostname:
        raise ValueError("Only HTTP(S) URLs are allowed")
    hostname = parsed.hostname.lower()
    blocked = {"localhost", "127.0.0.1", "::1", "0.0.0.0", "169.254.169.254"}
    if hostname in blocked or hostname.endswith(".local"):
        raise ValueError("Private or local network targets are blocked")
    return url


async def _fetch_webpage(url: str) -> dict[str, Any]:
    validated = _validate_public_url(FetchInput(url=url).url)
    async with httpx.AsyncClient(timeout=20.0, follow_redirects=False, headers={"User-Agent": "ADEMOLA/0.1"}) as client:
        response = await client.get(validated)
    if response.is_redirect:
        location = response.headers.get("location", "")
        _validate_public_url(location)
        return {"status_code": response.status_code, "redirect": location}
    response.raise_for_status()
    return {"status_code": response.status_code, "url": str(response.url), "content_type": response.headers.get("content-type", ""), "text": response.text[:200_000]}


async def _web_search(query: str) -> list[dict[str, str]]:
    validated = SearchInput(query=query)
    async with httpx.AsyncClient(timeout=20.0, follow_redirects=False, headers={"User-Agent": "ADEMOLA/0.1"}) as client:
        response = await client.get("https://html.duckduckgo.com/html/", params={"q": validated.query})
    response.raise_for_status()
    from html.parser import HTMLParser

    class ResultParser(HTMLParser):
        def __init__(self) -> None:
            super().__init__()
            self.results: list[dict[str, str]] = []
            self.current: dict[str, str] | None = None
            self.capture = False
        def handle_starttag(self, tag, attrs):
            attrs_dict = dict(attrs)
            if tag == "a" and "result__a" in attrs_dict.get("class", ""):
                self.current = {"url": attrs_dict.get("href", ""), "title": ""}
                self.capture = True
        def handle_data(self, data):
            if self.capture and self.current is not None:
                self.current["title"] += data.strip()
        def handle_endtag(self, tag):
            if tag == "a" and self.capture and self.current:
                self.results.append(self.current)
                self.current = None
                self.capture = False

    parser = ResultParser()
    parser.feed(response.text)
    return parser.results[:10]


def _run_command(policy: SecurityPolicy, command: str, approved: bool = False) -> dict[str, Any]:
    validated = CommandInput(command=command, approved=approved)
    parts = validated.command.split()
    allowed = {"ls", "pwd", "find", "cat", "grep", "python", "pytest"}
    if not parts or parts[0] not in allowed:
        raise PermissionError("Command is not on the ADEMOLA safe allowlist")
    policy.require_approval_for("execute_dangerous_command", approved)
    completed = subprocess.run(parts, cwd=policy.workspace, capture_output=True, text=True, timeout=20, check=False)
    return {"return_code": completed.returncode, "stdout": completed.stdout[:100_000], "stderr": completed.stderr[:20_000]}


def get_default_registry(policy: SecurityPolicy | None = None) -> ToolRegistry:
    active_policy = policy or SecurityPolicy()
    registry = ToolRegistry(active_policy)
    registry.register(Tool("web_search", "Search public web pages.", {"type": "object", "properties": {"query": {"type": "string"}}, "required": ["query"]}, _web_search))
    registry.register(Tool("fetch_webpage", "Fetch a public web page without following untrusted redirects.", {"type": "object", "properties": {"url": {"type": "string", "format": "uri"}}, "required": ["url"]}, _fetch_webpage))
    registry.register(Tool("read_file", "Read a UTF-8 file inside the ADEMOLA workspace.", {"type": "object", "properties": {"path": {"type": "string"}}, "required": ["path"]}, lambda path: _read_file(active_policy, path)))
    registry.register(Tool("write_file", "Write a UTF-8 file inside the ADEMOLA workspace.", {"type": "object", "properties": {"path": {"type": "string"}, "content": {"type": "string"}}, "required": ["path", "content"]}, lambda path, content: _write_file(active_policy, path, content), ToolPermission.REQUIRES_APPROVAL))
    registry.register(Tool("run_command", "Run a small allowlisted command in the ADEMOLA workspace.", {"type": "object", "properties": {"command": {"type": "string"}, "approved": {"type": "boolean"}}, "required": ["command"]}, lambda command, approved=False: _run_command(active_policy, command, approved), ToolPermission.REQUIRES_APPROVAL))
    return registry

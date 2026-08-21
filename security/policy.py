import logging
import os
from pathlib import Path
from typing import Any

logger = logging.getLogger(__name__)


class ApprovalRequired(PermissionError):
    """Raised when a sensitive operation lacks explicit user approval."""


class SecurityPolicy:
    """Central policy for filesystem, network, and sensitive-action boundaries."""

    def __init__(self, workspace_root: str = "./workspace", require_approval: bool = True) -> None:
        self.workspace = Path(workspace_root).expanduser().resolve()
        self.workspace.mkdir(parents=True, exist_ok=True)
        self.require_approval = require_approval
        self.sensitive_actions = {"send_message", "send_email", "publish_content", "delete_file", "execute_dangerous_command", "change_security_settings"}

    def resolve_workspace_path(self, requested: str) -> Path:
        candidate = Path(requested).expanduser()
        resolved = (self.workspace / candidate).resolve() if not candidate.is_absolute() else candidate.resolve()
        if resolved != self.workspace and self.workspace not in resolved.parents:
            raise PermissionError("Path is outside the configured ADEMOLA workspace")
        return resolved

    def require_approval_for(self, action: str, approved: bool = False) -> None:
        if action in self.sensitive_actions and self.require_approval and not approved:
            raise ApprovalRequired(f"Approval required for action: {action}")

    def redact(self, value: Any) -> str:
        text = str(value)
        for key in ("OPENAI_API_KEY", "ANTHROPIC_API_KEY", "GOOGLE_API_KEY", "OPENROUTER_API_KEY", "TELEGRAM_BOT_TOKEN", "WHATSAPP_TOKEN"):
            secret = os.getenv(key)
            if secret:
                text = text.replace(secret, "[REDACTED]")
        return text

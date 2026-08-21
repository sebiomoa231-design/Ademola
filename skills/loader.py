from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Skill:
    name: str
    description: str
    instructions: str
    path: str


class SkillLoader:
    """Loads Markdown skills from the configured skills directory."""

    def __init__(self, skills_root: str = "./skills") -> None:
        self.root = Path(skills_root).expanduser().resolve()
        self.root.mkdir(parents=True, exist_ok=True)

    def discover(self) -> list[Skill]:
        skills: list[Skill] = []
        for path in sorted(self.root.glob("*/SKILL.md")):
            text = path.read_text(encoding="utf-8")
            first_line = next((line.strip() for line in text.splitlines() if line.strip()), path.parent.name)
            description = first_line.removeprefix("#").strip()
            skills.append(Skill(path.parent.name, description, text, str(path)))
        return skills

    def get(self, name: str) -> Skill | None:
        candidate = self.root / name / "SKILL.md"
        if not candidate.resolve().is_relative_to(self.root) or not candidate.is_file():
            return None
        text = candidate.read_text(encoding="utf-8")
        description = next((line.strip().removeprefix("#").strip() for line in text.splitlines() if line.strip()), name)
        return Skill(name, description, text, str(candidate))

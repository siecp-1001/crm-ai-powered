import re
from pathlib import Path

from django.conf import settings

ID_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,39}$")
MAX_FILE = 20_000   # bytes
MAX_BODY = 8_000    # characters sent to the AI


def parse(text):
    """Split a SKILL.md into (meta, body). The header is simple 'key: value' lines between --- lines."""
    lines = text.lstrip("\ufeff").splitlines()
    meta, body_start = {}, 0
    if lines and lines[0].strip() == "---":
        for i in range(1, len(lines)):
            if lines[i].strip() == "---":
                body_start = i + 1
                break
            if ":" in lines[i]:
                key, value = lines[i].split(":", 1)
                meta[key.strip().lower()] = value.strip().strip("\"'")
    return meta, "\n".join(lines[body_start:]).strip()


def load_skills():
    """Read every backend/skills/<name>/SKILL.md."""
    root = Path(settings.SKILLS_DIR)
    skills = {}
    if not root.is_dir():
        return skills
    root_resolved = root.resolve()
    for folder in sorted(root.iterdir()):
        path = folder / "SKILL.md"
        if not folder.is_dir() or not ID_RE.match(folder.name) or not path.is_file():
            continue
        try:
            if not path.resolve().is_relative_to(root_resolved) or path.stat().st_size > MAX_FILE:
                continue
            meta, body = parse(path.read_text(encoding="utf-8"))
        except (OSError, UnicodeDecodeError):
            continue
        if not body:
            continue
        skills[folder.name] = {
            "id": folder.name,
            "name": (meta.get("name") or folder.name)[:60],
            "description": meta.get("description", "")[:300],
            "instructions": body[:MAX_BODY],
        }
    return skills
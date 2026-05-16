import json
import re
from datetime import datetime, timezone
from typing import List, Optional

from .config import settings
from .models import DecisionMemory


def _ensure_store() -> None:
    settings.storage_dir.mkdir(parents=True, exist_ok=True)
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    if not settings.memory_store_path.exists():
        settings.memory_store_path.write_text("[]", encoding="utf-8")


def _load_store() -> List[dict]:
    _ensure_store()
    try:
        return json.loads(settings.memory_store_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return []


def _save_store(memories: List[dict]) -> None:
    _ensure_store()
    settings.memory_store_path.write_text(
        json.dumps(memories, indent=2, ensure_ascii=True),
        encoding="utf-8",
    )


def list_memories() -> List[dict]:
    """Return a list of stored decision memories."""
    stored = _load_store()
    return [DecisionMemory(**memory).model_dump(exclude_none=True) for memory in stored]


def get_memory_by_id(memory_id: str) -> Optional[dict]:
    """Fetch a single memory by ID."""
    for memory in _load_store():
        if memory.get("id") == memory_id:
            return DecisionMemory(**memory).model_dump(exclude_none=True)
    return None


def search_memories(question: str, limit: int = 5) -> List[dict]:
    question_terms = set(re.findall(r"[a-z0-9_]+", question.lower()))
    question_terms = {term for term in question_terms if len(term) > 2}
    ranked: List[tuple[int, dict]] = []

    for memory in _load_store():
        haystack = " ".join(
            str(memory.get(key, ""))
            for key in (
                "title",
                "summary",
                "decision",
                "rationale",
                "source",
                "decided_by",
                "outcome",
            )
        ).lower()
        alt = " ".join(memory.get("alternatives_rejected") or []).lower()
        risks = " ".join(memory.get("risks") or []).lower()
        combined = f"{haystack} {alt} {risks}"
        score = sum(2 if term in haystack else 1 if term in combined else 0 for term in question_terms)
        if score > 0:
            ranked.append((score, memory))

    ranked.sort(key=lambda item: (item[0], item[1].get("created_at", "")), reverse=True)
    return [DecisionMemory(**memory).model_dump(exclude_none=True) for _, memory in ranked[:limit]]


def persist_memories(memories: List[dict]) -> List[str]:
    """Persist extracted decision memories into the vector store."""
    stored = _load_store()
    by_id = {memory["id"]: memory for memory in stored if memory.get("id")}
    persisted_ids: List[str] = []

    for memory in memories:
        payload = DecisionMemory(
            **{
                **memory,
                "created_at": memory.get("created_at")
                or datetime.now(timezone.utc).isoformat(),
            }
        ).model_dump(exclude_none=True)
        by_id[payload["id"]] = payload
        persisted_ids.append(payload["id"])

    merged = sorted(by_id.values(), key=lambda item: item.get("created_at", ""), reverse=True)
    _save_store(merged)
    return persisted_ids

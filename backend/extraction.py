import json
import re
import urllib.error
import urllib.request
import uuid
from datetime import datetime, timezone
from typing import List

from .config import settings
from .ingest import extract_text_from_file_bytes
from .memory import persist_memories
from .models import DecisionMemory
from .prompts import EXTRACTION_PROMPT


def _choose_extract_model(text: str) -> str:
    return settings.extract_model_deep if len(text) > 6000 else settings.extract_model_fast


def _extract_json_block(text: str) -> dict | None:
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if not match:
        return None
    try:
        return json.loads(match.group(0))
    except json.JSONDecodeError:
        return None


def _build_memory_payload(raw: dict, source: str) -> dict:
    summary = raw.get("summary") or raw.get("decision") or "Decision extracted from source."
    decision = raw.get("decision") or raw.get("summary") or "Decision not clearly stated."
    title = raw.get("title") or decision[:80]
    return DecisionMemory(
        id=raw.get("id") or str(uuid.uuid4()),
        title=title.strip(),
        summary=summary.strip(),
        decision=decision.strip(),
        rationale=(raw.get("rationale") or "").strip() or None,
        alternatives_rejected=[item.strip() for item in raw.get("alternatives_rejected", []) if str(item).strip()] or None,
        risks=[item.strip() for item in raw.get("risks", []) if str(item).strip()] or None,
        decided_by=(raw.get("decided_by") or "").strip() or None,
        outcome=(raw.get("outcome") or "").strip() or None,
        source=source,
        created_at=raw.get("created_at") or datetime.now(timezone.utc).isoformat(),
    ).model_dump(exclude_none=True)


def _fallback_extract(text: str, source: str) -> List[dict]:
    cleaned = " ".join(text.split())
    if not cleaned:
        return []

    sentences = re.split(r"(?<=[.!?])\s+", cleaned)
    strong = []
    for sentence in sentences:
        lowered = sentence.lower()
        if any(token in lowered for token in ("decided", "approved", "rejected", "deferred", "chose", "choose", "selected")):
            strong.append(sentence.strip())

    if not strong:
        strong = sentences[: min(3, len(sentences))]

    memories = []
    for index, sentence in enumerate(strong[:5], start=1):
        memories.append(
            _build_memory_payload(
                {
                    "title": f"Decision {index}",
                    "summary": sentence[:220],
                    "decision": sentence,
                    "rationale": "Extracted with fallback parser because Gemini was unavailable or no API key was configured.",
                    "outcome": "documented",
                },
                source,
            )
        )
    return memories


def _call_gemini_extract(text: str, source: str) -> tuple[List[dict], str, str]:
    if not settings.gemini_api_key:
        memories = _fallback_extract(text, source)
        return memories, "fallback-parser", "local"

    model = _choose_extract_model(text)
    payload = {
        "contents": [
            {
                "parts": [
                    {
                        "text": f"{EXTRACTION_PROMPT}\n\nSOURCE: {source}\n\nTRANSCRIPT:\n{text}"
                    }
                ]
            }
        ],
        "generationConfig": {
            "responseMimeType": "application/json"
        },
    }
    request = urllib.request.Request(
        url=f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={settings.gemini_api_key}",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            response_data = json.loads(response.read().decode("utf-8"))
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError):
        memories = _fallback_extract(text, source)
        return memories, model, "fallback-after-gemini-error"

    parts = (
        response_data.get("candidates", [{}])[0]
        .get("content", {})
        .get("parts", [])
    )
    raw_text = "\n".join(part.get("text", "") for part in parts)
    parsed = _extract_json_block(raw_text) or {}
    decisions = parsed.get("decisions") or []
    memories = [_build_memory_payload(item, source) for item in decisions if isinstance(item, dict)]

    if not memories:
        memories = _fallback_extract(text, source)
        return memories, model, "fallback-after-empty-gemini"

    return memories, model, "gemini"


def extract_decisions_from_text(text: str, source: str = "transcript") -> tuple[List[dict], List[str], str, str]:
    """Parse a text transcript into structured decision memories."""
    memories, model_used, extraction_source = _call_gemini_extract(text, source)
    persisted_ids = persist_memories(memories) if memories else []
    return memories, persisted_ids, model_used, extraction_source


async def extract_decisions_from_file(file) -> tuple[List[dict], List[str], str, str]:
    """Extract decisions from an uploaded file object."""
    file_bytes = await file.read()
    text = extract_text_from_file_bytes(file.filename or "upload.txt", file_bytes)
    source = file.filename or "uploaded-file"
    return extract_decisions_from_text(text, source=source)

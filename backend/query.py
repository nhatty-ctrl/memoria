import json
import urllib.error
import urllib.request
from typing import Any

from .config import settings
from .memory import list_memories, search_memories
from .models import DecisionMemory
from .prompts import QUERY_PROMPT


def _is_complex_question(question: str) -> bool:
    lowered = question.lower()
    return len(question) > 120 or any(
        token in lowered
        for token in ("why", "compare", "tradeoff", "risk", "alternative", "summarize", "history", "context")
    )


def _route_query_model(question: str) -> str:
    return settings.answer_model_deep if _is_complex_question(question) else settings.answer_model_fast


def _fallback_answer(question: str, memories: list[dict], model: str, source: str) -> dict:
    if not memories:
        return {
            "answer": "No relevant memories were found yet. Upload transcripts or documents first.",
            "citations": [],
            "routed_model": model,
            "source": source,
            "memories_used": [],
        }

    top = memories[0]
    details = [top.get("decision", ""), top.get("rationale", ""), top.get("outcome", "")]
    answer = " ".join(part for part in details if part).strip()
    citations = [memory.get("source") for memory in memories if memory.get("source")]
    return {
        "answer": answer or f"Found {len(memories)} related memories for: {question}",
        "citations": list(dict.fromkeys(citations)),
        "routed_model": model,
        "source": source,
        "memories_used": memories,
    }


def answer_question(question: str) -> dict:
    """Run the RAG pipeline and return a grounded answer object."""
    memories = search_memories(question, limit=5)
    if not memories:
        memories = list_memories()[:3]

    model = _route_query_model(question)
    if not settings.gemini_api_key:
        return _fallback_answer(question, memories, model, "local")

    context = json.dumps(memories, indent=2, ensure_ascii=True)
    payload = {
        "contents": [
            {
                "parts": [
                    {
                        "text": f"{QUERY_PROMPT}\n\nQUESTION:\n{question}\n\nRETRIEVED_MEMORIES:\n{context}\n\nReturn JSON only as {{\"answer\":\"...\",\"citations\":[\"source1\"]}}."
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
        parts = (
            response_data.get("candidates", [{}])[0]
            .get("content", {})
            .get("parts", [])
        )
        raw_text = "\n".join(part.get("text", "") for part in parts)
        answer_payload = json.loads(raw_text)
        citations = answer_payload.get("citations") or [memory.get("source") for memory in memories if memory.get("source")]
        return {
            "answer": answer_payload.get("answer") or "No answer returned by Gemini.",
            "citations": list(dict.fromkeys([citation for citation in citations if citation])),
            "routed_model": model,
            "source": "gemini",
            "memories_used": [DecisionMemory(**memory).model_dump(exclude_none=True) for memory in memories],
        }
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, KeyError):
        return _fallback_answer(question, memories, model, "fallback-after-gemini-error")

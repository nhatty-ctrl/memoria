from pydantic import BaseModel, Field
from typing import List, Optional


class HealthResponse(BaseModel):
    status: str
    memory_count: int
    gemini_configured: bool


class ExtractRequest(BaseModel):
    text: str


class QueryRequest(BaseModel):
    question: str


class DecisionMemory(BaseModel):
    id: str
    title: str
    summary: str
    decision: str
    rationale: Optional[str] = None
    alternatives_rejected: Optional[List[str]] = None
    risks: Optional[List[str]] = None
    decided_by: Optional[str] = None
    outcome: Optional[str] = None
    source: Optional[str] = None
    created_at: Optional[str] = None


class ExtractResponse(BaseModel):
    decisions: List[DecisionMemory]
    persisted_ids: List[str] = Field(default_factory=list)
    model_used: str
    source: str


class QueryResponse(BaseModel):
    answer: str
    citations: List[str] = Field(default_factory=list)
    routed_model: str
    source: str
    memories_used: List[DecisionMemory] = Field(default_factory=list)

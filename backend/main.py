from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from .config import settings
from .models import HealthResponse, ExtractRequest, QueryRequest, ExtractResponse, QueryResponse
from .extraction import extract_decisions_from_text, extract_decisions_from_file
from .query import answer_question
from .memory import list_memories, get_memory_by_id

app = FastAPI(
    title="Memoria Backend",
    description="Enterprise memory management via FastAPI and Gemini-powered RAG.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Return simple server health and basic memory stats."""
    return HealthResponse(
        status="ok",
        memory_count=len(list_memories()),
        gemini_configured=bool(settings.gemini_api_key),
    )


@app.post("/extract/transcript", response_model=ExtractResponse)
async def extract_transcript(request: ExtractRequest):
    """Extract structured decision memories from raw transcript text."""
    decisions, persisted_ids, model_used, source = extract_decisions_from_text(request.text)
    return ExtractResponse(
        decisions=decisions,
        persisted_ids=persisted_ids,
        model_used=model_used,
        source=source,
    )


@app.post("/extract/file", response_model=ExtractResponse)
async def extract_file(file: UploadFile = File(...)):
    """Extract structured decision memories from uploaded files."""
    try:
        decisions, persisted_ids, model_used, source = await extract_decisions_from_file(file)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    return ExtractResponse(
        decisions=decisions,
        persisted_ids=persisted_ids,
        model_used=model_used,
        source=source,
    )


@app.post("/query", response_model=QueryResponse)
async def query(request: QueryRequest):
    """Answer a natural language question using the RAG pipeline."""
    answer = answer_question(request.question)
    return QueryResponse(**answer)

@app.get("/memories")
async def memories():
    """List all stored memories."""
    return JSONResponse(content={"memories": list_memories()})

@app.get("/memories/{memory_id}")
async def memory_detail(memory_id: str):
    """Get a single memory by its ID."""
    memory = get_memory_by_id(memory_id)
    return JSONResponse(content={"memory": memory})

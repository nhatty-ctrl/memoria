# Memoria Backend

This directory contains the backend scaffold for the Memoria application.

## Purpose

The backend is designed as a Gemini-powered RAG API for structured decision memory extraction and retrieval.

## Structure

- `main.py` — FastAPI entrypoint and routes
- `config.py` — environment-driven settings
- `models.py` — Pydantic request/response models
- `prompts.py` — Gemini prompt templates
- `extraction.py` — transcript extraction stub
- `memory.py` — ChromaDB storage and retrieval stub
- `query.py` — RAG answer pipeline stub
- `ingest.py` — file ingestion stub for TXT/PDF/DOCX
- `seed_demo.py` — demo data loader placeholder
- `demo_transcripts.py` — demo transcript fixtures
- `requirements.txt` — Python dependency list
- `.env.example` — environment variable template

## Next steps

1. wire the Gemini API into `extraction.py` and `query.py`
2. implement ChromaDB persistence in `memory.py`
3. add file parsing in `ingest.py`
4. use `seed_demo.py` to load representative demo transcripts

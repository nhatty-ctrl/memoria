# Memoria App Documentation

## Overview
Memoria is an institutional memory assistant that ingests meeting transcripts and documents, extracts structured decisions, stores them in a local vector memory store, and answers natural language questions using Retrieval-Augmented Generation (RAG).

The app is split into two main parts:
- `backend/` — Python FastAPI server, AI extraction, embeddings, and ChromaDB storage
- `src/` — React frontend with a chat-style query UI, file upload UI, and a 3D brain visualization

## Backend Architecture

### Frameworks and Tools
- `FastAPI` — REST API server with automatic validation and docs
- `uvicorn` — ASGI server used to run the FastAPI app
- `pydantic` — request and response models for validation
- `python-dotenv` — loads `.env` configuration into environment variables
- `google-generativeai` — Gemini SDK for model calls and embeddings
- `chromadb` — local vector database for persisting retrieved memories
- `PyMuPDF` (`fitz`) — PDF text extraction
- `python-docx` — DOCX text extraction

### Key Backend Files
- `backend/main.py` — API routes, CORS setup, request orchestration
- `backend/config.py` — app settings, Gemini model names, retrieval thresholds, chunk limits
- `backend/models.py` — Pydantic models for transcript input, query input, decision memory, results
- `backend/extraction.py` — chunking, Gemini extraction prompt, JSON parsing
- `backend/memory.py` — ChromaDB storage, embedding generation, retrieval logic
- `backend/query.py` — RAG pipeline, complexity routing, answer generation
- `backend/ingest.py` — file text extraction from TXT, MD, PDF, DOCX
- `backend/prompts.py` — prompt templates for extraction, complexity routing, RAG answer generation

### API Routes
- `GET /health` — health and configuration status
- `POST /extract/transcript` — ingest a pasted transcript and extract decisions
- `POST /extract/file` — ingest an uploaded document and extract decisions
- `POST /query` — answer a user question using stored memories
- `GET /memories` — list stored decision summaries
- `GET /memories/{memory_id}` — retrieve a specific memory detail

### Extraction Pipeline
1. Frontend sends raw transcript or extracted file text to the backend.
2. `backend/extraction.py` chooses a Gemini model based on raw text length:
   - short text uses `gemini-1.5-flash`
   - longer text uses `gemini-1.5-pro`
3. The backend chunks long text using `_chunk_text()` and processes each chunk separately.
4. Gemini is asked to return strict JSON with fields such as decision title, summary, reasoning, outcome, risks, alternatives, and keywords.
5. Each extracted decision becomes a `DecisionMemory` and is saved in ChromaDB.

### ChromaDB Memory Store
- Uses `chromadb.PersistentClient` to persist vectors under `backend/data/chroma`
- Stores one vector per decision memory
- Embeddings are created with Gemini `models/text-embedding-004`
- The stored embedding text combines title, summary, reasoning, keywords, and partial context
- Metadata includes meeting title, date, outcome, participants, risks, and more

### Query Pipeline
- Uses `backend/query.py`
- Classifies query complexity with Gemini Flash using a JSON output prompt
- Routes complex questions to `gemini-1.5-pro`, simple questions to `gemini-1.5-flash`
- Retrieves relevant memories from ChromaDB using query embeddings
- Builds a RAG prompt with retrieved memories and generates a final answer
- Returns answer text and the source memories used

### Notes on Current Code
- `backend/config.py` defines both `MAX_TRANSCRIPT_LENGTH` and `CHUNK_SIZE`
- `backend/extraction.py` currently calls `_chunk_text(text, settings.MAX_TRANSCRIPT_LENGTH)` instead of `settings.CHUNK_SIZE`
- This means the intended smaller chunk size may not be applied during extraction

## Frontend Architecture

### Frameworks and Tools
- `Vite` — React app build and dev server
- `React 19` — UI framework
- `TypeScript` — static typing
- `Tailwind CSS` via `@tailwindcss/vite` — styling utility classes
- `lucide-react` — icon set
- `motion` — animation utilities
- `three`, `@react-three/fiber`, `@react-three/drei` — 3D brain visualization
- Browser `fetch` API — communicates with backend endpoints

### Key Frontend Files
- `src/App.tsx` — main app UI, chat interface, file upload, status handling
- `src/components/BrainGraph.tsx` — 3D floating brain network animation

### Frontend Features
- Health status display for backend connectivity and Gemini configuration
- Chat interface for natural language questions
- Suggested example queries to help onboard the user
- File upload support for documents and transcripts
- Sequential upload handling with status updates per file
- Memory list refresh and summary display
- Processing state management for user feedback
- 3D brain visualization that animates more actively when the backend is processing

### User Flow
1. User opens the React frontend on `http://localhost:3000`
2. The app checks `GET /health` and `GET /memories`
3. User uploads a document or pastes a transcript
4. Backend extracts decisions and stores them as vectorized memories
5. User asks a question and receives a grounded answer
6. The app shows which memories were used as sources

## Run and Development Commands
### Backend
- Install Python dependencies:
  - `.venv\Scripts\python.exe -m pip install -r backend\requirements.txt`
- Run backend server:
  - `.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000`

### Frontend
- Install node dependencies if needed (`npm install` or `pnpm install` depending on environment)
- Run frontend dev server:
  - `npm run dev`
- Build frontend for production:
  - `npm run build`

## Configuration
- Create a `.env` file in the project root with:
  - `GEMINI_API_KEY=your_key_here`
- The backend reads this value in `backend/config.py`

## Core Features Summary
- AI-powered decision extraction from transcripts and documents
- Automatic title inference for meetings when no title is provided
- Local persistent memory store using ChromaDB vectors
- RAG-based question answering with similarity retrieval
- Complexity-based routing between Gemini Flash and Pro models
- Document ingestion for TXT, MD, PDF, DOCX
- Frontend chat UI with real-time processing feedback and 3D visualization

## Recommended Improvement Areas
- Fix chunking logic in `backend/extraction.py` to use `settings.CHUNK_SIZE`
- Add frontend file size warnings or chunk progress feedback
- Improve prompt response validation for stricter JSON handling
- Add an explicit `/health` retry/backoff strategy in the frontend

## File Map
- `package.json` — frontend dependency and script config
- `backend/requirements.txt` — backend Python dependencies
- `backend/main.py` — API entrypoint and route definitions
- `backend/config.py` — configuration constants and environment loading
- `backend/models.py` — domain data models and validation
- `backend/extraction.py` — text chunking and Gemini extraction logic
- `backend/memory.py` — embeddings, ChromaDB storage, retrieval
- `backend/query.py` — query classification and RAG answer generation
- `backend/ingest.py` — document text extraction
- `backend/prompts.py` — Gemini prompt templates
- `src/App.tsx` — main React UI and interactions
- `src/components/BrainGraph.tsx` — interactive 3D brain visualization

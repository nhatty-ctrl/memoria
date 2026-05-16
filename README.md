# 🧠 Memoria
### Enterprise Institutional Memory — Powered by Gemini

> **Never repeat the same mistake twice.**
> Memoria extracts decisions from meetings, stores them with semantic embeddings,
> and answers natural language questions grounded in your company's real history.

---

## The Problem

Every company has meetings. Hundreds of them. And after every meeting, the real
decisions — the context, the alternatives rejected, the reasoning — disappear.

Six months later, a new employee proposes the exact thing that was tried and
rejected in 2022. Nobody knows. The mistake gets made again.

**Memoria fixes this.** It's institutional memory that actually works.

---

## How It Works

```
Meeting transcript / Document upload
          ↓
    Gemini extracts:
      - What was decided
      - WHY it was decided (most important)
      - What alternatives were rejected
      - Who drove the decision
      - What risks were flagged
          ↓
    ChromaDB stores semantic embeddings
          ↓
    Employee asks: "Has anyone proposed a mobile app before?"
          ↓
    RAG pipeline retrieves relevant past decisions
          ↓
    Gemini reasons over retrieved context → grounded answer
          ↓
    "⚠️ Yes — in Nov 2022, mobile was proposed and rejected because
     React Native had performance issues with visualization components.
     The decision was deferred to Q1 2024. Key risk noted was..."
```

---

## Architecture

```
memoria/
├── backend/
│   ├── main.py          → FastAPI routes (thin layer only)
│   ├── extraction.py    → Gemini-powered transcript → decisions
│   ├── memory.py        → ChromaDB vector storage + retrieval
│   ├── query.py         → Full RAG pipeline + model routing
│   ├── ingest.py        → PDF, TXT, DOCX file reading
│   ├── prompts.py       → All Gemini prompts (single source of truth)
│   ├── models.py        → Pydantic data models (validation + docs)
│   └── config.py        → All settings (single source of truth)
├── data/                → ChromaDB database (auto-created)
├── demo_transcripts.py  → Demo data for presentation
├── seed_demo.py         → One-click demo data loader
├── requirements.txt     → All Python dependencies
├── .env.example         → Environment variable template
└── README.md            → This file
```

---

## Gemini Usage (Track: Best Use of Gemini)

Memoria uses Gemini in **three distinct ways**, demonstrating genuine multimodel intelligence:

### 1. Intelligent Model Routing
Before answering any query, a **Flash** call classifies complexity (0.0–1.0):
- Simple lookup (≤ 0.7) → **Flash** answers directly (fast, cheap)
- Complex analysis (> 0.7) → **Pro** answers (deep reasoning)

This is deliberate engineering — not just "use the big model for everything."

### 2. Extraction (Pro / Flash based on length)
Gemini reads raw, messy human conversation and extracts structured decisions:
- What was decided
- WHY it was decided (the most valuable field)
- Alternatives rejected + reasons
- Risks mentioned
- Outcome (approved/rejected/deferred)

Uses `temperature=0.1` for accuracy (not creativity) and `response_mime_type="application/json"` for reliable parsing.

### 3. RAG Answer Generation
Gemini reasons over retrieved institutional memory to give grounded answers.
It never makes up history — it can only reference decisions that actually exist in ChromaDB.

### 4. Text Embeddings (models/text-embedding-004)
Gemini's embedding model converts decisions to 768-dimensional vectors.
Uses correct `task_type` differentiation:
- `retrieval_document` when storing memories
- `retrieval_query` when embedding a search query

---

## Quick Start

### 1. Clone and install

```bash
git clone https://github.com/your-username/memoria
cd memoria
pip install -r requirements.txt
```

### 2. Configure API key

```bash
cp .env.example .env
# Edit .env and add your Gemini API key
# Get one at: https://aistudio.google.com/apikey
```

### 3. Start the server

```bash
cd backend
uvicorn main:app --reload --port 8000
```

Server starts at `http://localhost:8000`
Interactive API docs at `http://localhost:8000/docs`

### 4. Load demo data (for presentation)

```bash
# In a second terminal, from the project root:
python seed_demo.py
```

This loads 3 years of demo meeting history. Takes ~60 seconds.

### 5. Try a query

```bash
curl -X POST http://localhost:8000/query \
  -H "Content-Type: application/json" \
  -d '{"question": "Has anyone proposed a mobile app before?"}'
```

---

## API Endpoints

| Method | Endpoint | What it does |
|--------|----------|--------------|
| `GET` | `/health` | Server status + memory count |
| `POST` | `/extract/transcript` | Extract decisions from pasted text |
| `POST` | `/extract/file` | Upload PDF/TXT/DOCX, extract decisions |
| `POST` | `/query` | Ask a question, get RAG answer |
| `GET` | `/memories` | List all stored memories |
| `GET` | `/memories/{id}` | Get one memory by ID |

Full interactive docs at `/docs` (Swagger UI).

---

## Demo Script (Hackathon Presentation)

**Setup (night before):** Run `python seed_demo.py` to load 3 years of history.

**Opening (10 seconds):**
> "Every company has meetings. Every meeting has decisions. And almost all of that
> knowledge disappears. Someone makes the same mistake that was already made two years ago.
> Memoria fixes that."

**Demo (40 seconds):**
1. Paste `TRANSCRIPT_1` (Q3 2024 Product Strategy) — show the brain processing it
2. Ask: *"Has anyone proposed a mobile app before?"*
3. Let the answer load — walk through the sources
4. Point out: **"That decision was from 2022. Different team. Two years ago. Found automatically."**

**Close (10 seconds):**
> "Gemini routes the query, retrieves the right history, and reasons over it.
> Every company on earth has this problem. None of them have this solution."

---

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Backend | FastAPI | Fast, auto-docs, Pydantic native |
| AI | Google Gemini (Flash + Pro + Embeddings) | Model routing, extraction, RAG |
| Vector DB | ChromaDB | Local, persistent, no setup |
| File parsing | PyMuPDF + python-docx | PDF + DOCX support |
| Validation | Pydantic v2 | Type safety throughout |

---

## Business Value

**Market:** Corporate knowledge management — $40B+ market

**Buyer:** Chief of Staff, Head of Operations, VP Engineering at mid-market companies

**ROI per company:**
- 1 prevented mistake saved (avg enterprise decision mistake) = $50K–$500K
- 10% reduction in redundant meeting time across a 200-person org = ~$2M/year
- New hire onboarding time reduced by ~40% (no more "tribal knowledge" gap)

**Why existing tools don't solve this:**
- Notion/Confluence: you have to manually write good docs. Nobody does.
- Meeting recorders (Otter, Fireflies): transcription only, no reasoning or retrieval
- ChatGPT Enterprise: searches files but can't reason over decision history the way Memoria does

---

*Built for Surge AI Hackathon 2026 — Track 4: Data & Intelligence*

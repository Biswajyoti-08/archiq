# 🧠 Memex — AI Research Companion

> Your AI woke up in Vegas with no memory of last night. Memex never forgets.

Memex is a persistent AI research companion powered by [Cognee](https://github.com/topoteretes/cognee)'s hybrid graph-vector memory layer. Feed it your documents, notes, and decisions — then query across all of it conversationally, with memory that survives server restarts.

---

## The problem

Every AI assistant starts fresh. You re-explain your research context every single session. Memex fixes that — it builds a living knowledge graph from everything you give it and queries relationships between concepts, not just keyword similarity.

---

## Demo sequence

```
1. Drop your research PDF → watch cognify() build the knowledge graph (30–90s)
2. Ask: "What connects my paper to the universities I'm targeting?"
3. See: graph-traversal answer with source citations
4. Click "show in graph" → nodes light up amber (TRIPLET_COMPLETION path)
5. Restart the server → ask again → memory is intact (LanceDB + Kuzu on disk)
6. Hit "🔗" → "Connect the dots" → non-obvious cross-document insights
```

---

## What makes this different from RAG

| | Plain RAG | Memex (Cognee) |
|---|---|---|
| Memory | Per-session | Persists across restarts |
| Retrieval | Vector similarity | `GRAPH_COMPLETION` — multi-hop traversal |
| Node IDs | No | `TRIPLET_COMPLETION` exposes real graph nodes |
| Cross-doc links | No | Entity-level graph linking |
| Explainability | Black box | Shows the graph nodes used to answer |

---

## Setup

### 1. Clone & configure

```bash
git clone https://github.com/yourusername/memex
cd memex
cp .env.example .env
# Edit .env — add your OPENAI_API_KEY
```

### 2. Start with Docker (recommended)

```bash
docker compose up --build
# Open http://localhost:5173
```

### 3. Manual dev setup

```bash
# Backend
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload       # :8000

# Frontend (new terminal)
cd frontend && npm install && npm run dev   # :5173
```

### 4. Seed demo data (optional but recommended)

```bash
pip install cognee[docs] python-dotenv
python scripts/seed.py
```

Ingests 5 sample documents and builds the graph. Takes 60–90 seconds. After seeding, refresh the app and ask questions immediately.

---

## Architecture

```
React UI  →  FastAPI backend  →  Cognee memory layer
                                  ├─ LanceDB  (vector embeddings)
                                  ├─ Kuzu     (knowledge graph)
                                  └─ SQLite   (relational metadata)
```

**Ingestion:** `cognee.remember(data, dataset_name)` — runs the full pipeline: normalise → chunk → embed → extract entities → build graph → improve.

**Query flow:**
1. `SearchType.GRAPH_COMPLETION` — multi-hop graph traversal + LLM answer (primary)
2. `SearchType.TRIPLET_COMPLETION` — (subject, predicate, object) triplets for node IDs
3. `SearchType.CHUNKS` — vector similarity fallback when graph returns nothing

**Persistence:** Everything stored to disk. Server restart → full memory intact.

---

## Stack

- **Backend:** Python 3.11, FastAPI, Cognee SDK (`cognee[docs]>=1.1.0`)
- **Frontend:** React 18, Vite, react-force-graph-2d, lucide-react
- **Storage:** LanceDB (vectors) + Kuzu (graph) + SQLite (metadata) — zero external services
- **Deploy:** Docker Compose

---

## Open source contribution

Also submitted PR fixing cognee issue #2529 — shallow copy bug in `index_data_points` where metadata dict mutation caused only the first `index_field` to be embedded. Two-line fix + regression test.

---

*Built for the [Cognee × WeMakeDevs Hackathon](https://www.wemakedevs.org/hackathons/cognee)*

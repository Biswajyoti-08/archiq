# 🏗️ ArchIQ — The Codebase That Never Forgets Why

> "Why did we build it this way?" — ArchIQ always knows.

ArchIQ is an AI-powered codebase memory tool built on [Cognee](https://github.com/topoteretes/cognee)'s hybrid graph-vector memory layer. Feed it your ADRs, incident reports, and decision notes. Ask anything. Get answers grounded in your codebase's actual history — with memory that survives server restarts.

---

## The problem

Every engineering team loses institutional memory. A new engineer joins and spends weeks asking the same questions:
- *Why did we choose PostgreSQL over MongoDB?*
- *What went wrong last time someone touched the auth system?*
- *Has anyone tried GraphQL before?*

The answers exist — buried in old PRs, Slack threads, and people's heads. When those people leave, the knowledge goes with them. The team repeats the same mistakes.

**ArchIQ fixes that.**

---

## Three features

### 💬 Ask ArchIQ
Conversational interface over your codebase's decision history. Powered by Cognee's `GRAPH_COMPLETION` — multi-hop graph traversal that connects decisions, incidents, and people across documents.

> *"What should I know before touching the auth system?"*
> → Surfaces the 47-minute production outage, the JWT caching fix, and the engineer who owns the middleware. Instantly.

### ⛔ Danger Zone Detector
Type any file path or component name. ArchIQ searches memory for every incident, warning, and red flag ever associated with it. Returns a danger score from 0–100.

> Scanning `auth.py` → **100/100** — surfaces a production outage, an IDOR vulnerability, and three engineer warnings before you touch a single line.

### 📄 ADR Generator
Describe a decision you're about to make. ArchIQ searches memory for related past decisions, detects conflicts, and generates a structured Architecture Decision Record with historical context already filled in.

> Proposing GraphQL → **Conflict detected** — the team already tried this, failed, and migrated back to REST. The ADR is pre-populated with that history.

---

## Demo

```
1. Ask "Why did we choose PostgreSQL over MongoDB?"
   → Full reasoning from graph memory in seconds

2. Danger Zone → scan auth.py
   → 100/100 danger score, 47-minute outage surfaced

3. ADR Generator → "switching from REST to GraphQL"
   → Conflict detected: team already tried this and failed

4. Kill the backend → restart → ask same question
   → Same answer. Memory survived. The codebase never forgets.
```

---

## What makes this different from RAG

| | Plain RAG | ArchIQ (Cognee) |
|---|---|---|
| Memory | Per-session | Persists across restarts |
| Retrieval | Vector similarity | `GRAPH_COMPLETION` — multi-hop traversal |
| Cross-doc links | No | Entity-level graph linking |
| Explainability | Black box | Graph nodes + sources shown |
| Institutional memory | Lost when people leave | Permanent |

---

## Setup

### 1. Install Cognee from source (self-hosted)

```bash
git clone https://github.com/topoteretes/cognee.git
cd cognee
pip install -e ".[docs]"
```

### 2. Clone ArchIQ and configure

```bash
git clone https://github.com/Biswajyoti-08/archiq
cd archiq
cp .env.example .env
# Edit .env — add your LLM and embedding API keys
```

### 3. Start the backend

```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

pip install fastapi "uvicorn[standard]" python-multipart python-dotenv aiofiles
pip install -e /path/to/cognee/.
uvicorn main:app --reload
```

### 4. Seed demo data

```bash
cd ..
python scripts/seed.py
```

Seeds 7 realistic codebase documents — ADRs, incident reports, architectural decisions. Takes 60–90 seconds.

### 5. Start the frontend

```bash
cd frontend
npm install
npm run dev
# Open http://localhost:5173
```

---

## Architecture

```
React UI (3 tabs)
  ├── 💬 Ask ArchIQ     →  POST /api/chat
  ├── ⛔ Danger Zone    →  POST /api/danger
  └── 📄 ADR Generator  →  POST /api/adr

FastAPI Backend
  └── Cognee memory layer
        ├── LanceDB   (vector embeddings)
        ├── Kuzu      (knowledge graph)
        └── SQLite    (relational metadata)
```

**Ingestion:** `cognee.remember(data, dataset_name)` — normalise → chunk → embed → extract entities → build graph → improve. All in one call.

**Query flow:**
1. `cognee.recall()` with `session_id` — graph traversal + session memory (primary)
2. `SearchType.CHUNKS` — vector similarity fallback with real node IDs

**Persistence:** LanceDB + Kuzu stored on disk. Server restart → full memory intact.

---

## .env configuration

```env
LLM_PROVIDER="custom"
LLM_MODEL="groq/llama-3.3-70b-versatile"
LLM_API_KEY="your-groq-key"
LLM_ENDPOINT="https://api.groq.com/openai/v1"

EMBEDDING_PROVIDER="custom"
EMBEDDING_MODEL="cohere/embed-english-light-v3.0"
EMBEDDING_API_KEY="your-cohere-key"
EMBEDDING_DIMENSIONS=384

COGNEE_SKIP_CONNECTION_TEST=true
ENABLE_BACKEND_ACCESS_CONTROL=false

DATA_ROOT_DIRECTORY="C:/absolute/path/to/archiq/.cognee_data"
SYSTEM_ROOT_DIRECTORY="C:/absolute/path/to/archiq/.cognee_system"

CORS_ORIGINS="http://localhost:5173"
TRIPLET_EMBEDDING=true
```

---

## Stack

- **Backend:** Python 3.13, FastAPI, Cognee SDK (self-hosted v1.2.2)
- **Frontend:** React 18, Vite, react-force-graph-2d, lucide-react
- **LLM:** Groq (llama-3.3-70b-versatile) — free tier
- **Embeddings:** Cohere (embed-english-light-v3.0) — free tier
- **Storage:** LanceDB + Kuzu + SQLite — zero external services, fully local

---

## Cognee API usage

ArchIQ uses the full Cognee v1.0 memory lifecycle:

- `cognee.remember(data, dataset_name)` — ingestion with graph building + auto-improve
- `cognee.recall(query, datasets, session_id)` — retrieval with session memory
- `cognee.forget(dataset)` — selective memory removal
- `SearchType.GRAPH_COMPLETION` — multi-hop graph traversal
- `SearchType.CHUNKS` — vector similarity search with node IDs

---

*Built for the [Cognee × WeMakeDevs Hackathon](https://www.wemakedevs.org/hackathons/cognee)*

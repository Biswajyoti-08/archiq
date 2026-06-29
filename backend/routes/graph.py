"""
GET /api/graph/nodes — D3-compatible graph data for ArchIQ codebase memory
"""
import cognee
from cognee.modules.search.types import SearchType
from fastapi import APIRouter
from typing import Any

router = APIRouter()
DATASET = "codebase"

TYPE_COLORS = {
    "DocumentChunk": "#7F77DD",
    "TextSummary":   "#1D9E75",
}

def _color(t: str) -> str:
    return TYPE_COLORS.get(t, "#888780")


def _item_text(obj: Any) -> str:
    if isinstance(obj, str):
        return obj
    if isinstance(obj, dict):
        return obj.get("text", "")
    return getattr(obj, "text", None) or ""


def _id_of(obj: Any) -> str | None:
    if isinstance(obj, dict):
        return obj.get("id")
    direct = getattr(obj, "id", None)
    if direct:
        return str(direct)
    raw = getattr(obj, "raw", None)
    if isinstance(raw, dict):
        return raw.get("id")
    return None


def _words(text: str) -> set[str]:
    return {w.lower() for w in text.split() if len(w) > 4}


@router.get("/nodes")
async def get_graph_nodes():
    nodes: list[dict] = []
    edges: list[dict] = []
    seen: set[str] = set()
    chunk_words:   dict[str, set[str]] = {}
    summary_words: dict[str, set[str]] = {}

    # CHUNKS → nodes
    try:
        chunks = await cognee.recall(
            query_text="architecture decisions incidents performance database auth",
            query_type=SearchType.CHUNKS,
            datasets=[DATASET],
            top_k=30,
        )
        for c in (chunks or []):
            text = _item_text(c)
            nid  = _id_of(c) or str(id(c))
            if nid not in seen and text.strip():
                seen.add(nid)
                nodes.append({
                    "id":    nid,
                    "label": text[:50],
                    "type":  "DocumentChunk",
                    "desc":  text[:200],
                    "color": _color("DocumentChunk"),
                })
                chunk_words[nid] = _words(text)
    except Exception as e:
        print(f"[graph] CHUNKS failed: {e}")

    # SUMMARIES → nodes
    try:
        summaries = await cognee.recall(
            query_text="architecture decisions incidents performance database auth",
            query_type=SearchType.SUMMARIES,
            datasets=[DATASET],
            top_k=10,
        )
        for s in (summaries or []):
            text = _item_text(s)
            nid  = _id_of(s) or str(id(s))
            if nid not in seen and text.strip():
                seen.add(nid)
                nodes.append({
                    "id":    nid,
                    "label": text[:50],
                    "type":  "TextSummary",
                    "desc":  text[:200],
                    "color": _color("TextSummary"),
                })
                summary_words[nid] = _words(text)
    except Exception as e:
        print(f"[graph] SUMMARIES failed (non-fatal): {e}")

    # Edges via vocabulary overlap
    for s_id, s_words in summary_words.items():
        for c_id, c_words in chunk_words.items():
            if len(s_words & c_words) >= 3:
                edges.append({"source": s_id, "target": c_id, "relation": "summarises"})

    ids = list(chunk_words.keys())
    for i in range(len(ids)):
        for j in range(i + 1, len(ids)):
            a, b = ids[i], ids[j]
            if len(chunk_words[a] & chunk_words[b]) >= 5:
                edges.append({"source": a, "target": b, "relation": "related"})

    return {"nodes": nodes, "edges": edges}

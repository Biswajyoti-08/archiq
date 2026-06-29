"""
POST /api/chat                  — query codebase memory, get a grounded answer
POST /api/chat/connect-the-dots — surface cross-cutting patterns in decisions
"""
import uuid
from typing import Any

import cognee
from cognee.modules.search.types import SearchType
from fastapi import APIRouter, BackgroundTasks
from pydantic import BaseModel

router = APIRouter()
DATASET = "codebase"


class ChatRequest(BaseModel):
    query: str
    session_id: str | None = None


class Source(BaseModel):
    text: str
    node_ids: list[str] = []


class ChatResponse(BaseModel):
    answer: str
    session_id: str
    sources: list[Source]
    retrieval_method: str
    used_node_ids: list[str]


def _item_text(r: Any) -> str:
    if isinstance(r, str):
        return r
    if isinstance(r, dict):
        return r.get("text", "")
    return getattr(r, "text", None) or str(r)


def _id_of(obj: Any) -> str | None:
    """
    Extract chunk/node UUID from a recall() result item.
    Empirically verified: real id lives at obj.raw["id"] for SearchResultItem.
    """
    if isinstance(obj, dict):
        return obj.get("id")
    direct = getattr(obj, "id", None)
    if direct:
        return str(direct)
    raw = getattr(obj, "raw", None)
    if isinstance(raw, dict):
        return raw.get("id")
    return None


def _extract_answer(raw: list[Any]) -> tuple[str, list[Source]]:
    texts = [t for t in (_item_text(r) for r in (raw or [])) if t and t.strip()]
    if not texts:
        return "", []
    return texts[0], [Source(text=t[:300]) for t in texts]


def _extract_chunks(raw: list[Any]) -> tuple[str, list[Source], list[str]]:
    sources, node_ids = [], []
    for item in (raw or []):
        text = _item_text(item)
        nid  = _id_of(item)
        if text and text.strip():
            sources.append(Source(text=text[:300], node_ids=[str(nid)] if nid else []))
            if nid:
                node_ids.append(str(nid))
    answer = "\n\n".join(s.text for s in sources[:3]) if sources else ""
    return answer, sources, node_ids


@router.post("", response_model=ChatResponse)
async def chat(body: ChatRequest, background_tasks: BackgroundTasks):
    session_id = body.session_id or str(uuid.uuid4())
    answer, sources, used_node_ids = "", [], []
    retrieval_method = "none"

    # Primary: graph recall with session memory
    try:
        results = await cognee.recall(
            query_text=body.query,
            datasets=[DATASET],
            session_id=session_id,
        )
        if results:
            answer, sources = _extract_answer(results)
            if answer:
                retrieval_method = "graph"
    except Exception as e:
        print(f"[chat] recall() failed: {e}")

    # Fallback: CHUNKS vector search + real node IDs
    if not answer:
        try:
            results = await cognee.recall(
                query_text=body.query,
                query_type=SearchType.CHUNKS,
                datasets=[DATASET],
            )
            if results:
                answer, sources, used_node_ids = _extract_chunks(results)
                if answer:
                    retrieval_method = "chunks"
        except Exception as e:
            print(f"[chat] CHUNKS recall failed: {e}")

    # Write exchange to session memory (background, non-blocking)
    if answer and retrieval_method == "graph":
        async def _persist_session():
            try:
                await cognee.remember(
                    f"Q: {body.query}\nA: {answer}",
                    session_id=session_id,
                )
            except Exception as e:
                print(f"[chat] session persist failed (non-fatal): {e}")
        background_tasks.add_task(_persist_session)

    if not answer:
        answer = (
            "I don't have enough codebase memory to answer that yet. "
            "Try adding ADRs, incident reports, or decision notes via the sidebar."
        )

    return ChatResponse(
        answer=answer,
        session_id=session_id,
        sources=sources,
        retrieval_method=retrieval_method,
        used_node_ids=used_node_ids,
    )


@router.post("/connect-the-dots")
async def connect_dots():
    """Surface cross-cutting patterns across codebase decisions via GRAPH_COMPLETION."""
    query = (
        "What are the most interesting cross-cutting patterns, repeated mistakes, "
        "and non-obvious connections across all the architectural decisions, "
        "incidents, and technical choices in this codebase's history?"
    )
    try:
        results = await cognee.recall(
            query_text=query,
            query_type=SearchType.GRAPH_COMPLETION,
            datasets=[DATASET],
        )
        answer, sources = _extract_answer(results)

        node_ids: list[str] = []
        try:
            chunks = await cognee.recall(
                query_text=query,
                query_type=SearchType.CHUNKS,
                datasets=[DATASET],
                top_k=10,
            )
            _, _, node_ids = _extract_chunks(chunks)
        except Exception:
            pass

        return {
            "answer": answer or "Add more ADRs and incident reports to surface patterns!",
            "sources": [s.model_dump() for s in sources],
            "used_node_ids": node_ids,
        }
    except Exception as e:
        return {"answer": f"Graph analysis error: {e}", "sources": [], "used_node_ids": []}

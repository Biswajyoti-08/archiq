"""
POST /api/danger  — Danger Zone Detector
Scan a file path or component name. ArchIQ searches memory for every
incident, warning, and red flag associated with it.
Returns a danger score + list of findings.
"""
from typing import Any
import cognee
from cognee.modules.search.types import SearchType
from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()
DATASET = "codebase"

# Keywords that indicate danger in memory results
DANGER_KEYWORDS = [
    "outage", "incident", "bug", "vulnerability", "security", "failed",
    "mistake", "problem", "issue", "broken", "crash", "down", "error",
    "warning", "careful", "dangerous", "deprecated", "do not", "don't",
    "never", "avoid", "risk", "critical", "severe", "urgent", "idor",
    "regression", "rewritten", "replaced", "abandoned", "removed",
]


def _item_text(r: Any) -> str:
    if isinstance(r, str):
        return r
    if isinstance(r, dict):
        return r.get("text", "")
    return getattr(r, "text", None) or str(r)


def _danger_score(texts: list[str]) -> int:
    """Score 0-100 based on danger keyword density across all findings."""
    if not texts:
        return 0
    combined = " ".join(texts).lower()
    hits = sum(1 for kw in DANGER_KEYWORDS if kw in combined)
    # Scale: 0 hits = 0, 5+ hits = 80+, 10+ hits = 100
    score = min(100, int((hits / max(len(texts), 1)) * 25 + hits * 8))
    return score


class DangerRequest(BaseModel):
    component: str   # e.g. "auth.py", "notification_service", "JWT"


@router.post("")
async def danger_scan(body: DangerRequest):
    """
    Search codebase memory for everything associated with this component.
    Returns danger score (0-100) and list of relevant findings.
    """
    query = (
        f"What incidents, bugs, warnings, security issues, outages, mistakes, "
        f"and cautionary notes exist about {body.component} in our codebase history?"
    )

    findings: list[str] = []
    node_ids: list[str] = []

    # Graph recall first — surfaces incident/decision context
    try:
        results = await cognee.recall(
            query_text=query,
            datasets=[DATASET],
        )
        for r in (results or []):
            text = _item_text(r)
            if text and text.strip():
                findings.append(text)
    except Exception as e:
        print(f"[danger] graph recall failed: {e}")

    # CHUNKS for additional coverage + node IDs
    try:
        chunks = await cognee.recall(
            query_text=f"{body.component} incident bug warning security issue outage",
            query_type=SearchType.CHUNKS,
            datasets=[DATASET],
            top_k=10,
        )
        for c in (chunks or []):
            text = _item_text(c)
            raw = getattr(c, "raw", None)
            nid = raw.get("id") if isinstance(raw, dict) else None
            if text and text.strip() and text not in findings:
                findings.append(text)
            if nid:
                node_ids.append(str(nid))
    except Exception as e:
        print(f"[danger] CHUNKS failed: {e}")

    score = _danger_score(findings)

    # Determine danger level label
    if score >= 70:
        level = "critical"
        label = "⛔ Danger Zone"
        color = "#E24B4A"
    elif score >= 40:
        level = "warning"
        label = "⚠️ Proceed with Caution"
        color = "#EF9F27"
    elif score >= 10:
        level = "low"
        label = "🟡 Minor History"
        color = "#EF9F27"
    else:
        level = "safe"
        label = "✅ No Known Issues"
        color = "#1D9E75"

    return {
        "component": body.component,
        "score": score,
        "level": level,
        "label": label,
        "color": color,
        "findings": findings[:5],   # top 5 findings
        "used_node_ids": node_ids,
    }

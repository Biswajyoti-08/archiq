"""
In-memory job state store for background ingestion tasks.
status: "processing" | "ready" | "error"
"""
from typing import Dict, Any

_jobs: Dict[str, Dict[str, Any]] = {}


def create_job(job_id: str) -> None:
    _jobs[job_id] = {"status": "processing", "message": "Building knowledge graph…"}


def set_ready(job_id: str) -> None:
    _jobs[job_id] = {"status": "ready", "message": "Memory updated."}


def set_error(job_id: str, detail: str) -> None:
    _jobs[job_id] = {"status": "error", "message": detail}


def get_job(job_id: str) -> Dict[str, Any] | None:
    return _jobs.get(job_id)

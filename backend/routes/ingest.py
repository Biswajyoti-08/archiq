"""
POST /api/ingest/text    — ingest plain text (ADRs, decisions, incident reports)
POST /api/ingest/url     — ingest a public URL
POST /api/ingest/file    — ingest an uploaded file
GET  /api/ingest/status/{job_id} — poll job progress
"""
import uuid
import tempfile
import os
from pathlib import Path

import cognee
from fastapi import APIRouter, BackgroundTasks, UploadFile, File, HTTPException
from pydantic import BaseModel

from job_store import create_job, set_ready, set_error, get_job

router = APIRouter()
DATASET = "codebase"


async def _ingest(job_id: str, data: str, cleanup_path: str | None = None):
    try:
        await cognee.remember(data, dataset_name=DATASET)
        set_ready(job_id)
    except Exception as e:
        set_error(job_id, str(e))
    finally:
        if cleanup_path and os.path.exists(cleanup_path):
            try:
                os.unlink(cleanup_path)
            except OSError:
                pass


class TextIngestRequest(BaseModel):
    text: str


@router.post("/text")
async def ingest_text(body: TextIngestRequest, background_tasks: BackgroundTasks):
    job_id = str(uuid.uuid4())
    create_job(job_id)
    background_tasks.add_task(_ingest, job_id, body.text)
    return {"job_id": job_id, "status": "processing"}


class UrlIngestRequest(BaseModel):
    url: str


@router.post("/url")
async def ingest_url(body: UrlIngestRequest, background_tasks: BackgroundTasks):
    job_id = str(uuid.uuid4())
    create_job(job_id)
    background_tasks.add_task(_ingest, job_id, body.url)
    return {"job_id": job_id, "status": "processing"}


@router.post("/file")
async def ingest_file(background_tasks: BackgroundTasks, file: UploadFile = File(...)):
    suffix = Path(file.filename or "upload").suffix or ".txt"
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=suffix)
    try:
        tmp.write(await file.read())
        tmp.flush()
        tmp_path = tmp.name
    finally:
        tmp.close()

    job_id = str(uuid.uuid4())
    create_job(job_id)
    background_tasks.add_task(_ingest, job_id, tmp_path, cleanup_path=tmp_path)
    return {"job_id": job_id, "status": "processing", "filename": file.filename}


@router.get("/status/{job_id}")
async def ingest_status(job_id: str):
    job = get_job(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    return {"job_id": job_id, **job}

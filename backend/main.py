import os
from contextlib import asynccontextmanager
from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import cognee

from routes.ingest import router as ingest_router
from routes.chat import router as chat_router
from routes.graph import router as graph_router
from routes.datasets import router as datasets_router
from routes.danger import router as danger_router
from routes.adr import router as adr_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    data_dir   = os.getenv("DATA_ROOT_DIRECTORY",   "C:/Users/mohap/Desktop/ArchIQ/.cognee_data")
    system_dir = os.getenv("SYSTEM_ROOT_DIRECTORY", "C:/Users/mohap/Desktop/ArchIQ/.cognee_system")
    cognee.config.data_root_directory(data_dir)
    cognee.config.system_root_directory(system_dir)
    yield


app = FastAPI(
    title="ArchIQ API",
    description="The codebase that never forgets why — powered by Cognee",
    version="1.0.0",
    lifespan=lifespan,
)

origins = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ingest_router,  prefix="/api/ingest",   tags=["Ingestion"])
app.include_router(chat_router,    prefix="/api/chat",     tags=["Chat"])
app.include_router(graph_router,   prefix="/api/graph",    tags=["Graph"])
app.include_router(datasets_router, prefix="/api/datasets", tags=["Datasets"])
app.include_router(danger_router,  prefix="/api/danger",   tags=["Danger Zone"])
app.include_router(adr_router,     prefix="/api/adr",      tags=["ADR Generator"])


@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "archiq"}

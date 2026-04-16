"""JAA — ML Job Management Platform — FastAPI application."""
import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import create_tables
from app.routers.machines import router as machines_router
from app.routers.experiments import router as experiments_router
from app.routers.jobs import router as jobs_router
from app.routers.metrics import router as metrics_router
from app.routers.frameworks import router as frameworks_router
from app.ws.router import ws_router

logging.basicConfig(level=logging.INFO, format="%(levelname)s | %(name)s | %(message)s")
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    await create_tables()
    logger.info("Database tables ready")
    yield
    # Shutdown
    from app.services import ssh_pool
    await ssh_pool.close_all()
    logger.info("SSH connections closed")


app = FastAPI(
    title="JAA — ML Job Manager",
    description="Train and evaluate ML models on remote machines. Framework-agnostic.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# REST routes
API_PREFIX = "/api/v1"
app.include_router(machines_router, prefix=API_PREFIX)
app.include_router(experiments_router, prefix=API_PREFIX)
app.include_router(jobs_router, prefix=API_PREFIX)
app.include_router(metrics_router, prefix=API_PREFIX)
app.include_router(frameworks_router, prefix=API_PREFIX)

# WebSocket (no prefix — browsers connect to /ws/{client_id})
app.include_router(ws_router)


@app.get("/health")
async def health():
    return {"status": "ok", "version": "0.1.0"}

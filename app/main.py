import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from starlette.middleware.sessions import SessionMiddleware

from .routers import auth, chat, cursos, documentos, estadisticas, usuarios

logger = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Crear tablas SQLite automáticamente en desarrollo
    from .db import engine, Base
    from . import models  # noqa: F401 — registra todos los modelos
    if os.environ.get("DATABASE_URL", "").startswith("sqlite") or not os.environ.get("DATABASE_URL"):
        Base.metadata.create_all(bind=engine)
        logger.info("Tablas SQLite creadas/verificadas")
    logger.info("CapacitaIA iniciada ✅")
    yield
    logger.info("CapacitaIA detenida")


app = FastAPI(title="CapacitaIA", version="0.2.0", lifespan=lifespan)
app.include_router(auth.router)
app.include_router(usuarios.router)
app.include_router(documentos.router)
app.include_router(cursos.router)
app.include_router(chat.router)
app.include_router(estadisticas.router)

app.add_middleware(
    SessionMiddleware,
    secret_key=os.environ.get("SECRET_KEY", "dev-solo-cambiar-en-produccion"),
    session_cookie="sesion_capacitaia",
    max_age=60 * 60 * 12,
    same_site="lax",
    https_only=os.environ.get("HTTPS_ONLY") == "1",
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "version": "0.2.0"}


app.mount("/", StaticFiles(directory=Path(__file__).parent / "static", html=True), name="web")

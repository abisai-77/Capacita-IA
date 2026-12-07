import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.sessions import SessionMiddleware

from .routers import auth, chat, cursos, documentos, estadisticas, usuarios

logger = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Crear tablas SQLite automáticamente en desarrollo
    from .db import engine, Base
    from . import models  # noqa: F401 — registra todos los modelos
    try:
        Base.metadata.create_all(bind=engine)
        db_type = "MySQL" if os.environ.get("DATABASE_URL", "").startswith("mysql") else "SQLite"
        logger.info(f"Tablas {db_type} creadas/verificadas")
    except Exception as exc:
        logger.warning(f"MySQL no disponible ({exc}), usando SQLite de respaldo")
        from sqlalchemy import create_engine as _ce
        from sqlalchemy.orm import sessionmaker as _sm
        import app.db as _db
        _db.DATABASE_URL = "sqlite:///./capacitaia.db"
        _db.engine = _ce(_db.DATABASE_URL, connect_args={"check_same_thread": False})
        _db.SessionLocal = _sm(bind=_db.engine, expire_on_commit=False)
        Base.metadata.create_all(bind=_db.engine)
        logger.info("Tablas SQLite creadas/verificadas (respaldo)")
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


@app.exception_handler(RequestValidationError)
async def errores_legibles(request: Request, exc: RequestValidationError) -> JSONResponse:
    """Convierte los errores de Pydantic en un texto plano legible para el frontend."""
    mensajes = []
    for err in exc.errors():
        msg = err.get("msg", "").removeprefix("Value error, ")
        if msg and msg not in mensajes:
            mensajes.append(msg)
    return JSONResponse(status_code=422, content={"detail": "; ".join(mensajes) or "Datos inválidos"})


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "version": "0.2.0"}


@app.middleware("http")
async def sin_cache_estaticos(request: Request, call_next):
    """Evita que el navegador cachee agresivamente JS/CSS sin Cache-Control explícito."""
    response = await call_next(request)
    if request.url.path.startswith(("/js/", "/css/")):
        response.headers["Cache-Control"] = "no-cache"
    return response


app.mount("/", StaticFiles(directory=Path(__file__).parent / "static", html=True), name="web")

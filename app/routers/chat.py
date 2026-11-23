from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends

from ..db_mongo import get_mongo_db
from ..repository_sql import SqlRepository, get_repo
from ..schemas import PreguntaIn, RespuestaOut
from ..security import Usuario, usuario_actual
from ..services.buscador import responder

router = APIRouter(prefix="/api/chat", tags=["Chat"], dependencies=[Depends(usuario_actual)])

Repo = Annotated[SqlRepository, Depends(get_repo)]


def _col_docs():
    return get_mongo_db()["documentos"]


def _col_chat():
    return get_mongo_db()["mensajes_chat"]


@router.post("", response_model=RespuestaOut)
def preguntar(data: PreguntaIn, repo: Repo, usuario: Usuario) -> RespuestaOut:
    contenidos = [
        (d.get("nombre", "documento"), d.get("contenido", ""))
        for d in _col_docs().find({}, {"nombre": 1, "contenido": 1})
    ]
    respuesta = responder(data.pregunta, contenidos)

    _col_chat().insert_one(
        {
            "usuario_id": usuario.id,
            "pregunta": data.pregunta,
            "respuesta": respuesta,
            "creado_en": datetime.now(timezone.utc),
        }
    )
    repo.registrar_actividad("💬", f"Pregunta: '{data.pregunta[:50]}'", usuario.id)
    return RespuestaOut(respuesta=respuesta)


@router.get("/historial")
def historial_chat(usuario: Usuario, limit: int = 20) -> list[dict]:
    mensajes = list(
        _col_chat()
        .find({"usuario_id": usuario.id}, {"_id": 0})
        .sort("creado_en", -1)
        .limit(limit)
    )
    return mensajes

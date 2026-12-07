from datetime import datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends

from ..db_mongo import get_mongo_db
from ..repository_sql import SqlRepository, get_repo
from ..security import Usuario

router = APIRouter(prefix="/api/estadisticas", tags=["Estadísticas"])

Repo = Annotated[SqlRepository, Depends(get_repo)]

DIAS_SEMANA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"]


@router.get("")
def estadisticas(repo: Repo, usuario: Usuario) -> dict:
    inicio_mes = datetime.utcnow().replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    docs_col = get_mongo_db()["documentos"]
    chat_col = get_mongo_db()["mensajes_chat"]
    documentos = docs_col.count_documents({})
    preguntas_mes = chat_col.count_documents({"creado_en": {"$gte": inicio_mes}})

    uso = repo.uso_por_dia(7)
    hoy = datetime.utcnow().date()
    uso_semana = []
    for i in range(6, -1, -1):
        fecha = hoy - timedelta(days=i)
        uso_semana.append({"dia": DIAS_SEMANA[fecha.weekday()], "valor": uso.get(fecha.isoformat(), 0)})

    return {
        "usuarios": repo.total_usuarios(),
        "cursos": repo.total_cursos(),
        "aprobados": repo.total_evaluaciones_aprobadas(),
        "documentos": documentos,
        "preguntas_mes": preguntas_mes,
        "evaluaciones_mes": repo.total_evaluaciones(inicio_mes),
        "cursos_mas_consultados": repo.cursos_mas_consultados(4),
        "uso_semana": uso_semana,
        "actividad": [
            {"icono": a.icono, "texto": a.texto, "fecha": a.creada.isoformat()}
            for a in repo.actividad_reciente(10)
        ],
    }

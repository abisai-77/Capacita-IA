from typing import Annotated

from fastapi import APIRouter, Depends

from ..repository_sql import SqlRepository, get_repo
from ..security import Usuario

router = APIRouter(prefix="/api/estadisticas", tags=["Estadísticas"])

Repo = Annotated[SqlRepository, Depends(get_repo)]


@router.get("")
def estadisticas(repo: Repo, usuario: Usuario) -> dict:
    return {
        "usuarios": repo.total_usuarios(),
        "cursos": repo.total_cursos(),
        "aprobados": repo.total_evaluaciones_aprobadas(),
        "actividad": [
            {"icono": a.icono, "texto": a.texto, "fecha": a.creada.isoformat()}
            for a in repo.actividad_reciente(10)
        ],
    }

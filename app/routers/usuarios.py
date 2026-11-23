from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException

from ..repository_sql import SqlRepository, get_repo
from ..schemas import UsuarioOut
from ..security import Usuario, usuario_actual

router = APIRouter(prefix="/api/usuarios", tags=["Usuarios"], dependencies=[Depends(usuario_actual)])

Repo = Annotated[SqlRepository, Depends(get_repo)]


@router.get("", response_model=list[UsuarioOut])
def listar_usuarios(repo: Repo, usuario: Usuario) -> list[UsuarioOut]:
    if usuario.rol != "admin":
        raise HTTPException(status_code=403, detail="Solo administradores")
    return [UsuarioOut.model_validate(u) for u in repo.listar_usuarios()]


@router.get("/yo", response_model=UsuarioOut)
def perfil_propio(usuario: Usuario) -> UsuarioOut:
    return usuario


@router.get("/progreso")
def mi_progreso(repo: Repo, usuario: Usuario) -> list[dict]:
    return repo.progreso_usuario(usuario.id)


@router.get("/evaluaciones")
def mis_evaluaciones(repo: Repo, usuario: Usuario):
    return repo.evaluaciones_usuario(usuario.id)

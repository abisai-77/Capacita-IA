from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError

from ..password_policy import validar_password
from ..repository_sql import SqlRepository, get_repo
from ..schemas import CambiarPasswordIn, CrearUsuarioIn, PerfilUpdateIn, UsuarioOut
from ..security import Usuario, hashear, usuario_actual, verificar

router = APIRouter(prefix="/api/usuarios", tags=["Usuarios"], dependencies=[Depends(usuario_actual)])

Repo = Annotated[SqlRepository, Depends(get_repo)]


@router.get("", response_model=list[UsuarioOut])
def listar_usuarios(repo: Repo, usuario: Usuario) -> list[UsuarioOut]:
    if usuario.rol != "admin":
        raise HTTPException(status_code=403, detail="Solo administradores")
    return [UsuarioOut.model_validate(u) for u in repo.listar_usuarios()]


@router.post("", response_model=UsuarioOut, status_code=201)
def crear_usuario(data: CrearUsuarioIn, repo: Repo, usuario: Usuario) -> UsuarioOut:
    """Solo un administrador puede dar de alta cuentas (de empleado o de admin)."""
    if usuario.rol != "admin":
        raise HTTPException(status_code=403, detail="Solo administradores")
    if repo.obtener_por_username(data.username) is not None:
        raise HTTPException(status_code=409, detail="El nombre de usuario ya existe")
    nuevo = repo.crear_usuario(
        username=data.username,
        nombre=data.nombre,
        email=data.email,
        area=data.area,
        password_hash=hashear(data.password),
        rol=data.rol,
    )
    return UsuarioOut.model_validate(nuevo)


@router.get("/yo", response_model=UsuarioOut)
def perfil_propio(usuario: Usuario) -> UsuarioOut:
    return usuario


@router.patch("/yo/actualizar", response_model=UsuarioOut)
def actualizar_perfil(data: PerfilUpdateIn, repo: Repo, usuario: Usuario) -> UsuarioOut:
    try:
        actualizado = repo.actualizar_perfil(usuario.id, data.nombre, data.email, data.area)
    except IntegrityError:
        repo._s.rollback()
        raise HTTPException(status_code=409, detail="Ese correo ya está en uso")
    return UsuarioOut.model_validate(actualizado)


@router.patch("/yo/password")
def cambiar_password(data: CambiarPasswordIn, repo: Repo, usuario: Usuario) -> dict:
    completo = repo.obtener_usuario(usuario.id)
    if not verificar(data.actual, completo.password_hash):
        raise HTTPException(status_code=400, detail="Contraseña actual incorrecta")
    errores = validar_password(data.nueva, usuario.username, usuario.email)
    if errores:
        raise HTTPException(status_code=422, detail="; ".join(errores))
    repo.cambiar_password(usuario.id, hashear(data.nueva))
    return {"ok": True}


@router.get("/progreso")
def mi_progreso(repo: Repo, usuario: Usuario) -> list[dict]:
    return repo.progreso_usuario(usuario.id)


@router.get("/evaluaciones")
def mis_evaluaciones(repo: Repo, usuario: Usuario):
    return repo.evaluaciones_usuario(usuario.id)


@router.delete("/{uid}")
def eliminar_usuario(uid: int, repo: Repo, usuario: Usuario):
    if usuario.rol != "admin":
        raise HTTPException(status_code=403, detail="Solo administradores")
    if uid == usuario.id:
        raise HTTPException(status_code=400, detail="No puedes eliminarte a ti mismo")
    ok = repo.eliminar_usuario(uid)
    if not ok:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    return {"ok": True}

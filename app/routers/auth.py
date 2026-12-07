from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status

from ..password_policy import validar_password
from ..repository_sql import SqlRepository, get_repo
from ..schemas import LoginIn, RecuperarPasswordIn, RegistroIn, UsuarioOut
from ..security import Usuario, hashear, verificar

router = APIRouter(prefix="/api/auth", tags=["Autenticación"])

Repo = Annotated[SqlRepository, Depends(get_repo)]


@router.post("/login", response_model=UsuarioOut)
def iniciar_sesion(data: LoginIn, request: Request, repo: Repo) -> UsuarioOut:
    usuario = repo.obtener_por_username(data.username)
    if usuario is None or not verificar(data.password, usuario.password_hash):
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos")
    if not usuario.activo:
        raise HTTPException(status_code=403, detail="Cuenta desactivada")
    request.session.clear()
    request.session["usuario_id"] = usuario.id
    return UsuarioOut.model_validate(usuario)


@router.post("/registro", response_model=UsuarioOut, status_code=status.HTTP_201_CREATED)
def registrarse(data: RegistroIn, request: Request, repo: Repo) -> UsuarioOut:
    if repo.obtener_por_username(data.username) is not None:
        raise HTTPException(status_code=409, detail="El nombre de usuario ya existe")
    usuario = repo.crear_usuario(
        username=data.username,
        nombre=data.nombre,
        email=data.email,
        area=data.area,
        password_hash=hashear(data.password),
        rol=data.rol,
    )
    request.session.clear()
    request.session["usuario_id"] = usuario.id
    return UsuarioOut.model_validate(usuario)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def cerrar_sesion(request: Request) -> Response:
    request.session.clear()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/cambiar-password", status_code=status.HTTP_204_NO_CONTENT)
def cambiar_password_publico(data: RecuperarPasswordIn, repo: Repo) -> Response:
    """Permite cambiar la contraseña desde la pantalla de login, sin sesión activa,
    verificando la contraseña actual (no es un "olvidé mi contraseña" por correo)."""
    usuario = repo.obtener_por_username(data.username)
    if usuario is None or not verificar(data.actual, usuario.password_hash):
        raise HTTPException(status_code=401, detail="Usuario o contraseña actual incorrectos")
    errores = validar_password(data.nueva, usuario.username, usuario.email)
    if errores:
        raise HTTPException(status_code=422, detail="; ".join(errores))
    repo.cambiar_password(usuario.id, hashear(data.nueva))
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/yo", response_model=UsuarioOut)
def quien_soy(usuario: Usuario) -> UsuarioOut:
    return usuario

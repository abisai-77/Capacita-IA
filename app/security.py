import hashlib
import hmac
import secrets
from typing import Annotated

from fastapi import Depends, HTTPException, Request

from .repository_sql import SqlRepository, get_repo
from .schemas import UsuarioOut

ITERACIONES = 240_000


def hashear(password: str) -> str:
    sal = secrets.token_bytes(16)
    resumen = hashlib.pbkdf2_hmac("sha256", password.encode(), sal, ITERACIONES)
    return f"{ITERACIONES}${sal.hex()}${resumen.hex()}"


def verificar(password: str, guardado: str) -> bool:
    try:
        iteraciones, sal, resumen = guardado.split("$")
        calculado = hashlib.pbkdf2_hmac(
            "sha256", password.encode(), bytes.fromhex(sal), int(iteraciones)
        )
    except ValueError:
        return False
    return hmac.compare_digest(calculado, bytes.fromhex(resumen))


Repo = Annotated[SqlRepository, Depends(get_repo)]


def usuario_actual(request: Request, repo: Repo) -> UsuarioOut:
    usuario_id = request.session.get("usuario_id")
    usuario = repo.obtener_usuario(usuario_id) if usuario_id else None
    if usuario is None:
        raise HTTPException(status_code=401, detail="Inicia sesión para continuar")
    return usuario


Usuario = Annotated[UsuarioOut, Depends(usuario_actual)]

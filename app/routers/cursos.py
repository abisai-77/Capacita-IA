from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from ..repository_sql import SqlRepository, get_repo
from ..schemas import CursoDetalle, CursoIn, CursoOut, ProgresoOut
from ..security import Usuario, usuario_actual
from ..services.generador import generar_modulos

router = APIRouter(prefix="/api/cursos", tags=["Cursos"], dependencies=[Depends(usuario_actual)])

Repo = Annotated[SqlRepository, Depends(get_repo)]


@router.get("", response_model=list[CursoOut])
def listar_cursos(
    repo: Repo,
    usuario: Usuario,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
    todos: bool = False,
) -> list[CursoOut]:
    if todos and usuario.rol == "admin":
        return repo.listar_todos_cursos(limit, offset)
    return repo.listar_cursos(usuario.id, limit, offset)


@router.post("", response_model=CursoOut, status_code=status.HTTP_201_CREATED)
def crear_curso(data: CursoIn, repo: Repo, usuario: Usuario) -> CursoOut:
    if usuario.rol != "admin":
        raise HTTPException(status_code=403, detail="Solo administradores")
    # Contenido desde MongoDB si se proporcionó doc_id, sino texto genérico
    texto = ""
    if data.documento_mongo_id:
        from ..db_mongo import get_mongo_db
        from bson import ObjectId
        doc = get_mongo_db()["documentos"].find_one(
            {"_id": ObjectId(data.documento_mongo_id)}, {"contenido": 1}
        )
        if doc:
            texto = doc.get("contenido", "")
    if not texto:
        texto = f"{data.titulo}. {data.descripcion}"
    curso = repo.crear_curso(data, generar_modulos(texto), usuario.id)
    repo.registrar_actividad("🎓", f"Curso creado: {curso.titulo}", usuario.id)
    return curso


@router.post("/{curso_id}/publicar", response_model=dict)
def publicar_curso(curso_id: int, repo: Repo, usuario: Usuario) -> dict:
    if usuario.rol != "admin":
        raise HTTPException(status_code=403, detail="Solo administradores")
    if not repo.publicar_curso(curso_id):
        raise HTTPException(status_code=404, detail="Curso no encontrado")
    repo.registrar_actividad("🚀", f"Curso publicado: ID {curso_id}", usuario.id)
    return {"ok": True}


@router.get("/{curso_id}", response_model=CursoDetalle)
def obtener_curso(curso_id: int, repo: Repo, usuario: Usuario) -> CursoDetalle:
    curso = repo.obtener_curso(curso_id, usuario.id)
    if curso is None:
        raise HTTPException(status_code=404, detail="Curso no encontrado")
    return curso


@router.delete("/{curso_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_curso(curso_id: int, repo: Repo, usuario: Usuario) -> Response:
    if usuario.rol != "admin":
        raise HTTPException(status_code=403, detail="Solo administradores")
    if not repo.eliminar_curso(curso_id):
        raise HTTPException(status_code=404, detail="Curso no encontrado")
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/modulos/{modulo_id}/alternar", response_model=ProgresoOut)
def alternar_modulo(modulo_id: int, repo: Repo, usuario: Usuario) -> ProgresoOut:
    resultado = repo.alternar_modulo(modulo_id, usuario.id)
    if resultado is None:
        raise HTTPException(status_code=404, detail="Módulo no encontrado")
    if resultado.curso_completo:
        repo.registrar_actividad("✅", f"Curso completado: {resultado.curso_titulo}", usuario.id)
    return resultado

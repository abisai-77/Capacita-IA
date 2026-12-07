from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from ..repository_sql import SqlRepository, get_repo
from ..schemas import (
    CursoDetalle,
    CursoIn,
    CursoOut,
    EvaluacionOut,
    ModuloEditIn,
    PreguntaEvalOut,
    ProgresoOut,
    RespuestasEvalIn,
)
from ..security import Usuario, usuario_actual
from ..services.evaluador import calificar, generar_preguntas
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
    return repo.listar_cursos(usuario.id, limit, offset, area=usuario.area)


@router.get("/opciones/areas", response_model=list[str])
def listar_areas(repo: Repo, usuario: Usuario) -> list[str]:
    if usuario.rol != "admin":
        raise HTTPException(status_code=403, detail="Solo administradores")
    return repo.listar_areas()


@router.post("/previsualizar", response_model=list[ModuloEditIn])
def previsualizar_curso(data: CursoIn, repo: Repo, usuario: Usuario) -> list[ModuloEditIn]:
    if usuario.rol != "admin":
        raise HTTPException(status_code=403, detail="Solo administradores")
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
    return [ModuloEditIn(**m) for m in generar_modulos(texto)]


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
    modulos = [m.model_dump() for m in data.modulos] if data.modulos else generar_modulos(texto)
    curso = repo.crear_curso(data, modulos, usuario.id)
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


@router.get("/{curso_id}/evaluacion", response_model=list[PreguntaEvalOut])
def obtener_evaluacion(curso_id: int, repo: Repo, usuario: Usuario) -> list[PreguntaEvalOut]:
    curso = repo.obtener_curso(curso_id, usuario.id)
    if curso is None:
        raise HTTPException(status_code=404, detail="Curso no encontrado")
    if curso.progreso_pct < 100:
        raise HTTPException(status_code=400, detail="Completa todos los módulos antes de evaluarte")
    modulos = repo.obtener_modulos_curso(curso_id)
    if len(modulos) < 2:
        raise HTTPException(status_code=400, detail="El curso no tiene suficientes módulos para generar una evaluación")
    return [PreguntaEvalOut(**p) for p in generar_preguntas(modulos)]


@router.post("/{curso_id}/evaluacion", response_model=EvaluacionOut)
def enviar_evaluacion(curso_id: int, data: RespuestasEvalIn, repo: Repo, usuario: Usuario) -> EvaluacionOut:
    curso = repo.obtener_curso(curso_id, usuario.id)
    if curso is None:
        raise HTTPException(status_code=404, detail="Curso no encontrado")
    if repo.ya_aprobo_evaluacion(curso_id, usuario.id):
        raise HTTPException(status_code=400, detail="Ya aprobaste esta evaluación")
    if curso.intentos_max and repo.contar_intentos(curso_id, usuario.id) >= curso.intentos_max:
        raise HTTPException(status_code=400, detail="Alcanzaste el número máximo de intentos")
    modulos = repo.obtener_modulos_curso(curso_id)
    respuestas = {r.modulo_id: r.texto for r in data.respuestas}
    puntaje, aprobado = calificar(modulos, respuestas)
    ev = repo.registrar_evaluacion(curso_id, usuario.id, puntaje, aprobado)
    repo.registrar_actividad(
        "🏆" if aprobado else "📋",
        f"Evaluación {'aprobada' if aprobado else 'no aprobada'}: {curso.titulo} ({puntaje}%)",
        usuario.id,
    )
    return ev


@router.post("/modulos/{modulo_id}/alternar", response_model=ProgresoOut)
def alternar_modulo(modulo_id: int, repo: Repo, usuario: Usuario) -> ProgresoOut:
    resultado = repo.alternar_modulo(modulo_id, usuario.id)
    if resultado is None:
        raise HTTPException(status_code=404, detail="Módulo no encontrado")
    if resultado.curso_completo:
        repo.registrar_actividad("✅", f"Curso completado: {resultado.curso_titulo}", usuario.id)
    return resultado

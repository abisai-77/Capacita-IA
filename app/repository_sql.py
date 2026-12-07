from typing import Annotated

from fastapi import Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .db import get_session
from .models import (
    ActividadModel,
    AsignacionModel,
    CursoModel,
    EvaluacionModel,
    ModuloModel,
    ProgresoModel,
    UsuarioModel,
)
from .schemas import CursoDetalle, CursoIn, CursoOut, EvaluacionOut, ModuloOut, ProgresoOut, UsuarioOut


class SqlRepository:
    def __init__(self, session: Session) -> None:
        self._s = session

    # ── Usuarios ────────────────────────────────────────────────────────────────

    def obtener_usuario(self, usuario_id: int) -> UsuarioModel | None:
        return self._s.get(UsuarioModel, usuario_id)

    def obtener_por_username(self, username: str) -> UsuarioModel | None:
        return self._s.scalar(select(UsuarioModel).where(UsuarioModel.username == username))

    def crear_usuario(
        self,
        username: str,
        nombre: str,
        email: str | None,
        area: str | None,
        password_hash: str,
        rol: str = "empleado",
    ) -> UsuarioModel:
        u = UsuarioModel(
            username=username,
            nombre=nombre,
            email=email,
            area=area,
            password_hash=password_hash,
            rol=rol,
        )
        self._s.add(u)
        self._s.commit()
        self._s.refresh(u)
        return u

    def listar_usuarios(self) -> list[UsuarioModel]:
        return list(self._s.scalars(select(UsuarioModel).order_by(UsuarioModel.id)))

    def eliminar_usuario(self, uid: int) -> bool:
        u = self._s.get(UsuarioModel, uid)
        if not u:
            return False
        self._s.delete(u)
        self._s.commit()
        return True

    def actualizar_perfil(self, usuario_id: int, nombre: str, email: str | None, area: str | None) -> UsuarioModel:
        u = self._s.get(UsuarioModel, usuario_id)
        u.nombre = nombre
        u.email = email or None
        u.area = area or None
        self._s.commit()
        self._s.refresh(u)
        return u

    def cambiar_password(self, usuario_id: int, password_hash: str) -> None:
        u = self._s.get(UsuarioModel, usuario_id)
        u.password_hash = password_hash
        self._s.commit()

    # ── Cursos ──────────────────────────────────────────────────────────────────

    def listar_cursos(
        self, usuario_id: int, limit: int = 50, offset: int = 0, area: str | None = None
    ) -> list[CursoOut]:
        query = select(CursoModel).where(CursoModel.publicado == True)  # noqa: E712
        if area:
            query = query.where((CursoModel.area_destino.is_(None)) | (CursoModel.area_destino == area))
        else:
            query = query.where(CursoModel.area_destino.is_(None))
        rows = list(
            self._s.scalars(query.order_by(CursoModel.creado.desc()).limit(limit).offset(offset))
        )
        return [CursoOut.model_validate(r) for r in rows]

    def listar_areas(self) -> list[str]:
        rows = self._s.scalars(
            select(UsuarioModel.area).where(UsuarioModel.area.is_not(None)).distinct()
        )
        return sorted({r for r in rows if r})

    def listar_todos_cursos(self, limit: int = 100, offset: int = 0) -> list[CursoOut]:
        rows = list(
            self._s.scalars(
                select(CursoModel).order_by(CursoModel.creado.desc()).limit(limit).offset(offset)
            )
        )
        return [CursoOut.model_validate(r) for r in rows]

    def crear_curso(self, data: CursoIn, modulos: list[dict], usuario_id: int) -> CursoOut:
        curso = CursoModel(
            titulo=data.titulo,
            descripcion=data.descripcion,
            categoria=data.categoria,
            nivel=data.nivel,
            documento_mongo_id=data.documento_mongo_id,
            usuario_id=usuario_id,
            area_destino=data.area_destino or None,
            intentos_max=max(0, data.intentos_max),
        )
        self._s.add(curso)
        self._s.flush()
        for i, m in enumerate(modulos):
            self._s.add(
                ModuloModel(
                    curso_id=curso.id,
                    posicion=i + 1,
                    titulo=m["titulo"],
                    cuerpo=m["cuerpo"],
                    duracion_min=m.get("duracion_min", 10),
                )
            )
        self._s.commit()
        self._s.refresh(curso)
        return CursoOut.model_validate(curso)

    def obtener_curso(self, curso_id: int, usuario_id: int) -> CursoDetalle | None:
        curso = self._s.get(CursoModel, curso_id)
        if curso is None:
            return None
        completados = {
            p.modulo_id
            for p in self._s.scalars(
                select(ProgresoModel).where(
                    ProgresoModel.usuario_id == usuario_id,
                    ProgresoModel.modulo_id.in_([m.id for m in curso.modulos]),
                )
            )
        }
        modulos_out = [
            ModuloOut(
                id=m.id,
                posicion=m.posicion,
                titulo=m.titulo,
                cuerpo=m.cuerpo,
                duracion_min=m.duracion_min,
                completado=m.id in completados,
            )
            for m in curso.modulos
        ]
        pct = int(len(completados) / len(modulos_out) * 100) if modulos_out else 0
        return CursoDetalle(
            **CursoOut.model_validate(curso).model_dump(),
            modulos=modulos_out,
            progreso_pct=pct,
        )

    def obtener_modulos_curso(self, curso_id: int) -> list[ModuloModel]:
        return list(
            self._s.scalars(
                select(ModuloModel).where(ModuloModel.curso_id == curso_id).order_by(ModuloModel.posicion)
            )
        )

    def publicar_curso(self, curso_id: int) -> bool:
        curso = self._s.get(CursoModel, curso_id)
        if curso is None:
            return False
        curso.publicado = True
        self._s.commit()
        return True

    def eliminar_curso(self, curso_id: int) -> bool:
        curso = self._s.get(CursoModel, curso_id)
        if curso is None:
            return False
        self._s.delete(curso)
        self._s.commit()
        return True

    def asignar_curso(self, curso_id: int, usuario_id: int | None, todos: bool) -> None:
        self._s.add(AsignacionModel(curso_id=curso_id, usuario_id=usuario_id, todos=todos))
        self._s.commit()

    # ── Progreso ────────────────────────────────────────────────────────────────

    def alternar_modulo(self, modulo_id: int, usuario_id: int) -> ProgresoOut | None:
        modulo = self._s.get(ModuloModel, modulo_id)
        if modulo is None:
            return None
        prog = self._s.get(ProgresoModel, (usuario_id, modulo_id))
        if prog:
            self._s.delete(prog)
            completado = False
        else:
            self._s.add(ProgresoModel(usuario_id=usuario_id, modulo_id=modulo_id))
            completado = True
        self._s.commit()
        total = len(modulo.curso.modulos)
        completados = self._s.scalar(
            select(func.count()).where(
                ProgresoModel.usuario_id == usuario_id,
                ProgresoModel.modulo_id.in_([m.id for m in modulo.curso.modulos]),
            )
        )
        return ProgresoOut(
            modulo_id=modulo_id,
            completado=completado,
            curso_completo=completados == total,
            curso_titulo=modulo.curso.titulo,
        )

    def progreso_usuario(self, usuario_id: int) -> list[dict]:
        cursos = list(self._s.scalars(select(CursoModel).where(CursoModel.publicado == True)))  # noqa: E712
        resultado = []
        for c in cursos:
            total = len(c.modulos)
            if total == 0:
                continue
            completados = self._s.scalar(
                select(func.count()).where(
                    ProgresoModel.usuario_id == usuario_id,
                    ProgresoModel.modulo_id.in_([m.id for m in c.modulos]),
                )
            )
            resultado.append(
                {
                    "curso_id": c.id,
                    "titulo": c.titulo,
                    "categoria": c.categoria,
                    "pct": int(completados / total * 100),
                    "completados": completados,
                    "total": total,
                }
            )
        return resultado

    # ── Evaluaciones ────────────────────────────────────────────────────────────

    def contar_intentos(self, curso_id: int, usuario_id: int) -> int:
        return (
            self._s.scalar(
                select(func.count()).where(
                    EvaluacionModel.curso_id == curso_id,
                    EvaluacionModel.usuario_id == usuario_id,
                )
            )
            or 0
        )

    def ya_aprobo_evaluacion(self, curso_id: int, usuario_id: int) -> bool:
        return bool(
            self._s.scalar(
                select(func.count()).where(
                    EvaluacionModel.curso_id == curso_id,
                    EvaluacionModel.usuario_id == usuario_id,
                    EvaluacionModel.aprobado == True,  # noqa: E712
                )
            )
        )

    def registrar_evaluacion(
        self, curso_id: int, usuario_id: int, puntaje: int, aprobado: bool
    ) -> EvaluacionOut:
        intento = self.contar_intentos(curso_id, usuario_id) + 1
        ev = EvaluacionModel(
            curso_id=curso_id,
            usuario_id=usuario_id,
            puntaje=puntaje,
            aprobado=aprobado,
            intento=intento,
        )
        self._s.add(ev)
        self._s.commit()
        self._s.refresh(ev)
        return EvaluacionOut.model_validate(ev)

    def evaluaciones_usuario(self, usuario_id: int) -> list[EvaluacionOut]:
        rows = list(
            self._s.scalars(
                select(EvaluacionModel)
                .where(EvaluacionModel.usuario_id == usuario_id)
                .order_by(EvaluacionModel.realizada.desc())
            )
        )
        return [EvaluacionOut.model_validate(r) for r in rows]

    # ── Actividad ───────────────────────────────────────────────────────────────

    def registrar_actividad(self, icono: str, texto: str, usuario_id: int | None = None) -> None:
        self._s.add(ActividadModel(icono=icono, texto=texto, usuario_id=usuario_id))
        self._s.commit()

    def actividad_reciente(self, limit: int = 10) -> list[ActividadModel]:
        return list(
            self._s.scalars(
                select(ActividadModel).order_by(ActividadModel.creada.desc()).limit(limit)
            )
        )

    # ── Estadísticas ────────────────────────────────────────────────────────────

    def total_usuarios(self) -> int:
        return self._s.scalar(select(func.count()).select_from(UsuarioModel)) or 0

    def total_cursos(self) -> int:
        return self._s.scalar(select(func.count()).select_from(CursoModel)) or 0

    def total_evaluaciones_aprobadas(self) -> int:
        return (
            self._s.scalar(
                select(func.count()).where(EvaluacionModel.aprobado == True)  # noqa: E712
            )
            or 0
        )

    def total_evaluaciones(self, desde=None) -> int:
        stmt = select(func.count()).select_from(EvaluacionModel)
        if desde is not None:
            stmt = stmt.where(EvaluacionModel.realizada >= desde)
        return self._s.scalar(stmt) or 0

    def cursos_mas_consultados(self, limit: int = 4) -> list[dict]:
        rows = (
            self._s.query(
                CursoModel.id,
                CursoModel.titulo,
                func.count(ProgresoModel.usuario_id).label("consultas"),
            )
            .join(ModuloModel, ModuloModel.curso_id == CursoModel.id)
            .outerjoin(ProgresoModel, ProgresoModel.modulo_id == ModuloModel.id)
            .group_by(CursoModel.id, CursoModel.titulo)
            .order_by(func.count(ProgresoModel.usuario_id).desc())
            .limit(limit)
            .all()
        )
        return [{"id": r[0], "titulo": r[1], "consultas": r[2]} for r in rows]

    def uso_por_dia(self, dias: int = 7) -> dict[str, int]:
        from datetime import datetime, timedelta

        desde = datetime.utcnow() - timedelta(days=dias)
        rows = self._s.scalars(
            select(ActividadModel.creada).where(ActividadModel.creada >= desde)
        ).all()
        conteo: dict[str, int] = {}
        for fecha in rows:
            key = fecha.date().isoformat()
            conteo[key] = conteo.get(key, 0) + 1
        return conteo


def get_repo(session: Annotated[Session, Depends(get_session)]) -> SqlRepository:
    return SqlRepository(session)

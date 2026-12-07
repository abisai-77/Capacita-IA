from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


def ahora() -> datetime:
    return datetime.now(timezone.utc)


class UsuarioModel(Base):
    __tablename__ = "usuarios"

    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(20), unique=True, index=True)
    nombre: Mapped[str] = mapped_column(String(80))
    email: Mapped[str | None] = mapped_column(String(120), unique=True, nullable=True)
    area: Mapped[str | None] = mapped_column(String(60), nullable=True)
    rol: Mapped[str] = mapped_column(String(20), default="empleado")  # empleado | admin
    password_hash: Mapped[str] = mapped_column(String(255))
    activo: Mapped[bool] = mapped_column(Boolean, default=True)
    creado: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=ahora)


class CursoModel(Base):
    __tablename__ = "cursos"

    id: Mapped[int] = mapped_column(primary_key=True)
    titulo: Mapped[str] = mapped_column(String(100))
    descripcion: Mapped[str] = mapped_column(String(500))
    categoria: Mapped[str] = mapped_column(String(40))
    nivel: Mapped[str] = mapped_column(String(20))
    # referencia al documento en MongoDB
    documento_mongo_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    usuario_id: Mapped[int | None] = mapped_column(ForeignKey("usuarios.id", ondelete="SET NULL"))
    publicado: Mapped[bool] = mapped_column(Boolean, default=False)
    area_destino: Mapped[str | None] = mapped_column(String(60), nullable=True)
    intentos_max: Mapped[int] = mapped_column(default=0)  # 0 = ilimitado
    creado: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=ahora)

    modulos: Mapped[list["ModuloModel"]] = relationship(
        back_populates="curso",
        cascade="all, delete-orphan",
        order_by="ModuloModel.posicion",
    )
    asignaciones: Mapped[list["AsignacionModel"]] = relationship(
        back_populates="curso", cascade="all, delete-orphan"
    )


class ModuloModel(Base):
    __tablename__ = "modulos"

    id: Mapped[int] = mapped_column(primary_key=True)
    curso_id: Mapped[int] = mapped_column(ForeignKey("cursos.id", ondelete="CASCADE"))
    posicion: Mapped[int]
    titulo: Mapped[str] = mapped_column(String(200))
    cuerpo: Mapped[str] = mapped_column(Text)
    duracion_min: Mapped[int] = mapped_column(default=10)

    curso: Mapped[CursoModel] = relationship(back_populates="modulos")
    progresos: Mapped[list["ProgresoModel"]] = relationship(
        back_populates="modulo", cascade="all, delete-orphan"
    )


class ProgresoModel(Base):
    __tablename__ = "progresos"

    usuario_id: Mapped[int] = mapped_column(
        ForeignKey("usuarios.id", ondelete="CASCADE"), primary_key=True
    )
    modulo_id: Mapped[int] = mapped_column(
        ForeignKey("modulos.id", ondelete="CASCADE"), primary_key=True
    )
    completado: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    modulo: Mapped[ModuloModel] = relationship(back_populates="progresos")


class AsignacionModel(Base):
    __tablename__ = "asignaciones"

    id: Mapped[int] = mapped_column(primary_key=True)
    curso_id: Mapped[int] = mapped_column(ForeignKey("cursos.id", ondelete="CASCADE"))
    usuario_id: Mapped[int | None] = mapped_column(
        ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=True
    )
    todos: Mapped[bool] = mapped_column(Boolean, default=False)

    curso: Mapped[CursoModel] = relationship(back_populates="asignaciones")


class EvaluacionModel(Base):
    __tablename__ = "evaluaciones"

    id: Mapped[int] = mapped_column(primary_key=True)
    curso_id: Mapped[int] = mapped_column(ForeignKey("cursos.id", ondelete="CASCADE"))
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id", ondelete="CASCADE"))
    puntaje: Mapped[int] = mapped_column(default=0)
    aprobado: Mapped[bool] = mapped_column(Boolean, default=False)
    intento: Mapped[int] = mapped_column(default=1)
    realizada: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=ahora)


class ActividadModel(Base):
    __tablename__ = "actividad"

    id: Mapped[int] = mapped_column(primary_key=True)
    icono: Mapped[str] = mapped_column(String(8))
    texto: Mapped[str] = mapped_column(String(255))
    usuario_id: Mapped[int | None] = mapped_column(ForeignKey("usuarios.id", ondelete="SET NULL"))
    creada: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=ahora)

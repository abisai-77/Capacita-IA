from datetime import datetime

from pydantic import BaseModel, ConfigDict


class LoginIn(BaseModel):
    username: str
    password: str


class RegistroIn(BaseModel):
    username: str
    nombre: str
    email: str | None = None
    area: str | None = None
    password: str
    rol: str = "empleado"


class UsuarioOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    username: str
    nombre: str
    email: str | None = None
    area: str | None = None
    rol: str
    creado: datetime


class CursoIn(BaseModel):
    titulo: str
    descripcion: str
    categoria: str
    nivel: str = "Basico"
    documento_mongo_id: str | None = None


class CursoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    titulo: str
    descripcion: str
    categoria: str
    nivel: str
    publicado: bool
    creado: datetime


class ModuloOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    posicion: int
    titulo: str
    cuerpo: str
    duracion_min: int
    completado: bool = False


class CursoDetalle(CursoOut):
    modulos: list[ModuloOut]
    progreso_pct: int = 0


class ProgresoOut(BaseModel):
    modulo_id: int
    completado: bool
    curso_completo: bool
    curso_titulo: str


class PreguntaIn(BaseModel):
    pregunta: str


class RespuestaOut(BaseModel):
    respuesta: str


class DocumentoOut(BaseModel):
    id: str
    nombre: str
    categoria: str
    tamanio: int
    subido_en: datetime


class EvaluacionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    curso_id: int
    puntaje: int
    aprobado: bool
    intento: int
    realizada: datetime

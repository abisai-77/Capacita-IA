from datetime import datetime

from pydantic import BaseModel, ConfigDict, model_validator

from .password_policy import validar_password


class LoginIn(BaseModel):
    username: str
    password: str


class PerfilUpdateIn(BaseModel):
    nombre: str
    email: str | None = None
    area: str | None = None


class CambiarPasswordIn(BaseModel):
    actual: str
    nueva: str


class RecuperarPasswordIn(BaseModel):
    username: str
    actual: str
    nueva: str


class RegistroIn(BaseModel):
    username: str
    nombre: str
    email: str | None = None
    area: str | None = None
    password: str
    rol: str = "empleado"

    @model_validator(mode="after")
    def _validar_password(self) -> "RegistroIn":
        if self.rol not in ("empleado", "admin"):
            raise ValueError("Rol inválido")
        errores = validar_password(self.password, self.username, self.email)
        if errores:
            raise ValueError("; ".join(errores))
        return self


class CrearUsuarioIn(BaseModel):
    """Usado por un administrador para dar de alta cuentas (empleado o admin)."""
    username: str
    nombre: str
    email: str | None = None
    area: str | None = None
    password: str
    rol: str = "empleado"

    @model_validator(mode="after")
    def _validar(self) -> "CrearUsuarioIn":
        if self.rol not in ("empleado", "admin"):
            raise ValueError("Rol inválido")
        errores = validar_password(self.password, self.username, self.email)
        if errores:
            raise ValueError("; ".join(errores))
        return self


class UsuarioOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    username: str
    nombre: str
    email: str | None = None
    area: str | None = None
    rol: str
    creado: datetime


class ModuloEditIn(BaseModel):
    titulo: str
    cuerpo: str
    duracion_min: int = 10


class CursoIn(BaseModel):
    titulo: str
    descripcion: str
    categoria: str
    nivel: str = "Basico"
    documento_mongo_id: str | None = None
    modulos: list[ModuloEditIn] | None = None
    area_destino: str | None = None
    intentos_max: int = 0


class CursoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    titulo: str
    descripcion: str
    categoria: str
    nivel: str
    publicado: bool
    area_destino: str | None = None
    intentos_max: int = 0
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


class PreguntaEvalOut(BaseModel):
    modulo_id: int
    modulo_titulo: str
    pregunta: str
    opciones: list[str]


class RespuestaEvalItem(BaseModel):
    modulo_id: int
    texto: str


class RespuestasEvalIn(BaseModel):
    respuestas: list[RespuestaEvalItem]


class EvaluacionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    curso_id: int
    puntaje: int
    aprobado: bool
    intento: int
    realizada: datetime

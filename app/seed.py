import os

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .db import SessionLocal
from .models import DocumentoModel, UsuarioModel
from .security import hashear

JEFES = [("yukary", "Yukary Huerta"), ("carlos", "Carlos De La Cruz")]

DOCUMENTOS = [
    (
        "Manual de Capacitación.txt",
        "El horario de atención del cliente es de lunes a viernes de 9:00 a 18:00 horas y "
        "sábados de 9:00 a 14:00 horas. Todo cliente debe ser saludado en los primeros cinco "
        "segundos. Las quejas se registran en el sistema y se responden en un máximo de 24 "
        "horas. El empleado nuevo recibe una inducción de tres días con su jefe directo. "
        "Los uniformes deben usarse limpios durante toda la jornada.",
    ),
    (
        "Seguridad e Higiene.txt",
        "El uso de casco y guantes es obligatorio dentro del área de producción. Las salidas "
        "de emergencia deben permanecer libres en todo momento. Los extintores se revisan "
        "cada mes y el responsable firma la bitácora. Ante un accidente se avisa de inmediato "
        "al supervisor y se llena el reporte de incidentes. El lavado de manos es obligatorio "
        "antes de ingresar al comedor.",
    ),
    (
        "Procesos de Ventas.txt",
        "El proceso de ventas inicia con la identificación del prospecto y su necesidad. "
        "Después se envía una cotización formal en un plazo máximo de dos días hábiles. Los "
        "descuentos mayores al diez por ciento requieren autorización del gerente. El "
        "seguimiento posterior a la venta se realiza a los siete días para medir la "
        "satisfacción.",
    ),
]


def sembrar(session: Session, password: str = "admin2026") -> bool:
    if session.scalar(select(func.count()).select_from(UsuarioModel)):
        return False
    clave = hashear(password)
    usuarios = [UsuarioModel(username=u, nombre=n, password_hash=clave) for u, n in JEFES]
    session.add_all(usuarios)
    session.flush()
    for nombre, contenido in DOCUMENTOS:
        session.add(
            DocumentoModel(nombre=nombre, contenido=contenido, usuario_id=usuarios[0].id)
        )
    session.commit()
    return True


if __name__ == "__main__":
    with SessionLocal() as session:
        creado = sembrar(session, os.environ.get("SEED_PASSWORD", "admin2026"))
    print("Usuarios iniciales creados" if creado else "La base ya tenía usuarios")

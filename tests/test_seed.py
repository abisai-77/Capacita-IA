from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db import Base
from app.models import DocumentoModel, UsuarioModel
from app.repository_sql import SqlRepository
from app.security import verificar
from app.seed import sembrar


def sesion_vacia():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    return sessionmaker(bind=engine, expire_on_commit=False)()


def test_la_siembra_crea_a_los_dos_jefes_y_los_documentos():
    with sesion_vacia() as session:
        assert sembrar(session) is True
        usuarios = SqlRepository(session).listar_usuarios()
        assert [u.username for u in usuarios] == ["yukary", "carlos"]
        assert session.scalar(select(func.count()).select_from(DocumentoModel)) == 3


def test_la_contrasena_inicial_funciona():
    with sesion_vacia() as session:
        sembrar(session)
        guardado = SqlRepository(session).obtener_por_username("carlos")
        assert verificar("admin2026", guardado.password_hash)


def test_sembrar_dos_veces_no_duplica():
    with sesion_vacia() as session:
        sembrar(session)
        assert sembrar(session) is False
        assert session.scalar(select(func.count()).select_from(UsuarioModel)) == 2

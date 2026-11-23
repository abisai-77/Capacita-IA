from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect


def test_las_migraciones_crean_las_tablas(tmp_path):
    url = f"sqlite:///{tmp_path / 'prueba.db'}"
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", url)

    command.upgrade(config, "head")

    tablas = set(inspect(create_engine(url)).get_table_names())
    esperadas = {
        "usuarios",
        "documentos",
        "cursos",
        "modulos",
        "progresos",
        "preguntas",
        "actividad",
    }
    assert esperadas <= tablas

    command.downgrade(config, "base")
    assert inspect(create_engine(url)).get_table_names() == ["alembic_version"]

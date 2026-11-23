from app.db import normalizar_url


def test_postgres_se_convierte_al_driver_psycopg2():
    esperada = "postgresql+psycopg2://u:p@host:5432/bd"
    assert normalizar_url("postgres://u:p@host:5432/bd") == esperada
    assert normalizar_url("postgresql://u:p@host:5432/bd") == esperada


def test_sqlite_y_drivers_explicitos_no_cambian():
    assert normalizar_url("sqlite:///./x.db") == "sqlite:///./x.db"
    explicita = "postgresql+psycopg2://u:p@host/bd"
    assert normalizar_url(explicita) == explicita

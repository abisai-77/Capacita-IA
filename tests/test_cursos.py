from sqlalchemy import select

from app.models import ModuloModel, ProgresoModel
from tests.conftest import iniciar

TEXTO = (
    "El casco es obligatorio en planta. Las salidas de emergencia deben estar libres. "
    "Los extintores se revisan cada mes. Todo accidente se reporta al supervisor. "
    "El lavado de manos es obligatorio antes de comer."
)


def documento(c) -> int:
    datos = {"nombre": "seguridad.txt", "contenido": TEXTO}
    return c.post("/api/documentos", json=datos).json()["id"]


def curso_nuevo(c, documento_id, **extra):
    datos = {
        "titulo": "Seguridad",
        "descripcion": "Reglas básicas",
        "categoria": "Seguridad",
        "nivel": "Básico",
        "documento_id": documento_id,
    }
    return c.post("/api/cursos", json={**datos, **extra})


def test_crear_curso_genera_modulos_desde_el_documento(yukary):
    r = curso_nuevo(yukary, documento(yukary))
    assert r.status_code == 201
    assert r.json()["total"] == 3
    detalle = yukary.get(f"/api/cursos/{r.json()['id']}").json()
    assert [m["posicion"] for m in detalle["modulos"]] == [1, 2, 3]
    assert detalle["modulos"][0]["titulo"].startswith("Módulo 1.")
    assert not any(m["hecho"] for m in detalle["modulos"])


def test_documento_inexistente_devuelve_404(yukary):
    assert curso_nuevo(yukary, 999).status_code == 404


def test_datos_invalidos_devuelven_422(yukary):
    doc = documento(yukary)
    assert curso_nuevo(yukary, doc, titulo="  ").status_code == 422
    assert curso_nuevo(yukary, doc, nivel="Experto").status_code == 422


def test_marcar_y_desmarcar_un_modulo(yukary):
    curso = curso_nuevo(yukary, documento(yukary)).json()
    modulo = yukary.get(f"/api/cursos/{curso['id']}").json()["modulos"][0]
    r = yukary.post(f"/api/cursos/modulos/{modulo['id']}/alternar")
    assert r.json() == {"hecho": True, "curso_completo": False, "curso_titulo": "Seguridad"}
    assert yukary.get("/api/cursos").json()[0]["hechos"] == 1
    r = yukary.post(f"/api/cursos/modulos/{modulo['id']}/alternar")
    assert r.json()["hecho"] is False
    assert yukary.get("/api/cursos").json()[0]["hechos"] == 0


def test_completar_todos_los_modulos_completa_el_curso(yukary):
    curso = curso_nuevo(yukary, documento(yukary)).json()
    modulos = yukary.get(f"/api/cursos/{curso['id']}").json()["modulos"]
    ultimo = None
    for m in modulos:
        ultimo = yukary.post(f"/api/cursos/modulos/{m['id']}/alternar").json()
    assert ultimo["curso_completo"] is True
    assert yukary.get("/api/estadisticas").json()["completados"] == 1
    textos = [a["texto"] for a in yukary.get("/api/estadisticas").json()["actividad"]]
    assert "Curso completado: Seguridad" in textos


def test_el_progreso_es_independiente_por_usuario(yukary, otro_navegador):
    curso = curso_nuevo(yukary, documento(yukary)).json()
    modulo = yukary.get(f"/api/cursos/{curso['id']}").json()["modulos"][0]
    yukary.post(f"/api/cursos/modulos/{modulo['id']}/alternar")
    iniciar(otro_navegador, "carlos")
    assert otro_navegador.get("/api/cursos").json()[0]["hechos"] == 0
    assert yukary.get("/api/cursos").json()[0]["hechos"] == 1


def test_modulo_inexistente_devuelve_404(yukary):
    assert yukary.post("/api/cursos/modulos/999/alternar").status_code == 404


def test_curso_inexistente_devuelve_404(yukary):
    assert yukary.get("/api/cursos/999").status_code == 404
    assert yukary.delete("/api/cursos/999").status_code == 404


def test_borrar_el_curso_borra_sus_modulos_y_progresos(yukary, sesiones):
    curso = curso_nuevo(yukary, documento(yukary)).json()
    modulo = yukary.get(f"/api/cursos/{curso['id']}").json()["modulos"][0]
    yukary.post(f"/api/cursos/modulos/{modulo['id']}/alternar")
    assert yukary.delete(f"/api/cursos/{curso['id']}").status_code == 204
    with sesiones() as session:
        assert session.scalars(select(ModuloModel)).all() == []
        assert session.scalars(select(ProgresoModel)).all() == []


def test_paginacion_de_cursos(yukary):
    doc = documento(yukary)
    for i in range(6):
        curso_nuevo(yukary, doc, titulo=f"Curso {i}")
    pagina = yukary.get("/api/cursos", params={"limit": 2, "offset": 2}).json()
    assert [c["titulo"] for c in pagina] == ["Curso 3", "Curso 2"]

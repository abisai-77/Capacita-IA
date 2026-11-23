from app.services.buscador import SIN_RESPUESTA, responder

DOCS = [
    (
        "Manual.txt",
        "El horario de atención del cliente es de 9 a 18 horas. "
        "Los uniformes deben estar limpios.",
    ),
    ("Seguridad.txt", "El uso de casco es obligatorio en el área de producción."),
]


def subir(c):
    for nombre, contenido in DOCS:
        c.post("/api/documentos", json={"nombre": nombre, "contenido": contenido})


def test_responde_con_la_frase_y_la_fuente(yukary):
    subir(yukary)
    r = yukary.post("/api/chat", json={"pregunta": "¿Cuál es el horario de atención al cliente?"})
    assert r.status_code == 200
    assert "9 a 18 horas" in r.json()["respuesta"]
    assert "Manual.txt" in r.json()["respuesta"]


def test_sin_coincidencias_avisa(yukary):
    subir(yukary)
    r = yukary.post("/api/chat", json={"pregunta": "¿Quién ganó el mundial?"})
    assert r.json()["respuesta"] == SIN_RESPUESTA


def test_pregunta_vacia_devuelve_422(yukary):
    assert yukary.post("/api/chat", json={"pregunta": "   "}).status_code == 422
    assert yukary.post("/api/chat", json={"pregunta": "x" * 501}).status_code == 422


def test_la_pregunta_queda_registrada_en_las_estadisticas(yukary):
    subir(yukary)
    yukary.post("/api/chat", json={"pregunta": "¿Qué casco se usa?"})
    stats = yukary.get("/api/estadisticas").json()
    assert stats["preguntas"] == 1
    assert stats["dias"][-1]["preguntas"] == 1
    assert stats["actividad"][0]["texto"].startswith("Nueva pregunta")


def test_el_buscador_ignora_acentos_y_mayusculas():
    assert "casco" in responder("CASCO obligatorio", DOCS)


def test_el_buscador_sin_documentos():
    assert responder("hola mundo", []) == SIN_RESPUESTA

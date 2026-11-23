def test_estadisticas_iniciales_vacias(yukary):
    s = yukary.get("/api/estadisticas").json()
    assert (s["documentos"], s["preguntas"], s["cursos"], s["completados"]) == (0, 0, 0, 0)
    assert len(s["dias"]) == 7
    assert all(d["preguntas"] == 0 for d in s["dias"])


def test_cuenta_documentos_y_cursos(yukary):
    doc = yukary.post(
        "/api/documentos",
        json={"nombre": "a.txt", "contenido": "Una frase suficientemente larga para el curso."},
    ).json()
    yukary.post(
        "/api/cursos",
        json={
            "titulo": "Curso",
            "descripcion": "d",
            "categoria": "Ventas",
            "nivel": "Básico",
            "documento_id": doc["id"],
        },
    )
    s = yukary.get("/api/estadisticas").json()
    assert (s["documentos"], s["cursos"]) == (1, 1)
    assert len(s["actividad"]) == 2


def test_las_fechas_salen_con_zona_horaria(yukary):
    yukary.post(
        "/api/documentos",
        json={"nombre": "a.txt", "contenido": "Una frase suficientemente larga para el curso."},
    )
    creada = yukary.get("/api/estadisticas").json()["actividad"][0]["creada"]
    assert creada.endswith("Z") or creada.endswith("+00:00")

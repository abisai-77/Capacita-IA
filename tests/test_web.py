def test_health(client):
    assert client.get("/health").json() == {"status": "ok"}


def test_la_pagina_principal_se_sirve(client):
    r = client.get("/")
    assert r.status_code == 200
    assert "CapacitaIA" in r.text


def test_los_archivos_estaticos_se_sirven(client):
    assert client.get("/js/main.js").status_code == 200
    assert client.get("/css/style.css").status_code == 200


def test_ruta_api_inexistente_no_devuelve_html(client):
    assert client.get("/api/nada").status_code in (401, 404)

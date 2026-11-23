from tests.conftest import CLAVE, iniciar


def test_login_correcto_devuelve_el_usuario_y_la_cookie(client):
    r = client.post("/api/auth/login", json={"username": "yukary", "password": CLAVE})
    assert r.status_code == 200
    assert r.json()["nombre"] == "Yukary Huerta"
    assert "password_hash" not in r.json()
    assert "sesion_capacitaia" in client.cookies


def test_el_usuario_no_distingue_mayusculas(client):
    r = client.post("/api/auth/login", json={"username": " YUKARY ", "password": CLAVE})
    assert r.status_code == 200


def test_contrasena_incorrecta_devuelve_401(client):
    r = client.post("/api/auth/login", json={"username": "yukary", "password": "mala"})
    assert r.status_code == 401
    assert "sesion_capacitaia" not in client.cookies


def test_usuario_inexistente_devuelve_401(client):
    r = client.post("/api/auth/login", json={"username": "nadie", "password": CLAVE})
    assert r.status_code == 401


def test_yo_sin_sesion_devuelve_401(client):
    assert client.get("/api/auth/yo").status_code == 401


def test_yo_con_sesion(yukary):
    assert yukary.get("/api/auth/yo").json()["username"] == "yukary"


def test_logout_cierra_la_sesion(yukary):
    assert yukary.post("/api/auth/logout").status_code == 204
    assert yukary.get("/api/auth/yo").status_code == 401


def test_una_cookie_alterada_se_ignora(yukary):
    yukary.cookies.clear()
    yukary.cookies.set("sesion_capacitaia", "datos-inventados-por-un-atacante")
    assert yukary.get("/api/auth/yo").status_code == 401


def test_cada_navegador_tiene_su_propia_sesion(yukary, otro_navegador):
    assert yukary.get("/api/auth/yo").status_code == 200
    assert otro_navegador.get("/api/auth/yo").status_code == 401


def test_las_rutas_protegidas_exigen_sesion(client):
    rutas = [
        ("get", "/api/usuarios"),
        ("get", "/api/documentos"),
        ("get", "/api/cursos"),
        ("get", "/api/estadisticas"),
        ("post", "/api/chat"),
    ]
    for metodo, ruta in rutas:
        assert getattr(client, metodo)(ruta).status_code == 401


def test_dos_sesiones_distintas_en_el_mismo_cliente(client):
    iniciar(client, "yukary")
    iniciar(client, "carlos")
    assert client.get("/api/auth/yo").json()["username"] == "carlos"

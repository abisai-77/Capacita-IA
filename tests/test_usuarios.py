NUEVO = {"nombre": "Ana Torres", "username": "ana", "password": "secreto1"}


def test_crear_usuario_jefe_y_entrar_con_el(yukary, otro_navegador):
    r = yukary.post("/api/usuarios", json=NUEVO)
    assert r.status_code == 201
    assert r.json()["username"] == "ana"
    assert "password" not in r.json()
    login = otro_navegador.post("/api/auth/login", json={"username": "ana", "password": "secreto1"})
    assert login.status_code == 200


def test_usuario_duplicado_devuelve_409(yukary):
    yukary.post("/api/usuarios", json=NUEVO)
    assert yukary.post("/api/usuarios", json=NUEVO).status_code == 409


def test_el_usuario_se_guarda_en_minusculas(yukary):
    r = yukary.post("/api/usuarios", json={**NUEVO, "username": " ANA "})
    assert r.json()["username"] == "ana"


def test_username_invalido_devuelve_422(yukary):
    for malo in ["a", "con espacio", "ñandú", "x" * 21]:
        assert yukary.post("/api/usuarios", json={**NUEVO, "username": malo}).status_code == 422


def test_contrasena_corta_devuelve_422(yukary):
    assert yukary.post("/api/usuarios", json={**NUEVO, "password": "123"}).status_code == 422


def test_listar_usuarios(yukary):
    nombres = [u["nombre"] for u in yukary.get("/api/usuarios").json()]
    assert nombres == ["Yukary Huerta", "Carlos De La Cruz"]


def test_no_puede_eliminarse_a_si_mismo(yukary):
    mi_id = yukary.get("/api/auth/yo").json()["id"]
    assert yukary.delete(f"/api/usuarios/{mi_id}").status_code == 400


def test_eliminar_a_otro_usuario(yukary):
    creado = yukary.post("/api/usuarios", json=NUEVO).json()
    assert yukary.delete(f"/api/usuarios/{creado['id']}").status_code == 204
    assert len(yukary.get("/api/usuarios").json()) == 2


def test_eliminar_usuario_inexistente_devuelve_404(yukary):
    assert yukary.delete("/api/usuarios/999").status_code == 404

from tests.conftest import pdf_con_texto

TEXTO = "El horario de atención al cliente es de nueve a seis de la tarde."


def crear(c, nombre="manual.txt", contenido=TEXTO):
    return c.post("/api/documentos", json={"nombre": nombre, "contenido": contenido})


def subir(c, nombre, contenido, tipo="text/plain"):
    return c.post("/api/documentos/archivo", files={"archivo": (nombre, contenido, tipo)})


def test_crear_documento_desde_texto(yukary):
    r = crear(yukary)
    assert r.status_code == 201
    assert r.json()["autor"] == "Yukary Huerta"
    assert r.json()["caracteres"] == len(TEXTO)


def test_contenido_muy_corto_devuelve_422(yukary):
    assert crear(yukary, contenido="corto").status_code == 422
    assert crear(yukary, nombre="  ").status_code == 422


def test_subir_archivo_de_texto(yukary):
    r = subir(yukary, "guia.md", TEXTO.encode())
    assert r.status_code == 201
    assert r.json()["nombre"] == "guia.md"


def test_subir_pdf_extrae_el_texto(yukary):
    pdf = pdf_con_texto("Politica de vacaciones de la empresa")
    r = subir(yukary, "manual.pdf", pdf, "application/pdf")
    assert r.status_code == 201
    assert r.json()["caracteres"] > 20


def test_archivo_binario_disfrazado_devuelve_415(yukary):
    r = subir(yukary, "factura.pdf", b"MZ\x00\x00 esto es un programa", "application/pdf")
    assert r.status_code == 415


def test_pdf_corrupto_devuelve_415(yukary):
    assert subir(yukary, "roto.pdf", b"%PDF-1.4 basura", "application/pdf").status_code == 415


def test_archivo_mayor_a_2_mb_devuelve_413(yukary):
    grande = b"a" * (2 * 1024 * 1024 + 10)
    assert subir(yukary, "grande.txt", grande).status_code == 413


def test_archivo_con_poco_texto_devuelve_422(yukary):
    assert subir(yukary, "corto.txt", b"hola").status_code == 422


def test_paginacion(yukary):
    for i in range(12):
        crear(yukary, nombre=f"doc{i}.txt")
    assert len(yukary.get("/api/documentos").json()) == 12
    pagina = yukary.get("/api/documentos", params={"limit": 5, "offset": 5}).json()
    esperados = ["doc6.txt", "doc5.txt", "doc4.txt", "doc3.txt", "doc2.txt"]
    assert [d["nombre"] for d in pagina] == esperados
    assert yukary.get("/api/documentos", params={"limit": 0}).status_code == 422
    assert yukary.get("/api/documentos", params={"limit": 101}).status_code == 422


def test_eliminar_documento(yukary):
    creado = crear(yukary).json()
    assert yukary.delete(f"/api/documentos/{creado['id']}").status_code == 204
    assert yukary.get("/api/documentos").json() == []
    assert yukary.delete(f"/api/documentos/{creado['id']}").status_code == 404

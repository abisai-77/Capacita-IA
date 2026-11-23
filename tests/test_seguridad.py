from app.security import hashear, verificar


def test_el_hash_no_contiene_la_contrasena():
    assert "secreto" not in hashear("secreto")


def test_verificar_acepta_la_correcta_y_rechaza_la_incorrecta():
    guardado = hashear("secreto")
    assert verificar("secreto", guardado)
    assert not verificar("otra", guardado)


def test_dos_hashes_de_la_misma_contrasena_son_distintos():
    assert hashear("secreto") != hashear("secreto")


def test_un_hash_mal_formado_no_rompe():
    assert not verificar("secreto", "esto-no-es-un-hash")

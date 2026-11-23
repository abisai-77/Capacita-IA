from app.repository_sql import SqlRepository
from app.schemas import CursoIn, ModuloNuevo, UsuarioIn


def test_los_datos_sobreviven_a_la_sesion(sesiones):
    with sesiones() as session:
        repo = SqlRepository(session)
        usuario = repo.crear_usuario(
            UsuarioIn(nombre="Ana Torres", username="ana", password="secreto1"), "hash"
        )
        repo.agregar_documento("a.txt", "contenido de prueba largo", usuario.id)

    with sesiones() as otra_session:
        repo = SqlRepository(otra_session)
        assert repo.obtener_por_username("ana").password_hash == "hash"
        assert repo.listar_documentos()[0].autor == "Ana Torres"


def test_usuario_duplicado_devuelve_none(sesiones):
    with sesiones() as session:
        repo = SqlRepository(session)
        datos = UsuarioIn(nombre="Ana Torres", username="ana", password="secreto1")
        assert repo.crear_usuario(datos, "h") is not None
        assert repo.crear_usuario(datos, "h") is None


def test_un_curso_tiene_muchos_modulos_ordenados(sesiones):
    with sesiones() as session:
        repo = SqlRepository(session)
        usuario = repo.listar_usuarios()[0]
        datos = CursoIn(
            titulo="C", descripcion="d", categoria="Ventas", nivel="Básico", documento_id=1
        )
        modulos = [ModuloNuevo(titulo="uno", cuerpo="a"), ModuloNuevo(titulo="dos", cuerpo="b")]
        curso = repo.crear_curso(datos, modulos, usuario.id)
        detalle = repo.obtener_curso(curso.id, usuario.id)
        assert [m.titulo for m in detalle.modulos] == ["uno", "dos"]

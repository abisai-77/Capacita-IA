import io

from pypdf import PdfReader

TAMANO_MAXIMO = 2 * 1024 * 1024
FIRMA_PDF = b"%PDF-"


def extraer_texto(contenido: bytes) -> str | None:
    if contenido.startswith(FIRMA_PDF):
        try:
            lector = PdfReader(io.BytesIO(contenido))
            texto = "\n".join(pagina.extract_text() or "" for pagina in lector.pages)
        except Exception:
            return None
        return texto.strip() or None
    if b"\x00" in contenido:
        return None
    try:
        texto = contenido.decode("utf-8")
    except UnicodeDecodeError:
        return None
    return texto.strip() or None

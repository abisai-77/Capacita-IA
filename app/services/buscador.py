import re
import unicodedata

PALABRAS_VACIAS = set(
    "el la los las de del y o a en un una que es para por con se al su sus lo como "
    "cual son hay mi me tu".split()
)

SIN_RESPUESTA = (
    "No encontré esa información en los documentos cargados. "
    "Prueba subir un documento relacionado en la sección Documentos."
)


def normalizar(texto: str) -> str:
    sin_acentos = unicodedata.normalize("NFD", texto.lower())
    return "".join(c for c in sin_acentos if unicodedata.category(c) != "Mn")


def responder(pregunta: str, documentos: list[tuple[str, str]]) -> str:
    limpia = re.sub(r"[^a-z0-9ñ ]", " ", normalizar(pregunta))
    claves = [p for p in limpia.split() if len(p) > 2 and p not in PALABRAS_VACIAS]
    candidatas = []
    for nombre, contenido in documentos:
        for frase in re.split(r"(?<=[.!?])\s+", contenido):
            normal = normalizar(frase)
            puntos = sum(1 for p in claves if p[: max(4, len(p) - 2)] in normal)
            if puntos:
                candidatas.append((puntos, frase, nombre))
    candidatas.sort(key=lambda c: c[0], reverse=True)
    mejores = candidatas[:2]
    if not mejores:
        return SIN_RESPUESTA
    fuentes = ", ".join(dict.fromkeys(nombre for _, _, nombre in mejores))
    return " ".join(frase for _, frase, _ in mejores) + f"\n\n📎 Fuente: {fuentes}"

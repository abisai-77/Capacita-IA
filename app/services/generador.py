import re


def generar_modulos(texto: str) -> list[dict]:
    frases = [f for f in re.split(r"(?<=[.!?])\s+", texto) if len(f.strip()) > 10]
    if not frases:
        return [{"titulo": "Módulo 1. Introducción", "cuerpo": texto[:800] or "Contenido del módulo", "duracion_min": 10}]
    cantidad = min(3, max(1, -(-len(frases) // 2)))
    por_modulo = -(-len(frases) // cantidad)
    modulos = []
    for i in range(cantidad):
        grupo = frases[i * por_modulo : (i + 1) * por_modulo]
        if not grupo:
            continue
        palabras = " ".join(grupo[0].split()[:6])
        modulos.append({
            "titulo": f"Módulo {len(modulos) + 1}. {palabras}…",
            "cuerpo": " ".join(grupo),
            "duracion_min": max(5, len(" ".join(grupo)) // 300),
        })
    return modulos

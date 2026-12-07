"""Genera y califica evaluaciones reales a partir del contenido de los módulos."""
import random
import re

UMBRAL_APROBACION = 80


def _frases(texto: str) -> list[str]:
    return [f.strip() for f in re.split(r"(?<=[.!?])\s+", texto or "") if len(f.strip()) > 15]


def frase_clave(modulo) -> str:
    frases = _frases(modulo.cuerpo)
    return frases[0] if frases else modulo.titulo


def generar_preguntas(modulos: list, limite: int = 5) -> list[dict]:
    preguntas = []
    for m in modulos[:limite]:
        correcta = frase_clave(m)
        otros = [om for om in modulos if om.id != m.id]
        distractores = [frase_clave(om) for om in otros]
        opciones = [correcta] + distractores[:2]
        random.shuffle(opciones)
        preguntas.append(
            {
                "modulo_id": m.id,
                "modulo_titulo": m.titulo,
                "pregunta": f'¿Qué aprendiste en el módulo "{m.titulo}"?',
                "opciones": opciones,
            }
        )
    return preguntas


def calificar(modulos: list, respuestas: dict[int, str]) -> tuple[int, bool]:
    por_id = {m.id: m for m in modulos}
    total = 0
    correctas = 0
    for modulo_id, texto in respuestas.items():
        modulo = por_id.get(modulo_id)
        if modulo is None:
            continue
        total += 1
        if texto.strip() == frase_clave(modulo).strip():
            correctas += 1
    if total == 0:
        return 0, False
    puntaje = round(correctas / total * 100)
    return puntaje, puntaje >= UMBRAL_APROBACION

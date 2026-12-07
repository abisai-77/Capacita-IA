"""Política de contraseñas seguras compartida entre schemas y endpoints."""
import re

REGEX_MAYUS = re.compile(r"[A-Z]")
REGEX_NUM = re.compile(r"[0-9]")
REGEX_SIMBOLO = re.compile(r"[^A-Za-z0-9]")

LONGITUD_MIN = 12
LONGITUD_MAX = 16


def tiene_secuencia_numerica(password: str) -> bool:
    """Detecta 3+ dígitos consecutivos ascendentes o descendentes (123, 456, 321...)."""
    for i in range(len(password) - 2):
        tramo = password[i:i + 3]
        if tramo.isdigit():
            n0, n1, n2 = int(tramo[0]), int(tramo[1]), int(tramo[2])
            if (n1 - n0 == 1 and n2 - n1 == 1) or (n0 - n1 == 1 and n1 - n2 == 1):
                return True
    return False


def contiene_dato_personal(password: str, username: str = "", email: str | None = None) -> bool:
    pw_lower = password.lower()
    partes = []
    if username:
        partes.append(username.lower())
    if email:
        email_lower = email.lower()
        partes.append(email_lower)
        partes.append(email_lower.split("@")[0])
    return any(len(p) >= 3 and p in pw_lower for p in partes)


def validar_password(password: str, username: str = "", email: str | None = None) -> list[str]:
    """Devuelve la lista de reglas que la contraseña NO cumple (vacía = contraseña válida)."""
    errores = []
    if not (LONGITUD_MIN <= len(password) <= LONGITUD_MAX):
        errores.append(f"Debe tener entre {LONGITUD_MIN} y {LONGITUD_MAX} caracteres")
    if not REGEX_MAYUS.search(password):
        errores.append("Debe incluir al menos una letra mayúscula")
    if not REGEX_NUM.search(password):
        errores.append("Debe incluir al menos un número")
    if not REGEX_SIMBOLO.search(password):
        errores.append("Debe incluir al menos un símbolo (!@#$...)")
    if tiene_secuencia_numerica(password):
        errores.append("No debe contener números consecutivos (ej. 123, 456, 987)")
    if contiene_dato_personal(password, username, email):
        errores.append("No debe contener tu usuario o correo")
    return errores

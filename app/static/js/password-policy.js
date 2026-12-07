// Política de contraseñas seguras — debe reflejar app/password_policy.py
const LONGITUD_MIN = 12;
const LONGITUD_MAX = 16;

function tieneSecuenciaNumerica(password) {
  for (let i = 0; i < password.length - 2; i++) {
    const tramo = password.slice(i, i + 3);
    if (/^\d{3}$/.test(tramo)) {
      const [n0, n1, n2] = [...tramo].map(Number);
      if ((n1 - n0 === 1 && n2 - n1 === 1) || (n0 - n1 === 1 && n1 - n2 === 1)) return true;
    }
  }
  return false;
}

function contieneDatoPersonal(password, username = '', email = '') {
  const pw = password.toLowerCase();
  const partes = [];
  if (username) partes.push(username.toLowerCase());
  if (email) {
    partes.push(email.toLowerCase());
    partes.push(email.toLowerCase().split('@')[0]);
  }
  return partes.some(p => p.length >= 3 && pw.includes(p));
}

export const REGLAS = [
  {
    key: 'longitud',
    label: `${LONGITUD_MIN}-${LONGITUD_MAX} caracteres`,
    test: pw => pw.length >= LONGITUD_MIN && pw.length <= LONGITUD_MAX,
  },
  { key: 'mayus', label: 'Al menos una mayúscula', test: pw => /[A-Z]/.test(pw) },
  { key: 'num', label: 'Al menos un número', test: pw => /[0-9]/.test(pw) },
  { key: 'simbolo', label: 'Al menos un símbolo (!@#$...)', test: pw => /[^A-Za-z0-9]/.test(pw) },
  {
    key: 'secuencia',
    label: 'Sin números consecutivos (123, 987...)',
    test: pw => pw.length === 0 || !tieneSecuenciaNumerica(pw),
  },
  {
    key: 'personal',
    label: 'No debe contener tu usuario o correo',
    test: (pw, username, email) => pw.length === 0 || !contieneDatoPersonal(pw, username, email),
  },
];

export function evaluarPassword(password, username = '', email = '') {
  return REGLAS.map(r => ({ key: r.key, label: r.label, ok: r.test(password, username, email) }));
}

export function passwordEsValida(password, username = '', email = '') {
  return password.length > 0 && evaluarPassword(password, username, email).every(r => r.ok);
}

export function checklistHTML(password = '', username = '', email = '') {
  if (!password) return '';
  const items = evaluarPassword(password, username, email);
  return `<ul class="pw-checklist">${items.map(i => `
    <li class="${i.ok ? 'ok' : ''}">
      <span class="pw-dot">${i.ok ? '✓' : '○'}</span> ${i.label}
    </li>`).join('')}</ul>`;
}

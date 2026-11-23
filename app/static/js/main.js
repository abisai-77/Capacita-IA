import { api } from './api.js';
import { esc } from './utils.js';
import { home } from './home.js';
import { docs } from './docs.js';
import { courses } from './courses.js';
import { chat } from './chat.js';
import { users } from './users.js';
import { evaluaciones } from './evaluaciones.js';

const VIEWS = { home, docs, cursos: courses, chat, usuarios: users, evaluaciones };

const NAV_ADMIN = [
  { v: 'home',      icon: '🏠', label: 'Inicio' },
  { v: 'docs',      icon: '📄', label: 'Documentos' },
  { v: 'cursos',    icon: '🎓', label: 'Cursos' },
  { v: 'chat',      icon: '💬', label: 'Chat IA' },
  { v: 'evaluaciones', icon: '📊', label: 'Evaluaciones' },
  { v: 'usuarios',  icon: '👥', label: 'Usuarios' },
  { sep: true },
  { v: 'config',    icon: '⚙️', label: 'Configuración', disabled: true },
  { v: 'ayuda',     icon: '❓', label: 'Ayuda', disabled: true },
];

const NAV_EMPLEADO = [
  { v: 'home',      icon: '🏠', label: 'Inicio' },
  { v: 'cursos',    icon: '🎓', label: 'Mis Cursos' },
  { v: 'chat',      icon: '💬', label: 'Chat IA' },
  { v: 'evaluaciones', icon: '📊', label: 'Evaluaciones' },
  { sep: true },
  { v: 'usuarios',  icon: '👤', label: 'Mi Perfil' },
  { v: 'ayuda',     icon: '❓', label: 'Ayuda', disabled: true },
];

let currentUser = null;

function buildNav(role) {
  const items = role === 'admin' ? NAV_ADMIN : NAV_EMPLEADO;
  document.getElementById('nav').innerHTML = items.map(it => {
    if (it.sep) return '<div class="nav-sep"></div>';
    if (it.disabled) return `<button class="nav-item" style="opacity:.4;cursor:default"><span class="icon">${it.icon}</span><span>${it.label}</span></button>`;
    return `<button class="nav-item" data-v="${it.v}"><span class="icon">${it.icon}</span><span>${it.label}</span></button>`;
  }).join('');
  document.getElementById('nav').addEventListener('click', e => {
    const b = e.target.closest('[data-v]');
    if (b) go(b.dataset.v);
  });
}

async function go(v, opt) {
  if (!VIEWS[v]) return;
  document.querySelectorAll('.nav-item[data-v]').forEach(b =>
    b.classList.toggle('active', b.dataset.v === v));
  try {
    await VIEWS[v](currentUser, go, opt);
  } catch (e) {
    document.getElementById('main').innerHTML =
      `<div class="card" style="color:var(--danger)">Error: ${esc(e.message)}</div>`;
  }
}

window._go = go;

function enterApp(user) {
  currentUser = user;
  document.getElementById('auth-wrap').classList.add('hide');
  document.getElementById('app').classList.remove('hide');
  // Sidebar user info
  const ini = user.nombre[0].toUpperCase();
  document.getElementById('side-avatar').textContent = ini;
  document.getElementById('side-name').textContent = user.nombre;
  document.getElementById('side-role').textContent = user.rol === 'admin' ? 'Administrador' : 'Empleado';
  buildNav(user.rol);
  go('home');
}

// ── Auth tabs ──────────────────────────────────────────────────────────────
document.getElementById('tab-login').addEventListener('click', () => switchTab('login'));
document.getElementById('tab-reg').addEventListener('click', () => switchTab('reg'));

function switchTab(t) {
  document.getElementById('tab-login').classList.toggle('active', t === 'login');
  document.getElementById('tab-reg').classList.toggle('active', t === 'reg');
  document.getElementById('form-login').classList.toggle('hide', t !== 'login');
  document.getElementById('form-reg').classList.toggle('hide', t !== 'reg');
}

// ── Login ──────────────────────────────────────────────────────────────────
async function login() {
  const un = document.getElementById('un').value.trim();
  const pw = document.getElementById('pw').value;
  document.getElementById('lerr').textContent = '';
  if (!un || !pw) { document.getElementById('lerr').textContent = 'Completa todos los campos'; return; }
  try {
    const user = await api('/auth/login', 'POST', { username: un, password: pw });
    document.getElementById('pw').value = '';
    enterApp(user);
  } catch (e) {
    document.getElementById('lerr').textContent = e.message;
  }
}
document.getElementById('lbtn').addEventListener('click', login);
document.getElementById('un').addEventListener('keydown', e => e.key === 'Enter' && login());
document.getElementById('pw').addEventListener('keydown', e => e.key === 'Enter' && login());

// ── Registro ───────────────────────────────────────────────────────────────
document.getElementById('rbtn').addEventListener('click', async () => {
  const rerr = document.getElementById('rerr');
  rerr.textContent = '';
  const data = {
    nombre: document.getElementById('rn').value.trim(),
    username: document.getElementById('run').value.trim(),
    email: document.getElementById('rem').value.trim() || null,
    area: document.getElementById('rar').value.trim() || null,
    rol: document.getElementById('rrol').value,
    password: document.getElementById('rpw').value,
  };
  if (!data.nombre || !data.username || !data.password) {
    rerr.textContent = 'Nombre, usuario y contraseña son obligatorios'; return;
  }
  if (data.password.length < 6) { rerr.textContent = 'La contraseña debe tener al menos 6 caracteres'; return; }
  try {
    const user = await api('/auth/registro', 'POST', data);
    enterApp(user);
  } catch (e) {
    rerr.textContent = e.message;
  }
});

// ── Logout ─────────────────────────────────────────────────────────────────
document.getElementById('out').addEventListener('click', async () => {
  await api('/auth/logout', 'POST').catch(() => {});
  location.reload();
});

// ── Auto-login ─────────────────────────────────────────────────────────────
(async () => {
  try {
    const user = await api('/auth/yo');
    enterApp(user);
  } catch {}
})();

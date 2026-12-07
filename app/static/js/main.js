import { api } from './api.js';
import { esc, wireAllPasswordToggles, toast } from './utils.js';
import { icon, ICONS } from './icons.js';
import { home } from './home.js';
import { docs } from './docs.js';
import { courses } from './courses.js';
import { chat } from './chat.js';
import { users } from './users.js';
import { evaluaciones } from './evaluaciones.js';
import { config } from './config.js';
import { ayuda } from './ayuda.js';
import { checklistHTML, passwordEsValida } from './password-policy.js';

const VIEWS = { home, docs, cursos: courses, chat, usuarios: users, evaluaciones, config, ayuda };

const NAV_ADMIN = [
  { v: 'home',         iconKey: 'home',     label: 'Inicio' },
  { v: 'docs',         iconKey: 'docs',     label: 'Documentos' },
  { v: 'cursos',       iconKey: 'courses',  label: 'Cursos' },
  { v: 'chat',         iconKey: 'chat',     label: 'Chat IA' },
  { v: 'evaluaciones', iconKey: 'eval',     label: 'Evaluaciones' },
  { v: 'usuarios',     iconKey: 'users',    label: 'Usuarios' },
  { sep: true },
  { v: 'config',       iconKey: 'settings', label: 'Configuración' },
  { v: 'ayuda',        iconKey: 'help',     label: 'Ayuda' },
];

const NAV_EMPLEADO = [
  { v: 'home',         iconKey: 'home',     label: 'Inicio' },
  { v: 'cursos',       iconKey: 'courses',  label: 'Mis Cursos' },
  { v: 'chat',         iconKey: 'chat',     label: 'Chat IA' },
  { v: 'evaluaciones', iconKey: 'eval',     label: 'Evaluaciones' },
  { sep: true },
  { v: 'config',       iconKey: 'settings', label: 'Configuración' },
  { v: 'ayuda',        iconKey: 'help',     label: 'Ayuda' },
];

let currentUser = null;

function buildNav(role) {
  const items = role === 'admin' ? NAV_ADMIN : NAV_EMPLEADO;
  document.getElementById('nav').innerHTML = items.map(it => {
    if (it.sep) return '<div class="nav-sep"></div>';
    return `<button class="nav-item" data-v="${it.v}">
      <span class="icon">${icon(it.iconKey)}</span>
      <span>${it.label}</span>
    </button>`;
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

function buildTopbar() {
  const topbar = document.getElementById('topbar');
  if (!topbar) return;
  const dark = localStorage.getItem('theme') === 'dark';
  const themeIcon = () => document.documentElement.getAttribute('data-theme') === 'dark'
    ? icon('sun') : icon('moon');

  topbar.innerHTML = `
    <button class="topbar-btn" id="notif-btn" title="Notificaciones">
      ${icon('bell')}
      <span class="notif-badge" id="notif-dot" style="display:none"></span>
    </button>
    <button class="topbar-btn" id="theme-btn" title="${dark ? 'Modo claro' : 'Modo oscuro'}">
      ${dark ? icon('sun') : icon('moon')}
    </button>`;

  document.getElementById('theme-btn').addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const next = isDark ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    document.getElementById('theme-btn').title = next === 'dark' ? 'Modo claro' : 'Modo oscuro';
    document.getElementById('theme-btn').innerHTML = next === 'dark' ? icon('sun') : icon('moon');
  });

  document.getElementById('notif-btn').addEventListener('click', () => {
    document.getElementById('notif-dot').style.display = 'none';
    go('home');
  });
}

function enterApp(user) {
  currentUser = user;
  document.getElementById('auth-wrap').classList.add('hide');
  document.getElementById('app').classList.remove('hide');
  document.getElementById('side-avatar').textContent = user.nombre[0].toUpperCase();
  document.getElementById('side-name').textContent = user.nombre;
  document.getElementById('side-role').textContent = user.rol === 'admin' ? 'Administrador' : 'Empleado';
  document.getElementById('out').innerHTML = `${icon('logout')} Cerrar sesión`;
  // Aplicar tema guardado
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme) document.documentElement.setAttribute('data-theme', savedTheme);
  buildTopbar();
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
  document.getElementById('form-forgot').classList.toggle('hide', t !== 'forgot');
  document.querySelector('.auth-tabs').classList.toggle('hide', t === 'forgot');
}

document.getElementById('link-forgot').addEventListener('click', () => switchTab('forgot'));
document.getElementById('link-back-login').addEventListener('click', () => switchTab('login'));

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
function actualizarChecklistRegistro() {
  const pw = document.getElementById('rpw').value;
  const username = document.getElementById('run').value.trim();
  const email = document.getElementById('rem').value.trim();
  document.getElementById('rpw-checklist').innerHTML = checklistHTML(pw, username, email);
}
['rpw', 'run', 'rem'].forEach(id =>
  document.getElementById(id).addEventListener('input', actualizarChecklistRegistro));
actualizarChecklistRegistro();

document.getElementById('rbtn').addEventListener('click', async () => {
  const rerr = document.getElementById('rerr');
  rerr.textContent = '';
  const data = {
    nombre:   document.getElementById('rn').value.trim(),
    username: document.getElementById('run').value.trim(),
    email:    document.getElementById('rem').value.trim() || null,
    area:     document.getElementById('rar').value.trim() || null,
    rol:      document.getElementById('rrol').value,
    password: document.getElementById('rpw').value,
  };
  if (!data.nombre || !data.username || !data.password) {
    rerr.textContent = 'Nombre, usuario y contraseña son obligatorios'; return;
  }
  if (data.password !== document.getElementById('rpw2').value) {
    rerr.textContent = 'Las contraseñas no coinciden'; return;
  }
  if (!passwordEsValida(data.password, data.username, data.email || '')) {
    rerr.textContent = 'La contraseña no cumple todos los requisitos'; return;
  }
  try {
    const user = await api('/auth/registro', 'POST', data);
    enterApp(user);
  } catch (e) {
    rerr.textContent = e.message;
  }
});

// ── Olvidé mi contraseña (requiere usuario + contraseña actual) ────────────
function actualizarChecklistForgot() {
  const pw = document.getElementById('fpw-nueva').value;
  const username = document.getElementById('fun').value.trim();
  document.getElementById('fpw-checklist').innerHTML = checklistHTML(pw, username, '');
}
['fpw-nueva', 'fun'].forEach(id =>
  document.getElementById(id).addEventListener('input', actualizarChecklistForgot));
actualizarChecklistForgot();

document.getElementById('fbtn').addEventListener('click', async () => {
  const ferr = document.getElementById('ferr');
  ferr.textContent = '';
  const username = document.getElementById('fun').value.trim();
  const actual = document.getElementById('fpw-actual').value;
  const nueva = document.getElementById('fpw-nueva').value;
  const confirm = document.getElementById('fpw-confirm').value;
  if (!username || !actual || !nueva) { ferr.textContent = 'Completa todos los campos'; return; }
  if (nueva !== confirm) { ferr.textContent = 'Las contraseñas no coinciden'; return; }
  if (!passwordEsValida(nueva, username, '')) { ferr.textContent = 'La nueva contraseña no cumple todos los requisitos'; return; }
  try {
    await api('/auth/cambiar-password', 'POST', { username, actual, nueva });
    toast('Contraseña actualizada, ya puedes iniciar sesión');
    document.getElementById('fpw-actual').value = '';
    document.getElementById('fpw-nueva').value = '';
    document.getElementById('fpw-confirm').value = '';
    switchTab('login');
  } catch (e) {
    ferr.textContent = e.message;
  }
});

wireAllPasswordToggles();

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

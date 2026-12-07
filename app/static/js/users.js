import { api } from './api.js';
import { header, esc, loading, toast, wireAllPasswordToggles } from './utils.js';
import { icon } from './icons.js';
import { checklistHTML, passwordEsValida } from './password-policy.js';

export async function users(user, go) {
  if (user.rol !== 'admin') {
    // Perfil del empleado
    header('Mi Perfil', 'Información de tu cuenta');
    document.getElementById('main').innerHTML = `
      <div class="card" style="max-width:560px;margin:0 auto">
        <div style="display:flex;align-items:center;gap:16px;margin-bottom:20px">
          <div class="user-avatar" style="width:56px;height:56px;font-size:22px">${user.nombre[0]}</div>
          <div>
            <div style="font-size:18px;font-weight:700">${esc(user.nombre)}</div>
            <div style="color:var(--text-soft);font-size:13px">${esc(user.email || user.username)}</div>
            <div style="color:var(--text-soft);font-size:13px">Área: ${esc(user.area || 'Sin asignar')}</div>
          </div>
        </div>
        <button class="btn btn-dark" onclick="window._go('config')" style="display:flex;align-items:center;gap:8px">
          ${icon('settings')} Ir a Configuración
        </button>
      </div>`;
    return;
  }

  // Admin: lista de usuarios
  header('Usuarios', 'Gestión de cuentas del sistema',
    `<button class="btn btn-dark" id="btn-nuevo-usuario" style="display:flex;align-items:center;gap:8px">
      ${icon('plus')} Nuevo usuario
    </button>`);
  const main = document.getElementById('main');
  loading(main, 'table');
  const lista = await api('/usuarios').catch(() => []);

  main.innerHTML = `
    <div class="section-tabs">
      <button class="section-tab active" data-tab="empleado">${icon('user')} Usuarios</button>
      <button class="section-tab" data-tab="admin">${icon('lock')} Administradores</button>
    </div>
    <div style="margin-bottom:14px">
      <div class="search-bar">
        ${icon('search')}
        <input id="u-q" placeholder="Buscar usuario…">
      </div>
    </div>
    <div class="card" style="padding:0;overflow:hidden">
      <table style="width:100%;border-collapse:collapse">
        <thead>
          <tr style="background:var(--gray-100);font-size:12px;color:var(--text-soft);text-transform:uppercase;letter-spacing:.04em">
            <th style="padding:11px 16px;text-align:left">Usuario</th>
            <th style="padding:11px 16px;text-align:left">Área</th>
            <th style="padding:11px 16px;text-align:left">Rol</th>
            <th style="padding:11px 16px;text-align:left">Registrado</th>
            <th style="padding:11px 16px;text-align:left">Estado</th>
            <th style="padding:11px 16px;text-align:center">Acciones</th>
          </tr>
        </thead>
        <tbody id="u-tbody">
          ${renderRows(lista.filter(u => u.rol === 'empleado'), user)}
        </tbody>
      </table>
    </div>`;

  let tabActual = 'empleado';
  function refrescar() {
    const q = document.getElementById('u-q').value.toLowerCase();
    const filtrada = lista
      .filter(u => u.rol === tabActual)
      .filter(u => u.nombre.toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q));
    document.getElementById('u-tbody').innerHTML = renderRows(filtrada, user);
    bindAcciones(user, lista, go);
  }

  document.getElementById('u-q').addEventListener('input', refrescar);
  document.querySelectorAll('.section-tab').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.section-tab').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    tabActual = b.dataset.tab;
    refrescar();
  }));

  bindAcciones(user, lista, go);

  document.getElementById('btn-nuevo-usuario')?.addEventListener('click', () => {
    mostrarFormNuevo(user, go, tabActual);
  });
}

function renderRows(lista, yo) {
  if (!lista.length) return '<tr><td colspan="6" style="padding:30px;text-align:center;color:var(--text-soft)">Sin usuarios</td></tr>';
  return lista.map(u => `
    <tr style="border-top:1px solid var(--bd);font-size:14px" data-uid="${u.id}">
      <td style="padding:11px 16px">
        <div style="display:flex;align-items:center;gap:10px">
          <div class="user-avatar" style="width:34px;height:34px;font-size:14px">${u.nombre[0]}</div>
          <div>
            <div style="font-weight:600">${esc(u.nombre)}</div>
            <div style="font-size:12px;color:var(--text-soft)">${esc(u.email || u.username)}</div>
          </div>
        </div>
      </td>
      <td style="padding:11px 16px;color:var(--text-soft)">${esc(u.area || '—')}</td>
      <td style="padding:11px 16px">
        <span class="badge ${u.rol === 'admin' ? 'badge-purple' : 'badge-blue'}">${u.rol}</span>
      </td>
      <td style="padding:11px 16px;color:var(--text-soft);font-size:13px">${new Date(u.creado).toLocaleDateString('es-MX')}</td>
      <td style="padding:11px 16px">
        <span class="badge badge-green" style="display:inline-flex;align-items:center;gap:4px">
          <span style="width:6px;height:6px;border-radius:50%;background:currentColor;display:inline-block"></span>
          Activo
        </span>
      </td>
      <td style="padding:11px 16px;text-align:center">
        <div style="display:flex;justify-content:center;gap:6px">
          ${u.id !== yo.id ? `
            <button class="btn btn-danger btn-sm del-u" data-uid="${u.id}" data-unombre="${esc(u.nombre)}"
              title="Eliminar usuario" style="display:flex;align-items:center;gap:5px;padding:5px 10px">
              ${icon('trash')} Eliminar
            </button>` : `
            <span style="font-size:12px;color:var(--text-soft);padding:5px 10px">Tu cuenta</span>`}
        </div>
      </td>
    </tr>`).join('');
}

function bindAcciones(yo, lista, go) {
  document.querySelectorAll('.del-u').forEach(btn => {
    btn.addEventListener('click', async () => {
      const uid = btn.dataset.uid;
      const nombre = btn.dataset.unombre;
      if (!confirm(`¿Eliminar al usuario "${nombre}"? Esta acción no se puede deshacer.`)) return;
      btn.disabled = true;
      try {
        await api(`/usuarios/${uid}`, 'DELETE');
        toast('Usuario eliminado');
        // Quitar fila
        document.querySelector(`tr[data-uid="${uid}"]`)?.remove();
      } catch (e) {
        toast('Error: ' + (e.message || 'No se pudo eliminar'));
        btn.disabled = false;
      }
    });
  });
}

function mostrarFormNuevo(yo, go, rolPreseleccionado = 'empleado') {
  const overlay = document.createElement('div');
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:999;display:flex;align-items:center;justify-content:center;padding:20px';
  overlay.innerHTML = `
    <div class="card" style="width:min(460px,100%);max-height:90vh;overflow-y:auto;position:relative">
      <button id="close-modal" style="position:absolute;top:12px;right:12px;background:none;border:none;cursor:pointer;color:var(--text-soft)">
        ${icon('x')}
      </button>
      <h3 style="margin-bottom:16px">Nuevo usuario</h3>
      <div class="inline-form">
        <label>Nombre completo</label>
        <input id="nu-nombre" class="form-input" placeholder="Ana Torres">
        <label>Usuario</label>
        <input id="nu-user" class="form-input" placeholder="ana.torres">
        <label>Correo</label>
        <input id="nu-email" class="form-input" type="email" placeholder="ana@empresa.com">
        <label>Área</label>
        <input id="nu-area" class="form-input" placeholder="Administración">
        <label>Rol</label>
        <select id="nu-rol" class="form-input">
          <option value="empleado">Empleado</option>
          <option value="admin">Administrador</option>
        </select>
        <label>Contraseña temporal</label>
        <input id="nu-pw" class="form-input" type="password" autocomplete="new-password" placeholder="Crea una contraseña segura">
        <div id="nu-pw-checklist"></div>
      </div>
      <div style="display:flex;gap:10px;margin-top:16px">
        <button class="btn btn-outline" id="cancel-modal">Cancelar</button>
        <button class="btn btn-dark" id="crear-u-btn" style="display:flex;align-items:center;gap:8px">
          ${icon('plus')} Crear usuario
        </button>
      </div>
      <div class="auth-err" id="nu-err"></div>
    </div>`;
  document.body.appendChild(overlay);
  document.getElementById('nu-rol').value = rolPreseleccionado;

  const actualizarChecklist = () => {
    document.getElementById('nu-pw-checklist').innerHTML = checklistHTML(
      document.getElementById('nu-pw').value,
      document.getElementById('nu-user').value.trim(),
      document.getElementById('nu-email').value.trim()
    );
  };
  ['nu-pw', 'nu-user', 'nu-email'].forEach(id =>
    document.getElementById(id).addEventListener('input', actualizarChecklist));
  actualizarChecklist();
  wireAllPasswordToggles(overlay);

  const close = () => overlay.remove();
  overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
  document.getElementById('close-modal').addEventListener('click', close);
  document.getElementById('cancel-modal').addEventListener('click', close);
  document.getElementById('crear-u-btn').addEventListener('click', async () => {
    const btn = document.getElementById('crear-u-btn');
    const err = document.getElementById('nu-err');
    err.textContent = '';
    const data = {
      nombre:   document.getElementById('nu-nombre').value.trim(),
      username: document.getElementById('nu-user').value.trim(),
      email:    document.getElementById('nu-email').value.trim() || null,
      area:     document.getElementById('nu-area').value.trim() || null,
      rol:      document.getElementById('nu-rol').value,
      password: document.getElementById('nu-pw').value,
    };
    if (!data.nombre || !data.username || !data.password) {
      err.textContent = 'Nombre, usuario y contraseña son obligatorios'; return;
    }
    if (!passwordEsValida(data.password, data.username, data.email || '')) {
      err.textContent = 'La contraseña no cumple todos los requisitos'; return;
    }
    btn.disabled = true;
    try {
      await api('/usuarios', 'POST', data);
      close();
      toast('Usuario creado');
      users(yo, go);
    } catch (e) {
      err.textContent = e.message || 'No se pudo crear el usuario';
      btn.disabled = false;
    }
  });
}

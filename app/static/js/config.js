import { api } from './api.js';
import { header, esc, toast, wireAllPasswordToggles } from './utils.js';
import { icon } from './icons.js';
import { checklistHTML, passwordEsValida } from './password-policy.js';

export async function config(user, go) {
  header('Configuración', 'Ajusta tu perfil y preferencias de cuenta');
  const main = document.getElementById('main');

  main.innerHTML = `
    <div style="max-width:680px;margin:0 auto;display:flex;flex-direction:column;gap:16px">

      <!-- Perfil -->
      <div class="card">
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:20px">
          <div class="user-avatar" style="width:56px;height:56px;font-size:22px;flex-shrink:0">${user.nombre[0]}</div>
          <div>
            <div style="font-size:17px;font-weight:700">${esc(user.nombre)}</div>
            <div style="color:var(--text-soft);font-size:13px">${esc(user.email || '—')}</div>
            <span class="badge ${user.rol === 'admin' ? 'badge-purple' : 'badge-blue'}" style="margin-top:4px">${user.rol}</span>
          </div>
        </div>
        <h3 style="margin-bottom:14px">Información personal</h3>
        <div class="inline-form">
          <label>Nombre completo</label>
          <input id="cfg-nombre" class="form-input" value="${esc(user.nombre)}" placeholder="Tu nombre completo">
          <label>Correo electrónico</label>
          <input id="cfg-email" class="form-input" type="email" value="${esc(user.email || '')}" placeholder="correo@empresa.com">
          <label>Área / Departamento</label>
          <input id="cfg-area" class="form-input" value="${esc(user.area || '')}" placeholder="Administración, Ventas…">
          <button class="btn btn-dark" id="save-perfil" style="margin-top:8px;display:flex;align-items:center;gap:8px">
            ${icon('check')} Guardar cambios
          </button>
          <div class="auth-err" id="perfil-err"></div>
        </div>
      </div>

      <!-- Cambiar contraseña -->
      <div class="card">
        <h3 style="display:flex;align-items:center;gap:8px;margin-bottom:14px">
          ${icon('lock')} Cambiar contraseña
        </h3>
        <div class="inline-form">
          <label>Contraseña actual</label>
          <input id="pw-actual" class="form-input" type="password" placeholder="••••••••" autocomplete="current-password">
          <label>Nueva contraseña</label>
          <input id="pw-nueva" class="form-input" type="password" placeholder="Crea una contraseña segura" autocomplete="new-password">
          <div id="pw-checklist"></div>
          <label>Confirmar contraseña</label>
          <input id="pw-confirm" class="form-input" type="password" placeholder="Repite la nueva contraseña" autocomplete="new-password">
          <button class="btn btn-dark" id="save-pw" style="margin-top:8px;display:flex;align-items:center;gap:8px">
            ${icon('key')} Actualizar contraseña
          </button>
          <div class="auth-err" id="pw-err"></div>
        </div>
      </div>

      <!-- Preferencias de notificaciones (cosmético) -->
      <div class="card">
        <h3 style="display:flex;align-items:center;gap:8px;margin-bottom:14px">
          ${icon('bell')} Notificaciones
        </h3>
        <div style="display:flex;flex-direction:column;gap:12px">
          ${['Recordatorios de curso pendiente','Resultados de evaluaciones','Nuevos cursos asignados'].map((label, i) => `
            <label style="display:flex;align-items:center;gap:12px;cursor:pointer;font-size:14px">
              <input type="checkbox" class="notif-chk" ${i < 2 ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--green-pri)">
              ${label}
            </label>`).join('')}
          <button class="btn btn-outline" style="align-self:flex-start;margin-top:4px" onclick="toast && toast('Preferencias guardadas')">Guardar</button>
        </div>
      </div>

      ${user.rol === 'admin' ? `
      <!-- Configuración del sistema (solo admin) -->
      <div class="card">
        <h3 style="display:flex;align-items:center;gap:8px;margin-bottom:14px">
          ${icon('settings')} Sistema
        </h3>
        <div style="display:flex;flex-direction:column;gap:14px;font-size:14px">
          <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--bd)">
            <div><div style="font-weight:600">Permitir auto-registro</div><div style="color:var(--text-soft);font-size:12px">Los empleados pueden crear su cuenta desde la pantalla de login</div></div>
            <label class="toggle-wrap">
              <input type="checkbox" checked style="accent-color:var(--green-pri)">
            </label>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--bd)">
            <div><div style="font-weight:600">Requerir aprobación para cursos</div><div style="color:var(--text-soft);font-size:12px">Los cursos nuevos se publican solo después de revisión</div></div>
            <label class="toggle-wrap">
              <input type="checkbox" style="accent-color:var(--green-pri)">
            </label>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0">
            <div><div style="font-weight:600">Base de datos</div><div style="color:var(--text-soft);font-size:12px">MySQL · MongoDB activos</div></div>
            <span class="badge badge-green">● Conectado</span>
          </div>
        </div>
      </div>` : ''}

    </div>`;

  document.getElementById('save-perfil').addEventListener('click', async () => {
    const btn = document.getElementById('save-perfil');
    const err = document.getElementById('perfil-err');
    err.textContent = '';
    btn.disabled = true;
    try {
      await api('/usuarios/yo/actualizar', 'PATCH', {
        nombre: document.getElementById('cfg-nombre').value.trim(),
        email:  document.getElementById('cfg-email').value.trim(),
        area:   document.getElementById('cfg-area').value.trim(),
      });
      toast('Perfil actualizado');
    } catch (e) {
      err.textContent = e.message || 'No se pudo guardar';
    }
    btn.disabled = false;
  });

  const actualizarChecklist = () => {
    const nueva = document.getElementById('pw-nueva').value;
    document.getElementById('pw-checklist').innerHTML = checklistHTML(nueva, user.username, user.email || '');
  };
  actualizarChecklist();
  document.getElementById('pw-nueva').addEventListener('input', actualizarChecklist);
  wireAllPasswordToggles(main);

  document.getElementById('save-pw').addEventListener('click', async () => {
    const btn = document.getElementById('save-pw');
    const err = document.getElementById('pw-err');
    err.textContent = '';
    const nueva = document.getElementById('pw-nueva').value;
    const confirm = document.getElementById('pw-confirm').value;
    if (nueva !== confirm) { err.textContent = 'Las contraseñas no coinciden'; return; }
    if (!passwordEsValida(nueva, user.username, user.email || '')) { err.textContent = 'La nueva contraseña no cumple con los requisitos de seguridad'; return; }
    btn.disabled = true;
    try {
      await api('/usuarios/yo/password', 'PATCH', {
        actual: document.getElementById('pw-actual').value,
        nueva,
      });
      toast('Contraseña actualizada');
      document.getElementById('pw-actual').value = '';
      document.getElementById('pw-nueva').value = '';
      document.getElementById('pw-confirm').value = '';
    } catch (e) {
      err.textContent = e.message || 'Contraseña actual incorrecta';
    }
    btn.disabled = false;
  });
}

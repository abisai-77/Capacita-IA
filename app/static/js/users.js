import { api } from './api.js';
import { header, esc, loading } from './utils.js';

export async function users(user, go) {
  if (user.rol !== 'admin') {
    // Show profile for non-admin
    header('Mi Perfil', 'Información de tu cuenta');
    document.getElementById('main').innerHTML = `
      <div class="card" style="max-width:500px">
        <div style="display:flex;align-items:center;gap:16px;margin-bottom:20px">
          <div class="user-avatar" style="width:56px;height:56px;font-size:22px">${user.nombre[0]}</div>
          <div>
            <div style="font-size:18px;font-weight:700">${esc(user.nombre)}</div>
            <div style="color:var(--text-soft);font-size:13px">${esc(user.email || user.username)}</div>
            <div style="color:var(--text-soft);font-size:13px">Área: ${esc(user.area || 'Sin asignar')}</div>
          </div>
        </div>
        <h3>Cambiar contraseña</h3>
        <div class="inline-form">
          <label>Contraseña actual</label><input type="password" placeholder="••••••••">
          <label>Nueva contraseña</label><input type="password" placeholder="••••••••">
          <label>Confirmar contraseña</label><input type="password" placeholder="••••••••">
          <button class="btn btn-dark" style="margin-top:4px">Actualizar contraseña</button>
        </div>
      </div>`;
    return;
  }

  header('Usuarios', 'Gestión de usuarios del sistema', `<button class="btn btn-dark" disabled>+ Invitar</button>`);
  const main = document.getElementById('main');
  loading(main);
  const lista = await api('/usuarios').catch(() => []);

  main.innerHTML = `
    <div class="card" style="padding:0;overflow:hidden">
      <table style="width:100%;border-collapse:collapse">
        <thead>
          <tr style="background:var(--gray-100);font-size:13px;color:var(--text-soft)">
            <th style="padding:12px 16px;text-align:left">Usuario</th>
            <th style="padding:12px 16px;text-align:left">Área</th>
            <th style="padding:12px 16px;text-align:left">Rol</th>
            <th style="padding:12px 16px;text-align:left">Registrado</th>
            <th style="padding:12px 16px;text-align:left">Estado</th>
          </tr>
        </thead>
        <tbody>
          ${lista.length ? lista.map(u => `
            <tr style="border-top:1px solid var(--bd);font-size:14px">
              <td style="padding:12px 16px">
                <div style="display:flex;align-items:center;gap:10px">
                  <div class="user-avatar" style="width:34px;height:34px;font-size:14px">${u.nombre[0]}</div>
                  <div>
                    <div style="font-weight:600">${esc(u.nombre)}</div>
                    <div style="font-size:12px;color:var(--text-soft)">${esc(u.email || u.username)}</div>
                  </div>
                </div>
              </td>
              <td style="padding:12px 16px">${esc(u.area || '—')}</td>
              <td style="padding:12px 16px">
                <span class="badge ${u.rol === 'admin' ? 'badge-purple' : 'badge-blue'}">${u.rol}</span>
              </td>
              <td style="padding:12px 16px">${new Date(u.creado).toLocaleDateString('es-MX')}</td>
              <td style="padding:12px 16px"><span class="badge badge-green">● Activo</span></td>
            </tr>`).join('') : '<tr><td colspan="5" style="padding:30px;text-align:center;color:var(--text-soft)">Sin usuarios</td></tr>'}
        </tbody>
      </table>
    </div>`;
}

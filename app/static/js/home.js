import { api } from './api.js';
import { header, esc, loading } from './utils.js';

export async function home(user, go) {
  header('¡Hola, ' + user.nombre.split(' ')[0] + '!',
    'Aquí tienes tus capacitaciones pendientes y tu asistente para resolver dudas del trabajo');
  const main = document.getElementById('main');
  loading(main);

  let stats = {}, progreso = [], actividad = [];
  try { stats = await api('/estadisticas'); } catch {}
  try { progreso = await api('/usuarios/progreso'); } catch {}

  const isAdmin = user.rol === 'admin';

  if (isAdmin) {
    // Admin dashboard
    main.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-num">${stats.usuarios ?? 0}</div><div class="kpi-label">Usuarios registrados</div></div>
        <div class="kpi-card"><div class="kpi-num">${stats.cursos ?? 0}</div><div class="kpi-label">Cursos creados</div></div>
        <div class="kpi-card"><div class="kpi-num">${stats.aprobados ?? 0}</div><div class="kpi-label">Evaluaciones aprobadas</div></div>
      </div>
      <div class="grid-2">
        <div class="card">
          <h3>Actividad reciente</h3>
          <div id="act-list"><div style="color:var(--text-soft);font-size:13px">Sin actividad reciente</div></div>
        </div>
        <div class="card" style="display:flex;flex-direction:column;gap:12px">
          <h3>Acciones rápidas</h3>
          <button class="btn btn-dark" onclick="window._go('cursos')">🎓 Gestionar cursos</button>
          <button class="btn btn-dark" onclick="window._go('docs')">📄 Subir documento</button>
          <button class="btn btn-outline" onclick="window._go('usuarios')">👥 Ver usuarios</button>
        </div>
      </div>`;
    if (stats.actividad?.length) {
      document.getElementById('act-list').innerHTML = stats.actividad.map(a =>
        `<div style="display:flex;gap:8px;padding:8px 0;border-bottom:1px solid var(--bd);font-size:13px">
          <span>${a.icono}</span><span>${esc(a.texto)}</span>
        </div>`).join('');
    }
  } else {
    // Employee dashboard
    const actual = progreso.find(c => c.pct > 0 && c.pct < 100);
    const pendientes = progreso.filter(c => c.pct === 0).length;
    main.innerHTML = `
      <div class="grid-2" style="margin-bottom:20px">
        <div class="card" style="position:relative;overflow:hidden">
          <div style="font-size:17px;font-weight:700;margin-bottom:4px">Tu Curso Actual</div>
          ${actual ? `
            <div style="font-size:15px;font-weight:600;margin-bottom:8px">${esc(actual.titulo)}</div>
            <div style="margin-bottom:6px">
              <div class="progress-wrap"><div class="progress-bar" style="width:${actual.pct}%"></div></div>
            </div>
            <div style="color:var(--text-soft);font-size:13px;margin-bottom:14px">Llevas <strong>${actual.pct}%</strong> completo · Te falta 1 módulo de 10 min</div>
            <button class="btn btn-dark" onclick="window._go('cursos')">🚀 Continuar</button>
          ` : `
            <div style="color:var(--text-soft);font-size:14px;margin-bottom:14px">No tienes cursos en progreso</div>
            <button class="btn btn-dark" onclick="window._go('cursos')">🎓 Ver cursos</button>
          `}
        </div>
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <div style="font-size:17px;font-weight:700">Tus Cursos Asignados</div>
            <button class="btn btn-sm btn-outline" onclick="window._go('cursos')">Ver todos</button>
          </div>
          <div id="cursos-asig">
            ${progreso.length ? progreso.slice(0,3).map(c => `
              <div style="display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--bd)">
                <div style="width:40px;height:40px;background:var(--green-light);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:18px">📚</div>
                <div style="flex:1;min-width:0">
                  <div style="font-weight:600;font-size:13px">${esc(c.titulo)}</div>
                  <span class="badge badge-${c.pct===100?'green':c.pct>0?'orange':'gray'}">${c.pct===100?'Completado':c.pct>0?'En proceso':'Por iniciar'}</span>
                </div>
              </div>`).join('') : '<div style="color:var(--text-soft);font-size:13px">Sin cursos asignados aún</div>'}
          </div>
        </div>
      </div>
      <div class="card" style="background:var(--green-light);border-color:var(--green-pri);display:flex;align-items:center;gap:14px;cursor:pointer" onclick="window._go('chat')">
        <div style="font-size:28px">💬</div>
        <div>
          <div style="font-weight:700;font-size:15px">¿Tienes alguna duda sobre el procedimiento o política?</div>
          <div style="color:var(--text-soft);font-size:13px">Pregúntale al asistente IA</div>
        </div>
        <button class="btn btn-dark" style="margin-left:auto">Hacer una pregunta</button>
      </div>`;
  }
}

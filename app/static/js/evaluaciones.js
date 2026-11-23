import { api } from './api.js';
import { header, esc, loading } from './utils.js';

export async function evaluaciones(user, go) {
  header('Evaluaciones', 'Tus evaluaciones pendientes y resultados');
  const main = document.getElementById('main');
  loading(main);

  let evals = [];
  try { evals = await api('/usuarios/evaluaciones'); } catch {}
  let cursos = [];
  try { cursos = await api('/cursos'); } catch {}

  main.innerHTML = `
    <div class="filter-tabs">
      <button class="filter-tab active" data-f="pendientes">Evaluaciones pendientes</button>
      <button class="filter-tab" data-f="resultados">Mis resultados</button>
    </div>
    <div id="eval-content"></div>`;

  renderPendientes(cursos, evals, go);
  document.querySelectorAll('.filter-tab').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.filter-tab').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    if (b.dataset.f === 'pendientes') renderPendientes(cursos, evals, go);
    else renderResultados(evals);
  }));
}

function renderPendientes(cursos, evals, go) {
  const el = document.getElementById('eval-content');
  const aprobados = new Set(evals.filter(e => e.aprobado).map(e => e.curso_id));
  const pendientes = cursos.filter(c => !aprobados.has(c.id));

  if (!pendientes.length) {
    el.innerHTML = '<div class="card" style="text-align:center;padding:40px;color:var(--text-soft)">🎉 ¡Felicidades! Has aprobado todos tus cursos.</div>';
    return;
  }

  el.innerHTML = pendientes.map(c => {
    const intentos = evals.filter(e => e.curso_id === c.id).length;
    return `
      <div class="eval-card">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px">
          <div>
            <div class="eval-title">📋 Evaluación: ${esc(c.titulo)}</div>
            <div class="eval-meta">Curso: ${esc(c.titulo)} · Necesitas 80% para aprobar</div>
            ${intentos > 0 ? `<div style="color:var(--warning);font-size:13px">⚠️ Intentos usados: ${intentos}</div>` : ''}
          </div>
          <span class="badge ${intentos > 0 ? 'badge-orange' : 'badge-blue'}">
            ${intentos > 0 ? 'Reintento' : 'Pendiente'}
          </span>
        </div>
        <div class="warn-banner" style="margin-top:14px">
          ℹ️ Este examen abre en pantalla completa y tiene tiempo límite por pregunta.
        </div>
        <button class="btn btn-dark" data-id="${c.id}" style="margin-top:12px">🚀 Iniciar evaluación</button>
      </div>`;
  }).join('');
}

function renderResultados(evals) {
  const el = document.getElementById('eval-content');
  if (!evals.length) {
    el.innerHTML = '<div class="card" style="text-align:center;padding:40px;color:var(--text-soft)">Aún no has realizado evaluaciones.</div>';
    return;
  }
  el.innerHTML = evals.map(e => `
    <div class="eval-card">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div>
          <div class="eval-title">${e.aprobado ? '✅' : '❌'} Evaluación del Curso #${e.curso_id}</div>
          <div class="eval-meta">Puntaje: <strong>${e.puntaje}%</strong> · Intento ${e.intento} · ${new Date(e.realizada).toLocaleDateString('es-MX')}</div>
        </div>
        <span class="badge ${e.aprobado ? 'badge-green' : 'badge-orange'}">${e.aprobado ? 'Aprobado' : 'Reprobado'}</span>
      </div>
    </div>`).join('');
}

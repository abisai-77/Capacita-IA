import { api } from './api.js';
import { header, esc, loading, toast, catGradient, catInitial } from './utils.js';
import { icon } from './icons.js';

const LOGROS = [
  { key: 'primero', nombre: 'Primer Curso Completado', icono: 'check', cond: s => s.cursosAprobados >= 1 },
  { key: 'destacada', nombre: 'Evaluación Destacada', icono: 'eval', cond: s => s.evals.some(e => e.puntaje >= 90) },
  { key: 'constancia', nombre: 'Constancia de Aprendizaje', icono: 'book', cond: s => s.cursosAprobados >= 3 },
  { key: 'constante', nombre: 'Aprendiz Constante', icono: 'courses', cond: s => s.evals.length >= 5 },
  { key: 'campeon', nombre: 'Campeón del Conocimiento', icono: 'lock', cond: s => s.cursosAprobados >= 3 && s.evals.length > 0 && s.evals.every(e => e.aprobado) },
  { key: 'sinerrores', nombre: 'Sin Errores', icono: 'sprout', cond: s => s.evals.some(e => e.puntaje === 100) },
];

export async function evaluaciones(user, go) {
  header('Evaluaciones', 'Realiza evaluaciones y consulta tus resultados');
  const main = document.getElementById('main');
  loading(main);

  let cursos = [], progreso = [], evals = [];
  try { cursos = await api('/cursos'); } catch {}
  try { progreso = await api('/usuarios/progreso'); } catch {}
  try { evals = await api('/usuarios/evaluaciones'); } catch {}

  const progMap = {};
  progreso.forEach(p => { progMap[p.curso_id] = p.pct; });

  main.innerHTML = `
    <div class="section-tabs">
      <button class="section-tab active" data-tab="pendientes">${icon('eval')} Mis evaluaciones pendientes</button>
      <button class="section-tab" data-tab="logros">${icon('book')} Mis logros</button>
    </div>
    <div id="eval-content"></div>`;

  document.querySelectorAll('.section-tab').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.section-tab').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    if (b.dataset.tab === 'pendientes') renderPendientes(cursos, progMap, evals, go);
    else renderLogros(user, evals, cursos);
  }));

  renderPendientes(cursos, progMap, evals, go);
}

function estadoCurso(curso, pct, evalsCurso) {
  const aprobado = evalsCurso.some(e => e.aprobado);
  if (aprobado) return 'aprobado';
  if (pct < 100) return 'bloqueada';
  return evalsCurso.length >= 2 ? 'fallida' : 'pendiente';
}

function renderPendientes(cursos, progMap, evals, go) {
  const el = document.getElementById('eval-content');
  const items = cursos.map(c => {
    const pct = progMap[c.id] ?? 0;
    const evalsCurso = evals.filter(e => e.curso_id === c.id);
    return { curso: c, pct, evalsCurso, estado: estadoCurso(c, pct, evalsCurso) };
  });

  if (!items.length) {
    el.innerHTML = '<div class="card" style="text-align:center;padding:40px;color:var(--text-soft)">No tienes cursos asignados todavía.</div>';
    return;
  }

  let filtro = 'todos';
  let seleccionado = items.find(it => it.estado === 'pendiente') || items[0];

  function pintar() {
    const filtrados = items.filter(it => {
      if (filtro === 'todos') return true;
      if (filtro === 'realizadas') return it.estado === 'aprobado';
      if (filtro === 'pendientes') return it.estado === 'pendiente' || it.estado === 'bloqueada';
      if (filtro === 'fallidas') return it.estado === 'fallida';
      return true;
    });

    el.innerHTML = `
      <div class="grid-2" style="align-items:start">
        <div class="card" id="eval-detalle"></div>
        <div class="card" style="padding:0;overflow:hidden">
          <div style="padding:14px 18px;display:flex;gap:8px;flex-wrap:wrap;border-bottom:1px solid var(--bd)">
            ${['todos', 'realizadas', 'pendientes', 'fallidas'].map(f => `
              <button class="filter-tab ${filtro === f ? 'active' : ''}" data-f="${f}" style="text-transform:capitalize">${f}</button>
            `).join('')}
          </div>
          <div id="eval-lista" style="max-height:480px;overflow-y:auto">
            ${filtrados.length ? filtrados.map(it => filaCurso(it)).join('') : '<div style="padding:30px;text-align:center;color:var(--text-soft)">Sin resultados</div>'}
          </div>
        </div>
      </div>`;

    pintarDetalle();

    document.querySelectorAll('#eval-lista [data-curso]').forEach(row => row.addEventListener('click', () => {
      seleccionado = items.find(it => it.curso.id === Number(row.dataset.curso));
      pintarDetalle();
    }));
    document.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => {
      filtro = b.dataset.f;
      pintar();
    }));
  }

  function pintarDetalle() {
    const det = document.getElementById('eval-detalle');
    if (!det || !seleccionado) return;
    const { curso, pct, evalsCurso, estado } = seleccionado;
    const mejor = evalsCurso.reduce((m, e) => Math.max(m, e.puntaje), 0);
    det.innerHTML = `
      <div class="course-banner" style="background:${catGradient(curso.categoria)};border-radius:var(--radius-sm);margin-bottom:14px">${catInitial(curso.categoria)}</div>
      <span class="badge badge-green">${esc(curso.categoria)}</span>
      <h3 style="margin:10px 0 2px">Evaluación: ${esc(curso.titulo)}</h3>
      <div style="color:var(--text-soft);font-size:13px;margin-bottom:14px">Curso: ${esc(curso.titulo)}</div>
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">${icon('eval')} <strong>Necesitas 80% para aprobar</strong></div>
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;color:var(--text-soft)">${icon('arrow')} Intentos: ${evalsCurso.length}${mejor ? ` · Mejor puntaje: ${mejor}%` : ''}</div>
      ${estado === 'bloqueada'
        ? `<div class="warn-banner">${icon('lock')} Completa todos los módulos del curso para desbloquear esta evaluación.</div>
           <button class="btn btn-outline" style="margin-top:14px" onclick="window._go('cursos')">Ir al curso</button>`
        : estado === 'aprobado'
        ? `<div class="warn-banner" style="background:var(--green-light);border-color:var(--green-pri)">${icon('check')} ¡Ya aprobaste esta evaluación!</div>`
        : `<div class="warn-banner">${icon('lock')} Este examen se abre en pantalla y tiene tiempo límite por pregunta.</div>
           <button class="btn btn-dark" id="btn-iniciar-eval" style="margin-top:14px" data-id="${curso.id}">${icon('arrow')} Iniciar Evaluación</button>`}
    `;
    document.getElementById('btn-iniciar-eval')?.addEventListener('click', () => iniciarEvaluacion(curso, go));
  }

  pintar();
}

function filaCurso({ curso, estado }) {
  const badges = {
    aprobado: '<span class="badge badge-green">● Aprobado</span>',
    pendiente: '<span class="badge badge-orange">● Pendiente</span>',
    fallida: '<span class="badge" style="background:#ffebee;color:var(--danger)">● Fallida</span>',
    bloqueada: '<span class="badge badge-gray">● En curso</span>',
  };
  return `
    <div data-curso="${curso.id}" style="display:flex;align-items:center;gap:12px;padding:12px 18px;border-bottom:1px solid var(--bd);cursor:pointer">
      <div style="width:44px;height:44px;border-radius:10px;flex-shrink:0;background:${catGradient(curso.categoria)};color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center">${catInitial(curso.categoria)}</div>
      <div style="flex:1;min-width:0">
        <span class="badge badge-blue" style="margin-bottom:3px;display:inline-block">${esc(curso.categoria)}</span>
        <div style="font-weight:600;font-size:14px">${esc(curso.titulo)}</div>
      </div>
      ${badges[estado]}
    </div>`;
}

async function iniciarEvaluacion(curso, go) {
  let preguntas = [];
  try {
    preguntas = await api(`/cursos/${curso.id}/evaluacion`);
  } catch (e) { toast(e.message); return; }

  const overlay = document.createElement('div');
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:999;display:flex;align-items:center;justify-content:center;padding:20px';
  overlay.innerHTML = `
    <div class="card" style="width:min(620px,100%);max-height:90vh;overflow-y:auto">
      <h3 style="margin-bottom:4px">Evaluación: ${esc(curso.titulo)}</h3>
      <div style="color:var(--text-soft);font-size:13px;margin-bottom:18px">Responde las ${preguntas.length} preguntas. Necesitas 80% para aprobar.</div>
      <form id="form-eval">
        ${preguntas.map((p, i) => `
          <div style="margin-bottom:18px">
            <div style="font-weight:600;margin-bottom:8px">${i + 1}. ${esc(p.pregunta)}</div>
            ${p.opciones.map((op, j) => `
              <label style="display:flex;gap:10px;align-items:flex-start;padding:8px 10px;border:1.5px solid var(--bd);border-radius:var(--radius-sm);margin-bottom:6px;cursor:pointer">
                <input type="radio" name="m-${p.modulo_id}" value="${esc(op)}" ${j === 0 ? '' : ''} style="margin-top:3px">
                <span style="font-size:13px">${esc(op)}</span>
              </label>`).join('')}
          </div>`).join('')}
      </form>
      <div style="display:flex;gap:10px">
        <button class="btn btn-outline" id="cancelar-eval">Cancelar</button>
        <button class="btn btn-dark" id="enviar-eval">${icon('check')} Enviar evaluación</button>
      </div>
      <div class="auth-err" id="eval-err"></div>
    </div>`;
  document.body.appendChild(overlay);

  document.getElementById('cancelar-eval').addEventListener('click', () => overlay.remove());
  document.getElementById('enviar-eval').addEventListener('click', async () => {
    const form = document.getElementById('form-eval');
    const respuestas = preguntas.map(p => {
      const sel = form.querySelector(`input[name="m-${p.modulo_id}"]:checked`);
      return { modulo_id: p.modulo_id, texto: sel ? sel.value : '' };
    });
    if (respuestas.some(r => !r.texto)) {
      document.getElementById('eval-err').textContent = 'Responde todas las preguntas';
      return;
    }
    try {
      const r = await api(`/cursos/${curso.id}/evaluacion`, 'POST', { respuestas });
      overlay.remove();
      toast(r.aprobado ? `🎉 ¡Aprobado con ${r.puntaje}%!` : `Obtuviste ${r.puntaje}%. Necesitas 80% para aprobar.`);
      go('evaluaciones');
    } catch (e) {
      document.getElementById('eval-err').textContent = e.message;
    }
  });
}

function renderLogros(user, evals, cursos) {
  const el = document.getElementById('eval-content');
  const aprobados = evals.filter(e => e.aprobado);
  const cursosAprobadosIds = [...new Set(aprobados.map(e => e.curso_id))];
  const promedio = evals.length ? Math.round(evals.reduce((s, e) => s + e.puntaje, 0) / evals.length) : 0;
  const estado = { evals, cursosAprobados: cursosAprobadosIds.length };
  const logrosObtenidos = LOGROS.filter(l => l.cond(estado));

  const porCurso = id => cursos.find(c => c.id === id);

  el.innerHTML = `
    <div class="grid-2" style="margin-bottom:20px">
      <div class="card" style="text-align:center">
        <div style="display:flex;justify-content:center;gap:28px">
          <div><div style="color:var(--green-pri)">${icon('book')}</div><div style="font-size:28px;font-weight:800">${cursosAprobadosIds.length}</div><div style="color:var(--text-soft);font-size:12px">Certificados</div></div>
          <div style="width:1px;background:var(--bd)"></div>
          <div><div style="color:var(--warning)">${icon('check')}</div><div style="font-size:28px;font-weight:800">${promedio}%</div><div style="color:var(--text-soft);font-size:12px">Promedio</div></div>
        </div>
      </div>
      <div class="card">
        <h3 style="margin-bottom:14px;display:flex;align-items:center;gap:8px">${icon('book')} Tus logros</h3>
        <div style="display:flex;gap:16px;flex-wrap:wrap">
          ${LOGROS.map(l => {
            const obtenido = logrosObtenidos.includes(l);
            return `
            <div style="text-align:center;width:84px;opacity:${obtenido ? 1 : .35}">
              <div style="width:44px;height:44px;border-radius:12px;background:${obtenido ? 'var(--green-pri)' : 'var(--gray-200)'};color:${obtenido ? '#fff' : 'var(--text-soft)'};display:flex;align-items:center;justify-content:center;margin:0 auto 6px">${icon(l.icono)}</div>
              <div style="font-size:11px;font-weight:600">${l.nombre}</div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>

    <div class="card">
      <h3 style="margin-bottom:14px;display:flex;align-items:center;gap:8px">${icon('book')} Tus certificados</h3>
      ${cursosAprobadosIds.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px">
        ${cursosAprobadosIds.map(id => {
          const curso = porCurso(id);
          if (!curso) return '';
          const ev = aprobados.filter(e => e.curso_id === id).sort((a, b) => new Date(b.realizada) - new Date(a.realizada))[0];
          return `
          <div class="card" style="padding:14px">
            <div class="certificado-mini" style="background:${catGradient(curso.categoria)}">
              <div style="font-weight:800;font-size:13px">CapacitaIA</div>
              <div style="font-size:11px;opacity:.9">CONSTANCIA DE CAPACITACIÓN</div>
              <div style="font-weight:700;margin-top:6px">${esc(user.nombre)}</div>
            </div>
            <div style="font-weight:600;margin-top:10px">${esc(curso.titulo)}</div>
            <div style="font-size:12px;color:var(--text-soft);margin-bottom:10px">${esc(curso.categoria)}</div>
            <div style="display:flex;gap:8px">
              <button class="btn btn-outline btn-sm ver-cert" data-id="${id}" style="flex:1;justify-content:center">${icon('eye')} Ver</button>
              <button class="btn btn-dark btn-sm desc-cert" data-id="${id}" style="flex:1;justify-content:center">${icon('upload')} Descargar</button>
            </div>
          </div>`;
        }).join('')}
      </div>` : '<div style="color:var(--text-soft);text-align:center;padding:30px">Aún no tienes certificados. ¡Aprueba tu primera evaluación!</div>'}
    </div>`;

  document.querySelectorAll('.ver-cert, .desc-cert').forEach(b => b.addEventListener('click', () => {
    const curso = porCurso(Number(b.dataset.id));
    const ev = aprobados.filter(e => e.curso_id === curso.id).sort((a, c) => new Date(c.realizada) - new Date(a.realizada))[0];
    mostrarCertificado(user, curso, ev, b.classList.contains('desc-cert'));
  }));
}

function mostrarCertificado(user, curso, ev, imprimir) {
  const fecha = ev ? new Date(ev.realizada).toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' }) : '';
  const html = `
    <!doctype html><html><head><meta charset="utf-8"><title>Constancia - ${esc(curso.titulo)}</title>
    <style>
      body{font-family:'Segoe UI',sans-serif;background:#f4faf5;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}
      .cert{width:720px;background:#fff;border:10px solid #2e7d32;border-radius:12px;padding:50px;text-align:center}
      .brand{font-size:22px;font-weight:800;color:#1a3a2a;margin-bottom:4px}
      .titulo{font-size:15px;letter-spacing:2px;color:#4a6353;margin-bottom:30px}
      .nombre{font-size:30px;font-weight:800;color:#1a3a2a;margin:18px 0}
      .curso{font-size:18px;font-weight:700;margin-bottom:6px}
      .cat{color:#4a6353;margin-bottom:24px}
      .fecha{color:#4a6353;font-size:13px}
    </style></head><body onload="${imprimir ? 'window.print()' : ''}">
      <div class="cert">
        <div class="brand">CapacitaIA</div>
        <div class="titulo">CONSTANCIA DE CAPACITACIÓN</div>
        <div>Se otorga a</div>
        <div class="nombre">${esc(user.nombre)}</div>
        <div>Por haber completado satisfactoriamente el curso</div>
        <div class="curso">${esc(curso.titulo)}</div>
        <div class="cat">${esc(curso.categoria)} · Puntaje: ${ev ? ev.puntaje : '—'}%</div>
        <div class="fecha">Fecha de emisión: ${fecha}</div>
      </div>
    </body></html>`;
  const w = window.open('', '_blank');
  w.document.write(html);
  w.document.close();
}

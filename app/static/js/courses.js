import { api } from './api.js';
import { header, esc, loading, toast } from './utils.js';

const COLORS = { General:'badge-green', 'Atención al cliente':'badge-blue', Seguridad:'badge-orange', Operaciones:'badge-purple' };
function badgeClass(cat) { return COLORS[cat] || 'badge-gray'; }
function pctColor(p) { return p >= 70 ? '' : p >= 40 ? 'amber' : 'purple'; }

export async function courses(user, go) {
  const isAdmin = user.rol === 'admin';
  header('Mis Cursos', 'Estos son los cursos asignados para ti. Haz clic para estudiarlo paso a paso',
    isAdmin ? `<button class="btn btn-dark" id="btn-new-course">+ Crear Curso</button>` : '');
  const main = document.getElementById('main');
  loading(main);

  if (isAdmin) {
    document.getElementById('btn-new-course')?.addEventListener('click', () => crearCursoFlow(user, go));
  }

  const cursos = await api('/cursos' + (isAdmin ? '?todos=true' : '')).catch(() => []);
  let progreso = [];
  if (!isAdmin) { try { progreso = await api('/usuarios/progreso'); } catch {} }

  const progMap = {};
  progreso.forEach(p => { progMap[p.curso_id] = p.pct; });

  main.innerHTML = `
    <div class="search-bar">
      <span>🔍</span>
      <input id="q" placeholder="Buscar por nombre del curso…">
    </div>
    <div class="filter-tabs">
      <button class="filter-tab active" data-f="">Todos</button>
      <button class="filter-tab" data-f="Por iniciar">Por Iniciar</button>
      <button class="filter-tab" data-f="En progreso">En progreso</button>
      <button class="filter-tab" data-f="Completado">Completado</button>
    </div>
    <div id="course-list"></div>`;

  let filtro = '';
  renderList(cursos, filtro, progMap, isAdmin, go);

  document.getElementById('q').addEventListener('input', e => renderList(cursos, filtro, progMap, isAdmin, go, e.target.value));
  document.querySelectorAll('.filter-tab').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.filter-tab').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    filtro = b.dataset.f;
    renderList(cursos, filtro, progMap, isAdmin, go, document.getElementById('q').value);
  }));
}

function renderList(cursos, filtro, progMap, isAdmin, go, q = '') {
  const el = document.getElementById('course-list');
  if (!el) return;
  let list = cursos.filter(c => !q || c.titulo.toLowerCase().includes(q.toLowerCase()));
  if (filtro) {
    list = list.filter(c => {
      const p = progMap[c.id] ?? 0;
      if (filtro === 'Por iniciar') return p === 0;
      if (filtro === 'En progreso') return p > 0 && p < 100;
      if (filtro === 'Completado') return p === 100;
      return true;
    });
  }
  if (!list.length) { el.innerHTML = '<div style="color:var(--text-soft);padding:30px 0;text-align:center">Sin cursos disponibles</div>'; return; }
  el.innerHTML = list.map(c => {
    const pct = progMap[c.id] ?? 0;
    const estado = pct === 100 ? 'Completado' : pct > 0 ? 'En proceso' : 'Sin iniciar';
    return `
    <div class="course-card">
      <div class="course-thumb">📚</div>
      <div class="course-info">
        <div style="display:flex;gap:8px;align-items:center;margin-bottom:4px">
          <span class="badge ${badgeClass(c.categoria)}">${esc(c.categoria)}</span>
          ${!c.publicado && isAdmin ? '<span class="badge badge-gray">Borrador</span>' : ''}
        </div>
        <div class="course-title">${esc(c.titulo)}</div>
        <div class="course-desc">${esc(c.descripcion)}</div>
        ${!isAdmin ? `
          <div class="progress-wrap" style="max-width:200px;margin-bottom:4px">
            <div class="progress-bar ${pctColor(pct)}" style="width:${pct}%"></div>
          </div>
          <div style="font-size:12px;color:var(--text-soft)">Llevas <strong>${pct}%</strong> completo</div>
        ` : `<div style="font-size:12px;color:var(--text-soft)">${esc(c.nivel)} · ${c.publicado ? '✅ Publicado' : '📝 Borrador'}</div>`}
      </div>
      <div class="course-actions" style="display:flex;flex-direction:column;gap:6px">
        <button class="btn btn-dark btn-sm" data-id="${c.id}">🚀 ${pct > 0 && pct < 100 ? 'Continuar' : pct === 100 ? 'Revisar' : 'Iniciar'}</button>
        ${isAdmin && !c.publicado ? `<button class="btn btn-green btn-sm pub-btn" data-id="${c.id}">Publicar</button>` : ''}
        ${isAdmin ? `<button class="btn btn-danger btn-sm del-btn" data-id="${c.id}">Eliminar</button>` : ''}
      </div>
    </div>`;
  }).join('');

  el.querySelectorAll('[data-id].btn-dark').forEach(b => b.addEventListener('click', () => verCurso(b.dataset.id, go)));
  el.querySelectorAll('.pub-btn').forEach(b => b.addEventListener('click', async () => {
    await api(`/cursos/${b.dataset.id}/publicar`, 'POST').catch(e => toast(e.message));
    toast('Curso publicado ✅'); courses({ rol: 'admin' }, go);
  }));
  el.querySelectorAll('.del-btn').forEach(b => b.addEventListener('click', async () => {
    if (!confirm('¿Eliminar este curso?')) return;
    await api(`/cursos/${b.dataset.id}`, 'DELETE').catch(e => toast(e.message));
    toast('Curso eliminado'); courses({ rol: 'admin' }, go);
  }));
}

async function verCurso(id, go) {
  const header = document.querySelector('.main-header');
  const main = document.getElementById('main');
  if (header) header.querySelector('.page-title').textContent = 'Cargando…';
  loading(main);
  const c = await api(`/cursos/${id}`).catch(e => { toast(e.message); return null; });
  if (!c) return;
  document.querySelector('.main-header').innerHTML = `
    <div>
      <button class="btn btn-outline btn-sm" id="back-btn">← Volver</button>
      <div class="page-title" style="margin-top:8px">${esc(c.titulo)}</div>
      <div class="page-sub">${esc(c.descripcion)}</div>
    </div>`;
  document.getElementById('back-btn').addEventListener('click', () => go('cursos'));
  main.innerHTML = `
    <div class="card" style="margin-bottom:16px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <div>
          <span class="badge badge-green">${esc(c.categoria)}</span>
          <strong style="margin-left:8px">${c.progreso_pct}% completado</strong>
        </div>
        <div style="font-size:13px;color:var(--text-soft)">${c.modulos.length} módulos</div>
      </div>
      <div class="progress-wrap"><div class="progress-bar" style="width:${c.progreso_pct}%"></div></div>
    </div>
    <div id="modulos-list">
      ${c.modulos.map(m => `
        <div class="module-item ${m.completado ? 'done' : ''}" data-id="${m.id}">
          <div class="module-check">${m.completado ? '✓' : ''}</div>
          <div style="flex:1">
            <div style="font-weight:600">${esc(m.titulo)}</div>
            <div style="font-size:12px;color:var(--text-soft)">${m.duracion_min} min</div>
          </div>
          <span style="font-size:13px;color:var(--text-soft)">${m.completado ? '✅' : '→'}</span>
        </div>`).join('')}
    </div>`;
  document.querySelectorAll('.module-item').forEach(el => el.addEventListener('click', async () => {
    const r = await api(`/cursos/modulos/${el.dataset.id}/alternar`, 'POST').catch(e => toast(e.message));
    if (r) { toast(r.completado ? '✅ Módulo completado' : 'Módulo desmarcado'); verCurso(id, go); }
  }));
}

async function crearCursoFlow(user, go) {
  const main = document.getElementById('main');
  let docs = [];
  try { docs = await api('/documentos'); } catch {}
  main.innerHTML = `
    <div class="card" style="max-width:700px;margin:0 auto">
      <div class="stepper">
        <div class="step active"><div class="step-num">1</div>Documento fuente</div>
        <div class="step"><div class="step-num">2</div>Información</div>
        <div class="step"><div class="step-num">3</div>Publicar</div>
      </div>
      <h3>Selecciona el Documento Fuente</h3>
      <p style="color:var(--text-soft);font-size:13px">La IA generará el curso automáticamente a partir del documento seleccionado</p>
      <div id="doc-list" style="margin-bottom:16px">
        ${docs.length ? docs.map(d => `
          <div class="module-item" style="cursor:pointer" data-docid="${d.id}" data-docname="${esc(d.nombre)}">
            <div class="module-check" id="chk-${d.id}"></div>
            <div style="flex:1">
              <div style="font-weight:600;font-size:14px">📄 ${esc(d.nombre)}</div>
              <div style="font-size:12px;color:var(--text-soft)">${esc(d.categoria)} · ${(d.tamanio/1024/1024).toFixed(1)}MB</div>
            </div>
          </div>`).join('') :
          `<div style="color:var(--text-soft);padding:16px 0">No hay documentos disponibles. Sube uno primero desde <strong>Documentos</strong>.</div>`}
      </div>
      <div id="step2" class="hide">
        <h3>Información del Curso</h3>
        <div class="inline-form">
          <label>Título del Curso</label>
          <input id="c-titulo" placeholder="Manual de Capacitación Operativa">
          <label>Descripción</label>
          <textarea id="c-desc" rows="2" placeholder="Aprende los procedimientos clave…"></textarea>
          <div class="form-row">
            <div><label>Categoría</label>
              <select id="c-cat">
                <option>Operaciones</option><option>Seguridad</option>
                <option>Atención al cliente</option><option>General</option>
              </select></div>
            <div><label>Nivel</label>
              <select id="c-nivel"><option>Basico</option><option>Intermedio</option><option>Avanzado</option></select></div>
          </div>
        </div>
      </div>
      <div style="display:flex;gap:10px;margin-top:16px">
        <button class="btn btn-outline" onclick="window._go('cursos')">Cancelar</button>
        <button class="btn btn-dark" id="next-btn" disabled>Siguiente →</button>
        <button class="btn btn-green hide" id="generar-btn">🌟 Generar con IA</button>
      </div>
      <div class="auth-err" id="curso-err"></div>
    </div>`;

  let docSelId = null;
  document.querySelectorAll('[data-docid]').forEach(el => el.addEventListener('click', () => {
    document.querySelectorAll('[data-docid]').forEach(x => x.classList.remove('done'));
    document.querySelectorAll('.module-check').forEach(x => { x.textContent = ''; x.style.borderColor = ''; });
    el.classList.add('done');
    el.querySelector('.module-check').textContent = '✓';
    docSelId = el.dataset.docid;
    document.getElementById('c-titulo').value = el.dataset.docname.replace(/\.[^.]+$/, '');
    document.getElementById('next-btn').disabled = false;
  }));

  let step = 1;
  document.getElementById('next-btn').addEventListener('click', () => {
    if (step === 1) {
      document.getElementById('step2').classList.remove('hide');
      document.getElementById('next-btn').classList.add('hide');
      document.getElementById('generar-btn').classList.remove('hide');
      document.querySelectorAll('.step')[1].classList.add('active');
      step = 2;
    }
  });

  document.getElementById('generar-btn').addEventListener('click', async () => {
    const btn = document.getElementById('generar-btn');
    btn.disabled = true; btn.textContent = 'Generando…';
    const payload = {
      titulo: document.getElementById('c-titulo').value,
      descripcion: document.getElementById('c-desc').value || 'Curso generado con IA',
      categoria: document.getElementById('c-cat').value,
      nivel: document.getElementById('c-nivel').value,
      documento_mongo_id: docSelId,
    };
    try {
      await api('/cursos', 'POST', payload);
      toast('✅ Curso creado y listo para publicar');
      go('cursos');
    } catch (e) {
      document.getElementById('curso-err').textContent = e.message;
      btn.disabled = false; btn.textContent = '🌟 Generar con IA';
    }
  });
}

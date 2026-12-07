import { api } from './api.js';
import { header, esc, loading, toast, catGradient, catInitial } from './utils.js';
import { icon } from './icons.js';

const COLORS = { General:'badge-green', 'Atención al cliente':'badge-blue', Seguridad:'badge-orange', Operaciones:'badge-purple' };
function badgeClass(cat) { return COLORS[cat] || 'badge-gray'; }
function pctColor(p) { return p >= 70 ? '' : p >= 40 ? 'amber' : 'purple'; }

export async function courses(user, go) {
  const isAdmin = user.rol === 'admin';
  header('Mis Cursos', 'Estos son los cursos asignados para ti. Haz clic para estudiarlo paso a paso',
    isAdmin ? `<button class="btn btn-dark" id="btn-new-course">+ Crear Curso</button>` : '');
  const main = document.getElementById('main');
  loading(main, 'courses');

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
    <div class="course-grid" id="course-list"></div>`;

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
  if (!list.length) { el.innerHTML = '<div style="color:var(--text-soft);padding:30px 0;text-align:center;grid-column:1/-1">Sin cursos disponibles</div>'; return; }
  el.innerHTML = list.map(c => {
    const pct = progMap[c.id] ?? 0;
    return `
    <div class="course-card-v">
      <div class="course-banner" style="background:${catGradient(c.categoria)}">${catInitial(c.categoria)}</div>
      <div class="course-body">
        <div style="display:flex;gap:8px;align-items:center">
          <span class="badge ${badgeClass(c.categoria)}">${esc(c.categoria)}</span>
          ${!isAdmin ? `<span class="badge badge-${pct===100?'green':pct>0?'orange':'gray'}" style="display:inline-flex;align-items:center;gap:4px"><span style="width:6px;height:6px;border-radius:50%;background:currentColor;display:inline-block"></span>${pct===100?'Completado':pct>0?'En proceso':'Por iniciar'}</span>` : ''}
          ${!c.publicado && isAdmin ? '<span class="badge badge-gray">Borrador</span>' : ''}
        </div>
        <div class="course-title">${esc(c.titulo)}</div>
        <div class="course-desc" style="white-space:normal">${esc(c.descripcion)}</div>
        ${!isAdmin ? `
          <div class="progress-wrap" style="margin-bottom:2px">
            <div class="progress-bar ${pctColor(pct)}" style="width:${pct}%"></div>
          </div>
          <div style="font-size:12px;color:var(--text-soft)">Llevas <strong>${pct}%</strong> completo</div>
        ` : `<div style="font-size:12px;color:var(--text-soft)">${esc(c.nivel)} · ${c.publicado ? 'Publicado' : 'Borrador'}</div>`}
        <div style="display:flex;gap:8px;margin-top:8px">
          <button class="btn btn-dark btn-sm" data-id="${c.id}" style="flex:1;justify-content:center">
            ${icon('arrow')} ${pct > 0 && pct < 100 ? 'Continuar' : pct === 100 ? 'Revisar' : 'Iniciar'}
          </button>
          ${isAdmin && !c.publicado ? `<button class="btn btn-green btn-sm pub-btn" data-id="${c.id}">Publicar</button>` : ''}
          ${isAdmin ? `<button class="btn btn-danger btn-sm del-btn" data-id="${c.id}">${icon('trash')}</button>` : ''}
        </div>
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

  // El primer módulo no completado, siguiendo el orden, es el "actual"; los
  // posteriores quedan bloqueados hasta terminar los anteriores en secuencia.
  const primerPendiente = c.modulos.findIndex(m => !m.completado);

  main.innerHTML = `
    <div class="card" style="margin-bottom:16px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <div>
          <span class="badge badge-green">${esc(c.categoria)}</span>
          <strong style="margin-left:8px">Llevas ${c.progreso_pct}% completo</strong>
        </div>
        <div style="font-size:13px;color:var(--text-soft)">${c.modulos.length} módulos</div>
      </div>
      <div class="progress-wrap"><div class="progress-bar" style="width:${c.progreso_pct}%"></div></div>
    </div>
    <div class="card" style="padding:0;overflow:hidden;margin-bottom:0">
      <div style="padding:14px 18px;font-weight:700;border-bottom:1px solid var(--bd)">Módulos (${c.modulos.length})</div>
      <div id="modulos-list">
        ${c.modulos.map((m, i) => {
          const bloqueado = !m.completado && i !== primerPendiente;
          const esActual = i === primerPendiente;
          const estadoClase = m.completado ? 'done' : esActual ? 'actual' : 'bloqueado';
          const iconoEstado = m.completado ? icon('check') : bloqueado ? icon('lock') : icon('arrow');
          return `
          <div class="module-item ${estadoClase}" data-id="${m.id}" ${bloqueado ? 'data-bloqueado="1"' : ''} style="margin:0;border-radius:0;border-left:none;border-right:none;border-top:none">
            <div class="module-status ${estadoClase}">${iconoEstado}</div>
            <div style="flex:1">
              <div style="font-weight:600">${esc(m.titulo)}</div>
              <div style="font-size:12px;color:var(--text-soft)">${m.duracion_min} min</div>
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>
    <div class="motivacion-banner">
      <div class="mascota">${icon('sprout')}</div>
      <div>
        <div style="font-weight:800;font-size:16px">¡Tú puedes lograrlo!</div>
        <div style="color:var(--text-soft);font-size:13px">Sigue aprendiendo y alcanza tus metas con CapacitaIA.</div>
      </div>
    </div>`;

  document.querySelectorAll('.module-item').forEach(el => el.addEventListener('click', async () => {
    if (el.dataset.bloqueado) { toast('Completa los módulos anteriores primero'); return; }
    const r = await api(`/cursos/modulos/${el.dataset.id}/alternar`, 'POST').catch(e => toast(e.message));
    if (r) { toast(r.completado ? '✅ Módulo completado' : 'Módulo desmarcado'); verCurso(id, go); }
  }));
}

const PASOS = ['Documento fuente', 'Información y Módulos', 'Configuración y seguridad', 'Vista previa y Publicación'];

function stepperHTML(actual) {
  return `<div class="stepper">${PASOS.map((p, i) => `
    <div class="step ${i + 1 === actual ? 'active' : ''} ${i + 1 < actual ? 'done' : ''}">
      <div class="step-num">${i + 1 < actual ? '✓' : i + 1}</div>${p}
    </div>`).join('')}</div>`;
}

async function crearCursoFlow(user, go) {
  const main = document.getElementById('main');
  let docs = [];
  try { docs = await api('/documentos'); } catch {}
  const estado = {
    docId: null, docNombre: '', titulo: '', descripcion: '', categoria: 'Operaciones',
    nivel: 'Basico', modulos: [], destinatarios: 'todos', area: '', intentosMax: 0,
  };

  function pintarPaso1() {
    main.innerHTML = `
      <div class="card" style="max-width:720px;margin:0 auto">
        ${stepperHTML(1)}
        <h3>Selecciona el Documento Fuente</h3>
        <p style="color:var(--text-soft);font-size:13px">La IA generará el curso automáticamente a partir del documento seleccionado</p>
        <div id="doc-list" style="margin-bottom:16px">
          ${docs.length ? docs.map(d => `
            <div class="module-item" style="cursor:pointer" data-docid="${d.id}" data-docname="${esc(d.nombre)}" data-doccat="${esc(d.categoria)}">
              <div class="module-check" id="chk-${d.id}">${estado.docId === d.id ? '✓' : ''}</div>
              <div style="flex:1">
                <div style="font-weight:600;font-size:14px;display:flex;align-items:center;gap:6px">${icon('docs')} ${esc(d.nombre)}</div>
                <div style="font-size:12px;color:var(--text-soft)">${esc(d.categoria)} · ${(d.tamanio/1024/1024).toFixed(1)}MB</div>
              </div>
            </div>`).join('') :
            `<div style="color:var(--text-soft);padding:16px 0">No hay documentos disponibles. Sube uno primero desde <strong>Documentos</strong>.</div>`}
        </div>
        <div style="display:flex;gap:10px">
          <button class="btn btn-outline" onclick="window._go('cursos')">Cancelar</button>
          <button class="btn btn-dark" id="next-btn" ${estado.docId ? '' : 'disabled'}>Siguiente →</button>
        </div>
      </div>`;
    document.querySelectorAll('[data-docid]').forEach(el => el.addEventListener('click', () => {
      estado.docId = el.dataset.docid;
      estado.docNombre = el.dataset.docname;
      estado.titulo = el.dataset.docname.replace(/\.[^.]+$/, '');
      estado.categoria = el.dataset.doccat || estado.categoria;
      pintarPaso1();
    }));
    document.getElementById('next-btn').addEventListener('click', async () => {
      await cargarModulos();
      pintarPaso2();
    });
  }

  async function cargarModulos() {
    const btn = document.getElementById('next-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Generando…'; }
    try {
      estado.modulos = await api('/cursos/previsualizar', 'POST', {
        titulo: estado.titulo, descripcion: estado.descripcion || estado.titulo,
        categoria: estado.categoria, nivel: estado.nivel, documento_mongo_id: estado.docId,
      });
    } catch (e) { toast(e.message); estado.modulos = []; }
  }

  function pintarPaso2() {
    main.innerHTML = `
      <div class="card" style="max-width:720px;margin:0 auto">
        ${stepperHTML(2)}
        <h3>Información del Curso</h3>
        <div class="inline-form">
          <label>Título del Curso</label>
          <input id="c-titulo" value="${esc(estado.titulo)}">
          <label>Descripción</label>
          <textarea id="c-desc" rows="2" placeholder="Aprende los procedimientos clave…">${esc(estado.descripcion)}</textarea>
          <div class="form-row">
            <div><label>Categoría</label>
              <select id="c-cat">
                ${['Operaciones','Seguridad','Atención al cliente','General'].map(c => `<option ${estado.categoria===c?'selected':''}>${c}</option>`).join('')}
              </select></div>
            <div><label>Nivel</label>
              <select id="c-nivel">
                ${['Basico','Intermedio','Avanzado'].map(n => `<option ${estado.nivel===n?'selected':''}>${n}</option>`).join('')}
              </select></div>
          </div>
        </div>
        <h3 style="margin-top:18px">Módulos Generados por IA</h3>
        <p style="color:var(--text-soft);font-size:13px">Revisa y ajusta el título y contenido de cada módulo antes de continuar</p>
        <div id="mod-list">
          ${estado.modulos.map((m, i) => `
            <div class="module-item" style="cursor:default;align-items:flex-start">
              <div class="module-check" style="background:var(--green-pri);color:#fff">${i + 1}</div>
              <div style="flex:1;display:flex;flex-direction:column;gap:6px">
                <input data-mi="${i}" data-f="titulo" value="${esc(m.titulo)}" style="font-weight:600">
                <textarea data-mi="${i}" data-f="cuerpo" rows="2">${esc(m.cuerpo)}</textarea>
              </div>
            </div>`).join('') || '<div style="color:var(--text-soft);padding:8px 0">No se generaron módulos.</div>'}
        </div>
        <div style="display:flex;gap:10px;margin-top:16px">
          <button class="btn btn-outline" id="back-btn">← Atrás</button>
          <button class="btn btn-dark" id="next-btn" ${estado.modulos.length ? '' : 'disabled'}>Siguiente →</button>
        </div>
      </div>`;
    document.querySelectorAll('[data-mi]').forEach(el => el.addEventListener('input', () => {
      estado.modulos[+el.dataset.mi][el.dataset.f] = el.value;
    }));
    document.getElementById('back-btn').addEventListener('click', pintarPaso1);
    document.getElementById('next-btn').addEventListener('click', () => {
      estado.titulo = document.getElementById('c-titulo').value;
      estado.descripcion = document.getElementById('c-desc').value;
      estado.categoria = document.getElementById('c-cat').value;
      estado.nivel = document.getElementById('c-nivel').value;
      pintarPaso3();
    });
  }

  async function pintarPaso3() {
    let areas = [];
    try { areas = await api('/cursos/opciones/areas'); } catch {}
    main.innerHTML = `
      <div class="card" style="max-width:720px;margin:0 auto">
        ${stepperHTML(3)}
        <h3>Destinatarios</h3>
        <div class="inline-form">
          <label><input type="radio" name="dest" value="todos" ${estado.destinatarios==='todos'?'checked':''}> Todos los empleados</label>
          <label><input type="radio" name="dest" value="area" ${estado.destinatarios==='area'?'checked':''}> Un área específica</label>
          <select id="c-area" ${estado.destinatarios==='area'?'':'disabled'} style="margin-top:6px">
            ${areas.length ? areas.map(a => `<option ${estado.area===a?'selected':''}>${esc(a)}</option>`).join('') : '<option value="">Sin áreas registradas</option>'}
          </select>
        </div>
        <h3 style="margin-top:18px">Seguridad de la Evaluación</h3>
        <div class="inline-form">
          <label>Intentos máximos permitidos</label>
          <select id="c-intentos">
            ${[0,1,2,3].map(n => `<option value="${n}" ${estado.intentosMax===n?'selected':''}>${n===0?'Ilimitados':n}</option>`).join('')}
          </select>
        </div>
        <div style="display:flex;gap:10px;margin-top:16px">
          <button class="btn btn-outline" id="back-btn">← Atrás</button>
          <button class="btn btn-dark" id="next-btn">Siguiente →</button>
        </div>
      </div>`;
    document.querySelectorAll('[name="dest"]').forEach(r => r.addEventListener('change', () => {
      estado.destinatarios = r.value;
      document.getElementById('c-area').disabled = r.value !== 'area';
    }));
    document.getElementById('back-btn').addEventListener('click', pintarPaso2);
    document.getElementById('next-btn').addEventListener('click', () => {
      estado.area = estado.destinatarios === 'area' ? document.getElementById('c-area').value : '';
      estado.intentosMax = +document.getElementById('c-intentos').value;
      pintarPaso4();
    });
  }

  function pintarPaso4() {
    main.innerHTML = `
      <div class="card" style="max-width:720px;margin:0 auto">
        ${stepperHTML(4)}
        <h3>Vista Previa del Curso</h3>
        <div class="module-item" style="cursor:default">
          <div class="module-check" style="background:${catGradient(estado.categoria)};color:#fff">${catInitial(estado.categoria)}</div>
          <div style="flex:1">
            <div style="font-weight:700;font-size:15px">${esc(estado.titulo)}</div>
            <div style="font-size:13px;color:var(--text-soft)">${esc(estado.descripcion || 'Sin descripción')}</div>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0">
          <span class="badge badge-gray">${esc(estado.categoria)}</span>
          <span class="badge badge-gray">${esc(estado.nivel)}</span>
          <span class="badge badge-gray">${estado.modulos.length} módulos</span>
          <span class="badge badge-gray">${estado.destinatarios === 'area' ? 'Área: ' + esc(estado.area || '—') : 'Todos los empleados'}</span>
          <span class="badge badge-gray">Intentos: ${estado.intentosMax === 0 ? 'Ilimitados' : estado.intentosMax}</span>
        </div>
        <div id="mod-list">
          ${estado.modulos.map((m, i) => `
            <div class="module-item" style="cursor:default">
              <div class="module-check">${i + 1}</div>
              <div style="flex:1;font-weight:600;font-size:14px">${esc(m.titulo)}</div>
            </div>`).join('')}
        </div>
        <div style="display:flex;gap:10px;margin-top:16px">
          <button class="btn btn-outline" id="back-btn">← Atrás</button>
          <button class="btn btn-outline" id="borrador-btn">Guardar como borrador</button>
          <button class="btn btn-green" id="publicar-btn">🚀 Publicar Curso</button>
        </div>
        <div class="auth-err" id="curso-err"></div>
      </div>`;
    document.getElementById('back-btn').addEventListener('click', pintarPaso3);
    document.getElementById('borrador-btn').addEventListener('click', () => guardarCurso(false));
    document.getElementById('publicar-btn').addEventListener('click', () => guardarCurso(true));
  }

  async function guardarCurso(publicar) {
    const payload = {
      titulo: estado.titulo,
      descripcion: estado.descripcion || 'Curso generado con IA',
      categoria: estado.categoria,
      nivel: estado.nivel,
      documento_mongo_id: estado.docId,
      modulos: estado.modulos,
      area_destino: estado.destinatarios === 'area' ? (estado.area || null) : null,
      intentos_max: estado.intentosMax,
    };
    try {
      const curso = await api('/cursos', 'POST', payload);
      if (publicar) await api(`/cursos/${curso.id}/publicar`, 'POST');
      toast(publicar ? '✅ Curso publicado' : '📝 Curso guardado como borrador');
      go('cursos');
    } catch (e) {
      const err = document.getElementById('curso-err');
      if (err) err.textContent = e.message;
    }
  }

  pintarPaso1();
}

import { api } from './api.js';
import { header, esc, loading, toast } from './utils.js';
import { icon } from './icons.js';

const EXT_INFO = {
  pdf:  { label: 'Pdf',  color: '#2e7d32' },
  docx: { label: 'Docx', color: '#1565c0' },
  doc:  { label: 'Docx', color: '#1565c0' },
  txt:  { label: 'Txt',  color: '#8d6e63' },
};

function extension(nombre) {
  const m = /\.([a-z0-9]+)$/i.exec(nombre || '');
  return m ? m[1].toLowerCase() : '';
}

function donutEstado(activos, proceso, error) {
  const total = Math.max(activos + proceso + error, 1);
  const pct = Math.round((activos / total) * 100);
  const r = 46, cx = 56, cy = 56, circ = 2 * Math.PI * r;
  const segActivos = (activos / total) * circ;
  const segProceso = (proceso / total) * circ;
  return `
    <svg width="112" height="112" viewBox="0 0 112 112">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--gray-200)" stroke-width="13"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--green-pri)" stroke-width="13"
        stroke-dasharray="${segActivos} ${circ}" stroke-linecap="round" transform="rotate(-90 ${cx} ${cy})"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--warning)" stroke-width="13"
        stroke-dasharray="${segProceso} ${circ}" stroke-dashoffset="${-segActivos}"
        stroke-linecap="round" transform="rotate(-90 ${cx} ${cy})"/>
      <text x="${cx}" y="${cy - 6}" text-anchor="middle" font-size="22" font-weight="800" fill="var(--text)">${pct}%</text>
      <text x="${cx}" y="${cy + 14}" text-anchor="middle" font-size="11" fill="var(--text-soft)">Activos</text>
    </svg>`;
}

function barraTipos(conteo) {
  const max = Math.max(...Object.values(conteo), 1);
  const entradas = Object.entries(conteo);
  if (!entradas.length) return '<div style="color:var(--text-soft);font-size:13px">Sin documentos aún</div>';
  return `<div style="display:flex;gap:18px;align-items:flex-end;padding:6px 4px">
    ${entradas.map(([ext, count]) => {
      const info = EXT_INFO[ext] || { label: ext.toUpperCase() || 'Otros', color: 'var(--gray-400)' };
      const h = Math.max(Math.round((count / max) * 70), 14);
      return `
      <div style="display:flex;flex-direction:column;align-items:center;gap:6px">
        <div style="font-size:15px;font-weight:800">${count}</div>
        <div style="width:46px;height:${h}px;background:${info.color};border-radius:8px"></div>
        <div style="font-size:11px;color:var(--text-soft);font-weight:600">${esc(info.label)}</div>
      </div>`;
    }).join('')}
  </div>`;
}

export async function docs(user, go) {
  header('Documentos', 'Gestiona y consulta el conocimiento de tu empresa',
    `<label class="btn btn-dark" for="file-input" style="cursor:pointer;display:flex;align-items:center;gap:8px">
      ${icon('upload')} Cargar documentos
      <input type="file" id="file-input" accept=".pdf,.txt,.docx" style="display:none">
    </label>`);
  const main = document.getElementById('main');
  loading(main, 'cards');

  const lista = await api('/documentos').catch(() => []);

  const totalMB = lista.reduce((s, d) => s + d.tamanio, 0) / 1024 / 1024;
  const ultima = lista.length
    ? new Date(Math.max(...lista.map(d => new Date(d.subido_en).getTime())))
    : null;
  const conteoExt = {};
  lista.forEach(d => { const e = extension(d.nombre) || 'otros'; conteoExt[e] = (conteoExt[e] || 0) + 1; });

  main.innerHTML = `
    <div class="kpi-grid" style="margin-bottom:20px">
      <div class="kpi-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start">
          <div><div class="kpi-num">${lista.length}</div><div class="kpi-label">Documentos en total</div></div>
          <div style="color:var(--green-pri);opacity:.7">${icon('docs')}</div>
        </div>
      </div>
      <div class="kpi-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start">
          <div><div class="kpi-num">${lista.length}</div><div class="kpi-label">Procesado correctamente</div></div>
          <div style="color:var(--green-pri);opacity:.7">${icon('check')}</div>
        </div>
      </div>
      <div class="kpi-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start">
          <div><div class="kpi-num">${totalMB.toFixed(1)}</div><div class="kpi-label">MB de espacio utilizado</div></div>
          <div style="color:var(--green-pri);opacity:.7">${icon('book')}</div>
        </div>
      </div>
      <div class="kpi-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start">
          <div><div class="kpi-num" style="font-size:22px">${ultima ? ultima.toLocaleDateString('es-MX') : '—'}</div><div class="kpi-label">Última actualización</div></div>
          <div style="color:var(--green-pri);opacity:.7">${icon('chart')}</div>
        </div>
      </div>
    </div>

    <div class="grid-2" style="margin-bottom:20px">
      <div class="card">
        <h3 style="margin-bottom:14px;display:flex;align-items:center;gap:8px">${icon('chart')} Estado de Documentos</h3>
        <div style="display:flex;align-items:center;gap:24px;flex-wrap:wrap">
          ${donutEstado(lista.length, 0, 0)}
          <div style="display:flex;flex-direction:column;gap:8px;font-size:14px;font-weight:600">
            <span style="display:flex;align-items:center;gap:8px"><span style="width:10px;height:10px;border-radius:50%;background:var(--green-pri);display:inline-block"></span>Activos &nbsp;${lista.length}</span>
            <span style="display:flex;align-items:center;gap:8px"><span style="width:10px;height:10px;border-radius:50%;background:var(--warning);display:inline-block"></span>Proceso &nbsp;0</span>
            <span style="display:flex;align-items:center;gap:8px"><span style="width:10px;height:10px;border-radius:50%;background:var(--gray-300,#ccc);display:inline-block"></span>Error &nbsp;0</span>
          </div>
        </div>
      </div>
      <div class="card">
        <h3 style="margin-bottom:14px;display:flex;align-items:center;gap:8px">${icon('docs')} Tipos de archivo</h3>
        ${barraTipos(conteoExt)}
      </div>
    </div>

    <div style="margin-bottom:14px">
      <div class="search-bar">
        ${icon('search')}
        <input id="q" placeholder="Buscar documento…">
      </div>
    </div>
    <div class="card" style="padding:0;overflow:hidden;margin-bottom:20px">
      <div style="padding:14px 18px;font-weight:700;display:flex;align-items:center;gap:8px;border-bottom:1px solid var(--bd)">
        ${icon('docs')} Mis documentos
      </div>
      <table style="width:100%;border-collapse:collapse">
        <thead>
          <tr style="background:var(--gray-100);font-size:12px;color:var(--text-soft);text-transform:uppercase;letter-spacing:.04em">
            <th style="padding:12px 16px;text-align:left">Nombre del documento</th>
            <th style="padding:12px 16px;text-align:left">Categoría</th>
            <th style="padding:12px 16px;text-align:left">Fecha de carga</th>
            <th style="padding:12px 16px;text-align:left">Estado</th>
            <th style="padding:12px 16px;text-align:center">Acciones</th>
          </tr>
        </thead>
        <tbody id="doc-tbody">
          ${renderRows(lista)}
        </tbody>
      </table>
    </div>

    <div class="card" style="display:flex;align-items:center;gap:14px;background:var(--green-light);border-color:var(--green-pri)">
      <div style="color:var(--green-pri)">${icon('lock')}</div>
      <div>
        <div style="font-weight:700">Tus documentos están seguros</div>
        <div style="color:var(--text-soft);font-size:13px">Solo tu empresa tiene acceso a la información cargada. Protegemos tu conocimiento.</div>
      </div>
    </div>`;

  document.getElementById('q').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    document.getElementById('doc-tbody').innerHTML = renderRows(lista.filter(d => d.nombre.toLowerCase().includes(q)));
    bindDel();
  });
  bindDel();

  document.getElementById('file-input').addEventListener('change', async e => {
    const f = e.target.files[0];
    if (!f) return;
    const fd = new FormData();
    fd.append('archivo', f);
    fd.append('categoria', 'General');
    toast('Subiendo…');
    try {
      const r = await fetch('/api/documentos', { method: 'POST', credentials: 'same-origin', body: fd });
      if (!r.ok) throw new Error((await r.json()).detail);
      toast('✅ Documento subido');
      docs(user, go);
    } catch (err) { toast('Error: ' + err.message); }
    e.target.value = '';
  });

  function bindDel() {
    document.querySelectorAll('.del-doc').forEach(b => b.addEventListener('click', async () => {
      if (!confirm('¿Eliminar este documento?')) return;
      await api(`/documentos/${b.dataset.id}`, 'DELETE').catch(e => toast(e.message));
      toast('Eliminado'); docs(user, go);
    }));
  }
}

function renderRows(list) {
  if (!list.length) return '<tr><td colspan="5" style="padding:30px;text-align:center;color:var(--text-soft)">Sin documentos. Sube el primero.</td></tr>';
  return list.map(d => {
    const ext = extension(d.nombre);
    return `
    <tr style="border-top:1px solid var(--bd);font-size:14px">
      <td style="padding:12px 16px"><strong style="display:flex;align-items:center;gap:8px">${icon('docs')} ${esc(d.nombre)}</strong></td>
      <td style="padding:12px 16px"><span class="badge badge-green">${esc(d.categoria)}</span></td>
      <td style="padding:12px 16px;color:var(--text-soft)">${new Date(d.subido_en).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })}</td>
      <td style="padding:12px 16px"><span class="badge badge-green" style="display:inline-flex;align-items:center;gap:5px"><span style="width:6px;height:6px;border-radius:50%;background:currentColor;display:inline-block"></span>Activo</span></td>
      <td style="padding:12px 16px;text-align:center"><button class="btn btn-danger btn-sm del-doc" data-id="${d.id}" style="display:inline-flex;align-items:center;gap:5px">${icon('trash')} Eliminar</button></td>
    </tr>`;
  }).join('');
}

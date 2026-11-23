import { api } from './api.js';
import { header, esc, loading, toast } from './utils.js';

export async function docs(user, go) {
  header('Documentos', 'Gestiona los documentos fuente para generar cursos',
    `<label class="btn btn-dark" for="file-input" style="cursor:pointer">📤 Subir Documento
      <input type="file" id="file-input" accept=".pdf,.txt,.docx" style="display:none">
    </label>`);
  const main = document.getElementById('main');
  loading(main);

  const lista = await api('/documentos').catch(() => []);

  main.innerHTML = `
    <div style="margin-bottom:14px">
      <div class="search-bar">
        <span>🔍</span>
        <input id="q" placeholder="Buscar documento…">
      </div>
    </div>
    <div class="card" style="padding:0;overflow:hidden">
      <table style="width:100%;border-collapse:collapse">
        <thead>
          <tr style="background:var(--gray-100);font-size:13px;color:var(--text-soft)">
            <th style="padding:12px 16px;text-align:left">Documento</th>
            <th style="padding:12px 16px;text-align:left">Categoría</th>
            <th style="padding:12px 16px;text-align:left">Tamaño</th>
            <th style="padding:12px 16px;text-align:left">Subido</th>
            <th style="padding:12px 16px;text-align:left">Estado</th>
            <th style="padding:12px 16px"></th>
          </tr>
        </thead>
        <tbody id="doc-tbody">
          ${lista.length ? renderRows(lista) : '<tr><td colspan="6" style="padding:30px;text-align:center;color:var(--text-soft)">Sin documentos. Sube el primero.</td></tr>'}
        </tbody>
      </table>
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
  if (!list.length) return '<tr><td colspan="6" style="padding:30px;text-align:center;color:var(--text-soft)">Sin resultados</td></tr>';
  return list.map(d => `
    <tr style="border-top:1px solid var(--bd);font-size:14px">
      <td style="padding:12px 16px"><strong>📄 ${esc(d.nombre)}</strong></td>
      <td style="padding:12px 16px"><span class="badge badge-green">${esc(d.categoria)}</span></td>
      <td style="padding:12px 16px">${(d.tamanio/1024/1024).toFixed(1)} MB</td>
      <td style="padding:12px 16px">${new Date(d.subido_en).toLocaleDateString('es-MX')}</td>
      <td style="padding:12px 16px"><span class="badge badge-green">● Activo</span></td>
      <td style="padding:12px 16px"><button class="btn btn-danger btn-sm del-doc" data-id="${d.id}">Eliminar</button></td>
    </tr>`).join('');
}

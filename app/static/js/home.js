import { api } from './api.js';
import { header, esc, loading, catGradient, catInitial } from './utils.js';
import { icon } from './icons.js';

function miniChart(values, labels, colors) {
  const max = Math.max(...values, 1);
  const bars = values.map((v, i) => {
    const pct = Math.round((v / max) * 100);
    return `
      <div style="display:flex;flex-direction:column;align-items:center;gap:6px;flex:1">
        <div style="font-size:13px;font-weight:700;color:var(--text)">${v}</div>
        <div style="width:100%;height:80px;background:var(--gray-100);border-radius:6px;position:relative;overflow:hidden">
          <div style="
            position:absolute;bottom:0;left:0;right:0;
            height:${pct}%;background:${colors[i]};
            border-radius:6px 6px 0 0;transition:height .6s ease
          "></div>
        </div>
        <div style="font-size:11px;color:var(--text-soft);text-align:center">${labels[i]}</div>
      </div>`;
  }).join('');
  return `<div style="display:flex;gap:10px;align-items:flex-end;padding:8px 0">${bars}</div>`;
}

function lineChart(puntos) {
  const w = 320, h = 110, pad = 6;
  const max = Math.max(...puntos.map(p => p.valor), 1);
  const stepX = (w - pad * 2) / Math.max(puntos.length - 1, 1);
  const coords = puntos.map((p, i) => {
    const x = pad + i * stepX;
    const y = h - pad - (p.valor / max) * (h - pad * 2 - 16);
    return [x, y];
  });
  const linea = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ');
  const area = `${linea} L${coords[coords.length - 1][0]},${h - pad} L${coords[0][0]},${h - pad} Z`;
  return `
    <svg width="100%" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="overflow:visible">
      <path d="${area}" fill="var(--green-light)" stroke="none"/>
      <path d="${linea}" fill="none" stroke="var(--green-pri)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${coords.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="var(--green-pri)"/>`).join('')}
    </svg>
    <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-soft);margin-top:4px">
      ${puntos.map(p => `<span>${p.dia}</span>`).join('')}
    </div>`;
}

function ringChart(pct, label, color = 'var(--green-pri)') {
  const r = 36, cx = 44, cy = 44;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return `
    <svg width="88" height="88" viewBox="0 0 88 88">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--gray-200)" stroke-width="8"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="8"
        stroke-dasharray="${dash} ${circ}" stroke-dashoffset="${circ / 4}"
        stroke-linecap="round" transform="rotate(-90 ${cx} ${cy})"/>
      <text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="middle"
        font-size="14" font-weight="700" fill="var(--text)">${pct}%</text>
      <text x="${cx}" y="${cy + 16}" text-anchor="middle"
        font-size="9" fill="var(--text-soft)">${label}</text>
    </svg>`;
}

export async function home(user, go) {
  header('¡Hola, ' + user.nombre.split(' ')[0] + '!',
    'Aquí tienes el resumen de tus capacitaciones y el asistente IA');
  const main = document.getElementById('main');
  loading(main, 'cards');

  let stats = {}, progreso = [];
  try { stats = await api('/estadisticas'); } catch {}
  try { progreso = await api('/usuarios/progreso'); } catch {}

  const isAdmin = user.rol === 'admin';

  if (isAdmin) {
    const consultados = stats.cursos_mas_consultados ?? [];
    const usoSemana = stats.uso_semana ?? [];

    main.innerHTML = `
      <div style="display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap">
        <div style="flex:1;min-width:380px">
          <!-- KPIs -->
          <div class="kpi-grid" style="margin-bottom:20px">
            <div class="kpi-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start">
                <div><div class="kpi-num">${stats.documentos ?? 0}</div><div class="kpi-label">Documentos encargados</div></div>
                <div style="color:var(--green-pri);opacity:.7">${icon('docs')}</div>
              </div>
            </div>
            <div class="kpi-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start">
                <div><div class="kpi-num">${stats.preguntas_mes ?? 0}</div><div class="kpi-label">Preguntas realizadas (mes)</div></div>
                <div style="color:var(--green-pri);opacity:.7">${icon('chat')}</div>
              </div>
            </div>
            <div class="kpi-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start">
                <div><div class="kpi-num">${stats.cursos ?? 0}</div><div class="kpi-label">Cursos generados</div></div>
                <div style="color:var(--green-pri);opacity:.7">${icon('courses')}</div>
              </div>
            </div>
            <div class="kpi-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start">
                <div><div class="kpi-num">${stats.evaluaciones_mes ?? 0}</div><div class="kpi-label">Evaluaciones realizadas (mes)</div></div>
                <div style="color:var(--green-pri);opacity:.7">${icon('eval')}</div>
              </div>
            </div>
          </div>

          <!-- Actividad + Uso -->
          <div class="grid-2" style="margin-bottom:20px">
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
                <h3 style="margin:0">Actividad reciente</h3>
              </div>
              <div id="act-list">
                ${stats.actividad?.length
                  ? stats.actividad.map(a => `
                      <div style="display:flex;gap:10px;padding:8px 0;border-bottom:1px solid var(--bd);font-size:13px;align-items:flex-start">
                        <span style="flex-shrink:0;margin-top:1px">${a.icono}</span>
                        <span style="color:var(--text-soft)">${esc(a.texto)}</span>
                      </div>`).join('')
                  : '<div style="color:var(--text-soft);font-size:13px;padding:8px 0">Sin actividad reciente</div>'}
              </div>
            </div>
            <div class="card">
              <h3 style="margin-bottom:10px">Uso de la plataforma</h3>
              ${usoSemana.length ? lineChart(usoSemana) : '<div style="color:var(--text-soft);font-size:13px">Sin datos aún</div>'}
            </div>
          </div>

          <!-- Cursos más consultados -->
          <div class="card" style="margin-bottom:20px">
            <h3 style="margin-bottom:12px;display:flex;align-items:center;gap:8px">${icon('book')} Cursos más consultados</h3>
            ${consultados.length ? consultados.map((c, i) => `
              <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--bd)">
                <div style="width:24px;height:24px;border-radius:50%;background:var(--green-pri);color:#0f2a10;font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center;flex-shrink:0">${i + 1}</div>
                <div style="flex:1;min-width:0">
                  <div style="font-weight:600;font-size:13px">${esc(c.titulo)}</div>
                  <div style="font-size:12px;color:var(--text-soft)">${c.consultas} consultas</div>
                </div>
                <span style="color:var(--text-soft)">${icon('arrow')}</span>
              </div>`).join('')
            : '<div style="color:var(--text-soft);font-size:13px">Aún no hay cursos consultados</div>'}
          </div>

          <!-- Banner seguridad -->
          <div class="card" style="display:flex;align-items:center;gap:14px;background:var(--green-light);border-color:var(--green-pri)">
            <div style="color:var(--green-pri)">${icon('lock')}</div>
            <div>
              <div style="font-weight:700">Tu información está segura</div>
              <div style="color:var(--text-soft);font-size:13px">Solo se procesan documentos de tu empresa. No almacenamos datos personales.</div>
            </div>
          </div>
        </div>

        <div style="width:300px;flex-shrink:0;display:flex;flex-direction:column;gap:18px">
          <div class="card" style="text-align:center;background:var(--green-light);border-color:var(--green-pri)">
            <div style="color:var(--green-pri);display:flex;justify-content:center;margin-bottom:10px">${icon('chat')}</div>
            <div style="font-weight:700;margin-bottom:4px">¿Tienes alguna duda?</div>
            <div style="color:var(--text-soft);font-size:13px;margin-bottom:14px">Pregúntale a tu asistente de capacitación con IA</div>
            <button class="btn btn-dark" onclick="window._go('chat')" style="width:100%;display:flex;align-items:center;justify-content:center;gap:8px">
              ${icon('chat')} Ir al Chat
            </button>
          </div>
          <div class="card">
            <h3 style="margin-bottom:12px">Accesos rápidos</h3>
            <div style="display:flex;flex-direction:column;gap:8px">
              <button class="btn btn-outline" onclick="window._go('cursos')" style="justify-content:flex-start;display:flex;align-items:center;gap:8px">${icon('chart')} Ver reportes</button>
              <button class="btn btn-outline" onclick="window._go('docs')" style="justify-content:flex-start;display:flex;align-items:center;gap:8px">${icon('upload')} Cargar documentos</button>
              <button class="btn btn-outline" onclick="window._go('cursos')" style="justify-content:flex-start;display:flex;align-items:center;gap:8px">${icon('courses')} Crear curso</button>
              <button class="btn btn-outline" onclick="window._go('evaluaciones')" style="justify-content:flex-start;display:flex;align-items:center;gap:8px">${icon('eval')} Ver evaluaciones</button>
            </div>
          </div>
        </div>
      </div>`;
  } else {
    // Dashboard empleado
    const actual = progreso.find(c => c.pct > 0 && c.pct < 100);
    const completados = progreso.filter(c => c.pct === 100).length;
    const pendientes = progreso.filter(c => c.pct === 0).length;
    const totalPct = progreso.length > 0
      ? Math.round(progreso.reduce((s, c) => s + c.pct, 0) / progreso.length)
      : 0;

    main.innerHTML = `
      <!-- Curso actual + cursos asignados -->
      <div class="grid-2" style="margin-bottom:20px;align-items:start">
        <div class="card" style="overflow:hidden">
          <div style="font-size:17px;font-weight:700;margin-bottom:14px">Tu Curso Actual</div>
          ${actual ? `
            <div class="course-banner" style="background:${catGradient(actual.categoria)};border-radius:var(--radius-sm);margin-bottom:14px">${catInitial(actual.categoria)}</div>
            <div style="font-size:15px;font-weight:600;margin-bottom:8px">${esc(actual.titulo)}</div>
            <div style="margin-bottom:6px">
              <div class="progress-wrap"><div class="progress-bar" style="width:${actual.pct}%"></div></div>
            </div>
            <div style="color:var(--text-soft);font-size:13px;margin-bottom:14px">
              Llevas <strong>${actual.pct}%</strong> completo
            </div>
            <button class="btn btn-dark" onclick="window._go('cursos')" style="display:flex;align-items:center;gap:8px">
              ${icon('arrow')} Continuar
            </button>
          ` : `
            <div style="color:var(--text-soft);font-size:14px;margin-bottom:14px">
              No tienes cursos en progreso
            </div>
            <button class="btn btn-dark" onclick="window._go('cursos')" style="display:flex;align-items:center;gap:8px">
              ${icon('courses')} Ver cursos
            </button>`}
        </div>

        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <div style="font-size:17px;font-weight:700">Tus Cursos Asignados</div>
            <button class="btn btn-sm btn-outline" onclick="window._go('cursos')" style="display:flex;align-items:center;gap:6px">
              Ver todos ${icon('arrow')}
            </button>
          </div>
          <div>
            ${progreso.length ? progreso.slice(0, 4).map(c => `
              <div style="display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid var(--bd)">
                <div style="width:46px;height:46px;border-radius:10px;flex-shrink:0;background:${catGradient(c.categoria)};color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center">
                  ${catInitial(c.categoria)}
                </div>
                <div style="flex:1;min-width:0">
                  <span class="badge badge-blue" style="margin-bottom:3px;display:inline-block">${esc(c.categoria)}</span>
                  <div style="font-weight:600;font-size:13px">${esc(c.titulo)}</div>
                </div>
                <span class="badge badge-${c.pct===100?'green':c.pct>0?'orange':'gray'}" style="flex-shrink:0">
                  ${c.pct===100?'Completado':c.pct>0?'En proceso':'Por iniciar'}
                </span>
              </div>`).join('')
            : '<div style="color:var(--text-soft);font-size:13px;padding:10px 0">Sin cursos asignados aún</div>'}
          </div>
        </div>
      </div>

      <!-- Banner chat IA -->
      <div class="card" style="background:var(--green-light);border-color:var(--green-pri);display:flex;align-items:center;gap:14px;cursor:pointer" onclick="window._go('chat')">
        <div style="color:var(--green-pri);flex-shrink:0">${icon('chat')}</div>
        <div style="flex:1">
          <div style="font-weight:700;font-size:15px">¿Tienes alguna duda sobre un procedimiento?</div>
          <div style="color:var(--text-soft);font-size:13px">Pregúntale al asistente IA</div>
        </div>
        <button class="btn btn-dark" style="flex-shrink:0;display:flex;align-items:center;gap:6px">
          ${icon('arrow')} Preguntar
        </button>
      </div>`;
  }
}

import { icon } from './icons.js';

export const $ = s => document.querySelector(s);
export const $$ = s => [...document.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Agrega un botón de "ojo" para mostrar/ocultar el valor de un input de contraseña.
export function wirePasswordToggle(input) {
  if (!input || input.dataset.pwToggled) return;
  input.dataset.pwToggled = '1';
  const wrap = document.createElement('div');
  wrap.className = 'pw-wrap';
  input.parentNode.insertBefore(wrap, input);
  wrap.appendChild(input);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'pw-eye';
  btn.setAttribute('aria-label', 'Mostrar contraseña');
  btn.innerHTML = icon('eye');
  wrap.appendChild(btn);
  btn.addEventListener('click', () => {
    const mostrar = input.type === 'password';
    input.type = mostrar ? 'text' : 'password';
    btn.innerHTML = icon(mostrar ? 'eyeOff' : 'eye');
  });
}

export function wireAllPasswordToggles(root = document) {
  root.querySelectorAll('input[type="password"]').forEach(wirePasswordToggle);
}

export function toast(msg, ms = 2800) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._tid);
  t._tid = setTimeout(() => t.classList.remove('show'), ms);
}

export function header(title, sub = '', actions = '') {
  document.getElementById('header-area').innerHTML = `
    <div class="main-header">
      <div>
        <div class="page-title">${esc(title)}</div>
        ${sub ? `<div class="page-sub">${esc(sub)}</div>` : ''}
      </div>
      <div class="header-actions">${actions}</div>
    </div>`;
}

// Skeleton de carga animado
export function loading(el, type = 'cards') {
  if (type === 'table') {
    el.innerHTML = `
      <div class="skel-wrap">
        ${Array(5).fill(0).map(() => `
          <div class="skel-row">
            <div class="skel skel-avatar"></div>
            <div style="flex:1"><div class="skel skel-line" style="width:60%"></div><div class="skel skel-line" style="width:35%;margin-top:6px"></div></div>
            <div class="skel skel-line" style="width:80px"></div>
            <div class="skel skel-line" style="width:60px"></div>
          </div>`).join('')}
      </div>`;
  } else if (type === 'courses') {
    el.innerHTML = Array(3).fill(0).map(() => `
      <div class="skel-course-card">
        <div class="skel skel-thumb"></div>
        <div style="flex:1">
          <div class="skel skel-line" style="width:80%"></div>
          <div class="skel skel-line" style="width:55%;margin-top:8px"></div>
          <div class="skel skel-line" style="width:40%;margin-top:8px"></div>
        </div>
      </div>`).join('');
  } else {
    el.innerHTML = `
      <div class="kpi-grid">
        ${Array(3).fill(0).map(() => `<div class="card skel-kpi"><div class="skel skel-line" style="width:50%;height:36px"></div><div class="skel skel-line" style="width:70%;margin-top:10px"></div></div>`).join('')}
      </div>
      <div class="grid-2">
        <div class="card"><div class="skel skel-block"></div></div>
        <div class="card"><div class="skel skel-block"></div></div>
      </div>`;
  }
}

// Colores por categoría de curso
const CAT_GRADIENTS = {
  'General':             'linear-gradient(135deg,#2e7d32,#66bb6a)',
  'Seguridad':           'linear-gradient(135deg,#c62828,#ef5350)',
  'Atención al cliente': 'linear-gradient(135deg,#1565c0,#42a5f5)',
  'Operaciones':         'linear-gradient(135deg,#00695c,#26a69a)',
  'Ventas':              'linear-gradient(135deg,#4527a0,#7e57c2)',
  'Recursos Humanos':    'linear-gradient(135deg,#e65100,#ff7043)',
};
export function catGradient(cat) {
  return CAT_GRADIENTS[cat] || 'linear-gradient(135deg,#37474f,#78909c)';
}
export function catInitial(cat) {
  return (cat || 'G')[0].toUpperCase();
}

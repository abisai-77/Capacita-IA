export const $ = s => document.querySelector(s);
export const $$ = s => [...document.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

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

export function loading(el) {
  el.innerHTML = '<div style="padding:40px;text-align:center;color:var(--text-soft)">Cargando…</div>';
}

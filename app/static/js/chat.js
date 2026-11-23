import { api } from './api.js';
import { header, esc, loading } from './utils.js';

const SUGGESTIONS = [
  '¿Cuál es el protocolo de seguridad?',
  '¿Cómo reporto una incidencia?',
  '¿Cuáles son los horarios oficiales?',
];

export async function chat(user, go) {
  header('Asistente IA', 'Resuelve dudas con nuestro asistente inteligente',
    `<button class="btn btn-dark" id="new-chat-btn">+ Crear Conversación</button>`);
  const main = document.getElementById('main');

  let historial = [];
  try { historial = await api('/chat/historial?limit=10'); } catch {}

  main.innerHTML = `
    <div class="chat-layout">
      <!-- History panel -->
      <div class="chat-history">
        <div class="chat-history-header">
          <span style="font-weight:600;font-size:14px">Conversaciones</span>
          <span class="btn-icon" style="cursor:pointer" title="Buscar">🔍</span>
        </div>
        <div style="flex:1;overflow-y:auto">
          ${historial.length ? historial.map(h => `
            <div class="chat-hist-item">
              <div class="hist-title">💬 ${esc(h.pregunta || '…')}</div>
              <div class="hist-time">${formatDate(h.creado_en)}</div>
            </div>`).join('') : `<div style="padding:16px;color:var(--text-soft);font-size:13px">Sin conversaciones previas</div>`}
        </div>
      </div>
      <!-- Main chat -->
      <div class="chat-main">
        <div class="chat-msgs" id="msgs">
          <div class="chat-bubble-row">
            <div class="chat-avatar">🤖</div>
            <div class="chat-bubble bot">¡Hola, ${esc(user.nombre.split(' ')[0])}! ¿En qué puedo ayudarte hoy?</div>
          </div>
        </div>
        <div class="chat-suggestions" id="sugg-wrap">
          ${SUGGESTIONS.map(s => `<button class="chat-sugg" data-q="${esc(s)}">${esc(s)}</button>`).join('')}
        </div>
        <div class="chat-ref">📄 Basado en los documentos de tu empresa</div>
        <div class="chat-input-area">
          <textarea id="chat-input" rows="1" placeholder="Escribe tu duda con tus propias palabras…"></textarea>
          <button class="btn-send" id="send-btn">➤</button>
        </div>
      </div>
    </div>`;

  const msgs = document.getElementById('msgs');
  const inp = document.getElementById('chat-input');

  document.querySelectorAll('.chat-sugg').forEach(b => b.addEventListener('click', () => {
    inp.value = b.dataset.q;
    send();
  }));

  document.getElementById('send-btn').addEventListener('click', send);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
  document.getElementById('new-chat-btn')?.addEventListener('click', () => {
    msgs.innerHTML = `<div class="chat-bubble-row"><div class="chat-avatar">🤖</div>
      <div class="chat-bubble bot">¡Hola! ¿En qué puedo ayudarte hoy?</div></div>`;
    document.getElementById('sugg-wrap').classList.remove('hide');
  });

  async function send() {
    const q = inp.value.trim();
    if (!q) return;
    inp.value = '';
    document.getElementById('sugg-wrap').classList.add('hide');
    addMsg(q, 'user', user.nombre);
    const thinking = addMsg('…', 'bot', '🤖');
    try {
      const r = await api('/chat', 'POST', { pregunta: q });
      thinking.querySelector('.chat-bubble').textContent = r.respuesta;
    } catch (e) {
      thinking.querySelector('.chat-bubble').textContent = 'Error: ' + e.message;
    }
    msgs.scrollTop = msgs.scrollHeight;
  }

  function addMsg(text, type, who) {
    const isUser = type === 'user';
    const div = document.createElement('div');
    div.className = `chat-bubble-row${isUser ? ' user' : ''}`;
    div.innerHTML = `
      <div class="chat-avatar">${isUser ? user.nombre[0].toUpperCase() : '🤖'}</div>
      <div class="chat-bubble ${isUser ? 'user' : 'bot'}">${esc(text)}</div>`;
    msgs.appendChild(div);
    msgs.scrollTop = msgs.scrollHeight;
    return div;
  }
}

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const hoy = new Date();
  if (d.toDateString() === hoy.toDateString()) return 'Hoy, ' + d.toLocaleTimeString('es-MX', {hour:'2-digit',minute:'2-digit'});
  const ayer = new Date(hoy); ayer.setDate(hoy.getDate()-1);
  if (d.toDateString() === ayer.toDateString()) return 'Ayer';
  return d.toLocaleDateString('es-MX');
}

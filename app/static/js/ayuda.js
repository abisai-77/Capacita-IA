import { header } from './utils.js';
import { icon } from './icons.js';

const FAQ = [
  {
    q: '¿Cómo inicio un curso?',
    a: 'Ve a la sección <strong>Mis Cursos</strong> en el menú lateral, selecciona el curso que te interesa y haz clic en "Iniciar". Puedes avanzar módulo por módulo y retomar donde lo dejaste en cualquier momento.'
  },
  {
    q: '¿Cómo funciona el asistente IA?',
    a: 'El <strong>Chat IA</strong> responde preguntas basándose en los documentos corporativos que el administrador ha subido a la plataforma. Escribe tu pregunta y el asistente buscará la respuesta más relevante en el repositorio de conocimiento de tu empresa.'
  },
  {
    q: '¿Qué pasa si no apruebo una evaluación?',
    a: 'Puedes volver a tomar la evaluación. Cada intento queda registrado. Se necesita <strong>70 puntos o más</strong> para aprobar. Te recomendamos revisar el contenido del módulo antes de intentarlo de nuevo.'
  },
  {
    q: '¿Cómo cambio mi contraseña?',
    a: 'Dirígete a <strong>Configuración</strong> en el menú y selecciona la sección "Cambiar contraseña". Necesitas tu contraseña actual para poder establecer una nueva.'
  },
  {
    q: '¿Cómo subo un documento (solo administradores)?',
    a: 'En la sección <strong>Documentos</strong> haz clic en "Subir Documento". Se aceptan archivos PDF, TXT y DOCX. Una vez subido, el contenido estará disponible para generar cursos con IA y para el asistente de chat.'
  },
  {
    q: '¿Cómo creo un curso con IA (solo administradores)?',
    a: 'En <strong>Cursos</strong> haz clic en "+ Crear Curso". Selecciona un documento fuente, escribe el título y categoría, y haz clic en "Generar con IA". El sistema creará automáticamente los módulos a partir del contenido del documento. Revisa y publica cuando esté listo.'
  },
  {
    q: '¿Cómo elimino un usuario (solo administradores)?',
    a: 'En la sección <strong>Usuarios</strong>, busca al usuario en la tabla y haz clic en el botón de eliminar (ícono de papelera). Se te pedirá confirmación antes de proceder. Esta acción no se puede deshacer.'
  },
];

export function ayuda(user, go) {
  header('Centro de Ayuda', 'Encuentra respuestas a las preguntas más frecuentes');
  const main = document.getElementById('main');

  main.innerHTML = `
    <div style="max-width:760px;margin:0 auto;display:flex;flex-direction:column;gap:16px">

      <!-- Búsqueda rápida -->
      <div class="search-bar" style="max-width:100%">
        ${icon('search')}
        <input id="faq-q" placeholder="Buscar en la ayuda…">
      </div>

      <!-- Cards de acceso rápido -->
      <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr)">
        <div class="card" style="text-align:center;cursor:pointer;transition:box-shadow .2s" onclick="document.getElementById('faq-0').open=true;document.getElementById('faq-0').scrollIntoView({behavior:'smooth'})">
          <div style="display:flex;justify-content:center;margin-bottom:8px;color:var(--green-pri)">${icon('book', '')}</div>
          <div style="font-weight:600;font-size:13px">Cursos</div>
          <div style="font-size:12px;color:var(--text-soft)">Cómo iniciar y avanzar</div>
        </div>
        <div class="card" style="text-align:center;cursor:pointer" onclick="document.getElementById('faq-1').open=true;document.getElementById('faq-1').scrollIntoView({behavior:'smooth'})">
          <div style="display:flex;justify-content:center;margin-bottom:8px;color:var(--green-pri)">${icon('chat', '')}</div>
          <div style="font-weight:600;font-size:13px">Chat IA</div>
          <div style="font-size:12px;color:var(--text-soft)">Cómo hacer preguntas</div>
        </div>
        <div class="card" style="text-align:center;cursor:pointer" onclick="document.getElementById('faq-3').open=true;document.getElementById('faq-3').scrollIntoView({behavior:'smooth'})">
          <div style="display:flex;justify-content:center;margin-bottom:8px;color:var(--green-pri)">${icon('settings', '')}</div>
          <div style="font-weight:600;font-size:13px">Mi cuenta</div>
          <div style="font-size:12px;color:var(--text-soft)">Perfil y contraseña</div>
        </div>
      </div>

      <!-- FAQ acordeón -->
      <div class="card" style="padding:0;overflow:hidden">
        <div style="padding:16px 20px;border-bottom:1px solid var(--bd);font-weight:600;font-size:15px">
          Preguntas frecuentes
        </div>
        <div id="faq-list">
          ${FAQ.map((item, i) => `
            <details id="faq-${i}" style="border-bottom:1px solid var(--bd)">
              <summary style="
                padding:14px 20px;cursor:pointer;font-weight:500;font-size:14px;
                display:flex;justify-content:space-between;align-items:center;
                list-style:none;user-select:none;
              " class="faq-summary">
                <span class="faq-text">${item.q}</span>
                <span class="faq-arrow" style="color:var(--text-soft);flex-shrink:0;margin-left:12px">${icon('arrow')}</span>
              </summary>
              <div style="padding:0 20px 16px;color:var(--text-soft);font-size:14px;line-height:1.6">
                ${item.a}
              </div>
            </details>`).join('')}
        </div>
      </div>

      <!-- Contacto -->
      <div class="card" style="background:var(--green-light);border-color:var(--green-pri)">
        <div style="display:flex;align-items:center;gap:14px">
          <div style="color:var(--green-pri);flex-shrink:0">${icon('mail')}</div>
          <div>
            <div style="font-weight:600;font-size:14px">¿No encontraste lo que buscabas?</div>
            <div style="color:var(--text-soft);font-size:13px">Contacta al administrador de la plataforma para soporte adicional.</div>
          </div>
        </div>
      </div>

    </div>`;

  // Búsqueda en FAQ
  document.getElementById('faq-q').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    document.querySelectorAll('#faq-list details').forEach((det, i) => {
      const match = !q || FAQ[i].q.toLowerCase().includes(q) || FAQ[i].a.toLowerCase().includes(q);
      det.style.display = match ? '' : 'none';
      if (match && q) det.open = true;
    });
  });
}

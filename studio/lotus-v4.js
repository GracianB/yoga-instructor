const META_KEY = 'lotus-v4-planner-meta';
const PHASES = ['Calentamiento', 'Secuencia principal', 'Equilibrio', 'Relajación', 'Cierre'];
const TEMPLATES = {
  hatha: ['Montaña', 'Gato-vaca', 'Perro boca abajo', 'Guerrero II', 'Pinza de pie', 'Savasana'],
  vinyasa: ['Montaña', 'Plancha', 'Perro boca abajo', 'Guerrero I', 'Guerrero II', 'Savasana'],
  yin: ['Mariposa', 'Esfinge', 'Paloma', 'Pinza sentada', 'Savasana'],
  movilidad: ['Gato-vaca', 'Perro boca abajo', 'Guerrero II', 'Paloma', 'Savasana'],
  equilibrio: ['Montaña', 'Árbol', 'Guerrero III', 'Danza', 'Savasana'],
  respiracion: ['Montaña', 'Savasana']
};

const qs = (s, root = document) => root.querySelector(s);
const qsa = (s, root = document) => [...root.querySelectorAll(s)];
const safe = (value) => String(value || '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[ch]));

function getMeta() {
  try { return JSON.parse(localStorage.getItem(META_KEY) || '{}'); } catch { return {}; }
}
function setMeta(meta) { localStorage.setItem(META_KEY, JSON.stringify(meta)); }
function currentKey() { return (qs('#class-title')?.value || qs('#sequence-title')?.value || 'Mi clase').trim() || 'Mi clase'; }

function addPlanner() {
  const host = qs('#editor');
  if (!host || qs('#lotus-v4-planner')) return;
  const panel = document.createElement('section');
  panel.id = 'lotus-v4-planner';
  panel.className = 'v4-planner';
  panel.innerHTML = `
    <div class="v4-heading"><div><span class="eyebrow">Lotus V4 · The Living Studio</span><h2>Diseño profesional de clase</h2></div><strong id="v4-total">0 min</strong></div>
    <p class="v4-intro">Prepara una sesión completa y editable. La planificación se guarda localmente en este dispositivo.</p>
    <div class="v4-controls">
      <label>Nivel<select id="v4-level"><option>Todos los niveles</option><option>Inicial</option><option>Intermedio</option><option>Avanzado</option></select></label>
      <label>Duración objetivo<select id="v4-duration"><option value="30">30 min</option><option value="45">45 min</option><option value="60" selected>60 min</option><option value="75">75 min</option><option value="90">90 min</option></select></label>
      <label>Intensidad<select id="v4-intensity"><option>Suave</option><option selected>Moderada</option><option>Dinámica</option></select></label>
      <label>Objetivo<select id="v4-goal"><option>Presencia y calma</option><option>Movilidad</option><option>Fuerza</option><option>Equilibrio</option><option>Respiración y relajación</option></select></label>
    </div>
    <div class="v4-templates"><span>Comenzar desde una base:</span>${Object.entries({hatha:'Hatha',vinyasa:'Vinyasa Flow',yin:'Yin',movilidad:'Movilidad',equilibrio:'Equilibrio',respiracion:'Respiración'}).map(([id,label]) => `<button type="button" class="ghost v4-template" data-template="${id}">${label}</button>`).join('')}</div>
    <div class="v4-status" id="v4-status" role="status">Añade posturas desde el Atlas y asígnalas a una fase.</div>
  `;
  const layout = qs('.editor-layout', host);
  if (layout) host.insertBefore(panel, layout); else host.append(panel);
  const meta = getMeta()[currentKey()] || {};
  for (const [id, value] of Object.entries({ 'v4-level':meta.level, 'v4-duration':meta.duration, 'v4-intensity':meta.intensity, 'v4-goal':meta.goal })) if (value != null && qs(`#${id}`)) qs(`#${id}`).value = value;
  qsa('#lotus-v4-planner select').forEach(el => el.addEventListener('change', persistMeta));
  qsa('.v4-template').forEach(button => button.addEventListener('click', () => applyTemplate(button.dataset.template)));
}

function persistMeta() {
  const all = getMeta();
  all[currentKey()] = { level: qs('#v4-level')?.value, duration: qs('#v4-duration')?.value, intensity: qs('#v4-intensity')?.value, goal: qs('#v4-goal')?.value, savedAt: new Date().toISOString() };
  setMeta(all);
  updatePlanning();
}

function applyTemplate(id) {
  const status = qs('#v4-status');
  const names = TEMPLATES[id] || [];
  const cards = qsa('[data-asana], .asana-card, [data-pose]');
  let added = 0;
  names.forEach(name => {
    const card = cards.find(el => (el.textContent || '').toLowerCase().includes(name.toLowerCase()));
    if (card) { card.click(); added += 1; }
  });
  if (status) status.textContent = added ? `${Object.keys(TEMPLATES).includes(id) ? id[0].toUpperCase() + id.slice(1) : 'Plantilla'} añadida: ${added} posturas. Ajusta fases y tiempos a tu grupo.` : 'La plantilla está disponible, pero no se encontraron coincidencias en el Atlas actual.';
  persistMeta();
  updatePlanning();
}

function decorateItems() {
  qsa('.sequence-item').forEach(item => {
    if (item.querySelector('.v4-phase')) return;
    const controls = document.createElement('div');
    controls.className = 'v4-item-tools';
    controls.innerHTML = `<label>Fase<select class="v4-phase">${PHASES.map(p => `<option>${p}</option>`).join('')}</select></label><span class="v4-next-label">Transición clara</span>`;
    item.append(controls);
    controls.querySelector('select').addEventListener('change', updatePlanning);
  });
  updatePlanning();
}

function updatePlanning() {
  const items = qsa('.sequence-item');
  const seconds = items.reduce((sum, item) => sum + Number(item.dataset.duration || item.querySelector('[data-duration]')?.value || 60), 0);
  const minutes = Math.max(0, Math.round(seconds / 60));
  if (qs('#v4-total')) qs('#v4-total').textContent = `${minutes} min`;
  const target = Number(qs('#v4-duration')?.value || 60);
  const status = qs('#v4-status');
  if (status && items.length) status.textContent = `${items.length} posturas · ${minutes} min planificados · objetivo ${target} min. Las alternativas y precauciones se mantienen en el editor.`;
}

function openImmersive() {
  const items = qsa('.sequence-item');
  if (!items.length) return;
  const overlay = document.createElement('section');
  overlay.className = 'v4-immersive';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', 'Modo instructor');
  overlay.innerHTML = `<div class="v4-live-card"><div class="v4-live-top"><span>LOTUS · MODO INSTRUCTOR</span><button type="button" class="ghost" data-close>Salir</button></div><div class="v4-live-phase">Preparación</div><h2 data-live-title></h2><div class="v4-live-timer" data-live-timer>00:60</div><p data-live-next></p><div class="v4-live-actions"><button type="button" class="primary" data-pause>Pausar</button><button type="button" class="ghost" data-prev>Anterior</button><button type="button" class="ghost" data-next>Siguiente</button><button type="button" class="ghost" data-fullscreen>Pantalla completa</button><button type="button" class="ghost" data-speak>Leer indicación</button></div></div>`;
  document.body.append(overlay);
  let index = 0, remaining = Number(items[0].dataset.duration || 60), paused = false;
  const title = overlay.querySelector('[data-live-title]'), timer = overlay.querySelector('[data-live-timer]'), next = overlay.querySelector('[data-live-next]'), phase = overlay.querySelector('.v4-live-phase');
  const render = () => { const item = items[index]; title.textContent = item.querySelector('h3, strong, .pose-name')?.textContent?.trim() || `Postura ${index + 1}`; phase.textContent = item.querySelector('.v4-phase')?.value || 'Secuencia'; remaining = Number(item.dataset.duration || 60); timer.textContent = `00:${String(remaining).padStart(2, '0')}`; next.textContent = index < items.length - 1 ? `Siguiente transición: ${items[index + 1].querySelector('h3, strong, .pose-name')?.textContent?.trim() || 'continuar'}` : 'Cierre de la práctica'; };
  const close = () => { clearInterval(clock); overlay.remove(); if (document.fullscreenElement) document.exitFullscreen?.(); };
  const clock = setInterval(() => { if (!paused && remaining > 0) { remaining -= 1; timer.textContent = `00:${String(remaining).padStart(2, '0')}`; if (remaining === 0 && index < items.length - 1) { index += 1; render(); } } }, 1000);
  overlay.querySelector('[data-close]').onclick = close;
  overlay.querySelector('[data-pause]').onclick = (event) => { paused = !paused; event.currentTarget.textContent = paused ? 'Reanudar' : 'Pausar'; };
  overlay.querySelector('[data-prev]').onclick = () => { index = Math.max(0, index - 1); render(); };
  overlay.querySelector('[data-next]').onclick = () => { index = Math.min(items.length - 1, index + 1); render(); };
  overlay.querySelector('[data-fullscreen]').onclick = () => overlay.requestFullscreen?.();
  overlay.querySelector('[data-speak]').onclick = () => window.speechSynthesis?.speak(new SpeechSynthesisUtterance(`${title.textContent}. ${next.textContent}`));
  overlay.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  render();
}

function hookTeaching() {
  const button = qs('#teach-sequence, [data-action="teach"]');
  if (button) { button.addEventListener('click', event => { event.preventDefault(); event.stopImmediatePropagation(); openImmersive(); }, { capture: true }); }
}

function init() {
  addPlanner();
  decorateItems();
  hookTeaching();
  const sequenceList = qs('#sequence-list');
  if (sequenceList) {
    const observer = new MutationObserver(() => { decorateItems(); });
    observer.observe(sequenceList, { childList: true });
  }
  window.addEventListener('beforeunload', persistMeta);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

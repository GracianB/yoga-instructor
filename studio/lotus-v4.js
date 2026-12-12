import { analyzeSequence } from './v5/domain/sequence-analysis.mjs';

const META_KEY = 'lotus-v4-planner-meta';
const PHASES = ['Calentamiento', 'Secuencia principal', 'Equilibrio', 'Relajación', 'Cierre'];
const POSE_RULES = {
  arrive: { family: 'seated arrival', intensity: 0 },
  cat: { family: 'spinal mobility', intensity: 1 },
  fold: { family: 'forward fold', intensity: 1 },
  warrior: { family: 'standing strength', intensity: 2 },
  tree: { family: 'balance', intensity: 2 },
  rest: { family: 'rest', intensity: 0, recovery: true }
};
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
function sequencePhaseEntries(rows = qsa('.sequence-item')) {
  const occurrences = new Map();
  return rows.map(item => {
    const base = item.dataset.poseId || 'unidentified-pose';
    const occurrence = occurrences.get(base) || 0;
    occurrences.set(base, occurrence + 1);
    return { key: `${base}#${occurrence}`, phase: item.querySelector('.v4-phase')?.value || PHASES[0] };
  });
}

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
    <section class="v5-flow-review" id="v5-flow-review" aria-labelledby="v5-flow-title">
      <div class="v5-flow-heading"><div><span class="eyebrow">LUCARIO V5 · FLOW ENGINE</span><h3 id="v5-flow-title">Revisión de la secuencia</h3></div><span class="v5-estimate">Estimación orientativa</span></div>
      <div class="v5-flow-metrics" data-flow-metrics></div>
      <div class="v5-flow-columns"><div><h4 data-flow-phases-title>Tiempo por fase</h4><div class="v5-phase-bars" data-flow-phases></div></div><div><h4 data-flow-intensity-title>Ritmo estimado</h4><div class="v5-intensity-track" data-flow-intensity role="img"></div><p class="v5-quiet" data-flow-intensity-note></p></div></div>
      <div class="v5-recommendations" data-flow-recommendations aria-live="polite"></div>
      <details class="v5-assumptions"><summary data-flow-assumptions-title>Cómo se calcula</summary><ul data-flow-assumptions></ul></details>
    </section>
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
  all[currentKey()] = { ...all[currentKey()], level: qs('#v4-level')?.value, duration: qs('#v4-duration')?.value, intensity: qs('#v4-intensity')?.value, goal: qs('#v4-goal')?.value, phases: Object.fromEntries(sequencePhaseEntries().map(({ key, phase }) => [key, phase])), savedAt: new Date().toISOString() };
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
  const savedPhases = getMeta()[currentKey()]?.phases || {};
  const occurrences = new Map();
  qsa('.sequence-item').forEach(item => {
    let phase = item.querySelector('.v4-phase');
    if (!phase) {
      const controls = document.createElement('div');
      controls.className = 'v4-item-tools';
      controls.innerHTML = `<label>Fase<select class="v4-phase">${PHASES.map(p => `<option>${p}</option>`).join('')}</select></label><span class="v4-next-label">Transición clara</span>`;
      item.append(controls);
      phase = controls.querySelector('select');
      phase.value = 'Secuencia principal';
      phase.addEventListener('change', persistMeta);
    }
    const base = item.dataset.poseId || 'unidentified-pose';
    const occurrence = occurrences.get(base) || 0;
    occurrences.set(base, occurrence + 1);
    const saved = savedPhases[`${base}#${occurrence}`];
    if (saved && PHASES.includes(saved)) phase.value = saved;
  });
  updatePlanning();
  if (qsa('.sequence-item').length) persistMeta();
}

function updatePlanning() {
  const items = qsa('.sequence-item');
  const seconds = items.reduce((sum, item) => sum + Number(item.dataset.duration || item.querySelector('[data-duration]')?.value || 60), 0);
  const minutes = Math.max(0, Math.round(seconds / 60));
  if (qs('#v4-total')) qs('#v4-total').textContent = `${minutes} min`;
  const target = Number(qs('#v4-duration')?.value || 60);
  const status = qs('#v4-status');
  if (status && items.length) status.textContent = `${items.length} posturas · ${minutes} min planificados · objetivo ${target} min. Las alternativas y precauciones se mantienen en el editor.`;
  renderFlowReview(items, target);
}

function renderFlowReview(rows, targetMinutes) {
  const root = qs('#v5-flow-review');
  if (!root) return;
  const english = document.documentElement.lang === 'en';
  const flow = analyzeSequence(rows.map((row, index) => {
    const rule = POSE_RULES[row.dataset.poseId] || { family: 'unclassified', intensity: 1 };
    return {
      id: row.dataset.poseId || `item-${index + 1}`,
      duration: row.querySelector('.duration')?.value || row.dataset.duration || 60,
      phase: row.querySelector('.v4-phase')?.value,
      side: row.querySelector('.side-select')?.value || 'both',
      ...rule
    };
  }), targetMinutes);
  const metrics = qs('[data-flow-metrics]', root);
  const metric = (label, value) => `<div class="v5-flow-metric"><span>${label}</span><strong>${value}</strong></div>`;
  metrics.innerHTML = [
    metric(english ? 'Planned time' : 'Tiempo planificado', `${Math.round(flow.totalSeconds / 60)} min`),
    metric(english ? 'Marked side balance' : 'Equilibrio lateral marcado', flow.sideBalance === null ? '—' : `${flow.sideBalance}%`),
    metric(english ? 'Movement families' : 'Familias de movimiento', flow.familyCount),
    metric(english ? 'Family changes' : 'Cambios de familia', flow.transitionChanges),
    metric(english ? 'Recovery time' : 'Tiempo de recuperación', `${Math.round(flow.recoverySeconds / 60)} min`)
  ].join('');

  const phaseRoot = qs('[data-flow-phases]', root);
  const phaseTitle = qs('[data-flow-phases-title]', root);
  if (phaseTitle) phaseTitle.textContent = english ? 'Time by phase' : 'Tiempo por fase';
  const phaseNames = english ? { Calentamiento: 'Warm-up', 'Secuencia principal': 'Main sequence', Equilibrio: 'Balance', Relajación: 'Relaxation', Cierre: 'Closing', 'Sin fase': 'Unassigned' } : {};
  phaseRoot.replaceChildren(...flow.phases.map(phase => {
    const row = document.createElement('div'); row.className = 'v5-phase-row';
    const label = document.createElement('span'); label.textContent = phaseNames[phase.name] || phase.name;
    const track = document.createElement('span'); track.className = 'v5-phase-track';
    const bar = document.createElement('span'); bar.className = 'v5-phase-fill'; bar.style.width = `${flow.totalSeconds ? phase.seconds / flow.totalSeconds * 100 : 0}%`; track.append(bar);
    const value = document.createElement('strong'); value.textContent = `${Math.round(phase.seconds / 60)} min`;
    row.append(label, track, value); return row;
  }));

  const intensity = qs('[data-flow-intensity]', root);
  const intensityTitle = qs('[data-flow-intensity-title]', root);
  if (intensityTitle) intensityTitle.textContent = english ? 'Estimated pace' : 'Ritmo estimado';
  intensity.setAttribute('aria-label', english ? 'Estimated movement intensity by sequence item, from 0 to 3' : 'Intensidad estimada por postura, de 0 a 3');
  intensity.replaceChildren(...flow.intensityProfile.map((point, index) => {
    const bar = document.createElement('span'); bar.className = 'v5-intensity-bar';
    bar.style.setProperty('--flow-level', String(Math.max(0.12, point.value / 3)));
    bar.title = `${english ? 'Item' : 'Postura'} ${index + 1}: ${point.value}/3`;
    return bar;
  }));
  const intensityNote = qs('[data-flow-intensity-note]', root);
  if (intensityNote) intensityNote.textContent = english ? 'Planning estimate from authored pose rules, not a physiological measurement.' : 'Estimación de planificación según reglas de posturas; no es una medición fisiológica.';

  const labels = english ? {
    'duration-fit': ['Time target differs', `Planned ${Math.round(flow.totalSeconds / 60)} min vs target ${targetMinutes} min.`, 'Change item durations, revise the target, or keep the difference intentionally.', 'Time changes can shift pacing; changing the target can change the class promise.', 'Help the plan fit available time without forcing a pace.', `${flow.itemCount} items · ${flow.totalSeconds} seconds in duration fields.`],
    'side-review': ['Review side markings', `Marked side balance: ${flow.sideBalance}%.`, 'Review unilateral entries, add/remove a side, or keep the asymmetry intentionally.', 'Adding a side takes time; symmetry may not be the instructor’s intention.', 'Make side choices visible before teaching.', `Left ${flow.sideExposure.left} units · right ${flow.sideExposure.right} units; “both” counts equally on both sides.`],
    'pacing-review': ['Review effort sequence', 'Two higher-effort entries appear consecutively in the authored estimate.', 'Insert a pause, reorder the sequence, or keep the progression intentionally.', 'A pause changes duration; reordering can change the class narrative.', 'Give the instructor a chance to review pacing.', 'Uses only authored pose rules and the current sequence order.']
  } : {
    'duration-fit': ['El tiempo se aleja del objetivo', `Plan: ${Math.round(flow.totalSeconds / 60)} min; objetivo: ${targetMinutes} min.`, 'Ajustar duraciones, cambiar el objetivo o mantener la diferencia deliberadamente.', 'Cambiar tiempos modifica el ritmo; cambiar el objetivo cambia la promesa de la clase.', 'Acercar el plan al tiempo disponible sin imponer un ritmo.', `${flow.itemCount} posturas · ${flow.totalSeconds} segundos en sus campos de duración.`],
    'side-review': ['Revisar los lados marcados', `Equilibrio lateral marcado: ${flow.sideBalance}%.`, 'Revisar posturas unilaterales, añadir o quitar un lado, o mantener la asimetría.', 'Añadir un lado lleva tiempo; la simetría puede no ser la intención.', 'Hacer visibles las elecciones laterales antes de impartir.', `Izquierda ${flow.sideExposure.left} unidades · derecha ${flow.sideExposure.right}; “ambos” cuenta por igual.`],
    'pacing-review': ['Revisar el orden del esfuerzo', 'La estimación muestra dos posturas de esfuerzo mayor seguidas.', 'Añadir una pausa, reordenar o mantener la progresión intencionadamente.', 'Una pausa cambia la duración; reordenar puede cambiar la narrativa.', 'Invitar al instructor a revisar el ritmo.', 'Usa solo reglas de posturas y el orden actual de la secuencia.']
  };
  const recommendationRoot = qs('[data-flow-recommendations]', root);
  const title = english ? 'Decision prompts' : 'Pistas para decidir';
  recommendationRoot.replaceChildren();
  const heading = document.createElement('h4'); heading.textContent = title; recommendationRoot.append(heading);
  if (!flow.recommendations.length) {
    const calm = document.createElement('p'); calm.className = 'v5-quiet'; calm.textContent = english ? 'No rule-based prompts for the current inputs. Review the sequence in the context of your group.' : 'No hay avisos según las reglas actuales. Revisa la secuencia pensando en tu grupo.'; recommendationRoot.append(calm);
  } else flow.recommendations.forEach(item => {
    const copy = labels[item.id]; const card = document.createElement('article'); card.className = 'v5-recommendation';
    const h = document.createElement('h5'); h.textContent = copy[0];
    const evidence = document.createElement('p'); evidence.textContent = `${english ? 'Detects' : 'Detecta'}: ${copy[1]} ${english ? 'Uses' : 'Usa'}: ${copy[5]}`;
    const alternatives = document.createElement('p'); alternatives.textContent = `${english ? 'Options' : 'Alternativas'}: ${copy[2]}`;
    const tradeoff = document.createElement('p'); tradeoff.textContent = `${english ? 'Trade-off' : 'Coste de oportunidad'}: ${copy[3]}`;
    const aim = document.createElement('p'); aim.textContent = `${english ? 'Intended outcome' : 'Resultado buscado'}: ${copy[4]}`;
    card.append(h, evidence, alternatives, tradeoff, aim); recommendationRoot.append(card);
  });
  const assumptionsTitle = qs('[data-flow-assumptions-title]', root);
  if (assumptionsTitle) assumptionsTitle.textContent = english ? 'How this is calculated' : 'Cómo se calcula';
  const assumptions = qs('[data-flow-assumptions]', root);
  const assumptionCopy = english ? flow.assumptions : [
    'La intensidad y recuperación son estimaciones de planificación escritas para cada postura, no mediciones fisiológicas.',
    'Un cambio de familia de movimiento se cuenta como transición; no significa que sea insegura o difícil.',
    'Cada entrada “ambos” cuenta por igual a izquierda y derecha; el tiempo no se pondera por lado.'
  ];
  assumptions.replaceChildren(...assumptionCopy.map(text => { const li = document.createElement('li'); li.textContent = text; return li; }));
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

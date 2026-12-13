import { analyzeSequence } from './v5/domain/sequence-analysis.mjs';
import { buildClassProposal, compareClassProposals } from './v5/domain/class-builder.mjs';
import { catalog } from './app.js';

const META_KEY = 'lotus-v4-planner-meta';
const PHASES = ['Calentamiento', 'Progresión', 'Secuencia principal', 'Equilibrio', 'Recuperación', 'Relajación', 'Cierre'];
const PHASE_LABELS = {
  en: { Calentamiento:'Warm-up', Progresión:'Progression', 'Secuencia principal':'Main sequence', Equilibrio:'Balance', Recuperación:'Recovery', Relajación:'Relaxation', Cierre:'Closing' },
  it: { Calentamiento:'Riscaldamento', Progresión:'Progressione', 'Secuencia principal':'Sequenza principale', Equilibrio:'Equilibrio', Recuperación:'Recupero', Relajación:'Rilassamento', Cierre:'Chiusura' }
};
const PLANNER_COPY = {
  en: { heading:'Professional class design', intro:'Prepare a complete, editable session. Planning stays on this device.', level:'Level', duration:'Target duration', intensity:'Intensity', goal:'Goal', builder:'Create a local proposal', local:'Local templates and rules; no AI service.', style:'Style', materials:'Available props', exclude:'Exclude poses from this proposal', preferences:'Teacher preferences', prefHint:'A reminder to review before teaching', build:'Generate draft', compare:'Compare another style', apply:'Replace the current sequence with this proposal', template:'Start from a template:', status:'Add poses from the Atlas and assign a phase.', warmup:'Warm-up', progression:'Progression', main:'Main sequence', recovery:'Recovery', closing:'Closing' },
  it: { heading:'Progettazione professionale della lezione', intro:'Prepara una sessione completa e modificabile. Il piano resta su questo dispositivo.', level:'Livello', duration:'Durata obiettivo', intensity:'Intensità', goal:'Obiettivo', builder:'Crea una proposta locale', local:'Modelli e regole locali; nessun servizio IA.', style:'Stile', materials:'Materiali disponibili', exclude:'Escludi posizioni dalla proposta', preferences:'Preferenze dell’insegnante', prefHint:'Un promemoria da rivedere prima della lezione', build:'Genera bozza', compare:'Confronta un altro stile', apply:'Sostituisci la sequenza attuale con questa proposta', template:'Inizia da un modello:', status:'Aggiungi posizioni dall’atlante e assegna una fase.', warmup:'Riscaldamento', progression:'Progressione', main:'Sequenza principale', recovery:'Recupero', closing:'Chiusura' }
};
let pendingProposal = null;
let proposalFingerprint = '';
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
function applyPlannerLanguage(lang = document.documentElement.lang) {
  if (!qs('#lotus-v4-planner')) return;
  const copy = PLANNER_COPY[lang];
  if (!copy) return;
  const panel = qs('#lotus-v4-planner');
  const text = (selector, value) => { const element = qs(selector, panel); if (element) element.textContent = value; };
  const labelText = (selector, value) => { const element = qs(selector, panel); const node = element && [...element.childNodes].find(child => child.nodeType === Node.TEXT_NODE); if (node) node.textContent = ` ${value}`; };
  text('.v4-heading h2', copy.heading); text('.v4-intro', copy.intro); text('#v5-builder-title', copy.builder); text('.v5-builder-head p', copy.local);
  text('.v5-builder-grid fieldset legend', copy.materials); text('.v5-exclusions summary', copy.exclude); text('.v4-templates > span', copy.template);
  text('[data-v5-build]', copy.build); text('[data-v5-compare]', copy.compare); text('[data-v5-apply]', copy.apply);
  labelText('.v4-controls label:nth-child(1)', copy.level); labelText('.v4-controls label:nth-child(2)', copy.duration); labelText('.v4-controls label:nth-child(3)', copy.intensity); labelText('.v4-controls label:nth-child(4)', copy.goal);
  const style = qs('#v5-style'); if (style?.parentElement) labelText('.v5-builder-grid > label:first-child', copy.style);
  const preferences = qs('.v5-preference-label', panel); if (preferences) { preferences.firstChild.textContent = `${copy.preferences} `; qs('textarea', preferences).placeholder = copy.prefHint; }
  const propLabels = qsa('.v5-builder-grid fieldset label', panel); const propNames = lang === 'it' ? ['Coperta', 'Parete', 'Cuscino'] : ['Blanket', 'Wall', 'Bolster'];
  propLabels.forEach((label, index) => { const input = qs('input', label); if (input?.nextSibling) input.nextSibling.textContent = ` ${propNames[index]}`; });
  const styleNames = lang === 'it' ? ['Hatha', 'Vinyasa', 'Yin', 'Restaurativo', 'Mobilità', 'Equilibrio', 'Respiro'] : ['Hatha', 'Vinyasa', 'Yin', 'Restorative', 'Mobility', 'Balance', 'Breathing'];
  qsa('#v5-style option').forEach((option, index) => { if (styleNames[index]) option.textContent = styleNames[index]; });
  qsa('.v4-template').forEach(button => { const labels = lang === 'it' ? {hatha:'Hatha',vinyasa:'Vinyasa Flow',yin:'Yin',movilidad:'Mobilità',equilibrio:'Equilibrio',respiracion:'Respiro'} : {hatha:'Hatha',vinyasa:'Vinyasa Flow',yin:'Yin',movilidad:'Mobility',equilibrio:'Balance',respiracion:'Breathing'}; button.textContent = labels[button.dataset.template] || button.textContent; });
  qsa('#v4-level option').forEach((option, index) => { if (lang === 'it') option.textContent = ['Tutti i livelli','Principiante','Intermedio','Avanzato'][index]; else option.textContent = ['All levels','Beginner','Intermediate','Advanced'][index]; });
  qsa('#v4-intensity option').forEach((option, index) => { if (lang === 'it') option.textContent = ['Delicata','Moderata','Dinamica'][index]; else option.textContent = ['Gentle','Moderate','Dynamic'][index]; });
  qsa('#v4-goal option').forEach((option, index) => { if (lang === 'it') option.textContent = ['Presenza e calma','Mobilità','Forza','Equilibrio','Respiro e rilassamento'][index]; else option.textContent = ['Presence and calm','Mobility','Strength','Balance','Breathing and relaxation'][index]; });
  qsa('.v4-phase').forEach(select => [...select.options].forEach(option => { option.textContent = PHASE_LABELS[lang]?.[option.value] || option.value; }));
  if (pendingProposal) renderProposal();
}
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
      <label>Nivel<select id="v4-level"><option value="Todos los niveles">Todos los niveles</option><option value="Inicial">Inicial</option><option value="Intermedio">Intermedio</option><option value="Avanzado">Avanzado</option></select></label>
      <label>Duración objetivo<select id="v4-duration"><option value="15">15 min</option><option value="30">30 min</option><option value="45">45 min</option><option value="60" selected>60 min</option><option value="75">75 min</option><option value="90">90 min</option></select></label>
      <label>Intensidad<select id="v4-intensity"><option value="Suave">Suave</option><option value="Moderada" selected>Moderada</option><option value="Dinámica">Dinámica</option></select></label>
      <label>Objetivo<select id="v4-goal"><option value="Presencia y calma">Presencia y calma</option><option value="Movilidad">Movilidad</option><option value="Fuerza">Fuerza</option><option value="Equilibrio">Equilibrio</option><option value="Respiración y relajación">Respiración y relajación</option></select></label>
    </div>
    <section class="v5-builder" aria-labelledby="v5-builder-title">
      <div class="v5-builder-head"><div><span class="eyebrow">SMART CLASS BUILDER</span><h3 id="v5-builder-title">Crear una propuesta local</h3></div><p>Plantillas y reglas locales; sin servicio de IA.</p></div>
      <div class="v5-builder-grid">
        <label>Estilo<select id="v5-style"><option value="hatha">Hatha</option><option value="vinyasa">Vinyasa</option><option value="yin">Yin</option><option value="restorative">Restaurativo</option><option value="mobility">Movilidad</option><option value="balance">Equilibrio</option><option value="breath">Respiración y relajación</option></select></label>
        <fieldset><legend>Material disponible</legend><label><input type="checkbox" name="v5-material" value="blanket"> Manta</label><label><input type="checkbox" name="v5-material" value="wall"> Pared</label><label><input type="checkbox" name="v5-material" value="bolster"> Cojín</label></fieldset>
      </div>
      <details class="v5-exclusions"><summary>Excluir posturas de la propuesta</summary><div data-v5-exclusions></div></details>
      <label class="v5-preference-label">Preferencias del instructor<textarea id="v5-preferences" rows="2" maxlength="240" placeholder="Un recordatorio para revisar antes de impartir"></textarea></label>
      <div class="v5-builder-actions"><button class="primary" type="button" data-v5-build>Generar borrador</button><button class="ghost" type="button" data-v5-compare disabled>Comparar otro estilo</button><button class="ghost" type="button" data-v5-apply disabled>Reemplazar la secuencia actual con esta propuesta</button></div>
      <div class="v5-proposal" data-v5-proposal aria-live="polite"></div>
    </section>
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
  renderPoseExclusions();
  qs('[data-v5-build]')?.addEventListener('click', generateProposal);
  qs('[data-v5-compare]')?.addEventListener('click', compareProposal);
  qs('[data-v5-apply]')?.addEventListener('click', () => { void applyProposal(); });
  qsa('#v4-level, #v4-duration, #v4-intensity, #v4-goal, #v5-style, #v5-preferences, input[name="v5-material"], input[name="v5-exclude-pose"]').forEach(input => {
    input.addEventListener('input', updateProposalValidity);
    input.addEventListener('change', updateProposalValidity);
  });
}

function currentBuilderFingerprint() {
  return JSON.stringify({
    level: qs('#v4-level')?.value,
    duration: qs('#v4-duration')?.value,
    intensity: qs('#v4-intensity')?.value,
    goal: qs('#v4-goal')?.value,
    style: qs('#v5-style')?.value,
    materials: qsa('input[name="v5-material"]:checked').map(input => input.value).sort(),
    excluded: qsa('input[name="v5-exclude-pose"]:checked').map(input => input.value).sort(),
    preferences: qs('#v5-preferences')?.value.trim().slice(0, 240) || ''
  });
}

function updateProposalValidity() {
  const apply = qs('[data-v5-apply]');
  const compare = qs('[data-v5-compare]');
  const root = qs('[data-v5-proposal]');
  if (!apply || !pendingProposal?.ok) { if (compare) compare.disabled = true; return; }
  const stale = proposalFingerprint !== currentBuilderFingerprint();
  apply.disabled = stale;
  if (compare) compare.disabled = stale;
  let note = root?.querySelector('[data-v5-stale]');
  if (stale && root && !note) {
    note = document.createElement('p'); note.dataset.v5Stale = 'true'; note.className = 'v5-quiet';
    note.textContent = document.documentElement.lang === 'en' ? 'Inputs changed. Generate a fresh proposal before applying.' : 'Han cambiado las opciones. Genera otra propuesta antes de aplicarla.';
    root.prepend(note);
  } else if (!stale) note?.remove();
}

function renderPoseExclusions() {
  const root = qs('[data-v5-exclusions]');
  if (!root) return;
  root.replaceChildren(...catalog.map(pose => {
    const label = document.createElement('label');
    const input = document.createElement('input'); input.type = 'checkbox'; input.name = 'v5-exclude-pose'; input.value = pose.id;
    const name = document.createElement('span'); name.textContent = document.documentElement.lang === 'es' ? pose.es : pose.en;
    label.append(input, name); return label;
  }));
}

function generateProposal() {
  const goalMap = { 'Presencia y calma': 'calm', 'Movilidad': 'mobility', 'Fuerza': 'strength', 'Equilibrio': 'balance', 'Respiración y relajación': 'breath' };
  pendingProposal = buildClassProposal({
    poses: catalog,
    durationMinutes: Number(qs('#v4-duration')?.value || 60),
    level: qs('#v4-level')?.value || 'Todos los niveles',
    style: qs('#v5-style')?.value || 'hatha',
    goal: goalMap[qs('#v4-goal')?.value] || '',
    intensity: qs('#v4-intensity')?.value || 'Moderada',
    materials: qsa('input[name="v5-material"]:checked').map(input => input.value),
    excludedPoseIds: qsa('input[name="v5-exclude-pose"]:checked').map(input => input.value),
    preferences: qs('#v5-preferences')?.value.trim().slice(0, 240) || ''
  });
  proposalFingerprint = currentBuilderFingerprint();
  if (qs('[data-v5-compare]')) qs('[data-v5-compare]').disabled = !pendingProposal?.ok;
  renderProposal();
}

function compareProposal() {
  if (!pendingProposal?.ok || proposalFingerprint !== currentBuilderFingerprint()) return;
  const styles = ['hatha', 'vinyasa', 'yin', 'restorative', 'mobility', 'balance', 'breath'];
  const nextStyle = styles.find(style => style !== pendingProposal.constraints.style) || 'hatha';
  const alternate = buildClassProposal({
    poses: catalog,
    durationMinutes: Number(qs('#v4-duration')?.value || 60),
    level: qs('#v4-level')?.value || 'Todos los niveles',
    style: nextStyle,
    goal: ({ 'Presencia y calma':'calm', 'Movilidad':'mobility', 'Fuerza':'strength', 'Equilibrio':'balance', 'Respiración y relajación':'breath' })[qs('#v4-goal')?.value] || '',
    intensity: qs('#v4-intensity')?.value || 'Moderada',
    materials: qsa('input[name="v5-material"]:checked').map(input => input.value),
    excludedPoseIds: qsa('input[name="v5-exclude-pose"]:checked').map(input => input.value),
    preferences: qs('#v5-preferences')?.value.trim().slice(0, 240) || ''
  });
  if (!alternate.ok) return;
  const comparison = compareClassProposals(pendingProposal, alternate);
  const root = qs('[data-v5-proposal]');
  root.querySelector('[data-v5-comparison]')?.remove();
  const panel = document.createElement('section'); panel.dataset.v5Comparison = 'true'; panel.className = 'v5-proposal-comparison';
  const italian = document.documentElement.lang === 'it'; const english = document.documentElement.lang === 'en';
  const title = document.createElement('h4'); title.textContent = `${italian ? 'Confronto' : english ? 'Comparison' : 'Comparación'} · ${pendingProposal.constraints.style} / ${nextStyle}`;
  const rows = document.createElement('div'); rows.className = 'v5-comparison-columns';
  for (const [label, result] of [[pendingProposal.constraints.style, comparison.first], [nextStyle, comparison.second]]) {
    const article = document.createElement('article');
    const heading = document.createElement('strong'); heading.textContent = label;
    const facts = document.createElement('p'); facts.textContent = `${result.totalSeconds / 60} min · ${result.itemCount} ${italian ? 'segmenti' : english ? 'segments' : 'tramos'} · ${result.distinctPoses} ${italian ? 'posizioni distinte' : english ? 'distinct poses' : 'posturas distintas'}`;
    const phaseFacts = document.createElement('small'); phaseFacts.textContent = Object.entries(result.phaseSeconds).filter(([, seconds]) => seconds > 0).map(([phase, seconds]) => `${PHASE_LABELS[document.documentElement.lang]?.[phase] || phase}: ${Math.round(seconds / 60)} min`).join(' · ');
    article.append(heading, facts, phaseFacts); rows.append(article);
  }
  const use = document.createElement('button'); use.type = 'button'; use.className = 'ghost'; use.textContent = `${italian ? 'Usa alternativa' : english ? 'Use alternative' : 'Usar alternativa'} ${nextStyle}`;
  use.onclick = () => { pendingProposal = alternate; proposalFingerprint = currentBuilderFingerprint(); renderProposal(); };
  panel.append(title, rows, use); root.append(panel);
}

function renderProposal() {
  const root = qs('[data-v5-proposal]');
  const apply = qs('[data-v5-apply]');
  if (!root || !apply) return;
  root.replaceChildren();
  if (!pendingProposal?.ok) {
    apply.disabled = true;
    if (qs('[data-v5-compare]')) qs('[data-v5-compare]').disabled = true;
    const message = document.createElement('p'); message.className = 'v5-quiet';
    message.textContent = document.documentElement.lang === 'it' ? (pendingProposal?.error === 'no-poses' ? 'Non sono disponibili posizioni. Rivedi le esclusioni.' : 'La durata deve essere tra 15 e 90 minuti, a intervalli di cinque.') : pendingProposal?.error === 'no-poses' ? (document.documentElement.lang === 'en' ? 'No poses remain. Review the exclusions.' : 'No quedan posturas disponibles. Revisa las exclusiones.') : (document.documentElement.lang === 'en' ? 'Duration must be 15–90 minutes in five-minute increments.' : 'La duración debe estar entre 15 y 90 minutos, en incrementos de cinco.');
    root.append(message); return;
  }
  apply.disabled = proposalFingerprint !== currentBuilderFingerprint();
  const summary = document.createElement('p'); summary.className = 'v5-proposal-summary'; summary.dataset.v5ProposalSummary = 'true';
  root.append(summary);
  updateProposalSummary();
  pendingProposal.items.forEach((item, index) => {
    const pose = catalog.find(entry => entry.id === item.id);
    const row = document.createElement('article'); row.className = 'v5-proposal-row';
    const name = document.createElement('strong'); name.textContent = document.documentElement.lang === 'en' ? pose?.en || item.id : pose?.es || item.id;
    const durationLabel = document.createElement('label'); durationLabel.textContent = document.documentElement.lang === 'it' ? 'Secondi' : document.documentElement.lang === 'en' ? 'Seconds' : 'Segundos';
    const duration = document.createElement('input'); duration.type = 'number'; duration.min = '5'; duration.max = '600'; duration.step = '5'; duration.value = item.duration;
    duration.setAttribute('aria-label', `Duración de ${name.textContent}`);
    duration.addEventListener('change', () => { const value = Number(duration.value); if (Number.isInteger(value) && value >= 5 && value <= 600) item.duration = value; else duration.value = item.duration; updateProposalSummary(); });
    durationLabel.append(duration);
    const phaseLabel = document.createElement('label'); phaseLabel.textContent = document.documentElement.lang === 'it' ? 'Fase' : document.documentElement.lang === 'en' ? 'Phase' : 'Fase';
    const phase = document.createElement('select'); phase.setAttribute('aria-label', `Fase de ${name.textContent}`);
    PHASES.forEach((value, phaseIndex) => { const option = document.createElement('option'); option.value = value; option.textContent = PHASE_LABELS[document.documentElement.lang]?.[phaseIndex] || value; phase.append(option); });
    phase.value = item.phase; phase.addEventListener('change', () => { item.phase = phase.value; }); phaseLabel.append(phase);
    const note = document.createElement('small'); note.textContent = `${item.variant} ${item.reason}`;
    const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'text-button'; remove.textContent = document.documentElement.lang === 'it' ? 'Rimuovi' : document.documentElement.lang === 'en' ? 'Remove' : 'Quitar'; remove.setAttribute('aria-label', `${remove.textContent} ${name.textContent}`);
    remove.addEventListener('click', () => { pendingProposal.items.splice(index, 1); if (!pendingProposal.items.length) pendingProposal = null; renderProposal(); });
    row.append(name, durationLabel, phaseLabel, note, remove); root.append(row);
  });
  const explanation = document.createElement('ul');
  pendingProposal.notes.forEach(text => { const li = document.createElement('li'); li.textContent = text; explanation.append(li); });
  root.append(explanation);
}

function updateProposalSummary() {
  const summary = qs('[data-v5-proposal-summary]');
  if (!summary || !pendingProposal?.ok) return;
  const seconds = pendingProposal.items.reduce((sum, item) => sum + Number(item.duration || 0), 0);
  const currentMinutes = Math.round(seconds / 60);
  const targetMinutes = pendingProposal.constraints.durationMinutes;
  const language = document.documentElement.lang;
  const detail = language === 'it' ? `obiettivo ${targetMinutes} min · totale attuale ${currentMinutes} min · ${pendingProposal.items.length} segmenti. Rivedi tempi e fasi prima di applicare.` : language === 'en' ? `target ${targetMinutes} min · current total ${currentMinutes} min · ${pendingProposal.items.length} segments. Review times and phases before applying.` : `objetivo ${targetMinutes} min · total actual ${currentMinutes} min · ${pendingProposal.items.length} tramos. Revisa tiempos y fases antes de aplicar.`;
  summary.textContent = `${pendingProposal.constraints.style} · ${detail}`;
}

async function applyProposal() {
  if (!pendingProposal?.ok || !pendingProposal.items.length || proposalFingerprint !== currentBuilderFingerprint()) return;
  const items = pendingProposal.items.map(item => ({ id: item.id, duration: item.duration, side: item.side || 'both', notes: item.notes || '', variant: item.variant || '' }));
  const saved = await window.YOGA_REPLACE_SEQUENCE?.(items);
  const status = qs('#v4-status');
  if (!saved) {
    if (status) status.textContent = 'No se pudo confirmar el guardado local. Revisa los datos e inténtalo otra vez.';
    return;
  }
  const classSaved = await window.YOGA_SYNC_CLASS_SEQUENCE?.();
  if (classSaved === false) {
    if (status) status.textContent = 'La propuesta está en el editor, pero no se pudo actualizar la clase guardada. Guarda la secuencia e inténtalo otra vez.';
    return;
  }
  await new Promise(resolve => setTimeout(resolve, 0));
  pendingProposal.items.forEach((item, index) => {
    const phase = qsa('.sequence-item')[index]?.querySelector('.v4-phase');
    if (phase && PHASES.includes(item.phase)) { phase.value = item.phase; phase.dispatchEvent(new Event('change', { bubbles: true })); }
  });
  if (status) status.textContent = 'Propuesta aplicada y guardada. Revisa duración, fases y opciones antes de impartir.';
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
  const seconds = items.reduce((sum, item) => sum + Number(item.querySelector('.duration')?.value || item.dataset.duration || item.querySelector('[data-duration]')?.value || 0), 0);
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
  const english = document.documentElement.lang !== 'es';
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
  const phaseNames = english ? { Calentamiento: 'Warm-up', Progresión: 'Progression', 'Secuencia principal': 'Main sequence', Equilibrio: 'Balance', Recuperación: 'Recovery', Relajación: 'Relaxation', Cierre: 'Closing', 'Sin fase': 'Unassigned' } : {};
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

const LIVE_KEY = 'lotus-v5-live-session';
const liveCopy = {
  en: { label:'LIVE INSTRUCTOR · PRIVATE SESSION', close:'Exit', start:'Start', pause:'Pause', resume:'Resume', previous:'Previous', next:'Next posture', add:'Add 30 sec', subtract:'−30 sec', full:'Full screen', speak:'Read cue', sound:'Transition sound', recovery:'Resume interrupted live session', discard:'Discard recovery', private:'Private instructor note', following:'Next', ending:'Practice close', minutes:'elapsed' },
  es: { label:'MODO INSTRUCTOR · SESIÓN PRIVADA', close:'Salir', start:'Comenzar', pause:'Pausar', resume:'Reanudar', previous:'Anterior', next:'Siguiente postura', add:'Añadir 30 s', subtract:'−30 s', full:'Pantalla completa', speak:'Leer indicación', sound:'Aviso de transición', recovery:'Reanudar sesión interrumpida', discard:'Descartar recuperación', private:'Nota privada del instructor', following:'Siguiente', ending:'Cierre de la práctica', minutes:'transcurridos' },
  it: { label:'MODALITÀ INSEGNANTE · SESSIONE PRIVATA', close:'Esci', start:'Inizia', pause:'Pausa', resume:'Riprendi', previous:'Precedente', next:'Posizione successiva', add:'Aggiungi 30 s', subtract:'−30 s', full:'Schermo intero', speak:'Leggi indicazione', sound:'Avviso di transizione', recovery:'Riprendi sessione interrotta', discard:'Elimina recupero', private:'Nota privata dell’insegnante', following:'Successiva', ending:'Chiusura della pratica', minutes:'trascorsi' }
};

function offerLiveRecovery() {
  const footer = qs('.canvas-footer');
  if (!footer || footer.querySelector('[data-live-recovery]')) return;
  try {
    const saved = JSON.parse(sessionStorage.getItem(LIVE_KEY) || 'null');
    if (!saved || !Array.isArray(saved.items) || !saved.items.length) return;
    const button = document.createElement('button'); button.type = 'button'; button.className = 'text-button'; button.dataset.liveRecovery = 'true';
    button.textContent = liveCopy[document.documentElement.lang]?.recovery || liveCopy.es.recovery;
    button.onclick = () => openImmersive(saved);
    const discard = document.createElement('button'); discard.type = 'button'; discard.className = 'text-button'; discard.textContent = liveCopy[document.documentElement.lang]?.discard || liveCopy.es.discard;
    discard.onclick = () => { sessionStorage.removeItem(LIVE_KEY); button.remove(); discard.remove(); };
    footer.prepend(button, discard);
  } catch { sessionStorage.removeItem(LIVE_KEY); }
}

function openImmersive(recovered = null) {
  const text = liveCopy[document.documentElement.lang] || liveCopy.es;
  const items = recovered?.items || qsa('.sequence-item').map(row => {
    const id = row.dataset.poseId;
    const pose = catalog.find(entry => entry.id === id);
    return { id, title: row.querySelector('strong')?.textContent?.trim() || pose?.es || id, duration: Number(row.querySelector('.duration')?.value || 60), phase: row.querySelector('.v4-phase')?.value || '', notes: row.querySelector('.sequence-notes')?.value || '', cue: pose?.cue?.[document.documentElement.lang] || pose?.cue?.es || '', alternative: pose?.alt?.[document.documentElement.lang] || pose?.alt?.es || '', variant: pose?.variant?.[document.documentElement.lang] || pose?.variant?.es || '' };
  });
  if (!items.length) return;
  const overlay = document.createElement('section');
  overlay.className = 'v4-immersive'; overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', text.label);
  overlay.innerHTML = `<div class="v4-live-card"><div class="v4-live-top"><span data-live-label></span><button type="button" class="ghost" data-close></button></div><div class="v4-live-phase"></div><h2 data-live-title></h2><div class="v4-live-timer" data-live-timer aria-live="off"></div><p class="v4-live-next" data-live-next aria-live="polite"></p><p class="v4-live-alternative"></p><div class="v4-live-note"><span></span><p></p></div><div class="v4-live-total" aria-live="polite"></div><div class="v4-live-actions"><button type="button" class="primary" data-pause></button><button type="button" class="ghost" data-prev></button><button type="button" class="ghost" data-next></button><button type="button" class="ghost" data-subtract></button><button type="button" class="ghost" data-add></button><button type="button" class="ghost" data-fullscreen></button><button type="button" class="ghost" data-speak></button><label class="v4-live-sound"><input type="checkbox" data-sound> <span></span></label></div></div>`;
  document.body.append(overlay);
  let index = Math.min(Math.max(0, Number(recovered?.index) || 0), items.length - 1);
  let remaining = Math.max(0, Number(recovered?.remaining) || items[index].duration);
  let elapsed = Math.max(0, Number(recovered?.elapsed) || 0);
  let paused = Boolean(recovered);
  let sound = false;
  const title = overlay.querySelector('[data-live-title]'), timer = overlay.querySelector('[data-live-timer]'), next = overlay.querySelector('[data-live-next]'), phase = overlay.querySelector('.v4-live-phase'), total = overlay.querySelector('.v4-live-total');
  const mmss = seconds => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  const saveLive = () => sessionStorage.setItem(LIVE_KEY, JSON.stringify({ title: recovered?.title || qs('#sequence-title')?.textContent?.trim() || 'Class', items, index, remaining, elapsed, savedAt: new Date().toISOString() }));
  const render = () => {
    const item = items[index];
    title.textContent = item.title; phase.textContent = item.phase || 'Sequence';
    timer.textContent = mmss(remaining);
    const upcoming = items[index + 1];
    next.textContent = upcoming ? `${text.following}: ${upcoming.title}` : text.ending;
    overlay.querySelector('.v4-live-alternative').textContent = item.alternative || item.variant;
    const note = overlay.querySelector('.v4-live-note'); note.querySelector('span').textContent = text.private; note.querySelector('p').textContent = item.notes || '—';
    total.textContent = `${mmss(elapsed)} ${text.minutes} · ${index + 1} / ${items.length}`;
    overlay.querySelector('[data-prev]').disabled = index === 0;
    overlay.querySelector('[data-next]').textContent = index === items.length - 1 ? text.close : text.next;
    overlay.querySelector('[data-pause]').textContent = paused ? (recovered ? text.resume : text.start) : text.pause;
    saveLive();
  };
  const close = (keepRecovery = false) => { clearInterval(clock); document.removeEventListener('visibilitychange', onVisibilityChange); if (!keepRecovery) sessionStorage.removeItem(LIVE_KEY); overlay.remove(); if (document.fullscreenElement) document.exitFullscreen?.(); };
  const advance = () => { if (index < items.length - 1) { index += 1; remaining = items[index].duration; if (sound) { try { const audio = new AudioContext(); const oscillator = audio.createOscillator(); const gain = audio.createGain(); oscillator.frequency.value = 660; gain.gain.value = 0.035; oscillator.connect(gain); gain.connect(audio.destination); oscillator.start(); oscillator.stop(audio.currentTime + 0.12); oscillator.onended = () => audio.close(); } catch {} } } else { close(); return; } render(); };
  const clock = setInterval(() => { if (!paused) { elapsed += 1; if (remaining > 0) remaining -= 1; if (remaining === 0) advance(); else render(); } }, 1000);
  const onVisibilityChange = () => { if (document.hidden) { paused = true; render(); } };
  overlay.querySelector('[data-live-label]').textContent = text.label; overlay.querySelector('[data-close]').textContent = text.close;
  overlay.querySelector('[data-pause]').onclick = () => { paused = !paused; render(); };
  overlay.querySelector('[data-prev]').textContent = text.previous; overlay.querySelector('[data-prev]').onclick = () => { index = Math.max(0, index - 1); remaining = items[index].duration; render(); };
  overlay.querySelector('[data-next]').onclick = advance;
  overlay.querySelector('[data-subtract]').textContent = text.subtract; overlay.querySelector('[data-subtract]').onclick = () => { remaining = Math.max(0, remaining - 30); render(); };
  overlay.querySelector('[data-add]').textContent = text.add; overlay.querySelector('[data-add]').onclick = () => { remaining = Math.min(3600, remaining + 30); render(); };
  overlay.querySelector('[data-fullscreen]').textContent = text.full; overlay.querySelector('[data-fullscreen]').onclick = () => overlay.requestFullscreen?.();
  overlay.querySelector('[data-speak]').textContent = text.speak; overlay.querySelector('[data-speak]').onclick = () => window.speechSynthesis?.speak(new SpeechSynthesisUtterance(`${title.textContent}. ${items[index].cue}`));
  overlay.querySelector('[data-sound]').onchange = event => { sound = event.target.checked; };
  overlay.querySelector('.v4-live-sound span').textContent = text.sound;
  overlay.querySelector('[data-close]').onclick = () => close(true);
  overlay.addEventListener('keydown', event => { if (event.key === 'Escape') close(true); });
  document.addEventListener('visibilitychange', onVisibilityChange);
  if (!recovered) paused = true;
  render();
}

function hookTeaching() {
  const button = qs('#teach-sequence, [data-action="teach"]');
  if (button) { button.addEventListener('click', event => { event.preventDefault(); event.stopImmediatePropagation(); openImmersive(); }, { capture: true }); }
  offerLiveRecovery();
}

function init() {
  addPlanner();
  applyPlannerLanguage();
  decorateItems();
  hookTeaching();
  const sequenceList = qs('#sequence-list');
  if (sequenceList) {
    const observer = new MutationObserver(() => { decorateItems(); });
    observer.observe(sequenceList, { childList: true });
  }
  window.addEventListener('beforeunload', persistMeta);
}
window.LUCARIO_SET_LOCALE = applyPlannerLanguage;
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

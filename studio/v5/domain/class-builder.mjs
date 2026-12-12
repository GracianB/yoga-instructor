const STYLE_TEMPLATES = {
  hatha: ['arrive', 'cat', 'fold', 'warrior', 'rest'],
  vinyasa: ['arrive', 'cat', 'warrior', 'tree', 'rest'],
  yin: ['arrive', 'fold', 'cat', 'rest'],
  restorative: ['arrive', 'cat', 'rest'],
  mobility: ['arrive', 'cat', 'fold', 'rest'],
  balance: ['arrive', 'tree', 'warrior', 'rest'],
  breath: ['arrive', 'cat', 'rest']
};

const GOAL_INSERTIONS = {
  calm: ['arrive', 'rest'], mobility: ['cat', 'fold'], strength: ['warrior'],
  balance: ['tree'], breath: ['arrive', 'rest']
};
const PHASES = ['Calentamiento', 'Secuencia principal', 'Equilibrio', 'Relajación', 'Cierre'];

function distributeDuration(totalSeconds, itemCount) {
  const units = Math.round(totalSeconds / 5);
  const baseUnits = Math.floor(units / itemCount);
  const remainder = units % itemCount;
  return Array.from({ length: itemCount }, (_, index) => (baseUnits + (index < remainder ? 1 : 0)) * 5);
}

function choosePhase(index, length) {
  if (index === 0) return PHASES[0];
  if (index === length - 1) return PHASES[4];
  if (index === length - 2) return PHASES[3];
  if (index >= Math.ceil(length * 0.6)) return PHASES[2];
  return PHASES[1];
}

function variantFor(pose, materials) {
  if (pose.id === 'tree' && materials.includes('wall')) return 'Keep a wall nearby if you want extra support.';
  if (pose.id === 'arrive' && materials.includes('blanket')) return 'A folded blanket is available as optional support.';
  if (pose.id === 'rest' && materials.includes('bolster')) return 'A bolster is available as optional support.';
  return pose.variant?.en || 'Choose a comfortable range and adapt as you teach.';
}

/** Deterministic, editable sequence proposal. No network or AI service is used. */
export function buildClassProposal(options = {}) {
  const poses = Array.isArray(options.poses) ? options.poses : [];
  const poseById = new Map(poses.filter(pose => pose && typeof pose.id === 'string').map(pose => [pose.id, pose]));
  const durationMinutes = Math.round(Number(options.durationMinutes) || 0);
  const style = STYLE_TEMPLATES[options.style] ? options.style : 'hatha';
  const excluded = new Set(Array.isArray(options.excludedPoseIds) ? options.excludedPoseIds : []);
  const materials = [...new Set(Array.isArray(options.materials) ? options.materials.filter(value => ['blanket', 'wall', 'bolster'].includes(value)) : [])];
  const preferences = String(options.preferences || '').trim().slice(0, 240);
  const template = [...STYLE_TEMPLATES[style]];
  const goal = options.goal;
  const goalPoses = GOAL_INSERTIONS[goal] || [];
  for (const id of goalPoses) if (!template.includes(id)) template.splice(Math.max(1, template.length - 1), 0, id);
  if (options.intensity === 'Suave' || options.intensity === 'Gentle') {
    const higherEffort = new Set(['warrior', 'tree']);
    for (let index = template.length - 2; index > 0; index -= 1) if (higherEffort.has(template[index])) template.splice(index, 1);
  }
  if (options.intensity === 'Dinámica' || options.intensity === 'Dynamic') {
    for (const id of ['warrior', 'tree']) if (poseById.has(id) && !template.includes(id) && !excluded.has(id)) template.splice(Math.max(1, template.length - 1), 0, id);
  }
  const available = [...new Set(template)].filter(id => poseById.has(id) && !excluded.has(id));
  if (durationMinutes < 15 || durationMinutes > 90 || durationMinutes % 5 !== 0) {
    return { ok: false, error: 'duration', items: [], constraints: { durationMinutes, style, goal, intensity: options.intensity || 'Moderada', level: options.level || 'Todos los niveles', materials, excludedPoseIds: [...excluded], preferences } };
  }
  if (!available.length) {
    return { ok: false, error: 'no-poses', items: [], constraints: { durationMinutes, style, goal, intensity: options.intensity || 'Moderada', level: options.level || 'Todos los niveles', materials, excludedPoseIds: [...excluded], preferences } };
  }

  const targetSeconds = durationMinutes * 60;
  const minimumCount = Math.ceil(targetSeconds / 600);
  const chosen = [];
  while (chosen.length < Math.max(available.length, minimumCount)) {
    for (const id of available) {
      if (chosen.length >= 30 || chosen.length >= Math.max(available.length, minimumCount)) break;
      chosen.push(id);
    }
  }
  const durations = distributeDuration(targetSeconds, chosen.length);
  const items = chosen.map((id, index) => {
    const pose = poseById.get(id);
    return {
      id,
      duration: durations[index],
      side: 'both',
      notes: index === 0 && preferences ? `Instructor preference to review: ${preferences}` : '',
      variant: variantFor(pose, materials),
      phase: choosePhase(index, chosen.length),
      reason: `Selected for the ${style} structure${goal ? ` and ${goal} focus` : ''}.`
    };
  });
  return {
    ok: true,
    items,
    constraints: { durationMinutes, style, goal, intensity: options.intensity || 'Moderada', level: options.level || 'Todos los niveles', materials, excludedPoseIds: [...excluded], preferences },
    notes: [
      `Built locally from the ${style} template and available pose IDs.`,
      `The ${options.level || 'all levels'} setting is preserved as planning context; it does not assess personal suitability.`,
      `${materials.length ? `Optional equipment available: ${materials.join(', ')}.` : 'No optional equipment selected.'}`,
      `${excluded.size} excluded pose(s) were omitted. Review the sequence and edit every duration, phase, side and cue before teaching.`,
      ...(preferences ? [`Instructor preference to review: ${preferences}`] : [])
    ]
  };
}

export { STYLE_TEMPLATES };

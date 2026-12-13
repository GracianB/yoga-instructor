const STYLE_ORDER = {
  hatha: ['arrive', 'cat', 'fold', 'warrior', 'tree', 'rest'],
  vinyasa: ['arrive', 'cat', 'warrior', 'fold', 'tree', 'rest'],
  yin: ['arrive', 'cat', 'fold', 'tree', 'warrior', 'rest'],
  restorative: ['arrive', 'cat', 'fold', 'tree', 'warrior', 'rest'],
  mobility: ['arrive', 'cat', 'fold', 'tree', 'warrior', 'rest'],
  balance: ['arrive', 'cat', 'tree', 'warrior', 'fold', 'rest'],
  breath: ['arrive', 'cat', 'fold', 'rest']
};

const PHASES = ['Calentamiento', 'Progresión', 'Secuencia principal', 'Recuperación', 'Cierre'];
const PROFILE = {
  arrive: { family: 'seated', effort: 0, recovery: true },
  cat: { family: 'transition', effort: 1 },
  fold: { family: 'fold', effort: 1 },
  warrior: { family: 'standing', effort: 2 },
  tree: { family: 'balance', effort: 2 },
  rest: { family: 'rest', effort: 0, recovery: true }
};
const STYLE_WEIGHT = {
  hatha: { arrive: 1.3, cat: 1.2, fold: 1.1, warrior: 1.15, tree: 1.05, rest: 1.5 },
  vinyasa: { arrive: 0.8, cat: 0.9, fold: 0.8, warrior: 1.5, tree: 1.1, rest: 0.7 },
  yin: { arrive: 1.1, cat: 1.1, fold: 1.7, warrior: 0.7, tree: 1.1, rest: 1.4 },
  restorative: { arrive: 1.3, cat: 0.9, fold: 1.5, warrior: 0.6, tree: 0.8, rest: 1.8 },
  mobility: { arrive: 0.9, cat: 1.7, fold: 1.2, warrior: 1.1, tree: 0.9, rest: 0.9 },
  balance: { arrive: 0.9, cat: 0.8, fold: 0.8, warrior: 1.25, tree: 1.7, rest: 0.9 },
  breath: { arrive: 1.5, cat: 0.7, fold: 0.7, warrior: 0.4, tree: 0.4, rest: 1.7 }
};

function exactWeightedDurations(totalSeconds, weights) {
  const units = Math.round(totalSeconds / 5);
  const whole = weights.map(() => 1);
  for (let remaining = units - whole.length; remaining > 0; remaining -= 1) {
    let best = -1;
    let lowestRatio = Infinity;
    for (let index = 0; index < whole.length; index += 1) {
      if (whole[index] >= 120) continue; // Each editable segment is capped at ten minutes.
      const ratio = whole[index] / weights[index];
      if (ratio < lowestRatio) { lowestRatio = ratio; best = index; }
    }
    if (best < 0) return [];
    whole[best] += 1;
  }
  return whole.map(value => value * 5);
}

function phaseAt(index, count) {
  if (index === 0) return PHASES[0];
  if (index === 1) return PHASES[1];
  if (index === count - 2) return PHASES[3];
  if (index === count - 1) return PHASES[4];
  return PHASES[2];
}

function variantFor(pose, materials) {
  if (pose.id === 'tree' && materials.includes('wall')) return 'A wall is available as optional support.';
  if (pose.id === 'arrive' && materials.includes('blanket')) return 'A folded blanket is available as optional support.';
  if (pose.id === 'rest' && materials.includes('bolster')) return 'A bolster is available as optional support.';
  return pose.variant?.en || 'Choose a comfortable range and adapt as you teach.';
}

/** Local, deterministic and editable proposal. It only uses the catalog passed by the caller. */
export function buildClassProposal(options = {}) {
  const poses = Array.isArray(options.poses) ? options.poses : [];
  const poseById = new Map(poses.filter(pose => pose && typeof pose.id === 'string').map(pose => [pose.id, pose]));
  const durationMinutes = Math.round(Number(options.durationMinutes) || 0);
  const style = STYLE_ORDER[options.style] ? options.style : 'hatha';
  const excluded = new Set(Array.isArray(options.excludedPoseIds) ? options.excludedPoseIds : []);
  const materials = [...new Set(Array.isArray(options.materials) ? options.materials.filter(value => ['blanket', 'wall', 'bolster'].includes(value)) : [])];
  const preferences = String(options.preferences || '').trim().slice(0, 240);
  const intensity = options.intensity || 'Moderada';
  const level = options.level || 'Todos los niveles';
  const constraints = { durationMinutes, style, goal: options.goal || '', intensity, level, materials, excludedPoseIds: [...excluded], preferences };
  if (![15, 30, 45, 60, 75, 90].includes(durationMinutes)) return { ok: false, error: 'duration', items: [], constraints };

  let available = STYLE_ORDER[style].filter((id, index, list) => list.indexOf(id) === index && poseById.has(id) && !excluded.has(id));
  if (intensity === 'Suave' || intensity === 'Gentle') available = available.filter(id => PROFILE[id]?.effort < 2);
  if ((intensity === 'Dinámica' || intensity === 'Dynamic') && ['vinyasa', 'balance', 'hatha'].includes(style)) {
    available = [...available.filter(id => id === 'arrive' || id === 'cat'), ...available.filter(id => id === 'warrior' || id === 'tree'), ...available.filter(id => !['arrive', 'cat', 'warrior', 'tree'].includes(id))];
  }
  const goalInsert = { calm: 'rest', mobility: 'cat', strength: 'warrior', balance: 'tree', breath: 'arrive' }[options.goal];
  if (goalInsert && !excluded.has(goalInsert) && poseById.has(goalInsert) && !available.includes(goalInsert)) available.splice(Math.max(1, available.length - 1), 0, goalInsert);
  if (!available.length) return { ok: false, error: 'no-poses', items: [], constraints };

  const targetSeconds = durationMinutes * 60;
  const minimumCount = Math.ceil(targetSeconds / 600);
  const chosen = [];
  // Keep short classes focused (three poses at 15–30 minutes) while adding
  // enough segments for the ten-minute per-pose ceiling in longer classes.
  const targetCount = Math.max(3, minimumCount);
  while (chosen.length < targetCount) {
    for (const id of available) {
      if (chosen.length >= 30 || chosen.length >= targetCount) break;
      chosen.push(id);
    }
  }
  const weights = chosen.map((id, index) => {
    let weight = STYLE_WEIGHT[style][id] || 1;
    if (options.goal === 'calm' || options.goal === 'breath') weight *= PROFILE[id]?.recovery ? 1.2 : 0.9;
    if (intensity === 'Suave' || intensity === 'Gentle') weight *= PROFILE[id]?.effort >= 2 ? 0.7 : 1.15;
    if (intensity === 'Dinámica' || intensity === 'Dynamic') weight *= PROFILE[id]?.effort >= 2 ? 1.3 : 0.85;
    if (level === 'Inicial' || level === 'Beginner') weight *= PROFILE[id]?.effort >= 2 ? 0.9 : 1.05;
    if (level === 'Avanzado' || level === 'Advanced') weight *= PROFILE[id]?.effort >= 2 ? 1.12 : 0.94;
    // A small deterministic position variation avoids mechanically equal allocations.
    return weight * (index % 2 === 0 ? 1.04 : 0.96);
  });
  const durations = exactWeightedDurations(targetSeconds, weights);
  const items = chosen.map((id, index) => {
    const pose = poseById.get(id);
    return {
      id,
      duration: durations[index],
      side: 'both',
      notes: index === 0 && preferences ? `Instructor preference to review: ${preferences}` : '',
      variant: variantFor(pose, materials),
      phase: phaseAt(index, chosen.length),
      reason: `${style} structure; ${PROFILE[id]?.family || pose.family || 'catalog pose'} entry; ${intensity.toLowerCase()} planning context. Review for your group.`
    };
  });
  const knownCount = new Set(chosen).size;
  return {
    ok: true,
    items,
    constraints,
    notes: [
      `Built locally from ${knownCount} available catalog poses in the ${style} order; the catalog is not expanded or inferred.`,
      `Durations use style and intensity weights, rounded to five-second increments, and sum to exactly ${durationMinutes} minutes.`,
      `${level} is retained as planning context; it does not assess personal suitability.`,
      `${materials.length ? `Optional equipment available: ${materials.join(', ')}.` : 'No optional equipment selected.'}`,
      `${excluded.size} excluded pose(s) were omitted. Review each transition, side, phase, variant and duration before teaching.`,
      ...(preferences ? [`Instructor preference to review: ${preferences}`] : [])
    ]
  };
}

/** Compare two authored proposals without treating either one as the correct answer. */
export function compareClassProposals(first, second) {
  const summarize = proposal => {
    const items = Array.isArray(proposal?.items) ? proposal.items : [];
    return {
      itemCount: items.length,
      totalSeconds: items.reduce((sum, item) => sum + (Number(item.duration) || 0), 0),
      distinctPoses: new Set(items.map(item => item.id)).size,
      phaseSeconds: Object.fromEntries(PHASES.map(phase => [phase, items.filter(item => item.phase === phase).reduce((sum, item) => sum + (Number(item.duration) || 0), 0)])),
      order: items.map(item => item.id)
    };
  };
  return { first: summarize(first), second: summarize(second) };
}

export { STYLE_ORDER as STYLE_TEMPLATES, PHASES };

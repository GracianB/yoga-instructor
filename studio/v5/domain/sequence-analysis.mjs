const PHASE_ORDER = ['Calentamiento', 'Progresión', 'Secuencia principal', 'Equilibrio', 'Recuperación', 'Relajación', 'Cierre'];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/**
 * Analyze a planned sequence using transparent, non-clinical rules.
 * Durations are seconds. Inputs are copied and normalized; the source is never mutated.
 */
export function analyzeSequence(input, targetMinutes = 60) {
  const items = (Array.isArray(input) ? input : []).map((item, index) => ({
    id: String(item?.id ?? `item-${index + 1}`),
    duration: clamp(Number.isFinite(Number(item?.duration)) ? Math.round(Number(item.duration)) : 0, 0, 3600),
    phase: PHASE_ORDER.includes(item?.phase) ? item.phase : 'Sin fase',
    side: ['left', 'right', 'both'].includes(item?.side) ? item.side : 'both',
    family: String(item?.family || 'Sin clasificar'),
    intensity: clamp(Number.isFinite(Number(item?.intensity)) ? Math.round(Number(item.intensity)) : 1, 0, 3),
    recovery: item?.recovery === true
  }));
  const totalSeconds = items.reduce((sum, item) => sum + item.duration, 0);
  const phases = [...PHASE_ORDER, 'Sin fase'].map(name => ({
    name,
    seconds: items.filter(item => item.phase === name).reduce((sum, item) => sum + item.duration, 0)
  })).filter(phase => phase.seconds > 0);
  const leftUnits = items.reduce((sum, item) => sum + (item.side === 'left' ? 1 : item.side === 'both' ? 0.5 : 0), 0);
  const rightUnits = items.reduce((sum, item) => sum + (item.side === 'right' ? 1 : item.side === 'both' ? 0.5 : 0), 0);
  const sideTotal = leftUnits + rightUnits;
  const sideBalance = sideTotal ? Math.round((1 - Math.abs(leftUnits - rightUnits) / sideTotal) * 100) : null;
  const familyCount = new Set(items.map(item => item.family).filter(name => name !== 'Sin clasificar')).size;
  const transitionChanges = items.slice(1).filter((item, index) => item.family !== items[index].family).length;
  const intensityProfile = items.map(item => ({ id: item.id, value: item.intensity, duration: item.duration }));
  const recoverySeconds = items.filter(item => item.recovery).reduce((sum, item) => sum + item.duration, 0);
  const targetSeconds = clamp(Number(targetMinutes) || 0, 0, 240) * 60;
  const targetDifferenceSeconds = totalSeconds - targetSeconds;
  const recommendations = [];

  if (items.length && targetSeconds && Math.abs(targetDifferenceSeconds) > targetSeconds * 0.15) {
    recommendations.push({
      id: 'duration-fit',
      finding: `The sequence totals ${Math.round(totalSeconds / 60)} min against a ${Math.round(targetSeconds / 60)} min target.`,
      evidence: `${items.length} planned items · ${totalSeconds} seconds in their duration fields.`,
      options: ['Adjust individual durations', 'Change the target duration', 'Keep the difference intentionally'],
      tradeoff: 'Changing time may alter pacing; changing the target may affect the class promise.',
      aim: 'Bring the plan closer to the time available without forcing a particular pace.'
    });
  }
  if (items.length >= 4 && sideBalance !== null && sideBalance < 75) {
    recommendations.push({
      id: 'side-review',
      finding: `Marked left/right exposure is currently ${sideBalance}% balanced.`,
      evidence: `Left ${leftUnits} units · right ${rightUnits} units; “both” counts as half a unit on each side.`,
      options: ['Review unilateral entries', 'Add or remove a side intentionally', 'Keep the asymmetry for this class'],
      tradeoff: 'Adding a side takes time; symmetry is not always the instructor’s intention.',
      aim: 'Make side choices visible before teaching.'
    });
  }
  const consecutiveEffort = items.some((item, index) => item.intensity >= 2 && items[index - 1]?.intensity >= 2 && !items[index - 1]?.recovery);
  if (consecutiveEffort) {
    recommendations.push({
      id: 'pacing-review',
      finding: 'At least two higher-effort entries appear consecutively in the authored intensity estimate.',
      evidence: 'The estimate uses only the pose rules shown in this planner and the current sequence order.',
      options: ['Insert a pause or lower-effort pose', 'Reorder the sequence', 'Keep the progression intentionally'],
      tradeoff: 'An added pause changes the class duration; a different order can change its narrative.',
      aim: 'Give the instructor a chance to review pacing.'
    });
  }

  return {
    itemCount: items.length,
    totalSeconds,
    targetSeconds,
    targetDifferenceSeconds,
    phases,
    sideBalance,
    sideExposure: { left: leftUnits, right: rightUnits },
    familyCount,
    transitionChanges,
    recoverySeconds,
    intensityProfile,
    recommendations,
    assumptions: [
      'Pose intensity and recovery labels are authored planning estimates, not physiological measurements.',
      'A change in movement family counts as a transition change; it does not mean the transition is unsafe or difficult.',
      'Side balance counts each “both” entry equally on left and right; pose duration is not weighted by side.'
    ]
  };
}

export { PHASE_ORDER };

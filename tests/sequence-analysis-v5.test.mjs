import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeSequence } from '../studio/v5/domain/sequence-analysis.mjs';

test('empty sequence returns a neutral analysis without recommendations', () => {
  const result = analyzeSequence([], 45);
  assert.equal(result.totalSeconds, 0);
  assert.equal(result.sideBalance, null);
  assert.deepEqual(result.recommendations, []);
});

test('analysis accounts for phases, sides, movement families and recovery', () => {
  const result = analyzeSequence([
    { id: 'a', duration: 60, phase: 'Calentamiento', side: 'both', family: 'mobility', intensity: 1 },
    { id: 'b', duration: 90, phase: 'Secuencia principal', side: 'left', family: 'standing', intensity: 2 },
    { id: 'c', duration: 90, phase: 'Equilibrio', side: 'right', family: 'balance', intensity: 2 },
    { id: 'd', duration: 120, phase: 'Relajación', side: 'both', family: 'rest', intensity: 0, recovery: true }
  ], 6);

  assert.equal(result.totalSeconds, 360);
  assert.equal(result.sideBalance, 100);
  assert.equal(result.familyCount, 4);
  assert.equal(result.transitionChanges, 3);
  assert.equal(result.recoverySeconds, 120);
  assert.deepEqual(result.phases.map(phase => phase.name), ['Calentamiento', 'Secuencia principal', 'Equilibrio', 'Relajación']);
});

test('phase analysis retains legacy Lotus V4 values alongside new phases', () => {
  const result = analyzeSequence([
    { id: 'legacy-balance', duration: 60, phase: 'Equilibrio' },
    { id: 'progression', duration: 60, phase: 'Progresión' },
    { id: 'legacy-relax', duration: 60, phase: 'Relajación' },
    { id: 'recovery', duration: 60, phase: 'Recuperación' }
  ]);
  assert.deepEqual(result.phases.map(phase => phase.name), ['Progresión', 'Equilibrio', 'Recuperación', 'Relajación']);
  assert.ok(result.phases.every(phase => phase.seconds === 60));
});

test('duration and pacing recommendations explain evidence and trade-offs', () => {
  const result = analyzeSequence([
    { id: 'a', duration: 60, phase: 'Secuencia principal', side: 'left', family: 'standing', intensity: 2 },
    { id: 'b', duration: 60, phase: 'Secuencia principal', side: 'left', family: 'balance', intensity: 3 },
    { id: 'c', duration: 60, phase: 'Secuencia principal', side: 'left', family: 'balance', intensity: 2 },
    { id: 'd', duration: 60, phase: 'Secuencia principal', side: 'left', family: 'standing', intensity: 3 }
  ], 30);

  const ids = result.recommendations.map(item => item.id);
  assert.deepEqual(ids, ['duration-fit', 'side-review', 'pacing-review']);
  for (const recommendation of result.recommendations) {
    assert.ok(recommendation.finding);
    assert.ok(recommendation.evidence);
    assert.ok(recommendation.options.length >= 2);
    assert.ok(recommendation.tradeoff);
    assert.ok(recommendation.aim);
  }
});

test('input normalization is bounded and does not mutate authored data', () => {
  const input = [
    { id: 'x', duration: -100, phase: 'invented', side: 'unknown', family: '', intensity: 99 },
    { id: 'y', duration: 5, phase: 'invented', side: 'unknown', intensity: 1 }
  ];
  const before = structuredClone(input);
  const result = analyzeSequence(input, 0);
  assert.deepEqual(input, before);
  assert.equal(result.totalSeconds, 5);
  assert.equal(result.intensityProfile[0].value, 3);
  assert.equal(result.intensityProfile[0].duration, 0);
  assert.equal(result.phases[0].name, 'Sin fase');
  assert.equal(result.phases[0].seconds, 5);
});

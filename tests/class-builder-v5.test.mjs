import test from 'node:test';
import assert from 'node:assert/strict';

const poses = ['arrive', 'cat', 'fold', 'warrior', 'tree', 'rest'].map(id => ({
  id, es: id, en: id, variant: { en: `Base option for ${id}` }
}));

import { buildClassProposal, compareClassProposals } from '../studio/v5/domain/class-builder.mjs';

test('builder creates deterministic exact-duration proposals from local templates', () => {
  const options = { poses, durationMinutes: 45, style: 'hatha', goal: 'calm', level: 'Inicial', intensity: 'Moderada' };
  const first = buildClassProposal(options);
  const second = buildClassProposal(options);
  assert.equal(first.ok, true);
  assert.deepEqual(first, second);
  assert.equal(first.items.reduce((sum, item) => sum + item.duration, 0), 45 * 60);
  assert.ok(first.items.every(item => item.duration >= 5 && item.duration <= 600 && item.duration % 5 === 0));
});
test('style, gentle intensity and exclusions shape an editable sequence', () => {
  const result = buildClassProposal({
    poses, durationMinutes: 30, style: 'mobility', goal: 'mobility', intensity: 'Suave',
    excludedPoseIds: ['cat'], materials: ['blanket'], preferences: 'Pause before standing.'
  });
  assert.equal(result.ok, true);
  assert.ok(result.items.every(item => item.id !== 'cat' && item.id !== 'warrior' && item.id !== 'tree'));
  assert.ok(result.items.some(item => item.id === 'arrive' && item.variant.includes('blanket')));
  assert.equal(result.items[0].notes, 'Instructor preference to review: Pause before standing.');
  assert.ok(result.notes.some(note => note.includes('Pause before standing.')));
  assert.ok(result.items.every(item => ['Calentamiento', 'Progresión', 'Secuencia principal', 'Recuperación', 'Cierre'].includes(item.phase)));
});

test('builder reports invalid duration and fully excluded catalogue without fabricating poses', () => {
  assert.equal(buildClassProposal({ poses, durationMinutes: 17, style: 'hatha' }).error, 'duration');
  const result = buildClassProposal({ poses, durationMinutes: 30, style: 'hatha', excludedPoseIds: poses.map(pose => pose.id) });
  assert.equal(result.ok, false);
  assert.equal(result.error, 'no-poses');
  assert.deepEqual(result.items, []);
});

test('material and intensity differences are explicit in the proposal', () => {
  const withWall = buildClassProposal({ poses, durationMinutes: 45, style: 'balance', intensity: 'Dinámica', materials: ['wall'] });
  assert.ok(withWall.items.some(item => item.id === 'tree' && item.variant.includes('wall')));
  assert.ok(withWall.items.some(item => item.id === 'warrior'));
});

test('all supported durations remain exact and each generated segment stays within ten minutes', () => {
  for (const durationMinutes of [15, 30, 45, 60, 75, 90]) {
    const result = buildClassProposal({ poses, durationMinutes, style: 'vinyasa', intensity: 'Dinámica' });
    assert.equal(result.ok, true, `${durationMinutes} minute class should be supported`);
    assert.equal(result.items.reduce((sum, item) => sum + item.duration, 0), durationMinutes * 60);
    assert.ok(result.items.every(item => item.duration >= 5 && item.duration <= 600 && item.duration % 5 === 0));
    assert.ok(result.items.some(item => item.phase === 'Progresión'));
    if (durationMinutes >= 45) assert.ok(result.items.some(item => item.phase === 'Recuperación'));
  }
});

test('every supported style includes all five teaching phases at every supported duration', () => {
  for (const style of ['hatha', 'vinyasa', 'yin', 'restorative', 'mobility', 'balance', 'breath']) {
    for (const durationMinutes of [15, 30, 45, 60, 75, 90]) {
      const result = buildClassProposal({ poses, durationMinutes, style });
      assert.equal(result.ok, true, `${style} ${durationMinutes} min should be supported`);
      const actualPhases = new Set(result.items.map(item => item.phase));
      assert.ok(actualPhases.has('Calentamiento'));
      assert.ok(actualPhases.has('Progresión'));
      assert.ok(actualPhases.has('Cierre'));
      if (durationMinutes >= 45) assert.deepEqual(actualPhases, new Set(['Calentamiento', 'Progresión', 'Secuencia principal', 'Recuperación', 'Cierre']));
      else assert.ok(actualPhases.size < 5, 'short classes stay focused instead of adding extra poses only to label every phase');
      assert.equal(result.items.reduce((sum, item) => sum + item.duration, 0), durationMinutes * 60);
    }
  }
});

test('style options produce distinct local ordering and non-uniform authored durations', () => {
  const hatha = buildClassProposal({ poses, durationMinutes: 45, style: 'hatha' });
  const vinyasa = buildClassProposal({ poses, durationMinutes: 45, style: 'vinyasa' });
  assert.notDeepEqual(hatha.items.map(item => item.id), vinyasa.items.map(item => item.id));
  assert.ok(new Set(hatha.items.map(item => item.duration)).size > 1);
  assert.ok(hatha.notes.some(note => note.includes('catalog poses')));
});

test('proposal comparison reports sequence facts and does not choose a winner', () => {
  const first = buildClassProposal({ poses, durationMinutes: 30, style: 'hatha' });
  const second = buildClassProposal({ poses, durationMinutes: 30, style: 'balance' });
  const comparison = compareClassProposals(first, second);
  assert.equal(comparison.first.totalSeconds, 1800);
  assert.equal(comparison.second.totalSeconds, 1800);
  assert.notDeepEqual(comparison.first.order, comparison.second.order);
  assert.equal(Object.hasOwn(comparison, 'winner'), false);
});

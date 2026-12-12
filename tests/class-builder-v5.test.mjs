import test from 'node:test';
import assert from 'node:assert/strict';

const poses = ['arrive', 'cat', 'fold', 'warrior', 'tree', 'rest'].map(id => ({
  id, es: id, en: id, variant: { en: `Base option for ${id}` }
}));

import { buildClassProposal } from '../studio/v5/domain/class-builder.mjs';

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
  assert.ok(result.items.every(item => ['Calentamiento', 'Secuencia principal', 'Equilibrio', 'Relajación', 'Cierre'].includes(item.phase)));
});

test('builder reports invalid duration and fully excluded catalogue without fabricating poses', () => {
  assert.equal(buildClassProposal({ poses, durationMinutes: 17, style: 'hatha' }).error, 'duration');
  const result = buildClassProposal({ poses, durationMinutes: 30, style: 'hatha', excludedPoseIds: poses.map(pose => pose.id) });
  assert.equal(result.ok, false);
  assert.equal(result.error, 'no-poses');
  assert.deepEqual(result.items, []);
});

test('material and intensity differences are explicit in the proposal', () => {
  const withWall = buildClassProposal({ poses, durationMinutes: 30, style: 'balance', intensity: 'Dinámica', materials: ['wall'] });
  assert.ok(withWall.items.some(item => item.id === 'tree' && item.variant.includes('wall')));
  assert.ok(withWall.items.some(item => item.id === 'warrior'));
});

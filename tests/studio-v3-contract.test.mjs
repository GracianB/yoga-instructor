import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const read = file => fs.readFileSync(new URL(file, root), 'utf8');
const app = read('studio/app.js');
const v3 = read('studio/lotus-v3.js');
const html = read('studio/index.html');
const sw = read('studio/sw.js');

test('V3 keeps an independent class store and full class lifecycle', () => {
  assert.match(v3, /yoga-studio-v3/);
  assert.match(v3, /createClass/);
  assert.match(v3, /duplicateClass/);
  assert.match(v3, /deleteClass/);
  assert.match(v3, /tx\.oncomplete/);
});

test('V3 provides local narration and distinct sound scenes', () => {
  assert.match(v3, /speechSynthesis/);
  for (const scene of ['rain', 'ocean', 'forest', 'contemplative', 'silence']) assert.match(v3, new RegExp(scene));
  assert.match(v3, /stopAudio/);
  assert.match(v3, /gainConnected/);
});

test('V3 exposes instructor delivery and learning experiences', () => {
  assert.match(html, /teach-sequence/);
  assert.match(v3, /function teachingMode/);
  assert.match(html, /id="cerebro"/);
  assert.match(v3, /function learning/);
});

test('V3 restores through the canonical editor adapter and shares class persistence', () => {
  assert.match(v3, /function clearSequence\(\)\{while\(qa\('\.sequence-item'\)\.length\)/);
  assert.match(v3, /controls\[controls\.length-1\]\?\.click\(\)/);
  assert.doesNotMatch(v3, /qa\('\.sequence-item \.remove-item'\)\.forEach/);
  assert.match(v3, /window\.YOGA_REPLACE_SEQUENCE/);
  assert.match(v3, /window\.YOGA_SYNC_CLASS_SEQUENCE/);
});

test('existing safety contracts remain present', () => {
  assert.match(app, /function stopTimer/);
  assert.match(app, /normalizeItem/);
  assert.match(app, /transaction\.oncomplete/);
  assert.match(sw, /lotus-v3\.js/);
  assert.match(html, /manifest\.webmanifest/);
  assert.match(html, /icon\.svg/);
});

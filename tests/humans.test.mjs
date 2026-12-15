import test from 'node:test';
import assert from 'node:assert/strict';
import { actorSpecFor, annotateActors } from '../src/actors.mjs';
import { getFlagshipLongCase } from '../src/flagship_rescue.mjs';

test('every 3D documentary beat gets a realistic human actor pair', () => {
  const shots = getFlagshipLongCase().shots;
  const marked = annotateActors(shots);
  const threeD = marked.filter((s) => s.mode === '3d');
  assert.ok(threeD.length >= 25, `expected many 3D beats, got ${threeD.length}`);
  for (const s of threeD) {
    assert.equal(s.actors.length, 2);
    assert.deepEqual(s.actors.map((a) => a.actor), ['hero', 'partner']);
    for (const a of s.actors) {
      assert.ok(Array.isArray(a.at) && a.at.length === 2, 'actor needs a scene position');
      assert.ok(['idle_breathe', 'walk', 'talk', 'listen', 'wave', 'sit_chair_idle'].includes(a.anim), `bad anim ${a.anim}`);
    }
  }
  assert.ok(marked.filter((s) => s.mode !== '3d').every((s) => s.actors === undefined));
});

test('narration verbs pick matching human motion', () => {
  assert.equal(actorSpecFor({ mode: '3d', line: 'The miners ran through the tunnel.' })[0].anim, 'walk');
  assert.equal(actorSpecFor({ mode: '3d', line: 'He told the crew to stay calm.' })[0].anim, 'talk');
  assert.equal(actorSpecFor({ mode: '3d', line: 'They waited in silence.' })[0].anim, 'sit_chair_idle');
  assert.equal(actorSpecFor({ mode: '3d', line: 'She waved at the camera.' })[0].anim, 'wave');
});

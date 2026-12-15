import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRecipe, photoFallback, generateSceneRecipes, AVATARS } from '../src/scene_recipe.mjs';

test('recipe accepts raw shapes and clamps bad values', () => {
  const r = normalizeRecipe({
    beat: 3,
    note: 'a deep shaft with a ladder',
    shapes: [
      { type: 'cylinder', size: [1.5, 5, 0], pos: [0, 2, -1], rot: [0, 0, 0], color: '#aabbcc' },
      { type: 'nonsense', size: ['x', -5, 999], color: 'red' },
    ],
    actors: [{ avatar: 'police_male', count: 99, action: 'enter', pos: [0, -1] }],
    camera: { pos: [0, 2, 6], target: [0, 1, -1], fov: 46 },
    fog: '#0b1017',
  }, 3);
  assert.equal(r.usePhoto, false);
  assert.equal(r.shapes.length, 2);
  assert.equal(r.shapes[0].type, 'cylinder');
  assert.equal(r.shapes[1].type, 'box');
  assert.equal(r.shapes[1].color, '#6b7280');
  assert.ok(r.shapes[1].size[1] > 0, 'sizes must be positive');
  assert.equal(r.actors[0].count, 40);
  assert.ok(AVATARS.includes(r.actors[0].avatar));
  assert.deepEqual(r.camera.pos, [0, 2.5, 6.4]);
  assert.ok(r.shapes.every((s) => s.pos[2] <= -2), 'shapes must stay behind the people');
});

test('a beat can split into timed micro-cut scenes', () => {
  const r = normalizeRecipe({
    note: 'two actions', shapes: [{ type: 'box', size: [3, 3, 1] }],
    cuts: [{ at: 0.55, note: 'second action', shapes: [{ type: 'cylinder', size: [1, 3, 0] }] }],
  }, 0);
  assert.equal(r.cuts.length, 1);
  assert.equal(r.cuts[0].at, 0.55);
  assert.equal(r.cuts[0].shapes[0].type, 'cylinder');
});

test('failed recipe falls back to a public archive photo', async () => {
  const f = photoFallback(7);
  assert.equal(f.usePhoto, true);
  const out = await generateSceneRecipes([{ line: 'anything' }], '');
  assert.equal(out.length, 1);
  assert.equal(out[0].usePhoto, true);
});

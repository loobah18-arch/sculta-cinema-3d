import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CASES, VALID_WORLDS } from '../src/script_writer.mjs';
import { getFlagshipLongCase, getFlagshipShortCase } from '../src/flagship_rescue.mjs';
import { resolveLongAndShort, inferLongWorld, topicMatches } from '../src/long_writer.mjs';
import { generateSfxBank } from '../src/sfx.mjs';
import { isAllowedLicense } from '../src/fetch_photos.mjs';

test('all 6 classic cases span distinct 3D diorama worlds cleanly', () => {
  const worlds = new Set(CASES.map((c) => c.world));
  assert.equal(CASES.length, 6);
  assert.equal(worlds.size, 6);
  for (const c of CASES) {
    assert.ok(VALID_WORLDS.includes(c.world), `invalid world ${c.world}`);
    assert.ok(c.shots.length >= 8, `too few shots in ${c.id}`);
    assert.ok(c.photos.length === 3, `expected 3 photo slots in ${c.id}`);
  }
});

test('flagship documentary targets 25-28 min with paired 40-55s teaser Short', () => {
  const lc = getFlagshipLongCase();
  const sc = getFlagshipShortCase();
  const lw = lc.shots.reduce((a, s) => a + s.line.split(/\s+/).length, 0);
  const sw = sc.shots.reduce((a, s) => a + s.line.split(/\s+/).length, 0);
  const n3d = lc.shots.filter((s) => s.mode === '3d').length;
  assert.ok(lw >= 3500 && lw <= 4300, `flagship word count out of 25-28m range: ${lw}`);
  assert.ok(lc.chapters.length === 8, `expected 8 chapters, got ${lc.chapters.length}`);
  assert.ok(lc.photos.length >= 10, `expected >=10 photos, got ${lc.photos.length}`);
  assert.ok(n3d >= 25 && n3d / lc.shots.length <= 0.45, `3D ratio unexpected: ${n3d}/${lc.shots.length}`);
  assert.ok(sw >= 85 && sw <= 145, `teaser short word count unexpected: ${sw}`);
});

test('long_writer routes flagship & infers police/SWAT/rescue worlds', async () => {
  const { longCase, shortCase } = await resolveLongAndShort('auto');
  assert.equal(longCase.world, 'rescue');
  assert.equal(shortCase.world, 'rescue');
  assert.equal(inferLongWorld('SWAT barricade standoff inside house'), 'house');
  assert.equal(inferLongWorld('Boston police street manhunt perimeter'), 'street');
  assert.equal(inferLongWorld('FBI dispatch task force command'), 'command');
  assert.equal(inferLongWorld('Chilean mine cave rescue capsule'), 'rescue');
});

test('sfx bank writes all 6 synthesized WAV effects cleanly', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sfx-test-'));
  try {
    const bank = generateSfxBank(dir);
    for (const k of ['boom', 'clink', 'tape', 'slice', 'buzz', 'tick']) {
      assert.ok(fs.existsSync(bank[k]), `missing ${k}.wav`);
      assert.ok(fs.statSync(bank[k]).size > 1000, `empty ${k}.wav`);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('photo license guard strictly allows PD/CC0/CC-BY', () => {
  assert.equal(isAllowedLicense('Public domain'), true);
  assert.equal(isAllowedLicense('CC0 1.0'), true);
  assert.equal(isAllowedLicense('CC BY 2.0'), true);
  assert.equal(isAllowedLicense('CC BY-SA 2.0'), true);
  assert.equal(isAllowedLicense('All rights reserved'), false);
  assert.equal(isAllowedLicense('Non-commercial'), false);
});

test('topic resolver rejects unrelated Wikipedia hits', () => {
  assert.equal(topicMatches('What if Earth shrank 1% every hour', 'Superman (Earth-One)'), false);
  assert.equal(topicMatches('Boston museum heist', 'Isabella Stewart Gardner Museum'), true);
});

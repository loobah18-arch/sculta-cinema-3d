import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CASES, VALID_WORLDS, WORLD_PROPS, resolveCase } from '../src/script_writer.mjs';
import { isAllowedLicense } from '../src/fetch_photos.mjs';
import { generateSfxBank } from '../src/sfx.mjs';

test('all 6 curated cases span all 6 3D diorama worlds cleanly', async () => {
  assert.equal(VALID_WORLDS.length, 6);
  assert.equal(CASES.length, 6);
  const seenWorlds = new Set(CASES.map((c) => c.world));
  assert.equal(seenWorlds.size, 6);
  for (const w of VALID_WORLDS) {
    assert.ok(WORLD_PROPS[w]?.length === 4, `world ${w} has 4 props`);
  }
  const f305 = await resolveCase('1971 Flight 305 Skyjacker');
  assert.equal(f305.world, 'plane');
  assert.equal(f305.voice, 'en-US-AvaNeural');
  const mus = await resolveCase('1990 Midnight Museum Heist');
  assert.equal(mus.world, 'museum');
  assert.equal(mus.voice, 'en-US-AndrewNeural');
});

test('sfx bank writes all 6 synthesized WAV effects cleanly', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sfx-'));
  const bank = generateSfxBank(dir);
  for (const k of ['boom', 'clink', 'tape', 'slice', 'buzz', 'tick']) {
    assert.ok(fs.existsSync(bank[k]), `missing ${k}`);
    assert.ok(fs.statSync(bank[k]).size > 1000, `tiny ${k}`);
  }
  fs.rmSync(dir, { recursive: true, force: true });
});

test('photo license guard strictly allows PD/CC0/CC-BY', () => {
  assert.equal(isAllowedLicense('Public domain'), true);
  assert.equal(isAllowedLicense('CC0'), true);
  assert.equal(isAllowedLicense('CC BY 4.0'), true);
  assert.equal(isAllowedLicense('All rights reserved'), false);
});

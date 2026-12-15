import test from 'node:test';
import assert from 'node:assert/strict';
import { CASE_DATA } from '../src/script_data.mjs';
import { isAllowedLicense } from '../src/fetch_photos.mjs';

test('sculta-cinema-3d script and license guard are valid', () => {
  assert.ok(CASE_DATA.shots.length >= 8);
  assert.ok(CASE_DATA.photos.length >= 4);
  for (const s of CASE_DATA.shots) assert.ok(s.cam && s.line.length > 10);
  assert.equal(isAllowedLicense('Public domain'), true);
  assert.equal(isAllowedLicense('Unknown'), false);
});

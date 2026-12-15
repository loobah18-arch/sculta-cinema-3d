import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

// Free Microsoft Rocketbox rigged humans (MIT, via ch-bas/rocketbox-threejs).
// A diverse pool lets future stories pick characters from the narration.
const run = promisify(execFile);
const BASE = 'https://github.com/ch-bas/rocketbox-threejs/releases/download/v0.1.3';
const MID = `${BASE}/rocketbox-threejs-mid.zip`;
const ANIMS = `${BASE}/rocketbox-threejs-animations.zip`;

export const AVATAR_ROLES = [
  'police_male', 'police_female', 'security_male', 'construction_male',
  'construction_female', 'business_male', 'business_female', 'adult_female',
];
const FILES = {
  police_male: 'Police_Male_01.mid.glb',
  police_female: 'Police_Female_01.mid.glb',
  security_male: 'Security_Male_01.mid.glb',
  construction_male: 'Construction_Male_01.mid.glb',
  construction_female: 'Construction_Female_01.mid.glb',
  business_male: 'Business_Male_03.mid.glb',
  business_female: 'Business_Female_01.mid.glb',
  adult_female: 'Female_Adult_01.mid.glb',
};
const ANIM_FILES = [
  { key: 'male', name: 'rocketbox-anims-male.glb' },
  { key: 'female', name: 'rocketbox-anims-female.glb' },
];

function findFile(root, name) {
  for (const e of fs.readdirSync(root, { withFileTypes: true })) {
    const fp = path.join(root, e.name);
    if (e.isDirectory()) {
      const found = findFile(fp, name);
      if (found) return found;
    } else if (e.name.toLowerCase() === name.toLowerCase()) return fp;
  }
  return '';
}

async function unpack(cache, url, sub, label) {
  const dir = path.join(cache, sub);
  if (fs.existsSync(dir) && fs.readdirSync(dir).length) return dir;
  const zip = path.join(cache, `${sub}.zip`);
  console.log(`[rocketbox] downloading ${label}...`);
  await run('curl', ['-fsSL', '--retry', '3', '-o', zip, url], { timeout: 300000 });
  fs.mkdirSync(dir, { recursive: true });
  await run('python3', ['-m', 'zipfile', '-e', zip, dir], { timeout: 300000 });
  fs.rmSync(zip, { force: true });
  return dir;
}

export async function ensureRocketboxAssets(destDir) {
  const cache = path.join(destDir, 'cache');
  const out = path.join(destDir, 'models');
  fs.mkdirSync(cache, { recursive: true });
  fs.mkdirSync(out, { recursive: true });

  const midDir = await unpack(cache, MID, 'mid', 'human models');
  const animDir = await unpack(cache, ANIMS, 'anims', 'animations');
  const staged = { avatars: {}, anims: {} };

  for (const role of AVATAR_ROLES) {
    const name = FILES[role];
    const src = findFile(midDir, name);
    if (!src) throw new Error(`Rocketbox avatar not found: ${name}`);
    fs.copyFileSync(src, path.join(out, name));
    staged.avatars[role] = `/work/rocketbox/models/${name}`;
  }
  for (const a of ANIM_FILES) {
    const src = findFile(animDir, a.name);
    if (!src) throw new Error(`Rocketbox animation not found: ${a.name}`);
    fs.copyFileSync(src, path.join(out, a.name));
    staged.anims[a.key] = `/work/rocketbox/models/${a.name}`;
  }

  fs.rmSync(cache, { recursive: true, force: true });
  console.log(`[rocketbox] staged ${Object.keys(staged.avatars).length} avatars + 2 anim sets`);
  return staged;
}

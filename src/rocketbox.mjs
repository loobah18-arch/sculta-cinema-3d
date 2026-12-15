import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

// Stages Microsoft Rocketbox rigged humans (MIT) into work/rocketbox/models.
// Same release used by the proven rocketbox-drama-3d studio.
const run = promisify(execFile);
const BASE = 'https://github.com/ch-bas/rocketbox-threejs/releases/download/v0.1.3';
const MID = `${BASE}/rocketbox-threejs-mid.zip`;
const ANIMS = `${BASE}/rocketbox-threejs-animations.zip`;

const AVATARS = [
  { key: 'hero', name: 'Security_Male_01.mid.glb' },
  { key: 'partner', name: 'Construction_Female_01.mid.glb' },
];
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

  const midDir = await unpack(cache, MID, 'mid', 'rigged human models');
  const animDir = await unpack(cache, ANIMS, 'anims', 'human animations');
  const staged = { avatars: {}, anims: {} };

  for (const a of AVATARS) {
    const src = findFile(midDir, a.name) || findFile(midDir, a.name.replace('.mid.glb', '.glb'));
    if (!src) throw new Error(`Rocketbox avatar not found: ${a.name}`);
    fs.copyFileSync(src, path.join(out, a.name));
    staged.avatars[a.key] = `/work/rocketbox/models/${a.name}`;
  }
  for (const a of ANIM_FILES) {
    const src = findFile(animDir, a.name);
    if (!src) throw new Error(`Rocketbox animation not found: ${a.name}`);
    fs.copyFileSync(src, path.join(out, a.name));
    staged.anims[a.key] = `/work/rocketbox/models/${a.name}`;
  }
  // Ship only the 4 staged GLBs in the prep artifact, not the 200 MB source cache.
  fs.rmSync(cache, { recursive: true, force: true });
  console.log('[rocketbox] staged:', JSON.stringify(staged));
  return staged;
}

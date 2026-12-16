import * as THREE from 'three';
import { loadRocketboxClipSets, makeRocketboxAvatar } from './cinema/rocketbox_avatar.js';

// Real Rocketbox avatars with ARKit facial expressions, eye blinks, gaze and
// voice-driven lip-sync. Powers the narration-driven 3D scenes.
// `avatars` = { role: '/work/...glb' }, `anims` = { male, female } (relative URLs).

const ACTION_MODE = {
  walk: 'walk', run: 'run', enter: 'walk', trapped: 'cower', scared: 'cower',
  sit: 'sit', waiting: 'sit', idle: 'idle', talk: 'talk', speak: 'talk',
  wave: 'wave', cheer: 'cheer', work: 'point', drill: 'point', point: 'point',
  listen: 'listen', sneak: 'sneak', knock: 'knock', pray: 'sit',
};
// Roles whose default model hides the face (helmets/masks) are remapped to an
// open-face model so foreground close-ups show real expressions.
const FACE_VISIBLE = {
  construction_male: 'business_male',
  construction_female: 'business_female',
  security_male: 'police_male',
  security_female: 'police_female',
};

const FACE_BY_WORD = [
  [/\b(terrified|afraid|fear|panic|scared|frightened)\b/i, 'shock'],
  [/\b(angry|furious|rage|frustrated)\b/i, 'angry'],
  [/\b(smile|laugh|relieved|joy|cheer|celebrat)\b/i, 'grin'],
  [/\b(cry|weep|sad|grief|tears|mourn)\b/i, 'sad'],
  [/\b(sly|smirk|clever|secret)\b/i, 'smirk'],
];

export async function createHumanStage({ scene, avatars, anims, baseUrl = '/work/rocketbox/models' }) {
  const animFiles = {
    male: String(anims?.male || '').split('/').pop(),
    female: String(anims?.female || '').split('/').pop(),
  };
  const clipSets = await loadRocketboxClipSets(baseUrl, animFiles);
  const pool = new Map();
  const order = Object.keys(avatars);
  for (const role of order) {
    const file = avatars[role].split('/').pop();
    const gender = /female/i.test(role) || /female/i.test(file) ? 'female' : 'male';
    const def = { height: 1, face: 'smile', role };
    try {
      const av = await makeRocketboxAvatar(def, { file, gender, id: role }, clipSets, baseUrl);
      scene.add(av.group);
      av.group.visible = false;
      pool.set(role, av);
    } catch (e) {
      console.warn('[humans] avatar failed', role, e?.message);
    }
  }

  function faceFor(line = '') {
    for (const [re, face] of FACE_BY_WORD) if (re.test(line)) return face;
    return 'smile';
  }

  return {
    pool,
    update(t, shot, tRel, words = [], line = '') {
      const specs = (Array.isArray(shot.actors) ? shot.actors : []).slice(0, 3);
      let pulse = 0;
      for (const w of words) {
        if (tRel >= w.offset && tRel <= w.offset + Math.max(0.08, w.duration || 0.18)) {
          pulse = 0.45 + 0.55 * Math.abs(Math.sin((tRel - w.offset) * 18));
          break;
        }
      }
      const face = faceFor(line);
      for (const av of pool.values()) av.group.visible = false;
      specs.forEach((s, i) => {
        const role = FACE_VISIBLE[s.avatar] || s.avatar;
        const av = pool.get(role) || pool.values().next().value;
        if (!av) return;
        av.group.visible = true;
        const p = Array.isArray(s.pos) ? s.pos : [i === 0 ? -1.4 : 1.4, -1];
        av.group.position.set(Number(p[0]) || 0, 0, Number(p[1]) || -1);
        av.group.rotation.y = i === 0 ? 0.2 : -0.2;
        av.setFace(face);
        const mode = ACTION_MODE[s.action] || 'idle';
        av.update(t, mode, i * 0.4, i === 0 && pulse > 0.01, 1, { loudness: i === 0 ? pulse : 0 });
      });
    },
  };
}

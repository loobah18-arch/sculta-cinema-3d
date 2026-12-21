import * as THREE from 'three';
import { loadRocketboxClipSets, makeRocketboxAvatar } from './cinema/rocketbox_avatar.js';

// Real Rocketbox avatars with ARKit facial expressions, eye blinks, gaze and
// voice-driven lip-sync. Powers the narration-driven 3D scenes.
// `avatars` = { role: '/work/...glb' }, `anims` = { male, female } (relative URLs).

// Zelva-style cel shading: banded toon ramp + inverted-hull ink outline.
const TOON_STEPS = (() => {
  const c = new Uint8Array([90, 160, 235]);
  const t = new THREE.DataTexture(c, c.length, 1, THREE.RedFormat);
  t.needsUpdate = true;
  return t;
})();

function toonize(group) {
  const ink = new THREE.MeshBasicMaterial({ color: '#12121a', side: THREE.BackSide });
  const meshes = [];
  group.traverse((o) => { if (o.isMesh && o.material) meshes.push(o); });
  for (const o of meshes) {
    const m0 = Array.isArray(o.material) ? o.material[0] : o.material;
    const conv = (m) => {
      if (m.isMeshToonMaterial) return m;
      const t = new THREE.MeshToonMaterial({
        map: m.map || null,
        color: m.color ? m.color.clone() : new THREE.Color('#ffffff'),
        gradientMap: TOON_STEPS,
        transparent: !!m.transparent,
        opacity: m.opacity ?? 1,
        side: m.side ?? THREE.FrontSide,
        alphaTest: m.alphaTest || 0,
        depthWrite: m.depthWrite !== false,
      });
      if (m.normalMap) t.normalMap = m.normalMap;
      return t;
    };
    o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
    o.castShadow = true;
    // Inverted-hull ink outline; skipped on cutout/transparent surfaces
    // (hair cards, lashes) where it would draw black rings.
    if (m0.transparent || m0.alphaTest || m0.opacity < 1) continue;
    // Skinning ignores object scale, so expand a copy of the geometry along
    // its normals instead of scaling the hull. Rocketbox positions are
    // normalized int16, so read them denormalized into a float attribute.
    const geo = o.geometry.clone();
    const pos = o.geometry.attributes.position, nor = o.geometry.attributes.normal;
    if (!pos || !nor) continue;
    o.geometry.computeBoundingBox();
    const diag = o.geometry.boundingBox.getSize(new THREE.Vector3()).length();
    if (diag < 0.05) continue; // eyes, teeth, tiny props: no hull
    const off = Math.min(0.008, Math.max(0.0015, diag * 0.004));
    const arr = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      arr[i * 3] = pos.getX(i) + nor.getX(i) * off;
      arr[i * 3 + 1] = pos.getY(i) + nor.getY(i) * off;
      arr[i * 3 + 2] = pos.getZ(i) + nor.getZ(i) * off;
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const hull = o.isSkinnedMesh ? new THREE.SkinnedMesh(geo, ink) : new THREE.Mesh(geo, ink);
    if (o.isSkinnedMesh) hull.bind(o.skeleton, o.bindMatrix);
    if (o.morphTargetInfluences) hull.morphTargetInfluences = o.morphTargetInfluences;
    hull.castShadow = false; hull.receiveShadow = false;
    hull.frustumCulled = false;
    o.add(hull);
  }
}

const ACTION_MODE = {
  walk: 'walk', run: 'run', enter: 'walk', trapped: 'cower', scared: 'cower',
  sit: 'sit', waiting: 'sit', idle: 'idle', talk: 'talk', speak: 'talk',
  wave: 'wave', cheer: 'cheer', work: 'point', drill: 'point', point: 'point',
  listen: 'listen', sneak: 'sneak', knock: 'knock', pray: 'sit',
};
// Roles whose default model hides the face (helmets/masks) are remapped to an
// open-face model so foreground close-ups show real expressions.
const FACE_VISIBLE = {
  // construction_male's model hides the face under a dark visor — swap it out.
  construction_male: 'security_male',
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
      toonize(av.group);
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
      const specs = Array.isArray(shot.actors) ? shot.actors.slice(0, 8) : [];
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

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

// Rigged free Rocketbox actors. A pool of roles is loaded once; each beat picks
// who appears from the narration. Crowd figures are drawn by scene_builder.

const boneKey = (s = '') => String(s).replace(/[^a-z0-9]/gi, '').toLowerCase();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function retarget(clip, boneMap, inPlace = true) {
  const tracks = [];
  for (const tr of clip.tracks) {
    const parsed = THREE.PropertyBinding.parseTrackName(tr.name);
    const key = boneKey(parsed.nodeName);
    const target = boneMap.get(key);
    if (!target) continue;
    if (parsed.propertyName === 'position' && key !== 'bip01pelvis' && key !== 'bip01') continue;
    let vals = tr.values;
    if (parsed.propertyName === 'position' && inPlace && (key === 'bip01pelvis' || key === 'bip01')) {
      vals = new Float32Array(tr.values.length);
      for (let i = 0; i < tr.values.length; i += 3) {
        vals[i] = 0; vals[i + 1] = tr.values[i + 1]; vals[i + 2] = 0;
      }
    }
    tracks.push(new tr.constructor(`${target.name}.${parsed.propertyName}`, tr.times, vals, tr.getInterpolation()));
  }
  return new THREE.AnimationClip(clip.name, clip.duration, tracks, clip.blendMode);
}

async function loadAnimSet(loader, url) {
  const gltf = await loader.loadAsync(url);
  const clips = new Map();
  for (const c of gltf.animations || []) clips.set(c.name, c);
  return clips;
}

async function loadActor({ loader, scene, url, clips, seed = 0 }) {
  const gltf = await loader.loadAsync(url);
  const root = cloneSkinned(gltf.scene);
  root.scale.setScalar(1.22);
  const bones = new Map(), morphs = new Map();
  root.traverse((o) => {
    if (o.isMesh) {
      o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => { if (m && m.transparent) { m.alphaTest = 0.03; m.needsUpdate = true; } });
    }
    if (o.isBone) {
      const k = boneKey(o.name);
      if (!bones.has(k)) bones.set(k, o);
    }
    if (o.isMesh && o.morphTargetDictionary && o.morphTargetInfluences) {
      for (const [n, idx] of Object.entries(o.morphTargetDictionary)) {
        const list = morphs.get(n) || [];
        list.push({ mesh: o, idx }); morphs.set(n, list);
      }
    }
  });
  const setMorph = (n, v) => {
    (morphs.get(n) || []).forEach(({ mesh, idx }) => { mesh.morphTargetInfluences[idx] = clamp(v, 0, 1); });
  };
  const resetMorphs = () => {
    for (const list of morphs.values()) for (const { mesh, idx } of list) mesh.morphTargetInfluences[idx] = 0;
  };
  const holder = new THREE.Group();
  holder.add(root); holder.visible = false; scene.add(holder);
  const mixer = new THREE.AnimationMixer(root);
  const actions = new Map();
  let curName = '', curAct = null, lastT = null;

  return {
    holder,
    update(t, animName, talkAmp) {
      const want = clips.has(animName)
        ? animName
        : (clips.has('idle_breathe') ? 'idle_breathe' : (clips.has('idle') ? 'idle' : ''));
      if (want) {
        let act = actions.get(want);
        if (!act) {
          act = mixer.clipAction(retarget(clips.get(want), bones, true));
          actions.set(want, act);
        }
        if (want !== curName) {
          act.reset().setEffectiveWeight(1).play();
          if (curAct && curAct !== act) curAct.crossFadeTo(act, 0.22, true);
          curAct = act; curName = want;
        }
      }
      if (lastT === null) mixer.setTime((t + seed) % 4);
      else mixer.update(clamp(t - lastT, 0, 0.25));
      lastT = t;
      resetMorphs();
      if (((t + seed) % 3.1) > 2.97) {
        setMorph('AK_09_EyeBlinkLeft', 1);
        setMorph('AK_10_EyeBlinkRight', 1);
      }
      if (talkAmp > 0.01) {
        setMorph('AK_25_JawOpen', talkAmp * 0.52);
        setMorph('AK_23_MouthFunnel', talkAmp * 0.16);
      }
    },
  };
}

export async function createHumanStage({ scene, avatars, anims }) {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const [male, female] = await Promise.all([
    loadAnimSet(loader, anims.male),
    loadAnimSet(loader, anims.female),
  ]);
  const pool = new Map();
  await Promise.all(Object.entries(avatars).map(async ([role, url], i) => {
    const clips = /female/i.test(role) ? female : male;
    pool.set(role, await loadActor({ loader, scene, url, clips, seed: i * 0.7 }));
  }));

  return {
    pool,
    update(t, shot, tRel, words = []) {
      const specs = Array.isArray(shot.actors) ? shot.actors.slice(0, 2) : [];
      let pulse = 0;
      for (const w of words) {
        if (tRel >= w.offset && tRel <= w.offset + Math.max(0.08, w.duration || 0.18)) {
          pulse = 0.45 + 0.55 * Math.abs(Math.sin((tRel - w.offset) * 18));
          break;
        }
      }
      for (const actor of pool.values()) actor.holder.visible = false;
      specs.forEach((s, i) => {
        const actor = pool.get(s.avatar) || pool.values().next().value;
        if (!actor) return;
        actor.holder.visible = true;
        const p = Array.isArray(s.pos) ? s.pos : [i ? 1.4 : -1.4, -0.6];
        actor.holder.position.set(Number(p[0]) || 0, 0, Number(p[1]) || -0.6);
        actor.holder.rotation.y = i ? -0.35 : 0.35;
        actor.update(t, s.action || 'idle', i === 0 ? pulse : 0);
      });
    },
  };
}

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildPedestal, populatePedestal, pbr } from './props3d.js';
import { buildWorld } from './worlds.js';

const W = 720, H = 1280;
const glCanvas = document.getElementById('gl');
const hudCanvas = document.getElementById('hud');
const hctx = hudCanvas.getContext('2d');
const outCanvas = document.createElement('canvas');
outCanvas.width = W; outCanvas.height = H;
const octx = outCanvas.getContext('2d');

const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(42, W / H, 0.08, 80);
const texLoader = new THREE.TextureLoader();

let DATA = null, WORLD = null, REELS = [];
const EMPH = /^(fake|stolen|missing|unsolved|rembrandt|vermeer|thirteen|500|million|81|minutes|cuffed|vanished|empty|frames|truth|1990|boston|alcatraz|cooper|diamond|vault|ticket|parachute|spoon|cipher|lighthouse|secret|locked|ransom|bomb)$/i;

window.initScene = async (payload) => {
  DATA = payload;
  WORLD = buildWorld(scene, payload.world || 'museum');
  buildPedestal(scene, { vitrine: true });
  const ped = populatePedestal(scene, payload.pedestalProps || ['badge', 'handcuffs', 'tape_deck', 'magnifier'], payload.label || 'EVIDENCE');
  REELS = ped.reels;

  // Optional custom wrong-nebula/sculta GLB prop placed cleanly on pedestal
  if (payload.customGlbUrl) {
    try {
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(payload.customGlbUrl);
      const model = gltf.scene;
      const b = new THREE.Box3().setFromObject(model);
      const sz = new THREE.Vector3(); const ctr = new THREE.Vector3();
      b.getSize(sz); b.getCenter(ctr);
      const sc = 0.28 / Math.max(0.01, sz.x, sz.y, sz.z);
      model.scale.setScalar(sc);
      model.position.set(-ctr.x * sc, 1.09 - b.min.y * sc, -ctr.z * sc + 0.04);
      scene.add(model);
    } catch (e) { console.warn('custom sculta glb skipped', e?.message); }
  }

  for (const [id, info] of Object.entries(payload.photos || {})) {
    if (WORLD.artMeshes[id] && info?.dataUrl) {
      const tex = await texLoader.loadAsync(info.dataUrl);
      tex.colorSpace = THREE.SRGBColorSpace;
      WORLD.artMeshes[id].material = pbr('#ffffff', { map: tex, roughness: 0.45, transparent: id === 'left_art', opacity: 1 });
    }
  }
  window.renderAt(0);
};

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

function getCamera(name, k, t) {
  const e = smooth(k);
  const breathe = Math.sin(t * 0.9) * 0.035;
  switch (name) {
    case 'establish':   return { p: [lerp(-1.1, 0.35, e), lerp(2.7, 2.25, e), lerp(5.4, 3.6, e)], tar: [0, 1.95, -2.6], fov: 44, dof: 0.1 };
    case 'prop_right':  return { p: [lerp(0.95, 0.62, e), 1.66 + breathe, lerp(1.18, 0.88, e)], tar: [0.24, 1.13, 0.16], fov: 37, dof: 0.65 };
    case 'prop_left':   return { p: [lerp(-0.95, -0.62, e), 1.66 + breathe, lerp(1.18, 0.88, e)], tar: [-0.28, 1.13, 0.16], fov: 37, dof: 0.65 };
    case 'prop_back':   return { p: [lerp(-0.56, -0.32, e), 1.88 + breathe, lerp(0.98, 0.72, e)], tar: [-0.02, 1.16, -0.22], fov: 38, dof: 0.65 };
    case 'left_art':    return { p: [lerp(-1.7, -2.4, e), 2.88 + breathe, lerp(1.75, 0.45, e)], tar: [-6.2, 2.95, 0], fov: 44, dof: 0.12 };
    case 'left_slice':  return { p: [lerp(-1.75, -2.15, e), 2.92, lerp(0.45, -0.05, e)], tar: [-6.2, 2.95, 0], fov: 45, dof: 0.12 };
    case 'right_art':   return { p: [lerp(1.7, 2.4, e), 2.90, lerp(1.75, 0.45, e)], tar: [6.2, 2.95, 0], fov: 44, dof: 0.12 };
    case 'hero_art': {
      const hy = WORLD?.heroY || 2.95;
      return { p: [lerp(0.6, -0.35, e), hy - 0.18, lerp(-1.55, -2.55, e)], tar: [0, hy, -6.3], fov: 42, dof: 0.1 };
    }
    case 'orbit': {
      const a = lerp(-0.85, 0.85, e);
      return { p: [Math.sin(a) * 1.92, 2.12, Math.cos(a) * 1.92], tar: [0, 1.14, 0], fov: 38, dof: 0.45 };
    }
    case 'pullback':
    default: return { p: [lerp(0, 0.4, e), lerp(2.15, 2.95, e), lerp(-1.3, 4.9, e)], tar: [0, 2.4, -6.0], fov: 46, dof: 0.05 };
  }
}

function drawOverlay(shot, tRel, dof) {
  hctx.clearRect(0, 0, W, H);
  // Subtle documentary edge depth-of-field vignette (stronger on macro close-ups)
  if (dof > 0.2) {
    const vg = hctx.createRadialGradient(W / 2, H * 0.48, W * 0.28, W / 2, H * 0.48, H * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(4,7,12,${(dof * 0.42).toFixed(2)})`);
    hctx.fillStyle = vg; hctx.fillRect(0, 0, W, H);
  }
  // Top case header
  const g = hctx.createLinearGradient(0, 0, 0, 148);
  g.addColorStop(0, 'rgba(5,8,14,0.85)'); g.addColorStop(1, 'rgba(5,8,14,0)');
  hctx.fillStyle = g; hctx.fillRect(0, 0, W, 148);
  hctx.fillStyle = '#fbbf24'; hctx.font = '800 15px monospace'; hctx.textAlign = 'center';
  hctx.fillText(DATA.subtitle, W / 2, 66);
  hctx.fillStyle = '#f8fafc'; hctx.font = '900 25px system-ui, sans-serif';
  hctx.fillText(DATA.title.toUpperCase(), W / 2, 96);

  // Auto-fitting 2-3 word gold karaoke captions (ZERO edge clipping on any phone!)
  const words = shot.words || [];
  if (!words.length) return;
  let activeIdx = 0;
  for (let i = 0; i < words.length; i++) if (tRel >= words[i].offset) activeIdx = i;
  const win = 3;
  const start = Math.floor(activeIdx / win) * win;
  const slice = words.slice(start, start + win);
  const maxW = W * 0.84;
  let size = 46;
  let gap = 12;
  const measureTotal = (sz) => {
    hctx.font = `900 ${sz}px system-ui, -apple-system, Arial, sans-serif`;
    const gpx = sz * 0.44;
    return { total: slice.reduce((a, w) => a + hctx.measureText(w.text).width, 0) + gpx * (slice.length - 1), gpx };
  };
  let m = measureTotal(size);
  while (m.total > maxW && size > 24) { size -= 2; m = measureTotal(size); }
  gap = m.gpx;
  hctx.font = `900 ${size}px system-ui, -apple-system, Arial, sans-serif`;
  hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
  let x = W / 2 - m.total / 2;
  const y = H * 0.72;
  slice.forEach((wo, i) => {
    const tw = hctx.measureText(wo.text).width;
    const isAct = start + i === activeIdx;
    const isKey = EMPH.test(wo.text.replace(/[^a-zA-Z0-9]/g, ''));
    hctx.save();
    hctx.translate(x + tw / 2, y);
    if (isAct) hctx.scale(1.06, 1.06);
    hctx.lineJoin = 'round'; hctx.lineWidth = Math.max(5, size * 0.18);
    hctx.strokeStyle = 'rgba(0,0,0,0.90)';
    hctx.fillStyle = isAct ? (isKey ? '#fb923c' : '#fde047') : (isKey ? '#fef08a' : '#ffffff');
    hctx.shadowColor = 'rgba(0,0,0,0.85)'; hctx.shadowBlur = 12; hctx.shadowOffsetY = 4;
    hctx.strokeText(wo.text, 0, 0); hctx.shadowColor = 'transparent'; hctx.fillText(wo.text, 0, 0);
    hctx.restore();
    x += tw + gap;
  });
}

window.renderAt = (t) => {
  if (!DATA || !WORLD) return '';
  let si = 0;
  for (let i = 0; i < DATA.shots.length; i++) if (t >= DATA.shots[i].start) si = i;
  const shot = DATA.shots[si];
  const tRel = Math.max(0, t - shot.start);
  const k = Math.max(0, Math.min(1, tRel / Math.max(0.2, shot.dur)));
  let camName = shot.cam;
  if ((camName === 'hero_art' || camName === 'left_art' || camName === 'right_art') && !DATA.photos?.[camName]?.dataUrl) {
    camName = 'orbit';
  }
  const c = getCamera(camName, k, t);
  camera.fov = c.fov; camera.position.set(...c.p); camera.lookAt(...c.tar); camera.updateProjectionMatrix();

  // Animate tape reels & drifting dust
  REELS.forEach((r) => { r.rotation.y = t * 1.1; });
  WORLD.dust.position.y = Math.sin(t * 0.45) * 0.14;
  WORLD.dust.rotation.y = t * 0.035;

  // Sweeping flashlight / volumetric gallery spot drift
  WORLD.sweepCone.rotation.z = Math.sin(t * 0.65) * 0.14;
  WORLD.keySpot.target.position.set(
    shot.spot === 'left' ? -6 : (shot.spot === 'right' ? 6 : Math.sin(t * 0.8) * 0.4),
    shot.spot === 'center' ? 1.15 : 2.8,
    shot.spot === 'back' ? -6 : 0
  );

  // Animated painting canvas-slice reveal on 'left_slice' beat (and stays bare afterward!)
  const slicedShotIdx = DATA.shots.findIndex((s) => s.cam === 'left_slice');
  if (WORLD.artMeshes.left_art?.material) {
    if (slicedShotIdx >= 0 && si > slicedShotIdx) {
      WORLD.artMeshes.left_art.material.opacity = 0;
      if (WORLD.sliceLine) WORLD.sliceLine.material.opacity = 0;
    } else if (shot.cam === 'left_slice') {
      const p = Math.max(0, Math.min(1, (k - 0.15) / 0.65));
      WORLD.artMeshes.left_art.material.opacity = 1 - p;
      if (WORLD.sliceLine) {
        WORLD.sliceLine.material.opacity = p > 0 && p < 0.96 ? 0.95 : 0;
        WORLD.sliceLine.position.y = lerp(1.2, -1.2, p);
      }
    } else {
      WORLD.artMeshes.left_art.material.opacity = 1;
      if (WORLD.sliceLine) WORLD.sliceLine.material.opacity = 0;
    }
  }

  renderer.render(scene, camera);
  drawOverlay(shot, tRel, c.dof || 0);
  octx.clearRect(0, 0, W, H);
  octx.drawImage(glCanvas, 0, 0);
  octx.drawImage(hudCanvas, 0, 0);
  return outCanvas.toDataURL('image/jpeg', 0.90).slice(23);
};

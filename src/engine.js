import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const W = 720, H = 1280;
const glCanvas = document.getElementById('gl');
const hudCanvas = document.getElementById('hud');
const hctx = hudCanvas.getContext('2d');
const outCanvas = document.createElement('canvas');
outCanvas.width = W; outCanvas.height = H;
const octx = outCanvas.getContext('2d');

const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0c1118');
scene.fog = new THREE.FogExp2('#0c1118', 0.045);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(42, W / H, 0.08, 80);

function makeCanvasTex(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function parquetTex() {
  return makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#261811'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      for (let x = 0; x < w; x += 96) {
        const off = (Math.floor(y / 32) % 2) * 48;
        const sh = ((x * 13 + y * 29) % 22) - 11;
        ctx.fillStyle = `rgb(${56 + sh},${35 + Math.floor(sh * 0.6)},${23 + Math.floor(sh * 0.4)})`;
        ctx.fillRect((x + off) % w, y, 94, 30);
      }
    }
  });
}

function plasterTex() {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1b2430'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3200; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect((i * 73) % w, (i * 137) % h, 2, 2);
    }
  });
}

function badgeMatTex() {
  return makeCanvasTex(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#1a1f28'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 4; ctx.setLineDash([8, 6]); ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.setLineDash([]);
    ctx.fillStyle = '#d4af37'; ctx.font = 'bold 28px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('BOSTON PD', w / 2, 258);
  });
}

const pbr = (col, opts = {}) => new THREE.MeshStandardMaterial({
  color: opts.map ? 0xffffff : new THREE.Color(col),
  map: opts.map || null,
  roughness: opts.roughness ?? 0.45,
  metalness: opts.metalness ?? 0.1,
  emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
  emissiveIntensity: opts.emissiveIntensity ?? 0,
  transparent: !!opts.transparent,
  opacity: opts.opacity ?? 1,
  side: opts.side ?? THREE.FrontSide,
});

// --- Build Dark Architectural Museum Gallery ---
const floorT = parquetTex();
floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(5, 5);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), pbr('#ffffff', { map: floorT, roughness: 0.34, metalness: 0.08 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const wallT = plasterTex();
wallT.wrapS = wallT.wrapT = THREE.RepeatWrapping; wallT.repeat.set(4, 2);
const wallMat = pbr('#ffffff', { map: wallT, roughness: 0.85, metalness: 0.04 });
const dadoMat = pbr('#2d241e', { roughness: 0.55, metalness: 0.08 });
const marbleMat = pbr('#cbd5e1', { roughness: 0.25, metalness: 0.15 });
const goldMat = pbr('#cfa13a', { roughness: 0.24, metalness: 0.90 });
const brassMat = pbr('#d4af37', { roughness: 0.22, metalness: 0.92 });
const steelMat = pbr('#cbd5e1', { roughness: 0.20, metalness: 0.94 });

function buildWall(w, h, x, z, ry) {
  const g = new THREE.Group();
  const panel = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.25), wallMat);
  panel.position.y = h / 2;
  panel.receiveShadow = true;
  const dado = new THREE.Mesh(new THREE.BoxGeometry(w, 1.05, 0.32), dadoMat);
  dado.position.y = 0.52;
  const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, 0.38), brassMat);
  rail.position.y = 1.08;
  g.add(panel, dado, rail);
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  scene.add(g);
}
buildWall(16, 6.2, 0, -6.5, 0);
buildWall(16, 6.2, -6.5, 0, Math.PI / 2);
buildWall(16, 6.2, 6.5, 0, -Math.PI / 2);
buildWall(16, 6.2, 0, 7.5, Math.PI);

// Ceiling coffers
const ceil = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), pbr('#0f141c', { roughness: 0.9 }));
ceil.rotation.x = Math.PI / 2; ceil.position.y = 6.2;
scene.add(ceil);

// --- Gallery Lighting + Volumetric Spotlight Cones ---
scene.add(new THREE.HemisphereLight('#93c5fd', '#2d1c12', 0.36));
const keySpot = new THREE.SpotLight('#ffe4b5', 38, 18, Math.PI / 5.2, 0.55, 1.4);
keySpot.position.set(0, 5.7, 2.2);
keySpot.castShadow = true;
keySpot.shadow.mapSize.set(1024, 1024);
keySpot.shadow.bias = -0.0005;
scene.add(keySpot, keySpot.target);

function addVolBeam(x, z, tx, ty, tz, col = '#fde68a', op = 0.075) {
  const start = new THREE.Vector3(x, 5.85, z);
  const end = new THREE.Vector3(tx, ty, tz);
  const dir = end.clone().sub(start);
  const len = dir.length();
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(1.55, len, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
  );
  cone.position.copy(start).add(end).multiplyScalar(0.5);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
  scene.add(cone);
  const spot = new THREE.SpotLight(col, 18, 14, Math.PI / 6, 0.65, 1.5);
  spot.position.copy(start);
  spot.target.position.copy(end);
  scene.add(spot, spot.target);
}
addVolBeam(0, -3.5, 0, 2.6, -6.2, '#fde68a', 0.065);
addVolBeam(-3.6, 0, -6.2, 2.6, 0, '#fef08a', 0.06);
addVolBeam(3.6, 0, 6.2, 2.6, 0, '#fef08a', 0.06);
addVolBeam(0, 1.5, 0, 1.25, 0, '#fff3d6', 0.07);

// --- Framed Real Artwork ---
const artMeshes = {};
function makeFramedArt(id, w, h, x, y, z, ry) {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(new RoundedBoxGeometry(w + 0.38, h + 0.38, 0.14, 3, 0.028), goldMat);
  outer.castShadow = true;
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pbr('#1e293b', { roughness: 0.55 }));
  inner.position.z = 0.078;
  g.add(outer, inner);
  g.position.set(x, y, z);
  g.rotation.y = ry;
  scene.add(g);
  artMeshes[id] = inner;
}
makeFramedArt('empty_frames', 3.4, 2.3, 0, 2.9, -6.32, 0);
makeFramedArt('rembrandt', 2.4, 2.9, -6.32, 2.95, 0, Math.PI / 2);
makeFramedArt('vermeer', 2.4, 2.7, 6.32, 2.95, 0, -Math.PI / 2);

// Velvet crimson stanchions in front of back wall
const velvetMat = pbr('#7f1d1d', { roughness: 0.85, metalness: 0.02 });
for (const px of [-2.4, 0, 2.4]) {
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.05, 16), brassMat);
  base.position.set(px, 0.025, -4.6);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.92, 12), brassMat);
  post.position.set(px, 0.48, -4.6);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), brassMat);
  knob.position.set(px, 0.96, -4.6);
  scene.add(base, post, knob);
}
for (const cx of [-1.2, 1.2]) {
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(cx - 1.2, 0.88, -4.6), new THREE.Vector3(cx, 0.68, -4.6), new THREE.Vector3(cx + 1.2, 0.88, -4.6)]);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.026, 8, false), velvetMat));
}

// --- Center Marble Evidence Pedestal + Sculta-Style Beveled Artifacts ---
const ped = new THREE.Mesh(new RoundedBoxGeometry(1.45, 1.05, 1.1, 3, 0.03), marbleMat);
ped.position.set(0, 0.525, 0); ped.castShadow = true; ped.receiveShadow = true;
const trim = new THREE.Mesh(new RoundedBoxGeometry(1.52, 0.06, 1.16, 2, 0.015), brassMat);
trim.position.set(0, 1.06, 0);
scene.add(ped, trim);

// 1. Fake police badge wallet
const badge = new THREE.Group();
const wallet = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.032, 0.30, 3, 0.008), pbr('#1f242c', { map: badgeMatTex(), roughness: 0.55 }));
const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.05, 0.016, 6), goldMat);
shield.position.set(0, 0.022, -0.02);
badge.add(wallet, shield); badge.position.set(-0.34, 1.105, 0.14); badge.rotation.y = 0.25;
scene.add(badge);

// 2. Brushed chrome handcuffs
const cuffs = new THREE.Group();
const ringL = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 10, 20), steelMat);
ringL.rotation.x = Math.PI / 2; ringL.position.set(-0.095, 0.014, 0);
const ringR = ringL.clone(); ringR.position.set(0.095, 0.014, 0);
const link = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.016, 0.02, 2, 0.004), steelMat);
link.position.set(0, 0.014, 0);
cuffs.add(ringL, ringR, link); cuffs.position.set(0.28, 1.09, 0.18); cuffs.rotation.y = -0.4;
scene.add(cuffs);

// 3. Vintage magnetic security reel tape deck
const tapeDeck = new THREE.Group();
const chassis = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.12, 0.28, 3, 0.018), pbr('#334155', { roughness: 0.42, metalness: 0.55 }));
chassis.position.y = 0.06;
tapeDeck.add(chassis);
const reels = [];
for (const rx of [-0.11, 0.11]) {
  const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.024, 20), pbr('#e2e8f0', { roughness: 0.25, metalness: 0.85 }));
  reel.position.set(rx, 0.132, 0);
  tapeDeck.add(reel); reels.push(reel);
}
tapeDeck.position.set(-0.02, 1.09, -0.22);
scene.add(tapeDeck);

// 4. Brass magnifying glass
const mag = new THREE.Group();
const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.18, 12), pbr('#5c3d2e', { roughness: 0.55 }));
handle.rotation.z = Math.PI / 2; handle.position.set(-0.14, 0.02, 0);
const rim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.011, 10, 24), brassMat);
rim.rotation.x = Math.PI / 2; rim.position.set(0.04, 0.02, 0);
const lens = new THREE.Mesh(new THREE.CircleGeometry(0.078, 22), pbr('#e0f2fe', { roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.42 }));
lens.rotation.x = -Math.PI / 2; lens.position.set(0.04, 0.02, 0);
mag.add(handle, rim, lens); mag.position.set(0.04, 1.10, 0.30); mag.rotation.y = 0.6;
scene.add(mag);

// Floating atmospheric dust motes
const dustN = 220;
const dustPos = new Float32Array(dustN * 3);
for (let i = 0; i < dustN; i++) {
  dustPos[i * 3] = ((i * 73) % 100) / 10 - 5;
  dustPos[i * 3 + 1] = ((i * 41) % 50) / 10 + 0.5;
  dustPos[i * 3 + 2] = ((i * 97) % 110) / 10 - 5.5;
}
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#fde68a', size: 0.032, transparent: true, opacity: 0.55, depthWrite: false }));
scene.add(dust);

let DATA = null;
const texLoader = new THREE.TextureLoader();
const EMPH = /^(fake|stolen|missing|unsolved|rembrandt|vermeer|thirteen|500|million|81|minutes|cuffed|vanished|empty|frames|truth|1990|boston)$/i;

window.initScene = async (payload) => {
  DATA = payload;
  for (const [id, info] of Object.entries(payload.photos || {})) {
    const targetId = id === 'rembrandt_frame' ? null : id;
    if (targetId && artMeshes[targetId] && info.dataUrl) {
      const tex = await texLoader.loadAsync(info.dataUrl);
      tex.colorSpace = THREE.SRGBColorSpace;
      artMeshes[targetId].material = pbr('#ffffff', { map: tex, roughness: 0.45 });
    }
  }
  window.renderAt(0);
};

function lerp(a, b, t) { return a + (b - a) * t; }
function smooth(t) { return t * t * (3 - 2 * t); }

function getCamera(name, k, t) {
  const e = smooth(k);
  const breathe = Math.sin(t * 0.9) * 0.04;
  switch (name) {
    case 'gallery_establish': return { p: [lerp(-1.1, 0.3, e), lerp(2.8, 2.25, e), lerp(5.4, 3.6, e)], tar: [0, 2.0, -2.6], fov: 44 };
    case 'pedestal_cuffs': return { p: [lerp(1.1, 0.65, e), 1.68 + breathe, lerp(1.3, 0.9, e)], tar: [0.22, 1.12, 0.14], fov: 36 };
    case 'pedestal_tape': return { p: [lerp(-0.95, -0.5, e), 1.72, lerp(0.95, 0.62, e)], tar: [-0.02, 1.14, -0.22], fov: 36 };
    case 'rembrandt_glide': return { p: [lerp(-1.8, -2.6, e), 2.85 + breathe, lerp(2.1, 0.5, e)], tar: [-6.2, 2.95, 0], fov: 42 };
    case 'frame_macro': return { p: [lerp(0.6, -0.35, e), 2.75, lerp(-1.8, -2.8, e)], tar: [0, 2.9, -6.3], fov: 38 };
    case 'vermeer_push': return { p: [lerp(1.9, 2.75, e), 2.9, lerp(1.8, 0.4, e)], tar: [6.2, 2.95, 0], fov: 42 };
    case 'pedestal_orbit': {
      const a = lerp(-0.85, 0.85, e);
      return { p: [Math.sin(a) * 1.55, 1.92, Math.cos(a) * 1.55], tar: [0, 1.15, 0], fov: 38 };
    }
    case 'flash_sweep': return { p: [lerp(-1.3, 0.8, e), 1.8, lerp(1.6, 1.2, e)], tar: [-0.25, 1.14, 0.12], fov: 38 };
    case 'empty_pullback':
    default: return { p: [lerp(0, 0.4, e), lerp(2.2, 3.0, e), lerp(-1.4, 4.9, e)], tar: [0, 2.6, -6.2], fov: 46 };
  }
}

function drawOverlay(shot, tRel) {
  hctx.clearRect(0, 0, W, H);
  // Subtle top case label
  const g = hctx.createLinearGradient(0, 0, 0, 150);
  g.addColorStop(0, 'rgba(5,8,14,0.82)'); g.addColorStop(1, 'rgba(5,8,14,0)');
  hctx.fillStyle = g; hctx.fillRect(0, 0, W, 150);
  hctx.fillStyle = '#fbbf24'; hctx.font = '800 15px monospace'; hctx.textAlign = 'center';
  hctx.fillText(DATA.subtitle, W / 2, 68);
  hctx.fillStyle = '#f8fafc'; hctx.font = '900 26px system-ui, sans-serif';
  hctx.fillText(DATA.title.toUpperCase(), W / 2, 98);

  // Word-synced gold karaoke captions in Shorts safe zone
  const words = shot.words || [];
  if (!words.length) return;
  let activeIdx = 0;
  for (let i = 0; i < words.length; i++) if (tRel >= words[i].offset) activeIdx = i;
  const win = 4, start = Math.floor(activeIdx / win) * win;
  const slice = words.slice(start, start + win);
  const size = 44, gap = 12;
  hctx.font = `900 ${size}px system-ui, -apple-system, Arial, sans-serif`;
  hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
  const totalW = slice.reduce((a, w) => a + hctx.measureText(w.text).width, 0) + gap * (slice.length - 1);
  let x = W / 2 - totalW / 2;
  const y = H * 0.72;
  slice.forEach((wo, i) => {
    const tw = hctx.measureText(wo.text).width;
    const isAct = start + i === activeIdx;
    const isKey = EMPH.test(wo.text.replace(/[^a-zA-Z0-9]/g, ''));
    hctx.save();
    hctx.translate(x + tw / 2, y);
    if (isAct) hctx.scale(1.06, 1.06);
    hctx.lineJoin = 'round'; hctx.lineWidth = 8;
    hctx.strokeStyle = 'rgba(0,0,0,0.88)';
    hctx.fillStyle = isAct ? (isKey ? '#fb923c' : '#fde047') : (isKey ? '#fef08a' : '#ffffff');
    hctx.shadowColor = 'rgba(0,0,0,0.85)'; hctx.shadowBlur = 12; hctx.shadowOffsetY = 4;
    hctx.strokeText(wo.text, 0, 0);
    hctx.shadowColor = 'transparent';
    hctx.fillText(wo.text, 0, 0);
    hctx.restore();
    x += tw + gap;
  });
}

window.renderAt = (t) => {
  if (!DATA) return;
  let si = 0;
  for (let i = 0; i < DATA.shots.length; i++) if (t >= DATA.shots[i].start) si = i;
  const shot = DATA.shots[si];
  const tRel = Math.max(0, t - shot.start);
  const k = Math.max(0, Math.min(1, tRel / Math.max(0.2, shot.dur)));
  const c = getCamera(shot.cam, k, t);
  camera.fov = c.fov; camera.position.set(...c.p); camera.lookAt(...c.tar); camera.updateProjectionMatrix();

  // Animate security tape reels & drifting dust motes
  reels.forEach((r) => { r.rotation.y = t * 0.9; });
  dust.position.y = Math.sin(t * 0.45) * 0.14;
  dust.rotation.y = t * 0.03;

  // Dynamic hero spotlight target
  const spotTar = shot.spot === 'left' ? [-6, 2.8, 0] : shot.spot === 'right' ? [6, 2.8, 0] : shot.spot === 'back' ? [0, 2.8, -6] : [0, 1.15, 0];
  keySpot.target.position.set(...spotTar);

  renderer.render(scene, camera);
  drawOverlay(shot, tRel);
  octx.clearRect(0, 0, W, H);
  octx.drawImage(glCanvas, 0, 0);
  octx.drawImage(hudCanvas, 0, 0);
  return outCanvas.toDataURL('image/jpeg', 0.90).slice(23);
};

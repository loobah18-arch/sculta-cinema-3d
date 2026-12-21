import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { pbr } from './props3d.js';
import { createHumanStage } from './humans.js';
import { buildScene, animateScene, cameraFor } from './scene_builder.js';
import { computeCamera } from './cinema/camera.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

let W = 1280, H = 720, IS_WIDE = true;
const wrapEl = document.getElementById('wrap');
const glCanvas = document.getElementById('gl');
const hudCanvas = document.getElementById('hud');
const hctx = hudCanvas.getContext('2d');
const outCanvas = document.createElement('canvas');
const octx = outCanvas.getContext('2d');

const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(42, W / H, 0.08, 80);
const texLoader = new THREE.TextureLoader();

// Cinematic post chain from the installed three addons (no new dependency):
// subtle bloom on practical lights, SMAA edges, correct tone mapping output.
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(W, H), 0.5, 0.6, 1.0);
composer.addPass(bloomPass);
composer.addPass(new SMAAPass(W, H));
composer.addPass(new OutputPass());
// Zelva grade (measured from the reference): saturated, warm highlights,
// violet-blue shadows, darker overall.
const gradePass = new ShaderPass({
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = (c.rgb - 0.5) * 1.12 + 0.5;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, 1.45);
      col += vec3(0.04, 0.0, 0.08) * smoothstep(0.5, 0.0, l);
      col += vec3(0.05, 0.02, -0.03) * smoothstep(0.5, 1.0, l);
      gl_FragColor = vec4(clamp(col * 0.95, 0.0, 1.0), c.a);
    }`,
});
composer.addPass(gradePass);

let DATA = null, HUMANS = null, LAST_RECIPE = '', ACTOR_SPECS = [];
const PHOTO_IMGS = {};
const EMPH = /^(fake|stolen|missing|unsolved|trapped|rescue|rescued|collapse|capsule|fenix|refuge|drill|swat|police|dispatch|perimeter|breach|lockdown|69|33|700|688|1990|2010|2013|2009|2018|boston|chile|hudson|note|alive|oxygen|emergency|minutes|hours|days|truth|secret|empty|frames|silent|found)$/i;

function applyViewport(w, h) {
  W = w; H = h; IS_WIDE = W >= H;
  wrapEl.style.width = `${W}px`; wrapEl.style.height = `${H}px`;
  glCanvas.width = W; glCanvas.height = H; glCanvas.style.width = `${W}px`; glCanvas.style.height = `${H}px`;
  hudCanvas.width = W; hudCanvas.height = H; hudCanvas.style.width = `${W}px`; hudCanvas.style.height = `${H}px`;
  outCanvas.width = W; outCanvas.height = H;
  renderer.setSize(W, H, false);
  composer.setSize(W, H);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
}

function loadImg(dataUrl) {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = dataUrl;
  });
}

window.initScene = async (payload) => {
  DATA = payload;
  applyViewport(payload.width || 720, payload.height || 1280);

  for (const [id, info] of Object.entries(payload.photos || {})) {
    if (info?.dataUrl) PHOTO_IMGS[id] = await loadImg(info.dataUrl);
  }

  if (payload.rocketbox) {
    try {
      HUMANS = await createHumanStage({
        scene,
        avatars: payload.rocketbox.avatars,
        anims: payload.rocketbox.anims,
      });
    } catch (e) {
      console.warn('[humans] actors skipped:', e?.message);
    }
  }
  window.renderAt(0);
};

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

function getCamera(name, k, t) {
  const e = smooth(k);
  const breathe = Math.sin(t * 0.9) * 0.032;
  const fBoost = IS_WIDE ? 0 : 2;
  switch (name) {
    case 'establish':   return { p: [lerp(-1.2, 0.4, e), lerp(2.75, 2.25, e), lerp(5.4, 3.6, e)], tar: [0, 1.92, -2.5], fov: 44 + fBoost, dof: 0.08 };
    case 'prop_right':  return { p: [lerp(0.95, 0.62, e), 1.66 + breathe, lerp(1.18, 0.88, e)], tar: [0.24, 1.13, 0.16], fov: 36 + fBoost, dof: 0.55 };
    case 'prop_left':   return { p: [lerp(-0.95, -0.62, e), 1.66 + breathe, lerp(1.18, 0.88, e)], tar: [-0.28, 1.13, 0.16], fov: 36 + fBoost, dof: 0.55 };
    case 'prop_back':   return { p: [lerp(-0.56, -0.32, e), 1.88 + breathe, lerp(0.98, 0.72, e)], tar: [-0.02, 1.16, -0.22], fov: 37 + fBoost, dof: 0.55 };
    case 'left_art':    return { p: [lerp(-1.7, -2.4, e), 2.88 + breathe, lerp(1.75, 0.45, e)], tar: [-6.2, 2.95, 0], fov: 43 + fBoost, dof: 0.12 };
    case 'left_slice':  return { p: [lerp(-1.75, -2.15, e), 2.92, lerp(0.45, -0.05, e)], tar: [-6.2, 2.95, 0], fov: 45, dof: 0.12 };
    case 'right_art':   return { p: [lerp(1.7, 2.4, e), 2.90, lerp(1.75, 0.45, e)], tar: [6.2, 2.95, 0], fov: 43 + fBoost, dof: 0.12 };
    case 'hero_art': {
      const hy = WORLD?.heroY || 2.95;
      return { p: [lerp(0.6, -0.35, e), hy - 0.18, lerp(-1.55, -2.55, e)], tar: [0, hy, -6.3], fov: 42, dof: 0.1 };
    }
    case 'orbit': {
      const a = lerp(-0.85, 0.85, e);
      return { p: [Math.sin(a) * 1.92, 2.12, Math.cos(a) * 1.92], tar: [0, 1.14, 0], fov: 38, dof: 0.4 };
    }
    case 'pullback':
    default: return { p: [lerp(0, 0.45, e), lerp(2.15, 2.95, e), lerp(-1.2, 4.95, e)], tar: [0, 2.35, -6.0], fov: 46, dof: 0.05 };
  }
}

function drawArchivalBg(ctx, accent = '#fbbf24') {
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.42, W * 0.08, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
  bg.addColorStop(0, '#172130');
  bg.addColorStop(1, '#070a10');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // Subtle drafting grid
  ctx.strokeStyle = 'rgba(148,163,184,0.06)';
  ctx.lineWidth = 1;
  const step = IS_WIDE ? 64 : 56;
  for (let x = 0; x < W; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.08;
  ctx.fillRect(0, H - 6, W, 6);
  ctx.globalAlpha = 1;
}

function drawPhotoFrame(ctx, shot, k) {
  const key = shot.photoSlot || 'hero_art';
  const img = PHOTO_IMGS[key] || PHOTO_IMGS.hero_art || Object.values(PHOTO_IMGS)[0];
  const info = DATA.photos?.[key] || Object.values(DATA.photos || {})[0];
  drawArchivalBg(ctx, '#f59e0b');
  if (!img) {
    drawChapterCard(ctx, { chapterLabel: shot.chapterLabel || 'ARCHIVE', title: shot.cardTitle || DATA.title, sub: shot.caption || DATA.subtitle }, k);
    return;
  }
  const e = smooth(k);
  const padX = IS_WIDE ? 96 : 44;
  const topY = IS_WIDE ? 92 : 175;
  const maxW = W - padX * 2;
  const maxH = IS_WIDE ? H * 0.62 : H * 0.46;
  const ir = img.naturalWidth / Math.max(1, img.naturalHeight);
  let fw = maxW, fh = fw / ir;
  if (fh > maxH) { fh = maxH; fw = fh * ir; }
  const fx = (W - fw) / 2, fy = topY + (maxH - fh) / 2;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 32; ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(fx - 10, fy - 10, fw + 20, fh + 20);
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(251,191,36,0.55)'; ctx.lineWidth = 2;
  ctx.strokeRect(fx - 10, fy - 10, fw + 20, fh + 20);

  // Clip & apply smooth aspect-safe Ken Burns zoom + gentle pan
  ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.clip();
  const dir = (shot.kbDir || 1) >= 0 ? 1 : -1;
  const zoom = lerp(1.02, 1.15, e);
  const dw = fw * zoom, dh = fh * zoom;
  const panX = lerp(-0.025 * dir, 0.025 * dir, e) * fw;
  const panY = lerp(0.015, -0.015, e) * fh;
  ctx.drawImage(img, fx - (dw - fw) / 2 + panX, fy - (dh - fh) / 2 + panY, dw, dh);
  ctx.restore();

  // Bottom-left archival tag plate
  const label = shot.caption || info?.caption || DATA.subtitle;
  const lic = info?.license ? `SOURCE: WIKIMEDIA · ${info.license.toUpperCase()}` : 'PUBLIC ARCHIVE';
  ctx.fillStyle = 'rgba(7,10,16,0.82)';
  ctx.fillRect(fx, fy + fh + 16, Math.min(fw, 480), 44);
  ctx.fillStyle = '#fbbf24'; ctx.fillRect(fx, fy + fh + 16, 4, 44);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc'; ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText(String(label).slice(0, 48), fx + 14, fy + fh + 31);
  ctx.fillStyle = '#94a3b8'; ctx.font = '600 11px monospace';
  ctx.fillText(lic.slice(0, 56), fx + 14, fy + fh + 49);
}

function drawChapterCard(ctx, spec, k) {
  const e = smooth(Math.min(1, k * 1.4));
  drawArchivalBg(ctx, '#f59e0b');
  const cx = W / 2, cy = H * (IS_WIDE ? 0.45 : 0.44);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fbbf24';
  ctx.font = `800 ${IS_WIDE ? 22 : 20}px monospace`;
  ctx.fillText(String(spec.chapterLabel || 'CASE FILE').toUpperCase(), cx, cy - 68);

  const barW = (IS_WIDE ? 380 : 280) * e;
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(cx - barW / 2, cy - 38, barW, 4);

  const title = String(spec.title || DATA.title).toUpperCase();
  let tSz = IS_WIDE ? 56 : 42;
  ctx.font = `900 ${tSz}px system-ui, -apple-system, sans-serif`;
  while (ctx.measureText(title).width > W * 0.84 && tSz > 26) { tSz -= 2; ctx.font = `900 ${tSz}px system-ui, -apple-system, sans-serif`; }
  ctx.fillStyle = '#f8fafc';
  ctx.globalAlpha = 0.25 + 0.75 * e;
  ctx.fillText(title, cx, cy + 16);
  ctx.globalAlpha = 1;

  if (spec.sub && String(spec.sub).trim().toUpperCase() !== title) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = `600 ${IS_WIDE ? 22 : 18}px system-ui, sans-serif`;
    ctx.fillText(String(spec.sub).slice(0, 70), cx, cy + 68);
  }
}

function drawTimelineBoard(ctx, shot, k) {
  drawArchivalBg(ctx, '#38bdf8');
  const items = Array.isArray(shot.items) && shot.items.length ? shot.items : [{ time: 'DAY 1', event: shot.caption || DATA.subtitle }];
  const title = String(shot.cardTitle || 'INCIDENT TIMELINE').toUpperCase();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#38bdf8'; ctx.font = `800 ${IS_WIDE ? 20 : 18}px monospace`;
  ctx.fillText(title, W / 2, IS_WIDE ? 105 : 190);

  const lx = IS_WIDE ? W * 0.24 : 96;
  const topY = IS_WIDE ? 185 : 270;
  const rowH = IS_WIDE ? 88 : 96;
  const visibleCount = Math.max(1, Math.min(items.length, Math.floor(k * (items.length + 0.8)) + 1));

  ctx.strokeStyle = 'rgba(56,189,248,0.35)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(lx, topY); ctx.lineTo(lx, topY + rowH * (items.length - 1)); ctx.stroke();

  items.slice(0, 5).forEach((it, i) => {
    const y = topY + i * rowH;
    const on = i < visibleCount;
    const isNow = i === visibleCount - 1;
    ctx.beginPath(); ctx.arc(lx, y, isNow ? 13 : 9, 0, Math.PI * 2);
    ctx.fillStyle = isNow ? '#fbbf24' : (on ? '#38bdf8' : '#334155');
    ctx.fill();
    ctx.globalAlpha = on ? 1 : 0.3;
    ctx.textAlign = 'left';
    ctx.fillStyle = isNow ? '#fde047' : '#38bdf8';
    ctx.font = `800 ${IS_WIDE ? 22 : 18}px monospace`;
    ctx.fillText(String(it.time || '').slice(0, 18), lx + 30, y - 14);
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${IS_WIDE ? 24 : 20}px system-ui, sans-serif`;
    ctx.fillText(String(it.event || '').slice(0, IS_WIDE ? 56 : 36), lx + 30, y + 16);
    ctx.globalAlpha = 1;
  });
}

function drawDiagramMap(ctx, shot, k) {
  drawArchivalBg(ctx, '#fb923c');
  const title = String(shot.cardTitle || 'SCHEMATIC OVERVIEW').toUpperCase();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fb923c'; ctx.font = `800 ${IS_WIDE ? 20 : 18}px monospace`;
  ctx.fillText(title, W / 2, IS_WIDE ? 98 : 185);

  const bx = IS_WIDE ? 140 : 54, by = IS_WIDE ? 138 : 230;
  const bw = W - bx * 2, bh = IS_WIDE ? 410 : 520;
  ctx.fillStyle = 'rgba(15,23,42,0.82)'; ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = 'rgba(251,146,60,0.45)'; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, bh);

  const pts = Array.isArray(shot.points) && shot.points.length ? shot.points : [
    { x: 0.2, y: 0.16, label: 'SURFACE', color: '#38bdf8' },
    { x: 0.5, y: 0.52, label: 'PRIMARY PATH', color: '#fbbf24' },
    { x: 0.78, y: 0.82, label: 'TARGET ZONE', color: '#ef4444' },
  ];
  const e = smooth(k);
  ctx.strokeStyle = 'rgba(251,191,36,0.72)'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]);
  ctx.beginPath();
  pts.forEach((p, i) => {
    const px = bx + p.x * bw, py = by + p.y * bh;
    if (i === 0) ctx.moveTo(px, py);
    else {
      const prev = pts[i - 1];
      const segP = Math.max(0, Math.min(1, e * pts.length - (i - 1)));
      ctx.lineTo(lerp(bx + prev.x * bw, px, segP), lerp(by + prev.y * bh, py, segP));
    }
  });
  ctx.stroke(); ctx.setLineDash([]);

  pts.forEach((p, i) => {
    const px = bx + p.x * bw, py = by + p.y * bh;
    const pulse = 1 + Math.sin(k * Math.PI * 4 + i) * 0.16;
    ctx.beginPath(); ctx.arc(px, py, 20 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = `${p.color || '#fbbf24'}33`; ctx.fill();
    ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2);
    ctx.fillStyle = p.color || '#fbbf24'; ctx.fill();
    ctx.textAlign = p.x > 0.68 ? 'right' : 'left';
    const tx = p.x > 0.68 ? px - 24 : px + 24;
    ctx.fillStyle = '#f8fafc'; ctx.font = `800 ${IS_WIDE ? 20 : 17}px system-ui, sans-serif`;
    ctx.fillText(String(p.label || '').slice(0, 34), tx, py - 2);
    if (p.sub) {
      ctx.fillStyle = '#94a3b8'; ctx.font = `600 ${IS_WIDE ? 14 : 13}px monospace`;
      ctx.fillText(String(p.sub).slice(0, 34), tx, py + 19);
    }
  });
}

function drawChromeAndCaptions(ctx, shot, tRel, dof = 0) {
  if (dof > 0.2) {
    const vg = ctx.createRadialGradient(W / 2, H * 0.48, W * 0.28, W / 2, H * 0.48, Math.max(W, H) * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(4,7,12,${(dof * 0.42).toFixed(2)})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }
  const topH = IS_WIDE ? 92 : 148;
  const g = ctx.createLinearGradient(0, 0, 0, topH);
  g.addColorStop(0, 'rgba(5,8,14,0.85)'); g.addColorStop(1, 'rgba(5,8,14,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, topH);
  ctx.textBaseline = 'alphabetic';
  if (IS_WIDE) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fbbf24'; ctx.font = '800 14px monospace';
    ctx.fillText(String(shot.chapterLabel || DATA.subtitle).toUpperCase(), 42, 38);
    ctx.fillStyle = '#f8fafc'; ctx.font = '900 22px system-ui, sans-serif';
    ctx.fillText(DATA.title.toUpperCase(), 42, 66);
    if (DATA.duration) {
      ctx.textAlign = 'right';
      const pct = Math.max(0, Math.min(1, (shot.start + tRel) / DATA.duration));
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(W - 220, 44, 178, 5);
      ctx.fillStyle = '#fbbf24'; ctx.fillRect(W - 220, 44, 178 * pct, 5);
    }
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24'; ctx.font = '800 15px monospace';
    ctx.fillText(DATA.subtitle, W / 2, 66);
    ctx.fillStyle = '#f8fafc'; ctx.font = '900 25px system-ui, sans-serif';
    ctx.fillText(DATA.title.toUpperCase(), W / 2, 96);
  }

  // Auto-fitting karaoke captions (skip during clean Chapter Opener cards)
  if (shot.mode === 'card') return;

  // Big-number scale callout in the Δ style: first sizeable number in the line.
  const statM = String(shot.line || '').match(/[×x]?\s?\d[\d,.]*\s?(?:billion|million|trillion|thousand|km|m\b|%|days?|hours?|minutes?|miners?|workers?|people)?/i);
  if (statM && /,|\d{3,}|billion|million|trillion/i.test(statM[0])) {
    const num = statM[0].trim().replace(/[,\s]+$/, '');
    const x0 = IS_WIDE ? 42 : 28;
    const y0 = IS_WIDE ? 150 : 205;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#fbbf24'; ctx.font = `800 ${IS_WIDE ? 15 : 14}px monospace`;
    ctx.fillText(`Δ ${String(shot.chapterLabel || 'SCALE').toUpperCase().slice(0, 26)}`, x0, y0);
    let sz = IS_WIDE ? 64 : 52;
    const setFont = () => { ctx.font = `900 ${sz}px system-ui, -apple-system, sans-serif`; };
    setFont();
    while (ctx.measureText(num).width > W * (IS_WIDE ? 0.5 : 0.7) && sz > 30) { sz -= 4; setFont(); }
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
    ctx.fillText(num, x0, y0 + sz);
    ctx.shadowColor = 'transparent';
  }
  const words = shot.words || [];
  if (!words.length) return;
  let activeIdx = 0;
  for (let i = 0; i < words.length; i++) if (tRel >= words[i].offset) activeIdx = i;
  const win = IS_WIDE ? 6 : 3;
  const start = Math.floor(activeIdx / win) * win;
  const slice = words.slice(start, start + win);
  const maxW = W * (IS_WIDE ? 0.78 : 0.84);
  let size = IS_WIDE ? 36 : 46;
  const measureTotal = (sz) => {
    ctx.font = `900 ${sz}px system-ui, -apple-system, Arial, sans-serif`;
    const gpx = sz * 0.44;
    return { total: slice.reduce((a, w) => a + ctx.measureText(w.text).width, 0) + gpx * (slice.length - 1), gpx };
  };
  let m = measureTotal(size);
  while (m.total > maxW && size > 22) { size -= 2; m = measureTotal(size); }
  ctx.font = `900 ${size}px system-ui, -apple-system, Arial, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let x = W / 2 - m.total / 2;
  const y = H * (IS_WIDE ? 0.89 : 0.72);
  slice.forEach((wo, i) => {
    const tw = ctx.measureText(wo.text).width;
    const isAct = start + i === activeIdx;
    const isKey = EMPH.test(wo.text.replace(/[^a-zA-Z0-9]/g, ''));
    ctx.save();
    ctx.translate(x + tw / 2, y);
    if (isAct) ctx.scale(1.06, 1.06);
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(5, size * 0.18);
    ctx.strokeStyle = 'rgba(0,0,0,0.92)';
    ctx.fillStyle = isAct ? (isKey ? '#fb923c' : '#fde047') : (isKey ? '#fef08a' : '#ffffff');
    ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
    ctx.strokeText(wo.text, 0, 0); ctx.shadowColor = 'transparent'; ctx.fillText(wo.text, 0, 0);
    ctx.restore();
    x += tw + m.gpx;
  });
}

// Camera director: rotate through proven cinematic shot types per beat.
const SHOT_TYPES = ['medium', 'close', 'two', 'wide', 'low', 'insert', 'orbit', 'dolly', 'over', 'pullback'];
function storyCamera(recipe, si, k, t) {
  const c = recipe?.camera || {};
  if (Array.isArray(c.pos) && c.pos.length >= 3 && Number(c.fov)) {
    // Recipe supplied an explicit camera — still use the director via a medium two-shot
    // framed on the first actor so close-ups stay clean.
  }
  const type = SHOT_TYPES[si % SHOT_TYPES.length];
  const actors = STORY_ACTORS.length
    ? { hero: { x: STORY_ACTORS[0].pos[0], z: STORY_ACTORS[0].pos[1], y0: 0, h: 1.8, yaw: 0.2, headFrac: 0.88 },
        partner: STORY_ACTORS[1] ? { x: STORY_ACTORS[1].pos[0], z: STORY_ACTORS[1].pos[1], y0: 0, h: 1.8, yaw: -0.2, headFrac: 0.88 } : undefined }
    : {};
  // Ensure there is at least a hero so computeCamera never aims at empty space.
  if (!actors.hero) actors.hero = { x: 0, z: 0.4, y0: 0, h: 1.8, yaw: 0, headFrac: 0.88 };
  // Pull back slightly from tight shots so the whole head/torso stays in frame.
  const spec = { type, a: 'hero', b: 'partner', fov: c.fov || 44 };
  const d = computeCamera(spec, actors, k, t, 'room');
  const hero = actors.hero;
  let pos = d.pos;
  if ((type === 'close' || type === 'insert') && hero) {
    const dx = pos[0] - hero.x, dz = pos[2] - hero.z;
    const dist = Math.hypot(dx, dz) || 1;
    const nd = dist * 1.35;
    pos = [hero.x + (dx / dist) * nd, pos[1], hero.z + (dz / dist) * nd];
  }
  // Slow push-in across every hold + slight dutch roll (Zelva camera).
  const creep = 1 - 0.12 * k;
  pos = d.target.map((v, i) => v + (pos[i] - v) * creep);
  const roll = (si % 2 ? 1 : -1) * 0.035;
  return { p: pos, tar: d.target, fov: d.fov, roll };
}

let STORY_ACTORS = [];

const REAL_ROLES = ['security_male', 'construction_female', 'police_male', 'police_female', 'adult_female', 'business_female', 'business_male'];
function storyActors(recipe) {
  // Feature several real rigged humans (distinct open-face models) in a row,
  // so crowd beats show more than one realistic person.
  const out = [];
  let k = 0;
  for (const a of (recipe.actors || [])) {
    const n = Math.min(REAL_ROLES.length, a.count || 0);
    for (let i = 0; i < n && k < REAL_ROLES.length; i++, k++) {
      out.push({
        avatar: REAL_ROLES[k],
        pos: [(i % 3 - 1) * 1.0, 0.4 - Math.floor(i / 3) * 0.9],
        action: a.action || 'idle',
      });
    }
  }
  return out;
}

window.renderAt = (t) => {
  if (!DATA) return '';
  let si = 0;
  for (let i = 0; i < DATA.shots.length; i++) if (t >= DATA.shots[i].start) si = i;
  const shot = DATA.shots[si];
  const tRel = Math.max(0, t - shot.start);
  const k = Math.max(0, Math.min(1, tRel / Math.max(0.2, shot.dur)));
  const mode = shot.mode || '3d';

  octx.clearRect(0, 0, W, H);
  hctx.clearRect(0, 0, W, H);

  if (mode === 'story') {
    const recipe = shot.recipe || {};
    const key = `${si}:${recipe.note || recipe.scene || ''}`;
    if (key !== LAST_RECIPE) {
      STORY_ACTORS = storyActors(recipe);
      const featuredTotal = STORY_ACTORS.length;
      let featured = 0;
      const crowdRecipe = {
        ...recipe,
        actors: (recipe.actors || []).map((a) => {
          if (featured < featuredTotal && a.count > 0) {
            const take = Math.min(a.count, featuredTotal - featured);
            featured += take;
            return { ...a, count: Math.max(0, a.count - take) };
          }
          return a;
        }),
      };
      buildScene(scene, crowdRecipe);
      LAST_RECIPE = key;
    }
    animateScene(t);
    const c = storyCamera(recipe, si, k, t);
    camera.fov = c.fov;
    camera.position.set(...c.p);
    camera.lookAt(...c.tar);
    camera.rotateZ(c.roll || 0);
    camera.updateProjectionMatrix();

    ACTOR_SPECS = STORY_ACTORS;
    if (HUMANS) HUMANS.update(t, { actors: ACTOR_SPECS }, tRel, shot.words || [], shot.line || '');

    composer.render();
    octx.drawImage(glCanvas, 0, 0);
    drawChromeAndCaptions(hctx, shot, tRel, 0);
    octx.drawImage(hudCanvas, 0, 0);
  } else {
    // Ultra-fast 2D documentary pipeline (skips WebGL render -> ~300x faster!)
    if (mode === 'photo') drawPhotoFrame(hctx, shot, k);
    else if (mode === 'card') drawChapterCard(hctx, { chapterLabel: shot.chapterLabel, title: shot.cardTitle, sub: shot.caption }, k);
    else if (mode === 'timeline') drawTimelineBoard(hctx, shot, k);
    else if (mode === 'map') drawDiagramMap(hctx, shot, k);
    else drawChapterCard(hctx, { chapterLabel: shot.chapterLabel, title: shot.cardTitle || DATA.title, sub: shot.caption }, k);
    drawChromeAndCaptions(hctx, shot, tRel, 0);
    octx.drawImage(hudCanvas, 0, 0);
  }

  return outCanvas.toDataURL('image/jpeg', 0.88).slice(23);
};

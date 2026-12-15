import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function makeCanvasTex(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const pbr = (col, opts = {}) => new THREE.MeshStandardMaterial({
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

function marbleTex() {
  return makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#1b2028';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 24; i++) {
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(226,232,240,0.16)' : 'rgba(148,163,184,0.09)';
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      let x = (i * 47) % w, y = 0;
      ctx.moveTo(x, y);
      while (y < h) {
        y += 28;
        x += Math.sin(y * 0.03 + i) * 18 + (i % 2 ? 4 : -4);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let j = 0; j < 1800; j++) {
      ctx.fillStyle = j % 2 ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect((j * 73) % w, (j * 131) % h, 2, 2);
    }
  });
}

function vuMeterTex() {
  return makeCanvasTex(160, 80, (ctx, w, h) => {
    ctx.fillStyle = '#1a150e'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fef3c7'; ctx.fillRect(8, 8, w - 16, h - 16);
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(w / 2, h + 4, 58, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(w / 2, h + 4, 58, Math.PI * 1.66, Math.PI * 1.82); ctx.stroke();
    ctx.fillStyle = '#111827'; ctx.font = 'bold 14px monospace'; ctx.textAlign = 'center';
    ctx.fillText('VU', w / 2, h - 16);
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(w / 2, h - 6); ctx.lineTo(w / 2 + 22, 22); ctx.stroke();
  });
}

function badgeTex(label = 'BOSTON PD') {
  return makeCanvasTex(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#171b22'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect((i * 61) % w, (i * 113) % h, 2, 2);
    }
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 4; ctx.setLineDash([7, 5]); ctx.strokeRect(14, 14, w - 28, h - 28); ctx.setLineDash([]);
    ctx.fillStyle = '#d4af37'; ctx.font = 'bold 28px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(String(label || 'EVIDENCE').slice(0, 12), w / 2, 260);
  });
}

function reelSpokeTex() {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    const cx = w / 2, cy = h / 2;
    ctx.fillStyle = '#2d1e12'; ctx.beginPath(); ctx.arc(cx, cy, 122, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,12,6,0.55)'; ctx.lineWidth = 3;
    for (let r = 56; r < 116; r += 6) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#d1d5db'; ctx.beginPath(); ctx.arc(cx, cy, 124, 0, Math.PI * 2); ctx.fill();
    // Dark tape pack visible through 3 spoked flange cutouts with concentric groove detail
    ctx.fillStyle = '#3b2416';
    for (let i = 0; i < 3; i++) {
      const a0 = (i / 3) * Math.PI * 2 + 0.15;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 108, a0, a0 + 1.35); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(20,12,6,0.55)'; ctx.lineWidth = 2.5;
      for (let r = 46; r < 104; r += 7) {
        ctx.beginPath(); ctx.arc(cx, cy, r, a0 + 0.04, a0 + 1.31); ctx.stroke();
      }
    }
    ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.fill();
  });
}

export function buildPedestal(scene, opts = {}) {
  const mTex = marbleTex();
  mTex.wrapS = mTex.wrapT = THREE.RepeatWrapping;
  const marble = pbr('#ffffff', { map: mTex, roughness: 0.22, metalness: 0.12 });
  const brass = pbr('#cfa13a', { roughness: 0.22, metalness: 0.92 });
  const darkBase = pbr('#151a22', { roughness: 0.38, metalness: 0.35 });

  const ped = new THREE.Group();
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(1.52, 0.98, 1.16, 3, 0.025), darkBase);
  plinth.position.y = 0.49; plinth.castShadow = true; plinth.receiveShadow = true;
  const slab = new THREE.Mesh(new RoundedBoxGeometry(1.60, 0.10, 1.24, 3, 0.02), marble);
  slab.position.y = 1.03; slab.receiveShadow = true; slab.castShadow = true;
  const collar = new THREE.Mesh(new RoundedBoxGeometry(1.64, 0.04, 1.28, 2, 0.01), brass);
  collar.position.y = 1.052;
  const foot = new THREE.Mesh(new RoundedBoxGeometry(1.66, 0.07, 1.30, 2, 0.015), brass);
  foot.position.y = 0.035;
  ped.add(plinth, slab, collar, foot);

  // Museum see-through glass vitrine cover with sleek slim bronze-gold edge rails (never blocks props)
  if (opts.vitrine !== false) {
    const gMat = new THREE.MeshStandardMaterial({
      color: '#e0f2fe', transparent: true, opacity: 0.06, roughness: 0.04, metalness: 0.15, depthWrite: false, side: THREE.DoubleSide,
    });
    const slimBrass = pbr('#9e7b2f', { roughness: 0.28, metalness: 0.85, transparent: true, opacity: 0.65 });
    const vw = 1.50, vh = 0.46, vd = 1.14;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(vw, vh, vd), gMat);
    glass.position.y = 1.08 + vh / 2;
    ped.add(glass);
    for (const sx of [-vw / 2, vw / 2]) {
      for (const sz of [-vd / 2, vd / 2]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, vh, 8), slimBrass);
        post.position.set(sx, 1.08 + vh / 2, sz);
        ped.add(post);
      }
    }
    const ry = 1.08 + vh;
    const frontBackGeo = new THREE.BoxGeometry(vw + 0.01, 0.007, 0.007);
    const leftRightGeo = new THREE.BoxGeometry(0.007, 0.007, vd + 0.01);
    for (const sz of [-vd / 2, vd / 2]) {
      const rail = new THREE.Mesh(frontBackGeo, slimBrass);
      rail.position.set(0, ry, sz); ped.add(rail);
    }
    for (const sx of [-vw / 2, vw / 2]) {
      const rail = new THREE.Mesh(leftRightGeo, slimBrass);
      rail.position.set(sx, ry, 0); ped.add(rail);
    }
  }

  scene.add(ped);
  return ped;
}

function buildTapeDeck() {
  const g = new THREE.Group();
  const body = pbr('#1f2937', { roughness: 0.42, metalness: 0.62 });
  const steel = pbr('#cbd5e1', { roughness: 0.2, metalness: 0.92 });
  const tapeMat = pbr('#3b2416', { roughness: 0.65, metalness: 0.1 });
  const redLed = pbr('#ef4444', { emissive: '#ef4444', emissiveIntensity: 2.0, roughness: 0.2 });
  const grnLed = pbr('#22c55e', { emissive: '#22c55e', emissiveIntensity: 1.6, roughness: 0.2 });

  const chassis = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.11, 0.30, 3, 0.016), body);
  chassis.position.y = 0.055; chassis.castShadow = true;
  const plate = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.014, 0.26, 2, 0.005), steel);
  plate.position.y = 0.112;
  g.add(chassis, plate);

  // Twin spoked metal reels with wound dark magnetic tape ribbon
  const rTex = reelSpokeTex();
  const reels = [];
  for (const rx of [-0.115, 0.115]) {
    const r = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.018, 28), [pbr('#64748b', { roughness: 0.3, metalness: 0.8 }), pbr('#ffffff', { map: rTex, roughness: 0.28, metalness: 0.72 }), pbr('#334155')]);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.032, 12), steel);
    r.add(disc, cap);
    r.position.set(rx, 0.128, -0.02);
    g.add(r); reels.push(r);
  }
  // Guide rollers + magnetic tape ribbon + playhead block
  for (const gx of [-0.16, 0.16]) {
    const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.024, 12), steel);
    roller.position.set(gx, 0.126, 0.082);
    g.add(roller);
  }
  const tapePath = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.008, 0.006), tapeMat);
  tapePath.position.set(0, 0.126, 0.088);
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.032, 0.036, 2, 0.005), steel);
  head.position.set(0, 0.126, 0.094);
  g.add(tapePath, head);

  // Tactile buttons + LEDs + illuminated VU meter
  for (let i = 0; i < 4; i++) {
    const btn = new THREE.Mesh(new RoundedBoxGeometry(0.028, 0.018, 0.024, 2, 0.004), i === 1 ? pbr('#dc2626', { roughness: 0.4 }) : steel);
    btn.position.set(-0.15 + i * 0.036, 0.075, 0.152);
    g.add(btn);
  }
  const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), redLed); l1.position.set(0.02, 0.082, 0.152);
  const l2 = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), grnLed); l2.position.set(0.046, 0.082, 0.152);
  const vu = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.056), pbr('#ffffff', { map: vuMeterTex(), emissive: '#fef3c7', emissiveIntensity: 0.45, roughness: 0.2 }));
  vu.position.set(0.135, 0.068, 0.152);
  g.add(l1, l2, vu);

  g.userData.reels = reels;
  return g;
}

function buildHandcuffs() {
  const g = new THREE.Group();
  const steel = pbr('#d1d5db', { roughness: 0.18, metalness: 0.94 });
  const dark = pbr('#1e293b', { roughness: 0.4, metalness: 0.6 });
  for (const sx of [-0.115, 0.115]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.013, 12, 24), steel);
    ring.rotation.x = Math.PI / 2; ring.position.set(sx, 0.016, 0);
    const lock = new THREE.Mesh(new RoundedBoxGeometry(0.034, 0.022, 0.036, 2, 0.005), steel);
    lock.position.set(sx > 0 ? sx - 0.062 : sx + 0.062, 0.016, 0);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.026, 8), dark);
    hole.position.set(sx > 0 ? sx - 0.062 : sx + 0.062, 0.017, 0);
    g.add(ring, lock, hole);
  }
  // 3-link connecting steel chain
  for (let i = -1; i <= 1; i++) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 6, 12), steel);
    link.rotation.x = i === 0 ? 0 : Math.PI / 2;
    link.position.set(i * 0.024, 0.018, 0);
    g.add(link);
  }
  return g;
}

function buildBadge(label) {
  const g = new THREE.Group();
  const gold = pbr('#d4af37', { roughness: 0.2, metalness: 0.94 });
  const wallet = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.032, 0.31, 3, 0.008), pbr('#1f242c', { map: badgeTex(label), roughness: 0.55 }));
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.048, 0.018, 6), gold);
  shield.position.set(0, 0.024, -0.02);
  g.add(wallet, shield);
  return g;
}

function buildMagnifier() {
  const g = new THREE.Group();
  const brass = pbr('#cfa13a', { roughness: 0.2, metalness: 0.92 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.021, 0.19, 12), pbr('#5c3a21', { roughness: 0.52 }));
  handle.rotation.z = Math.PI / 2; handle.position.set(-0.15, 0.022, 0);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.026, 12), brass);
  collar.rotation.z = Math.PI / 2; collar.position.set(-0.05, 0.022, 0);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.011, 12, 26), brass);
  rim.rotation.x = Math.PI / 2; rim.position.set(0.04, 0.022, 0);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.078, 24), pbr('#bae6fd', { roughness: 0.04, metalness: 0.25, transparent: true, opacity: 0.44, side: THREE.DoubleSide }));
  lens.rotation.x = -Math.PI / 2; lens.position.set(0.04, 0.024, 0);
  const glint = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.014), pbr('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.8, transparent: true, opacity: 0.45 }));
  glint.rotation.x = -Math.PI / 2; glint.rotation.z = 0.65; glint.position.set(0.025, 0.026, -0.015);
  g.add(handle, collar, rim, lens, glint);
  return g;
}

function buildBriefcase() {
  const g = new THREE.Group();
  const lTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#3f2617'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.07)';
      ctx.fillRect((i * 71) % w, (i * 119) % h, 2, 2);
    }
    ctx.strokeStyle = '#6b4429'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.strokeRect(12, 12, w - 24, h - 24);
  });
  const leather = pbr('#3b2316', { map: lTex, roughness: 0.52, metalness: 0.06 });
  const brass = pbr('#d4af37', { roughness: 0.22, metalness: 0.92 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.11, 0.30, 3, 0.018), leather);
  body.position.y = 0.055; body.castShadow = true;
  for (const lx of [-0.11, 0.11]) {
    const latch = new THREE.Mesh(new RoundedBoxGeometry(0.045, 0.028, 0.03, 2, 0.005), brass);
    latch.position.set(lx, 0.105, 0.14);
    g.add(latch);
  }
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.07, 0.06, 0.15), new THREE.Vector3(0, 0.06, 0.21), new THREE.Vector3(0.07, 0.06, 0.15)]);
  g.add(body, new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.012, 8, false), pbr('#2a180d', { roughness: 0.5 })));
  return g;
}

function buildParachute() {
  const g = new THREE.Group();
  const cTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#4e593d'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.03)';
      ctx.fillRect(0, y, w, 2);
    }
    ctx.strokeStyle = '#d4d4c8'; ctx.lineWidth = 3; ctx.setLineDash([7, 6]); ctx.strokeRect(18, 18, w - 36, h - 36);
  });
  const canvas = pbr('#4b553b', { map: cTex, roughness: 0.88, metalness: 0.02 });
  const strap = pbr('#1f241c', { roughness: 0.8 });
  const metal = pbr('#cbd5e1', { roughness: 0.22, metalness: 0.9 });
  const orange = pbr('#d97706', { roughness: 0.45 });
  const pack = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.15, 0.38, 4, 0.03), canvas);
  pack.position.y = 0.075; pack.castShadow = true;
  g.add(pack);
  for (const sx of [-0.09, 0.09]) {
    const st = new THREE.Mesh(new RoundedBoxGeometry(0.042, 0.165, 0.40, 2, 0.006), strap);
    st.position.set(sx, 0.075, 0); g.add(st);
    const buckle = new THREE.Mesh(new RoundedBoxGeometry(0.056, 0.016, 0.036, 2, 0.004), metal);
    buckle.position.set(sx, 0.16, -0.08); g.add(buckle);
  }
  const cross = new THREE.Mesh(new RoundedBoxGeometry(0.335, 0.025, 0.04, 2, 0.004), strap);
  cross.position.set(0, 0.145, -0.01); g.add(cross);
  const tab = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.024, 0.03, 2, 0.004), orange);
  tab.position.set(0, 0.158, 0.08);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 8, 16), metal);
  ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.16, 0.13);
  g.add(tab, ring);
  return g;
}

function buildTicket(label = 'ADMIT ONE') {
  const g = new THREE.Group();
  const text = String(label || 'ADMIT ONE').slice(0, 12).toUpperCase();
  const tex = makeCanvasTex(320, 140, (ctx, w, h) => {
    ctx.fillStyle = '#f8f5ec'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1e3a8a'; ctx.fillRect(0, 0, w, 32);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 18px Arial'; ctx.fillText('ARCHIVE PASS', 14, 22);
    ctx.fillStyle = '#b91c1c'; ctx.fillRect(0, 32, w, 5);
    ctx.fillStyle = '#111827'; ctx.font = 'bold 20px monospace'; ctx.fillText(text, 14, 72);
    for (let x = 14; x < 210; x += 6) ctx.fillRect(x, 96, x % 12 === 0 ? 3 : 2, 28);
  });
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.006, 0.12), pbr('#ffffff', { map: tex, roughness: 0.8 }));
  card.position.y = 0.006; g.add(card);
  return g;
}

function buildMoneyStack() {
  const g = new THREE.Group();
  const face = makeCanvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#d4e2cb'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#2d4a31'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#1e3521'; ctx.font = 'bold 24px Georgia'; ctx.textAlign = 'center'; ctx.fillText('$100', w / 2, h / 2 + 8);
  });
  const billMat = pbr('#b8ccb0', { map: face, roughness: 0.78 });
  const bandMat = pbr('#f5ecd4', { roughness: 0.75 });
  for (let i = 0; i < 3; i++) {
    const unit = new THREE.Group();
    unit.add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.036, 0.09), billMat));
    unit.add(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.094), bandMat));
    unit.position.set(i * 0.014 - 0.01, 0.018 + i * 0.038, i * 0.008);
    unit.rotation.y = (i - 1) * 0.12;
    g.add(unit);
  }
  return g;
}

function buildKey() {
  const g = new THREE.Group();
  const brass = pbr('#d4af37', { roughness: 0.22, metalness: 0.94 });
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.01, 8, 18), brass);
  bow.rotation.x = Math.PI / 2; bow.position.set(-0.08, 0.014, 0);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.16, 10), brass);
  shaft.rotation.z = Math.PI / 2; shaft.position.set(0.03, 0.014, 0);
  const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.01, 0.028), brass);
  tooth.position.set(0.09, 0.014, 0.018);
  g.add(bow, shaft, tooth); return g;
}

function buildSpoon() {
  const g = new THREE.Group();
  const steel = pbr('#cbd5e1', { roughness: 0.28, metalness: 0.9 });
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.008, 0.022), steel);
  h.position.set(-0.02, 0.01, 0);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 10), steel);
  bowl.scale.set(1.25, 0.3, 0.85); bowl.position.set(0.10, 0.014, 0);
  g.add(h, bowl); return g;
}

function buildDiamond() {
  const g = new THREE.Group();
  const gem = pbr('#e0f2fe', { emissive: '#7dd3fc', emissiveIntensity: 0.45, roughness: 0.05, metalness: 0.25, transparent: true, opacity: 0.86 });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 0.045, 8), gem); top.position.y = 0.09;
  const bot = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.09, 8), gem); bot.rotation.x = Math.PI; bot.position.y = 0.04;
  g.add(top, bot); return g;
}

function buildFlashlight() {
  const g = new THREE.Group();
  const body = pbr('#1f2937', { roughness: 0.36, metalness: 0.84 });
  const head = pbr('#94a3b8', { roughness: 0.22, metalness: 0.9 });
  const lens = pbr('#fef9c3', { emissive: '#fef08a', emissiveIntensity: 1.5, roughness: 0.1 });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.24, 14), body); b.rotation.z = Math.PI / 2; b.position.y = 0.036;
  const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.026, 0.07, 14), head); hd.rotation.z = Math.PI / 2; hd.position.set(0.13, 0.036, 0);
  const ln = new THREE.Mesh(new THREE.CircleGeometry(0.038, 14), lens); ln.rotation.y = Math.PI / 2; ln.position.set(0.166, 0.036, 0);
  g.add(b, hd, ln); return g;
}

function buildNote() {
  const g = new THREE.Group();
  const tex = makeCanvasTex(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#f5ecd7'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#7f1d1d'; ctx.font = 'bold 20px Georgia'; ctx.fillText('EVIDENCE NOTE', 22, 42);
    ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 3;
    for (let y = 84; y < 260; y += 34) {
      ctx.beginPath(); ctx.moveTo(24, y); ctx.lineTo(w - 30 - (y % 40), y); ctx.stroke();
    }
  });
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.006, 0.30), pbr('#ffffff', { map: tex, roughness: 0.85 }));
  sheet.position.y = 0.006; g.add(sheet); return g;
}

function buildRadio() {
  const g = new THREE.Group();
  const body = pbr('#1f2937', { roughness: 0.45, metalness: 0.25 });
  const rubber = pbr('#111827', { roughness: 0.8 });
  const lcd = makeCanvasTex(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#34d399'; ctx.font = 'bold 20px monospace'; ctx.fillText('CH 04', 14, 28);
    ctx.fillStyle = '#a7f3d0'; ctx.font = '14px monospace'; ctx.fillText('TAC-DISPATCH', 10, 50);
  });
  const chassis = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.055, 0.24, 3, 0.012), body);
  chassis.position.y = 0.028; chassis.castShadow = true;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.042), pbr('#ffffff', { map: lcd, emissive: '#10b981', emissiveIntensity: 0.5 }));
  screen.rotation.x = -Math.PI / 2; screen.position.set(0, 0.057, -0.045);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.16, 8), rubber);
  ant.rotation.x = Math.PI / 2; ant.position.set(0.036, 0.035, -0.19);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.035, 10), rubber);
  knob.rotation.x = Math.PI / 2; knob.position.set(-0.032, 0.035, -0.13);
  g.add(chassis, screen, ant, knob);
  return g;
}

function buildShield(label = 'SWAT') {
  const g = new THREE.Group();
  const sTex = makeCanvasTex(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#181c24'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 8; ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 46px Arial'; ctx.textAlign = 'center';
    ctx.fillText(String(label || 'SWAT').slice(0, 6).toUpperCase(), w / 2, 230);
  });
  const plate = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.022, 0.44, 3, 0.012), pbr('#1f2937', { map: sTex, roughness: 0.4, metalness: 0.3 }));
  plate.position.y = 0.014; plate.castShadow = true;
  const view = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.026, 0.07), pbr('#93c5fd', { roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.55 }));
  view.position.set(0, 0.016, -0.11);
  g.add(plate, view);
  return g;
}

function buildVest() {
  const g = new THREE.Group();
  const cTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1e242b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#334155';
    for (let y = 76; y < 220; y += 26) ctx.fillRect(28, y, w - 56, 12);
    ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 26px Arial'; ctx.textAlign = 'center'; ctx.fillText('RESCUE', w / 2, 56);
  });
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.30, 0.065, 0.34, 3, 0.02), pbr('#1f2937', { map: cTex, roughness: 0.85 }));
  body.position.y = 0.034; body.castShadow = true;
  g.add(body);
  return g;
}

function buildLightbar() {
  const g = new THREE.Group();
  const metal = pbr('#1e293b', { roughness: 0.35, metalness: 0.8 });
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.045, 0.14, 3, 0.012), metal);
  base.position.y = 0.024; base.castShadow = true;
  const redMat = pbr('#ef4444', { emissive: '#ef4444', emissiveIntensity: 2.2, roughness: 0.15, transparent: true, opacity: 0.92 });
  const blueMat = pbr('#3b82f6', { emissive: '#3b82f6', emissiveIntensity: 0.5, roughness: 0.15, transparent: true, opacity: 0.92 });
  const red = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.055, 0.12, 3, 0.014), redMat);
  red.position.set(-0.10, 0.06, 0);
  const blue = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.055, 0.12, 3, 0.014), blueMat);
  blue.position.set(0.10, 0.06, 0);
  const mid = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.058, 0.13, 2, 0.008), pbr('#cbd5e1', { roughness: 0.25, metalness: 0.9 }));
  mid.position.set(0, 0.06, 0);
  g.add(base, red, blue, mid);
  g.userData.lights = [redMat, blueMat];
  return g;
}

function buildBodycam() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.048, 0.20, 3, 0.012), pbr('#111827', { roughness: 0.5, metalness: 0.2 }));
  body.position.y = 0.025; body.castShadow = true;
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.022, 16), pbr('#64748b', { roughness: 0.2, metalness: 0.9 }));
  ring.position.set(0, 0.052, -0.025);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.026, 16), pbr('#0f172a', { roughness: 0.04, metalness: 0.9 }));
  glass.rotation.x = -Math.PI / 2; glass.position.set(0, 0.064, -0.025);
  const ledMat = pbr('#ef4444', { emissive: '#ef4444', emissiveIntensity: 2.0, roughness: 0.2 });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), ledMat);
  led.position.set(0.042, 0.055, 0.055);
  g.add(body, ring, glass, led);
  g.userData.lights = [ledMat];
  return g;
}

function buildMedkit() {
  const g = new THREE.Group();
  const mTex = makeCanvasTex(256, 192, (ctx, w, h) => {
    ctx.fillStyle = '#c2410c'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(w / 2 - 14, h / 2 - 40, 28, 80);
    ctx.fillRect(w / 2 - 40, h / 2 - 14, 80, 28);
  });
  const bag = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.14, 0.24, 4, 0.028), pbr('#c2410c', { map: mTex, roughness: 0.72 }));
  bag.position.y = 0.07; bag.castShadow = true;
  const band = new THREE.Mesh(new RoundedBoxGeometry(0.33, 0.025, 0.25, 2, 0.006), pbr('#1e293b', { roughness: 0.7 }));
  band.position.y = 0.09;
  g.add(bag, band);
  return g;
}

function buildEvidenceMarker() {
  const g = new THREE.Group();
  const tex = makeCanvasTex(160, 160, (ctx, w, h) => {
    ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a'; ctx.font = 'bold 92px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('1', w / 2, h / 2 + 6);
  });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.16, 4), pbr('#facc15', { map: tex, roughness: 0.48 }));
  cone.rotation.y = Math.PI / 4; cone.position.y = 0.08; cone.castShadow = true;
  g.add(cone);
  return g;
}

function buildMapBoard() {
  const g = new THREE.Group();
  const tex = makeCanvasTex(320, 220, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
    for (let x = 24; x < w; x += 36) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 24; y < h; y += 36) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3; ctx.setLineDash([7, 5]); ctx.strokeRect(58, 42, 198, 128); ctx.setLineDash([]);
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(162, 106, 9, 0, Math.PI * 2); ctx.fill();
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.012, 0.27), pbr('#ffffff', { map: tex, roughness: 0.5 }));
  board.position.y = 0.008;
  g.add(board);
  return g;
}

function buildCapsule() {
  const g = new THREE.Group();
  const steel = pbr('#cbd5e1', { roughness: 0.24, metalness: 0.88 });
  const red = pbr('#dc2626', { roughness: 0.35, metalness: 0.35 });
  const white = pbr('#f8fafc', { roughness: 0.35, metalness: 0.2 });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.30, 20), white);
  tube.rotation.z = Math.PI / 2; tube.position.y = 0.072; tube.castShadow = true;
  const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.071, 0.071, 0.045, 20), red);
  band1.rotation.z = Math.PI / 2; band1.position.set(-0.08, 0.072, 0);
  const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.071, 0.071, 0.045, 20), red);
  band2.rotation.z = Math.PI / 2; band2.position.set(0.08, 0.072, 0);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.085, 20), steel);
  cap.rotation.z = -Math.PI / 2; cap.position.set(0.19, 0.072, 0);
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.02), pbr('#0ea5e9', { emissive: '#0284c7', emissiveIntensity: 0.5 }));
  win.position.set(0, 0.135, 0);
  g.add(tube, band1, band2, cap, win);
  return g;
}

const BUILDERS = {
  badge: buildBadge, handcuffs: buildHandcuffs, tape_deck: buildTapeDeck, magnifier: buildMagnifier,
  briefcase: buildBriefcase, parachute: buildParachute, ticket: buildTicket, money_stack: buildMoneyStack,
  key: buildKey, spoon: buildSpoon, diamond: buildDiamond, flashlight: buildFlashlight, note: buildNote,
  radio: buildRadio, shield: buildShield, vest: buildVest, lightbar: buildLightbar, bodycam: buildBodycam,
  medkit: buildMedkit, evidence_marker: buildEvidenceMarker, map_board: buildMapBoard, capsule: buildCapsule,
};

const SLOTS = [
  [-0.44, 1.09, 0.14, 0.22],
  [0.42, 1.09, 0.16, -0.32],
  [-0.02, 1.09, -0.22, 0.0],
  [0.02, 1.09, 0.32, 0.45],
];

export function populatePedestal(scene, propNames = [], label = 'BOSTON PD') {
  const placed = {};
  let reels = [];
  let lights = [];
  propNames.slice(0, 4).forEach((name, i) => {
    const fn = BUILDERS[name] || buildNote;
    const obj = fn(label);
    const [sx, sy, sz, ry] = SLOTS[i];
    obj.position.set(sx, sy, sz);
    obj.rotation.y = ry;
    scene.add(obj);
    placed[name] = obj;
    if (obj.userData.reels) reels = reels.concat(obj.userData.reels);
    if (obj.userData.lights) lights = lights.concat(obj.userData.lights);
  });
  return { placed, reels, lights };
}

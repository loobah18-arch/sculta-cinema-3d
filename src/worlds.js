import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeCanvasTex, pbr } from './props3d.js';

function parquetTex(base = '#261811', r0 = 56, g0 = 35, b0 = 23) {
  return makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      for (let x = 0; x < w; x += 96) {
        const off = (Math.floor(y / 32) % 2) * 48;
        const sh = ((x * 13 + y * 29) % 22) - 11;
        ctx.fillStyle = `rgb(${r0 + sh},${g0 + Math.floor(sh * 0.6)},${b0 + Math.floor(sh * 0.4)})`;
        ctx.fillRect((x + off) % w, y, 94, 30);
      }
    }
  });
}

function concreteTex(hex = '#334155') {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = hex; ctx.fillRect(0, 0, w, h);
    let s = 4242;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = 0; i < 3600; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.065)';
      ctx.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 2, 2);
    }
  });
}

function stretcherBackingTex() {
  return makeCanvasTex(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#3b2c20'; ctx.fillRect(0, 0, w, h);
    // Bare wooden stretcher cross-bars visible after painting is sliced out
    ctx.fillStyle = '#5c412b';
    ctx.fillRect(0, 0, w, 26); ctx.fillRect(0, h - 26, w, 26);
    ctx.fillRect(0, 0, 26, h); ctx.fillRect(w - 26, 0, 26, h);
    ctx.fillRect(w / 2 - 12, 0, 24, h); ctx.fillRect(0, h / 2 - 12, w, 24);
    ctx.fillStyle = '#1a1510';
    ctx.fillRect(26, 26, w / 2 - 38, h / 2 - 38);
    ctx.fillRect(w / 2 + 12, 26, w / 2 - 38, h / 2 - 38);
    ctx.fillRect(26, h / 2 + 12, w / 2 - 38, h / 2 - 38);
    ctx.fillRect(w / 2 + 12, h / 2 + 12, w / 2 - 38, h / 2 - 38);
  });
}

const PALETTES = {
  museum:     { bg: '#0b1017', wall: '#1b2430', dado: '#2d221b', floor: 'wood', fogD: 0.045, beam: '#fde68a' },
  plane:      { bg: '#0a111d', wall: '#1f2d40', dado: '#0f172a', floor: 'carpet', fogD: 0.052, beam: '#93c5fd' },
  vault:      { bg: '#090d14', wall: '#1e293b', dado: '#334155', floor: 'granite', fogD: 0.048, beam: '#fbbf24' },
  prison:     { bg: '#0c1014', wall: '#334155', dado: '#1e293b', floor: 'concrete', fogD: 0.055, beam: '#fde68a' },
  desk:       { bg: '#0f0e0c', wall: '#2b2118', dado: '#1c150f', floor: 'wood', fogD: 0.046, beam: '#86efac' },
  lighthouse: { bg: '#071018', wall: '#1e2a36', dado: '#3b2b20', floor: 'wood', fogD: 0.058, beam: '#fde047' },
  command:    { bg: '#071019', wall: '#142030', dado: '#0f172a', floor: 'concrete', fogD: 0.042, beam: '#38bdf8' },
  street:     { bg: '#080b12', wall: '#1c2432', dado: '#111827', floor: 'asphalt', fogD: 0.050, beam: '#93c5fd' },
  house:      { bg: '#0c0f14', wall: '#272c35', dado: '#36271c', floor: 'wood', fogD: 0.048, beam: '#fef08a' },
  rescue:     { bg: '#0d0c0b', wall: '#2a241f', dado: '#1f1a15', floor: 'concrete', fogD: 0.052, beam: '#fb923c' },
};

export function buildWorld(scene, worldName = 'museum') {
  const pal = PALETTES[worldName] || PALETTES.museum;
  scene.background = new THREE.Color(pal.bg);
  scene.fog = new THREE.FogExp2(pal.bg, pal.fogD);

  const floorTex = pal.floor === 'wood' ? parquetTex() : concreteTex(pal.floor === 'carpet' ? '#1e293b' : (pal.floor === 'asphalt' ? '#1a202c' : '#2a3340'));
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(5, 5);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), pbr('#ffffff', { map: floorTex, roughness: pal.floor === 'wood' ? 0.34 : 0.78 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const wallT = concreteTex(pal.wall); wallT.wrapS = wallT.wrapT = THREE.RepeatWrapping; wallT.repeat.set(4, 2);
  const wallMat = pbr('#ffffff', { map: wallT, roughness: 0.86 });
  const dadoMat = pbr(pal.dado, { roughness: 0.56 });
  const brass = pbr('#cfa13a', { roughness: 0.22, metalness: 0.92 });
  const steel = pbr('#94a3b8', { roughness: 0.26, metalness: 0.88 });

  const makeWall = (w, h, x, z, ry) => {
    const g = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.25), wallMat); panel.position.y = h / 2; panel.receiveShadow = true;
    const dado = new THREE.Mesh(new THREE.BoxGeometry(w, 1.05, 0.32), dadoMat); dado.position.y = 0.52;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.38), worldName === 'vault' || worldName === 'prison' ? steel : brass); rail.position.y = 1.06;
    g.add(panel, dado, rail); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  };
  makeWall(16, 6.2, 0, -6.5, 0);
  makeWall(16, 6.2, -6.5, 0, Math.PI / 2);
  makeWall(16, 6.2, 6.5, 0, -Math.PI / 2);
  makeWall(16, 6.2, 0, 7.5, Math.PI);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), pbr('#0c1016', { roughness: 0.92 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = 6.2; scene.add(ceil);

  // World-specific architectural landmarks
  if (worldName === 'museum') {
    const velvet = pbr('#7f1d1d', { roughness: 0.86 });
    for (const px of [-2.4, 0, 2.4]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.05, 14), brass); b.position.set(px, 0.025, -4.6);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.92, 10), brass); p.position.set(px, 0.48, -4.6);
      const k = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), brass); k.position.set(px, 0.94, -4.6);
      scene.add(b, p, k);
    }
    for (const cx of [-1.2, 1.2]) {
      const c = new THREE.CatmullRomCurve3([new THREE.Vector3(cx - 1.2, 0.88, -4.6), new THREE.Vector3(cx, 0.68, -4.6), new THREE.Vector3(cx + 1.2, 0.88, -4.6)]);
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.024, 8, false), velvet));
    }
  } else if (worldName === 'plane') {
    const seatMat = pbr('#1e3a8a', { roughness: 0.65 });
    const headCover = pbr('#e2e8f0', { roughness: 0.8 });
    for (const sx of [-3.1, 3.1]) {
      for (const sz of [-3.6, -1.6, 0.6, 2.6]) {
        const seat = new THREE.Mesh(new RoundedBoxGeometry(1.1, 1.25, 0.68, 3, 0.08), seatMat);
        seat.position.set(sx, 0.82, sz); scene.add(seat);
        const cap = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.24, 0.14, 2, 0.04), headCover);
        cap.position.set(sx, 1.32, sz + 0.30); scene.add(cap);
      }
    }
    // Overhead curved fuselage ribs (keeps side artwork walls 100% open & unobstructed)
    const ribMat = pbr('#475569', { roughness: 0.42, metalness: 0.55 });
    for (const rz of [-4.2, -2.1, 0.0, 2.1, 4.2]) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(6.35, 0.11, 8, 40, Math.PI), ribMat);
      rib.position.set(0, 4.58, rz);
      rib.scale.set(1, 0.24, 1);
      scene.add(rib);
    }
  } else if (worldName === 'vault') {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 0.36, 32), steel);
    disc.rotation.x = Math.PI / 2; disc.position.set(0, 2.45, -6.15);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.08, 10, 24), brass);
    wheel.position.set(0, 2.45, -5.88);
    scene.add(disc, wheel);
  } else if (worldName === 'prison') {
    const barMat = pbr('#1e293b', { roughness: 0.32, metalness: 0.88 });
    for (let bx = -4.8; bx <= 4.8; bx += 0.68) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 5.6, 8), barMat);
      bar.position.set(bx, 2.8, -4.7); scene.add(bar);
    }
  } else if (worldName === 'desk') {
    // Suspended green banker's pendant lamp above pedestal (never collides with glass vitrine)
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.42, 0.24, 18), pbr('#15803d', { emissive: '#22c55e', emissiveIntensity: 0.45, roughness: 0.25 }));
    shade.position.set(0, 2.65, 0);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 3.55, 8), brass);
    cord.position.set(0, 4.45, 0);
    scene.add(shade, cord);
  } else if (worldName === 'lighthouse') {
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.9, 16), pbr('#fde047', { emissive: '#facc15', emissiveIntensity: 1.4, roughness: 0.15 }));
    lantern.position.set(0, 4.9, -4.4);
    scene.add(lantern);
  } else if (worldName === 'command') {
    const strip = pbr('#38bdf8', { emissive: '#0284c7', emissiveIntensity: 1.3, roughness: 0.2 });
    for (const lx of [-3.4, 0, 3.4]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.14), strip);
      bar.position.set(lx, 5.75, -2.5);
      scene.add(bar);
    }
    const consoleRail = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.72, 0.55), pbr('#0f172a', { roughness: 0.45, metalness: 0.65 }));
    consoleRail.position.set(0, 0.36, -4.9);
    scene.add(consoleRail);
  } else if (worldName === 'street') {
    const yellow = pbr('#facc15', { roughness: 0.7 });
    for (let dz = -5.0; dz <= 4.5; dz += 1.6) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.75), yellow);
      dash.rotation.x = -Math.PI / 2; dash.position.set(0, 0.01, dz);
      scene.add(dash);
    }
    const tapeMat = pbr('#f59e0b', { roughness: 0.6 });
    for (const px of [-2.8, 2.8]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.05, 8), steel);
      post.position.set(px, 0.52, -4.4); scene.add(post);
    }
    const tape = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 0.02), tapeMat);
    tape.position.set(0, 0.92, -4.4); scene.add(tape);
  } else if (worldName === 'house') {
    const frame = pbr('#3f2c1f', { roughness: 0.6 });
    const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 0.34), frame); jambL.position.set(-2.35, 1.8, -4.4);
    const jambR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 0.34), frame); jambR.position.set(2.35, 1.8, -4.4);
    const header = new THREE.Mesh(new THREE.BoxGeometry(4.92, 0.24, 0.34), frame); header.position.set(0, 3.6, -4.4);
    scene.add(jambL, jambR, header);
  } else if (worldName === 'rescue') {
    // Yellow steel gantry truss + emergency orange beacon lights (mining / cave rescue bay)
    const truss = pbr('#d97706', { roughness: 0.42, metalness: 0.62 });
    const beacon = pbr('#fb923c', { emissive: '#ea580c', emissiveIntensity: 1.5, roughness: 0.2 });
    for (const tx of [-3.6, 3.6]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 5.4, 0.22), truss);
      leg.position.set(tx, 2.7, -4.6); scene.add(leg);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), beacon);
      lamp.position.set(tx, 5.05, -4.3); scene.add(lamp);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.24, 0.24), truss);
    beam.position.set(0, 5.3, -4.6); scene.add(beam);
  }

  // Framed real public-domain Wikimedia artwork panels
  const artMeshes = {};
  let leftBacking = null;
  let sliceLine = null;
  const frameMat = worldName === 'vault' || worldName === 'prison' ? steel : brass;
  function makeFramed(id, w, h, x, y, z, ry) {
    const g = new THREE.Group();
    const outer = new THREE.Mesh(new RoundedBoxGeometry(w + 0.38, h + 0.38, 0.14, 3, 0.026), frameMat);
    outer.castShadow = true;
    if (id === 'left_art') {
      leftBacking = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pbr('#ffffff', { map: stretcherBackingTex(), roughness: 0.85 }));
      leftBacking.position.z = 0.072;
      g.add(leftBacking);
      sliceLine = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.96, 0.045), pbr('#fde047', { emissive: '#fde047', emissiveIntensity: 2.2, transparent: true, opacity: 0 }));
      sliceLine.position.set(0, h * 0.42, 0.095);
      g.add(sliceLine);
    }
    const inner = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pbr('#1e293b', { roughness: 0.52, transparent: id === 'left_art', opacity: 1 }));
    inner.position.z = 0.082;
    g.add(outer, inner);
    g.position.set(x, y, z); g.rotation.y = ry;
    scene.add(g);
    artMeshes[id] = inner;
  }
  const backY = worldName === 'vault' ? 4.35 : 2.95;
  makeFramed('hero_art', 3.4, 2.3, 0, backY, -6.32, 0);
  makeFramed('left_art', 2.4, 2.9, -6.32, 2.95, 0, Math.PI / 2);
  makeFramed('right_art', 2.4, 2.7, 6.32, 2.95, 0, -Math.PI / 2);

  // Volumetric spotlights + drifting dust motes
  scene.add(new THREE.HemisphereLight('#93c5fd', '#2d1c12', 0.36));
  const keySpot = new THREE.SpotLight('#ffe4b8', 38, 18, Math.PI / 5.0, 0.55, 1.4);
  keySpot.position.set(0, 5.7, 2.2); keySpot.castShadow = true;
  keySpot.shadow.mapSize.set(1024, 1024); keySpot.shadow.bias = -0.0005;
  scene.add(keySpot, keySpot.target);

  const addVolBeam = (x, z, tx, ty, tz, col = pal.beam, op = 0.065) => {
    const start = new THREE.Vector3(x, 5.85, z), end = new THREE.Vector3(tx, ty, tz), dir = end.clone().sub(start);
    const len = dir.length();
    const pivot = new THREE.Group();
    pivot.position.copy(start);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(1.5, len, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    cone.position.set(0, -len / 2, 0);
    pivot.add(cone);
    pivot.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
    scene.add(pivot);
    const sp = new THREE.SpotLight(col, 18, 14, Math.PI / 6, 0.65, 1.5);
    sp.position.copy(start); sp.target.position.copy(end); scene.add(sp, sp.target);
    return pivot;
  };
  addVolBeam(0, -3.5, 0, 2.6, -6.2);
  addVolBeam(-3.6, 0, -6.2, 2.6, 0);
  addVolBeam(3.6, 0, 6.2, 2.6, 0);
  const sweepCone = addVolBeam(0.6, 2.1, 0, 1.15, 0, '#fff3d6', 0.065);

  // Deterministic PRNG scatter (avoids visible diagonal grid rows)
  let seed = 1337;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const dustN = 200;
  const dustPos = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) {
    dustPos[i * 3] = rnd() * 11 - 5.5;
    dustPos[i * 3 + 1] = rnd() * 5.1 + 0.5;
    dustPos[i * 3 + 2] = rnd() * 11 - 5.8;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: pal.beam, size: 0.026, transparent: true, opacity: 0.42, depthWrite: false }));
  scene.add(dust);

  return { artMeshes, keySpot, dust, sweepCone, leftBacking, sliceLine, heroY: backY };
}

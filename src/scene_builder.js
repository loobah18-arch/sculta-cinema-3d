import * as THREE from 'three';

// Draws any AI recipe made of raw shapes: no fixed scene names, no per-story code.

const mat = (s) => new THREE.MeshStandardMaterial({
  color: s.color, roughness: s.glass ? 0.08 : 0.82,
  metalness: s.metal || 0.02,
  transparent: !!s.glass, opacity: s.glass ? 0.18 : 1,
  side: s.glass || s.type === 'plane' ? THREE.DoubleSide : THREE.FrontSide,
  depthWrite: !s.glass,
});

let current = null, rig = [], lights = [], ambient = [];

function disposeGroup(g) {
  g.traverse((o) => {
    o.geometry?.dispose?.();
    const m = o.material;
    if (Array.isArray(m)) m.forEach((x) => x?.dispose?.());
    else m?.dispose?.();
  });
}

function geometryFor(s) {
  const z = s.size || [1, 1, 1];
  switch (s.type) {
    case 'cylinder': return new THREE.CylinderGeometry(Math.abs(z[0] || 0.5), Math.abs(z[0] || 0.5), Math.abs(z[1] || 2), 18, 1, true);
    case 'sphere': return new THREE.SphereGeometry(Math.abs(z[0] || 0.5), 14, 10);
    case 'plane': return new THREE.PlaneGeometry(Math.abs(z[0] || 4), Math.abs(z[2] || 4));
    case 'cone': return new THREE.ConeGeometry(Math.abs(z[0] || 1), Math.abs(z[1] || 2), 14);
    default: return new THREE.BoxGeometry(Math.abs(z[0] || 1), Math.abs(z[1] || 1), Math.abs(z[2] || 1));
  }
}

function humanFigure(g, x, z, hue, action) {
  const h = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: '#c98f68', roughness: 0.9 });
  const cloth = new THREE.MeshStandardMaterial({ color: hue, roughness: 0.85 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.55, 4, 8), cloth);
  torso.position.y = 1.12; torso.castShadow = true; h.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), skin);
  head.position.y = 1.62; head.castShadow = true; h.add(head);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.5, 3, 6), new THREE.MeshStandardMaterial({ color: '#2c3542' }));
    leg.position.set(sx * 0.11, 0.42, 0); leg.castShadow = true; h.add(leg);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.45, 3, 6), cloth);
    arm.position.set(sx * 0.27, 1.12, 0); arm.rotation.z = sx * 0.12; h.add(arm);
  }
  h.position.set(x, 0, z);
  h.scale.setScalar(1.25);
  h.userData = { action, phase: (x * 7 + z * 13) % 6 };
  g.add(h); rig.push(h);
}

function placeCrowd(g, a) {
  const n = Math.max(0, Math.min(14, a.count || 0));
  const hues = ['#4a4f57', '#6b6257', '#3f4b57', '#7a6a4f', '#4a5a52'];
  for (let i = 0; i < n; i++) {
    const cols = Math.min(7, Math.ceil(Math.sqrt(n * 1.6)));
    const x = (a.pos?.[0] || 0) + (i % cols - (cols - 1) / 2) * 0.62;
    const z = Math.min(-1.4, (a.pos?.[1] || -1)) - Math.floor(i / cols) * 0.68;
    humanFigure(g, x, z, hues[i % hues.length], a.action);
  }
}

export function cameraFor(recipe) {
  const c = recipe?.camera || {};
  const arr = (v, d) => (Array.isArray(v) && v.length >= 3 ? v : d);
  return {
    p: arr(c.pos, [0, 2.4, 6.2]),
    tar: arr(c.target, [0, 1.2, -1]),
    fov: Number(c.fov) || 46,
  };
}

// Seeded grain texture so rerenders are identical and materials read as real
// surfaces instead of flat colors. Cheap: one 128px canvas per material.
function grainTex(base, amp = 16, seed = 1) {
  const size = 128;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, size, size);
  const img = x.getImageData(0, 0, size, size), d = img.data;
  let s = seed >>> 0;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * amp;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Procedural Earth-like map for space beats (no image asset, no network).
function planetTex(seed = 42) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#16456b'; x.fillRect(0, 0, 256, 128);
  let s = seed >>> 0;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 42; i++) {
    x.fillStyle = i % 3 ? '#3f6b3a' : '#7a6a45';
    x.beginPath();
    x.ellipse(rnd() * 256, rnd() * 128, 6 + rnd() * 22, 4 + rnd() * 12, rnd() * 3, 0, Math.PI * 2);
    x.fill();
  }
  for (let i = 0; i < 10; i++) {
    x.fillStyle = 'rgba(235,242,247,0.32)';
    x.beginPath();
    x.ellipse(rnd() * 256, 20 + rnd() * 88, 10 + rnd() * 20, 3 + rnd() * 5, rnd(), 0, Math.PI * 2);
    x.fill();
  }
  x.fillStyle = '#dfe9ef';
  x.fillRect(0, 0, 256, 8); x.fillRect(0, 120, 256, 8);
  return new THREE.CanvasTexture(c);
}

// Build a real environment from the beat description (underground/camp/rig).
function buildEnvironment(g, recipe) {
  const note = String(recipe.note || '').toLowerCase();
  const isSpace = /space|earth|planet|orbit|gravity|moon|sun\b|star|universe|asteroid|galaxy|cosmic|astronaut/.test(note);
  const isMine = /mine|tunnel|shaft|underground|cave|rock|ore|drill|rescue|refuge/.test(note);
  const isCamp = /camp|tent|famil|surface|desert|wait/.test(note);
  const wallTex = grainTex('#3a2e24', 22, 7); wallTex.repeat.set(3, 2);
  const timberTex = grainTex('#7a5230', 16, 11); timberTex.repeat.set(1, 3);
  const wall = new THREE.MeshStandardMaterial({ color: '#ffffff', map: wallTex, roughness: 0.92 });
  const timber = new THREE.MeshStandardMaterial({ color: '#ffffff', map: timberTex, roughness: 0.85 });
  const steel = new THREE.MeshStandardMaterial({ color: '#6b7785', roughness: 0.35, metalness: 0.8 });

  if (isSpace) {
    // Space / what-if world: planet, starfield, dark deck. Matches the
    // "what happens when one thing changes" science-explainer style.
    const deck = new THREE.Mesh(new THREE.CircleGeometry(9, 48),
      new THREE.MeshStandardMaterial({ color: '#10161f', roughness: 0.9, metalness: 0.2 }));
    deck.rotation.x = -Math.PI / 2; deck.position.y = -0.5; g.add(deck);
    const pos = new Float32Array(300 * 3);
    let sp = 77;
    const srnd = () => ((sp = (sp * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 300; i++) {
      pos[i * 3] = (srnd() - 0.5) * 44;
      pos[i * 3 + 1] = srnd() * 20 - 2;
      pos[i * 3 + 2] = -10 - srnd() * 18;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#cfd8e3', size: 0.06, transparent: true, opacity: 0.9, fog: false }));
    g.add(stars); ambient.push({ type: 'twinkle', obj: stars, phase: 0.4 });
    const earth = new THREE.Mesh(new THREE.SphereGeometry(3, 32, 24),
      new THREE.MeshStandardMaterial({ map: planetTex(), roughness: 0.9, metalness: 0.02 }));
    earth.position.set(2.8, 2.0, -13); earth.rotation.z = 0.35; g.add(earth);
    ambient.push({ type: 'spin', obj: earth, speed: 0.05 });
    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 16),
      new THREE.MeshStandardMaterial({ map: grainTex('#8a8f96', 26, 3), roughness: 0.95 }));
    moon.position.set(-4.2, 3.4, -9); g.add(moon);
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(3.14, 32, 24),
      new THREE.MeshBasicMaterial({ color: '#4d9be0', transparent: true, opacity: 0.14, side: THREE.BackSide }));
    atmo.position.copy(earth.position); g.add(atmo);
    const sun = new THREE.DirectionalLight('#fff4d8', 1.2);
    sun.position.set(-6, 6, -6); g.add(sun); lights.push(sun);
  } else if (isMine) {
    // Receding timber supports + rails give real depth.
    for (let i = 0; i < 8; i++) {
      const z = -5 - i * 1.4;
      const span = 3.4 - i * 0.24;
      const h = 4.4 - i * 0.3;
      const post = (x) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, 0.16), timber);
        m.position.set(x, h / 2, z); m.castShadow = true; m.receiveShadow = true; g.add(m);
      };
      post(-span); post(span);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(span * 2, 0.18, 0.18), timber);
      beam.position.set(0, h, z); beam.castShadow = true; g.add(beam);
    }
    for (const sx of [-0.7, 0.7]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 20), steel);
      rail.rotation.x = Math.PI / 2; rail.position.set(sx, 0.05, -6); g.add(rail);
    }
    for (let i = 0; i < 12; i++) {
      const sleeper = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 0.14), timber);
      sleeper.position.set(0, 0.02, -i * 0.9); g.add(sleeper);
    }
    const back = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), wall);
    back.position.set(0, 3, -11); g.add(back);
    const lamp = new THREE.PointLight('#ffcf8f', 30, 14);
    lamp.position.set(-3, 3, -3); g.add(lamp); lights.push(lamp);
    ambient.push({ type: 'flicker', obj: lamp, base: 30, phase: 1.3 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8),
      new THREE.MeshBasicMaterial({ color: '#ffe6b0' }));
    bulb.position.copy(lamp.position); g.add(bulb);

    // Set dressing: rubble, crates, a ladder, drifting dust.
    let s = 5; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 14; i++) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08 + rnd() * 0.2, 0), wall);
      rock.position.set((rnd() - 0.5) * 7, 0.05, -4 - rnd() * 8);
      rock.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      rock.castShadow = true; g.add(rock);
    }
    for (let i = 0; i < 2; i++) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), timber);
      crate.position.set(-2.6 + i * 0.85, 0.35, -4.2 - i * 0.4);
      crate.rotation.y = rnd(); crate.castShadow = true; g.add(crate);
    }
    for (const sx of [-3.6, -3.32]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.2), timber);
      rail.position.set(sx, 1.5, -4.6); rail.rotation.x = 0.12; g.add(rail);
    }
    for (let i = 0; i < 6; i++) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.28), timber);
      rung.rotation.z = Math.PI / 2; rung.position.set(-3.46, 0.3 + i * 0.5, -4.6 + i * 0.06); g.add(rung);
    }
    const dustN = 140, dp = new Float32Array(dustN * 3);
    for (let i = 0; i < dustN; i++) { dp[i * 3] = (rnd() - 0.5) * 8; dp[i * 3 + 1] = rnd() * 3.5; dp[i * 3 + 2] = -3 - rnd() * 9; }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: '#ffd9a0', size: 0.02, transparent: true, opacity: 0.5, depthWrite: false }));
    g.add(dust); ambient.push({ type: 'dust', obj: dust, phase: 0.7 });
  } else if (isCamp) {
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(30, 30),
      new THREE.MeshStandardMaterial({ color: '#b99a6b', roughness: 1 }));
    sand.rotation.x = -Math.PI / 2; sand.position.y = -0.5; g.add(sand);
    for (let i = 0; i < 5; i++) {
      const tent = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2, 4),
        new THREE.MeshStandardMaterial({ color: '#c2a679', roughness: 0.9 }));
      tent.position.set((i - 2) * 2.6, 0.6, -6 - (i % 2) * 1.2); g.add(tent);
    }
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.7, 8),
      new THREE.MeshBasicMaterial({ color: '#ff9a3c' }));
    fire.position.set(0.6, 0.1, -3.6); g.add(fire);
    const fl = new THREE.PointLight('#ff9a3c', 12, 8); fl.position.set(0.6, 0.6, -3.6);
    g.add(fl); lights.push(fl); ambient.push({ type: 'flame', obj: fire, light: fl, phase: 0.2 });
    const truck = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#8a8f4a', roughness: 0.7 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 0.9), bodyMat);
    body.position.y = 0.55; truck.add(body);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.85),
      new THREE.MeshStandardMaterial({ color: '#6b7040', roughness: 0.7 }));
    cab.position.set(0.85, 0.95, 0); truck.add(cab);
    for (const [wx, wz] of [[-0.8, 0.45], [0.8, 0.45], [-0.8, -0.45], [0.8, -0.45]]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 14),
        new THREE.MeshStandardMaterial({ color: '#1e232a', roughness: 0.9 }));
      wheel.rotation.x = Math.PI / 2; wheel.position.set(wx, 0.22, wz); truck.add(wheel);
    }
    truck.position.set(-4, 0, -8); truck.rotation.y = 0.4; g.add(truck);
  } else if (/museum|gallery|painting|art|portrait|frame/.test(note)) {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ color: '#3a332a', roughness: 0.5, metalness: 0.1 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.5; g.add(floor);
    for (let i = 0; i < 4; i++) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.9, 0.08),
        new THREE.MeshStandardMaterial({ color: i % 2 ? '#b8903a' : '#8a6a2f', roughness: 0.3, metalness: 0.7 }));
      frame.position.set(-4.5 + i * 3, 2.4, -7); g.add(frame);
      const canvas = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.6),
        new THREE.MeshStandardMaterial({ color: ['#6b4a3a', '#3a5a6b', '#5a5a3a', '#4a3a5a'][i], roughness: 0.9 }));
      canvas.position.set(-4.5 + i * 3, 2.4, -6.94); g.add(canvas);
    }
    const spot = new THREE.SpotLight('#fff0d0', 30, 18, Math.PI / 5, 0.5, 1);
    spot.position.set(0, 6, -3); spot.target.position.set(0, 2, -7); g.add(spot, spot.target); lights.push(spot);
    const wood = new THREE.MeshStandardMaterial({ color: '#4a3526', roughness: 0.6 });
    const bench = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.5), wood);
    seat.position.y = 0.45; bench.add(seat);
    for (const sx of [-0.75, 0.75]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.45), wood);
      leg.position.set(sx, 0.22, 0); bench.add(leg);
    }
    bench.position.set(0, 0, -3.4); g.add(bench);
    const brass = new THREE.MeshStandardMaterial({ color: '#b8903a', metalness: 0.8, roughness: 0.3 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: '#8a2a2a', roughness: 0.8 });
    for (let i = 0; i < 4; i++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9), brass);
      post.position.set(-3.6 + i * 1.6, 0.45, -4.2); g.add(post);
      if (i) {
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.6), ropeMat);
        rope.rotation.z = Math.PI / 2; rope.position.set(-3.6 + i * 1.6 - 0.8, 0.72, -4.2); g.add(rope);
      }
    }
  } else {
    // Generic interior: floor + wall with soft panels (any other topic).
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ color: '#2f3339', roughness: 0.85 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.5; g.add(floor);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(24, 10),
      new THREE.MeshStandardMaterial({ color: '#2a3138', roughness: 0.9 }));
    wall.position.set(0, 3.5, -9); g.add(wall);
    const deskWood = new THREE.MeshStandardMaterial({ color: '#5a4632', roughness: 0.6 });
    const desk = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.7), deskWood);
    top.position.y = 0.8; desk.add(top);
    for (const [dx, dz] of [[-0.7, 0.28], [0.7, 0.28], [-0.7, -0.28], [0.7, -0.28]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.06), deskWood);
      leg.position.set(dx, 0.4, dz); desk.add(leg);
    }
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.04),
      new THREE.MeshStandardMaterial({ color: '#0f2430', emissive: '#2a7f9e', emissiveIntensity: 0.7 }));
    screen.position.set(0, 1.05, -0.15); desk.add(screen);
    desk.position.set(-2.8, 0, -4.5); desk.rotation.y = 0.4; g.add(desk);
  }
}

export function buildScene(scene, recipe) {
  if (current) { scene.remove(current); disposeGroup(current); }
  for (const l of lights) scene.remove(l);
  current = null; rig = []; lights = []; ambient = [];

  const g = new THREE.Group();
  scene.add(g); current = g;
  scene.background = new THREE.Color(recipe.fog || '#0a0f16');
  scene.fog = new THREE.FogExp2(recipe.fog || '#0a0f16', 0.042);

  for (const s of (recipe.shapes || [])) {
    // Only keep small prop-like shapes. Large flat planes/boxes become ugly
    // panels behind the people — buildEnvironment draws a proper world instead.
    const size = (s.size || [1, 1, 1]).map((n) => Math.abs(Number(n) || 1));
    const big = Math.max(...size);
    // Skip glass/dust orbs and large planes — they read as floating junk.
    if (big > 2.2 || s.type === 'plane' || s.type === 'sphere' || s.glass) continue;
    // Skip near-white thin panels: they read as blank floating screens.
    let hex = String(s.color || '').replace('#', '');
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
    if (hex.length === 6) {
      const [rr, gg, bb] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
      if (rr > 225 && gg > 225 && bb > 225) continue;
    }
    const capped = { ...s, size: size.map((n) => Math.min(1.4, n)) };
    const p = Array.isArray(s.pos) ? [...s.pos] : [0, 0, -5];
    p[2] = Math.min(-3.5, Number(p[2]) || -4);
    const m = new THREE.Mesh(geometryFor(capped), mat(capped));
    m.position.set(p[0], p[1], p[2]);
    m.rotation.set(...(s.rot || [0, 0, 0]));
    m.castShadow = !s.glass; m.receiveShadow = true;
    g.add(m);
  }
  for (const l of (recipe.lights || [])) {
    const light = new THREE.PointLight(l.color || '#ffe4b8', l.intensity || 18, 16);
    light.position.set(...(l.pos || [0, 4, 2]));
    g.add(light); lights.push(light);
  }
  for (const a of (recipe.actors || [])) placeCrowd(g, a);
  buildEnvironment(g, recipe);

  const hemi = new THREE.HemisphereLight('#cfe2ff', '#2a1f18', 1.1);
  scene.add(hemi); lights.push(hemi);
  const key = new THREE.SpotLight('#fff0d0', 42, 24, Math.PI / 3.4, 0.55, 1.2);
  key.position.set(2.5, 5.6, 5); key.target.position.set(0, 1.4, 0);
  const fill = new THREE.DirectionalLight('#ffd9a8', 0.7);
  fill.position.set(-3, 2.5, 5); scene.add(fill); lights.push(fill);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  scene.add(key, key.target); lights.push(key, key.target);

  return cameraFor(recipe);
}

export function animateScene(t) {
  for (const h of rig) {
    const { action, phase } = h.userData;
    const w = Math.sin(t * 2.2 + phase);
    if (action === 'walk' || action === 'enter') {
      h.rotation.y = Math.sin(t * 1.2 + phase) * 0.22;
      h.position.y = Math.abs(w) * 0.04;
    } else if (action === 'trapped') {
      h.position.y = Math.sin(t * 1.1 + phase) * 0.025;
      h.rotation.z = w * 0.04;
    } else if (action === 'wave') {
      h.rotation.z = w * 0.08;
    }
  }
  for (const a of ambient) {
    if (a.type === 'flicker') a.obj.intensity = a.base * (0.8 + 0.2 * Math.sin(t * 7.3 + a.phase) * Math.sin(t * 2.1));
    else if (a.type === 'spin') a.obj.rotation.y = t * a.speed;
    else if (a.type === 'dust') { a.obj.position.y = Math.sin(t * 0.35 + a.phase) * 0.18; a.obj.rotation.y = t * 0.02; }
    else if (a.type === 'twinkle') a.obj.material.opacity = 0.65 + 0.25 * Math.sin(t * 0.9 + a.phase);
    else if (a.type === 'flame') { a.obj.scale.y = 0.85 + 0.15 * Math.sin(t * 9 + a.phase); a.light.intensity = 10 + 2.5 * Math.sin(t * 11 + a.phase); }
  }
}

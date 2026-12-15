// Narration -> a list of raw 3D shapes. No fixed scene types: the AI describes
// walls, floors, tunnels, vehicles, lights and people with sizes/positions, so
// any future topic can be drawn. Bad output falls back to the archive photo.

export const SHAPE_TYPES = ['box', 'cylinder', 'sphere', 'plane', 'cone'];
export const ACTIONS = ['idle', 'walk', 'talk', 'sit', 'wave', 'work', 'trapped', 'enter'];
export const AVATARS = ['police_male', 'police_female', 'security_male', 'construction_male', 'construction_female', 'business_male', 'business_female', 'adult_female'];
const pick = (v, allowed, fallback) => (allowed.includes(v) ? v : fallback);
const num = (v, fallback, lo = -30, hi = 30) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fallback;
};
const hex = (v, fallback) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : fallback);

export function normalizeRecipe(raw, index = 0) {
  const r = raw && typeof raw === 'object' ? raw : {};
  // AI shapes are a BACKDROP only; people stay in the clear foreground.
  const shapes = Array.isArray(r.shapes) ? r.shapes.slice(0, 24).map((s) => {
    const type = pick(s?.type, SHAPE_TYPES, 'box');
    const cap = (type === 'box' || type === 'plane') ? 8 : 3;
    const size = Array.isArray(s?.size) ? s.size.slice(0, 3).map((n) => num(n, 1, 0.02, cap)) : [1, 1, 1];
    const px = Array.isArray(s?.pos) ? num(s.pos[0], 0, -8, 8) : 0;
    const py = Array.isArray(s?.pos) ? num(s.pos[1], 1, -1, 6) : 1;
    const pz = Array.isArray(s?.pos) ? Math.min(-2, num(s.pos[2], -4, -10, 8)) : -4;
    return {
      type, size, pos: [px, py, pz],
      rot: Array.isArray(s?.rot) ? s.rot.slice(0, 3).map((n) => num(n, 0, -6, 6)) : [0, 0, 0],
      color: hex(s?.color, '#6b7280'), metal: num(s?.metal, 0.05, 0, 1), glass: !!s?.glass,
    };
  }) : [];
  const lights = Array.isArray(r.lights) ? r.lights.slice(0, 4).map((l) => ({
    pos: [num(l?.pos?.[0], 0, -8, 8), num(l?.pos?.[1], 4, 1, 7), Math.min(-1, num(l?.pos?.[2], -2, -8, 6))],
    color: hex(l?.color, '#ffe4b8'), intensity: num(l?.intensity, 18, 0, 60),
  })) : [];
  const actors = Array.isArray(r.actors) ? r.actors.slice(0, 3).map((a) => ({
    avatar: pick(a?.avatar, AVATARS, 'security_male'),
    count: Math.max(0, Math.min(40, Math.floor(num(a?.count, 2, 0, 40)))),
    action: pick(a?.action, ACTIONS, 'idle'),
    pos: [num(a?.pos?.[0], 0, -4, 4), num(a?.pos?.[1], 0, -1.5, 0.5)],
  })) : [];
  const fov = num(r.camera?.fov, 46, 36, 54);
  const rawCuts = Array.isArray(r.cuts) ? r.cuts.slice(0, 4) : [];
  const cuts = rawCuts.map((c, i) => {
    const sub = normalizeRecipe({ ...(c || {}), cuts: [] }, index);
    return { ...sub, at: num(c?.at, (i + 1) / (rawCuts.length + 1), 0, 1) };
  });
  return {
    beat: index,
    note: String(r.note || '').slice(0, 140),
    shapes, lights, actors, cuts,
    camera: { pos: [0, 2.5, 6.4], target: [0, 1.2, -1], fov },
    fog: hex(r.fog, '#0a0f16'),
    usePhoto: false,
  };
}

export const photoFallback = (index = 0) => ({
  beat: index, note: 'archive photo fallback', shapes: [], lights: [], actors: [], cuts: [],
  camera: { pos: [0, 2.4, 6.2], target: [0, 1.2, -1], fov: 46 }, fog: '#0a0f16', usePhoto: true,
});

function extractJson(text = '') {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(text.slice(start, end + 1)); } catch { return null; }
}

async function callGroq(prompt, apiKey) {
  for (const model of ['llama-3.3-70b-versatile', 'openai/gpt-oss-120b', 'llama-3.1-8b-instant']) {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.35,
          max_tokens: 6000,
          response_format: { type: 'json_object' },
        }),
        signal: AbortSignal.timeout(60000),
      });
      if (!res.ok) continue;
      const txt = (await res.json())?.choices?.[0]?.message?.content || '';
      return extractJson(txt);
    } catch {}
  }
  return null;
}

export async function generateSceneRecipes(shots = [], apiKey = '', { batchSize = 6 } = {}) {
  const out = shots.map((_, i) => photoFallback(i));
  if (!apiKey || !shots.length) return out;

  for (let start = 0; start < shots.length; start += batchSize) {
    const list = shots.slice(start, start + batchSize).map((s, j) => ({ beat: start + j, line: String(s.line || '').slice(0, 500) }));
    const prompt = `You storyboard a documentary by describing SIMPLE 3D SHAPES, not named scenes. For each numbered narration beat, list shapes that SHOW exactly what the words say (e.g. "man enters shaft" -> a tall cylinder shaft with a ladder, a person at its top; "33 men trapped" -> a low chamber with 33 people grouped inside). Return ONLY JSON: {"scenes":[{"beat":N,"note":"short visual description","shapes":[{"type":"box|cylinder|sphere|plane|cone","size":[w,h,d] or [radius,length,0],"pos":[x,y,z],"rot":[rx,ry,rz],"color":"#rrggbb","metal":0-1,"glass":false}],"lights":[{"pos":[x,y,z],"color":"#rrggbb","intensity":10-30}],"actors":[{"avatar":"one of ${AVATARS.join('/')}","count":integer,"action":"one of ${ACTIONS.join('/')}","pos":[x,z]}],"camera":{"pos":[x,y,z],"target":[x,y,z],"fov":46},"fog":"#rrggbb"}]}. If one beat describes TWO different actions, add a "cuts" array of sub-scenes, each with its own shapes/actors/camera and an "at" fraction (0-1) where it starts. Use exact enum strings. Ground at y=0, camera at positive z. Only facts from the beat, no graphic violence. Keep 4-14 shapes per scene. Beats:\n${JSON.stringify(list)}`;
    const parsed = await callGroq(prompt, apiKey);
    const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.scenes) ? parsed.scenes : []);
    for (const item of arr) {
      const i = Number(item?.beat);
      if (Number.isInteger(i) && i >= start && i < Math.min(shots.length, start + batchSize)) {
        const r = normalizeRecipe(item, i);
        if (r.shapes.length || r.actors.length) out[i] = r;
      }
    }
  }
  const made = out.filter((r) => !r.usePhoto).length;
  console.log(`[recipes] ${made}/${shots.length} beats have generated 3D scenes; ${shots.length - made} use archive photos`);
  return out;
}

import { CASES, pickCase } from './cases.mjs';

const VALID_WORLDS = ['museum', 'plane', 'vault', 'prison', 'desk', 'lighthouse'];
const VALID_CAMS = ['establish', 'prop_left', 'prop_right', 'prop_back', 'left_art', 'left_slice', 'right_art', 'hero_art', 'orbit', 'pullback'];
const VALID_SFX = ['boom', 'clink', 'tape', 'slice', 'buzz', 'tick'];
const WORLD_PROPS = {
  museum: ['badge', 'handcuffs', 'tape_deck', 'magnifier'],
  plane: ['briefcase', 'parachute', 'ticket', 'money_stack'],
  vault: ['diamond', 'key', 'tape_deck', 'magnifier'],
  prison: ['spoon', 'key', 'handcuffs', 'flashlight'],
  desk: ['note', 'magnifier', 'badge', 'ticket'],
  lighthouse: ['note', 'key', 'flashlight', 'magnifier'],
};

function inferWorld(text = '') {
  const s = text.toLowerCase();
  if (/plane|flight|air|boeing|hijack|skyjack|parachute/.test(s)) return 'plane';
  if (/prison|alcatraz|jail|inmate|cell/.test(s)) return 'prison';
  if (/vault|diamond|bank|safe|heist|gold|robbery/.test(s)) return 'vault';
  if (/lighthouse|island|ocean|ship|sea|boat/.test(s)) return 'lighthouse';
  if (/museum|art|painting|gallery|louvre|vermeer|rembrandt/.test(s)) return 'museum';
  return 'desk';
}

function humanize(line = '') {
  return String(line || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u2010\u2011\u2012]/g, '-')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/\b(?:heart pounding|shadows swallowing|delve into|crucial|tapestry|testament|lingers|haunting)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

async function fetchWikiSummary(topic) {
  try {
    const searchUrl = 'https://en.wikipedia.org/w/api.php?' + new URLSearchParams({
      action: 'query', list: 'search', format: 'json', srsearch: topic, srlimit: '1',
    });
    const r = await fetch(searchUrl, { headers: { 'User-Agent': 'ScultaCinema3D/2.0 (https://github.com/loobah18-arch/sculta-cinema-3d)' }, signal: AbortSignal.timeout(12000) });
    const d = await r.json();
    const title = d?.query?.search?.[0]?.title;
    if (!title) return null;
    const sumRes = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, {
      headers: { 'User-Agent': 'ScultaCinema3D/2.0 (https://github.com/loobah18-arch/sculta-cinema-3d)' }, signal: AbortSignal.timeout(12000),
    });
    if (!sumRes.ok) return null;
    const s = await sumRes.json();
    return { title: s.title || topic, extract: String(s.extract || '').slice(0, 900) };
  } catch {
    return null;
  }
}

async function callGroq(prompt) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  const models = [process.env.GROQ_MODEL, 'llama-3.3-70b-versatile', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'llama-3.1-8b-instant'].filter(Boolean);
  for (const model of models) {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.72,
          max_tokens: 1800,
          response_format: { type: 'json_object' },
        }),
        signal: AbortSignal.timeout(35000),
      });
      if (!res.ok) continue;
      const data = await res.json();
      const txt = data?.choices?.[0]?.message?.content || '';
      if (txt) return JSON.parse(txt);
    } catch {}
  }
  return null;
}

/**
 * Resolves any topic into a full multi-scene documentary case JSON with real Wikimedia queries,
 * world selection, voice gender, synced SFX cues, and optional Sculta custom prop script.
 */
export async function resolveCase(topic = '1990 Midnight Museum Heist', { worldOverride = 'auto', seed = 0 } = {}) {
  const matched = pickCase(topic, seed);
  if (matched) {
    const world = VALID_WORLDS.includes(worldOverride) ? worldOverride : matched.world;
    return {
      ...matched,
      world,
      pedestalProps: world === matched.world ? matched.pedestalProps : WORLD_PROPS[world],
      voice: matched.gender === 'female' ? 'en-US-AvaNeural' : 'en-US-AndrewNeural',
      shots: matched.shots.map((s) => ({ ...s, line: humanize(s.line) })),
    };
  }

  // Brand-new arbitrary topic: fetch verified Wikipedia summary + optionally draft via Groq
  const wiki = await fetchWikiSummary(topic);
  const title = wiki?.title || String(topic).trim();
  const baseWorld = VALID_WORLDS.includes(worldOverride) ? worldOverride : inferWorld(`${title} ${wiki?.extract || ''}`);

  const prompt = `Write a tight 9-beat true-crime / history Short script for a 3D museum-diorama documentary about "${title}".
Facts (use ONLY these facts, never invent contradictions):
${wiki?.extract || title}

Rules (blader/humanizer + viral-youtube-shorts):
- Plain spoken English, 8-14 words per beat, contractions OK, zero AI cliches (no "tapestry", "crucial", "heart pounding", "shadows swallowing").
- Beat 1: immediate hook (year/place + surprising event). Beat 9: crisp factual loop-back closing.
- Return ONLY JSON:
{
  "subtitle": "2-4 WORD LOCATION/YEAR",
  "world": "${baseWorld}",
  "gender": "male|female",
  "label": "2 WORD PLAQUE",
  "photoQueries": ["query 1", "query 2", "query 3"],
  "customSculta": { "name": "short_id", "script": "optional 2-3 line Z-up Sculta script using box/cyl/bevel/mat, or empty string" },
  "shots": [
    { "line": "...", "cam": "establish|prop_left|prop_right|prop_back|left_art|left_slice|right_art|hero_art|orbit|pullback", "spot": "center|left|right|back", "sfx": "boom|clink|tape|slice|buzz|tick" }
  ]
}`;

  const ai = await callGroq(prompt);
  if (ai?.shots?.length >= 6) {
    const world = VALID_WORLDS.includes(worldOverride) ? worldOverride : (VALID_WORLDS.includes(ai.world) ? ai.world : baseWorld);
    const gender = ai.gender === 'female' ? 'female' : 'male';
    const qs = Array.isArray(ai.photoQueries) && ai.photoQueries.length >= 3 ? ai.photoQueries : [title, `${title} archive`, `${title} location`];
    return {
      id: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32),
      title,
      subtitle: String(ai.subtitle || world.toUpperCase()).slice(0, 32),
      world,
      gender,
      voice: gender === 'female' ? 'en-US-AvaNeural' : 'en-US-AndrewNeural',
      label: String(ai.label || 'EVIDENCE').slice(0, 14),
      pedestalProps: WORLD_PROPS[world],
      customSculta: ai.customSculta?.script ? ai.customSculta : null,
      photos: [
        { id: 'hero_art', file: '', query: qs[0], caption: title.slice(0, 28) },
        { id: 'left_art', file: '', query: qs[1], caption: qs[1].slice(0, 28) },
        { id: 'right_art', file: '', query: qs[2], caption: qs[2].slice(0, 28) },
      ],
      shots: ai.shots.slice(0, 11).map((s, i) => ({
        line: humanize(s.line),
        cam: VALID_CAMS.includes(s.cam) ? s.cam : VALID_CAMS[i % VALID_CAMS.length],
        spot: ['center', 'left', 'right', 'back'].includes(s.spot) ? s.spot : 'center',
        sfx: VALID_SFX.includes(s.sfx) ? s.sfx : (i === 0 ? 'boom' : 'tick'),
      })).filter((s) => s.line.length > 4),
    };
  }

  // Deterministic offline fallback from Wikipedia sentences (zero generic fluff)
  const sents = String(wiki?.extract || `${title} remains one of the strangest unsolved mysteries ever recorded.`)
    .split(/(?<=[.!?])\s+/)
    .map((x) => humanize(x))
    .filter((x) => x.length > 12);
  while (sents.length < 7) sents.push(sents[sents.length - 1] || `${title} still has unanswered questions.`);
  const fallbackShots = sents.slice(0, 9).map((line, i) => ({
    line: line.split(/\s+/).slice(0, 16).join(' '),
    cam: VALID_CAMS[i % VALID_CAMS.length],
    spot: i === 0 || i === sents.length - 1 ? 'back' : 'center',
    sfx: i === 0 ? 'boom' : VALID_SFX[i % VALID_SFX.length],
  }));
  return {
    id: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32),
    title,
    subtitle: `${baseWorld.toUpperCase()} ARCHIVE FILE`,
    world: baseWorld,
    gender: 'male',
    voice: 'en-US-AndrewNeural',
    label: 'CASE FILE',
    pedestalProps: WORLD_PROPS[baseWorld],
    photos: [
      { id: 'hero_art', file: '', query: title, caption: title.slice(0, 28) },
      { id: 'left_art', file: '', query: `${title} history`, caption: 'Archive Evidence' },
      { id: 'right_art', file: '', query: `${title} location`, caption: 'Case Location' },
    ],
    shots: fallbackShots,
  };
}

export { CASES, VALID_WORLDS, WORLD_PROPS };

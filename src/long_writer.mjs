import { getFlagshipLongCase, getFlagshipShortCase } from './flagship_rescue.mjs';

const UA = 'ScultaCinema3D/3.0 (https://github.com/loobah18-arch/sculta-cinema-3d)';
export const VALID_WORLDS = ['command', 'street', 'house', 'rescue', 'museum', 'plane', 'vault', 'prison', 'desk', 'lighthouse'];
export const WORLD_PROPS = {
  command:    ['radio', 'shield', 'lightbar', 'map_board'],
  street:     ['lightbar', 'evidence_marker', 'bodycam', 'radio'],
  house:      ['shield', 'flashlight', 'bodycam', 'radio'],
  rescue:     ['capsule', 'radio', 'medkit', 'map_board'],
  museum:     ['badge', 'handcuffs', 'tape_deck', 'magnifier'],
  plane:      ['briefcase', 'parachute', 'ticket', 'money_stack'],
  vault:      ['diamond', 'key', 'tape_deck', 'magnifier'],
  prison:     ['spoon', 'key', 'handcuffs', 'flashlight'],
  desk:       ['note', 'magnifier', 'badge', 'ticket'],
  lighthouse: ['note', 'key', 'flashlight', 'magnifier'],
};
const CAMS_3D = ['establish', 'prop_left', 'prop_right', 'orbit', 'prop_back', 'hero_art', 'pullback'];
const SFX_LIST = ['boom', 'tick', 'clink', 'tape', 'buzz'];

export function inferLongWorld(text = '') {
  const s = String(text || '').toLowerCase();
  if (/mine|cave|rescue|trapped|flood|capsule|earthquake|diver|mountain|coast guard|hudson|water landing/.test(s)) return 'rescue';
  if (/swat|hostage|standoff|breach|barricade|apartment|home|house|doorway|officer|shooting/.test(s)) return 'house';
  if (/manhunt|chase|patrol|highway|street|car|suspect|police|boston|watertown|perimeter/.test(s)) return 'street';
  if (/dispatch|fbi|task force|investigation|command|operation|federal/.test(s)) return 'command';
  if (/plane|flight|boeing|hijack|skyjack/.test(s)) return 'plane';
  if (/prison|alcatraz|jail|inmate|escape/.test(s)) return 'prison';
  if (/vault|diamond|bank|safe|heist/.test(s)) return 'vault';
  if (/museum|art|painting|gallery/.test(s)) return 'museum';
  if (/lighthouse|ship|sea|ocean/.test(s)) return 'lighthouse';
  return 'command';
}

function humanize(line = '') {
  return String(line || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u2010\u2011\u2012]/g, '-')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/\b(?:heart pounding|shadows swallowing|delve into|crucial|tapestry|testament|lingers|haunting|pivotal)\b/gi, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

const TOPIC_STOP = new Set(['what','if','the','a','an','of','and','every','how','why','would','could','did','does','is','was','when','earth','world','after','before','one','new','happen','happened']);

export function topicMatches(topic, title) {
  const q = String(topic).toLowerCase().match(/[a-z0-9]+/g)?.filter((w) => w.length > 2 && !TOPIC_STOP.has(w)) || [];
  const t = String(title).toLowerCase();
  return q.length === 0 || q.some((w) => t.includes(w));
}

async function fetchFullWiki(topic) {
  try {
    const searchUrl = 'https://en.wikipedia.org/w/api.php?' + new URLSearchParams({
      action: 'query', list: 'search', format: 'json', srsearch: topic, srlimit: '1',
    });
    const sr = await fetch(searchUrl, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) });
    const sd = await sr.json();
    const title = sd?.query?.search?.[0]?.title;
    // Reject unrelated hits ("What if Earth shrank..." -> "Superman (Earth-One)").
    if (!title || !topicMatches(topic, title)) return null;
    const extUrl = 'https://en.wikipedia.org/w/api.php?' + new URLSearchParams({
      action: 'query', format: 'json', prop: 'extracts', explaintext: '1', titles: title,
    });
    const er = await fetch(extUrl, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) });
    const ed = await er.json();
    const page = Object.values(ed?.query?.pages || {})[0];
    return { title: page?.title || title, extract: String(page?.extract || '').slice(0, 36000) };
  } catch {
    return null;
  }
}

function splitWikiSections(extract = '') {
  const skip = /^(see also|references|external links|further reading|footnotes|books|film|bibliography|notes)$/i;
  const raw = extract.split(/\n==\s+([^=]+?)\s+==\s*\n/);
  const sections = [];
  if (raw[0]?.trim().length > 80) sections.push({ heading: 'Overview', body: raw[0].trim() });
  for (let i = 1; i < raw.length; i += 2) {
    const heading = raw[i].replace(/=/g, '').trim();
    const body = (raw[i + 1] || '').trim();
    if (!heading || skip.test(heading) || body.length < 120) continue;
    sections.push({ heading, body: body.replace(/\n===+[^=]+===+\n/g, ' ') });
  }
  return sections;
}

async function callGroq(prompt) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  const models = [process.env.GROQ_MODEL, 'llama-3.3-70b-versatile', 'openai/gpt-oss-120b', 'llama-3.1-8b-instant'].filter(Boolean);
  for (const model of models) {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.65,
          max_tokens: 2400,
          response_format: { type: 'json_object' },
        }),
        signal: AbortSignal.timeout(45000),
      });
      if (!res.ok) continue;
      const data = await res.json();
      const txt = data?.choices?.[0]?.message?.content || '';
      if (txt) return JSON.parse(txt);
    } catch {}
  }
  return null;
}

// Photo queries for hypothetical topics: use the first content keyword only,
// so "What if Earth shrank..." searches "earth", not "What if Earth police".
function sciencePhotoQueries(topic) {
  const stop = new Set(['what','if','how','why','would','could','the','a','an','of','and','every','happen','happens','happened','will','can','does','do','is','was']);
  const words = String(topic).toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/)
    .filter((w) => w && !stop.has(w) && !/^\d+$/.test(w));
  const kw = words[0] || String(topic).trim();
  return [
    { id: 'hero_art', file: '', query: kw, caption: kw.slice(0, 34) },
    { id: 'left_art', file: '', query: `${kw} photograph`, caption: 'Reference Image' },
    { id: 'right_art', file: '', query: `${kw} map`, caption: 'Scale & Context' },
  ];
}

function buildPhotoQueries(title) {
  const clean = title.replace(/\([^)]*\)/g, '').trim();
  const base = clean.split(/\s+/).slice(0, 3).join(' ');
  const list = [
    { id: 'hero_art', file: '', query: clean, caption: clean.slice(0, 34) },
    { id: 'left_art', file: '', query: `${base} rescue`, caption: 'Response Operations' },
    { id: 'right_art', file: '', query: `${base} police`, caption: 'Scene & Perimeter' },
    { id: 'photo_04', file: '', query: `${base} site`, caption: 'Archive Photograph' },
    { id: 'photo_05', file: '', query: `${base} map`, caption: 'Location Overview' },
    { id: 'photo_06', file: '', query: `${base} team`, caption: 'Emergency Crews' },
    { id: 'photo_07', file: '', query: `${base} night`, caption: 'Incident Archive' },
    { id: 'photo_08', file: '', query: `${base} memorial`, caption: 'Aftermath & Record' },
  ];
  return list;
}

// No matching Wikipedia article: let the model outline a factual explainer
// from the topic itself (what-if / hypothetical questions).
async function aiOutlineSections(topic) {
  const ai = await callGroq(`Outline a factual science-explainer video titled "${topic}".
Return JSON {"sections":[{"heading":"short chapter name","body":"4-6 short spoken sentences"}]}.
Exactly 6 sections, ordered from setup to consequences. Write each body the way a person talks out loud: second person, plain words, short sentences, one concrete number with a comparison. No markdown, no formulas, no superscripts. Only well-established physics; when a number is an estimate, say so.`);
  const list = Array.isArray(ai?.sections) ? ai.sections : [];
  return list
    .map((s) => ({ heading: String(s.heading || 'Part').slice(0, 60), body: String(s.body || '').slice(0, 3000) }))
    .filter((s) => s.body.length > 80);
}

export async function resolveLongAndShort(topic = 'auto', { worldOverride = 'auto' } = {}) {
  const clean = String(topic || '').trim().toLowerCase();
  if (!clean || clean === 'auto' || /san jos|chile|copiap|33 miner|mine rescue|operaci/.test(clean)) {
    const longCase = getFlagshipLongCase();
    const shortCase = getFlagshipShortCase();
    if (VALID_WORLDS.includes(worldOverride)) {
      longCase.world = worldOverride; longCase.pedestalProps = WORLD_PROPS[worldOverride];
      shortCase.world = worldOverride; shortCase.pedestalProps = WORLD_PROPS[worldOverride];
    }
    return { longCase, shortCase };
  }

  // Dynamic arbitrary police / SWAT / rescue / history documentary topic
  const wiki = await fetchFullWiki(topic);
  const title = wiki?.title || String(topic).trim();
  const world = VALID_WORLDS.includes(worldOverride) ? worldOverride : inferLongWorld(`${title} ${(wiki?.extract || '').slice(0, 2000)}`);
  const sections = splitWikiSections(wiki?.extract || '');
  const isQ = /^(what|how|why|would|could|if)\b/i.test(String(topic).trim());
  if (!wiki && isQ && !sections.length) {
    sections.push(...await aiOutlineSections(topic));
  }
  // Hypothetical topics: topic-keyword photo queries instead of incident ones.
  const photos = isQ ? sciencePhotoQueries(title) : buildPhotoQueries(title);
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 36);

  const chapters = [];
  const shots = [];
  const usedSections = sections.slice(0, 8);
  while (usedSections.length < 3) usedSections.push({ heading: `Part ${usedSections.length + 1}`, body: wiki?.extract || title });

  for (let ci = 0; ci < usedSections.length; ci++) {
    const sec = usedSections[ci];
    const chNum = ci + 1;
    const chLabel = `CH ${String(chNum).padStart(2, '0')} · ${sec.heading.toUpperCase().slice(0, 28)}`;
    chapters.push({ num: chNum, title: sec.heading.slice(0, 38) });
    shots.push({ mode: 'card', chapterLabel: chLabel, cardTitle: sec.heading.slice(0, 36), caption: title, sfx: 'boom', line: isQ ? `${humanize(sec.heading)}.` : `Chapter ${chNum}. ${humanize(sec.heading)}.` });

    const ai = await callGroq(isQ
      ? `Write Chapter ${chNum} ("${sec.heading}") of a human, conversational science-explainer video about "${title}".
Voice: talk straight to the viewer like a curious friend. Short sentences. Use "you" and "imagine". Ask one or two real questions, then answer them. Give a concrete number, then make it feel small or huge with a comparison. No "Chapter", no "in this section", no stiff documentary phrasing, and never use words like "delve", "tapestry", "furthermore", "moreover".
Use ONLY the reasoning in this section excerpt (zero invented claims or sources):
${sec.body.slice(0, 3400)}

Rules:
- 13-16 spoken narration beats, 22-32 words each (~400-460 words total).
- Open with a hook about the viewer's own intuition, close with a line that pulls into the next chapter.
- Mix modes cleanly: ~35% "3d", ~50% "photo", ~15% "timeline" or "map".
- Return JSON: { "beats": [ { "mode": "3d|photo|timeline|map", "line": "...", "caption": "short label" } ] }`
      : `Write Chapter ${chNum} ("${sec.heading}") of a calm, factual 25-minute true-crime/rescue documentary about "${title}".
Use ONLY facts in this section excerpt (zero invented claims, zero graphic violence):
${sec.body.slice(0, 3400)}

Rules:
- 13-16 spoken narration beats, 22-32 words each (~400-460 words total), plain natural English (no AI cliches).
- Mix modes cleanly: ~35% "3d", ~50% "photo", ~15% "timeline" or "map".
- Return JSON: { "beats": [ { "mode": "3d|photo|timeline|map", "line": "...", "caption": "short label" } ] }`);

    const photoIds = photos.map((p) => p.id);
    if (Array.isArray(ai?.beats) && ai.beats.length >= 6) {
      ai.beats.slice(0, 18).forEach((b, bi) => {
        const mode = ['3d', 'photo', 'timeline', 'map'].includes(b.mode) ? b.mode : (bi % 3 === 0 ? '3d' : 'photo');
        shots.push({
          mode,
          chapterLabel: chLabel,
          photoSlot: photoIds[(ci + bi) % photoIds.length],
          kbDir: bi % 2 === 0 ? 1 : -1,
          cam: CAMS_3D[(ci + bi) % CAMS_3D.length],
          spot: bi % 4 === 0 ? 'back' : 'center',
          sfx: SFX_LIST[bi % SFX_LIST.length],
          cardTitle: sec.heading.toUpperCase().slice(0, 34),
          caption: String(b.caption || sec.heading).slice(0, 44),
          line: humanize(b.line),
        });
      });
    } else {
      // Deterministic verified Wikipedia fallback (zero fabricated text)
      const sents = sec.body.split(/(?<=[.!?])\s+/)
        .map((x) => humanize(x
          .replace(/[*_`#]/g, '')
          .replace(/[ⁿ²³]/g, '')
          .replace(/≈/g, 'about ')
          .replace(/(\d)\s(\d{3})\b/g, '$1,$2')
          .replace(/\s{2,}/g, ' ')
          .trim()))
        .filter((x) => x.length > 25);
      sents.slice(0, 18).forEach((line, bi) => {
        const mode = bi % 3 === 0 ? '3d' : (bi === 8 ? 'timeline' : (bi === 14 ? 'map' : 'photo'));
        shots.push({
          mode,
          chapterLabel: chLabel,
          photoSlot: photoIds[(ci + bi) % photoIds.length],
          kbDir: bi % 2 === 0 ? 1 : -1,
          cam: CAMS_3D[(ci + bi) % CAMS_3D.length],
          spot: bi % 4 === 0 ? 'back' : 'center',
          sfx: bi === 0 ? 'boom' : 'tick',
          cardTitle: sec.heading.toUpperCase().slice(0, 34),
          caption: sec.heading.slice(0, 44),
          items: mode === 'timeline' ? sents.slice(0, 4).map((x, k) => ({ time: `STEP ${k + 1}`, event: x.slice(0, 52) })) : undefined,
          line: line.split(/\s+/).slice(0, 36).join(' '),
        });
      });
    }
  }

  const longCase = {
    id: slug,
    title: title.slice(0, 44),
    subtitle: isQ ? 'WHAT-IF SCIENCE EXPLAINER' : `${world.toUpperCase()} CASE RECONSTRUCTION`,
    world,
    gender: 'male',
    voice: 'en-US-AndrewNeural',
    rate: isQ ? '+0%' : '-8%',
    label: isQ ? 'WHAT IF' : 'CASE FILE',
    pedestalProps: WORLD_PROPS[world],
    photos,
    shots: shots.filter((s) => s.line && s.line.length > 4),
    chapters,
  };

  // Teaser Short (45-52s) distilled from the opening factual beats + call-to-action
  const coreLines = shots.filter((s) => s.mode !== 'card' && s.line.length > 20).slice(0, 6).map((s) => s.line.split(/\s+/).slice(0, 16).join(' '));
  const shortShots = coreLines.map((line, i) => ({
    mode: '3d',
    cam: CAMS_3D[i % CAMS_3D.length],
    spot: i === 0 ? 'back' : 'center',
    sfx: i === 0 ? 'boom' : SFX_LIST[i % SFX_LIST.length],
    line,
  }));
  shortShots.push({
    mode: '3d', cam: 'pullback', spot: 'back', sfx: 'boom',
    line: isQ ? 'If you want more what-ifs, subscribe and tell me what to imagine next.' : 'Watch the full animated documentary breakdown of this case on our channel.',
  });

  const shortCase = {
    id: `${slug}-short`,
    title: title.slice(0, 32),
    subtitle: isQ ? 'WHAT-IF · FULL VIDEO' : 'CASE TEASER · FULL VIDEO',
    world,
    gender: 'male',
    voice: 'en-US-AndrewNeural',
    rate: '+8%',
    label: isQ ? 'WHAT IF' : 'CASE FILE',
    pedestalProps: WORLD_PROPS[world],
    photos: photos.slice(0, 3),
    shots: shortShots,
  };

  return { longCase, shortCase };
}

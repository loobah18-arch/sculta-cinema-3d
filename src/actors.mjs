// Maps each narration beat to real human actors and motion so the 3D scenes
// follow what the voice is saying. Generic: works for any future topic.

const ACTION_RULES = [
  [/\b(waved|wave|signalled|signal|gestured)\b/i, 'wave'],
  [/\b(ran|running|rush|rushed|drill|drilling|worked|working|sweep|swept|carry|carried|lowered|lower|walked|walk|moved|climbed|raced)\b/i, 'walk'],
  [/\b(said|told|spoke|voice|shouted|called|talked|talk|whispered|reported|announced)\b/i, 'talk'],
  [/\b(listened|listening|watched|looked|stared|observed)\b/i, 'listen'],
  [/\b(sat|sitting|rested|rest|waited|waiting|prayed|quiet)\b/i, 'sit_chair_idle'],
];

const CAM_SPOTS = {
  establish:  { hero: [-2.1, -1.4], partner: [2.1, -1.4] },
  orbit:      { hero: [-1.7, -0.9], partner: [1.7, -0.9] },
  pullback:   { hero: [-2.3, -2.0], partner: [2.3, -2.0] },
  prop_left:  { hero: [-2.0, -0.6], partner: [1.6, -1.6] },
  prop_right: { hero: [-1.6, -1.6], partner: [2.0, -0.6] },
  prop_back:  { hero: [-1.9, -1.9], partner: [1.9, -1.9] },
  hero_art:   { hero: [-1.6, -0.8], partner: [1.9, -1.8] },
};

export function actorSpecFor(shot = {}) {
  const text = String(shot.line || '');
  let anim = 'idle_breathe';
  for (const [re, name] of ACTION_RULES) {
    if (re.test(text)) { anim = name; break; }
  }
  const spots = CAM_SPOTS[shot.cam] || CAM_SPOTS.establish;
  const face = (x) => (x < 0 ? 0.45 : -0.45);
  return [
    { actor: 'hero', at: spots.hero, yaw: face(spots.hero[0]), anim, talk: true },
    {
      actor: 'partner',
      at: spots.partner,
      yaw: face(spots.partner[0]),
      anim: anim === 'talk' ? 'listen' : 'idle_breathe',
      talk: false,
    },
  ];
}

export function annotateActors(shots = []) {
  return shots.map((s) => (s.mode === '3d' ? { ...s, actors: actorSpecFor(s) } : s));
}

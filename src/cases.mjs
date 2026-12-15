// Curated real true-crime & mystery cases across 6 distinct 3D architectural dioramas.
// Every case carries verified facts, a fitting 3D world, voice gender, props, SFX cues,
// and real public-domain Wikimedia Commons photo queries.

export const CASES = [
  {
    id: 'museum-heist-1990',
    title: '1990 Midnight Museum Heist',
    subtitle: 'DUTCH ROOM · BOSTON',
    world: 'museum',
    gender: 'male',
    label: 'BOSTON PD',
    photos: [
      { id: 'hero_art', file: 'File:Empty Frames at Isabella Stewart Gardner Museum.jpg', query: 'Isabella Stewart Gardner Museum empty frames', caption: 'Empty Frames (Boston)' },
      { id: 'left_art', file: 'File:Rembrandt Christ in the Storm on the Lake of Galilee.jpg', query: 'Rembrandt Storm on the Sea of Galilee', caption: 'Rembrandt · 1633' },
      { id: 'right_art', file: 'File:Vermeer The Concert.jpg', query: 'Vermeer The Concert', caption: 'Vermeer · c. 1664' },
    ],
    pedestalProps: ['badge', 'handcuffs', 'tape_deck', 'magnifier'],
    shots: [
      { line: 'In 1990, two men in fake police badges slipped into this silent Boston gallery.', cam: 'establish', spot: 'center', sfx: 'boom' },
      { line: 'Minutes later, both night guards lay cuffed beneath the Dutch Room stairs.', cam: 'prop_right', spot: 'center', sfx: 'clink' },
      { line: 'They switched off the alarm log and rolled the security tape quiet.', cam: 'prop_back', spot: 'center', sfx: 'tape' },
      { line: 'With eighty-one minutes alone, they walked straight to Rembrandt’s only seascape.', cam: 'left_art', spot: 'left', sfx: 'tick' },
      { line: 'They sliced the canvas cleanly from its frame and left the gold border.', cam: 'left_slice', spot: 'left', sfx: 'slice' },
      { line: 'Across the room, Vermeer’s The Concert vanished in seconds.', cam: 'right_art', spot: 'right', sfx: 'buzz' },
      { line: 'Thirteen priceless works disappeared — worth five hundred million dollars today.', cam: 'orbit', spot: 'center', sfx: 'boom' },
      { line: 'Investigators still offer ten million dollars for a single real lead.', cam: 'prop_left', spot: 'center', sfx: 'tick' },
      { line: 'Every spotlight still shines on empty frames waiting for the truth.', cam: 'pullback', spot: 'back', sfx: 'boom' },
    ],
  },
  {
    id: 'flight-305-1971',
    title: '1971 Flight 305 Skyjacker',
    subtitle: 'NORTHWEST ORIENT · SEATTLE',
    world: 'plane',
    gender: 'female',
    label: 'FLIGHT 305',
    photos: [
      { id: 'hero_art', file: 'File:CompositeB-FBI-1973.jpg', query: 'D. B. Cooper sketch', caption: 'FBI Composite Sketch' },
      { id: 'left_art', file: 'File:Boeing 727-100 N7017U of United Airlines.jpg', query: 'Boeing 727', caption: 'Boeing 727 Aircraft' },
      { id: 'right_art', file: 'File:Money stolen by D. B. Cooper.jpg', query: 'D. B. Cooper money', caption: 'Recovered Ransom Bills' },
    ],
    pedestalProps: ['briefcase', 'parachute', 'ticket', 'money_stack'],
    shots: [
      { line: 'In November 1971, a polite man in a black tie handed me a note on Flight 305.', cam: 'establish', spot: 'center', sfx: 'boom' },
      { line: 'The note claimed a bomb sat tucked right inside his dark leather briefcase.', cam: 'prop_left', spot: 'center', sfx: 'tick' },
      { line: 'He demanded two hundred thousand dollars and four packed parachutes in Seattle.', cam: 'prop_right', spot: 'center', sfx: 'clink' },
      { line: 'After refueling, he ordered the pilots to fly low and slow toward Mexico.', cam: 'left_art', spot: 'left', sfx: 'buzz' },
      { line: 'Over dark rainy woods in Washington, the rear stairs dropped open.', cam: 'orbit', spot: 'center', sfx: 'slice' },
      { line: 'By the time the plane landed in Reno, the cabin sat completely empty.', cam: 'prop_back', spot: 'center', sfx: 'boom' },
      { line: 'Nine years later, a small pile of rotting twenty-dollar bills turned up by a river.', cam: 'right_art', spot: 'right', sfx: 'tape' },
      { line: 'No body, no parachute, and no match for the FBI sketch ever appeared.', cam: 'hero_art', spot: 'back', sfx: 'tick' },
      { line: 'Decades later, one torn ticket and a silent seat remain the whole case.', cam: 'pullback', spot: 'back', sfx: 'boom' },
    ],
  },
  {
    id: 'alcatraz-escape-1962',
    title: '1962 Escape From Alcatraz',
    subtitle: 'CELLHOUSE B · SAN FRANCISCO',
    world: 'prison',
    gender: 'male',
    label: 'BLOCK B',
    photos: [
      { id: 'hero_art', file: 'File:Alcatraz Cellhouse.jpg', query: 'Alcatraz island', caption: 'Alcatraz Cellhouse' },
      { id: 'left_art', file: 'File:Alcatraz Island as seen from the East.jpg', query: 'Alcatraz Island cellhouse', caption: 'San Francisco Bay' },
      { id: 'right_art', file: 'File:Dummy head made by Frank Morris to facilitate his escape from Alcatraz in 1962.jpg', query: 'Alcatraz dummy head', caption: 'Decoy Head Evidence' },
    ],
    pedestalProps: ['spoon', 'key', 'handcuffs', 'flashlight'],
    shots: [
      { line: 'In June 1962, three inmates vanished from the most guarded cellblock in America.', cam: 'establish', spot: 'center', sfx: 'boom' },
      { line: 'For months, they scraped crumbling concrete vents using sharpened metal spoons.', cam: 'prop_left', spot: 'center', sfx: 'slice' },
      { line: 'At night, they hid each hole behind painted cardboard grilles.', cam: 'prop_back', spot: 'center', sfx: 'tick' },
      { line: 'Inside their beds, fake heads made of soap and hair fooled every guard.', cam: 'right_art', spot: 'right', sfx: 'clink' },
      { line: 'They climbed up the utility shaft, broke the roof lock, and slipped toward the bay.', cam: 'orbit', spot: 'center', sfx: 'buzz' },
      { line: 'Fifty stitched raincoats formed a makeshift raft inflated with a concertina.', cam: 'left_art', spot: 'left', sfx: 'tape' },
      { line: 'Morning roll call hit a fake skull resting quiet on the pillow.', cam: 'hero_art', spot: 'back', sfx: 'boom' },
      { line: 'Only oars and a waterproof wallet ever washed back onto the shore.', cam: 'prop_right', spot: 'center', sfx: 'tick' },
      { line: 'Whether they drowned or reached land remains locked behind those cold bars.', cam: 'pullback', spot: 'back', sfx: 'boom' },
    ],
  },
  {
    id: 'antwerp-diamond-2003',
    title: '2003 Antwerp Diamond Vault',
    subtitle: 'DIAMOND DISTRICT · BELGIUM',
    world: 'vault',
    gender: 'male',
    label: 'VAULT 02',
    photos: [
      { id: 'hero_art', file: 'File:Vault door - Reserve Bank Museum - Wellington, New Zealand.jpg', query: 'Bank vault door', caption: 'High-Security Vault' },
      { id: 'left_art', file: 'File:Latrobes 31Aug2015 Bank Vault Door 2.jpg', query: 'Bank vault', caption: 'Reinforced Steel Door' },
      { id: 'right_art', file: '', query: 'Diamond cut', caption: 'Stolen Loose Gems' },
    ],
    pedestalProps: ['diamond', 'key', 'tape_deck', 'magnifier'],
    shots: [
      { line: 'In February 2003, thieves cracked a vault guarded by ten separate security layers.', cam: 'establish', spot: 'center', sfx: 'boom' },
      { line: 'Heat detectors, Doppler radar, magnetic seals, and a steel wheel failed together.', cam: 'left_art', spot: 'left', sfx: 'clink' },
      { line: 'Over two years, the crew rented an office downstairs and copied the master key.', cam: 'prop_right', spot: 'center', sfx: 'tick' },
      { line: 'A dab of hairspray blinded the heat sensor while tape silenced the alarm.', cam: 'prop_back', spot: 'center', sfx: 'tape' },
      { line: 'One hundred twenty-three deposit boxes were emptied before Monday morning.', cam: 'orbit', spot: 'center', sfx: 'slice' },
      { line: 'Over one hundred million dollars in loose diamonds vanished without a gunshot.', cam: 'right_art', spot: 'right', sfx: 'boom' },
      { line: 'Only a half-eaten sandwich tossed in a bag gave police DNA evidence.', cam: 'prop_left', spot: 'center', sfx: 'tick' },
      { line: 'The mastermind went to prison, yet the missing gems never surfaced.', cam: 'hero_art', spot: 'back', sfx: 'buzz' },
      { line: 'Behind that massive steel door, most of the fortune is still gone.', cam: 'pullback', spot: 'back', sfx: 'boom' },
    ],
  },
  {
    id: 'somerton-man-1948',
    title: '1948 Somerton Beach Code',
    subtitle: 'ADELAIDE · SOUTH AUSTRALIA',
    world: 'desk',
    gender: 'male',
    label: 'CASE 1948',
    photos: [
      { id: 'hero_art', file: 'File:SomertonManBurial.jpg', query: 'Tamam Shud', caption: 'Taman Shud Case' },
      { id: 'left_art', file: '', query: 'Adelaide beach', caption: 'Adelaide Coast' },
      { id: 'right_art', file: 'File:Somerton prints.jpg', query: 'Somerton Man', caption: 'Archive Evidence' },
    ],
    pedestalProps: ['note', 'magnifier', 'badge', 'ticket'],
    shots: [
      { line: 'In December 1948, a well-dressed man lay silent on Somerton Beach with no ID.', cam: 'establish', spot: 'center', sfx: 'boom' },
      { line: 'Every single tag had been cut neatly out of his coat and trousers.', cam: 'left_art', spot: 'left', sfx: 'slice' },
      { line: 'In a hidden pocket, detectives found a rolled scrap reading Taman Shud.', cam: 'prop_left', spot: 'center', sfx: 'tick' },
      { line: 'The torn line came from an old book dropped inside an unlocked car.', cam: 'hero_art', spot: 'back', sfx: 'tape' },
      { line: 'On the back cover sat five cryptic rows of handwritten capital letters.', cam: 'right_art', spot: 'right', sfx: 'clink' },
      { line: 'Codebreakers spent seventy years staring at those letters under desk lamps.', cam: 'orbit', spot: 'center', sfx: 'tick' },
      { line: 'Even after DNA identified the man in 2022, the cipher stayed unbroken.', cam: 'prop_right', spot: 'center', sfx: 'boom' },
      { line: 'No spy network, no clear killer, only a quiet note in Persian.', cam: 'prop_back', spot: 'center', sfx: 'buzz' },
      { line: 'On this desk, the five-line code still refuses to give up its meaning.', cam: 'pullback', spot: 'back', sfx: 'boom' },
    ],
  },
  {
    id: 'lighthouse-1900',
    title: '1900 Empty Lighthouse Log',
    subtitle: 'FLANNAN ISLES · SCOTLAND',
    world: 'lighthouse',
    gender: 'male',
    label: 'LOG 1900',
    photos: [
      { id: 'hero_art', file: "File:St. Flannan's Cell and Flannan Isles Lighthouse - geograph.org.uk - 623920.jpg", query: 'Flannan Isles Lighthouse', caption: 'Flannan Isles Tower' },
      { id: 'left_art', file: 'File:Neist Lighthouse under a storm sky - geograph.org.uk - 663431.jpg', query: 'storm lighthouse', caption: 'Outer Hebrides Sea' },
      { id: 'right_art', file: 'File:Flannan Isles- close-up of the lighthouse (geograph 3201960).jpg', query: 'Lighthouse lens', caption: 'Island Tower' },
    ],
    pedestalProps: ['note', 'key', 'flashlight', 'magnifier'],
    shots: [
      { line: 'In December 1900, a relief boat reached an island lighthouse completely dark.', cam: 'establish', spot: 'center', sfx: 'boom' },
      { line: 'The entrance gate stood shut, and all three keepers were nowhere inside.', cam: 'hero_art', spot: 'back', sfx: 'clink' },
      { line: 'Downstairs, an uneaten meal waited beside one overturned wooden chair.', cam: 'prop_left', spot: 'center', sfx: 'tick' },
      { line: 'Two oilskin coats were gone, while a third still hung quiet on its peg.', cam: 'orbit', spot: 'center', sfx: 'buzz' },
      { line: 'The wall clock had stopped dead, and the open logbook ended on December 15.', cam: 'prop_right', spot: 'center', sfx: 'tape' },
      { line: 'Outside, iron railings sat twisted above waves taller than the cliff.', cam: 'left_art', spot: 'left', sfx: 'slice' },
      { line: 'Investigators blamed a rogue wave that swept all three men off the landing.', cam: 'right_art', spot: 'right', sfx: 'boom' },
      { line: 'No bodies ever returned to the harbor, leaving only empty stone steps.', cam: 'prop_back', spot: 'center', sfx: 'tick' },
      { line: 'The brass lamp still sweeps the dark sea over the same open logbook.', cam: 'pullback', spot: 'back', sfx: 'boom' },
    ],
  },
];

export function pickCase(topic = '', seed = 0) {
  const clean = String(topic || '').trim().toLowerCase();
  if (clean && clean !== 'auto') {
    const exact = CASES.find((c) => clean.includes(c.id) || c.title.toLowerCase().includes(clean) || clean.includes(c.title.toLowerCase().split(' ').slice(1, 3).join(' ')));
    if (exact) return exact;
    // Keyword match to pick the right world for arbitrary future topics
    if (/plane|flight|hijack|sky|jet|boeing|cooper/.test(clean)) return CASES[1];
    if (/prison|jail|alcatraz|escape|cell|inmate/.test(clean)) return CASES[2];
    if (/vault|diamond|bank|gold|heist|safe/.test(clean)) return CASES[3];
    if (/code|cipher|beach|letter|zodiac|secret|mystery/.test(clean)) return CASES[4];
    if (/light|island|ship|sea|ocean|boat/.test(clean)) return CASES[5];
    if (/museum|art|painting|louvre|mona|rembrandt/.test(clean)) return CASES[0];
    return null;
  }
  return CASES[Math.abs(Number(seed) || 0) % CASES.length];
}

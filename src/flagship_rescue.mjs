// Flagship 25-27 minute modern rescue documentary reconstruction:
// 2010 San José Mine Rescue (Copiapó, Chile) — 100% grounded in verified public records.
// Outputs BOTH a 7-chapter widescreen documentary (~3,700 words) AND a 45-55s teaser Short.

const TIMELINE_COLLAPSE = [
  { time: 'AUG 5 · 14:00', event: 'Main rock-fall seals the San José ramp' },
  { time: 'AUG 7', event: 'Second collapse closes the ventilation shaft' },
  { time: 'AUG 19', event: 'Probe reaches empty chamber — no contact' },
  { time: 'AUG 22', event: 'Eighth borehole breaks through at 688 meters' },
  { time: 'AUG 22 · PM', event: 'Handwritten note found taped to drill bit' },
];

const TIMELINE_RESCUE = [
  { time: 'OCT 9', event: 'Plan B drill breaks through to the refuge' },
  { time: 'OCT 12 · 19:00', event: 'Operación San Lorenzo formally begins' },
  { time: 'OCT 12 · 23:18', event: 'First rescuer Manuel González descends' },
  { time: 'OCT 12 · 23:36', event: 'Live underground contact confirmed' },
  { time: 'OCT 13', event: 'All 33 miners lifted safely to the surface' },
];

const MAP_SHAFT = [
  { x: 0.16, y: 0.18, label: 'CAMP ESPERANZA', sub: 'Surface command & families', color: '#38bdf8' },
  { x: 0.38, y: 0.28, label: 'PLAN A · STRATA 950', sub: '702 m target · 90° vertical', color: '#94a3b8' },
  { x: 0.56, y: 0.52, label: 'PLAN B · SCHRAMM T130XD', sub: '638 m target · 82° · First through', color: '#22c55e' },
  { x: 0.78, y: 0.34, label: 'PLAN C · RIG-421', sub: '597 m target · 85° angle', color: '#fbbf24' },
  { x: 0.58, y: 0.84, label: 'REFUGE SHELTER', sub: '688–700 m deep · 33 men', color: '#ef4444' },
];

const MAP_LAYOUT = [
  { x: 0.18, y: 0.22, label: 'MINE PORTAL', sub: 'Atacama Desert · 45 km N of Copiapó', color: '#38bdf8' },
  { x: 0.44, y: 0.44, label: 'HELICAL RAMP', sub: '5 km winding access tunnel', color: '#fbbf24' },
  { x: 0.62, y: 0.62, label: 'ROCK-FALL ZONE', sub: 'Blocked Aug 5 & Aug 7', color: '#ef4444' },
  { x: 0.78, y: 0.82, label: '2 KM TUNNELS', sub: '50 m² refuge + lower galleries', color: '#22c55e' },
];

const MAP_PALOMA = [
  { x: 0.22, y: 0.20, label: 'SURFACE CREW', sub: 'Medical, food, psychology teams', color: '#38bdf8' },
  { x: 0.50, y: 0.52, label: '14 CM SUPPLY HOLES', sub: '1.5 m blue paloma tubes', color: '#fbbf24' },
  { x: 0.76, y: 0.82, label: '33 MINERS BELOW', sub: 'Mini-cameras, water, medicine', color: '#22c55e' },
];

export const FLAGSHIP_PHOTOS = [
  { id: 'hero_art', file: 'File:Mina San José de Copiapó en 2010.jpg', query: 'San Jose mine', caption: 'San José Mine · Atacama Desert, 2010' },
  { id: 'left_art', file: 'File:Fénix-2 en exhibición en Santiago.jpg', query: 'Fenix 2 capsule', caption: 'Fénix 2 Rescue Capsule (Santiago)' },
  { id: 'right_art', file: 'File:Mina San José - Mario Gómez Rescue - Gobierno de Chile.jpg', query: 'Mario Gomez rescue', caption: 'Surface Extraction · Gobierno de Chile' },
  { id: 'photo_04', file: 'File:Chilean Mine Rescue (5073633838).jpg', query: 'Chilean Mine Rescue', caption: 'Rescue Operations · Atacama Desert' },
  { id: 'photo_05', file: 'File:Chilean Mine Rescue (5073632240).jpg', query: 'Chilean Mine Rescue', caption: 'Surface Support Team · Oct 2010' },
  { id: 'photo_06', file: 'File:Chilean Mine Rescue (5073632578).jpg', query: 'Chilean Mine Rescue', caption: 'Command & Rig Site · San José' },
  { id: 'photo_07', file: 'File:Chilean Mine Rescue (5073034393).jpg', query: 'Chilean Mine Rescue', caption: 'Night Extraction Perimeter' },
  { id: 'photo_08', file: 'File:Chilean Mine Rescue (5073630886).jpg', query: 'Chilean Mine Rescue', caption: 'Rescue Shaft Staging Area' },
  { id: 'photo_09', file: 'File:Chilean Mine Rescue (5073033919).jpg', query: 'Chilean Mine Rescue', caption: 'Drilling Site & Emergency Crew' },
  { id: 'photo_10', file: 'File:President Sebastian Piñera at San Jose Mine (5076021001).jpg', query: 'Sebastian Pinera San Jose Mine', caption: 'Command Briefing at Camp Esperanza' },
  { id: 'photo_11', file: 'File:Presentaciòn de la Capsula Fenix 2 (1).jpg', query: 'Fenix 2 capsule', caption: 'Fénix 2 Steel Pod Inspection' },
  { id: 'photo_12', file: 'File:Chilean Mine Rescue (5072922235).jpg', query: 'Chilean Mine Rescue', caption: 'Waiting Families & Emergency Staff' },
];

const CHAPTERS = [
  {
    num: 1, title: 'Seventeen Days of Silence', sub: 'Atacama Desert · August 2010',
    beats: [
      { mode: 'card', line: 'Chapter one. Seventeen days of silence.' },
      { mode: '3d', cam: 'establish', spot: 'center', sfx: 'boom', line: 'On the afternoon of August fifth, twenty ten, deep beneath the driest desert on Earth, thirty-four men were finishing their lunch shift inside a copper and gold mine forty-five kilometers north of Copiapó, Chile.' },
      { mode: 'photo', photoSlot: 'hero_art', caption: 'San José Mine · Atacama Desert, 2010', kbDir: 1, sfx: 'tick', line: 'The San José mine sat down inside the Atacama Desert, where sunlight feels harsh and the air stays thin and dusty. Most people outside Chile had never heard the name of the mountain above those tunnels.' },
      { mode: '3d', cam: 'prop_left', spot: 'center', sfx: 'boom', line: 'At exactly two in the afternoon local time, the ceiling and rock pillars gave way. A massive cave-in slammed across the main winding access tunnel and trapped thirty-three men seven hundred meters below ground.' },
      { mode: 'photo', photoSlot: 'photo_04', caption: 'Rescue Operations · Atacama Desert', kbDir: -1, sfx: 'tick', line: 'One worker, an ore-truck driver near the upper ramp, managed to drive out through the dust before the rock closed the road. Everyone deeper inside the mountain vanished behind solid granite and pitch darkness.' },
      { mode: '3d', cam: 'prop_right', spot: 'center', sfx: 'buzz', line: 'For six full hours, thick powdered rock hung so heavily in the air that the miners could not see their own hands. Lamps only threw tiny gray circles against swirling grit.' },
      { mode: 'map', cardTitle: 'UNDERGROUND LAYOUT · SAN JOSÉ', points: MAP_LAYOUT, sfx: 'tick', line: 'They sat roughly five kilometers along the spiraling roadway from the front gate. Seven hundred meters straight down is taller than two skyscrapers stacked end to end inside dark, hot stone.' },
      { mode: 'photo', photoSlot: 'photo_05', caption: 'Surface Support Team · Oct 2010', kbDir: 1, sfx: 'tick', line: 'When the dust finally began settling, the men checked the emergency escape route they had been told existed for years. The vertical ventilation shaft was supposed to carry a steel ladder to the surface.' },
      { mode: '3d', cam: 'orbit', spot: 'center', sfx: 'clink', line: 'Instead, they found an empty shaft. The safety ladder required by Chilean mining code had never been installed. There was no climbable way out.' },
      { mode: 'photo', photoSlot: 'photo_06', caption: 'Command & Rig Site · San José', kbDir: -1, sfx: 'tick', line: 'Up above, word spread fast across Copiapó. Nobody knew if anyone beneath that slab of rock was breathing, injured, or already gone. For seventeen long days, silence swallowed every answer.' },
      { mode: '3d', cam: 'prop_back', spot: 'center', sfx: 'tape', line: 'Back on the surface, rescue crews could not reach the men through the main tunnel. Every doorway smelled of pulverized stone, and the ground kept popping and shifting overhead.' },
      { mode: 'timeline', cardTitle: 'FIRST 17 DAYS · AUGUST 2010', items: TIMELINE_COLLAPSE, sfx: 'tick', line: 'That opening stretch set the stakes for everything that followed. A ticking clock, zero radio contact, an unstable mountain, and thirty-three families parked outside a locked iron gate waiting for a miracle.' },
    ],
  },
  {
    num: 2, title: 'Warnings Left Ignored', sub: 'Safety Records & The Mountain',
    beats: [
      { mode: 'card', line: 'Chapter two. Warnings left ignored.' },
      { mode: 'photo', photoSlot: 'photo_04', caption: 'Andes Mining History · Chile', kbDir: 1, sfx: 'tick', line: 'Years earlier, in nineteen sixty-four, a smaller collapse struck a mine in Andacollo, where seven trapped miners were brought out alive. Decades later, the warning lessons from that rescue still hung over northern Chile.' },
      { mode: 'photo', photoSlot: 'hero_art', caption: 'San José Copper–Gold Mine', kbDir: -1, sfx: 'tick', line: 'To understand how thirty-three men ended up trapped seven hundred meters down, you have to look at what happened long before August fifth, twenty ten. The collapse was not a freak accident out of nowhere.' },
      { mode: '3d', cam: 'establish', spot: 'center', sfx: 'boom', line: 'Chile is the biggest copper producer in the world. Its massive state-run mines and global mining companies invest heavily in rock bolts, sensor arrays, and reinforced escape shafts.' },
      { mode: 'photo', photoSlot: 'photo_09', caption: 'Drilling Site & Emergency Crew', kbDir: 1, sfx: 'tick', line: 'Smaller private operations told a very different story. Across the decade leading up to twenty ten, an average of thirty-four workers died each year in Chilean mining accidents, peaking at forty-three deaths in two thousand eight.' },
      { mode: '3d', cam: 'prop_right', spot: 'center', sfx: 'tick', line: 'San José belonged to the San Esteban Mining Company. According to the Chilean Safety Association, eight workers had died at that single site between nineteen ninety-eight and twenty ten.' },
      { mode: 'photo', photoSlot: 'photo_08', caption: 'Rescue Shaft Staging Area', kbDir: -1, sfx: 'tick', line: 'Between two thousand four and twenty ten, government inspectors fined the company forty-two separate times for breaking safety rules. Still, the ore kept moving up the ramp.' },
      { mode: '3d', cam: 'prop_left', spot: 'center', sfx: 'clink', line: 'In two thousand seven, regulators briefly shut the mine down after a fatal accident sparked a lawsuit from a victim’s family. Yet by two thousand eight, San José reopened without completing every required upgrade.' },
      { mode: 'photo', photoSlot: 'photo_10', caption: 'Official Inspection & Briefing', kbDir: 1, sfx: 'tick', line: 'Oversight stretched dangerously thin. Because of tight budgets, the entire Atacama Region had just three safety inspectors responsible for monitoring eight hundred eighty-four active mines.' },
      { mode: '3d', cam: 'orbit', spot: 'center', sfx: 'tick', line: 'Workers warned management repeatedly that the rock smelled wet, sounded loud, and cracked under pressure. Union leaders later said nobody listened until the ceiling came down.' },
      { mode: 'photo', photoSlot: 'photo_04', caption: 'San José Hillside · 2010', kbDir: 1, sfx: 'tick', line: 'Wages at San José ran roughly twenty percent higher than at neighboring mines precisely because its safety reputation kept experienced crews uneasy. Risk came baked straight into the paycheck.' },
      { mode: '3d', cam: 'prop_back', spot: 'center', sfx: 'tape', line: 'Once the mountain finally shifted on August fifth, the missing ventilation ladder turned a bad collapse into a total trap. Every design shortcut snapped shut at the same second.' },
      { mode: 'photo', photoSlot: 'photo_12', caption: 'Families Outside San José Gate', kbDir: -1, sfx: 'tick', line: 'When investigators reviewed those old inspection files years later, the contrast stunned the public. An operation cited dozens of times had kept sending men five kilometers underground without a backup stair.' },
      { mode: '3d', cam: 'pullback', spot: 'back', sfx: 'boom', line: 'By August sixth, those past violations no longer mattered as paperwork. They mattered as life and death inside a sealed stone chamber running low on clean air and bottled water.' },
    ],
  },
  {
    num: 3, title: 'Life Inside the Refuge', sub: 'Rationing & Leadership Underground',
    beats: [
      { mode: 'card', line: 'Chapter three. Life inside the refuge.' },
      { mode: '3d', cam: 'establish', spot: 'center', sfx: 'boom', line: 'Down below the fallen rock, thirty-three men had to make a choice in the very first hour: panic in the dark, or build a disciplined small town under a mountain.' },
      { mode: 'photo', photoSlot: 'photo_05', caption: 'Surface Operations & Medical Crew', kbDir: 1, sfx: 'tick', line: 'Shift supervisor Luis Urzúa stepped forward immediately. He gathered everyone inside the emergency refuge shelter, a reinforced room measuring roughly fifty square meters with two long benches.' },
      { mode: '3d', cam: 'prop_left', spot: 'center', sfx: 'tick', line: 'Heat and stale ventilation eventually drove the men back out into open lower tunnels for breathing room, where they had about two kilometers of connected rock gallery to walk and organize.' },
      { mode: 'photo', photoSlot: 'photo_06', caption: 'Mining Team Staging Ground', kbDir: -1, sfx: 'tick', line: 'The refuge stocked emergency food designed to keep a crew alive for only two or three days. Luis Urzúa divided it strictly so thirty-three men could survive far past that limit.' },
      { mode: '3d', cam: 'prop_right', spot: 'center', sfx: 'clink', line: 'Every forty-eight hours, each man received two small spoonfuls of tuna, a sip of milk, and a bite of biscuit. They kept the schedule rigid because hunger turns fear into arguments fast.' },
      { mode: 'photo', photoSlot: 'photo_07', caption: 'Atacama Desert Night Shift', kbDir: 1, sfx: 'tick', line: 'Every miner carved out a clear job. Thirty-one-year-old Florencio Ávalos served as Urzúa’s steady second in command, keeping nerves calm and later filming video updates for families above.' },
      { mode: '3d', cam: 'orbit', spot: 'center', sfx: 'tick', line: 'Yonni Barrios, fifty years old, carried six months of nursing training from caring for his elderly mother. He stepped up as the group’s unofficial medic, checking pulses, infections, and hydration daily.' },
      { mode: 'photo', photoSlot: 'photo_09', caption: 'Camp Operations Center', kbDir: -1, sfx: 'tick', line: 'Sixty-three-year-old Mario Gómez, the oldest man trapped underground, set up a quiet corner chapel and kept spirits anchored while José Henríquez led daily group prayers in the dim yellow light.' },
      { mode: '3d', cam: 'prop_back', spot: 'center', sfx: 'tape', line: 'Mario Sepúlveda took charge of the humor and the video journals once cameras arrived, giving families above a familiar energetic voice instead of despair.' },
      { mode: 'photo', photoSlot: 'photo_12', caption: 'Families Waiting at Camp Esperanza', kbDir: 1, sfx: 'tick', line: 'Over those first two weeks, every man lost an average of eight kilograms. Heat and humidity coated their skin in sweat and turned routine cuts into constant medical worries.' },
      { mode: '3d', cam: 'hero_art', spot: 'back', sfx: 'tick', line: 'Yet nobody broke ranks. They split into three daily shifts, swept rock dust off sleeping corners, maintained battery headlamps, and kept listening carefully for the faintest vibration of a drill bit.' },
      { mode: 'photo', photoSlot: 'photo_08', caption: 'Exploratory Borehole Area', kbDir: -1, sfx: 'tick', line: 'By August twentieth, their emergency food was nearly gone. If the surface team missed them for another week, willpower alone would not keep thirty-three hearts beating in the heat.' },
      { mode: '3d', cam: 'pullback', spot: 'back', sfx: 'boom', line: 'Above them, blind rock drilling became a desperate guessing game against outdated maps and seven hundred meters of solid Chilean granite.' },
    ],
  },
  {
    num: 4, title: 'The Note on the Drill Bit', sub: 'August 22, 2010 · 688 Meters Deep',
    beats: [
      { mode: 'card', line: 'Chapter four. The note on the drill bit.' },
      { mode: 'photo', photoSlot: 'photo_04', caption: 'Initial Search Operations', kbDir: -1, sfx: 'tick', line: 'Two days after the first collapse, on August seventh, rescuers tried pushing heavy equipment down a ventilation shaft. A second rock-fall struck immediately, forcing teams to stop every underground entry attempt.' },
      { mode: '3d', cam: 'establish', spot: 'center', sfx: 'boom', line: 'With every tunnel unstable, the Chilean state mining company Codelco stepped in to take over the search. The only safe way to find out whether anyone lived was to drill narrow probes straight through the rock.' },
      { mode: 'photo', photoSlot: 'photo_09', caption: 'Borehole Probe Rigs', kbDir: 1, sfx: 'tick', line: 'Each exploratory borehole measured roughly sixteen centimeters wide. Out-of-date mine maps sent early drill bits drifting off target through layers of dense rock.' },
      { mode: '3d', cam: 'prop_right', spot: 'center', sfx: 'buzz', line: 'On August nineteenth, one probe finally broke into a cavity near where engineers hoped the crew stood. Crews lowered listening gear and pulled up total silence. No knocks. No voices. Hope dipped sharply.' },
      { mode: 'timeline', cardTitle: 'BREAKTHROUGH · AUGUST 22, 2010', items: TIMELINE_COLLAPSE, sfx: 'tick', line: 'Three days later, on August twenty-second, the eighth borehole pushed steadily past six hundred eighty meters. At six hundred eighty-eight meters down, the bit suddenly dropped through empty ceiling rock.' },
      { mode: '3d', cam: 'prop_left', spot: 'center', sfx: 'clink', line: 'Inside the dark ramp near the shelter, the miners had been listening to that metallic whine approach for days. When the steel tip punched through, they rushed forward with insulation tape and red marker ink.' },
      { mode: 'photo', photoSlot: 'photo_10', caption: 'Camp Esperanza Briefing', kbDir: -1, sfx: 'tick', line: 'Up at the rig deck, crew members heard banging echoing back up the hollow drill rod. Slowly, carefully, engineers winched the long string of steel back into the desert daylight.' },
      { mode: '3d', cam: 'orbit', spot: 'center', sfx: 'boom', line: 'Taped firmly to the drill bit sat a small folded piece of paper painted in bold red letters: Estamos bien en el Refugio, los 33. We are well in the refuge, the thirty-three.' },
      { mode: 'photo', photoSlot: 'photo_12', caption: 'Families React at Camp Esperanza', kbDir: 1, sfx: 'tick', line: 'Across the hillside tent city known as Camp Esperanza, tears broke out inside seconds. Relatives who had slept beside cars and campfires for seventeen days finally had proof that every single man lived.' },
      { mode: 'map', cardTitle: 'THE PALOMA LIFELINE SYSTEM', points: MAP_PALOMA, sfx: 'tick', line: 'Finding the men was only half the battle. Engineers quickly widened supply holes to fourteen centimeters and lowered blue plastic tubes nicknamed palomas, Spanish for carrier doves.' },
      { mode: '3d', cam: 'prop_back', spot: 'center', sfx: 'tape', line: 'Each one-and-a-half-meter paloma carried hydration packs, high-protein gel, medicine, letters from home, clean socks, and tiny fiber-optic cameras so doctors could inspect every miner face to face.' },
      { mode: 'photo', photoSlot: 'photo_05', caption: 'Medical & Surface Support', kbDir: -1, sfx: 'tick', line: 'When the first grainy clip reached the surface, Chile saw bearded, sweating men waving straight into the lens. Against almost impossible odds, all thirty-three had survived two weeks with almost no food.' },
      { mode: '3d', cam: 'pullback', spot: 'back', sfx: 'boom', line: 'Now came the harder engineering question: how do you lift thirty-three adult men up nearly seven hundred meters of solid mountain without triggering another deadly collapse?' },
    ],
  },
  {
    num: 5, title: 'Keeping Thirty-Three Alive', sub: 'Medicine, Voice Lines & Camp Esperanza',
    beats: [
      { mode: 'card', line: 'Chapter five. Keeping thirty-three alive.' },
      { mode: 'photo', photoSlot: 'photo_12', caption: 'Voices & Supplies at Camp Esperanza', kbDir: 1, sfx: 'tick', line: 'On August twenty-third, one day after the red note reached daylight, engineers established the very first live voice connection seven hundred meters into the rock. Relatives could finally speak directly to loved ones waiting in the dark.' },
      { mode: '3d', cam: 'prop_left', spot: 'center', sfx: 'tape', line: 'Doctors moved cautiously before sending regular meals. After two weeks of starvation rations, sudden heavy food can shock a weakened stomach, so early palomas carried a five percent glucose solution and anti-ulcer medication.' },
      { mode: 'photo', photoSlot: 'photo_05', caption: 'Medical Team Packing Paloma Tubes', kbDir: -1, sfx: 'tick', line: 'Every blue paloma tube took nearly a full hour to travel down the narrow supply borehole to reach the trapped crew. Solid meals only resumed several days later once physicians cleared each miner individually.' },
      { mode: 'map', cardTitle: 'DAILY SUPPLY & COMMUNICATION LOOP', points: MAP_PALOMA, sfx: 'tick', line: 'Families were allowed to send handwritten letters inside the tubes, though psychologists asked them to keep every message steady and hopeful. Panic travels quickly inside a sealed tunnel with zero exit door.' },
      { mode: 'photo', photoSlot: 'photo_06', caption: 'Surface Medical & Engineering Camp', kbDir: 1, sfx: 'tick', line: 'At first, surface officials hesitated to tell the miners how long drilling might truly require. Worst-case forecasts warned the extraction could stretch all the way until Christmas if hard rock broke drill hammers.' },
      { mode: '3d', cam: 'prop_right', spot: 'center', sfx: 'tick', line: 'On August twenty-fifth, leaders finally briefed the crew honestly about the full timeline and the engineering risks ahead. Chile’s mining minister later reported that the men took the difficult forecast with remarkable calm.' },
      { mode: 'photo', photoSlot: 'photo_10', caption: 'Minister & Medical Briefings', kbDir: -1, sfx: 'tick', line: 'Psychologists and doctors worked around the clock to build structure into every underground day. Rather than leaving the men sitting passively in hot darkness, they treated the crew as essential partners in their own rescue.' },
      { mode: '3d', cam: 'orbit', spot: 'center', sfx: 'clink', line: 'Teams below checked water pumps, cleared rock dust, tracked medical charts with Yonni Barrios, ran electrical lights, and recorded video logs showing their families that morale remained unbroken.' },
      { mode: 'photo', photoSlot: 'photo_12', caption: 'Camp Esperanza · Growing Tent City', kbDir: 1, sfx: 'tick', line: 'Above them in the desert wind, Camp Esperanza grew from a cluster of parked cars into a bustling hillside village. Friends brought canvas tents, kitchens, portable toilets, and makeshift classrooms for miners’ children.' },
      { mode: 'photo', photoSlot: 'photo_09', caption: 'Surface Support Crews & Press', kbDir: -1, sfx: 'tick', line: 'Relatives refused to go home until every single man emerged. María Segovia, sister of one trapped miner, summed up the camp’s rule plainly: there are thirty-three of them, and we leave with the last one.' },
      { mode: 'photo', photoSlot: 'photo_12', caption: 'Waiting Families & Emergency Staff', kbDir: 1, sfx: 'tick', line: 'Between freezing Atacama nights and blistering desert afternoons, government ministers delivered regular technical briefings directly inside the camp so families heard hard engineering updates before journalists did.' },
      { mode: 'photo', photoSlot: 'photo_08', caption: 'Waiting Beside the Drilling Pads', kbDir: -1, sfx: 'tick', line: 'Day twenty-five rolled past. Then day forty. Then day fifty. Down inside the gallery, sweat never dried and the steady whine of giant drills vibrating through stone became the heartbeat of their entire world.' },
      { mode: '3d', cam: 'prop_back', spot: 'center', sfx: 'boom', line: 'Every hour those doctors bought underground gave the surface drilling rigs one more precious meter closer to breaking straight into the ceiling.' },
    ],
  },
  {
    num: 6, title: 'Three Drills, One Race', sub: 'Plan A, Plan B & Plan C',
    beats: [
      { mode: 'card', line: 'Chapter six. Three drills, one race.' },
      { mode: 'map', cardTitle: 'THREE PARALLEL ESCAPE SHAFTS', points: MAP_SHAFT, sfx: 'tick', line: 'Chilean planners studied two earlier miracles: the nineteen sixty-three German mine rescue and the two thousand two Quecreek rescue in Pennsylvania. Instead of gambling on one rig, they launched three separate drills at once.' },
      { mode: 'photo', photoSlot: 'photo_08', caption: 'Historical Mine Rescue Blueprint', kbDir: -1, sfx: 'tick', line: 'In Pennsylvania in two thousand two, rescuers pulled nine coal miners through a narrow flooded borehole inside a steel cage. Nearly forty years before that, West German crews saved eleven miners in Lengede using a tight cylindrical pod lowered through dark stone.' },
      { mode: 'photo', photoSlot: 'photo_04', caption: 'Planning Parallel Redundancy', kbDir: 1, sfx: 'tick', line: 'San José sat far deeper than either earlier incident, through unstable desert rock that had already collapsed twice. Relying on a single drill meant a jammed hammer could cost weeks the trapped men might not survive.' },
      { mode: '3d', cam: 'establish', spot: 'center', sfx: 'boom', line: 'Around the desert hillside, engineers cleared pads and trucked in massive drilling rigs from around the globe. Every day mattered because underground humidity and rock stress kept testing the men.' },
      { mode: 'photo', photoSlot: 'photo_06', caption: 'Multi-Rig Drilling Site', kbDir: 1, sfx: 'tick', line: 'Plan A ran a thirty-one-ton Australian Strata 950 raise borer brought in pieces by convoy from another Chilean copper mine. It targeted a steep vertical shaft seven hundred two meters straight down.' },
      { mode: '3d', cam: 'prop_right', spot: 'center', sfx: 'tick', line: 'Plan C deployed a massive oil-field style RIG-421 aiming slightly shallower at five hundred ninety-seven meters along an eighty-five-degree slant. It chewed wider rock quickly, though hard seams slowed its aim.' },
      { mode: 'photo', photoSlot: 'photo_08', caption: 'Plan B Shaft Staging Deck', kbDir: -1, sfx: 'tick', line: 'Plan B became the surprise front-runner. It used a Schramm T130XD air-core drill widening one of the existing fourteen-centimeter supply boreholes along an eighty-two-degree path totaling six hundred thirty-eight meters.' },
      { mode: '3d', cam: 'prop_left', spot: 'center', sfx: 'buzz', line: 'Working beneath a tight deadline, Plan B had to clear tons of broken stone down into the miners’ tunnel below. Down inside the dark gallery, exhausted men shoveled falling debris away by hand after every shift.' },
      { mode: 'photo', photoSlot: 'photo_09', caption: 'International Engineering Support', kbDir: 1, sfx: 'tick', line: 'Back on the surface, NASA medical and capsule specialists advised Chilean naval engineers building the escape pod at ASMAR shipyards. Teams worked around the clock so the pod and shaft would finish together.' },
      { mode: 'photo', photoSlot: 'photo_11', caption: 'Three Rescue Pods Built: Fénix 1, 2 & 3', kbDir: -1, sfx: 'tick', line: 'Naval workshops did not build just one capsule. They welded three separate pods, Fénix one, two, and three, modeled on the historic Dahlbusch Bomb used in European mine rescues decades earlier.' },
      { mode: 'photo', photoSlot: 'photo_05', caption: 'Fénix 1 Inspection & Testing', kbDir: 1, sfx: 'tick', line: 'Technicians displayed Fénix one directly to journalists and relatives so families could inspect the harnesses and steel roof with their own eyes while engineers prepared Fénix two for the actual vertical hoist.' },
      { mode: 'photo', photoSlot: 'photo_06', caption: 'US$20M Multinational Funding Effort', kbDir: -1, sfx: 'tick', line: 'Private donations covered roughly one-third of the twenty-million-dollar rescue operation, while the Chilean government and mine owners funded the remaining two-thirds. Money never slowed a single drill shift.' },
      { mode: 'photo', photoSlot: 'photo_04', caption: 'Global Technical Advisors', kbDir: 1, sfx: 'tick', line: 'Equipment, drilling engineers, medical consultants, and rescue specialists arrived from South Africa, Australia, the United States, Canada, and across Latin America. Crews worked side by side under a single Chilean command structure.' },
      { mode: '3d', cam: 'orbit', spot: 'center', sfx: 'clink', line: 'Every broken drill hammer meant halting work, pulling hundreds of meters of heavy pipe out into the desert wind, swapping parts, and threading steel back down blindly through dark rock.' },
      { mode: 'photo', photoSlot: 'photo_07', caption: '24-Hour Night Drilling', kbDir: -1, sfx: 'tick', line: 'Floodlights turned the Atacama hillside into a sleepless industrial city. Nearly every Chilean ministry pitched in alongside private contractors and donors covering roughly a third of the twenty-million-dollar bill.' },
      { mode: '3d', cam: 'prop_back', spot: 'center', sfx: 'tape', line: 'Above the drilling rumble sat Camp Esperanza, where families painted signs, organized school tents for children, and watched the meter counters climb inch by inch on a wooden board.' },
      { mode: 'photo', photoSlot: 'photo_10', caption: 'Camp Esperanza Oversight', kbDir: 1, sfx: 'tick', line: 'On October ninth, two months and four days after the collapse, the Schramm T130XD hammer broke cleanly through into the trapped tunnel. Sirens echoed across the desert ridge.' },
      { mode: 'photo', photoSlot: 'photo_08', caption: 'Borehole Inspection & Steel Casing', kbDir: -1, sfx: 'tick', line: 'Even after breakthrough, engineers refused to rush. Cameras scanned the entire jagged borehole to measure how much unstable upper wall required protective steel pipe casing so loose stones could never jam the capsule.' },
      { mode: 'photo', photoSlot: 'photo_06', caption: 'Winch Platform Construction', kbDir: 1, sfx: 'tick', line: 'Early estimates feared up to two hundred meters might need lining, adding up to ninety-six hours. Fortunately, only the top fifty-six meters required steel casing, keeping prep work moving briskly.' },
      { mode: 'photo', photoSlot: 'photo_09', caption: 'Lifting Rig Assembly · Oct 10–12', kbDir: -1, sfx: 'tick', line: 'Next came a heavy concrete anchor pad poured right beside the shaft, followed by forty-eight hours of assembling and load-testing the industrial winch rig that would hold human lives on a single steel cable.' },
      { mode: '3d', cam: 'pullback', spot: 'back', sfx: 'boom', line: 'Plan B had won the race. Yet mining minister Laurence Golborne held firm until every weld, pulley, and backup radio passed inspection.' },
    ],
  },
  {
    num: 7, title: 'Operación San Lorenzo', sub: 'October 12–13, 2010 · The Ascent',
    beats: [
      { mode: 'card', line: 'Chapter seven. Operación San Lorenzo.' },
      { mode: 'photo', photoSlot: 'left_art', caption: 'Fénix 2 Rescue Capsule (Santiago)', kbDir: 1, sfx: 'boom', line: 'Meet Fénix 2, the steel lifeline built by the Chilean Navy with design guidance from NASA. Named after the mythical phoenix rising from ashes, the pod measured just fifty-four centimeters across.' },
      { mode: '3d', cam: 'establish', spot: 'center', sfx: 'boom', line: 'At barely twenty-one inches wide, Fénix 2 left only centimeters of clearance along the jagged borehole. Retractable spring wheels rolled gently along the rock so the capsule would not snag mid-climb.' },
      { mode: 'photo', photoSlot: 'photo_11', caption: 'Fénix 2 Steel Pod Inspection', kbDir: -1, sfx: 'tick', line: 'Inside sat an oxygen supply, soft LED lighting, voice and video links to the command deck, a reinforced roof against falling stones, and an emergency bottom hatch in case a miner ever had to rappel back down.' },
      { mode: 'timeline', cardTitle: 'OPERACIÓN SAN LORENZO · OCT 12–13', items: TIMELINE_RESCUE, sfx: 'tick', line: 'At seven in the evening on Tuesday, October twelfth, officials formally launched Operación San Lorenzo, named after the patron saint of miners. Three hours of final safety checks pushed the first drop past eleven PM.' },
      { mode: '3d', cam: 'prop_left', spot: 'center', sfx: 'clink', line: 'At eleven eighteen PM, experienced Codelco rescuer Manuel González stepped into the narrow white-and-red tube and began an eighteen-minute descent into absolute blackness.' },
      { mode: 'photo', photoSlot: 'photo_07', caption: 'Night Extraction Perimeter', kbDir: 1, sfx: 'tick', line: 'While the cable spooled downward through chilly Atacama air, waiting families and surface engineers broke softly into Chile’s national anthem. At eleven thirty-six PM, González stepped out underground and embraced the crew.' },
      { mode: '3d', cam: 'prop_right', spot: 'center', sfx: 'tape', line: 'Miners climbed up in a carefully ordered sequence: strongest and calmest first to test the ride, followed by older or medically fragile workers, and finally the shift leader last.' },
      { mode: 'photo', photoSlot: 'right_art', caption: 'Surface Extraction · Gobierno de Chile', kbDir: -1, sfx: 'tick', line: 'Thirty-one-year-old Florencio Ávalos rode first through the fifteen-minute climb wearing sunglasses to shield his eyes from desert floodlights after sixty-nine days underground.' },
      { mode: '3d', cam: 'orbit', spot: 'center', sfx: 'tick', line: 'When the steel hatch latched open at the surface and Ávalos stepped out alive, cheers rolled down the valley. More than five million viewers watched live online as the next name moved up the cable.' },
      { mode: 'photo', photoSlot: 'photo_05', caption: 'Medical Check & Family Greeting', kbDir: 1, sfx: 'tick', line: 'One by one, each miner wore heart-rate monitors, oxygen masks, and dark wraparound glasses while doctors checked blood pressure seconds after exit. Every single lift ran cleanly.' },
      { mode: 'photo', photoSlot: 'photo_11', caption: 'Extraction Protocol & Preparation', kbDir: -1, sfx: 'tick', line: 'Six hours before climbing, every man switched onto a liquid diet packed with sugars, minerals, and potassium, swallowed an aspirin to prevent clots, and strapped on a firm waist girdle to keep blood pressure steady.' },
      { mode: 'photo', photoSlot: 'photo_06', caption: 'Continuous 24-Hour Rescue Operation', kbDir: 1, sfx: 'tick', line: 'Moving roughly one meter per second, each climb lasted between nine and eighteen minutes inside twenty-one inches of steel. President Sebastián Piñera stood beside the collar welcoming every single arrival throughout the marathon twenty-four-hour operation.' },
      { mode: 'photo', photoSlot: 'photo_04', caption: 'Selection Order Underground', kbDir: -1, sfx: 'tick', line: 'Officials sent the four fittest miners up first so they could brief engineers on shaft vibration and capsule comfort. Only then did medical teams begin bringing up the oldest and most fragile workers ahead of the stronger crew.' },
      { mode: '3d', cam: 'prop_back', spot: 'center', sfx: 'buzz', line: 'Sixty-three-year-old Mario Gómez emerged weeping onto the metal grate and dropped to his knees on solid desert dirt. Hour after hour through daylight and dusk, the cable never quit.' },
      { mode: 'photo', photoSlot: 'photo_12', caption: 'Final Hours at San José', kbDir: -1, sfx: 'tick', line: 'Late on the night of October thirteenth, shift supervisor Luis Urzúa stepped inside Fénix 2 as the thirty-third and final miner, handing off responsibility after keeping his team together from hour one.' },
      { mode: '3d', cam: 'pullback', spot: 'back', sfx: 'boom', line: 'Every single man who vanished beneath the mountain on August fifth stood breathing under the Atacama stars sixty-nine days later. Not one life lost underground.' },
    ],
  },
  {
    num: 8, title: 'Aftermath & Lessons', sub: 'Accountability & Legacy',
    beats: [
      { mode: 'card', line: 'Chapter eight. Aftermath and lessons.' },
      { mode: 'photo', photoSlot: 'right_art', caption: 'San José Rescue · Oct 13, 2010', kbDir: 1, sfx: 'tick', line: 'Within hours of the final lift, medical checks delivered surprising news. All but two of the men returned home within forty-eight hours, and by October nineteenth every single miner had left the hospital.' },
      { mode: 'photo', photoSlot: 'photo_05', caption: 'Long-Term Health Monitoring', kbDir: -1, sfx: 'tick', line: 'Medical specialists still urged careful follow-up. Weeks spent inside humid darkness with limited movement inevitably risked temporary muscle weakness, bone loss, and lingering eye sensitivity to bright daylight.' },
      { mode: 'photo', photoSlot: 'photo_10', caption: 'Regulatory Overhaul in Chile', kbDir: 1, sfx: 'tick', line: 'Politically, the shock hit immediately. Top leaders inside Chile’s mining safety agency were dismissed, eighteen mines across the country were shut down outright, and roughly three hundred more received urgent closure warnings.' },
      { mode: 'photo', photoSlot: 'photo_09', caption: 'Commission on Work Safety Findings', kbDir: -1, sfx: 'tick', line: 'A national Commission on Work Safety held two hundred four public hearings and reviewed over a hundred citizen proposals, delivering thirty sweeping recommendations ahead of schedule on October twenty-fifth.' },
      { mode: 'photo', photoSlot: 'photo_12', caption: 'Global Viewers & Broadcast Coverage', kbDir: 1, sfx: 'tick', line: 'Around the planet, roughly five point three million people followed the live online stream as capsule after capsule cleared the rock collar. Families watched strangers cheer across continents for thirty-three working miners.' },
      { mode: 'photo', photoSlot: 'photo_07', caption: 'Post-Rescue Public Reflection', kbDir: -1, sfx: 'tick', line: 'Medical professors noted that recovery would not end the morning the hatch swung open. Months in extreme confinement required ongoing checkups for sleep patterns, stress, muscle strength, and healthy sunlight exposure.' },
      { mode: 'photo', photoSlot: 'photo_10', caption: 'Mine Oversight Reform Across Chile', kbDir: 1, sfx: 'tick', line: 'Every regulatory agency across the mining sector faced public scrutiny afterward. Legislators argued that rapid rescue heroics should never become an excuse to leave underfunded inspectors stretching across hundreds of remote mountain sites.' },
      { mode: 'photo', photoSlot: 'photo_08', caption: 'Lasting International Rescue Playbook', kbDir: -1, sfx: 'tick', line: 'Firefighters, cave-rescue divers, and emergency planners around the world still reference the San José command structure whenever crews must coordinate complex underground extractions under intense public pressure.' },
      { mode: 'photo', photoSlot: 'photo_05', caption: 'Teamwork Above & Below Ground', kbDir: 1, sfx: 'tick', line: 'No single machine saved those thirty-three men. Survival came from calm leadership in the dark, stubborn drilling on the hillside, constant medical care through narrow plastic tubes, and families who stayed through sixty-nine desert nights.' },
      { mode: '3d', cam: 'establish', spot: 'center', sfx: 'boom', line: 'Yet once the cameras packed up and Camp Esperanza folded its final canvas tent, harder questions stayed behind in courtrooms and mining towns across Chile.' },
      { mode: 'photo', photoSlot: 'photo_10', caption: 'Post-Rescue Command Review', kbDir: -1, sfx: 'tick', line: 'How could a mine cited forty-two times for breaking safety rules operate without a usable escape ladder? And why did the Atacama Region leave just three inspectors covering nearly nine hundred sites?' },
      { mode: '3d', cam: 'prop_left', spot: 'center', sfx: 'clink', line: 'Investigations and civil lawsuits stretched out for three full years. In August twenty thirteen, Chilean prosecutors closed the criminal inquiry into the collapse without filing criminal charges against the owners.' },
      { mode: 'photo', photoSlot: 'left_art', caption: 'Fénix 2 Preserved in Santiago', kbDir: 1, sfx: 'tick', line: 'That outcome angered many relatives, yet the rescue itself permanently reshaped emergency planning worldwide. Mines and rescue agencies studied Chile’s playbook of parallel drilling, rapid supply lines, and disciplined medical pacing.' },
      { mode: '3d', cam: 'prop_right', spot: 'center', sfx: 'tick', line: 'Fénix 2 went on public display in Santiago as a reminder that stubborn engineering, honest teamwork, and outside help from places like NASA can pull ordinary people back from impossible depths.' },
      { mode: 'photo', photoSlot: 'hero_art', caption: 'San José Mine Site · Chile', kbDir: -1, sfx: 'tick', line: 'Today, the desert road north of Copiapó sits quiet again. The drilling pads are calm, and the families who refused to leave the hillside are back home raising their children above ground.' },
      { mode: '3d', cam: 'orbit', spot: 'center', sfx: 'tape', line: 'Every rescue team knows the math of disaster turns brutal fast when safety ladders go missing and warnings collect dust. San José showed both the cost of cutting corners and the power of refusing to quit.' },
      { mode: 'photo', photoSlot: 'photo_04', caption: 'Atacama Desert · Remembered', kbDir: 1, sfx: 'tick', line: 'Seventeen days of total silence ended with a single red note taped to a drill bit. Fifty-two days later, thirty-three names returned into the night air alive.' },
      { mode: '3d', cam: 'pullback', spot: 'back', sfx: 'boom', line: 'That note still captures the whole operation in seven simple Spanish words: Estamos bien en el Refugio, los 33. Subscribe for the next animated real-life rescue and police case breakdown.' },
    ],
  },
];

// Build full long documentary case JSON (7 chapters, ~90 richly paced beats + card openers)
export function getFlagshipLongCase() {
  const shots = [];
  for (const ch of CHAPTERS) {
    const label = `CH ${String(ch.num).padStart(2, '0')} · ${ch.title.toUpperCase()}`;
    for (const b of ch.beats) {
      shots.push({
        ...b,
        chapterLabel: label,
        cardTitle: b.mode === 'card' ? ch.title : b.cardTitle,
        caption: b.mode === 'card' ? ch.sub : b.caption,
      });
    }
  }
  return {
    id: 'san-jose-mine-rescue-2010',
    title: '2010 San José Mine Rescue',
    subtitle: '69 DAYS UNDERGROUND · CHILE',
    world: 'rescue',
    gender: 'male',
    voice: 'en-US-AndrewNeural',
    rate: '-8%',
    label: 'RESCUE 33',
    pedestalProps: ['capsule', 'radio', 'medkit', 'map_board'],
    photos: FLAGSHIP_PHOTOS,
    shots,
    chapters: CHAPTERS.map((c) => ({ num: c.num, title: c.title })),
  };
}

// Companion 45-55s vertical teaser Short about the exact same case
export function getFlagshipShortCase() {
  return {
    id: 'san-jose-mine-rescue-2010-short',
    title: '69 Days Underground',
    subtitle: 'SAN JOSÉ MINE · CHILE 2010',
    world: 'rescue',
    gender: 'male',
    voice: 'en-US-AndrewNeural',
    rate: '+8%',
    label: 'RESCUE 33',
    pedestalProps: ['capsule', 'radio', 'medkit', 'map_board'],
    photos: FLAGSHIP_PHOTOS.slice(0, 3),
    shots: [
      { mode: '3d', cam: 'establish', spot: 'center', sfx: 'boom', line: 'Thirty-three miners vanished seven hundred meters beneath Chile’s Atacama Desert in twenty ten.' },
      { mode: '3d', cam: 'prop_left', spot: 'center', sfx: 'clink', line: 'They ran to the emergency ladder and found nothing but an empty rock shaft.' },
      { mode: '3d', cam: 'prop_right', spot: 'center', sfx: 'tick', line: 'With two days of food, they stretched tuna and milk across seventeen silent days.' },
      { mode: '3d', cam: 'hero_art', spot: 'back', sfx: 'buzz', line: 'Up above, blind drills poked straight through granite using outdated mine maps.' },
      { mode: '3d', cam: 'prop_back', spot: 'center', sfx: 'tape', line: 'Then the eighth drill broke through and returned with a red note taped to steel.' },
      { mode: '3d', cam: 'left_art', spot: 'left', sfx: 'tick', line: 'All thirty-three were alive, kicking off a sixty-nine-day race using three giant rigs.' },
      { mode: '3d', cam: 'orbit', spot: 'center', sfx: 'clink', line: 'One narrow fifty-four-centimeter steel capsule pulled them out one by one overnight.' },
      { mode: '3d', cam: 'right_art', spot: 'right', sfx: 'boom', line: 'How did every single man survive? Watch the full animated case breakdown on our channel.' },
    ],
  };
}

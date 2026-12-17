// The game's recorded score: orchestral tracks made for this game with ElevenLabs Music (tools/music/gen.mjs), kept
// under music/<id>.mp3. Each track belongs to a cue (an area, a kind of battle, a character's theme, a stinger), and a
// cue with several tracks plays them in turn, so a place or a kind of fight does not repeat one piece for hours.
// pickCue(ctx) says which cue fits what the player is doing; game/sound.js plays it and falls back to the generative
// score (audio/sound.js MOODS) where a cue has no track yet. Everything here is this game's own music; the prompts
// describe a style and never name or imitate a real piece.

const LOOP = 'Seamless loop for a video game: starts right away with the full arrangement, no intro fade-in, no ending, no fade-out. Instrumental, cinematic, high production value.';
const VOICE = 'Wordless choir only (no lyrics, no words, no solo singer). Seamless loop for a video game: starts right away with the full arrangement, no intro fade-in, no ending, no fade-out. Cinematic, high production value.';

// sec: length asked of the generator; wave: which month's credits make it (1 first); vocal: allow a wordless choir.
export const TRACKS = [
  // ---- the title
  { id: 'title', cue: 'title', sec: 90, wave: 1, vocal: true, prompt: 'Main title theme for a dark fantasy anime RPG about an undead overlord who rules a great underground tomb and sets out to conquer a new world. Grand, ominous symphonic orchestra: slow pipe organ chords, deep low brass, bowed contrabasses, tolling bells, a powerful wordless mixed choir on long vowels, then a soaring majestic string melody. D minor, 70 BPM, gothic, regal, awe-inspiring.' },

  // ---- the borderlands and the wild
  { id: 'fields_day_1', cue: 'fields_day', sec: 75, wave: 1, prompt: 'Adventurous pastoral fantasy overworld music for a medieval kingdom\'s open grasslands and farm roads by day. Warm Celtic-tinged orchestral folk: acoustic guitar and harp arpeggios, tin whistle and solo violin carrying a hopeful wandering melody, light frame drum, lush string pads, gentle horn countermelody. G major, 92 BPM, a long journey under wide skies.' },
  { id: 'fields_day_2', cue: 'fields_day', sec: 90, wave: 2, prompt: 'Sweeping adventure overworld theme for a reincarnated hero travelling a beautiful fantasy world: full orchestra with piano, soaring strings and French horns, bright woodwinds, rolling timpani, an uplifting memorable melody full of wonder and freedom. D major, 100 BPM.' },
  { id: 'fields_day_3', cue: 'fields_day', sec: 90, wave: 2, prompt: 'Gentle travelling music for a wandering adventurer on a sunny country road: fingerpicked acoustic guitar, accordion, flute and pizzicato strings, soft hand percussion, a light carefree melody with a hint of nostalgia. A major, 96 BPM.' },
  { id: 'fields_night_1', cue: 'fields_night', sec: 75, wave: 1, prompt: 'Quiet nocturne for open fields at night in a dark fantasy world. Solo cello and soft felt piano over sustained muted strings, celesta glints like stars, a distant low French horn, faint unsettling harp harmonics hinting at unseen monsters. A minor, 60 BPM, lonely, beautiful, a little uneasy.' },
  { id: 'fields_night_2', cue: 'fields_night', sec: 90, wave: 2, prompt: 'Moonlit wilderness at night: slow ambient orchestral with alto flute melody, soft string harmonics, low clarinet, gentle harp, a calm but watchful mood under a sky full of stars. E minor, 58 BPM.' },
  { id: 'forest_1', cue: 'forest', sec: 75, wave: 1, prompt: 'Mysterious ancient forest exploration theme for a vast wild woodland full of beasts and old magic. Woodwinds (alto flute, clarinet, bassoon) weaving a curious melody, pizzicato strings, marimba and hand drums, wooden percussion, low string drones, bird-like piccolo calls. E dorian, 84 BPM, wonder mixed with caution.' },
  { id: 'katze_1', cue: 'katze', sec: 60, wave: 1, prompt: 'Haunted fog-covered plains where the undead rise. Eerie dark ambient orchestral horror: dissonant string clusters, col legno ticks, slow detuned bells tolling far away, breathy low flutes, a rumbling sub-bass pulse, ghostly wind. C minor, 50 BPM, dread and decay.' },
  { id: 'dungeon_1', cue: 'dungeon', sec: 60, wave: 1, prompt: 'Underground cave and crypt exploration music. Dark ambient orchestral: low drones, slow bowed bass, dripping percussion (water droplets, small metallic hits), sparse piano notes deep in reverb, distant rumbles and creaks, tension that never resolves. D minor, 60 BPM, claustrophobic and dangerous.' },
  { id: 'lake_1', cue: 'lake', sec: 75, wave: 2, prompt: 'Tribal marshland theme for proud lizard-folk villages on a great lake: deep frame drums and log drums, wooden flutes, throat-like low drones, marimba, reeds and water sounds woven into an orchestral bed, a warrior people\'s dignity. D minor pentatonic, 90 BPM.' },
  { id: 'mountains_1', cue: 'mountains', sec: 75, wave: 2, prompt: 'Cold mountain foothills theme: icy high strings, solemn horn calls echoing between peaks, low male-choir-like pads, harp, chimes like falling snow, vast and austere. F minor, 66 BPM.' },
  { id: 'road_1', cue: 'road', sec: 75, wave: 2, prompt: 'Long-road travel music for a wagon journey between distant nations: trotting rhythm on strings and hand drums, acoustic guitar, hurdy-gurdy, flute and fiddle melody, a sense of distance and new lands ahead. E major, 104 BPM.' },

  // ---- towns and nations
  { id: 'village_1', cue: 'village', sec: 60, wave: 1, prompt: 'Cozy medieval farming village theme. Gentle folk band: lute and acoustic guitar, fiddle and recorder melody, accordion pads, light tambourine, warm cello bass. F major, 100 BPM, peaceful daily life, homes and friendly villagers, the calm before danger.' },
  { id: 'erantel_1', cue: 'erantel', sec: 75, wave: 1, prompt: 'Bustling fortified medieval trade city theme for an adventurers\' guild town on the frontier. Lively orchestral with folk color: marching snare and tambourine, pizzicato strings, bassoon and oboe bouncing melody, brass fanfare accents, lute strums, market energy. D mixolydian, 108 BPM.' },
  { id: 'town_night_1', cue: 'town_night', sec: 75, wave: 2, prompt: 'A walled medieval city at night: tavern warmth spilling into quiet streets, soft lute and nylon guitar, muted strings, a lonely clarinet melody, gentle frame drum, lanterns and watchmen. A minor, 72 BPM.' },
  { id: 'inn_1', cue: 'inn', sec: 75, wave: 2, prompt: 'Rowdy fantasy tavern music: fiddle reel, accordion, bodhran, hand claps, mandolin, a cheerful dancing melody, adventurers drinking after a quest. G major, 124 BPM.' },
  { id: 'capital_1', cue: 'capital', sec: 75, wave: 1, prompt: 'Royal capital of a decaying human kingdom. Regal but melancholic orchestral: noble brass chorale, harpsichord and strings, a proud yet tired melody, an undercurrent of intrigue in low clarinets and tremolo violas, timpani. B-flat minor, 84 BPM, palace politics, nobles plotting, a kingdom past its glory.' },
  { id: 'empire_1', cue: 'empire', sec: 75, wave: 2, prompt: 'Imperial capital of a strong, disciplined empire ruled by a brilliant young emperor: confident martial orchestral, crisp snare, bold trumpets and horns, driving low strings, a proud forward-marching melody, order and ambition. C major/minor, 112 BPM.' },
  { id: 'holy_1', cue: 'holy', sec: 75, wave: 2, prompt: 'Holy city of a zealous theocracy: sacred and austere, solemn pipe organ, Gregorian-like male chant pads, high strings like light through stained glass, bells, beautiful yet cold and fanatical. E-flat major, 62 BPM.' },
  { id: 'dwarves_1', cue: 'dwarves', sec: 75, wave: 2, prompt: 'Great dwarven city carved inside a mountain: deep low brass and male-choir-like drones, anvil and hammer percussion in rhythm, sturdy marching strings, a stout proud melody on horns, echoing stone halls and forges. D minor, 96 BPM.' },
  { id: 'council_1', cue: 'council', sec: 75, wave: 2, prompt: 'A city of many races ruled by ancient dragon lords: majestic and exotic orchestral, oud and dulcimer colors over sweeping strings, distant dragon-like low horns, harp, a wise and ancient melody, many peoples living together. A harmonic minor, 88 BPM.' },
  { id: 'arena_1', cue: 'arena', sec: 75, wave: 2, prompt: 'Arena concourse before the games: excited orchestral with crowd-like drums, brass fanfares, anticipation building in strings, gladiators preparing, the roar of the stands waiting. D major, 116 BPM.' },

  // ---- the Tomb
  { id: 'tomb_1', cue: 'tomb', sec: 60, wave: 1, prompt: 'The halls of a vast underground great tomb ruled by an undead sorcerer and his loyal monstrous servants. Gothic and majestic yet chilling: slow pipe organ, low choir-like drones, harpsichord ostinato, tolling bells, deep cellos, a sense of overwhelming power and immaculate order. C-sharp phrygian, 66 BPM.' },
  { id: 'tomb_suite_1', cue: 'tomb_suite', sec: 75, wave: 2, prompt: 'Luxurious royal suite deep inside a great tomb: elegant chamber music, string quartet and harpsichord, a graceful aristocratic melody, refined maids and butlers, polished marble and gold, quietly unsettling under the beauty. B-flat major, 92 BPM.' },
  { id: 'tomb_glacier_1', cue: 'tomb_glacier', sec: 75, wave: 2, prompt: 'Frozen glacier floor inside a great tomb: crystalline celesta and glass harmonica, icy high string harmonics, slow low brass, howling cold wind, a stern warrior-like melody of ice. F-sharp minor, 60 BPM.' },
  { id: 'tomb_jungle_1', cue: 'tomb_jungle', sec: 75, wave: 2, prompt: 'Artificial jungle and great amphitheatre inside a tomb, kept by dark-elf twins and their beasts: exotic percussion, marimba, wooden flutes, playful yet dangerous pizzicato, lush strings, animal-like brass calls. G dorian, 104 BPM.' },

  // ---- battles
  { id: 'battle_1', cue: 'battle', sec: 75, wave: 1, prompt: 'Driving fantasy RPG battle theme for fights against monsters on the open road. Energetic full orchestra: relentless string ostinato, punchy brass stabs, heroic horn melody, taiko and orchestral percussion, cymbal swells. E minor, 150 BPM, intense but adventurous.' },
  { id: 'battle_2', cue: 'battle', sec: 75, wave: 1, prompt: 'Hybrid orchestral rock anime battle theme: overdriven electric guitar riffs and live rock drums fused with soaring strings and brass, fast synth arpeggio, bold melodic hook, a key change for excitement. D minor, 160 BPM, a hero fighting with style and confidence.' },
  { id: 'battle_3', cue: 'battle', sec: 75, wave: 1, prompt: 'Celtic folk-orchestral battle theme: fast fiddle and tin whistle melody over galloping strings, bodhran and taiko drums, brass countermelody, driving cello rhythm, adventurous and fierce. A minor, 140 BPM, a party of adventurers fighting together in the wilds.' },
  { id: 'battle_4', cue: 'battle', sec: 75, wave: 2, prompt: 'Fast-paced anime action battle: piano and string staccato runs, electric bass, punchy drums, brass hits, a catchy heroic melody passed between violins and trumpets. F-sharp minor, 168 BPM.' },
  { id: 'battle_5', cue: 'battle', sec: 75, wave: 2, prompt: 'Tense skirmish music for an ambush on the road: low ostinato strings, war drums, aggressive horns, snarling cellos, a rising sense of danger, scrappy and gritty. C minor, 138 BPM.' },
  { id: 'boss_1', cue: 'battle_boss', sec: 90, wave: 1, vocal: true, prompt: 'Epic boss battle theme for a dark fantasy anime. Massive symphonic orchestra and a wordless choir chanting powerful vowels, thunderous taiko and timpani, heavy low brass, frantic strings, distorted electric guitar under the orchestra, relentless and overwhelming. C minor, 150 BPM, facing a terrifying foe far stronger than you.' },
  { id: 'boss_2', cue: 'battle_boss', sec: 90, wave: 1, prompt: 'Dark gothic boss battle: pounding pipe organ riff, aggressive staccato strings, blaring French horns and trombones, choir-like pads, heavy war drums, harpsichord flourishes, menacing and grand. F-sharp minor, 140 BPM, a duel against a monstrous champion.' },
  { id: 'boss_3', cue: 'battle_boss', sec: 90, wave: 2, vocal: true, prompt: 'Colossal titan-scale battle anthem: huge hybrid orchestra with heavy rock drums and guitars, a thundering wordless choir, brass blasting a defiant melody, strings in furious sixteenths, humanity fighting a monstrous giant against all odds. G minor, 156 BPM.' },
  { id: 'story_1', cue: 'battle_story', sec: 90, wave: 1, prompt: 'Emotional epic story battle theme for a pivotal fight in an anime: urgent strings, huge cinematic percussion, a heroic brass melody, soaring violins, piano driving eighth notes, fighting for something that matters against the odds. B minor, 145 BPM, desperate and heroic.' },
  { id: 'story_2', cue: 'battle_story', sec: 90, wave: 2, vocal: true, prompt: 'Climactic anime story battle with a wordless choir: tragic yet defiant, sweeping strings, pounding drums, brass carrying a resolute theme, piano and choir rising together, a turning point in the story. D minor, 140 BPM.' },
  { id: 'battle_tomb_1', cue: 'battle_tomb', sec: 75, wave: 1, prompt: 'Battle inside a great tomb of the undead against its terrifying guardians: overwhelming dread, sinister harpsichord and pipe organ, fast dissonant strings, crushing low brass clusters, metallic percussion, choir-like drones, hopelessness. C-sharp minor, 138 BPM.' },
  { id: 'battle_undead_1', cue: 'battle_undead', sec: 60, wave: 1, prompt: 'Horror battle music against hordes of skeletons, zombies and wraiths: frantic col legno strings, scraping effects, bone-like woodblock and xylophone, ominous low brass, pounding drums, eerie high violin glissandi. G minor, 146 BPM, macabre and frantic.' },
  { id: 'battle_arena_1', cue: 'battle_arena', sec: 60, wave: 1, prompt: 'Gladiator arena battle theme in a grand coliseum: roaring heroic brass fanfares, big war drums and snare, driving strings, a confident showman melody, the feeling of a cheering crowd. D minor, 132 BPM, spectacle and glory.' },
  { id: 'battle_war_1', cue: 'battle_war', sec: 60, wave: 1, prompt: 'Large-scale war battle music for armies clashing on a battlefield: martial snare and field drums, marching low strings, heavy brass chorale, battle horns calling, a tense ostinato building, epic and grim. E minor, 120 BPM, thousands of soldiers, kingdoms at war.' },

  // ---- characters' themes (when you talk with them, fight them, or they are in a scene)
  { id: 'theme_ainz', cue: 'theme_ainz', sec: 75, wave: 1, vocal: true, prompt: 'Theme of an undead sorcerer king, supreme ruler of a great tomb: slow, majestic and sinister. Deep pipe organ, low brass and contrabassoons, tolling bells, a solemn wordless choir, strings rising into overwhelming grandeur, a regal yet chilling melody. D minor, 66 BPM, absolute power and quiet menace.' },
  { id: 'theme_guardians', cue: 'theme_guardians', sec: 75, wave: 1, prompt: 'Theme for the elegant, deadly servants of an undead overlord\'s tomb: a dark aristocratic waltz in 3/4 with harpsichord, string quartet and celesta, a refined but menacing melody, low pizzicato bass, hints of pipe organ, beautiful and cruel. G minor, 108 BPM.' },
  { id: 'theme_gazef', cue: 'theme_gazef', sec: 60, wave: 1, prompt: 'Theme of a noble warrior captain, the strongest swordsman of a human kingdom, loyal and honorable to the end: solo French horn melody over warm strings, snare rolls, a steadfast brass chorale, a proud heroic line with a touch of sorrow. E-flat major, 84 BPM.' },
  { id: 'theme_clementine', cue: 'theme_clementine', sec: 60, wave: 1, prompt: 'Theme of a psychotic, giggling assassin from a dark death cult: twisted music box and toy piano melody, detuned celesta, sharp staccato strings, sudden dissonant stabs, creeping bass clarinet, playful yet deranged and dangerous. B minor, 118 BPM.' },
  { id: 'theme_brain', cue: 'theme_brain', sec: 60, wave: 1, prompt: 'Theme of a proud wandering swordsman obsessed with being the strongest blade: tense bamboo flute and koto-like plucked strings blended with orchestral strings, taut taiko hits, a focused lonely melody, the calm before a single lightning-fast draw. D minor, 96 BPM.' },
  { id: 'theme_jaldabaoth', cue: 'theme_jaldabaoth', sec: 75, wave: 1, prompt: 'Theme of a demon emperor who sets a royal capital ablaze: infernal and grandiose. Pounding war drums, roaring low brass, frantic tremolo strings, pipe organ, choir-like swells, a sinister melody with a chromatic descent, a burning city. F minor, 128 BPM.' },
  { id: 'theme_renner', cue: 'theme_renner', sec: 60, wave: 1, prompt: 'Theme of a beautiful golden princess who hides a cold, calculating mind: delicate piano and harp melody that sounds sweet and innocent, celesta and soft strings, slowly revealing unsettling dissonant harmonies underneath, low clarinet shadows. A-flat major with minor turns, 76 BPM.' },
  { id: 'theme_hamsuke', cue: 'theme_hamsuke', sec: 45, wave: 1, prompt: 'Comedic heroic theme for a giant fluffy hamster-like beast who calls itself the Wise King of the Forest: bouncy bassoon and tuba, pizzicato strings, playful xylophone, pompous mock-heroic brass fanfares, light snare. C major, 116 BPM, funny but puffed-up with pride.' },
  { id: 'theme_six_arms', cue: 'theme_six_arms', sec: 60, wave: 2, prompt: 'Theme of a crime syndicate\'s six deadliest fighters in the back alleys of a royal capital: dark jazz-noir bass, brushed drums, muted trumpet over tense orchestral strings, sly and dangerous. E minor, 110 BPM.' },
  { id: 'theme_lizardmen', cue: 'theme_lizardmen', sec: 60, wave: 2, prompt: 'Theme of proud lizard-folk warriors defending their tribes: tribal drums, deep horn calls, wooden flutes and a noble orchestral melody of courage and brotherhood. D minor, 100 BPM.' },
  { id: 'theme_blue_roses', cue: 'theme_blue_roses', sec: 60, wave: 2, prompt: 'Theme of a famous party of adamantite-ranked heroines: bright heroic orchestral, soaring violins and trumpets, galloping rhythm, confident and noble, with a mysterious celesta turn for their vampire mage. B-flat major, 126 BPM.' },
  { id: 'theme_theocracy', cue: 'theme_theocracy', sec: 60, wave: 2, prompt: 'Theme of a fanatical theocracy\'s secret holy scripture squad: solemn chant-like pads, cold pipe organ, militant snare, brass chorale of zealotry, beautiful and ruthless. E minor, 96 BPM.' },

  // ---- stingers
  { id: 'sting_victory', cue: 'sting_victory', sec: 10, wave: 1, sting: true, prompt: 'Short triumphant victory fanfare for a dark fantasy anime RPG after winning a battle. Bold brass, timpani roll, full string orchestra, a brief heroic choir swell, ends on a resolved major chord. Instrumental, cinematic, high production value.' },
  { id: 'sting_defeat', cue: 'sting_defeat', sec: 10, wave: 1, sting: true, prompt: 'Short somber defeat cue for an RPG game over: slow descending low strings and a mournful solo horn, a final hollow timpani hit, a dark minor chord that fades away. Instrumental, cinematic.' },
  { id: 'sting_levelup', cue: 'sting_levelup', sec: 10, wave: 1, sting: true, prompt: 'Short bright level-up jingle for a fantasy RPG: rising harp glissando, sparkling celesta and glockenspiel, a triumphant brass and string chord that rings out. Instrumental, cinematic.' },
];

export const trackPrompt = (t) => `${t.prompt} ${t.sting ? '' : t.vocal ? VOICE : LOOP}`.trim();
export const trackFile = (t) => `music/${t.id}.mp3`;

// A cue with no track of its own yet borrows its nearest neighbour's; null means the generative score.
export const FALLBACK = {
  fields_day: null, fields_night: 'fields_day', forest: 'fields_day', katze: 'dungeon', dungeon: null, lake: 'forest', mountains: 'fields_night', road: 'fields_day',
  village: 'fields_day', erantel: 'village', town_night: 'fields_night', inn: 'village', capital: 'erantel', empire: 'capital', holy: 'capital', dwarves: 'dungeon', council: 'capital', arena: 'erantel',
  tomb: null, tomb_suite: 'theme_guardians', tomb_glacier: 'tomb', tomb_jungle: 'tomb',
  battle: null, battle_boss: 'battle_story', battle_story: 'battle', battle_tomb: 'battle_boss', battle_undead: 'battle', battle_arena: 'battle', battle_war: 'battle_story',
  theme_ainz: 'tomb', theme_guardians: 'tomb', theme_six_arms: 'capital', theme_lizardmen: 'lake', theme_blue_roses: 'capital', theme_theocracy: 'holy',
};

// Monsters (data/monsters.js ids) and people (npc ids and names) with a theme of their own.
export const THEMES = {
  theme_ainz: ['ainz', 'Ainz Ooal Gown', 'Momon'],
  theme_guardians: ['shalltear', 'albedo', 'cocytus', 'demiurge', 'aura', 'mare', 'sebas', 'entoma', 'narberal', 'lupusregina', 'yuri', 'solution', 'cz', 'pandora', 'neuronist', 'victim', 'vampire_bride', 'eight_edge'],
  theme_gazef: ['gazef', 'Gazef Stronoff'],
  theme_clementine: ['clementine', 'khajit', 'Clementine'],
  theme_brain: ['brain', 'Brain Unglaus'],
  theme_jaldabaoth: ['jaldabaoth', 'Jaldabaoth'],
  theme_renner: ['renner'],
  theme_hamsuke: ['hamsuke', 'Wise King of the Forest'],
  theme_six_arms: ['zero', 'succulent', 'peshurian', 'malmvist', 'edstrom', 'davernoch'],
  theme_lizardmen: ['zaryusu', 'zenberu'],
  theme_blue_roses: ['lakyus', 'evileye', 'gagaran', 'tia', 'tina'],
  theme_theocracy: ['nigun'],
};
const THEME_OF = new Map(Object.entries(THEMES).flatMap(([cue, ids]) => ids.map((id) => [String(id).toLowerCase(), cue])));
export const themeOf = (name) => (name ? THEME_OF.get(String(name).toLowerCase()) || null : null);

// Undead foes make an undead fight (data/monsters.js marks them by family or tag).
const UNDEAD = /skeleton|zombie|ghoul|wraith|ghost|lich|undead|bone|death|spectre|specter|wight|vampire|mummy|revenant|elder/i;

// Which cue fits: ctx is the sound context (game.js soundCtx) with a few more fields from there: battleKind,
// foeIds, areaCue. The order is a cinematic's own mood, a character's theme, the kind of fight, the place.
export function pickCue(ctx) {
  if (!ctx || ctx.scene === 'title') return 'title';
  if (ctx.mood === 'throne') return 'theme_ainz';
  if (ctx.battle) {
    for (const id of ctx.foeIds || []) { const t = themeOf(id); if (t) return t; }
    const k = ctx.battleKind;
    if (k === 'arena') return 'battle_arena';
    if (k === 'war') return 'battle_war';
    if (k === 'tomb' || ctx.nazarick) return ctx.boss ? 'battle_boss' : 'battle_tomb';
    if (ctx.boss) return 'battle_boss';
    if (k === 'story') return 'battle_story';
    if (k === 'undead') return 'battle_undead';
    return 'battle';
  }
  if (ctx.mood === 'battle') return 'battle_story';
  if (ctx.mood === 'boss') return 'battle_boss';
  for (const c of ctx.characters || []) { const t = themeOf(c); if (t) return t; }
  const night = ctx.hour < 5.5 || ctx.hour >= 20;
  const a = ctx.areaCue;
  if (a) return night && a === 'erantel' ? 'town_night' : a;
  if (ctx.under) return 'dungeon';
  return night ? 'fields_night' : 'fields_day';
}

// The area cue for a place: the names the HUD shows (world/geo.js regionName, a city's district names, the Tomb's
// rooms) and the region of a foreign city (game.city.region).
export function areaCue({ region, name = '', place } = {}) {
  const n = String(name);
  if (region === 'nazarick' || /^Nazarick:/.test(n)) {
    if (/Ninth Floor|Royal Suite/.test(n)) return 'tomb_suite';
    if (/Throne Room/.test(n)) return 'theme_ainz';
    if (/Fifth Floor/.test(n)) return 'tomb_glacier';
    if (/Sixth Floor/.test(n)) return 'tomb_jungle';
    return 'tomb';
  }
  if (region === 'capital') return 'capital';
  if (region === 'arwintar') return /arena|Arena|Colosseum|Coliseum/.test(n) ? 'arena' : 'empire';
  if (region === 'theocracy') return 'holy';
  if (region === 'dwarves' || region === 'berkana') return 'dwarves';
  if (region === 'argland') return 'council';
  if (region === 'road') return 'road';
  if (/Arena|Colosseum|Coliseum/.test(n)) return 'arena';
  if (/Waystation|Inn\b|Tavern/.test(n)) return 'inn';
  if (place === 'erantel' || n === 'E-Rantel') return 'erantel';
  if (place === 'carne' || place === 'hollin' || /Carne|Hollin/.test(n)) return 'village';
  if (place === 'waystation') return 'inn';
  if (/Strange Tomb|eerie mound/.test(n)) return 'tomb';
  if (/Village$/.test(n) && /Claw|Fang|Tail|Eye|Tusk/.test(n)) return 'lake';
  if (/Great Lake|Lakeshore/.test(n)) return 'lake';
  if (/Katze/.test(n)) return 'katze';
  if (/Crypt|Mine|Cave|Hollow/.test(n)) return 'dungeon';
  if (/Forest|Goblin/.test(n)) return 'forest';
  if (/Foothills/.test(n)) return 'mountains';
  if (/Road \(to/.test(n)) return 'road';
  return null;
}

// The tracks a cue can play, following FALLBACK when it has none (have: the ids with a file).
export function cueTracks(cue, have) {
  for (let c = cue, n = 0; c && n < 8; c = FALLBACK[c], n++) {
    const list = TRACKS.filter((t) => t.cue === c && have.has(t.id));
    if (list.length) return list;
  }
  return [];
}

export { UNDEAD };

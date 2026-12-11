// The Sixth Floor's people (Stage 3 of the Nazarick expansion): who lives in the Jungle and its Amphitheatre, how
// this game draws each of them, and where each of them is at every hour (game/sixth.js puts them on the floor when
// you are there; whereNow answers for them when you are not).
//
// The rules are data/ninth_folk.js's:
//  - Facts (race, sex, role, duty, who made them) are data/canon_db.js's. Where the story does not establish
//    something, `unknown` says so, and the figure is this game's own interpretation (`drawn`).
//  - The twins are drawn with the figures this game built for the Throne Room (render/guardians.js), from what the
//    story establishes about them; Fenrir and Pinison are this game's own figures, built the same way. Three more of
//    Aura's beasts (a horned beast, a tusked boar, a grey wolf) are this game's own creatures altogether: the story
//    says she keeps many and names a few, and these are none of the named ones.
//  - Their days are this game's own: the story gives them their duties, not timetables. The dates they are away, and
//    the day Pinison comes to the floor, follow this game's timeline (sim/director.js), not dates the story gives.
//  - Every line is written for this game.
//
// Not here: Quadracile, whom the story names among Aura's beasts, but whose kind and looks this game could not
// confirm (data/nazarick_folk.js); it is not drawn rather than drawn wrong. The golems that fill the Amphitheatre's
// seats are part of the building (world/tomb.js), not people.
import { SIXTH_PLACES } from '../world/tomb.js';
import { household } from './household.js';
import { awayDays } from './named_days.js';

export const PINISON_DAY = 75; // the day the dryad comes to the floor (this game's date)

// id; folk (data/nazarick_folk.js and canon_db.js id); figure (the body this game draws them with); preset (a
// figure of render/models.js PRESETS instead); beast (a quadruped of render/models.js, and its options, or a look:
// the body of a magical beast, render/beasts.js, in that look); record (their record, for one of this game's own
// with no record in data/canon_db.js of their own); sex; rank
// (who bows to whom); speed; look; drawn; unknown; away; from; home; day; follows; lines; duty: as in
// data/ninth_folk.js.
export const SIXTH_FOLK = [
  { id: 'aura', folk: 'aura', name: 'Aura Bella Fiora', preset: 'aura', figure: 'dark_elf', sex: 'f', rank: 5, speed: 3, home: 'tree',
    away: awayDays('aura'), // the days her orders take her off the floor, Fenrir with her (data/named_days.js)
    drawn: 'The figure this game drew for the Throne Room, from what the story establishes: a dark-elf girl with short gold hair, long ears and odd eyes (the right green, the left blue), a white vest edged in gold over sleeves of red dragon scale, white trousers, a whip coiled at her hip and a bow.',
    unknown: [],
    day: [[0, 6, 'tree', 'asleep in the Giant Tree', 'sleep'], [6, 7, 'tree_out', 'feeding Fenrir at the foot of the tree', 'work'],
      [7, 11, 'arena', 'training the floor\'s beasts on the arena sand', 'work'],
      [12, 16, ['jungle_w', 'pond', 'jungle_e', 'orchard'], 'looking in on every beast on the floor'],
      [16, 17, 'arena', 'putting the beasts through their paces', 'work'], [18, 19, 'arena', 'putting the beasts away for the night', 'work'],
      [20, 22, 'tree', 'at home in the Giant Tree'], [22, 24, 'tree', 'asleep in the Giant Tree', 'sleep']],
    lines: { first: 'A dark-elf girl drops out of nowhere onto the path in front of you, hands on her hips, and looks you up and down. "So you\'re the guest. Aura Bella Fiora, Guardian of this floor. Everything that walks, flies or crawls down here is mine, so don\'t poke anything. Got it?"',
      again: '"You again! Seen the Amphitheatre yet? Don\'t go in the jungle on your own. I mean it. Some of my kids bite."',
      human: '"A human. Huh." She walks right round you. "Fenrir, no. Guest." The great wolf behind her sits down, slowly, disappointed.',
      ring: 'She stops dead, sees the ring, and snaps upright like a soldier. "W-welcome home! Welcome to the Sixth Floor! Do you want to see the beasts? I\'ll show you all of them, right now, if you want!"' },
    duty: 'I keep the Sixth Floor with Mare: the jungle, the arena and every beast on it. I train them, I feed them, I know every one of their names. If anything gets in here, it meets them first, and then it meets me.' },
  { id: 'mare', folk: 'mare', name: 'Mare Bello Fiore', preset: 'mare', figure: 'dark_elf', sex: 'm', rank: 5, speed: 2.4, home: 'tree',
    drawn: 'The figure this game drew for the Throne Room, from what the story establishes: a dark-elf boy with gold hair in a bob, long ears and odd eyes (the right blue, the left green), the same white and gold vest over blue dragon scale, a short white skirt, a cloak of green leaves, an acorn on a chain, and the staff Shadow of Yggdrasil, taller than he is.',
    unknown: [],
    away: awayDays('mare'), // the days his orders take him off the floor (data/named_days.js)
    day: [[0, 7, 'tree', 'asleep in the Giant Tree', 'sleep'], [7, 9, 'tree', 'reading at the table in the Giant Tree', 'sit'],
      [9, 11, ['jungle_w', 'jungle_e'], 'tending the forest'], [12, 14, 'pond', 'seeing to the pool and the reeds round it', 'work'],
      [14, 16, 'orchard', 'in the orchard, softening the ground round the young trees', 'work'], [16, 19, 'arena', 'watching his sister train the beasts'],
      [20, 22, 'tree', 'reading by lantern-light in the Giant Tree', 'sit'], [22, 24, 'tree', 'asleep in the Giant Tree', 'sleep']],
    lines: { first: 'A dark-elf child holding a staff much taller than himself takes a step back, then remembers his manners. "U-um. Welcome to the Sixth Floor. I-I\'m Mare. I look after the forest. P-please don\'t step on the flowers."',
      again: '"Oh! H-hello again." He holds the staff a little tighter. "Is everything... all right?"',
      ring: 'He goes pale, then bows so low the staff nearly hits you. "W-welcome home! I\'m sorry! I mean, welcome home! I\'ll, I\'ll get my sister!"' },
    duty: 'I keep the floor with my sister. The trees, the ground, the water. And when Ainz-sama wants the earth moved somewhere, I move it. I-I hid the Tomb\'s walls under a hill, at the start. It took a while.' },
  { id: 'fenrir', folk: 'fenrir', name: 'Fenrir', beast: { type: 'dire_wolf', variant: 0, scale: 1.55 }, figure: null, sex: null, rank: 2, speed: 3, home: 'tree_out', follows: 'aura', reach: 3.6,
    away: awayDays('aura').map(([a, b]) => [a, b, 'away with Aura']),
    drawn: 'A giant black wolf, bigger than a horse: this game\'s own figure, its great-wolf body drawn in the darkest coat it has.',
    unknown: ['sex', 'level'],
    day: [[0, 6, 'tree_out', 'asleep at the foot of the Giant Tree', 'sleep'], [6, 7, null, 'eating'], [7, 11, null, 'running the arena drills with Aura', 'work'],
      [11, 12, 'tree_out', 'waiting at the foot of the tree while the twins eat'], [12, 16, null, 'at Aura\'s heels'],
      [16, 17, null, 'running the arena drills with Aura', 'work'], [17, 18, null, 'in the evening show, at a run', 'work'], [18, 19, null, 'herding the beasts in for the night', 'work'],
      [19, 20, 'tree_out', 'waiting at the foot of the tree while the twins eat'], [20, 24, 'tree_out', 'asleep at the foot of the Giant Tree', 'sleep']],
    lines: { first: 'The great black wolf lowers its head to your level and breathes on you, long and slow. Then it decides you are not food, or not yet, and looks away.',
      again: 'Fenrir\'s ear turns towards you. The rest of Fenrir does not.',
      ring: 'The wolf drops flat on its belly in front of you, and its tail thumps the ground, once.' },
    duty: 'Fenrir goes wherever Aura goes, a step behind her: on the arena sand, down the jungle paths, to the foot of the Giant Tree at mealtimes. When she rides, she rides him.' },
  // Three more of Aura's beasts, this game's own: the story says she keeps a great many on the floor and names a few,
  // but these are none of the named ones, and this game gives them no names. Each is drawn with a body the game
  // already has (render/models.js, render/beasts.js), in colours of its own. Their days are this game's.
  { id: 'b6_horned', folk: 'aura_beasts', name: 'The horned beast', figure: null, sex: null, rank: 1, speed: 2.6, home: 'jungle_w', reach: 3.2,
    beast: { look: { race: 'magical_beast', skin: 0x34402e, feature: 0xffc84a, eyes: 0xffd84a, horns: 'antlers', mane: 'long', tailShape: 'twin' }, scale: 0.85 },
    drawn: 'This game\'s own beast: a great cat-shouldered creature with a dark moss-green coat, branching antlers, a long mane and two tails, and gold mana burning in stripes down its flanks. The story does not describe it; it is not one of the beasts the story names.',
    record: ['One of Aura\'s beasts, this game\'s own: the story says she keeps a great many on the Sixth Floor, and does not name this one.', 'Kind: a magical beast, as this game draws them.'],
    unknown: ['name', 'race', 'level', 'sex'],
    day: [[0, 6, 'jungle_w', 'asleep in a hollow under the trees', 'sleep'], [6, 7, 'jungle_w', 'feeding in the undergrowth'],
      [7, 11, 'arena', 'at its drills on the arena sand', 'work'], [11, 16, 'jungle_w', 'roaming the western jungle'],
      [16, 18, 'arena', 'at the evening drills on the arena sand', 'work'], [18, 20, 'jungle_w', 'roaming the western jungle'],
      [20, 24, 'jungle_w', 'asleep in a hollow under the trees', 'sleep']],
    lines: { first: 'The horned beast lifts its head out of the ferns and looks at you with eyes like two coins. The stripes down its sides brighten, very slightly, and dim again. It goes back to what it was eating.',
      again: 'The horned beast\'s ears turn your way. It has decided you are part of the furniture.',
      ring: 'The horned beast lowers its antlers almost to the ground in front of you, and holds them there until you move on.' },
    duty: 'It keeps to the western jungle, where it feeds and sleeps, and comes out onto the arena sand twice a day for its drills. Whatever Aura says to it, it does; she says it was hard work, getting it there.' },
  { id: 'b6_boar', folk: 'aura_beasts', name: 'The tusked boar', figure: null, sex: null, rank: 1, speed: 2.2, home: 'jungle_e', reach: 3,
    beast: { type: 'boar', variant: 1, scale: 1.7 },
    drawn: 'This game\'s own beast: a boar the size of an ox, grey-brown and bristling, drawn with the game\'s boar body made very large. The story does not describe it; it is not one of the beasts the story names.',
    record: ['One of Aura\'s beasts, this game\'s own: the story says she keeps a great many on the Sixth Floor, and does not name this one.', 'Kind: a giant boar, as this game draws it.'],
    unknown: ['name', 'race', 'level', 'sex'],
    day: [[0, 5, 'jungle_e', 'asleep in a wallow under the trees', 'sleep'], [5, 9, 'jungle_e', 'rooting about under the trees', 'work'],
      [9, 11, 'arena', 'charging up and down the arena sand', 'work'], [11, 13, 'pond', 'wallowing in the mud at the pool\'s edge'],
      [13, 17, 'jungle_e', 'rooting about under the trees', 'work'], [17, 18, 'arena', 'in the evening show', 'work'],
      [18, 20, 'jungle_e', 'trotting home through the eastern jungle'], [20, 24, 'jungle_e', 'asleep in a wallow under the trees', 'sleep']],
    lines: { first: 'The boar stops rooting and stands square to you, snorting, tusks as long as your forearm. For a long moment it considers you. Then it decides you are not a root, and goes back to the ground.',
      again: 'The boar grunts without looking up. The earth round it has been turned over like a ploughed field.',
      ring: 'The boar stops dead, then backs away from you, one careful step at a time, until it is off the path.' },
    duty: 'It roots the eastern jungle over from end to end, wallows at the pool at midday, and charges the arena sand at a whistle. Mare follows it about some days with his staff, putting the ground back.' },
  { id: 'b6_wolf', folk: 'aura_beasts', name: 'The grey wolf', figure: null, sex: null, rank: 1, speed: 3, home: 'tree_out',
    beast: { type: 'wolf', variant: 0, scale: 1.25 },
    drawn: 'This game\'s own beast: a grey wolf, big but nothing like Fenrir\'s size, drawn with the game\'s wolf body. The story does not describe it; it is not one of the beasts the story names.',
    record: ['One of Aura\'s beasts, this game\'s own: the story says she keeps a great many on the Sixth Floor, and does not name this one.', 'Kind: a wolf, as this game draws it.'],
    unknown: ['name', 'race', 'level', 'sex'],
    day: [[0, 6, 'tree_out', 'asleep at the foot of the Giant Tree, near Fenrir', 'sleep'], [6, 7, 'tree_out', 'waiting to be fed after Fenrir'],
      [7, 9, 'arena', 'running the morning drills on the arena sand', 'work'], [9, 16, 'jungle_e', 'keeping watch on the eastern paths'],
      [16, 18, 'arena', 'at the evening drills on the arena sand', 'work'], [18, 20, 'tree_out', 'lying at the foot of the Giant Tree'],
      [20, 24, 'tree_out', 'asleep at the foot of the Giant Tree, near Fenrir', 'sleep']],
    lines: { first: 'A grey wolf trots out of the trees, circles you once at a distance, and sits down on the path to watch you. It does not come any closer.',
      again: 'The grey wolf is watching you. It was watching you before you saw it.',
      ring: 'The grey wolf lies down flat with its chin on its paws, ears back, and does not get up until you have passed.' },
    duty: 'It sleeps near Fenrir at the foot of the Giant Tree, eats after him, runs the arena drills, and spends the day on watch over the eastern paths. If anything moves there that should not, it is the first to know.' },
  { id: 'pinison', folk: 'pinison', name: 'Pinison Pol Perlia', figure: 'elf', sex: 'f', rank: 3, speed: 1.9, home: 'orchard', from: PINISON_DAY,
    look: { armor: 'cloth', shirt: 0x5a4028, pants: 0x5a4028, skin: 0x8a9a52, hair: 0x3e7a2a, hairStyle: 'mane', eyes: 0xe0c040, build: 'slim', height: -1, freckles: true },
    drawn: 'A slight figure whose skin has the green-brown grain of young wood and whose hair is a mass of leaves, in a plain shift the colour of bark: this game\'s own figure for a dryad, from how she is described by fan sources, not the official artwork.',
    unknown: ['level', 'made'],
    day: [[0, 6, 'orchard', 'resting among the apple trees, so still you could take her for one of them'], [6, 11, 'orchard', 'tending the apple trees', 'work'],
      [11, 13, 'pond', 'drawing water for the orchard at the pool', 'work'], [13, 14, 'orchard', 'tending the apple trees', 'work'],
      [16, 19, 'orchard', 'picking the day\'s apples', 'work'], [19, 24, 'orchard', 'resting among the apple trees']],
    lines: { first: 'The dryad jumps when she sees you, and half hides behind the nearest apple tree before she remembers she is meant to be polite. "Oh! A visitor. I am Pinison. Pinison Pol Perlia. I grow the apples. Please don\'t pull the branches."',
      again: '"Hello again." She is a little less startled this time. "The trees like the light down here. It never burns them."',
      ring: '"Oh!" She bows, and her leaves rustle. "Lady Aura said someone might come home. I didn\'t think... welcome. Please, have the best apple."' },
    duty: 'I came from the Great Forest of Tob. Now I keep this orchard. Apples, all of them, every tree. Lord Mare helps with the ground. He is very kind about it.' },
];
export const SF = Object.fromEntries(SIXTH_FOLK.map((p) => [p.id, p]));

// Gatherings (as in data/ninth_folk.js).
export const MEETINGS6 = [
  { id: 'lunch6', from: 11, to: 12, place: 'tree', who: ['aura', 'mare'], doing: 'at lunch in the Giant Tree', act: 'sit',
    text: 'In the Giant Tree the twins eat at the little table. Aura talks with her mouth full about every beast she saw this morning; Mare listens, and nods, and gives her the rest of his bread without being asked.' },
  { id: 'show', from: 17, to: 18, place: 'arena', who: ['aura', 'fenrir', 'mare', 'b6_horned', 'b6_boar', 'b6_wolf'], doing: 'in the evening show on the arena sand', act: 'work', stand: ['mare'],
    text: 'On the Amphitheatre\'s sand Aura puts Fenrir through everything he knows, at a run, at a word, at a whistle, and then the others after him: the horned beast leaping, the boar charging, the grey wolf running rings round both, while the golems in the seats watch without a sound. Mare stands at the edge and claps when it is over, and nobody else does.' },
  { id: 'orchard6', from: 14, to: 16, place: 'orchard', who: ['mare', 'pinison'], fromDay: PINISON_DAY, doing: 'working the orchard together', act: 'work',
    text: 'In the orchard Mare goes down the rows with his staff, and where he passes the ground loosens and darkens round the roots. Pinison follows a step behind, talking to each tree in turn under her breath.' },
  { id: 'supper6', from: 19, to: 20, place: 'tree', who: ['aura', 'mare'], doing: 'at supper in the Giant Tree', act: 'sit',
    text: 'Supper in the Giant Tree. Aura tells Mare he did it wrong today; Mare says sorry; Aura tells him he did it fine, actually. They argue about it until the plates are empty.' },
];

export { present, awayWhere } from './household.js';
const H = household({ folk: SIXTH_FOLK, places: SIXTH_PLACES, meetings: MEETINGS6, floor: 'Sixth Floor', rounds: 'going round the floor' });
export const { planOf, layout, whereNow, dayPlan } = H;
export const SIXTH = H;

// The Ninth Floor's people (Stage 3 of the Nazarick expansion): who lives and works on the Royal Suite, how this game
// draws each of them, and where each of them is at every hour (game/ninth.js puts them on the floor when you are
// there; whereNow answers for them when you are not).
//
// Rules for this file:
//  - Facts (race, sex, role, duty, who made them) are data/canon_db.js's. Where the story does not establish
//    something about someone, `unknown` here says so, and the figure is this game's own interpretation (`drawn`).
//  - Their looks are this game's own designs, not the official artwork: each is built from their race and their
//    role, in the Tomb's household livery as this game draws it (plum, gold, ivory and ink, LIVERY), and set apart
//    from the others by build, hair, colouring and what they carry.
//  - Their days are this game's own: the story gives them their duties, not timetables. The dates they are away
//    follow this game's timeline (sim/director.js), not dates the story gives.
//  - Every line is written for this game.
import { NINTH_PLACES } from '../world/tomb.js';
import { dayOf, hourOf } from '../sim/time.js';

export const LIVERY = { plum: 0x3e2440, gold: 0xc9a227, ivory: 0xeee6d6, ink: 0x1c1a22 };
const L = LIVERY;
const PLEIADES = { armor: 'priest', armorCol: L.plum, trim: L.gold, apron: L.ivory, helm: 'maid' }; // the battle maids: plum, edged in gold
const MAID = { armor: 'priest', armorCol: L.ink, trim: L.plum, apron: L.ivory, helm: 'maid' };      // the household maids: ink, edged in plum

// A day as [from hour, to hour, place (or places walked between, a new one every 20 minutes), what they are doing,
// act]. act: 'sit', 'sleep', 'work' (busy with their hands), 'watch' (standing guard); nothing: standing about.
// Hours not covered find them at their `home` place.
const NIGHT_MAID = [[0, 6, 'maids', 'asleep in the maids\' hall', 'sleep'], [22, 24, 'maids', 'asleep in the maids\' hall', 'sleep']];
const MAID_DAY = (a, b, c) => [...NIGHT_MAID, [6, 7, 'maids', 'getting ready for the day'], [8, 12, a, 'cleaning', 'work'], [13, 17, b, 'cleaning', 'work'],
  [17, 19, c, 'polishing', 'work'], [20, 22, 'maids', 'off duty in the maids\' hall']];

// id; folk (data/nazarick_folk.js and canon_db.js id); figure (the body this game draws them with: a race of
// render/models.js RACE_LOOK); sex where the story establishes it; rank (who bows to whom on the floor); speed;
// look (render/models.js randomLook options, hairStyle by name); drawn (what this game made up for the figure);
// unknown (what the story does not establish about them); away ([first day, last day, where]); from (the day they
// first come to the floor); home; day (schedule); lines (what they say: first, again, ring (to one who wears the
// Ring of Ainz Ooal Gown), human (to a human)); duty (asked about their work).
export const NINTH_FOLK = [
  { id: 'sebas', folk: 'sebas', name: 'Sebas Tian', figure: 'dragonoid', sex: 'm', rank: 5, speed: 2.1, home: 'station',
    look: { armor: 'fine', armorCol: L.plum, trim: L.gold, shirt: L.ivory, pants: L.ink, gloves: L.ivory, hair: 0xc8c6cc, hairStyle: 'swept', beard: 'short', height: 2, eyes: 0xd8a020 },
    drawn: 'A tall, upright man in the household\'s plum tailcoat edged in gold, with ivory gloves, grey hair swept back and a short grey beard; a few dragon\'s scales at his cheekbones and the backs of his hands, and gold eyes.',
    unknown: [],
    away: [[10, 58, 'in the Royal Capital, keeping a house there for the Tomb with Solution']],
    day: [[0, 5, 'station', 'at the station through the night', 'watch'], [5, 6, ['gallery_s', 'gallery_n'], 'walking the gallery before the floor wakes'],
      [8, 10, ['dining', 'kitchen', 'bar_seat', 'spa', 'maids'], 'looking over every room on the floor'], [10, 12, 'master', 'waiting on the master at his door', 'watch'],
      [13, 18, 'master', 'waiting on the master at his door', 'watch'], [18, 20, ['gallery_n', 'gallery_s'], 'walking the gallery'], [20, 24, 'station', 'at the station', 'watch']],
    lines: { first: 'He bows to you, exactly as far as courtesy asks and not a hair further. "Welcome to the Ninth Floor. I am Sebas Tian, the butler of this house. If you need anything while you are here, you need only ask me, or any of the maids."',
      again: '"I hope the floor is to your liking." He has not moved, and he has noticed everything you have done since you came in.',
      ring: 'He goes down on one knee on the marble. "Forgive me. I did not know you at once. Welcome home." His voice is very steady, and his hands are not.' },
    duty: 'I keep the household: the maids, the kitchens, the rooms, and the Pleiades, who are under my command. When the master is on this floor, I wait on him myself.' },
  { id: 'yuri', folk: 'yuri', name: 'Yuri Alpha', figure: 'dullahan', sex: 'f', rank: 4, speed: 2.2, home: 'station',
    look: { ...PLEIADES, hair: 0x1a1a1a, hairStyle: 'bun', glasses: 0xc9a227, weapon: 'fist', metal: 'steel', height: 1 },
    drawn: 'In the battle maids\' plum and gold, black hair up in a bun, gold-rimmed spectacles, steel gauntlets on both fists and the high collar a dullahan wears to keep her head where it belongs.',
    unknown: [],
    day: [[0, 6, 'station', 'keeping the night watch', 'watch'], [8, 14, 'station', 'on watch at the station', 'watch'], [14, 16, 'maids', 'helping Pestonya with the maids'],
      [16, 19, ['gallery_n', 'gallery_s'], 'walking the gallery'], [19, 24, 'station', 'at the station', 'watch']],
    lines: { first: '"Yuri Alpha, of the Pleiades." She straightens her spectacles. "Guests keep to the gallery and the rooms off it. Please do not touch the doors."',
      again: '"Is something the matter?" She asks it kindly, and stands exactly between you and the arch.',
      ring: 'She bows from the waist, very low, and stays there. "Welcome back. The Pleiades are at your service."' },
    duty: 'The Pleiades guard this floor, and the way up from it. I am the eldest, so the watch rota is mine to keep.' },
  { id: 'cz', folk: 'cz', name: 'CZ2128 Delta', figure: 'automaton', sex: 'f', rank: 4, speed: 2.2, home: 'station',
    look: { ...PLEIADES, skin: 0xb89a6a, weapon: 'gun', metal: 'steel', scale: 0.9, eyes: 0x60e8a0 },
    drawn: 'Small and still, in the battle maids\' plum and gold, a body of pale bronze with its joints showing, green glass eyes, and a long gun of steel.',
    unknown: [],
    day: [[0, 8, 'station', 'at the station, perfectly still', 'watch'], [8, 14, ['gallery_n', 'master', 'gallery_s'], 'checking the doors along the gallery'],
      [14, 20, 'station', 'on watch at the station', 'watch'], [20, 24, ['gallery_s', 'gallery_n'], 'checking the doors again']],
    lines: { first: '"...CZ." A pause. "...welcome." Another. "...don\'t touch the doors."', again: 'She looks at you. She keeps looking at you. "...hello."',
      ring: '"...!" She salutes with the wrong hand, notices, and changes hands.' },
    duty: '"...doors. Traps. ...I check them." A long pause. "...all of them."' },
  { id: 'solution', folk: 'solution', name: 'Solution Epsilon', figure: 'slime', sex: 'f', rank: 4, speed: 2.1, home: 'station',
    look: { ...PLEIADES, skin: 0xe8c850, hair: 0xf0d870, hairStyle: 'long' },
    drawn: 'Golden hair worn long, in the battle maids\' plum and gold, with skin like warm amber glass that has the faintest drip to it when she stands still.',
    unknown: [],
    away: [[10, 58, 'in the Royal Capital, playing a merchant\'s daughter beside Sebas']],
    day: [[0, 6, 'station', 'on watch at the station', 'watch'], [7, 12, 'station', 'at the station', 'watch'], [12, 13, 'dining', 'in the dining hall'],
      [13, 19, ['bar_seat', 'spa', 'maids', 'gallery_s'], 'walking the floor'], [19, 24, 'bar_seat', 'at the bar, listening to everyone', 'sit']],
    lines: { first: 'She looks you up and down, slowly, with a little smile. "Solution Epsilon. How nice that you could visit."', again: '"Still here?" The smile again. "Good."',
      human: 'She looks at you the way someone looks at a cake in a shop window. "Solution Epsilon. Do enjoy your visit. Lord Sebas insists that nobody eats the guests."',
      ring: 'The smile drops off her face and she curtseys, deep and very correct. "Forgive me. Welcome home."' },
    duty: '"I watch, like my sisters. And when the master needs someone to be somebody else for a while, I am very good at being somebody else."' },
  { id: 'entoma', folk: 'entoma', name: 'Entoma Vasilissa Zeta', figure: 'insectoid', sex: 'f', rank: 4, speed: 2.3, home: 'station',
    look: { ...PLEIADES, skin: 0x5a3a4a, antennae: 'plumed', scale: 0.84, eyes: 0xe0a030 },
    drawn: 'The smallest of the battle maids, in plum and gold; a face of dark chitin, plumed feelers, and amber eyes that do not blink.',
    unknown: [],
    away: [[58, 58, 'in the Royal Capital, the night the demons came']],
    day: [[0, 6, 'station', 'on watch at the station', 'watch'], [7, 12, ['gallery_s', 'gallery_n'], 'walking the gallery'],
      [12, 13, 'dining', 'eating something from a covered dish she does not share', 'sit'], [13, 20, 'station', 'on watch at the station', 'watch'],
      [20, 24, ['gallery_n', 'gallery_s'], 'walking the gallery']],
    lines: { first: '"Entoma," says a sweet voice that does not come from her mouth. "Pleiades. Hello, guest."', again: '"Are you lost?" says the voice. Her feelers turn towards you.',
      human: '"You smell like the city," says the voice that is not hers, wistfully. "Lord Sebas says I may not. So I won\'t."',
      ring: 'The feelers fold flat, and she bows. "Welcome home," says the borrowed voice, very quietly.' },
    duty: '"I watch the way up, and I walk the floor. Sometimes I am sent out." The feelers twitch. "I like being sent out."' },
  { id: 'pestonya', folk: 'pestonya', name: 'Pestonya Shortcake Wanko', figure: 'human', sex: 'f', rank: 4, speed: 2.2, home: 'maids_desk',
    look: { ...MAID, trim: L.gold, headShape: 'dog', skin: 0xdcc8a4, eyes: 0x2a1a12 },
    drawn: 'The head maid, in the household maids\' ink edged in gold with an ivory apron, a maid\'s cap between ears that hang down, and a dog\'s head with cream fur.',
    unknown: ['race'],
    day: [[0, 6, 'maids_desk', 'at her desk while the maids sleep', 'sit'], [6, 7, 'maids', 'waking the maids'], [8, 12, ['dining', 'gallery_n', 'spa', 'gallery_s', 'maids'], 'going round the maids at their work'],
      [13, 17, 'maids_desk', 'at her desk, writing up the duty rota', 'sit'], [17, 19, ['bar_seat', 'spa', 'gallery_s'], 'going round the floor'], [20, 24, 'maids_desk', 'at her desk', 'sit']],
    lines: { first: '"Oh! A guest. Welcome to the Ninth Floor." She smooths down her apron. "I am Pestonya, the head maid. If anything hurts, or anyone is unkind to you, come and find me. Woof."',
      again: '"Is everything all right? You look a little peaky. Woof."',
      ring: 'Her ears go straight up. "Oh. Oh, welcome home!" She curtseys, then curtseys again. "Woof!"' },
    duty: 'I keep the maids: their rota, their manners, their health. And I heal, when someone needs it. Which is more often than you would think, in a house like this one.' },
  { id: 'head_chef', folk: 'head_chef', name: 'The Head Chef', figure: 'human', sex: null, rank: 3, speed: 1.9, home: 'kitchen',
    look: { sex: 'm', armor: 'cloth', shirt: L.ivory, pants: L.ivory, apron: L.ivory, helm: 'cowl', shadowFace: true, armorCol: L.ivory, gloves: L.ivory, build: 'heavy',
      skin: 0x14110f, hair: 0x14110f }, // nothing of the Head Chef shows but whites and shadow
    drawn: 'The story does not establish the Head Chef\'s race or appearance, so this game draws a broad figure in cook\'s whites, its face kept in the shadow of a white hood.',
    unknown: ['race', 'sex', 'appearance'],
    day: [[0, 5, 'kitchen', 'in the kitchen; the ovens are never quite cold', 'work'], [5, 12, 'kitchen', 'cooking', 'work'], [13, 19, 'kitchen', 'cooking', 'work'],
      [19, 20, 'dining', 'seeing supper served'], [20, 24, 'kitchen', 'cleaning down the kitchen', 'work']],
    lines: { first: 'The figure in white does not stop working. "Guest. Hungry?" A ladle points at a stool by the door. "Sit. Don\'t touch."',
      again: '"Still hungry?" The ladle does not stop moving.', ring: 'The ladle goes down. The hood bows. "Anything. Name it."' },
    duty: 'Every meal on this floor. The maids eat more than you would believe. The ingredients are from home. The real home. They don\'t grow here.' },
  { id: 'sous_chef', folk: 'sous_chef', name: 'The Sous Chef', figure: 'human', sex: null, rank: 3, speed: 2, home: 'bar',
    look: { sex: 'm', armor: 'cloth', shirt: L.ivory, pants: L.ink, apron: L.plum, headShape: 'mushroom', skin: 0xe8dcc4, feature: 0x8a3a2c, height: -2 },
    drawn: 'A myconid, as the story establishes: a short figure behind the bar in ivory shirtsleeves and a plum apron, a pale stalk of a face under a broad red-brown cap flecked with white.',
    unknown: ['sex'],
    day: [[0, 2, 'bar', 'behind the bar'], [2, 10, 'kitchen', 'helping in the kitchen', 'work'], [10, 12, 'bar', 'setting up the bar', 'work'],
      [13, 19, 'bar', 'behind the bar'], [20, 24, 'bar', 'behind the bar']],
    lines: { first: 'The mushroom-headed barkeeper polishes a glass that was already clean. "A new face. What will it be? Something to drink, or something to hear? It is the same counter."',
      again: '"Back again. Good. The glasses were getting lonely."', ring: 'The glass slips and is caught an inch from the floor. "...On the house. All of it. Always."' },
    duty: 'I help the Head Chef, and in the evenings I keep this bar. Everyone on the floor comes here sooner or later, and everyone talks.' },
  { id: 'cixous', folk: 'maids', name: 'Cixous', figure: 'human', sex: 'f', rank: 1, speed: 2.4, home: 'maids', maid: true,
    look: { ...MAID, hair: 0x2a1a10, hairStyle: 'braid', skin: 0xf0d0b4 },
    drawn: 'A General Maid in the household\'s ink and ivory, dark hair in a braid.', unknown: [],
    day: MAID_DAY(['gallery_n', 'dining', 'station'], ['gallery_n', 'kitchen'], ['station', 'gallery_n']),
    lines: { first: 'She curtseys. "Welcome, honoured guest. Cixous, of the General Maids. Please, do not mind me." She has already found something to dust.', again: '"Oh! Please excuse me, I am nearly finished here."',
      ring: 'She drops into a curtsey so deep she has to put a hand on the floor. "W-welcome home!"' },
    duty: 'Cleaning! Every room, every day. And when my turn comes round, I keep the master\'s door all day.' },
  { id: 'foire', folk: 'maids', name: 'Foire', figure: 'human', sex: 'f', rank: 1, speed: 2.4, home: 'maids', maid: true,
    look: { ...MAID, hair: 0xc8a050, hairStyle: 'ponytail', skin: 0xe8b894, height: 1 },
    drawn: 'A General Maid in the household\'s ink and ivory, a tall one with fair hair in a ponytail.', unknown: [],
    day: MAID_DAY(['spa', 'gallery_s'], ['spa', 'maids'], ['gallery_s', 'spa']),
    lines: { first: '"Welcome! I am Foire." She beams. "Have you seen the bath? I did the tiles this morning. Every one."', again: '"Did you see the tiles?"',
      ring: 'She stares, and then her eyes fill. "You came home. You actually came home."' },
    duty: 'The great bath is mine this week. And the gallery. Tomorrow it will be something else.' },
  { id: 'increa', folk: 'maids', name: 'Increa', figure: 'human', sex: 'f', rank: 1, speed: 2.5, home: 'maids', maid: true,
    look: { ...MAID, hair: 0x8a3a1a, hairStyle: 'bob', skin: 0xf0c8a8, height: -1 },
    drawn: 'A General Maid in the household\'s ink and ivory, a small one with auburn hair cut short.', unknown: [],
    day: MAID_DAY(['bar', 'gallery_s'], ['maids', 'gallery_s'], ['bar', 'maids']),
    lines: { first: '"Increa! General Maid! Hello!" She is already walking backwards towards the next room. "Sorry! Busy!"', again: '"Still busy! Sorry!"',
      ring: 'She stops dead, mop in hand, and bows so fast her cap nearly comes off.' },
    duty: 'The bar, before it opens, and the maids\' hall. There is always more to do. That is the best part.' },
  { id: 'lumiere', folk: 'maids', name: 'Lumière', figure: 'human', sex: 'f', rank: 1, speed: 2.3, home: 'maids', maid: true,
    look: { ...MAID, hair: 0xe8d8a0, hairStyle: 'long', skin: 0xf4dcc8 },
    drawn: 'A General Maid in the household\'s ink and ivory, with long pale hair.', unknown: [],
    day: MAID_DAY(['dining', 'kitchen'], ['dining', 'gallery_n'], ['dining', 'station']),
    lines: { first: 'She curtseys, very correct. "Lumière. Welcome to the Ninth Floor. The dining hall is through there, if you are hungry. The Head Chef will feed you whether you are or not."', again: '"Can I help you find something?"',
      ring: 'She goes perfectly still, then curtseys, very slowly and very low. "Welcome home. We kept everything ready."' },
    duty: 'The dining hall, mostly. We eat a great deal, you know. Homunculi. It is how we are made.' },
  { id: 'tuare', folk: 'tuare', name: 'Tuareninya Veyron', figure: 'human', sex: 'f', rank: 0, speed: 2.2, home: 'maids', maid: true, from: 59,
    look: { ...MAID, hair: 0x6a4a2a, hairStyle: 'short', skin: 0xe8c0a0 },
    drawn: 'In the household maids\' ink and ivory like the others, brown hair cut short. Her looks are this game\'s own.',
    unknown: [],
    day: [...NIGHT_MAID, [6, 7, 'maids', 'getting ready for the day'], [8, 12, ['gallery_n', 'dining'], 'cleaning with the other maids', 'work'],
      [13, 14, 'maids', 'in the maids\' hall'], [15, 19, ['spa', 'gallery_s'], 'cleaning', 'work'], [20, 22, 'maids', 'off duty in the maids\' hall']],
    lines: { first: 'She curtseys, a little stiffly; she has not been doing it for long. "Tuare, sir. I mean... welcome. Lord Sebas says to be kind to visitors."', again: '"Is there anything I can do for you?" She tries to look as if she knows how.',
      ring: 'She does not know what the ring means, but she sees the others bow, and bows too.' },
    duty: 'I clean, with the others. And Miss Yuri teaches me in the afternoons. Letters, and manners, and how to stand. I was not good at standing, before.' },
  { id: 'eclair', folk: 'eclair', name: 'Eclair Ecleir Eicler', figure: 'human', sex: 'm', rank: 3, speed: 1.8, home: 'gallery_s', carried: true,
    look: { sex: 'm', armor: 'fine', armorCol: L.ink, trim: L.plum, shirt: L.ivory, pants: L.ink, hair: 0x2a2a2a, hairStyle: 'short' },
    drawn: 'A penguin, as the story makes him, in a gold bow tie, carried everywhere in the arms of a silent manservant in the household\'s ink. The penguin and his bearer are drawn by this game.',
    unknown: ['race'],
    day: [[0, 8, 'gallery_s', 'in the gallery, making plans'], [8, 12, ['gallery_n', 'dining', 'gallery_s', 'spa'], 'inspecting the cleaning'],
      [12, 13, 'dining', 'at lunch'], [13, 19, ['bar_seat', 'gallery_s', 'maids', 'gallery_n'], 'inspecting the cleaning'], [19, 24, 'gallery_s', 'in the gallery, making plans']],
    lines: { first: 'The penguin in the manservant\'s arms looks down at you. "Eclair Ecleir Eicler, head of the cleaning of this Tomb, and one day its master. Remember my name. You will need it later."',
      again: '"You again. Did you wipe your feet?"', ring: 'The penguin opens his beak, shuts it, and bows. The manservant bows too, so the penguin bows twice.' },
    duty: 'I see to it that this Tomb is spotless. When it is mine, it will be more spotless still.' },
];
export const NF = Object.fromEntries(NINTH_FOLK.map((p) => [p.id, p]));
export const MAIDS = NINTH_FOLK.filter((p) => p.maid && !p.from).map((p) => p.id); // the General Maids who take turns at the master's door

// Gatherings: at these hours, everyone listed who is on the floor is in one place together, and the first named leads.
// act: what they do there (sit: at the tables); stand: who stays on their feet (the one serving).
export const MEETINGS = [
  { id: 'briefing', from: 6, to: 7, place: 'station', who: ['sebas', 'yuri', 'cz', 'solution', 'entoma'], doing: 'at the morning briefing', act: 'watch',
    text: 'At the station, Sebas goes through the day with the Pleiades: who has the watch, who walks the floor, what the master asked for yesterday. Nobody interrupts him. Entoma\'s feelers droop when her name comes up for the night watch again.' },
  { id: 'rota', from: 7, to: 8, place: 'maids', who: ['pestonya', 'sebas', 'cixous', 'foire', 'increa', 'lumiere', 'tuare'], doing: 'hearing the day\'s duties',
    text: 'In the maids\' hall Pestonya reads out the rota while the maids stand in a row with their hands folded. Sebas listens, and adds one thing at the end. When Pestonya names today\'s maid to attend the master, the others go very quiet with envy.' },
  { id: 'menu', from: 12, to: 13, place: 'kitchen', who: ['head_chef', 'sebas'], doing: 'going over the meals with the Head Chef', act: 'work',
    text: 'In the kitchen, Sebas and the Head Chef go over the day\'s meals, standing at the counter. The Head Chef does most of the listening, and none of the stopping.' },
  { id: 'lunch', from: 12, to: 13, place: 'dining', who: ['pestonya', 'cixous', 'foire', 'increa', 'lumiere', 'tuare', 'eclair', 'sous_chef'], doing: 'at lunch', act: 'sit', stand: ['sous_chef', 'eclair'],
    text: 'The maids eat together in the dining hall, and they eat a great deal: plate after plate goes past and comes back empty, and the Sous Chef keeps them coming. Pestonya sits at the end and says woof when anyone talks with their mouth full.' },
  { id: 'lesson', from: 14, to: 15, place: 'maids', who: ['yuri', 'tuare'], fromDay: 59, doing: 'at her lessons',
    text: 'In the maids\' hall Yuri is teaching Tuare to read, one line at a time, with a patience she does not show anyone else.' },
  { id: 'supper', from: 19, to: 20, place: 'dining', who: ['pestonya', 'cixous', 'foire', 'increa', 'lumiere', 'tuare', 'sous_chef', 'head_chef'], doing: 'at supper', act: 'sit', stand: ['sous_chef', 'head_chef'],
    text: 'Supper in the dining hall: the maids at the long tables, the Head Chef in the kitchen doorway watching every plate go out and come back empty, the Sous Chef carrying them.' },
];

// ------------------------------------------------------------------ where they are
export function present(p, day) {
  if (p.from != null && day < p.from) return false;
  return !(p.away || []).some(([a, b]) => day >= a && day <= b);
}
export const awayWhere = (p, day) => (p.from != null && day < p.from ? 'not yet in the Tomb' : (p.away || []).find(([a, b]) => day >= a && day <= b)?.[2] || null);
// The General Maid whose day it is to attend the master (the story's maids take turns; here the four this game names do).
export function maidOfDay(day) { return MAIDS[((day % MAIDS.length) + MAIDS.length) % MAIDS.length]; }
const meetingFor = (id, day, h) => MEETINGS.find((m) => m.who.includes(id) && h >= m.from && h < m.to && (m.fromDay == null || day >= m.fromDay));
// What someone is doing at an hour of a day: { place, doing, act, meeting } (or null: not on the floor).
export function planOf(p, day, h) {
  if (!present(p, day)) return null;
  const m = meetingFor(p.id, day, h);
  if (m && !(p.maid && maidOfDay(day) === p.id && h >= 8)) return { place: m.place, doing: m.doing, act: m.stand?.includes(p.id) ? null : m.act || null, meeting: m.id };
  if (p.maid && maidOfDay(day) === p.id && h >= 8 && h < 20) return { place: 'master', doing: 'at the master\'s door: today is her day to attend him', act: 'watch' };
  const s = p.day.find(([a, b]) => h >= a && h < b);
  if (!s) return { place: p.home, doing: 'about the floor', act: null };
  const place = Array.isArray(s[2]) ? s[2][Math.floor(h * 3) % s[2].length] : s[2];
  return { place, doing: s[3], act: s[4] || null };
}
// Everyone on the floor at a moment, each given a spot in their place: { [id]: { place, spot (index into the place's
// spots), kind, doing, act, meeting } }. Sitters get chairs and sleepers beds; each person has a spot of their own
// in every place (by their order in NINTH_FOLK), and only moves along when it is already taken, so people do not
// shuffle about whenever somebody else walks in.
const KIND = (act) => (act === 'sit' || act === 'sleep' ? act : 'stand');
export const spotsOf = (place, kind) => NINTH_PLACES[place].spots.map((s, i) => [s, i]).filter(([s]) => KIND(s.act) === kind);
export function layout(t) {
  const day = dayOf(t), h = hourOf(t), out = {}, taken = new Set();
  for (const [i, p] of NINTH_FOLK.entries()) {
    const pl = planOf(p, day, h);
    if (!pl) continue;
    let kind = KIND(pl.act), list = spotsOf(pl.place, kind);
    if (!list.length) { kind = 'stand'; list = spotsOf(pl.place, 'stand'); }
    let k = i % list.length;
    for (let n = 0; n < list.length && taken.has(pl.place + ':' + list[k][1]); n++) k = (k + 1) % list.length;
    taken.add(pl.place + ':' + list[k][1]);
    out[p.id] = { ...pl, spot: list[k][1], kind };
  }
  return out;
}
export const placeName = (id) => NINTH_PLACES[id]?.name || 'the floor';
// For someone off the floor (and the folk pages): where they are now, in words.
export function whereNow(id, t) {
  const p = NF[id];
  if (!p) return null;
  const day = dayOf(t), pl = planOf(p, day, hourOf(t));
  if (!pl) return `Away: ${awayWhere(p, day)}.`;
  return `Now: on the Ninth Floor, in ${placeName(pl.place)}, ${pl.doing}.`;
}
// The day as a list, for asking someone about their work: "06:00 to 07:00: at the morning briefing, at the station".
export function dayPlan(p, day) {
  const out = [];
  let cur = null;
  for (let q = 0; q < 24 * 4; q++) {
    const h = q / 4, pl = planOf(p, day, h + 0.01);
    const key = pl ? `${pl.doing}|${Array.isArray(p.day.find(([a, b]) => h >= a && h < b)?.[2]) ? 'round' : pl.place}` : 'away';
    if (!cur || cur.key !== key) { cur = { key, from: h, to: h + 0.25, pl }; out.push(cur); } else cur.to = h + 0.25;
  }
  const hh = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
  return out.map((c) => `${hh(c.from)} to ${hh(c.to % 24)}: ${!c.pl ? 'away' : c.key.endsWith('|round') ? `${c.pl.doing}, going from room to room` : c.pl.doing.includes(placeName(c.pl.place)) ? c.pl.doing : `${c.pl.doing}, ${placeName(c.pl.place)}`}`);
}

// Where the four of the story who teach, and whom the story moves about, are to be found as it goes on (docs/
// CLASS_PLAN.md "Mentors": "the story changes them"): Brain Unglaus, Sebas Tian, Remedios Custodio and Neia Baraja.
// Everyone else who teaches has one home (sim/mentorfolk.js). What they say in each of these states is in their words
// (data/mentors/*.js, `states`). The days and houses that the books do not give are this game's own.
//   Brain     on the hill above the Death Contract's cave, till the night Shalltear comes to it (day 11); gone for two
//             days; then at Gazef Stronoff's house in Re-Estize, broken, until someone helps him find his nerve, or
//             the raid of day 57 does. In your guild or your lair, he teaches there.
//   Sebas     the merchant's butler in Re-Estize, days 12 to 57; after that, the Ninth Floor of the Tomb.
//   Remedios  the Order's house in Elmsport; with the army in the north while its war lasts.
//   Neia      the same house; gone with the war; in the north for good once the Sorcerer King has fallen there.
// And the clocks on the others: Gazef Stronoff dies at Katze; Gondo Firebeard goes to E-Rantel with the Sorcerer King;
// Fluder Paradyne falls out of favour, and keeps to his study; Blue Rose get out of Re-Estize before it falls, and are not
// heard of again; and the five who teach there and are nobody's story but this game's die with it, unless someone they
// trust (60) has asked them to leave: those come to E-Rantel the day that war is declared (`exile` in their words).
import { MENTORS, groundAt } from '../data/mentors.js';
import { OVERHAUL } from '../data/overhaul.js';
import { dayOf, hourOf } from './time.js';
import { mentorPlace, mentorRoutine, npcIdOf } from './mentorfolk.js';

export const MOVERS = ['ja_samurai', 'ra_dragon_fist', 'ja_paladin', 'ja_sharpshooter'];
// Brain has two records: `brain` is the companion he becomes (S.npcs.brain means "he joined you" all over the game),
// and this one is the man himself, before that or without it.
export const BRAIN = 'm_brain';
export const GAZEF_HOUSE = 'cap_house_12', LET_HOUSE = 'cap_manor_37', NEXT_DOOR = 'cap_manor_38'; // (LET_HOUSE: rented to the merchant's daughter)
// The five of Re-Estize: where each would stay in E-Rantel (house, a point for the map), and what becomes of them if nobody asks.
const EXILES = {
  ja_duelist: { home: 'er_inn_silver', spot: [783, 731], where: 'two rooms at the Shining Golden Pavilion, the good inn in E-Rantel', lost: 'Lucien Aumont stayed in Re-Estize with his housekeeper, and died at his own front door the day the city was razed' },
  ja_assassin: { home: 'er_inn_silver', spot: [783, 731], where: 'a room at the Shining Golden Pavilion in E-Rantel, and the market square of an afternoon', lost: 'Emmeline Grau was in her shop in Re-Estize the day the city was razed. None of those who went in at that door came out, and nor did she' },
  ja_priest: { home: 'er_temple', spot: [706, 731], where: 'the Temple of the Four in E-Rantel, with all the beds that her carts would hold', lost: 'High Priestess Walburga Senn would not leave her two hundred beds, and died among them the day Re-Estize was razed' },
  ja_minstrel: { home: 'er_inn_copper', spot: [706, 668], where: 'the copper inn in E-Rantel, in the corner by the fire', lost: 'Silvan Reed died in Re-Estize the day the city was razed. People who got away say that they could hear him playing until they were over the hill' },
  ra_doppelganger: { home: 'er_inn_copper', spot: [706, 668], where: 'the copper inn in E-Rantel, if you can pick him out', lost: 'Everard Plain was at home in Re-Estize the day the city was razed. The house is gone, and the cabbages, and nobody remembers seeing him leave it' },
};
export const LEAVERS = Object.keys(EXILES);
const ROSE = { ja_berserker: ['gagaran'], ja_ninja: ['tina', 'tia'], ra_blood_mage: ['evileye'] };
// No coach goes to Re-Estize, and then there is no Re-Estize.
export const capitalShut = (S) => !!(S.flags?.['kingdom.war'] || S.flags?.['kingdom.fallen']);
const RETURNS = 14, MENDS = 58; // Gazef brings Brain home · he is himself again without you
const RAID = (day, h) => (day === 57 && h >= 19) || day === 58; // the raids and the night of the demons (sim/director.js)

// Brain after the cave, until someone has helped him.
export const broken = (S) => !!S.flags?.['brain.fled'] && !S.flags['brain.mended'] && dayOf(S.t) < MENDS;

// { key, map, where, state, lost, early }: map null: nowhere you can go to · state: which of their words are theirs
// now · lost: gone for good, and why · early: not there yet, and nobody knows of them.
export function homeOf(S, id) {
  const F = S.flags || {}, day = dayOf(S.t || 0), h = hourOf(S.t || 0), at = MENTORS[id]?.where;
  switch (id) {
    case 'ja_samurai': {
      const n = S.npcs?.brain, state = broken(S) ? 'broken' : F['brain.fled'] ? (F['gazef.dead'] ? 'alone' : 'after') : null;
      if (n) return { key: 'yours', map: n.city || 'land', state: state === 'alone' ? 'after' : state, joined: true, // (what `alone` says is said in Gazef's house)
        where: n.inParty ? 'travelling with you' : n.guildNPC ? `living at your ${n.lairNPC ? 'lair' : 'guild'}` : 'out on the road' };
      if (F['brain.dead']) return { key: 'dead', map: null, state, lost: 'Killed at the gate of Re-Estize, the day the city fell', where: 'the gate of Re-Estize' };
      if (F['katze.camp']) return { key: 'gone', map: null, state, where: 'at the Katze Plains, beside Gazef Stronoff' };
      if (RAID(day, h)) return { key: 'gone', map: null, state, where: 'out in the streets of Re-Estize tonight, sword in hand' };
      if (!F['hideout.massacre']) return { key: 'hill', map: 'land', state: null, where: at };
      const s2 = state || 'after';
      if (day < RETURNS) return { key: 'gone', map: null, state: s2, where: 'nobody knows: he ran from the eastern hills in the night, and did not look back' };
      return { key: s2 === 'broken' ? 'guest' : 'lodger', map: 'capital', state: s2, where: F['gazef.dead'] ? 'the house in Re-Estize that was Gazef Stronoff\'s' : 'Gazef Stronoff\'s house, in Re-Estize' };
    }
    case 'ra_dragon_fist':
      if (day < 12) return { key: 'early', map: null, early: true, where: 'not come to Re-Estize yet' };
      if (RAID(day, h)) return { key: 'gone', map: null, where: 'out in the streets of Re-Estize tonight, looking for somebody' };
      if (day < 57 || (day === 57 && h < 19)) return { key: 'let', map: 'capital', where: at };
      return { key: 'tomb', map: 'nazarick', state: 'tomb', where: 'the Ninth Floor of the Great Tomb of Nazarick' };
    case 'ja_paladin':
      if (F['holy.war'] && !F['holy.freed']) return day >= 202 && day < 208 ? { key: 'gone', map: null, state: 'war', where: 'on the road, with the envoys who are looking for help abroad' } : { key: 'north', map: 'holy_north', state: 'war', where: 'the liberation army\'s camp, in the north of the Holy Kingdom' };
      return { key: 'order', map: 'holy', state: F['holy.freed'] ? 'war' : null, where: at };
    case 'ja_sharpshooter':
      if (F['sorcerer.fallen'] || F['holy.freed']) return { key: 'north', map: 'holy_north', state: 'war', where: F['holy.rebuilt'] ? 'the village of Varrow, in the north of the Holy Kingdom' : 'the liberation army\'s camp, in the north of the Holy Kingdom' };
      if (F['holy.war']) return { key: 'gone', map: null, where: 'away with the war, in the north of the Holy Kingdom' };
      return { key: 'order', map: 'holy', where: at };
  }
  const m = MENTORS[id];
  if (!m) return null;
  const home = { key: 'home', map: m.map, where: m.where }, with_ = (n) => n && n.alive !== false && (n.inParty || n.guildNPC || n.lairNPC);
  const n = (ROSE[id] || []).map((k) => S.npcs?.[k]).find(with_) || S.npcs?.[npcIdOf(id)], ours = with_(n);
  const yours = () => ({ ...home, key: 'yours', map: n.city || 'land', joined: true, where: n.inParty ? 'travelling with you' : `living at your ${n.lairNPC ? 'lair' : 'guild'}` });
  if (EXILES[id]) {
    const X = EXILES[id];
    if (capitalShut(S) && n?.leaves != null) return { key: 'exile', map: 'land', state: F['kingdom.fallen'] ? 'exile' : 'road', where: X.where };
    if (F['kingdom.fallen']) return { key: 'lost', map: null, lost: X.lost, where: 'the ruins of Re-Estize' };
    return { ...home, state: F['erantel.sorcerer'] ? 'worry' : null, shut: capitalShut(S), ...(capitalShut(S) ? { where: `${m.where} (no coach goes there now)` } : {}) };
  }
  if (ROSE[id]) {
    if (ours) return yours();
    if (F['kingdom.fallen']) return { key: 'lost', map: null, lost: `${m.name} got out of Re-Estize with Blue Rose before it fell, and nobody in the borderlands knows where they went`, where: 'nobody knows' };
    return { ...home, shut: capitalShut(S), ...(capitalShut(S) ? { where: `${m.where} (no coach goes there now)` } : {}) };
  }
  switch (id) {
    case 'ja_warlord': return ours ? yours() : F['gazef.dead'] || n?.alive === false ? { key: 'lost', map: null, lost: 'Gazef Stronoff was killed in a duel with the Sorcerer King, at the Katze Plains', where: 'the Katze Plains' } : home;
    case 'ra_runesmith': return ours ? yours() : F['gondo.sorcerer'] ? { key: 'runes', map: 'land', state: 'runes', where: 'E-Rantel: the smithy by day, and the Shining Golden Pavilion by night' } : home;
    case 'ja_elemental': return dayOf(S.t || 0) >= 140 ? { ...home, state: 'shut' } : home; // (rpg/court.js fluderAtCourt: the ultimatum)
    case 'jb_alchemist': case 'ja_apothecary': return ours ? yours() : n?.place === 'carne' ? { ...home, where: 'the store in Carne Village' } : { ...home, where: 'the Bareares\' shop in E-Rantel' };
    case 'ja_monk': return ours ? yours() : home;
  }
  return home;
}
// Which of their words are theirs now (sim/mentors.js wordsIn).
export const stateOf = (S, id) => homeOf(S, id)?.state || null;

// ---- their records
const WHO = {
  ja_samurai: { id: BRAIN, name: 'Brain Unglaus', sex: 'm', preset: 'brain', fights: 'brain', lvl: 30,
    bio: 'The swordsman who came closest to beating Gazef Stronoff, in the final of a royal tournament years ago, and who has thought about little else since.' },
  ra_dragon_fist: { id: 'sebas', name: 'Sebas Tian', sex: 'm', preset: 'sebas', fights: 'sebas', lvl: 100,
    bio: 'A butler with a white beard and a very straight back, in the service of a rich merchant\'s daughter who is staying in the city. She shouts. He does not.' },
  ja_paladin: { id: 'remedios', name: 'Remedios Custodio', sex: 'f', preset: 'remedios', fights: 'remedios', lvl: 31, title: 'Holy Knight Commander',
    bio: 'Holy Knight Commander of the Roble Holy Kingdom\'s paladins, and the strongest of them: she carries the holy sword Safarlink. She believes in justice the way other people believe in the ground under their feet.' },
  ja_sharpshooter: { id: 'neia', name: 'Neia Baraja', sex: 'f', preset: 'neia', fights: 'neia', lvl: 12, title: 'Squire of the Paladin Order',
    bio: 'A squire of the paladins, with a glare she got from her father that makes strangers step back from her, and his eye for the bow as well.' },
};
export const recordId = (id) => WHO[id]?.id;
const front = (x, z) => ({ x, y: null, z });
// How each of these homes is lived in: mentor: their whole conversation is the mentor's (game/mentortalk.js); the others
// have one of their own (data/convos.js) and teach as a part of it, on their `ground` · town: they go to the market and the inn · house: days kept in someone's house
// (sim/mentorfolk.js) rather than on a ground of their own.
const LIVES = {
  hill: (id) => ({ place: mentorPlace(id), sched: 'mentor', mentor: id, mday: 'hill', town: false, title: 'Swordsman of the Death Contract' }),
  guest: (id) => ({ place: 'capital', city: 'capital', sched: 'mentor', mentor: id, mday: 'broken', house: true, town: true, home: GAZEF_HOUSE, bed: 1, workAt: front(85, 139), title: 'Gazef Stronoff\'s guest' }),
  lodger: (id) => ({ place: 'capital', city: 'capital', sched: 'mentor', mentor: id, mday: 'lodger', house: true, town: true, home: GAZEF_HOUSE, bed: 1, workAt: front(85, 139), title: 'Swordsman' }),
  let: (id) => ({ place: 'capital', city: 'capital', sched: 'mentor', mentor: id, mday: 'butler', house: true, town: true, home: LET_HOUSE, workAt: front(178, 101), title: 'Butler' }),
  tomb: () => ({ place: 'nazarick', sched: 'idle', away: true, title: 'Butler of Nazarick' }),
  order: (id) => ({ place: 'holy', city: 'holy', sched: 'mentor', mday: id === 'ja_paladin' ? 'drill' : 'dock', ground: id, town: true }),
  north: () => ({ place: 'holy_north', city: 'holy_north', sched: 'camp' }),
};
const OURS = ['city', 'mentor', 'sched', 'mday', 'ground', 'town', 'house', 'home', 'bed', 'workAt', 'campAt', 'north'];

// Everyone where the story has them now. roster: the people of the map you are on, freshly drawn up (cityfolk.js), for
// what only it knows (their places in the northern camp). Returns the ids of those who moved.
export function settleMovers(S, roster = null) {
  if (!OVERHAUL || !S?.npcs) return [];
  const moved = [];
  // The family whose house is let now, in a save from before it was: gone to their land in the country, but for anyone
  // you know, who has a room next door.
  for (let i = 0; i < 3; i++) {
    const n = S.npcs[`${LET_HOUSE}_${i}`];
    if (!n || n.home !== LET_HOUSE || n.inParty || n.guildNPC) continue;
    n.home = NEXT_DOOR; moved.push(n.id);
    if (!n.met && !(S.quests || []).some((q) => q.giver === n.id)) n.away = true;
  }
  for (const id of MOVERS) {
    const H = homeOf(S, id), W = WHO[id];
    let n = S.npcs[W.id];
    if (H.joined) { if (n) { delete S.npcs[W.id]; moved.push(W.id); } continue; }
    if (H.lost) { if (n && n.alive !== false) { n.alive = false; moved.push(W.id); } continue; }
    if (!n && (H.early || H.key === 'gone')) continue;
    if (!n) n = S.npcs[W.id] = { id: W.id, race: 'human', role: 'hero', alive: true, aff: 0, trust: 0, fear: 0, met: false, mem: [], gold: 400, karma: 50, traits: [], home: null, canon: true, unique: true, late: true, look: { seed: W.id }, ...W };
    if (n.alive === false || n.inParty || n.guildNPC) continue;
    n.fights = W.fights;
    const L = LIVES[H.key], key = H.key + (H.key === 'north' ? (roster?.[W.id]?.campAt ? '+' : n.at === 'north+' ? '+' : '') : '');
    if (n.at === key) continue;
    n.at = key; moved.push(W.id);
    if (!L) { n.away = true; continue; }
    n.away = false;
    for (const k of OURS) delete n[k];
    n.home = null; if (W.title) n.title = W.title;
    Object.assign(n, L(id));
    const R = H.key === 'north' && roster?.[W.id];
    if (R) for (const k of ['campAt', 'workAt', 'north', 'sched', 'title']) if (R[k] !== undefined) n[k] = R[k];
  }
  for (const id of LEAVERS) {
    const n = S.npcs[npcIdOf(id)], H = homeOf(S, id), X = EXILES[id];
    if (!n) continue;
    if (H.lost) { if (n.alive !== false) { n.alive = false; moved.push(n.id); } continue; }
    if (H.key !== 'exile' || n.at === 'exile') continue;
    n.at = 'exile'; moved.push(n.id);
    delete n.city; delete n.ground;
    Object.assign(n, { place: 'erantel', home: X.home, bed: undefined, lodging: true, sched: 'mentor', town: true, away: false });
  }
  // Gondo Firebeard at the smithy in E-Rantel by day, as everyone says he is (sim/director.js gondoToErantel; he kept a
  // villager's hours there in older saves, and was never at it)
  const go = S.npcs.gondo;
  if (go?.work === 'er_smithy:spot' && go.sched === 'villager' && !go.inParty && !go.guildNPC) { go.sched = 'shop'; moved.push('gondo'); }
  const f = S.npcs.fluder;
  if (f?.mentor && homeOf(S, 'ja_elemental').state === 'shut' && f.at !== 'shut') { f.at = 'shut'; f.title = 'Once Court Wizard of the Empire'; f.bio = 'The Empire\'s greatest mage, more than two hundred years old, with a beard to match and a study full of books he has read. He is not sent for any more. He has not looked up to see why.'; }
  return moved;
}
// Brain is up on his hill just now, and not down in the cave with the company that hires him.
export function brainOnHill(S) {
  if (!OVERHAUL) return false;
  const n = S.npcs?.[BRAIN];
  return !!n && n.alive !== false && n.at === 'hill' && mentorRoutine(n, hourOf(S.t), dayOf(S.t)).act !== 'away';
}
// Brain joining you: what he remembers of you comes with him.
export function brainJoins(S, n) {
  const was = S.npcs[BRAIN];
  if (!was || !n) return;
  n.aff = Math.max(n.aff || 0, was.aff || 0); n.trust = Math.max(n.trust || 0, was.trust || 0);
  n.mem = [...(was.mem || []), ...(n.mem || [])].slice(-12);
  for (const q of S.quests || []) if (q.giver === BRAIN) q.giver = 'brain';
  delete S.npcs[BRAIN];
}
// Where to point your map for one of these: their own ground, or the door of the house they live in.
export function spotOf(S, id) {
  const H = homeOf(S, id);
  if (H.key === 'hill' || H.key === 'order' || H.key === 'home') return groundAt(id);
  if (H.key === 'exile') return EXILES[id].spot;
  if (H.key === 'runes') return [797, 704]; // the smithy
  const L = ['guest', 'lodger', 'let'].includes(H.key) ? LIVES[H.key](id) : null;
  return L ? [L.workAt.x, L.workAt.z] : null;
}

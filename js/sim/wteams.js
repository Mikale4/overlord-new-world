// Teams of the road (this game's own; the owner's request): the made-up teams of the Ranked Ladder (game/pghouse.js,
// GEN_COUNT of them, never the teams of the story's people) live in the world as well as on the ladder. Each is a team
// of its own: a temper (how it meets people), a mood that changes with what happens to it, a name for every member and
// a quirk or two, friends and rivals among the other teams, and an ambition (land, a guild house, a lair, a shrine, a
// fortune, the top of the ladder, the open road, or a name that frightens people). Over the days they get what they are
// after: land and houses in their own nation, on this map or off it.
//
// Where a team is (where): a home region (most days), a trip to another region now and then, a day on the road between
// (unseen), and once they have it, a day at their holding (unseen). Within a day: four blocks of work (a job out in the
// wilds, the arena, the town) and a camp at night in a town. A team beaten in the world is laid up for a day, mending in
// town. Everything here is worked out from the team's id and the day, the same in every game; what is yours alone (how
// far they trust you, what they feel about you, whether you have hired them) is in your save, S.wt.
//
// This file is the rules (tested in tests/wteams.test.mjs); game/wteams.js puts the teams in the world and talks for
// them.
import { RACES } from '../data/races.js';
import { CLASSES } from '../data/classes.js';
import { ITEMS } from '../data/items.js';
import { RNG, hashStr } from '../core/math.js';
import { GEN_COUNT, genLevel, genName, genMembers } from '../game/pghouse.js';
import { felonPayFor } from './contracts.js';
import { MONSTER_CHARTER, SITES } from '../rpg/estate.js';
import { dayOf, hourOf, DAY } from './time.js';

export const WT_IDS = Array.from({ length: GEN_COUNT }, (_, n) => `g${String(n + 1).padStart(2, '0')}`);
export const wtIndex = (id) => { const m = /^g(\d+)$/.exec(id || ''); const n = m ? +m[1] - 1 : -1; return n >= 0 && n < GEN_COUNT ? n : -1; };
const R = (...k) => new RNG(hashStr('wt:' + k.join(':')));

// ------------------------------------------------------------------------------------------------ where they go
// The regions a team can be in: the borderlands (this map), and the walkable cities. Never the Holy City: none of these
// teams is all human. The nation each belongs to, for their holdings.
export const WT_REGIONS = ['borderlands', 'arwintar', 'capital', 'argland', 'dwarves'];
export const NATION = { borderlands: 'the Kingdom\'s frontier', capital: 'the Kingdom of Re-Estize', arwintar: 'the Baharuth Empire', argland: 'the Argland Council State', dwarves: 'the Dwarf Kingdom', holy: 'the Roble Holy Kingdom' };
export const REGION_NAME = { borderlands: 'the borderlands', arwintar: 'Arwintar', capital: 'the Royal Capital', argland: 'the Council State', dwarves: 'Feo Jera' };
// The places on the borderlands map a team goes to (on open ground: the coach's stops and the forest's clearings), and
// in a city (the game finds them on the city's plan: its market, its arena, its gate).
export const AREAS = {
  borderlands: {
    town: { erantel: 'E-Rantel\'s market', waystation: 'the Roadside Waystation', carne: 'Carne Village', hollin: 'Hollin Hamlet' },
    arena: { proving: 'the Proving Ground' }, // (E-Rantel's arena: rpg/arena.js ARENAS.erantel)
    wild: { forest: 'the edge of the Great Forest', forest2: 'the forest\'s eastern trails', lake: 'the lake shore', mine: 'the old mine', foothills: 'the Azerlisia foothills', hideout: 'the hills by the bandits\' hideout', crypt: 'the Katze Plains\' edge' },
  },
  city: { town: { market: 'the market' }, arena: { arena: 'the arena' }, gate: { gate: 'the gate' } },
};
// The monsters a team is seen fighting out in the wilds (data/monsters.js), each with the levels of team it suits.
export const WILD_FOES = {
  forest: [['goblin', 1, 12], ['wolf', 1, 14], ['hobgoblin', 4, 20], ['dire_wolf', 6, 26], ['ogre', 8, 34], ['troll', 16, 100]],
  forest2: [['boar', 1, 12], ['goblin_chief', 5, 20], ['dire_wolf', 6, 26], ['ogre', 8, 34], ['troll', 16, 100]],
  lake: [['lizardman', 6, 22], ['ghoul', 4, 18], ['troll', 16, 100]],
  mine: [['quagoa', 5, 20], ['quagoa_lord', 10, 40], ['frost_dragon', 24, 100]],
  foothills: [['bafolk_warrior', 8, 26], ['bafolk_chief', 12, 40], ['frost_dragon', 24, 100]],
  hideout: [['wolf', 1, 10], ['hell_hound', 12, 34], ['ogre', 8, 30], ['troll', 16, 100]],
  crypt: [['skeleton', 1, 10], ['zombie', 1, 10], ['skeleton_warrior', 6, 20], ['wraith', 10, 30], ['elder_lich', 18, 45], ['death_knight', 30, 100], ['soul_eater', 30, 100], ['skeletal_dragon', 34, 100]],
};
export function wildFoes(area, lvl, r) {
  const L = (WILD_FOES[area] || WILD_FOES.forest).filter(([, lo, hi]) => lvl >= lo && lvl <= hi);
  const pool = L.length ? L : WILD_FOES[area] || WILD_FOES.forest;
  const n = 2 + (r.chance(0.5) ? 1 : 0);
  return Array.from({ length: n }, () => r.pick(pool)[0]);
}

// ------------------------------------------------------------------------------------------------ who they are
// Tempers: how a team meets the world. karma: the range theirs is in; evil teams rob and kill. The counts are the
// game's own (out of GEN_COUNT): most are decent sorts, five are not.
export const TEMPERS = {
  honourable: { name: 'Honourable', n: 6, karma: [60, 160], words: 'keeps its word and stands up for the weak' },
  jovial: { name: 'Jovial', n: 7, karma: [20, 120], words: 'laughs a lot, drinks more, and shares what it has' },
  mercenary: { name: 'Mercenary', n: 7, karma: [-40, 60], words: 'does nothing for free, and does anything for enough' },
  proud: { name: 'Proud', n: 6, karma: [0, 100], words: 'wants to be the best, and to be seen to be' },
  wary: { name: 'Wary', n: 5, karma: [0, 80], words: 'keeps itself to itself, and is slow to trust anyone' },
  devout: { name: 'Devout', n: 4, karma: [80, 200], words: 'prays before every job and gives to the temples after it' },
  cutthroat: { name: 'Cutthroat', n: 3, karma: [-180, -60], words: 'robs travellers on the quiet roads', evil: true },
  bloodthirsty: { name: 'Bloodthirsty', n: 2, karma: [-320, -150], words: 'kills for the joy of it', evil: true },
};
export const isEvil = (P) => !!TEMPERS[P.temper]?.evil;
const DARK = new Set(['demon', 'succubus', 'fallen_angel']);
const darkRace = (race) => !!RACES[race]?.undead || DARK.has(race);
const monsterRace = (race) => ['hostile', 'shunned'].includes(RACES[race]?.acceptance);
// Which team has which temper: the evil ones spread over the levels (a cutthroat team among the weakest, the middling
// and the strongest; a bloodthirsty one among the middling and the strongest), the devout only where none of the team
// is undead or a demon, and the rest shuffled in.
let TEMPER_OF = null;
function tempers() {
  if (TEMPER_OF) return TEMPER_OF;
  const r = R('tempers'), out = new Array(GEN_COUNT).fill(null), third = Math.ceil(GEN_COUNT / 3);
  const bands = [[0, third - 1], [third, 2 * third - 1], [2 * third, GEN_COUNT - 1]];
  const take = (lo, hi, ok = () => true) => { const c = []; for (let n = lo; n <= hi; n++) if (!out[n] && ok(n)) c.push(n); return c.length ? r.pick(c) : -1; };
  for (const [lo, hi] of bands) { const n = take(lo, hi); if (n >= 0) out[n] = 'cutthroat'; }
  for (const [lo, hi] of bands.slice(1)) { const n = take(lo, hi); if (n >= 0) out[n] = 'bloodthirsty'; }
  for (let k = 0; k < TEMPERS.devout.n; k++) { const n = take(0, GEN_COUNT - 1, (i) => !genMembers(i).some((m) => darkRace(m.race))); if (n >= 0) out[n] = 'devout'; }
  const rest = r.shuffle(['honourable', 'jovial', 'mercenary', 'proud', 'wary'].flatMap((t) => Array(TEMPERS[t].n).fill(t)));
  for (let n = 0; n < GEN_COUNT; n++) if (!out[n]) out[n] = rest.pop() || 'wary';
  return (TEMPER_OF = out);
}
// A member's quirk: something they do, as it is said of them.
const QUIRKS = [
  'hums the same three notes over and over', 'counts every coin twice', 'will not set out on a day with rain in it', 'carves little wooden animals at night',
  'writes everything down in a battered book', 'cooks for the whole team, and badly', 'never sits with their back to a door', 'tells the same story about a wyvern every evening',
  'keeps a lock of someone\'s hair in a locket', 'bets on anything, and loses', 'collects teeth from what they have killed', 'talks to their weapon',
  'sleeps like the dead and snores like a bear', 'is trying, and failing, to give up drink', 'sends money home to a mother in the south', 'laughs at the wrong moments',
  'sings hymns under their breath', 'is always the first to see trouble', 'reads by the fire long after the others sleep', 'still hasn\'t forgiven the team\'s leader for something',
];
// What a team likes to be given (an item's kind: likeOf).
export const LIKES = { potion: 'potions', food: 'good food', drink: 'drink', scroll: 'scrolls', book: 'books and tomes', metal: 'good metal (ingots)', weapon: 'weapons', armour: 'armour', gem: 'fine things' };
export function likeOf(id) {
  const it = ITEMS[id];
  if (!it) return null;
  if (/^potion_|mana_potion|stamina|antidote|salve/.test(id)) return 'potion';
  if (/wine|ale|mead|beer|brandy/.test(id)) return 'drink';
  if (it.type === 'consumable' && /bread|ration|meat|stew|apple|pie|cheese|fish/.test(id)) return 'food';
  if (it.type === 'scroll') return 'scroll';
  if (it.type === 'book') return 'book';
  if (it.type === 'material' && /ingot|ore/.test(id)) return 'metal';
  if (it.type === 'weapon') return 'weapon';
  if (['armor', 'shield', 'head', 'hands', 'feet', 'cloak'].includes(it.type)) return 'armour';
  if (it.type === 'acc') return 'gem';
  return null;
}
// What a team is after, and what it ends up with.
export const AMBITIONS = {
  land: { name: 'land of their own', holding: (P) => `land of their own: ${siteOf(P)}` },
  guild: { name: 'a guild house', holding: (P) => `a guild house in ${P.nation === 'borderlands' ? 'E-Rantel' : REGION_NAME[P.nation] || NATION[P.nation]}` },
  lair: { name: 'a lair to rule', holding: (P) => `a lair in ${P.lairAt}` },
  faith: { name: 'a shrine of their own', holding: (P) => `a wayside shrine in ${NATION[P.nation]}` },
  wealth: { name: 'a fortune', holding: (P) => `a share in a trading house in ${NATION[P.nation]}` },
  ladder: { name: 'the top of the Ranked Ladder', holding: null },
  wander: { name: 'the open road, and every land on it', holding: null },
  infamy: { name: 'a name that makes people bar their doors', holding: null },
};
const LAIR_PLACES = ['the caves under the Azerlisia foothills', 'a sunken keep on the Katze Plains\' edge', 'a ruined watchtower east of the Great Forest', 'the old dwarven workings above Feo Jera', 'a drowned temple in the marshes south of the Empire', 'a cliff-hall in the Council State\'s mountains', 'a barrow in the hills past Hollin', 'a burned-out fort on the Re-Estize border'];

const cacheP = new Map();
// Team id's persona: everything about it that is the same in every game.
export function persona(id) {
  if (cacheP.has(id)) return cacheP.get(id);
  const n = wtIndex(id);
  if (n < 0) return null;
  const r = R('p', id), temper = tempers()[n], T = TEMPERS[temper], lvl = genLevel(n);
  const members = genMembers(n).map((m, i) => ({ ...m, quirk: QUIRKS[(hashStr(id + ':q' + i) >>> 0) % QUIRKS.length] }));
  const karma = r.int(T.karma[0], T.karma[1]);
  // home: most at home on this map, the rest in the cities (n % 10: four of ten here)
  const home = ['borderlands', 'borderlands', 'borderlands', 'borderlands', 'arwintar', 'arwintar', 'capital', 'argland', 'dwarves', 'capital'][n % 10];
  // ambitions differ: the evil want money or a name; a team led by one of a monster race may want a lair (good or not);
  // land needs karma (a leader of a race people fear or shun needs a great deal of it: rpg/estate.js MONSTER_CHARTER)
  const lead = members[0], monsters = members.some((m) => monsterRace(m.race));
  let ambition;
  if (temper === 'bloodthirsty') ambition = 'infamy';
  else if (temper === 'cutthroat') ambition = r.chance(0.6) ? 'wealth' : 'infamy';
  else if (temper === 'devout' && r.chance(0.75)) ambition = 'faith';
  else if (monsterRace(lead.race) && r.chance(0.3)) ambition = 'lair';
  else if (temper === 'devout') ambition = 'faith';
  else if (karma >= (monsterRace(lead.race) ? MONSTER_CHARTER.karma : 0) && r.chance(0.55)) ambition = 'land';
  else {
    const opts = [['guild', 3], ['ladder', temper === 'proud' ? 5 : 2], ['wealth', temper === 'mercenary' ? 5 : 1.5], ['wander', temper === 'wary' ? 3 : 1.5]];
    ambition = r.weighted(opts, (o) => o[1])[0];
  }
  // where their holding is: their own nation mostly; now and then one of the others, on this map or beyond it
  const nations = ['borderlands', 'capital', 'arwintar', 'argland', 'dwarves', 'holy'];
  const nation = r.chance(0.65) ? (home === 'capital' ? 'capital' : home) : r.pick(nations.filter((x) => x !== home && !(x === 'holy' && monsters)));
  // when they get it: the stronger the team, the sooner (a few days for the strongest, two months or so for the weakest)
  const doneDay = AMBITIONS[ambition].holding ? Math.round(6 + (1 - lvl / 100) * 55 + r.int(0, 12)) : null;
  const likes = r.shuffle(Object.keys(LIKES)).slice(0, 2);
  const P = { id, n, name: genName(n), lvl, temper, karma, home, nation, ambition, doneDay, lairAt: r.pick(LAIR_PLACES), likes, members, off: r.int(0, 8), keen: r.float(0.35, 0.8) };
  cacheP.set(id, P);
  // friends and rivals: worked out once every persona's temper is known (relations)
  return P;
}
// A team's friend and rival among the others (each the same in every game; the evil have no friends but each other).
export function relations(id) {
  const P = persona(id);
  if (!P) return { friend: null, rival: null };
  const r = R('rel', id), others = WT_IDS.filter((x) => x !== id).map(persona);
  const near = (Q) => Math.abs(Q.lvl - P.lvl) <= 25;
  const friends = others.filter((Q) => near(Q) && isEvil(Q) === isEvil(P));
  const rivals = others.filter((Q) => near(Q) && (isEvil(Q) !== isEvil(P) || Q.ambition === P.ambition));
  return { friend: friends.length ? r.pick(friends).id : null, rival: rivals.length ? r.pick(rivals).id : null };
}
export const holdingOf = (P, day) => (P.doneDay != null && day >= P.doneDay ? AMBITIONS[P.ambition].holding(P) : null);
// Where a land team's charter is: on this map, one of the sites you can buy too (rpg/estate.js); elsewhere, its nation's
// own (this game's own places).
const SITE_IN = {
  capital: ['river farmland south of the Royal Capital', 'a manor\'s old fields on the Re-Estize plain'],
  arwintar: ['vineyard country outside Arwintar', 'orchard land on the Empire\'s western road'],
  argland: ['upland pasture in the Council State', 'a sheltered valley under the Council State\'s peaks'],
  dwarves: ['a terraced valley under the Azerlisia peaks', 'a hot-spring hollow below Feo Jera'],
  holy: ['olive groves in the Holy Kingdom\'s south', 'a coastal farm in the Holy Kingdom\'s north'],
};
function siteOf(P) {
  const list = P.nation === 'borderlands' ? Object.values(SITES).map((x) => x.name.replace(/^A /, 'a ')) : SITE_IN[P.nation] || SITE_IN.capital;
  return list[(hashStr(P.id + ':site') >>> 0) % list.length];
}
// What their holding has come to: the land, house or hall when they get it, then one more thing built on it every few
// days (the stronger the team, the faster), up to all of them. Land: rpg/estate.js's buildings, as you would build them.
const GROWS = {
  land: ['a manor house', 'a farmstead', 'a tenant cottage', 'a herb garden', 'a chapel', 'a watchtower', 'stables', 'a storehouse'],
  guild: ['a common room', 'a barracks', 'an infirmary', 'a training yard', 'a workshop', 'a vault'],
  lair: ['a great hall', 'a hoard chamber', 'guard posts at the way in', 'pens for their beasts', 'a forge in the deep', 'a seat for their leader'],
  faith: ['an altar', 'a pilgrims\' hostel', 'a well', 'a bell tower', 'a garden', 'a healer\'s room'],
  wealth: ['a counting house', 'a warehouse', 'a wagon yard', 'a second warehouse', 'a shop front', 'a strongroom'],
};
export function holdingDetail(P, d) {
  const what = holdingOf(P, d);
  if (!what) return null;
  const list = GROWS[P.ambition], every = Math.max(2, Math.round(8 - P.lvl / 20));
  return { what, built: list.slice(0, Math.min(list.length, 1 + Math.floor((d - P.doneDay) / every))) };
}
export const leader = (P) => P.members[0];
export const first = (name) => name.split(' ')[0];

// ------------------------------------------------------------------------------------------------ where they are
// st: your own record of them (S.wt[id], may be absent). laid: the day they mend until (beaten in the world).
export const CYCLE = 9;
// Day d of a team's life: home, away (in another region), on the road (unseen), or at their holding (unseen).
export function dayPlan(P, d, st = null) {
  if (st?.laid != null && d < st.laid) return { region: P.home, kind: 'mend' };
  const k = (d + P.off) % CYCLE, cyc = Math.floor((d + P.off) / CYCLE);
  if (holdingOf(P, d) && k === 8) return { region: null, kind: 'holding' };
  if (k === 3 || k === 6) return { region: null, kind: 'road' };
  if (k === 4 || k === 5) {
    const r = R('trip', P.id, cyc), away = WT_REGIONS.filter((x) => x !== P.home);
    // the wanderers go further and more often; the wary stay nearer home (a trip only every other cycle)
    if (P.temper === 'wary' && cyc % 2) return { region: P.home, kind: 'home' };
    return { region: r.pick(away), kind: 'trip' };
  }
  return { region: P.home, kind: 'home' };
}
// What a team is doing at time t: { region, area, act, seen }. act: quest (a job in the wilds), arena, town, camp, mend,
// road, holding. area: a key of AREAS. seen: whether they can be met (not on the road or at their holding).
export function where(P, t, st = null) {
  const d = dayOf(t), h = hourOf(t), D = dayPlan(P, d, st);
  if (!D.region) return { region: null, area: null, act: D.kind, seen: false, day: D };
  const city = D.region !== 'borderlands', A = city ? AREAS.city : AREAS.borderlands;
  const pick = (set, salt) => { const ks = Object.keys(A[set]); return ks[(hashStr(`${P.id}:${d}:${salt}`) >>> 0) % ks.length]; };
  const homeTown = city ? 'market' : (['erantel', 'waystation', 'carne', 'hollin'][P.n % 4]);
  if (D.kind === 'mend') return { region: D.region, area: city ? 'market' : homeTown, act: 'mend', seen: true, day: D };
  if (h < 6 || h >= 22) return { region: D.region, area: city ? 'market' : homeTown, act: 'camp', seen: true, day: D };
  const block = Math.floor((h - 6) / 4); // 0..3
  const r = R('blk', P.id, d, block);
  const wQuest = city ? 0 : 3 + (P.ambition === 'wealth' ? 1 : 0), wArena = P.ambition === 'ladder' || P.temper === 'proud' ? 3 : 1, wTown = P.temper === 'jovial' ? 3 : 1.5;
  const act = r.weighted([['quest', wQuest], ['arena', wArena], ['town', wTown]], (x) => x[1])[0];
  if (act === 'quest') {
    // the Katze Plains' edge is for the strong; the weak keep to the forest and the near hills
    const wild = Object.keys(A.wild).filter((k) => k !== 'crypt' || P.lvl >= 18);
    return { region: D.region, area: wild[(hashStr(`${P.id}:${d}:${block}:w`) >>> 0) % wild.length], act, seen: true, day: D };
  }
  if (act === 'arena') return { region: D.region, area: city ? (['arwintar', 'capital'].includes(D.region) ? 'arena' : 'gate') : pick('arena', block), act: city && !['arwintar', 'capital'].includes(D.region) ? 'town' : 'arena', seen: true, day: D };
  return { region: D.region, area: city ? r.pick(['market', 'gate']) : pick('town', block), act: 'town', seen: true, day: D };
}
export function areaName(region, area) {
  if (!region) return '';
  const A = region === 'borderlands' ? AREAS.borderlands : AREAS.city;
  for (const set of Object.values(A)) if (set[area]) return region === 'borderlands' ? set[area] : `${set[area]} of ${REGION_NAME[region]}`;
  return REGION_NAME[region] || region;
}
export function doingText(P, w) {
  const at = areaName(w.region, w.area);
  switch (w.act) {
    case 'quest': return `on a job at ${at}`;
    case 'arena': return w.area === 'proving' ? 'training at the Proving Ground' : `at ${at}, watching the bouts and getting into some`;
    case 'town': return `in ${at}, buying supplies and hearing the news`;
    case 'camp': return `camped for the night at ${at}`;
    case 'mend': return `laid up at ${at}, nursing their wounds`;
    case 'road': return 'on the road between places';
    case 'holding': return `at ${holdingOf(P, Infinity) || 'their own place'}`;
    default: return 'somewhere';
  }
}

// ------------------------------------------------------------------------------------------------ you and them
// Your record of a team (S.wt[id]): trust (-100 to 100), met, the day you last chatted and gave, grudge (0 to 100: how
// much they want to settle a score with you), feel (a feeling about you that passes: { k, until }), laid (the day they
// mend until), beaten / lost (how often you beat them, they beat you), claim (a bounty owed to you), claimed (the day
// their bounty was last paid: crimes before it are paid for).
export function stateOf(S, id, make = true) {
  S.wt ||= {};
  if (!S.wt[id] && make) S.wt[id] = { trust: 0, met: false, grudge: 0, beaten: 0, lost: 0 };
  return S.wt[id] || null;
}
export const TRUST_TIERS = [[60, 'Sworn friends'], [30, 'Trusting'], [10, 'Friendly'], [-10, 'Strangers'], [-40, 'Cold'], [-101, 'Hostile']];
export const trustTier = (v) => TRUST_TIERS.find(([lo]) => v >= lo)[1];
export function addTrust(st, n) { st.trust = Math.max(-100, Math.min(100, Math.round((st.trust || 0) + n))); return st.trust; }
export function feel(st, k, t, hours) { st.feel = { k, until: t + hours * 3600 }; }
// How a team feels now, about the world and about you: a feeling you gave them, if it hasn't passed; else what the day
// is like for them (by temper), or how they feel about you if they feel strongly.
export const MOODS = {
  battered: 'battered and sore', grateful: 'grateful to you', sore: 'sore at being beaten', furious: 'furious with you', elated: 'full of themselves',
  content: 'content', cheerful: 'in good spirits', restless: 'restless', tired: 'tired', grumbling: 'grumbling', eager: 'eager for work', gloomy: 'gloomy',
};
export function mood(P, st, t) {
  const d = dayOf(t);
  if (st?.laid != null && d < st.laid) return 'battered';
  if (st?.feel && st.feel.until > t) return st.feel.k;
  if ((st?.grudge || 0) >= 60) return 'furious';
  const r = R('mood', P.id, d);
  const by = { honourable: ['content', 'eager', 'cheerful'], jovial: ['cheerful', 'cheerful', 'restless'], mercenary: ['restless', 'eager', 'grumbling'], proud: ['eager', 'restless', 'content'],
    wary: ['tired', 'content', 'gloomy'], devout: ['content', 'cheerful', 'tired'], cutthroat: ['grumbling', 'restless', 'eager'], bloodthirsty: ['restless', 'eager', 'grumbling'] }[P.temper];
  return r.pick(by);
}

// What one of them says when you come up to them: their temper, their mood, and how far they trust you.
export function greeting(P, st, t, you) {
  const m = mood(P, st, t), L = first(leader(P).name), tr = st?.trust || 0, met = st?.met;
  if (m === 'battered') return `${L} doesn't get up. "We'll live. Come back when we can stand."`;
  if (m === 'furious') return `${L}'s hand goes to their weapon. "You've got some nerve, walking up to us."`;
  if (m === 'grateful') return `${L} grins. "There's ${you}! The drinks are on us, next time we're near a tavern."`;
  if (m === 'sore') return `${L} won't quite look at you. "Come to gloat?"`;
  if (m === 'elated') return `${L} is all smiles. "Well, if it isn't someone we've beaten! No hard feelings, eh?"`;
  const lines = {
    honourable: [`"Well met, ${you}. Is the road treating you fairly?"`, '"Need anything? We\'re not far from town."'],
    jovial: [`"Ha! ${met ? 'You again! Sit, sit.' : 'A new face! Sit, have a drink.'}"`, '"Have you eaten? You look like you haven\'t eaten."'],
    mercenary: ['"If you\'re here to talk, talk. If you\'re here to pay, even better."', `"${met ? 'Back again.' : 'Don\'t know you.'} What\'s it worth to you?"`],
    proud: [`"${met ? 'You again.' : 'You\'ve heard of us, surely.'} The ${P.name.replace(/^The /, '')}. Remember it."`, '"Looking for someone to measure yourself against?"'],
    wary: ['They stop talking when you come near. "Something you want?"', '"That\'s close enough. What is it?"'],
    devout: ['"The gods\' peace on you, traveller."', '"We were just saying the evening prayer. Join us, if you like."'],
    cutthroat: ['"Nice boots. Long way from anywhere out here, isn\'t it?"', 'They spread out a little as you come near. "Lost, are we?"'],
    bloodthirsty: ['One of them is cleaning something red off a blade. "Oh, look. Company."', '"We were bored. Then you came along."'],
  }[P.temper];
  const r = R('greet', P.id, dayOf(t), tr > 30 ? 1 : 0);
  let line = r.pick(lines);
  if (tr >= 30 && !isEvil(P)) line = `${L} waves you over. "${you}! Good to see a friend out here."`;
  else if (tr <= -40) line = `${L} watches you with flat eyes. "We've nothing to say to you."`;
  return `${L} (${P.name}, ${MOODS[m]}): ${line}`;
}
// Who they are, told by one of them.
export function aboutText(P) {
  const L = leader(P), ms = P.members.map((m) => `${m.name}, a ${RACES[m.race]?.name || m.race} ${CLASSES[m.cls]?.name || m.cls} (level ${m.lvl}), who ${m.quirk}`);
  return `"We're ${P.name}. ${first(L.name)} leads us, for all the good it does." ${ms.join('; ')}. They are a ${TEMPERS[P.temper].name.toLowerCase()} lot: a team that ${TEMPERS[P.temper].words}.`;
}
// What they are after, and how far they have got with it.
export function ambitionText(P, d) {
  const A = AMBITIONS[P.ambition], h = holdingOf(P, d), L = first(leader(P).name);
  if (h) return `${L}: "We did it. ${h.charAt(0).toUpperCase() + h.slice(1)}, ours. We go back there every few days, to see it's still standing."`;
  const say = {
    land: '"Land. A few fields and a roof of our own. We\'re saving every coin for it."',
    guild: '"A guild house. A proper one, with our name over the door."',
    lair: `"A lair. ${P.lairAt.charAt(0).toUpperCase() + P.lairAt.slice(1)}: we've had our eye on it. Somewhere ours, that nobody comes into uninvited." (Not every lair is a den of thieves.)`,
    faith: '"A shrine, by the road, where travellers can rest and pray. The gods have been good to us."',
    wealth: '"Money. Enough of it that we never have to sleep in a ditch again."',
    ladder: '"The top of the Ranked Ladder. Adamantite. Then they\'ll know our name."',
    wander: '"Nothing in particular. The next town, the next hill. Why settle?"',
    infamy: '"We want them to tell stories about us. Scary ones."',
  }[P.ambition];
  return `${L}: ${say}${P.doneDay != null ? ` (By the look of their purses they will have it in ${Math.max(1, P.doneDay - d)} day${P.doneDay - d === 1 ? '' : 's'} or so.)` : ''}`;
}
// A member's own line, now and then: their quirk, told by someone else in the team.
export function quirkLine(P, t) {
  const r = R('quirk', P.id, Math.floor(t / 3600)), i = r.int(0, P.members.length - 1), j = (i + 1) % P.members.length, m = P.members[i];
  return `${first(P.members[j].name)} jerks a thumb at ${first(m.name)}: "Don't mind ${m.sex === 'f' ? 'her' : 'him'}. ${m.sex === 'f' ? 'She' : 'He'} ${m.quirk}."`;
}

// ------------------------------------------------------------------------------------------------ crime and bounties
// An evil team's crimes, day by day (the same in every game): the cutthroats rob, the bloodthirsty kill. Only on days
// they are out in a region. Returns { robbed, killed } between day a (inclusive) and b (exclusive).
export function crimeOn(P, d) {
  if (!isEvil(P)) return null;
  const D = dayPlan(P, d);
  if (!D.region || D.kind === 'mend') return null;
  const r = R('crime', P.id, d);
  if (P.temper === 'bloodthirsty') return r.chance(0.3) ? 'killed' : r.chance(0.2) ? 'robbed' : null;
  return r.chance(0.4) ? 'robbed' : r.chance(0.04) ? 'killed' : null;
}
export function crimes(P, a, b) {
  const out = { robbed: 0, killed: 0 };
  for (let d = Math.max(0, a); d < b; d++) { const c = crimeOn(P, d); if (c) out[c]++; }
  return out;
}
// The price on an evil team's heads (a poster on the guild's board): after a killing or three robberies since their
// bounty was last paid, the more the dearer, up to four times a felon's pay of their level (sim/contracts.js).
export function bounty(P, st, d) {
  if (!isEvil(P)) return 0;
  const c = crimes(P, st?.claimed ?? 0, d);
  if (!c.killed && c.robbed < 3) return 0;
  const k = Math.min(4, 0.6 + 0.4 * c.killed + 0.15 * c.robbed);
  return Math.round(felonPayFor(P.lvl).coin * k);
}
const VICTIMS = ['a pedlar', 'two pilgrims', 'a farmer and his son', 'a courier', 'a wagon driver', 'a hunter', 'a family on the move', 'a priest on his rounds', 'a woodcutter', 'a lone adventurer'];
export function crimeRumor(P, d, c) {
  const r = R('crimew', P.id, d), D = dayPlan(P, d), at = D.region === 'borderlands' ? r.pick(['the Carne road', 'the forest road', 'the road to the waystation', 'the Hollin track', 'the road north of E-Rantel']) : `the roads outside ${REGION_NAME[D.region]}`;
  return c === 'killed' ? `${r.pick(VICTIMS)} found dead on ${at}. Folk say ${P.name} were seen nearby.` : `${r.pick(VICTIMS)} robbed on ${at} by a band that sounds like ${P.name}.`;
}

// ------------------------------------------------------------------------------------------------ dealing with them
// Hiring them: whether they will, for how many battles, and what it costs (a felon's pay of their level, a share of it
// a battle, by temper; less for a team that trusts you). Two of them (their front and their healer), or all four.
export const HIRE_DAYS = 10;
const FEE = { honourable: 0.8, jovial: 0.85, mercenary: 1, proud: 1.2, wary: 1.1, devout: 0.7, cutthroat: 1.4 };
export function hireTerms(P, st, you) {
  const L = first(leader(P).name), tr = st?.trust || 0, d = dayOf(you.t);
  if (st?.laid != null && d < st.laid) return { ok: false, why: `${L}: "Look at us. We can barely stand."` };
  if (P.temper === 'bloodthirsty') return { ok: false, why: `${L} laughs. "We don't fight for other people's coin. We fight because we like it."` };
  if (P.temper === 'cutthroat' && tr < 10) return { ok: false, why: `${L}: "And turn our backs on you? I don't think so."` };
  if (P.temper === 'wary' && tr < 30) return { ok: false, why: `${L}: "We don't know you well enough for that."` };
  if (P.temper === 'proud' && you.lvl < P.lvl - 10) return { ok: false, why: `${L}: "Follow someone weaker than us? Come back when you've grown."` };
  if ((P.temper === 'honourable' || P.temper === 'devout') && (you.karma ?? 0) < -100) return { ok: false, why: `${L}: "We know what you are. No."` };
  if (tr <= -40) return { ok: false, why: `${L}: "Not for any money."` };
  const per = Math.max(20, Math.round(felonPayFor(P.lvl).coin * 0.35 * (FEE[P.temper] || 1) * (1 - Math.min(0.3, Math.max(0, tr) / 200))));
  return { ok: true, battles: 3, two: per * 3, four: Math.round(per * 3 * 1.8), per };
}
// What they would give you, unasked, when they are fond of you: something of their level.
export function giftFor(P, t) {
  const r = R('gift', P.id, dayOf(t)), lv = P.lvl;
  const pool = lv >= 60 ? ['potion_red', 'potion_greater', 'scroll_fireball', 'mithril_ingot', 'orichalcum_ingot'] : lv >= 30 ? ['potion_greater', 'potion_healing', 'mana_potion', 'mithril_ingot', 'scroll_shock_wave'] : ['potion_healing', 'potion_minor', 'mana_potion', 'steel_ingot', 'herb_stew', 'antidote'];
  return { id: r.pick(pool.filter((x) => ITEMS[x])), n: lv >= 30 ? 1 : 2 };
}
// What they have to sell today (a few things of their level): [{ id, n, price }]. The cutthroats' goods are stolen,
// and cheap for it.
const MARKUP = { honourable: 1.1, jovial: 1, mercenary: 1.35, proud: 1.25, wary: 1.2, devout: 1, cutthroat: 0.7, bloodthirsty: 1.5 };
export function stockOf(P, t, extra = []) {
  const r = R('stock', P.id, dayOf(t)), lv = P.lvl;
  const ids = lv >= 60 ? ['potion_red', 'potion_greater', 'mana_potion', 'scroll_fireball', 'orichalcum_ingot', 'adamantite_ingot', 'mithril_ingot']
    : lv >= 30 ? ['potion_greater', 'potion_healing', 'mana_potion', 'scroll_shock_wave', 'scroll_thunderlance', 'mithril_ingot', 'mithril_ore', 'troll_hide']
      : ['potion_minor', 'potion_healing', 'mana_potion', 'antidote', 'scroll_magic_arrow', 'scroll_healing', 'steel_ingot', 'wolf_pelt', 'rations'];
  const out = r.shuffle(ids.filter((x) => ITEMS[x])).slice(0, 4).map((id) => ({ id, n: r.int(1, 3) }));
  for (const id of extra) if (ITEMS[id]) out.push({ id, n: 1 });
  return out.map((x) => ({ ...x, price: Math.max(1, Math.round((ITEMS[x.id].value || 10) * (MARKUP[P.temper] || 1))) }));
}
// Asked to join you (your party, your guild, your lair): never. Each says no in its own way.
export function joinRefusal(P) {
  const L = first(leader(P).name);
  return {
    honourable: `${L} smiles, but shakes their head. "We made an oath to each other a long time ago. We stay together, and we stay ourselves."`,
    jovial: `${L} roars with laughter. "Join you? And who'd keep this lot out of trouble? No, no. But we'll drink to the offer!"`,
    mercenary: `${L}: "We don't sell ourselves. We rent. There's a difference."`,
    proud: `${L} draws themself up. "${P.name} follow no one's banner but their own."`,
    wary: `${L} just looks at you for a long moment. "No."`,
    devout: `${L}: "We are already sworn: to each other, and to the gods. There's no room in that for another oath."`,
    cutthroat: `${L} snorts. "And split the take with you? Get lost."`,
    bloodthirsty: `${L} grins, wide and wrong. "We could take you with us. In pieces."`,
  }[P.temper];
}
// The odds that you get away when they come at you: your level against theirs, your speed, and a horse under you.
export function runOdds(P, you) {
  const p = 0.35 + ((you.dex || 10) - 10) * 0.02 + (you.riding ? 0.2 : 0) - (P.lvl - you.lvl) * 0.015;
  return Math.max(0.1, Math.min(0.85, p));
}
// When they come up to you, and what for: a roll once an hour while they are near you (ctx: { lvl, coin, town, quest,
// t, rnd }). attack: the evil, on the open road, when they think they can take you (or someone who hates you); gift:
// those who like you; trade, help (a job in the wilds going badly), challenge (the proud: a friendly bout), greet.
export function approach(P, st, ctx) {
  const rnd = ctx.rnd || Math.random, d = dayOf(ctx.t), tr = st?.trust || 0;
  if (st?.laid != null && d < st.laid) return null;
  if ((st?.lastApproach || -1e9) > ctx.t - 6 * 3600) return null; // not more than once in six hours
  const strong = P.lvl >= ctx.lvl - 5;
  if (!ctx.town) {
    if (P.temper === 'bloodthirsty' && rnd() < (strong ? 0.4 : 0.08)) return 'attack';
    if (P.temper === 'cutthroat' && rnd() < (strong ? 0.25 + Math.min(0.15, (ctx.coin || 0) / 1e6) : 0.05)) return 'attack';
    if (((st?.grudge || 0) >= 60 || tr <= -40) && rnd() < 0.3) return 'attack';
  }
  if (isEvil(P)) return null;
  if (ctx.quest && rnd() < 0.25) return 'help';
  if (P.temper === 'proud' && tr > -10 && rnd() < 0.15) return 'challenge';
  if ((tr >= 30 || mood(P, st, ctx.t) === 'grateful') && rnd() < (P.temper === 'jovial' ? 0.2 : 0.12)) return 'gift';
  if (rnd() < (P.temper === 'mercenary' || P.temper === 'jovial' ? 0.12 : 0.05)) return 'trade';
  return st?.met && rnd() < 0.4 ? 'greet' : null;
}
// Gossip: what one of them says about the other teams (and themselves): who got what they were after, who has a price on
// them, friends and rivals, how the ladder is going (houses: the ladder's standing of every house team, if known).
export function gossip(P, t, houses = null, rnd = Math.random) {
  const d = dayOf(t), L = first(leader(P).name), { friend, rival } = relations(P.id), out = [];
  const name = (id) => persona(id)?.name || 'someone';
  if (friend) out.push(`${L}: "If you see ${name(friend)}, tell them they still owe us a round."`);
  if (rival) out.push(`${L} spits. "${name(rival)}. If you run into them, give them a kick from us."`);
  for (const id of WT_IDS) {
    if (id === P.id) continue;
    const Q = persona(id);
    if (Q.doneDay === d - 1 || Q.doneDay === d) out.push(`"Did you hear? ${Q.name} got ${AMBITIONS[Q.ambition].holding(Q)}. Good for them."`);
    if (isEvil(Q) && crimeOn(Q, d - 1)) out.push(`"Watch the roads. ${crimeRumor(Q, d - 1, crimeOn(Q, d - 1))}"`);
  }
  const H = houses?.[P.id];
  if (H) out.push(`${L}: "${H.w} won, ${H.l} lost on the ladder${H.g ? `, and every beating made us harder` : ''}. ${H.tier >= 4 ? 'Not bad, eh?' : 'We\'ll climb.'}"`);
  return out.length ? out[Math.floor(rnd() * out.length)] : `${L}: "Quiet on the roads lately. Too quiet."`;
}
// After a fight in the world (you won: they are laid up for a day): how they take it, and what it does to you and them.
// how: 'they' (they attacked you), 'you' (you attacked them), 'spar' (a friendly bout: no one hurt).
export function afterFight(P, st, won, how, t) {
  const d = dayOf(t);
  st.met = true;
  if (how === 'spar') {
    if (won) { st.beaten++; addTrust(st, P.temper === 'proud' ? 6 : 4); feel(st, P.temper === 'proud' ? 'sore' : 'cheerful', t, 12); }
    else { st.lost++; addTrust(st, 3); feel(st, 'elated', t, 12); }
    return;
  }
  if (won) {
    st.beaten++; st.laid = d + 1;
    if (how === 'you') { addTrust(st, isEvil(P) ? 0 : -25); st.grudge = Math.min(100, (st.grudge || 0) + (isEvil(P) ? 20 : 40)); }
    else { addTrust(st, isEvil(P) ? -5 : 5); st.grudge = Math.min(100, (st.grudge || 0) + (isEvil(P) ? 30 : 0)); }
  } else {
    st.lost++;
    feel(st, 'elated', t, 24);
    st.grudge = Math.max(0, (st.grudge || 0) - 30); // a score settled
  }
}
// What beating them does to your karma: an evil team, good; a decent one you set on, bad.
export const karmaFor = (P, how, won) => (how === 'spar' || !won ? 0 : isEvil(P) ? 8 : how === 'you' ? -15 : 0);
// What they take when they beat you: the cutthroats your purse (half), the bloodthirsty a little (they wanted blood,
// not coin), a decent team you set on nothing.
export const takeFor = (P, how) => (how === 'spar' ? 0 : P.temper === 'cutthroat' ? 0.5 : P.temper === 'bloodthirsty' ? 0.15 : how === 'you' ? 0 : 0.1);
// A gift you give them: how much it moves them (more for what they like; nothing much for a trinket to the strong).
export function giftTrust(P, id, n = 1) {
  const it = ITEMS[id];
  if (!it) return 0;
  const worth = (it.value || 1) * n, scale = Math.max(30, P.lvl * P.lvl * 2);
  const base = Math.max(1, Math.min(10, Math.round((worth / scale) * 6)));
  return P.likes.includes(likeOf(id)) ? base * 2 : base;
}
export const DAYS = (n) => n * DAY;

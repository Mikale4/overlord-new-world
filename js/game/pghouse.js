// The house's teams on the Ranked Ladder (game/pground.js, server/worker.js provingGround): teams the game itself puts
// on the ladder beside the players' defences, so there is always someone to fight, and who challenge the players'
// defences in their turn (the save program hands their challenges out as chores, and a player's game fights them).
//
// - Made-up teams (GEN_COUNT of them, this game's own): four fighters each, of every playable race and every class a
//   player can take, mixed up. Each still makes some sense: one to hold the line, one to heal, and two more of any
//   kind; each fighter's classes are those its race can take, built level by level as a player's are (the same rules:
//   rpg/character.js levelChoices), most of them in the kind of work it began in, with now and then a dip into
//   something else; its attribute points go where its work wants them; it carries its class's kit, worked up to its
//   level as the arenas' gladiators' is (rpg/arena.js gearFor).
// - Teams of the story's people (CURATED): who is in them was chosen by the game's owner; their builds are the game's
//   own records of them (data/monsters.js, data/story_recruits.js, sim/teamup.js BUILDS). One of the story's people
//   who is in your service in your own world (you recruited Brain) is not in a house team you face: he is with you.
//
// Every game builds a house team the same way from its id, so the save program keeps only its name, level and
// rating. HOUSE_VER goes up whenever the list changes; a game that knows a newer list than the ladder has sends it.
import { RACES, RACE_ORDER } from '../data/races.js';
import { CLASSES, BASE_CLASSES } from '../data/classes.js';
import { FAMILY } from '../data/raceclass.js';
import { MONSTERS } from '../data/monsters.js';
import { ITEMS } from '../data/items.js';
import { ABILITIES } from '../data/abilities.js';
import { STORY_RECRUITS } from '../data/story_recruits.js';
import { NAMED_NPCS } from '../sim/npcs.js';
import { fighterFor } from '../sim/teamup.js';
import * as CH from '../rpg/character.js';
import { gearFor } from '../rpg/arena.js';
import { unitFromMonster } from '../rpg/combat.js';
import { RNG, hashStr } from '../core/math.js';

export const HOUSE_VER = 1;
export const GEN_COUNT = 40;
export const TEAM_SIZE = 4;

// ------------------------------------------------------------------------------------------- the made-up teams
// The kinds of work a fighter can be in, by what it does in a fight: the base classes it can begin in, the families of
// classes it grows into (data/raceclass.js FAMILY), and the attributes it trains.
const ROLES = {
  front: { start: ['fighter', 'warrior', 'samurai', 'monk'], fams: ['martial', 'monk'], attrs: ['str', 'con', 'dex'] },
  heal: { start: ['cleric', 'druid', 'shaman'], fams: ['divine', 'nature'], attrs: ['wis', 'con', 'cha'] },
  arcane: { start: ['mage', 'alchemist', 'bard'], fams: ['arcane'], attrs: ['int', 'dex', 'wis'] },
  skirm: { start: ['ranger', 'gunner', 'thief'], fams: ['hunter', 'shadow'], attrs: ['dex', 'con', 'int'] },
};
const BASE_ATTRS = {
  front: { str: 15, con: 14, dex: 12 }, heal: { wis: 15, con: 13, cha: 12 }, arcane: { int: 15, dex: 12, wis: 12 }, skirm: { dex: 15, con: 12, int: 12 },
};
const FIRST = ['Ash', 'Bryn', 'Cael', 'Dorn', 'Edda', 'Fenra', 'Gorm', 'Hesk', 'Ilsa', 'Jarro', 'Kesh', 'Lira', 'Morv', 'Nessa', 'Orrin', 'Pell', 'Quill', 'Rook', 'Sabe', 'Tamsin',
  'Ulric', 'Vesna', 'Wulf', 'Yara', 'Zed', 'Arn', 'Brisa', 'Corvin', 'Dagna', 'Ezra', 'Faye', 'Grell', 'Holt', 'Ivo', 'Juna', 'Korr', 'Lusk', 'Maren', 'Nox', 'Oda', 'Pyra', 'Rask',
  'Sorrel', 'Thane', 'Uma', 'Vex', 'Wren', 'Xan'];
const EPITHET = ['the Quiet', 'Ironjaw', 'of the Marsh', 'Ninefingers', 'the Grey', 'Stormborn', 'the Patient', 'Ashhand', 'the Lucky', 'Longstride', 'the Vow', 'Saltblood', 'the Wry',
  'Cinderkin', 'the Mild', 'Thornback', 'the Last', 'Oathless', 'the Kind', 'Redcap', 'the Slow', 'Bonecrow', 'the Bright', 'Hollowell'];
const ADJ = ['Crimson', 'Ashen', 'Iron', 'Hollow', 'Silver', 'Sable', 'Gilded', 'Broken', 'Laughing', 'Restless', 'Seventh', 'Wandering', 'Salt', 'Thorn', 'Cinder', 'Pale', 'Howling',
  'Stray', 'Midnight', 'Copper'];
const NOUN = ['Lanterns', 'Hounds', 'Oaths', 'Crows', 'Wheels', 'Spears', 'Kettles', 'Masks', 'Bells', 'Banners', 'Knots', 'Foxes', 'Anvils', 'Moths', 'Pikes', 'Ravens', 'Tusks',
  'Candles', 'Coins', 'Wolves'];
const HAIR = [0x1a1a1a, 0x3a2a1a, 0x5a3a1a, 0x8a5a2a, 0xb08040, 0xd8c890, 0x8a8a8a, 0x6a2a1a, 0xe0e0e0, 0x2a3a5a];

// Classes a fighter of the made-up teams never takes: one character's own (Frieren's studies, Rimuru's evolutions),
// the World classes (a World Item's), and the Spiritualist (it locks every other class away).
const off = (id) => { const C = CLASSES[id]; return !C || C.only || C.tempest || C.tier === 'world' || id === 'spiritualist'; };
// The level of the made-up team n (0 to GEN_COUNT-1): from 5 up to 100, spread evenly.
export const genLevel = (n) => Math.round(5 + (n * 95) / (GEN_COUNT - 1));
const genId = (n) => `g${String(n + 1).padStart(2, '0')}`;

// Who one fighter of a made-up team is (cheap: no levels yet): its race, the class it began in, its name and look.
function genPlan(seed, role) {
  const r = new RNG(hashStr(seed)), R = ROLES[role];
  // a race that can begin in this kind of work at all
  let race = null, cls = null;
  for (let k = 0; k < 20 && !cls; k++) {
    race = r.pick(RACE_ORDER.filter((x) => RACES[x]));
    const ok = R.start.filter((c) => CH.classAllowed(race, c));
    if (ok.length) cls = r.pick(ok);
  }
  if (!cls) { race = 'human'; cls = R.start[0]; }
  const sex = r.chance(0.5) ? 'f' : 'm';
  const id = 'hg_' + seed.replace(/[^a-z0-9]/gi, '_');
  return { r, R, race, cls, sex, id, name: `${r.pick(FIRST)} ${r.pick(EPITHET)}`, look: { seed: id, sex, hair: r.pick(HAIR), hairStyle: r.int(0, 5), beard: sex === 'm' && r.chance(0.35) } };
}
// The deeds a veteran of the ladder has to their name (the classes that ask for them: data/classes.js req), and what
// a temple has given them: the house's fighters have fought their way up, so a class asks only its level, its classes
// and its attributes of them.
const VETERAN = {};
for (const C of Object.values(CLASSES)) for (const q of C.req || []) if (q.deed) VETERAN[q.deed] = Math.max(VETERAN[q.deed] || 0, q.n);
const VET_CTX = { flags: { temple_ordained: true } };
// One fighter of a made-up team, the same every time for the same seed.
export function genFighter(seed, lvl, role) {
  const P = genPlan(seed, role), { r, R, race, cls, sex, id } = P;
  const c = CH.newCharacter({ id, name: P.name, race, sex, cls, attrs: BASE_ATTRS[role], rollSeed: CH.seedOf(id), look: P.look });
  // its kit first (a class can ask for the armour it wears), and the deeds of a veteran
  for (const [slot, it] of Object.entries(gearFor(race, cls, lvl))) if (ITEMS[it]) c.equip[slot] = it;
  if (lvl >= 8) Object.assign(c.deeds, VETERAN);
  // the rest of its levels, one at a time, among what it could take at each (a player's own choices): mostly the work
  // it began in, and the higher classes of that work as soon as it can take them; its race's own line now and then;
  // once in a while something else altogether. Its attribute points as it earns them, where its work wants them.
  const fams = new Set(R.fams), spend = () => { for (let k = 0; k < 20 && (c.attrPoints || 0) > 0; k++) CH.spendAttr(c, r.chance(0.6) ? R.attrs[0] : r.pick(R.attrs)); };
  spend();
  for (let L = 1; L < lvl; L++) {
    // (a Bard wears a Bard's gear and nothing else: only one who began as a Bard takes it up)
    const opts = CH.levelChoices(c, VET_CTX).filter((st) => st.ok && !st.hidden && !off(st.id) && (st.id !== 'bard' || c.classes.bard));
    if (!opts.length) break;
    const w = (st) => {
      const C = CLASSES[st.id], held = (c.classes[st.id] || 0) > 0, mine = fams.has(FAMILY[st.id]), higher = C.tier && C.tier !== 'base';
      let x = C.racial ? 1.2 : mine ? (higher ? 14 : 6) : higher ? 1 : 0.3;
      if (held) x *= 2.5;
      return x;
    };
    const pick = r.weighted(opts, w);
    c.pendingLevels++;
    CH.addClassLevel(c, pick.id);
    spend();
  }
  if (CH.isBard(c)) CH.bardStrip(c, null);
  c.tactic = 'balanced';
  CH.restore(c);
  return c;
}

// The made-up team n: its name, level and four fighters (one to hold the line, one to heal, two of any kind).
export function genTeam(n, planOnly = false) {
  const id = genId(n), lvl = genLevel(n), r = new RNG(hashStr('pgteam:' + id));
  const roles = ['front', 'heal', r.pick(['front', 'arcane', 'skirm']), r.pick(Object.keys(ROLES))];
  const lv = roles.map(() => Math.max(1, Math.min(CH.MAX_LEVEL, lvl + r.int(-2, 2))));
  const name = `The ${r.pick(ADJ)} ${r.pick(NOUN)}`;
  if (planOnly) return { id, name, lvl, sum: roles.map((role, i) => { const P = genPlan(`${id}:${i}`, role); return { n: P.name, c: `${RACES[P.race].name} ${CLASSES[P.cls].name}`, l: lv[i] }; }) };
  return { id, name, lvl, chars: roles.map((role, i) => genFighter(`${id}:${i}`, lv[i], role)), mons: [], made: true };
}

// --------------------------------------------------------------------------------- the teams of the story's people
// Members: { mon } a fighter of data/monsters.js at its level there (or lvl); { recruit } one of the story's people
// who can join you (data/story_recruits.js), as they are when they join; { npc } a story adventurer as they fight beside
// you (sim/teamup.js fighterFor). Who is in each team was chosen by the game's owner; the levels are this game's.
export const CURATED = [
  { id: 'darkness', name: 'Darkness', about: 'Momon, Nabe and Hamsuke: the adamantite team of E-Rantel.',
    members: [{ mon: 'momon' }, { mon: 'narberal', name: 'Nabe', preset: 'nabe' }, { recruit: 'hamsuke' }] },
  { id: 'capital_raid', name: 'Sebas and the raid on the Eight Fingers', about: 'Sebas Tian, Solution Epsilon, Climb and Brain Unglaus.',
    members: [{ mon: 'sebas' }, { mon: 'solution' }, { mon: 'climb' }, { recruit: 'brain' }] },
  { id: 'kings_blades', name: 'The King\'s blades', about: 'Gazef Stronoff, Brain Unglaus and Climb.',
    members: [{ mon: 'gazef' }, { recruit: 'brain' }, { mon: 'climb' }] },
  { id: 'swords_of_darkness', name: 'The Swords of Darkness', about: 'Peter Mork, Lukrut Volve, Ninya and Dyne Woodwonder: silver-plate adventurers of E-Rantel.',
    members: [{ npc: 'peter' }, { npc: 'lukrut' }, { npc: 'ninya' }, { npc: 'dyne' }] },
  { id: 'foresight', name: 'Foresight', about: 'Hekkeran Termite, Imina, Roberdyck Goltron and Arche Eeb Rile Furt: workers of the Empire.',
    members: [{ recruit: 'hekkeran' }, { recruit: 'imina' }, { recruit: 'roberdyck' }, { recruit: 'arche' }] },
];

// A story recruit as they are when they join you (the same build as game.js joinStory makes).
function recruitChar(id) {
  const R = STORY_RECRUITS[id];
  const c = CH.newCharacter({ id: 'hc_' + id, name: R.name, race: R.race, sex: R.sex, look: { sex: R.sex }, karma: R.karma, fixedKit: true, rollSeed: CH.seedOf(id) });
  for (const [cls, n] of R.classes) for (let i = 0; i < n; i++) {
    if (!Object.keys(c.classes).length) CH.addClassLevel(c, cls, true);
    else { c.pendingLevels++; CH.addClassLevel(c, cls); }
  }
  for (const [slot, it] of Object.entries(R.equip || {})) if (ITEMS[it]) c.equip[slot] = it;
  for (const a of R.learned || []) if (ABILITIES[a] && !c.learned.includes(a)) c.learned.push(a);
  if (R.preset) c.preset = R.preset;
  if (R.monster) c.monster = R.monster;
  c.story = id; c.tactic = 'balanced';
  CH.restore(c);
  return c;
}
const npcChar = (id) => { const n = NAMED_NPCS.find((x) => x.id === id); const c = fighterFor(n); c.id = 'hc_' + id; c.name = n.name; if (n.preset) c.preset = n.preset; return c; };
const monLevel = (m) => m.lvl || MONSTERS[m.mon]?.lvl || 1;
const memberLevel = (m) => (m.mon ? monLevel(m) : m.recruit ? STORY_RECRUITS[m.recruit].classes.reduce((s, [, n]) => s + n, 0) : NAMED_NPCS.find((x) => x.id === m.npc)?.lvl || 1);
const memberName = (m) => m.name || (m.mon ? MONSTERS[m.mon].name : m.recruit ? STORY_RECRUITS[m.recruit].name : NAMED_NPCS.find((x) => x.id === m.npc)?.name || '?');
// Is this member with you in your own world (recruited), and so not in the house's team?
export const withYou = (S, m) => !!(m.recruit && S?.companions?.[m.recruit]);

// A curated team as you face it: its people, less any of them who are in your service in your world.
export function curatedTeam(T, S = null) {
  const here = T.members.filter((m) => !withYou(S, m));
  const use = here.length ? here : T.members;
  const chars = [], mons = [];
  for (const m of use) {
    if (m.mon) mons.push({ id: 'hm_' + m.mon, mid: m.mon, lvl: monLevel(m), name: memberName(m), preset: m.preset || null });
    else chars.push(m.recruit ? recruitChar(m.recruit) : npcChar(m.npc));
  }
  return { id: T.id, name: T.name, about: T.about, lvl: teamLevel(T.members), chars, mons, left: T.members.filter((m) => !use.includes(m)).map(memberName) };
}
const teamLevel = (members) => Math.round(members.reduce((s, m) => s + memberLevel(m), 0) / members.length);

// ------------------------------------------------------------------------------------------------ for the ladder
// Every house team's row as the save program keeps it: { id, name, lvl, sum } (sum: who is in it, as the ladder shows).
export function houseRows() {
  const rows = [];
  for (let n = 0; n < GEN_COUNT; n++) { const T = genTeam(n, true); rows.push({ id: T.id, name: T.name, lvl: T.lvl, sum: T.sum }); }
  for (const T of CURATED) rows.push({ id: T.id, name: T.name, lvl: teamLevel(T.members), sum: T.members.map((m) => ({ n: memberName(m), c: 'From the story', l: memberLevel(m) })) });
  return rows;
}
export function sumOf(T) {
  return [...T.chars.map((c) => ({ n: c.name, c: c.monster ? 'Monster' : Object.keys(c.classes || {}).filter((k) => !CLASSES[k]?.racial).sort((a, b) => c.classes[b] - c.classes[a]).map((k) => CLASSES[k]?.name || k).slice(0, 2).join('/') || RACES[c.race]?.name || '?', l: CH.totalLevel(c) })),
    ...T.mons.map((x) => ({ n: x.name, c: 'From the story', l: x.lvl }))];
}
// A house team by its id, as you face it in your world (S); null for an id this version doesn't know.
const cache = new Map();
export function houseTeam(id, S = null) {
  const T = CURATED.find((x) => x.id === id);
  if (T) return curatedTeam(T, S);
  const m = /^g(\d+)$/.exec(id || ''), n = m ? +m[1] - 1 : -1;
  if (!(n >= 0 && n < GEN_COUNT)) return null;
  if (!cache.has(id)) cache.set(id, genTeam(n));
  const G = cache.get(id);
  return { ...G, chars: G.chars.map((c) => JSON.parse(JSON.stringify(c))) };
}
// A house team's monsters as battle units (its characters go through coopaway.kitUnits like any party's).
export function houseMonUnits(T, key, side) {
  return (T.mons || []).map((x) => {
    const u = unitFromMonster(x.mid, side, { lvl: x.lvl, name: x.name, uid: `${key}~${x.id}`, controlled: false });
    u.side = side; u.controlled = false; u.owner = key;
    if (side !== 'ally') u.fz = -1;
    if (x.preset) u.model = x.preset; // drawn as the team knows them (Narberal as Nabe, in her adventurer's cloak)
    return u;
  });
}
// What a portrait of each of a house team's fighters is drawn from (render/faces.js, through entities.modelForChar).
export const houseFaces = (T) => [...T.chars, ...T.mons.map((x) => ({ id: x.id, name: x.name, preset: x.preset || MONSTERS[x.mid]?.model, lvl: x.lvl }))];

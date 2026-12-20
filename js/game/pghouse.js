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
import { CLASSES, BASE_CLASSES, TEMPEST } from '../data/classes.js';
import { FAMILY } from '../data/raceclass.js';
import { MONSTERS } from '../data/monsters.js';
import { ITEMS } from '../data/items.js';
import { ABILITIES } from '../data/abilities.js';
import { STORY_RECRUITS } from '../data/story_recruits.js';
import { NAMED_NPCS } from '../sim/npcs.js';
import { fighterFor } from '../sim/teamup.js';
import * as CH from '../rpg/character.js';
import { gearFor, gearUp } from '../rpg/arena.js';
import { unitFromMonster } from '../rpg/combat.js';
import { RNG, hashStr } from '../core/math.js';
import { spawnFrieren, FRIEREN_PATH } from '../sim/frieren.js';
import { spawnRimuru, synthesize } from '../sim/rimuru.js';

export const HOUSE_VER = 7;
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
function genHead(n) {
  const id = genId(n), lvl = genLevel(n), r = new RNG(hashStr('pgteam:' + id));
  const roles = ['front', 'heal', r.pick(['front', 'arcane', 'skirm']), r.pick(Object.keys(ROLES))];
  const lv = roles.map(() => Math.max(1, Math.min(CH.MAX_LEVEL, lvl + r.int(-2, 2))));
  return { id, lvl, roles, lv, name: `The ${r.pick(ADJ)} ${r.pick(NOUN)}` };
}
// Every made-up team's name is its own: one that comes out the same as an earlier team's is drawn again.
let NAMES = null;
export function genName(n) {
  if (!NAMES) {
    NAMES = [];
    const used = new Set();
    for (let k = 0; k < GEN_COUNT; k++) {
      let nm = genHead(k).name;
      const r2 = new RNG(hashStr('pgname:' + genId(k)));
      for (let t = 0; t < 400 && used.has(nm); t++) nm = `The ${r2.pick(ADJ)} ${r2.pick(NOUN)}`;
      used.add(nm); NAMES.push(nm);
    }
  }
  return NAMES[n];
}
export function genTeam(n, planOnly = false) {
  const { id, lvl, roles, lv } = genHead(n), name = genName(n);
  if (planOnly) return { id, name, lvl, sum: roles.map((role, i) => { const P = genPlan(`${id}:${i}`, role); return { n: P.name, c: `${RACES[P.race].name} ${CLASSES[P.cls].name}`, l: lv[i] }; }) };
  return { id, name, lvl, chars: roles.map((role, i) => genFighter(`${id}:${i}`, lv[i], role)), mons: [], made: true };
}

// Who is in made-up team n, cheaply (no levels built): for the world (sim/wteams.js), which only needs to know who they
// are and to draw them. genShell: one of them as a character good enough to draw (race, look, the kit of the class
// they began in at their level), never to fight with (houseTeam builds them in full for that).
export function genMembers(n) {
  const { id, roles, lv } = genHead(n);
  return roles.map((role, i) => { const P = genPlan(`${id}:${i}`, role); return { id: P.id, name: P.name, race: P.race, cls: P.cls, sex: P.sex, role, lvl: lv[i] }; });
}
export function genShell(n, i) {
  const { id, roles, lv } = genHead(n), P = genPlan(`${id}:${i}`, roles[i]);
  const c = CH.newCharacter({ id: P.id, name: P.name, race: P.race, sex: P.sex, cls: P.cls, attrs: BASE_ATTRS[roles[i]], rollSeed: CH.seedOf(P.id), look: P.look });
  for (const [slot, it] of Object.entries(gearFor(P.race, P.cls, lv[i]))) if (ITEMS[it]) c.equip[slot] = it;
  return c;
}

// --------------------------------------------------------------------------------- the teams of the story's people
// Members: { mon } a fighter of data/monsters.js at its level there (or lvl); { recruit } one of the story's people
// who can join you (data/story_recruits.js), as they are when they join; { npc } a story adventurer as they fight beside
// you (sim/teamup.js fighterFor; build: how they fight here when the game has no build of theirs); { guest } Frieren
// or Rimuru, the wanderers who can join you (sim/frieren.js, sim/rimuru.js), built as the game builds them, at lvl.
// Who is in each team was chosen by the game's owner; the levels are this game's.
export const CURATED = [
  { id: 'darkness', name: 'Darkness', about: 'Momon, Nabe and Hamsuke: the adamantite team of E-Rantel.',
    members: [{ mon: 'momon' }, { mon: 'narberal', name: 'Nabe', preset: 'nabe' }, { recruit: 'hamsuke' }] },
  { id: 'capital_raid', name: 'Sebas and Solution', about: 'Sebas Tian and Solution Epsilon, as they went about the royal capital.',
    members: [{ mon: 'sebas' }, { mon: 'solution' }] },
  { id: 'kings_blades', name: 'The King\'s blades', about: 'Gazef Stronoff, Brain Unglaus and Climb.',
    members: [{ mon: 'gazef' }, { recruit: 'brain' }, { mon: 'climb' }] },
  { id: 'swords_of_darkness', name: 'The Swords of Darkness', about: 'Peter Mork, Lukrut Volve, Ninya and Dyne Woodwonder: silver-plate adventurers of E-Rantel.',
    members: [{ npc: 'peter' }, { npc: 'lukrut' }, { npc: 'ninya' }, { npc: 'dyne' }] },
  { id: 'foresight', name: 'Foresight', about: 'Hekkeran Termite, Imina, Roberdyck Goltron and Arche Eeb Rile Furt: workers of the Empire.',
    members: [{ recruit: 'hekkeran' }, { recruit: 'imina' }, { recruit: 'roberdyck' }, { recruit: 'arche' }] },
  { id: 'lizardmen', name: 'The lizardmen of the lake', about: 'Zaryusu Shasha with Frost Pain, Crusch Lulu of the Red Eye, Zenberu Gugu of the Dragon Tusk and Shasryu Shasha of the Green Claw.',
    members: [{ mon: 'zaryusu' }, { npc: 'crusch', preset: 'crusch', build: { cls: 'druid', equip: { main: 'staff_oak', body: 'robe' } } }, { recruit: 'zenberu' },
      { npc: 'shasryu', preset: 'shasryu', build: { cls: 'warrior', equip: { main: 'greatsword_iron', body: 'hide_armor' } } }] },
  { id: 'pleiades', name: 'The Pleiades', about: 'Yuri Alpha, Lupusregina Beta, CZ2128 Delta (Shizu) and Entoma Vasilissa Zeta: battle maids of the Great Tomb of Nazarick.',
    members: [{ mon: 'yuri' }, { mon: 'lupusregina' }, { mon: 'cz', name: 'Shizu' }, { mon: 'entoma' }] },
  { id: 'wanderers', name: 'Frieren and Rimuru', about: 'Frieren the mage and Rimuru Tempest, the two wanderers, together: a team of two.',
    members: [{ guest: 'frieren', lvl: 73 }, { guest: 'rimuru', lvl: 65 }] }, // (Frieren as she starts: sim/frieren.js FRIEREN_BUILD)
  { id: 'nazarick', name: 'Ainz Ooal Gown', about: 'Ainz Ooal Gown with Albedo, and the twin Guardians of the Sixth Floor, Aura and Mare.',
    members: [{ mon: 'ainz' }, { mon: 'albedo' }, { mon: 'aura' }, { mon: 'mare' }] },
  { id: 'jaldabaoth', name: 'Jaldabaoth', about: 'Demiurge as Jaldabaoth, with his three Evil Lords: Wrath, Envy and Greed.',
    members: [{ mon: 'jaldabaoth' }, { mon: 'evil_lord_wrath' }, { mon: 'evil_lord_envy' }, { mon: 'evil_lord_greed' }] },
  { id: 'shalltear', name: 'Shalltear Bloodfallen', about: 'Shalltear Bloodfallen, Guardian of the First, Second and Third Floors, with three of her Vampire Brides.',
    members: [{ mon: 'shalltear' }, { mon: 'vampire_bride', key: 'bride_1' }, { mon: 'vampire_bride', key: 'bride_2' }, { mon: 'vampire_bride', key: 'bride_3' }] },
  // four of the six, as every house team is at most four (the game's own choice: their leader, their armoured front
  // line, their illusionist and their caster; Malmvist and Edström, fencers like Succulent, sit it out). Succulent as
  // himself, not in the maid's dress of the night of the raid (render/models.js succulent_own)
  { id: 'six_arms', name: 'Six Arms', about: 'Four of the Eight Fingers\' Six Arms: Zero, Peshurian, Succulent and Davernoch.',
    members: [{ mon: 'zero' }, { mon: 'peshurian' }, { mon: 'succulent', preset: 'succulent_own' }, { mon: 'davernoch' }] },
  // the heads of the Eight Fingers' divisions the story names: Zero of the security division (Six Arms' leader), Hilma
  // Cygnaeus of narcotics and Cocco Doll of the slave trade (the others are not named). Hilma and Cocco Doll are not
  // fighters in the story and are nowhere else in the game: how they fight here, their levels and their looks are this
  // game's own (Hilma an alchemist, for the drug trade; Cocco Doll a thief)
  { id: 'eight_fingers', name: 'The Eight Fingers\' leaders', about: 'Three heads of the Eight Fingers\' divisions: Zero of security, Hilma Cygnaeus of narcotics and Cocco Doll of the slave trade.',
    members: [{ mon: 'zero' }, { npc: 'hilma', preset: 'hilma', rec: { name: 'Hilma Cygnaeus', sex: 'f', lvl: 22 }, build: { cls: 'alchemist', equip: { main: 'dagger_steel', body: 'silk_finery', hands: 'leather_gloves' } } },
      { npc: 'cocco_doll', preset: 'cocco_doll', rec: { name: 'Cocco Doll', sex: 'm', lvl: 20 }, build: { cls: 'thief', equip: { main: 'dagger_steel', body: 'silk_finery' } } }] },
  // the Blue Rose live at the capital's inn (sim/cityfolk.js), not among the records of sim/npcs.js: rec is theirs as
  // there; how they fight is sim/teamup.js BUILDS
  { id: 'blue_rose', name: 'Blue Rose', about: 'Lakyus Alvein Dale Aindra, Gagaran, Tia and Tina: the Kingdom\'s adamantite team, without Evileye.',
    members: [{ npc: 'lakyus', rec: { name: 'Lakyus Alvein Dale Aindra', sex: 'f', lvl: 31, preset: 'lakyus' } }, { npc: 'gagaran', rec: { name: 'Gagaran', sex: 'f', lvl: 30, preset: 'gagaran' } },
      { npc: 'tia', rec: { name: 'Tia', sex: 'f', lvl: 29, preset: 'tia' } }, { npc: 'tina', rec: { name: 'Tina', sex: 'f', lvl: 29, preset: 'tina' } }] },
];
// the record of an { npc } member
const npcRec = (m) => NAMED_NPCS.find((x) => x.id === m.npc) || (m.rec && { id: m.npc, ...m.rec });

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
function npcChar(m) {
  const n = npcRec(m);
  const c = fighterFor(m.build ? { ...n, build: m.build } : n);
  c.id = 'hc_' + m.npc; c.name = n.name;
  if (m.preset || n.preset) c.preset = m.preset || n.preset;
  return c;
}
// Frieren or Rimuru as the game makes them (sim/frieren.js spawnFrieren, sim/rimuru.js spawnRimuru), at level lvl: Frieren
// in her own studies (the classes she grows into, FRIEREN_PATH), Rimuru through his evolutions (data/classes.js TEMPEST),
// with the analyses his levels ask for (Predator: 12 by level 50, 30 by 75, 60 by 100) and the spells Great Sage
// fuses from them (sim/rimuru.js synthesize).
function guestChar(id, lvl) {
  const S0 = { npcs: {} };
  const c = (id === 'frieren' ? spawnFrieren(S0) : spawnRimuru(S0)).traveler;
  c.id = 'hc_' + id;
  levelTo(c, lvl);
  c.tactic = 'balanced';
  CH.restore(c);
  return c;
}
// One more level for a character of a house team: as that character grows in the game (Frieren and Rimuru), or in the
// class they have the most levels in that they can still take (else any they can), and its attribute points where
// they are strongest.
function levelUp(c) {
  const next = CH.totalLevel(c) + 1;
  if (next > CH.MAX_LEVEL) return false;
  let cls = null;
  if (c.predation) {
    cls = 'tempest_' + TEMPEST.findLast(([l]) => next >= l)[0];
    c.predation.samples = Math.max(c.predation.samples, next >= 100 ? 60 : next >= 75 ? 30 : next >= 50 ? 12 : 0);
  } else if (c.preset === 'frieren') cls = FRIEREN_PATH.find((k) => CH.classStatus(c, k).ok);
  if (!cls) {
    const opts = CH.levelChoices(c, VET_CTX).filter((st) => st.ok && !st.hidden && !off(st.id));
    cls = opts.sort((a, b) => (c.classes[b.id] || 0) - (c.classes[a.id] || 0))[0]?.id;
  }
  if (!cls) return false;
  c.pendingLevels++;
  // (an evolution of Rimuru's is his alone: rpg/character.js addClassLevel knows him by his id)
  const id0 = c.id;
  if (c.predation) c.id = 'rimuru';
  const ok = CH.addClassLevel(c, cls);
  c.id = id0;
  if (!ok) { c.pendingLevels--; return false; }
  if (c.predation) {
    if (next === 5) { c.preset = 'rimuru_human'; c.equip.main ||= 'katana_steel'; }
    if (next === 75) c.preset = 'rimuru_lord';
    synthesize(c);
  }
  for (let k = 0; k < 20 && (c.attrPoints || 0) > 0; k++) CH.spendAttr(c, topAttr(c));
  return true;
}
function levelTo(c, lvl) { for (let k = 0; k < 200 && CH.totalLevel(c) < Math.min(lvl, CH.MAX_LEVEL); k++) if (!levelUp(c)) break; }
const topAttr = (c, n = 0) => { const e = CH.effAttrs(c); return [...CH.ATTRS].sort((a, b) => e[b] - e[a])[n]; };

const monLevel = (m) => m.lvl || MONSTERS[m.mon]?.lvl || 1;
const memberLevel = (m) => (m.mon ? monLevel(m) : m.guest ? m.lvl : m.recruit ? STORY_RECRUITS[m.recruit].classes.reduce((s, [, n]) => s + n, 0) : npcRec(m)?.lvl || 1);
const GUEST_NAME = { frieren: 'Frieren', rimuru: 'Rimuru Tempest' };
const memberName = (m) => m.name || (m.mon ? MONSTERS[m.mon].name : m.guest ? GUEST_NAME[m.guest] : m.recruit ? STORY_RECRUITS[m.recruit].name : npcRec(m)?.name || '?');
// Is this member with you in your own world (recruited: one of the story's people, or Frieren or Rimuru), and so not in
// the house's team?
export const withYou = (S, m) => !!((m.recruit || m.guest) && S?.companions?.[m.recruit || m.guest]);

// A curated team as you face it: its people, less any of them who are in your service in your world. If every one of
// them is (all of Foresight, or Frieren and Rimuru both, recruited), there is no team: empty, and the ladder doesn't
// match you with it (game/pground.js find).
export function curatedTeam(T, S = null) {
  const use = T.members.filter((m) => !withYou(S, m));
  const chars = [], mons = [];
  for (const m of use) {
    if (m.mon) mons.push({ id: 'hm_' + (m.key || m.mon), mid: m.mon, lvl: monLevel(m), name: memberName(m), preset: m.preset || null });
    else chars.push(m.guest ? guestChar(m.guest, m.lvl) : m.recruit ? recruitChar(m.recruit) : npcChar(m));
  }
  return { id: T.id, name: T.name, about: T.about, lvl: teamLevel(T.members), chars, mons, left: T.members.filter((m) => !use.includes(m)).map(memberName), empty: !use.length };
}
const teamLevel = (members) => Math.round(members.reduce((s, m) => s + memberLevel(m), 0) / members.length);
// The house teams that are empty in your world (everyone in them is with you): the ladder leaves them out of your
// matches.
export const emptyFor = (S) => CURATED.filter((T) => T.members.every((m) => withYou(S, m))).map((T) => T.id);
// The ids of the story's people in your service who are in a house team: your defence carries them up to the ladder
// (game/pground.js enter), so a house team that challenges it comes as your world has it.
export const withIds = (S) => [...new Set(CURATED.flatMap((T) => T.members).filter((m) => withYou(S, m)).map((m) => m.recruit || m.guest))];

// ------------------------------------------------------------------------------------------------ growth
// (this game's own; owner's rule) Like the arenas' champions (rpg/arena.js champKit), a house team comes back stronger
// every time it loses a bout, to a player's team or to another of the house's (they play every hour), on any world:
// the ladder counts its defeats (g, server/worker.js), and every game builds it with them. Each
// defeat is one step, and the steps go round: a level, better gear, a level, a week of drills. A level: every one of
// them a level higher (a character in the class they are strongest in; Frieren in her studies, Rimuru through his
// evolutions). Better gear: one piece each made better at the anvil, a slot at a time, as the champions' is (a better
// metal, a temper, a dwarven rune, then grades of affixes); the story's own pieces (data/canon_gear.js) stay as they
// are. A monster wears no gear: +6% damage or +8% defence (turn about) instead. Drills: +2 to a character's
// strongest attribute (the next one round each time), +6% hit points for a monster. One already at level 100 drills
// instead of the level. It stops somewhere: level 100, gear at its best, and DRILL_MAX weeks of drills (a team that
// loses all day, every day, would otherwise grow without end).
export const DRILL_MAX = 12;
export const GROW_STEPS = ['level', 'gear', 'level', 'train'];
// The levels g defeats bring (server/worker.js houseLvl reckons the same).
export const growLevels = (g) => (Math.max(0, g | 0) + 1) >> 1;
export function growCount(g) {
  const out = { level: 0, gear: 0, train: 0 };
  for (let k = 0; k < Math.max(0, g | 0); k++) out[GROW_STEPS[k % GROW_STEPS.length]]++;
  return out;
}
// What g defeats made of a team, in words (the ladder's card shows it).
export function growText(g) {
  if (!(g > 0)) return '';
  const n = growCount(g), bits = [];
  if (n.level) bits.push(`${n.level} level${n.level === 1 ? '' : 's'} higher`);
  if (n.gear) bits.push(`${n.gear} round${n.gear === 1 ? '' : 's'} of better gear`);
  const tr = Math.min(n.train, DRILL_MAX);
  if (tr) bits.push(`${tr} week${tr === 1 ? '' : 's'} of drills`);
  return `Beaten ${g} time${g === 1 ? '' : 's'} on the ladder, and stronger for it: ${bits.join(', ')}.`;
}
const GROW_AFF = { weapon: ['keen', 'cruel', 'brutal'], armour: ['vital', 'guarding', 'hardy'], trinket: ['mighty', 'hardy'] };
const GEAR_ORDER = ['main', 'body', 'off', 'head', 'hands', 'feet', 'cloak', 'acc1', 'acc2'];
function gearStep(c, k) {
  const slots = GEAR_ORDER.filter((s) => c.equip[s] && ITEMS[c.equip[s]]);
  for (let j = 0; j < slots.length; j++) {
    const s = slots[(k + j) % slots.length], to = gearUp(c.equip[s], GROW_AFF);
    if (to !== c.equip[s] && ITEMS[to]) { c.equip[s] = to; return true; }
  }
  return false;
}
function growChar(c, g) {
  let gear = 0, drill = 0;
  for (let k = 0; k < g; k++) {
    let st = GROW_STEPS[k % GROW_STEPS.length];
    if (st === 'level' && !levelUp(c)) st = 'train';
    if (st === 'gear' && !gearStep(c, gear++)) st = 'train';
    if (st === 'train' && drill < DRILL_MAX) { const a = topAttr(c, drill++ % 3); c.attrs[a] += 2; if (c.born) c.born[a] += 2; }
  }
  CH.restore(c);
  return c;
}
function growMon(x, g) {
  const b = { hp: 0, dmg: 0, def: 0 };
  let gear = 0, drill = 0;
  for (let k = 0; k < g; k++) {
    let st = GROW_STEPS[k % GROW_STEPS.length];
    if (st === 'level') { if (x.lvl < CH.MAX_LEVEL) { x.lvl++; continue; } st = 'train'; }
    if (st === 'gear' && gear < 2 * DRILL_MAX) { if (gear++ % 2) b.def += 0.08; else b.dmg += 0.06; continue; }
    if (drill < DRILL_MAX) { drill++; b.hp += 0.06; }
  }
  x.boost = b;
  return x;
}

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
// A house team by its id, as you face it in your world (S), after g defeats on the ladder (growth); null for an id
// this version doesn't know.
const cache = new Map();
export function houseTeam(id, S = null, g = 0) {
  g = Math.max(0, Math.min(10000, g | 0));
  const C = CURATED.find((x) => x.id === id);
  if (C) {
    const T = curatedTeam(C, S);
    for (const c of T.chars) growChar(c, g);
    for (const x of T.mons) growMon(x, g);
    return { ...T, g };
  }
  const m = /^g(\d+)$/.exec(id || ''), n = m ? +m[1] - 1 : -1;
  if (!(n >= 0 && n < GEN_COUNT)) return null;
  const key = `${id}:${g}`;
  if (!cache.has(key)) {
    const G = genTeam(n);
    for (const c of G.chars) growChar(c, g);
    if (cache.size > 120) cache.clear();
    cache.set(key, G);
  }
  const G = cache.get(key);
  return { ...G, g, chars: G.chars.map((c) => JSON.parse(JSON.stringify(c))) };
}
// A house team's monsters as battle units (its characters go through coopaway.kitUnits like any party's), with what
// the team's defeats have made of them (growMon).
export function houseMonUnits(T, key, side) {
  return (T.mons || []).map((x) => {
    const u = unitFromMonster(x.mid, side, { lvl: x.lvl, name: x.name, uid: `${key}~${x.id}`, controlled: false });
    u.side = side; u.controlled = false; u.owner = key;
    if (side !== 'ally') u.fz = -1;
    if (x.preset) u.model = x.preset; // drawn as the team knows them (Narberal as Nabe, in her adventurer's cloak)
    const b = x.boost || {};
    if (b.hp) u.maxHp = u.hp = Math.round(u.maxHp * (1 + b.hp));
    if (b.dmg) u.s.dmg = u.s.dmg.map((v) => v * (1 + b.dmg));
    if (b.def) u.s.def = Math.round(u.s.def * (1 + b.def) * 10) / 10;
    return u;
  });
}
// What a portrait of each of a house team's fighters is drawn from (render/faces.js, through entities.modelForChar).
export const houseFaces = (T) => [...T.chars, ...T.mons.map((x) => ({ id: x.id, name: x.name, preset: x.preset || MONSTERS[x.mid]?.model, lvl: x.lvl }))];

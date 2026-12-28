// The house's teams on the Ranked Ladder (game/pground.js, server/worker.js provingGround): teams the game itself puts
// on the ladder beside the players' defences, so there is always someone to fight, and who challenge the players'
// defences in their turn (the save program hands their challenges out, and the players' games fight every one of them for real).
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
import { GUARDIAN_ARMS } from '../data/treasure.js';
import { raising } from '../rpg/wards.js';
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
import { gearFor, gearUp, workUp } from '../rpg/arena.js';
import { unitFromMonster, unitFromChar } from '../rpg/combat.js';
import { RNG, hashStr } from '../core/math.js';
import { spawnFrieren, FRIEREN_PATH } from '../sim/frieren.js';
import { spawnRimuru, synthesize } from '../sim/rimuru.js';
import { buildGreyrat, studyNext } from '../sim/greyrat.js';
import { buildTrapTrick, trickNext, spendTrick } from '../sim/traptrick.js';
import { buildSorcerer } from '../sim/jujutsu.js';
import { buildHellsing } from '../sim/hellsing.js';
import { onRoad } from '../rpg/guests.js';
import { guestNext, classNameFor } from '../rpg/tree.js';
import { OVERHAUL } from '../data/overhaul.js';

export const HOUSE_VER = 17;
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
// (the class tree, data/overhaul.js) the same work under the new jobs
if (OVERHAUL) for (const [role, start] of Object.entries({ front: ['jb_swordsman', 'jb_warrior', 'jb_knight', 'jb_lancer', 'jb_martial'], heal: ['jb_cleric', 'jb_druid'],
  arcane: ['jb_arcane', 'jb_black', 'jb_red', 'jb_seer', 'jb_alchemist', 'jb_bard'], skirm: ['jb_ranger', 'jb_thief', 'jb_engineer'] })) ROLES[role].start = start;
// what a job of the tree trains, most first (its own growth), and what someone made for it begins with
const jobAttrs = (cls) => { const g = CLASSES[cls].growth; return CH.ATTRS.filter((a) => g[a] > 0.1 || a === 'con').sort((a, b) => (g[b] || 0) - (g[a] || 0)); };
const jobStart = (cls) => Object.fromEntries(jobAttrs(cls).slice(0, 3).map((a, i) => [a, 15 - i]));
const startOf = (cls, role) => (CLASSES[cls]?.tree ? jobStart(cls) : BASE_ATTRS[role]);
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
// kind: a kind of fighter set by who they serve (KINDS: the Kingdom's knights), else anyone at all.
function genPlan(seed, role, kind = null) {
  const r = new RNG(hashStr(seed)), R = ROLES[role], K = KINDS[kind];
  // a race that can begin in this kind of work at all
  let race = K?.race || null, cls = K?.cls || null;
  for (let k = 0; k < 20 && !cls; k++) {
    race = K?.race || r.pick(RACE_ORDER.filter((x) => RACES[x])); // (a kind of one people, in any work)
    const ok = R.start.filter((c) => CH.classAllowed(race, c));
    if (ok.length) cls = r.pick(ok);
  }
  if (!cls) { race = 'human'; cls = R.start[0]; }
  const sex = K?.sex || (r.chance(0.5) ? 'f' : 'm');
  const id = 'hg_' + seed.replace(/[^a-z0-9]/gi, '_');
  const name = K ? `${r.pick(sex === 'f' && K.firstF ? K.firstF : K.first)} ${r.pick(K.last)}` : `${r.pick(FIRST)} ${r.pick(EPITHET)}`;
  return { r, R, K, race, cls, sex, id, name, look: { seed: id, sex, hair: r.pick(HAIR), hairStyle: r.int(0, 5), beard: sex === 'm' && r.chance(0.35) } };
}
// (owner's rule) Gazef Stronoff's team is Gazef and three of the Kingdom's knights: men of the Re-Estize Kingdom, human,
// who began as fighters, wear a knight's heavy armour and take up the Knight class (and the knightly classes past it)
// as soon as they can. Fluder Paradyne's has two soldiers of the Baharuth Empire: men of its army, fighters in heavy
// armour with spears, warriors and knights by trade. Who they are, their names and their levels are this game's own.
// (heavy: a knight's plate stays heavy plate, the best metal of it their level allows; a better metal of some plates
// is lighter, and the Knight class asks for heavy armour)
const HEAVY = ['fullplate_adamantite', 'fullplate_steel', 'fullplate_iron'];
const KINDS = {
  kingdom_knight: { race: 'human', cls: 'fighter', sex: 'm', kit: { main: 'longsword_iron', off: 'kite_shield', body: HEAVY, head: 'greathelm' }, prefer: (id) => (/knight/.test(id) ? 8 : 1),
    first: ['Aldric', 'Bertram', 'Cedric', 'Doran', 'Edmund', 'Falk', 'Garret', 'Harlan', 'Ivor', 'Jorund', 'Kaspar', 'Leopold', 'Marek', 'Nils',
      'Osric', 'Piet', 'Rainer', 'Stefan', 'Tobias', 'Ulrich', 'Viktor', 'Walther'],
    last: ['Hartwig', 'Vogel', 'Brandt', 'Kessler', 'Marr', 'Albrecht', 'Roth', 'Ostner', 'Falke', 'Lindell', 'Graumann', 'Weiss', 'Dorne', 'Hale'] },
  empire_soldier: { race: 'human', cls: 'fighter', sex: 'm', kit: { main: 'spear_iron', off: 'kite_shield', body: HEAVY, head: 'greathelm' }, prefer: (id) => (id === 'warrior' || /knight/.test(id) ? 5 : 1),
    first: ['Anselm', 'Bastian', 'Conrad', 'Dietmar', 'Egon', 'Florian', 'Gunther', 'Helmut', 'Jonas', 'Lukas', 'Matthias', 'Oskar', 'Reinhold', 'Sigmund',
      'Theo', 'Volker', 'Wilm', 'Anton'],
    last: ['Bruck', 'Dahl', 'Eber', 'Frey', 'Gast', 'Holm', 'Kern', 'Lang', 'Mohr', 'Rau', 'Stein', 'Wendt', 'Auer', 'Brenner'] },
  // (owner's rule) the Eight Fingers' leaders bring one of their underlings: a human of the Kingdom's underworld, man or
  // woman, a thief who grows in the thief's trades (assassin, ninja), in leather with a steel dagger. Who, the name and
  // the level are this game's own.
  ef_underling: { race: 'human', cls: 'thief', kit: { main: 'dagger_steel', body: 'leather_armor' }, prefer: (id) => (FAMILY[id] === 'shadow' && id !== 'bard' ? 5 : 1),
    first: ['Arlo', 'Bran', 'Corin', 'Dace', 'Ennis', 'Fenn', 'Gord', 'Hollis', 'Jory', 'Kell', 'Lom', 'Moss', 'Orrin', 'Pell', 'Rook', 'Tam', 'Vane', 'Wick'],
    firstF: ['Ada', 'Bryn', 'Cass', 'Dell', 'Etta', 'Gilly', 'Hesper', 'Ivy', 'Jessa', 'Kit', 'Lark', 'Mag', 'Nell', 'Ros', 'Tess', 'Wren'],
    last: ['Ashby', 'Blackwell', 'Crane', 'Dunmore', 'Fallow', 'Grimm', 'Hask', 'Kettle', 'Marr', 'Nettle', 'Quill', 'Rask', 'Sallow', 'Thorne', 'Vesk', 'Wexley'] },
};
// (the class tree) they begin in the job that is theirs, and go on in one of these
if (OVERHAUL) for (const [k, cls, to] of [['kingdom_knight', 'jb_knight', ['ja_defender', 'ja_paladin']], ['empire_soldier', 'jb_lancer', ['ja_halberdier']], ['ef_underling', 'jb_thief', null]]) Object.assign(KINDS[k], { cls, to });
// the best of a list of pieces (best first) a fighter of this level can wear, tempered as workUp would (rpg/arena.js)
const bestOf = (ids, lvl) => {
  const id = ids.find((x) => (ITEMS[x]?.lvl || 1) <= lvl) || ids[ids.length - 1], n = lvl >= 26 ? 3 : lvl >= 15 ? 2 : lvl >= 7 ? 1 : 0;
  return n && ITEMS[`${id}+${n}`] ? `${id}+${n}` : id;
};
// The deeds a veteran of the ladder has to their name (the classes that ask for them: data/classes.js req), and what
// a temple has given them: the house's fighters have fought their way up, so a class asks only its level, its classes
// and its attributes of them.
const VETERAN = {};
for (const C of Object.values(CLASSES)) for (const q of C.req || []) if (q.deed) VETERAN[q.deed] = Math.max(VETERAN[q.deed] || 0, q.n);
const VET_CTX = { flags: { temple_ordained: true } };
// One fighter of a made-up team, the same every time for the same seed.
export function genFighter(seed, lvl, role, kind = null) {
  const P = genPlan(seed, role, kind), { r, R, K, race, cls, sex, id } = P;
  const c = CH.newCharacter({ id, name: P.name, race, sex, cls, attrs: startOf(cls, role), rollSeed: CH.seedOf(id), look: P.look });
  // its kit first (a class can ask for the armour it wears), and the deeds of a veteran
  const kit = K?.kit ? Object.fromEntries(Object.entries(K.kit).map(([slot, it]) => [slot, Array.isArray(it) ? bestOf(it, lvl) : workUp(it, lvl)])) : gearFor(race, cls, lvl);
  for (const [slot, it] of Object.entries(kit)) if (ITEMS[it]) c.equip[slot] = it;
  if (lvl >= 8) Object.assign(c.deeds, VETERAN);
  // the rest of its levels, one at a time, among what it could take at each (a player's own choices): mostly the work
  // it began in, and the higher classes of that work as soon as it can take them; its race's own line now and then;
  // once in a while something else altogether. Its attribute points as it earns them, where its work wants them.
  const wants = OVERHAUL ? jobAttrs(cls) : R.attrs;
  const fams = new Set(R.fams), spend = () => { for (let k = 0; k < 20 && (c.attrPoints || 0) > 0; k++) CH.spendAttr(c, r.chance(0.6) ? wants[0] : r.pick(wants)); };
  spend();
  // (the class tree) the job they began in and one of its advancements, their people's line, then more jobs: a road of
  // their own (rpg/character.js classPlan)
  if (OVERHAUL) for (let L = 1, road = CH.classPlan(c, K?.to ? r.pick(K.to) : cls); L < lvl; L++) {
    const id = road.find((k) => (c.classes[k] || 0) < CLASSES[k].max);
    if (!id || !(c.pendingLevels++, CH.addClassLevel(c, id))) break;
    spend();
  }
  else for (let L = 1; L < lvl; L++) {
    // (a Bard wears a Bard's gear and nothing else: only one who began as a Bard takes it up)
    const opts = CH.levelChoices(c, VET_CTX).filter((st) => st.ok && !st.hidden && !off(st.id) && (st.id !== 'bard' || c.classes.bard));
    if (!opts.length) break;
    const w = (st) => {
      const C = CLASSES[st.id], held = (c.classes[st.id] || 0) > 0, mine = fams.has(FAMILY[st.id]), higher = C.tier && C.tier !== 'base';
      let x = C.racial ? 1.2 : mine ? (higher ? 14 : 6) : higher ? 1 : 0.3;
      if (held) x *= 2.5;
      if (K?.prefer) x *= K.prefer(st.id);
      return x;
    };
    const pick = r.weighted(opts, w);
    c.pendingLevels++;
    CH.addClassLevel(c, pick.id);
    spend();
  }
  if (CH.isBard(c)) CH.bardStrip(c, null);
  CH.suitSkills(c);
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
  if (planOnly) return { id, name, lvl, sum: roles.map((role, i) => { const P = genPlan(`${id}:${i}`, role); return { n: P.name, c: `${RACES[P.race].name} ${classNameFor(CLASSES[P.cls], P)}`, l: lv[i] }; }) };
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
  const c = CH.newCharacter({ id: P.id, name: P.name, race: P.race, sex: P.sex, cls: P.cls, attrs: startOf(P.cls, roles[i]), rollSeed: CH.seedOf(P.id), look: P.look });
  for (const [slot, it] of Object.entries(gearFor(P.race, P.cls, lv[i]))) if (ITEMS[it]) c.equip[slot] = it;
  return c;
}

// --------------------------------------------------------------------------------- the teams of the story's people
// Members: { mon } a fighter of data/monsters.js at its level there (or lvl); { recruit } one of the story's people
// who can join you (data/story_recruits.js), as they are when they join; { npc } a story adventurer as they fight beside
// you (sim/teamup.js fighterFor; build: how they fight here when the game has no build of theirs); { guest } one of the
// guests who can join you, Frieren, Rimuru, Rudeus, Trap Trick or Hellsing (sim/frieren.js, sim/rimuru.js,
// sim/greyrat.js, sim/traptrick.js, sim/hellsing.js), built as the game builds them, at lvl; { gen } one of the house's own fighters, made up as the
// made-up teams' are (genFighter: gen is the kind of work, kind who they serve), at lvl (fill below).
// Who is in each team was chosen by the game's owner; the levels are this game's.
// (owner's rule) Every guest leads a team of their own on the ladder: the guest and three adventurers of the house's own,
// at about the guest's level (two either way, the same for a team always: this game's own). And no house team is more
// than four.
const fill = (id, lvl, roles, kind = null) => {
  const r = new RNG(hashStr('pgfill:' + id));
  return roles.map((role) => ({ gen: role === 'any' ? r.pick(['front', 'arcane', 'skirm']) : role, kind, lvl: Math.max(1, Math.min(CH.MAX_LEVEL, lvl + r.int(-2, 2))) }));
};
// (owner's rule) stand: who takes a member's place when that member is with you (Brain in your service is not on Sebas's
// team): one of these picked at random, none already in that team. The pick is made again each time the team is beaten
// (the same for everyone, from its count of defeats). The battle maids of the Pleiades:
// (owner's rule) Lupusregina is of the Tomb: killed by a player, she is raised again, and the Tomb comes after them
// (game.js nazarickFallen), so her death does not keep her out of a team (ward).
const LUPUS = { mon: 'lupusregina', ward: 'tomb' };
const MAIDS = [{ mon: 'yuri' }, LUPUS, { mon: 'narberal' }, { mon: 'solution' }, { mon: 'cz', name: 'Shizu' }, { mon: 'entoma' }];
// (owner's rule) Nfirea gone from Darkness: Enri Emmot, the girl he loves, takes his place, always. She is under the
// Sorcerer King's protection, so only a player can kill her, and he raises her again (game/game.js wardKilled):
// ward, her death in your world does not keep her out of the team. How Enri fights (a fighter with a spear, in
// leather) is this game's own; her level is her record's in the world (sim/npcs.js).
const ENRI = { npc: 'enri', ward: 'enri', build: { cls: 'fighter', equip: { main: 'spear_iron', body: 'leather_armor' } } };
// (owner's rule) Hamsuke is the Sorcerer King's too once Momon has tamed her (ward: killed by a player, she is raised
// again). If you got to the Wise King of the Forest first (killed it, beat it and it fled, or took it into your
// guild: first), Momon never tamed her, and Lupusregina Beta has her place on Darkness, and is then on no other team
// in your world (lent: not with the Pleiades, and not one of the maids who stand in on Sebas's).
// (owner's rule) The guest leads (lead): with the guest in your service, the whole party is disbanded in your world.
const guestTeam = (guest, lvl, name, about) => ({ id: `${guest}_party`, name, about, members: [{ guest, lvl, lead: true }, ...fill(`${guest}_party`, lvl, ['front', 'heal', 'any'])] });
export const CURATED = [
  // (owner's choice) with Nfirea Bareare, the apothecary's grandson Momon was hired to guard: here an alchemist (this
  // game's build), at his level in the world (sim/npcs.js); with you (or killed before Momon took his job, when the
  // Sorcerer King did not yet know of him), Enri stands in for him. (owner's rule) All of Darkness are the Sorcerer
  // King's: any of them killed by a player is raised again (rpg/wards.js), and stays on the team.
  { id: 'darkness', name: 'Darkness', about: 'Momon, Nabe and Hamsuke, the adamantite team of E-Rantel, with Nfirea Bareare, the apothecary they once guarded.',
    members: [{ mon: 'momon' }, { mon: 'narberal', name: 'Nabe', preset: 'nabe' }, { recruit: 'hamsuke', ward: 'hamsuke', first: 'hamsuke', standFirst: [LUPUS] },
      { npc: 'nfirea', ward: 'nfirea', standFirst: [ENRI], build: { cls: 'alchemist', equip: { main: 'dagger_iron', body: 'robe', hands: 'leather_gloves' } } }] },
  // (owner's choice) the four who worked together in the royal capital: Sebas and Solution, and Brain and Climb, who went
  // with Sebas into the Eight Fingers' house
  { id: 'capital_raid', name: 'Sebas Tian\'s company', about: 'Sebas Tian and Solution Epsilon, with Brain Unglaus and Climb, who fought beside Sebas in the royal capital.',
    members: [{ mon: 'sebas', lead: true }, { mon: 'solution' }, { recruit: 'brain', stand: MAIDS, fate: 'brain' }, { mon: 'climb', stand: MAIDS, fate: 'climb' }] },
  // (owner's choice) Gazef and three of the Kingdom's knights (KINDS.kingdom_knight: made up, this game's own)
  { id: 'kings_blades', name: 'The King\'s blades', about: 'Gazef Stronoff, the Kingdom\'s Warrior-Captain, with three knights of the Re-Estize Kingdom.',
    members: [{ mon: 'gazef', lead: true }, ...fill('kings_blades', 32, ['front', 'front', 'front'], 'kingdom_knight')] },
  { id: 'swords_of_darkness', name: 'The Swords of Darkness', about: 'Peter Mork, Lukrut Volve, Ninya and Dyne Woodwonder: silver-plate adventurers of E-Rantel.',
    members: [{ npc: 'peter' }, { npc: 'lukrut' }, { npc: 'ninya' }, { npc: 'dyne' }] },
  { id: 'foresight', name: 'Foresight', about: 'Hekkeran Termite, Imina, Roberdyck Goltron and Arche Eeb Rile Furt: workers of the Empire.',
    members: [{ recruit: 'hekkeran' }, { recruit: 'imina' }, { recruit: 'roberdyck' }, { recruit: 'arche' }] },
  { id: 'lizardmen', name: 'The lizardmen of the lake', about: 'Zaryusu Shasha with Frost Pain, Crusch Lulu of the Red Eye, Zenberu Gugu of the Dragon Tusk and Shasryu Shasha of the Green Claw.',
    members: [{ mon: 'zaryusu' }, { npc: 'crusch', preset: 'crusch', build: { cls: 'druid', equip: { main: 'staff_oak', body: 'robe' } } }, { recruit: 'zenberu' },
      { npc: 'shasryu', preset: 'shasryu', build: { cls: 'warrior', equip: { main: 'greatsword_iron', body: 'hide_armor' } } }] },
  // (owner's choice) four of the nineteen goblins Enri Emmot summoned with the Horn of the Goblin General, as the world has
  // them (sim/npcs.js carne_goblin_0..3: Jugem, who leads the troop, Kaijali, its cleric, an archer and a warrior). The
  // troop exists from the day Enri blows the horn (sim/director.js goblins; since: before that, and in a world where she
  // never did, there is no team). How they fight here is this game's own. Enri's, and so the Sorcerer King's: killed by
  // a player, they are raised again (rpg/wards.js) and stay on the team.
  { id: 'goblin_troop', name: 'Enri\'s goblin troop', since: 'goblins', about: 'Jugem, Kaijali and two more of the goblins Enri Emmot summoned with the Horn of the Goblin General, who call her General.',
    members: [{ npc: 'carne_goblin_0', build: { cls: 'fighter', equip: { main: 'handaxe_iron', off: 'wooden_shield', body: 'hide_armor' } } },
      { npc: 'carne_goblin_1', build: { cls: 'cleric', equip: { main: 'mace_iron', body: 'leather_armor' } } },
      { npc: 'carne_goblin_2', build: { cls: 'ranger', equip: { main: 'shortbow', body: 'leather_armor' } } },
      { npc: 'carne_goblin_3', build: { cls: 'fighter', equip: { main: 'club', off: 'wooden_shield', body: 'leather_armor' } } }] },
  // (owner's rule) always four of the battle maids: with Lupusregina lent to Darkness (standing in for Hamsuke there),
  // Solution Epsilon takes her place, or Narberal Gamma if Solution is not there in your world. Both are on other
  // teams too (Sebas's company, Darkness as Nabe), as the maids who stand in on Sebas's are; Aureole Omega, the hidden
  // seventh, never leaves the Tomb and is no fighter here.
  { id: 'pleiades', name: 'The Pleiades', about: 'Yuri Alpha, Lupusregina Beta, CZ2128 Delta (Shizu) and Entoma Vasilissa Zeta: battle maids of the Great Tomb of Nazarick.',
    members: [{ mon: 'yuri' }, { ...LUPUS, standFirst: [{ mon: 'solution' }, { mon: 'narberal' }] }, { mon: 'cz', name: 'Shizu' }, { mon: 'entoma' }] },
  // (owner's choice) Fluder Paradyne, the Empire's court wizard, with a Fog Knight (in the story he kept a captured Death
  // Knight under the Imperial Magic Academy to study; here it is one of the Katze fog's knights, as high as they come,
  // data/monsters.js fog_knight) and two of the Empire's soldiers (KINDS.empire_soldier). Fluder is fought nowhere
  // else in the game: how he fights here and his level are this game's own (FLUDER below)
  { id: 'fluder', name: 'Fluder Paradyne', about: 'Fluder Paradyne, the Empire\'s Triple Caster, with the Fog Knight he keeps to study and two soldiers of the Baharuth Empire.',
    members: [{ own: 'fluder', lvl: 45, lead: true }, { mon: 'fog_knight' }, ...fill('fluder', 45, ['front', 'front'], 'empire_soldier')] },
  // (owner's choice) the Emperor's Four Imperial Knights (OWN above: their levels and builds are this game's own)
  { id: 'four_knights', name: 'The Four Imperial Knights', about: 'Baziwood Peshmel, Nimble Arc Dale Anoch, Leinas Rockbruise and Nazami Enec: the Four Knights of the Baharuth Empire.',
    members: [{ own: 'baziwood', lvl: 28 }, { own: 'nimble', lvl: 27 }, { own: 'leinas', lvl: 27 }, { own: 'nazami', lvl: 27, fate: 'nazami' }] },
  // (owner's rule) each guest with three adventurers of the house's own. Frieren as she starts (sim/frieren.js
  // FRIEREN_BUILD), Rudeus as he starts (sim/greyrat.js); Rimuru's, Trap Trick's and Hellsing's levels are this game's own (in the
  // world Trap Trick starts at 18 to 23, by the world)
  guestTeam('frieren', 73, 'Frieren\'s party', 'Frieren the mage, with three adventurers she hired for the arena.'),
  guestTeam('rimuru', 65, 'Rimuru\'s party', 'Rimuru Tempest, with three adventurers he hired for the arena.'),
  guestTeam('rudeus', 48, 'Rudeus\'s party', 'Rudeus Greyrat, Quagmire, with three adventurers he hired for the arena.'),
  guestTeam('trap_trick', 20, 'Trap Trick\'s party', 'Trap Trick the stage magician, with three adventurers she hired for the arena.'),
  guestTeam('gojo', 70, 'Infinite Distance', 'Gojo teaches three adventurers how to fight inside a shrinking gap.'),
  guestTeam('sukuna', 70, 'Shrine of Ash', 'Sukuna and three challengers who survived his opening cut.'),
  guestTeam('hellsing', 70, 'Hellsing\'s party', 'Hellsing the Revenant, the Immortal Huntsman, with three adventurers he owes money to.'),
  { id: 'nazarick', name: 'Ainz Ooal Gown', about: 'Ainz Ooal Gown with Albedo, and the twin Guardians of the Sixth Floor, Aura and Mare.',
    members: [{ mon: 'ainz' }, { mon: 'albedo' }, { mon: 'aura' }, { mon: 'mare' }] },
  { id: 'jaldabaoth', name: 'Jaldabaoth', about: 'Demiurge as Jaldabaoth, with his three Evil Lords: Wrath, Envy and Greed.',
    members: [{ mon: 'jaldabaoth', lead: true }, { mon: 'evil_lord_wrath' }, { mon: 'evil_lord_envy' }, { mon: 'evil_lord_greed' }] },
  { id: 'shalltear', name: 'Shalltear Bloodfallen', about: 'Shalltear Bloodfallen, Guardian of the First, Second and Third Floors, with three of her Vampire Brides.',
    members: [{ mon: 'shalltear', lead: true }, { mon: 'vampire_bride', key: 'bride_1' }, { mon: 'vampire_bride', key: 'bride_2' }, { mon: 'vampire_bride', key: 'bride_3' }] },
  // four of the six, as every house team is at most four (the game's own choice: their leader, their armoured front
  // line, their illusionist and their caster; Malmvist and Edström, fencers like Succulent, sit it out). Succulent as
  // himself, not in the maid's dress of the night of the raid (render/models.js succulent_own)
  { id: 'six_arms', name: 'Six Arms', about: 'Four of the Eight Fingers\' Six Arms: Zero, Peshurian, Succulent and Davernoch.',
    members: [{ mon: 'zero', fate: 'sixarms' }, { mon: 'peshurian', fate: 'sixarms' }, { mon: 'succulent', preset: 'succulent_own', fate: 'sixarms' }, { mon: 'davernoch', fate: 'sixarms' }] },
  // the heads of the Eight Fingers' divisions the story names: Zero of the security division (Six Arms' leader), Hilma
  // Cygnaeus of narcotics and Cocco Doll of the slave trade (the others are not named). Hilma and Cocco Doll are not
  // fighters in the story and are nowhere else in the game: how they fight here, their levels and their looks are this
  // game's own (Hilma an alchemist, for the drug trade; Cocco Doll a thief)
  { id: 'eight_fingers', name: 'The Eight Fingers\' leaders', about: 'Three heads of the Eight Fingers\' divisions, Zero of security, Hilma Cygnaeus of narcotics and Cocco Doll of the slave trade, with one of their underlings.',
    members: [{ mon: 'zero', fate: 'sixarms' }, { npc: 'hilma', preset: 'hilma', rec: { name: 'Hilma Cygnaeus', sex: 'f', lvl: 22 }, build: { cls: 'alchemist', equip: { main: 'dagger_steel', body: 'silk_finery', hands: 'leather_gloves' } } },
      { npc: 'cocco_doll', preset: 'cocco_doll', rec: { name: 'Cocco Doll', sex: 'm', lvl: 20 }, build: { cls: 'thief', equip: { main: 'dagger_steel', body: 'silk_finery' } } },
      ...fill('eight_fingers', 20, ['skirm'], 'ef_underling')] },
  // the Blue Rose live at the capital's inn (sim/cityfolk.js), not among the records of sim/npcs.js: rec is theirs as
  // there; how they fight is sim/teamup.js BUILDS
  { id: 'blue_rose', name: 'Blue Rose', about: 'Lakyus Alvein Dale Aindra, Gagaran, Tia and Tina: the Kingdom\'s adamantite team, without Evileye.',
    members: [{ npc: 'lakyus', rec: { name: 'Lakyus Alvein Dale Aindra', sex: 'f', lvl: 31, preset: 'lakyus' } }, { npc: 'gagaran', rec: { name: 'Gagaran', sex: 'f', lvl: 30, preset: 'gagaran' } },
      { npc: 'tia', rec: { name: 'Tia', sex: 'f', lvl: 29, preset: 'tia' } }, { npc: 'tina', rec: { name: 'Tina', sex: 'f', lvl: 29, preset: 'tina' } }] },
];
// { own } a person of the story the game fights nowhere else, built here: who they are is the story's, how they fight
// (classes, attributes, gear) and their levels this game's own. Fluder Paradyne, a human mage who has studied the undead
// (Necromancer) and summoning, an Archmage (data/classes.js archmage names him). The Four Imperial Knights, the
// Emperor's guard, fighters all, each of them some way short of Gazef Stronoff: Baziwood Peshmel "Thunderbolt", Nimble
// Arc Dale Anoch "Fierce Wind", Leinas Rockbruise "Heavy Blast" and Nazami Enec "the Unassailable", who fights behind two
// great shields (their titles, and Nazami's shields, are the story's; the rest of what each fights with is this game's:
// Nazami, with no weapon in his hand, strikes with his shields, Shield Bash, data/abilities.js).
const KNIGHT = { race: 'human', karma: 20, attrs: { str: 16, con: 14, dex: 13 }, spend: ['str', 'con', 'dex'] };
const OWN = {
  fluder: { name: 'Fluder Paradyne', sex: 'm', preset: 'fluder', race: 'human', karma: 0, attrs: { int: 18, wis: 14, con: 12, dex: 10 }, spend: ['int'],
    classes: [['mage', 15], ['necromancer', 15], ['summoner', 10], ['archmage', 5]], equip: { main: 'staff_oak', body: 'robe', head: 'wizard_hat' } },
  baziwood: { ...KNIGHT, name: 'Baziwood Peshmel', sex: 'm', preset: 'baziwood', spend: ['str', 'dex', 'con'],
    classes: [['fighter', 15], ['warrior', 8], ['swordmaster', 5]], equip: { main: 'longsword_iron', body: HEAVY, head: 'greathelm' } },
  nimble: { ...KNIGHT, name: 'Nimble Arc Dale Anoch', sex: 'm', preset: 'nimble', attrs: { dex: 16, str: 15, con: 13 }, spend: ['dex', 'str', 'con'],
    classes: [['fighter', 12], ['swordmaster', 10], ['knight', 5]], equip: { main: 'longsword_iron', off: 'kite_shield', body: HEAVY, head: 'greathelm' } },
  leinas: { ...KNIGHT, name: 'Leinas Rockbruise', sex: 'f', preset: 'leinas', spend: ['str', 'str', 'con'],
    classes: [['fighter', 12], ['berserker', 10], ['warrior', 5]], equip: { main: 'spear_iron', body: HEAVY, head: 'greathelm' } },
  nazami: { ...KNIGHT, name: 'Nazami Enec', sex: 'm', preset: 'nazami', attrs: { con: 16, str: 15, dex: 12 }, spend: ['con', 'str'],
    classes: [['fighter', 12], ['knight', 10], ['warrior', 5]], equip: { off: 'tower_shield', body: HEAVY, head: 'greathelm' } },
  // Azuth Aindra of Red Drop: the books give him the Fighter and Sniper classes (a ranger here, the bow) and call him the
  // weakest of his team in a fight but its best at leading it; what makes him dangerous is his Powered Suit (suit:
  // data/greyrat.js SUITS, rpg/frames.js), which he boards and fights from. His levels are this game's own.
  azuth: { name: 'Azuth Aindra', sex: 'm', preset: 'azuth', race: 'human', karma: 30, attrs: { dex: 16, str: 14, con: 13, cha: 14 }, spend: ['dex', 'con', 'str'],
    classes: [['fighter', 15], ['ranger', 15]], equip: { main: 'longbow_iron', body: HEAVY, head: 'greathelm' }, suit: 'powered_suit' },
  // Luisenberg Alberion of Red Drop: the books name him and no more, so all of how he fights is this game's own (a
  // swordsman in plate, Red Drop's front line)
  luisenberg: { name: 'Luisenberg Alberion', sex: 'm', preset: 'luisenberg', race: 'human', karma: 20, attrs: { str: 16, con: 15, dex: 12 }, spend: ['str', 'con', 'dex'],
    classes: [['fighter', 15], ['warrior', 12], ['knight', 5]], equip: { main: 'greatsword_iron', body: HEAVY, head: 'greathelm' } },
  // Rigrit Bers Caurau, of the Thirteen Heroes and once of Blue Rose (Evileye took her place): the Dead Spirit Sorcerer,
  // an old human necromancer who beat Evileye when Evileye was the Land-Ruining Vampire (the books). A mage, a
  // necromancer, a summoner of the dead, an Archmage; she has no team (owner's rule) and fights alone in the arenas'
  // tournaments (SOLOS below). Her levels are this game's own (the books give none).
  rigrit: { name: 'Rigrit Bers Caurau', sex: 'f', preset: 'rigrit', race: 'human', karma: 40, attrs: { int: 18, wis: 15, con: 11, dex: 10 }, spend: ['int', 'wis'],
    classes: [['mage', 15], ['necromancer', 15], ['summoner', 10], ['archmage', 5]], equip: { main: 'staff_oak', body: 'robe', head: 'wizard_hat' } },
};
function ownChar(m) {
  const B = OWN[m.own], c = CH.newCharacter({ id: 'hc_' + m.own, name: B.name, race: B.race, sex: B.sex, look: { seed: 'hc_' + m.own, sex: B.sex }, karma: B.karma, attrs: B.attrs, fixedKit: true, rollSeed: CH.seedOf(m.own) });
  c.paid = 0; // (a point to spend every fourth level, as anyone's: rpg/character.js payAttrPoints)
  CH.takeClasses(c, B.classes, { first: true });
  CH.payAttrPoints(c);
  for (let k = 0; k < 40 && (c.attrPoints || 0) > 0; k++) CH.spendAttr(c, B.spend[k % B.spend.length]);
  for (const [slot, it] of Object.entries(B.equip)) { const id = Array.isArray(it) ? bestOf(it, m.lvl) : workUp(it, m.lvl); if (ITEMS[id]) c.equip[slot] = id; }
  CH.suitSkills(c);
  c.preset = B.preset; c.tactic = 'balanced';
  if (B.suit) c.suit = B.suit; // (a suit of their own, parked beside them in a fight: rpg/frames.js)
  CH.restore(c);
  return c;
}
// the record of an { npc } member
const npcRec = (m) => NAMED_NPCS.find((x) => x.id === m.npc) || (m.rec && { id: m.npc, ...m.rec });

// A story recruit as they are when they join you (the same build as game.js joinStory makes).
function recruitChar(id) {
  const R = STORY_RECRUITS[id];
  const c = CH.newCharacter({ id: 'hc_' + id, name: R.name, race: R.race, sex: R.sex, look: { sex: R.sex }, karma: R.karma, fixedKit: true, rollSeed: CH.seedOf(id) });
  for (const [slot, it] of Object.entries(R.equip || {})) if (ITEMS[it]) c.equip[slot] = it;
  CH.takeClasses(c, R.classes);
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
// Rudeus keeps his own id: his Magic Armor answers only to him (rpg/frames.js). The others take a house id, and their
// own back for a level (levelUp: a class or a thing only they can have knows them by it).
const BUILD = { gojo: () => buildSorcerer('gojo'), sukuna: () => buildSorcerer('sukuna'), frieren: () => spawnFrieren({ npcs: {} }).traveler, rimuru: () => spawnRimuru({ npcs: {} }).traveler, rudeus: () => buildGreyrat(), trap_trick: () => buildTrapTrick(1), hellsing: () => buildHellsing() };
function guestChar(id, lvl) {
  const c = BUILD[id]();
  c.guestOf = id;
  if (id !== 'rudeus') c.id = 'hc_' + id;
  if (CH.payAttrPoints(c)) for (let k = 0; k < 40 && c.attrPoints > 0; k++) CH.spendAttr(c, topAttr(c)); // (Rudeus's and Hellsing's first levels)
  levelTo(c, lvl);
  c.tactic = 'balanced';
  CH.restore(c);
  return c;
}
// One more level for a character of a house team: as that character grows in the game (the guests), or in the class
// they have the most levels in that they can still take (else one of the same kind of work as their strongest class,
// a higher one first, else any they can), and its attribute points where they are strongest.
function levelUp(c) {
  const next = CH.totalLevel(c) + 1;
  if (next > CH.MAX_LEVEL) return false;
  let cls = null;
  // (a class that is one guest's alone knows them by their own id: rpg/character.js; Rimuru's evolutions likewise)
  const id0 = c.id, own = c.guestOf || (c.predation ? 'rimuru' : null);
  if (own) c.id = own;
  if (c.predation) {
    cls = onRoad(c) ? guestNext(c) : 'tempest_' + TEMPEST.findLast(([l]) => next >= l)[0]; // (under the class tree: rpg/guests.js)
    c.predation.samples = Math.max(c.predation.samples, next >= 100 ? 60 : next >= 75 ? 30 : next >= 50 ? 12 : 0);
  } else if (onRoad(c)) cls = guestNext(c);
  else if (own === 'frieren' || c.preset === 'frieren') cls = FRIEREN_PATH.find((k) => CH.classStatus(c, k).ok);
  else if (own === 'rudeus') cls = studyNext(c);
  else if (own === 'trap_trick') cls = trickNext(c);
  if (!cls && OVERHAUL) cls = CH.worldRoad(c, Object.entries(c.classes)).find((k) => (c.classes[k] || 0) < CLASSES[k].max); // (the class tree: on along their own road)
  if (!cls) {
    const opts = CH.levelChoices(c, VET_CTX).filter((st) => st.ok && !st.hidden && !off(st.id));
    const main = Object.keys(c.classes).filter((k) => !CLASSES[k]?.racial).sort((a, b) => c.classes[b] - c.classes[a])[0];
    const fam = FAMILY[main], score = (id) => (c.classes[id] || 0) * 100 + (fam && FAMILY[id] === fam ? 10 : 0) + (CLASSES[id]?.tier && CLASSES[id].tier !== 'base' ? 1 : 0);
    cls = opts.sort((a, b) => score(b.id) - score(a.id))[0]?.id;
  }
  if (!cls) { c.id = id0; return false; }
  c.pendingLevels++;
  const ok = CH.addClassLevel(c, cls);
  c.id = id0;
  if (!ok) { c.pendingLevels--; return false; }
  if (c.predation) {
    if (next === 5) { c.preset = 'rimuru_human'; c.equip.main ||= 'katana_steel'; }
    if (next === 75) c.preset = 'rimuru_lord';
    synthesize(c);
  }
  if (own === 'trap_trick') spendTrick(c); // (her points go where hers always go: sim/traptrick.js)
  for (let k = 0; k < 20 && (c.attrPoints || 0) > 0; k++) CH.spendAttr(c, topAttr(c));
  return true;
}
function levelTo(c, lvl) { for (let k = 0; k < 200 && CH.totalLevel(c) < Math.min(lvl, CH.MAX_LEVEL); k++) if (!levelUp(c)) break; }
const topAttr = (c, n = 0) => { const e = CH.effAttrs(c); return [...CH.ATTRS].sort((a, b) => e[b] - e[a])[n]; };

const monLevel = (m) => m.lvl || MONSTERS[m.mon]?.lvl || 1;
const memberLevel = (m) => (m.mon ? monLevel(m) : m.guest || m.gen || m.own ? m.lvl : m.recruit ? STORY_RECRUITS[m.recruit].classes.reduce((s, [, n]) => s + n, 0) : npcRec(m)?.lvl || 1);
const GUEST_NAME = { gojo:'Satoru Gojo', sukuna:'Ryomen Sukuna', frieren: 'Frieren', rimuru: 'Rimuru Tempest', rudeus: 'Rudeus Greyrat', trap_trick: 'Trap Trick', hellsing: 'Hellsing the Revenant' };
// a { gen } member's seed: its team and its place in it
const genSeed = (T, m) => `${T.id}:${T.members.indexOf(m)}`;
const genRole = (T, m) => genPlan(genSeed(T, m), m.gen, m.kind);
const memberName = (m, T = null) => m.name || (m.own ? OWN[m.own].name : m.gen ? genRole(T, m).name : m.mon ? MONSTERS[m.mon].name : m.guest ? GUEST_NAME[m.guest] : m.recruit ? STORY_RECRUITS[m.recruit].name : npcRec(m)?.name || '?');
// Is this member with you in your own world (recruited: one of the story's people, or one of the guests), and so not in
// the house's team? (the house's own fighters never are)
// (an online world) a guest travelling with another of its players, or at that player's guild or lair: as busy as one with you
const taken = (S, m) => { const n = m.guest && S?.npcs?.[m.guest]; return !!(n && n.fellow && (n.inParty || n.guildNPC) && !withYou(S, m)); };
const isYou = (S, m) => !!m.guest && S?.player?.guest === m.guest; // (one of the guests played by you: sim/asguest.js)
export const withYou = (S, m) => isYou(S, m) || !!((m.recruit || m.guest || m.npc) && S?.companions?.[m.recruit || m.guest || m.npc]);
// (owner's rule) A member who is dead in your world is not in the team either, and a stand-in takes the place if the
// member has one. Dead: their record in your world (S.npcs) is dead, or the flag the game sets when one of the story's
// people dies (brain.dead, hamsuke.dead...). fate: what the story does to them that the record may not show
// (sim/director.js): Brain is killed by Cocytus and Climb by Ainz when the royal capital falls (kingdom_falls; Brain
// lives if you ever recruited him: he was not there to die); Sebas kills Zero, Peshurian and Davernoch on the Six Arms
// night, and Succulent is taken (six_arms); Mare kills Nazami Enec at the Imperial Palace (palace_visit).
const FATES = {
  brain: (S) => !!S.flags?.['kingdom.fallen'] && !S.flags?.['brain.joined'],
  climb: (S) => !!S.flags?.['kingdom.fallen'],
  sixarms: (S) => !!S.flags?.['sixarms.broken'],
  nazami: (S) => !!S.flags?.['nazami.dead'],
};
// ward: under the Sorcerer King's protection in your world, so a death there does not count (he raises them again)
const WARDS = {
  enri: () => true,
  tomb: () => true,
  // (owner's rule: all of Darkness are the Sorcerer King's) from the morning Momon takes his job; lost to the story
  // before that, he is gone, and Enri stands in. (Killed by a player he is raised whenever it was: raising, below.)
  nfirea: (S) => S?.arcsDone?.herb_trip != null && S.eventPending?.herb_trip == null,
  hamsuke: (S) => !!S?.flags?.['hamsuke.gone'] && !S.flags['hamsuke.player'], // Momon tamed her (sim/director.js hamsuke)
};
// first: you got to them before the story did, so they were never the team's (alive and not with you: elsewhere)
const GOT_FIRST = {
  hamsuke: (S) => !!(S?.flags && (S.flags['hamsuke.player'] || S.flags['hamsuke.fled'] || (S.flags['hamsuke.dead'] && !S.flags['hamsuke.gone']))),
};
const memberKey = (m) => m.recruit || m.guest || m.mon || m.npc;
const deadHere = (S, m) => { const k = memberKey(m); return !!k && (!!S.flags?.[k + '.dead'] || S.npcs?.[k]?.alive === false); };
// (owner's rule) and anyone the Tomb will raise again (rpg/wards.js raising: killed by a player, not yet raised)
const warded = (S, m) => !!(m.ward && WARDS[m.ward](S)) || raising(S, memberKey(m));
const fallen = (S, m) => !warded(S, m) && !!(S?.flags && (deadHere(S, m) || (m.fate && FATES[m.fate](S)))) && !withYou(S, m);
const never = (S, m) => !!(m.first && GOT_FIRST[m.first](S)) && !withYou(S, m) && !fallen(S, m);
// Lupusregina standing in for Hamsuke on Darkness is on no other team (lent)
const lent = (S, m, T) => m.mon === 'lupusregina' && !!T && T.id !== 'darkness' && lupusOnDarkness(S);
const gone = (S, m) => !!(memberKey(m) && S?.houseGone?.[memberKey(m)]);
// Not in the team in your world: with you, dead, never the team's, lent to another, or (a team built for a defence
// from another world's game, game/pground.js houseOf) named in that defence's list of those gone from its world.
const away = (S, m, T = null) => withYou(S, m) || taken(S, m) || fallen(S, m) || never(S, m) || lent(S, m, T) || gone(S, m);
let DARK = null;
function lupusOnDarkness(S) {
  if (!S) return false;
  DARK ||= CURATED.find((T) => T.id === 'darkness');
  return DARK.members.some((m) => m.standFirst?.includes(LUPUS) && away(S, m, DARK)) && !disbanded(S, DARK);
}

// A curated team as you face it: its people, less any of them who are in your service in your world. If every one of
// them is (all of Foresight recruited), there is no team: empty, and the ladder doesn't match you with it
// (game/pground.js find). A team whose leader (lead: a guest's party, Gazef with his knights, Fluder with his soldiers,
// Sebas, Shalltear with her Brides, Jaldabaoth with his Evil Lords) is with you or dead is disbanded (owner's rule, for
// Gazef: "there is no real leadership" without him): empty as well. So is a team left with only its made-up fighters
// (the Eight Fingers' underling).
// since: a team the story has not made yet in your world is not there either (Enri's goblins before the horn)
const SINCE = { goblins: (S) => !!S.flags?.['carne.goblins'] };
// (a team built from a match's own list of who is gone, S.sent, game/pground.js houseOf: it is out there, so it is made)
const notYet = (S, T) => !!(S && !S.sent && T.since && !SINCE[T.since](S));
const disbanded = (S, T) => notYet(S, T) || T.members.some((m) => m.lead && away(S, m, T)) || T.members.every((m) => m.gen || away(S, m, T));
const genCache = new Map();
function genChar(T, m) {
  const key = `${genSeed(T, m)}:${m.lvl}`;
  if (!genCache.has(key)) { if (genCache.size > 60) genCache.clear(); genCache.set(key, genFighter(genSeed(T, m), m.lvl, m.gen, m.kind)); }
  return JSON.parse(JSON.stringify(genCache.get(key)));
}
// Stand-ins for the gone members, in the team's order: each one picked from its pool, none already in the team and no
// two the same (Brain and Climb both gone: two different maids, neither Solution).
function standIns(T, gone, g, S) {
  const rng = new RNG(hashStr(`pgstand:${T.id}:${g | 0}`)), used = new Set(T.members.map((y) => y.mon).filter(Boolean)), out = new Map();
  for (const m of gone) {
    const first = (m.standFirst || []).find((x) => !away(S, x, T)); // (Enri for Nfirea, Lupusregina for Hamsuke)
    if (first) { out.set(m, first); if (first.mon) used.add(first.mon); continue; }
    if (!m.stand) continue;
    const ok = m.stand.filter((x) => !used.has(x.mon) && !lent(S, x, T));
    if (!ok.length) continue;
    const x = rng.pick(ok); used.add(x.mon); out.set(m, x);
  }
  return out;
}
export function curatedTeam(T, S = null, g = 0) {
  const out = T.members.filter((m) => away(S, m, T)), sub = standIns(T, out, g, S);
  const use = disbanded(S, T) ? [] : T.members.map((m) => (out.includes(m) ? sub.get(m) || null : m)).filter(Boolean);
  const chars = [], mons = [];
  for (const m of use) {
    if (m.mon) mons.push({ id: 'hm_' + (m.key || m.mon), mid: m.mon, lvl: monLevel(m), name: memberName(m), preset: m.preset || null });
    else chars.push(m.own ? ownChar(m) : m.gen ? genChar(T, m) : m.guest ? guestChar(m.guest, m.lvl) : m.recruit ? recruitChar(m.recruit) : npcChar(m));
  }
  const stood = use.filter((m) => !T.members.includes(m)).map((m) => memberName(m));
  // left: with you; fell: dead in your world; never: never the team's in your world (Hamsuke, if you got to her
  // first); lent: on another team in your world (Lupusregina, standing in on Darkness). The card says which.
  const why = (m) => (fallen(S, m) ? 'fell' : never(S, m) ? 'never' : lent(S, m, T) ? 'lent' : taken(S, m) ? 'taken' : 'left');
  const of = (k) => out.filter((m) => why(m) === k).map((m) => memberName(m, T));
  return { id: T.id, name: T.name, about: T.about, lvl: teamLevel(T.members), chars, mons, left: of('left'), fell: of('fell'), never: of('never'), lent: of('lent'), taken: of('taken'), stood, empty: !use.length };
}
const teamLevel = (members) => Math.round(members.reduce((s, m) => s + memberLevel(m), 0) / members.length);
// The house teams that are empty in your world (everyone in them is with you, or their leader is): the ladder leaves
// them out of your matches.
export const emptyFor = (S) => CURATED.filter((T) => disbanded(S, T)).map((T) => T.id);
// Why a house team (by id) sends nobody out in your world, in a few words, or '' if it does.
export function whyEmpty(S, id) {
  const T = CURATED.find((x) => x.id === id);
  if (!T || !S || !disbanded(S, T)) return '';
  if (notYet(S, T)) return 'not formed yet in your world';
  const m = T.members.find((x) => x.lead && away(S, x, T));
  if (!m) return 'nobody is left in it in your world';
  return isYou(S, m) ? `not fighting: you are ${memberName(m, T)}` : `not fighting: ${memberName(m, T)} is ${withYou(S, m) ? 'with you' : taken(S, m) ? 'with another player' : fallen(S, m) ? 'dead in your world' : 'not with them in your world'}`;
}
// The ids of the story's people in a house team who are not in it in your world (in your service, or dead): your
// defence carries them up to the ladder (game/pground.js enter), so a house team that challenges it comes as your world
// has it.
export const withIds = (S) => [...new Set(CURATED.flatMap((T) => T.members.filter((m) => away(S, m, T) && !lent(S, m, T))).map(memberKey))];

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
  for (const T of CURATED) rows.push({ id: T.id, name: T.name, lvl: teamLevel(T.members), sum: T.members.map((m) => ({ n: memberName(m, T), c: m.gen ? genWork(T, m) : m.guest ? 'Guest' : 'From the story', l: memberLevel(m) })) });
  return rows;
}
// a { gen } member as the ladder's list names their work: a Kingdom knight, or their race and the class they began in
function genWork(T, m) {
  const P = genRole(T, m);
  return m.kind === 'kingdom_knight' ? 'Knight of the Kingdom' : m.kind === 'empire_soldier' ? 'Soldier of the Empire' : m.kind === 'ef_underling' ? 'Of the Eight Fingers' : `${RACES[P.race].name} ${CH.className(P.cls, P)}`;
}
export function sumOf(T) {
  return [...T.chars.map((c) => ({ n: c.name, c: c.monster ? 'Monster' : Object.keys(c.classes || {}).filter((k) => !CLASSES[k]?.racial).sort((a, b) => c.classes[b] - c.classes[a]).map((k) => CH.className(k, c)).slice(0, 2).join('/') || RACES[c.race]?.name || '?', l: CH.totalLevel(c) })),
    ...T.mons.map((x) => ({ n: x.name, c: 'From the story', l: x.lvl }))];
}
// A house team by its id, as you face it in your world (S), after g defeats on the ladder (growth); null for an id
// this version doesn't know.
const cache = new Map();
// Whether this version of the game knows a house team, without building it (a generated one takes a second to build).
export const houseStory = (id) => CURATED.some((x) => x.id === id);
export const houseKnown = (id) => houseStory(id) || (/^g\d+$/.test(id || '') && +id.slice(1) >= 1 && +id.slice(1) <= GEN_COUNT);
export function houseTeam(id, S = null, g = 0) {
  g = Math.max(0, Math.min(10000, g | 0));
  const C = CURATED.find((x) => x.id === id);
  if (C) {
    const T = curatedTeam(C, S, g);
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
    // (Avarice and Generosity is on one of them, never two: Mare's, where Mare is. data/treasure.js GUARDIAN_ARMS)
    if (x.mid === 'ainz' && T.mons.some((y) => y.mid === 'mare')) u.carries = u.carries.filter((id) => id !== GUARDIAN_ARMS.mare);
    return monDress(u, x);
  });
}
// a house monster as its team knows it, and as its defeats have made it
function monDress(u, x) {
  if (x.preset) u.model = x.preset; // drawn as the team knows them (Narberal as Nabe, in her adventurer's cloak)
  const b = x.boost || {};
  if (b.hp) u.maxHp = u.hp = Math.round(u.maxHp * (1 + b.hp));
  if (b.dmg) u.s.dmg = u.s.dmg.map((v) => v * (1 + b.dmg));
  if (b.def) u.s.def = Math.round(u.s.def * (1 + b.def) * 10) / 10;
  return u;
}
// What a portrait of each of a house team's fighters is drawn from (render/faces.js, through entities.modelForChar).
export const houseFaces = (T) => [...T.chars, ...T.mons.map((x) => ({ id: x.id, name: x.name, preset: x.preset || MONSTERS[x.mid]?.model, lvl: x.lvl }))];

// ------------------------------------------------------------------------------------------------ for the tournaments
// (owner's rule) Everyone on the ladder fights in the arenas' tournaments too, one at a time: the people of every
// curated team, the made-up teams' fighters, and the story's fighters who are on no team at all (SOLOS). Your world's
// draw has them as your world has them: one who is with you, dead, or not the team's in your world (as curatedTeam
// reckons it) is not in it, nor a team the story has not made yet, nor the made-up members of a team that is no more.
// And each of them comes back stronger for every tournament match they lose in your world (S.cupBeaten, counted by
// rpg/arena.js), by the ladder's own steps (growChar, growMon): a level, better gear, a level, a week of drills.
// The tournament is not the gauntlet: that one is still the arena's own beasts and gladiators (rpg/arena.js).
const workersLost = (S) => S?.arcsDone?.workers_raid != null && !S.flags?.['workers.spared'] && !S.flags?.['workers.turned']; // (they never come out)
// The story's fighters on no team: Evileye, who has none of her own (owner's rule: she fights alone); Rigrit Bers Caurau
// and Tsaindorcus Vaision (owner's rule: no team for them either); Azuth Aindra and Luisenberg Alberion of Red Drop;
// and the rest the game fights anywhere, each in their own kit (data/monsters.js, sim/npcs.js, sim/teamup.js
// BUILDS): Clementine, Khajit, Nigun, Go Gin of the Imperial Arena, Lockmeier, the two of Six Arms who sit out its team, the three worker leaders of the raid on the Tomb, the
// three leaders of E-Rantel's mithril teams, Gondo Firebeard, the frost dragons of Feo Berkana, the quagoa's lord, and
// the Tomb's Area Guardians Kyouhukou and Neuronist. out: when the story has taken them in your world.
export const SOLOS = [
  { npc: 'evileye', rec: { name: 'Evileye', sex: 'f', lvl: 45, preset: 'evileye' } },
  { own: 'rigrit', lvl: 45 },
  // Red Drop's two the books name: Azuth Aindra, Lakyus's uncle, in his crimson Powered Suit (data/greyrat.js SUITS,
  // rpg/frames.js; owner's rule: no mana, a little weaker than Rudeus's MK I), and Luisenberg Alberion. Red Drop is no
  // team on the ladder (owner's rule): the story shows no more of it, so it is not filled with made-up members.
  // Luisenberg's kit and both their levels are this game's own.
  { own: 'azuth', lvl: 30 }, { own: 'luisenberg', lvl: 32 },
  { mon: 'tsaindorcus' },
  { mon: 'clementine', out: (S) => !!S.flags?.['clementine.joined'] },
  { mon: 'khajit' }, { mon: 'nigun' }, { mon: 'go_gin' }, { mon: 'lockmeier' },
  { mon: 'malmvist', fate: 'sixarms' }, { mon: 'edstrom', fate: 'sixarms' },
  { mon: 'gringham', out: workersLost }, { mon: 'erya', out: workersLost }, { mon: 'parpatra', out: workersLost },
  { npc: 'igvarge' }, { npc: 'moknach' }, { npc: 'belliba' },
  { recruit: 'gondo' },
  { mon: 'olasirdarc', out: (S) => ['yours', 'killed'].includes(S.flags?.['berkana.lord']) }, { mon: 'hejinmal' }, { mon: 'pe_riyuro' },
  { mon: 'kyouhukou' }, { mon: 'neuronist' },
];
// one person's key in the draw and in S.cupBeaten (the same person on two teams, Zero, is one; three Vampire Brides, one)
const personKey = (T, m) => (m.own ? 'own:' + m.own : m.gen ? 'gen:' + genSeed(T, m) : m.mon ? 'mon:' + m.mon : m.guest ? 'guest:' + m.guest : m.recruit ? 'rec:' + m.recruit : 'npc:' + m.npc);
let POOL = null;
function poolDefs() {
  if (POOL) return POOL;
  POOL = new Map();
  const put = (key, d) => { if (!POOL.has(key)) POOL.set(key, { key, ...d }); };
  for (const T of CURATED) for (const m of T.members) put(personKey(T, m), { m, T, lvl: memberLevel(m), name: memberName(m, T) });
  for (const m of SOLOS) put(personKey(null, m), { m, T: null, lvl: memberLevel(m), name: memberName(m) });
  for (let n = 0; n < GEN_COUNT; n++) {
    const H = genHead(n), T = { name: genName(n) };
    H.roles.forEach((role, i) => { const P = genPlan(`${H.id}:${i}`, role); put(`gen:${H.id}:${i}`, { gt: n, i, T, lvl: H.lv[i], name: P.name, race: P.race, cls: P.cls }); });
  }
  return POOL;
}
// out of your world's draw (see above)
function cupOut(S, d) {
  if (d.gt != null || !S) return false;
  const { m, T } = d;
  if (T && notYet(S, T)) return true;
  if (m.gen) return !!T && disbanded(S, T);
  return withYou(S, m) || taken(S, m) || fallen(S, m) || never(S, m) || gone(S, m) || !!m.out?.(S);
}
export const cupBeatenOf = (S, key) => Math.max(0, S?.cupBeaten?.[key] | 0);
// Who can be drawn in your world: [{ key, name, lvl, g, what }] (lvl: with the levels their defeats have brought).
export function cupPool(S) {
  const out = [];
  for (const d of poolDefs().values()) {
    if (cupOut(S, d)) continue;
    const g = cupBeatenOf(S, d.key);
    out.push({ key: d.key, name: d.name, lvl: Math.min(CH.MAX_LEVEL, d.lvl + growLevels(g)), g, what: cupWhat(d) });
  }
  return out;
}
// what the draw says of them: their people and their work, or "from the story", and their team
function cupWhat(d) {
  const { m, T } = d, team = T?.name ? `, of ${T.name}` : '';
  if (d.gt != null) return `${RACES[d.race]?.name || ''} ${CH.className(d.cls, d) || ''}${team}`.trim();
  if (m.gen) return `${genWork(T, m)}${team}`;
  if (m.own) { const B = OWN[m.own], top = [...B.classes].sort((a, b) => b[1] - a[1])[0][0]; return `${RACES[B.race]?.name || ''} ${CH.className(top, B)}${team}`.trim(); }
  return `${m.guest ? 'Guest' : 'From the story'}${team}`;
}
// One of them as a slot of a tournament's draw (rpg/arena.js cupField keeps it in the save as it is).
export const cupSlot = (p) => ({ kind: 'house', key: p.key, id: 'cup_' + p.key.replace(/[^a-z0-9]/gi, '_'), name: p.name, lvl: p.lvl, g: p.g, what: p.what });
// The fighter a slot fights as: { char } or { mon } (as houseTeam builds them, then grown by slot.g defeats).
const cupCache = new Map();
export function cupFighter(f) {
  const d = poolDefs().get(f?.key);
  if (!d) return null;
  const g = Math.max(0, Math.min(10000, f.g | 0)), ck = `${d.key}:${g}`;
  if (!cupCache.has(ck)) {
    let out;
    if (d.gt != null) out = { char: growChar(houseTeam(genId(d.gt)).chars[d.i], g) };
    else if (d.m.mon) out = { mon: growMon({ id: 'hm_' + d.m.mon, mid: d.m.mon, lvl: monLevel(d.m), name: d.name, preset: d.m.preset || null }, g) };
    else {
      const m = d.m, c = m.own ? ownChar(m) : m.gen ? genChar(d.T, m) : m.guest ? guestChar(m.guest, m.lvl) : m.recruit ? recruitChar(m.recruit) : npcChar(m);
      out = { char: growChar(c, g) };
    }
    if (cupCache.size > 80) cupCache.clear();
    cupCache.set(ck, JSON.stringify(out));
  }
  return JSON.parse(cupCache.get(ck));
}
// A slot as a battle unit (rpg/arena.js foeUnits)
export function cupUnit(f, side, o = {}) {
  const h = cupFighter(f);
  if (!h) return null;
  if (h.char) return unitFromChar(h.char, side, o);
  return monDress(unitFromMonster(h.mon.mid, side, { lvl: h.mon.lvl, name: h.mon.name, ...o }), h.mon);
}

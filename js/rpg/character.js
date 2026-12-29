import {greyratLook} from '../data/greyrat.js';
// Characters: the player, companions, custom guild NPCs. Pure functions over plain objects so the
// state serialises directly into save files.
import { CLASSES, ARMOR_RANK, TEMPEST } from '../data/classes.js';
import { RACES } from '../data/races.js';
import { ABILITIES, SPELL_TIER_CASTER_LEVEL } from '../data/abilities.js';
import { FAMILY, RACE_CLASS, RACE_ENERGY, ENERGY, rcId, KINDS, MONSTER_KIND } from '../data/raceclass.js';
import { TRAITS, charTraits, traitCounts } from './traits.js';
import { CALLING_OF_FAMILY, FORM_OF, GUN_FORM_OF } from '../data/callings.js';
import { ITEMS, WEAPONS, TIER_NAMES, bardGear, raisesPresence, BREW_W } from '../data/items.js';
import { CALORIC_ASKS, EXCHANGE_RATE, saviorMul } from '../data/canon_items.js';
import { MONSTERS, monsterStats } from '../data/monsters.js';
import * as AF from '../data/affixes.js';
import { clamp, uid } from '../core/math.js';
import * as PER from '../data/personality.js';
import { poolFor, barredWhy, BARRED, kinOf, KINS, POOLS, KIN_OF } from '../data/rolls.js';
import { worshipOf } from '../data/spiritualist.js';
import { OVERHAUL } from '../data/overhaul.js';
import { ELEMENTS, WYRM_FORMS, formOf } from '../data/wyrm.js';
import { WAS, raceBase } from '../data/tree.js';
import { DARK, treeOptions, RACE_OWN, SPARE, OPTIONS } from '../data/treekit.js';
import { suitMods, setLines } from './sets.js';
import { PAWS } from '../data/paws.js';
import { growthOf, bodyBar, treeStatus, treeShown, treeArmor, treeWeapons, treeSlotOptions, swapRaceKits, hasTree, isMain, lineLevels, handStat, swapKits, TREE_FALL, treePlan, mainJob, classNameFor, roadOf, roadStep, levelsAs, taught, ownSet, mentorsOf, teach, takeBack, armsTaughtBy } from './tree.js';
import { EVOLVES } from '../data/guests.js';
import { guestOf, whoIs, KIND_SETS } from '../data/follows.js';
import { artsOf } from './arts.js';
import { ART_TEXT } from '../data/kitlang.js';
import { asked, suits, shotRows } from '../data/guns.js';
import { heftRows, bothArms, affixTimes } from '../data/twohands.js';
export { growthOf, swapKits, treePlan, levelsAs, lineLevels, mentorsOf, mainJob, teach };
import { uqId, uniqueMods, uniqueState, talentOf, talentsOf, hasTalent, talentText, TALENTS, furState, ORE_FUR, oreTierOf } from '../data/unique.js';
export { uqId, uniqueState, talentOf, talentsOf, hasTalent, talentText, TALENTS, furState, ORE_FUR, oreTierOf };
// The party's purse (copper), for a frost dragon's hoard (data/unique.js hoardPct): game.js sets it to read S.coin.
let PURSE = () => 0;
export const setPurse = (fn) => { PURSE = typeof fn === 'function' ? fn : () => 0; };
export const purse = () => PURSE() || 0;

export const ATTRS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
export const ATTR_NAMES = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
export const SLOTS = ['main', 'off', 'body', 'head', 'hands', 'feet', 'cloak', 'acc1', 'acc2'];
export const SLOT_NAMES = { main: 'Main hand', off: 'Off hand', body: 'Body', head: 'Head', hands: 'Hands', feet: 'Feet', cloak: 'Cloak', acc1: 'Accessory', acc2: 'Accessory' };
// The Bard's rule (owner's): a character with even one Bard level holds only an instrument (two-handed) and wears only
// a Bard's gear (data/items.js bardGear: the Bard line of data/gear.js, and anything else worn that raises Presence),
// whatever other classes they have. Taking a first Bard level takes off
// everything else (bardStrip, asked first on the level-up screen).
// A Fallen Angel is not bound by it (owner's): it plays in whatever it fought in before it fell.
// (With the class tree: only while the Bard is their main job, rpg/tree.js.)
export const bardLevels = (c) => (c?.classes?.bard || 0) + (OVERHAUL && c?.classes ? lineLevels(c, 'jb_bard') : 0);
export const isBard = (c) => (c?.classes?.bard || 0) > 0 || (OVERHAUL && !!c?.classes && isMain(c, 'jb_bard'));
export const bardFree = (c) => c?.race === 'fallen_angel' || (OVERHAUL && guestOf(c) === 'trap_trick'); // (her deck, umbrella and dress stay hers, Bard or not)
export const BARD_ONLY = 'A Bard plays an instrument and wears a Bard\'s gear: nothing else';
export const bardRefuses = (c, it) => !!it && isBard(c) && !bardFree(c) && !bardGear(it);
export { bardGear, raisesPresence };
// What a Bard (or one about to be) has on that is not a Bard's gear: [slot, id] pairs.
export function bardMisfits(c) { if (bardFree(c)) return []; return SLOTS.filter((s) => c.equip?.[s] && !bardGear(ITEMS[c.equip[s]])).map((s) => [s, c.equip[s]]); }
// Take it all off, into inv (a cursed piece that breaks when taken off breaks). Returns the ids taken off.
export function bardStrip(c, inv) {
  const off = [];
  for (const [s, id] of bardMisfits(c)) { if (inv && ITEMS[id]) unequip(c, inv, s); else c.equip[s] = null; off.push(id); }
  return off;
}
export const SKILLS = { smithing: 'Smithing', alchemy: 'Alchemy', cooking: 'Cooking', mining: 'Mining', herbalism: 'Herbalism', woodcutting: 'Woodcutting', persuasion: 'Persuasion', stealth: 'Stealth', lockpicking: 'Lockpicking' };
export const MAX_LEVEL = 100;
export const ATTR_BASE = 10, ATTR_POINTS = 6, ATTR_MAX_CREATION = 16, ATTR_MIN_CREATION = 8;

export const mod = (v) => Math.floor((v - 10) / 2);
export const xpToNext = (L) => Math.round(60 + 40 * Math.pow(L, 1.5));

export function karmaLabel(k) {
  if (k >= 500) return 'Extremely Good';
  if (k >= 150) return 'Good';
  if (k > -150) return 'Neutral';
  if (k > -500) return 'Evil';
  return 'Extremely Evil';
}

export function newCharacter(o) {
  const race = RACES[o.race] || RACES.human;
  const attrs = {};
  for (const a of ATTRS) attrs[a] = (o.attrs?.[a] ?? ATTR_BASE) + (race.attr[a] || 0);
  const c = {
    id: o.id || uid('c'), name: o.name || 'Traveller', race: o.race || 'human', sex: o.sex || 'm', look: o.look || {},
    attrs, grow: Object.fromEntries(ATTRS.map((a) => [a, 0])), gv: GROWTH_V, bv: BARD_V, classes: {}, xp: 0, pendingLevels: 0, attrPoints: 0,
    learned: [], deeds: {}, karma: o.karma || 0, equip: Object.fromEntries(SLOTS.map((s) => [s, null])),
    skills: Object.fromEntries(Object.keys(SKILLS).map((k) => [k, 0])), hp: 1, mp: 0, sp: 0, isPlayer: !!o.isPlayer,
    bio: o.bio || '', personality: o.personality || '', tactic: o.tactic || 'balanced', injured: 0,
    rolls: {}, rollSeed: o.rollSeed ?? Math.floor(Math.random() * 2 ** 31),
  };
  if (o.guest) { c.guest = o.guest; c.owed = 1; if (o.preset) c.preset = o.preset; if (o.predation) c.predation = o.predation; } // (a player who plays as one of the guests: sim/asguest.js; before the first level, which may be of a class only they have)
  if (OVERHAUL && c.isPlayer) c.tv = 1; // (made in the class tree: rpg/moveover.js has nothing to change over)
  if (o.fixedKit) c.fixedKit = true; // a story character: its classes teach what the story gives it, not a roll
  if (c.race === 'human') { const t = o.talent && TALENTS[o.talent] ? o.talent : talentOf(c); if (t) c.talent = t; } // Born Talent (data/unique.js), settled at birth
  c.born = { ...attrs }; // the attributes it began with: what is above them was spent from attribute points (refundAttrs)
  if (race.craft) for (const [k, v] of Object.entries(race.craft)) c.skills[k] = Math.round((v - 1) * 40);
  // o.picks: what a Bard chose for its first level on the creation screen ({ slot: choice }); the rest to the dice
  // (o.choose: a chooser of its own, for someone made toward an end goal: rpg/goals.js)
  if (o.cls) addClassLevel(c, classAllowed(c.race, o.cls) ? o.cls : 'fighter', true, o.choose || (o.picks ? (id, from) => (from.includes(o.picks[id]) ? o.picks[id] : undefined) : null));
  for (const [s, id] of Object.entries(o.equip || {})) if (id) c.equip[s] = id;
  if (isBard(c)) { bardStrip(c, null); if (!noHands(c)) c.equip.main ||= 'lute'; } // a Bard made by any road starts in a Bard's gear
  restore(c);
  return c;
}

// (asIs: someone with you who fights with their own powers and nothing else: rpg/mind.js)
// The previous automatic road reincarnated Sukuna at 71. His new
// techniques no longer spend a class level on changing bodies.
export const heianForm = c => !!c && (c.classes?.ga_heian_incarnation > 0 ||
  (c.preset === 'sukuna' || c.preset === 'sukuna_battle') && totalLevel(c) >= 71);
export function totalLevel(c) { if (c.asIs) return c.asIs.lvl; let n = 0; for (const k in c.classes) n += c.classes[k]; return n; }
export function jobLevel(c) { let n = 0; for (const k in c.classes) if (!CLASSES[k]?.racial) n += c.classes[k]; return n; }
export function racialLevel(c) { return totalLevel(c) - jobLevel(c); }

export function effAttrs(c, extra) {
  const out = {};
  for (const a of ATTRS) out[a] = c.attrs[a] + Math.floor(c.grow[a] || 0);
  for (const s of SLOTS) { const it = ITEMS[c.equip[s]]; if (it?.attr) for (const [a, v] of Object.entries(it.attr)) out[a] += v; }
  for (const id of passives(c)) { const m = ABILITIES[id].mods; if (m) for (const a of ATTRS) if (m[a]) out[a] += m[a]; }
  if (extra) for (const a of ATTRS) if (extra[a]) out[a] += extra[a];
  return out;
}

export function casterLevels(c) {
  const out = { arcane: 0, divine: 0, nature: 0 };
  for (const [k, l] of Object.entries(c.classes)) {
    const cl = CLASSES[k];
    if (cl?.caster) out[cl.caster] += l * (cl.casterMult || 1);
  }
  for (const k in out) out[k] = Math.floor(out[k]);
  return out;
}
const SCHOOL_CASTER = { arcane: 'arcane', necro: 'arcane', divine: 'divine', nature: 'nature' };
export const SUPER_TIER_LEVEL = 70;
export function maxTier(c, school) {
  const cl = casterLevels(c)[SCHOOL_CASTER[school] || school] || 0;
  let t = 0;
  for (let i = 1; i < SPELL_TIER_CASTER_LEVEL.length; i++) if (cl >= SPELL_TIER_CASTER_LEVEL[i]) t = i;
  // a class that is itself a tier (the Archmage is "fifth tier and beyond") lifts its school to at least that
  for (const k in c.classes) { const C = CLASSES[k]; if (C?.minTier && C.caster === (SCHOOL_CASTER[school] || school)) t = Math.max(t, C.minTier); }
  return t;
}
export function tierOk(c, id) {
  const a = ABILITIES[id];
  if (!a || !a.tier) return true;
  if (a.superTier) return totalLevel(c) >= SUPER_TIER_LEVEL; // super-tier magic: anyone of total level 70 and above
  // Predator translates only absorbed spells to Rimuru’s own casting tradition.
  if(c.predation && c.learned.includes(id)) return maxTier(c,'arcane')>=a.tier;
  return maxTier(c, a.school) >= a.tier;
}

// Your calling: the kind of job (callings.js) you have the most levels in. Ties go to the one you took first.
export function callingOf(c) {
  let best = null, top = 0;
  for (const [cal, list] of Object.entries(callingLevels(c))) { const n = list.reduce((s, [, l]) => s + l, 0); if (n > top) { best = cal; top = n; } }
  return best;
}
// The levels behind each calling, for the sheet: { steel: [['fighter', 3]], ... }
export function callingLevels(c) {
  const out = {};
  for (const [k, l] of Object.entries(c.classes || {})) { const cal = CALLING_OF_FAMILY[FAMILY[k]]; if (cal && !CLASSES[k]?.racial) (out[cal] ||= []).push([k, l]); }
  return out;
}
// The form a racial class's ability takes for your calling (Blood Drain → Blood Bolt for a vampire mage).
// One who hunts with a gun: more Gunner levels than Ranger levels (a tie goes to the one taken first). The bow skills
// a racial hunter line gives (Gunner Frame, Sky Archer, Skeleton Archer) take their gun form for them (data/callings.js).
export function huntsWithGun(c) {
  // (under the class tree a gunner is a ranger first: whoever took that advancement hunts with a gun)
  if (OVERHAUL && (c.classes?.ja_gunner || 0) > 0) return true;
  const g = c.classes?.gunner || 0, r = c.classes?.ranger || 0;
  if (!g) return false;
  if (g !== r) return g > r;
  const ks = Object.keys(c.classes);
  return ks.indexOf('gunner') < ks.indexOf('ranger');
}
export function callingSwap(c, id, calling = callingOf(c)) { return (GUN_FORM_OF[id] && huntsWithGun(c) ? GUN_FORM_OF[id] : null) || FORM_OF[id]?.[calling] || id; }

// The form a spell takes in this character's hands: an undead cleric's Light Healing is Dark Mending,
// a demon's Holy Smite is Hellfire Smite (data/raceclass.js).
// Every undead race channels negative energy, listed in RACE_ENERGY or not: a Death Knight's or a ghost's Light Healing
// would otherwise burn it.
const energyKey = (race) => RACE_ENERGY[race] || (RACES[race]?.undead ? 'death' : null);
// (and a Wyrmling's breath and scales are their own element's: data/wyrm.js)
function energySwap(c, id) { const w = c.element && WYRM_FORMS[c.element]?.[id]; if (w) return w; const e = energyKey(c.race); return e ? ENERGY[e]?.swap[id] || DARK[e]?.[id] || id : id; }
// (and whoever has no hands learns the claws-and-teeth form of it, data/paws.js)
export function raceSwap(c, id) { const x = energySwap(c, id); return PAWS[x] && noHands(c) ? PAWS[x] : x; }
// Every skill a Bard level can hold, for any people and in any energy's form: Presence drives the odds of each (they
// are marked bardic: rpg/combat.js landOdds). Only the songs: a slot shared with other classes (Evasion's) stays theirs.
export const BARD_SKILLS = (() => {
  const out = new Set();
  for (const ids of Object.values(CLASSES.bard?.grants || {})) for (const id of ids)
    for (const race of new Set([...Object.keys(RACES), ...Object.keys(KIN_OF)])) for (const x of poolFor(race, 'bard', id, ABILITIES)) {
      for (const f of [x, ...Object.values(ENERGY).map((E) => E.swap?.[x])]) if (ABILITIES[f]?.school === 'song') out.add(f);
    }
  return out;
})();
if (OVERHAUL) for (const [k, cl] of Object.entries(CLASSES)) if (cl.tree?.root === 'jb_bard') for (const id of Object.values(cl.grants).flat()) for (const sex of ['m', 'f']) for (const x of treeOptions(k, id, sex)) if (ABILITIES[x]?.school === 'song') BARD_SKILLS.add(x);
for (const R of Object.values(RACE_OWN)) for (const { id } of Object.values(R.jb_bard || {})) if (ABILITIES[id]?.school === 'song') BARD_SKILLS.add(id);
for (const id of BARD_SKILLS) ABILITIES[id].bardic = true;
// Whose class features a character gets: its race's, or, for a monster in your service (kept as a person of no race
// in particular), its own kind's: Hamsuke's, or a beast's (data/raceclass.js KINDS).
export function featureRace(c) {
  if (c.monster && MONSTER_KIND[c.monster]) return MONSTER_KIND[c.monster];
  if (c.beast) return 'beast';
  return c.race;
}
// "As a Human", "As an Elf", "As the Wise King of the Forest": who a class card says the feature is for
export function featureAs(c) {
  const k = featureRace(c), name = KINDS[k] ? null : RACES[k]?.name || k;
  return KINDS[k]?.as || `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`;
}
// The racial class features this character has: one per class family they have a level in.
export function raceFeatures(c) {
  const r = featureRace(c), fams = new Set(Object.keys(c.classes || {}).map((k) => FAMILY[k]).filter(Boolean));
  return [...fams].filter((f) => RACE_CLASS[r]?.[f]).map((f) => rcId(r, f));
}
// What a monster in your service takes from passives (game.js monsterAlly), switched on as derived() switches them
// on: kindMods, its kind's feature for each kind of training; classMods, what its classes and training taught it.
function passiveMods(c, ids) {
  if (!ids.size) return null;
  const on = derived(c).passives.filter((p) => p.active && ids.has(p.id)).map((p) => p.mods);
  if (!on.length) return null;
  const out = { traits: [], resist: {} };
  for (const m of on) for (const [k, v] of Object.entries(m)) {
    if (k === 'traits') out.traits.push(...v);
    else if (k === 'resist') for (const [t, r] of Object.entries(v)) out.resist[t] = (out.resist[t] ?? 1) * r;
    else if (k === 'immune') out.immune = [...(out.immune || []), ...v];
    else if (k === 'knacks') out.knacks = [...(out.knacks || []), ...v]; // (rpg/knacks.js)
    else if (k === 'dmgType' || k === 'bane' || k === 'spellBane') { out[k] ||= {}; for (const [t, x] of Object.entries(v)) out[k][t] = (out[k][t] || 0) + x; }
    else if (typeof v === 'number') out[k] = (out[k] || 0) + v;
  }
  return out;
}
export const kindMods = (c) => passiveMods(c, new Set(raceFeatures(c)));
// (its personality's passives count through attrGain, and what its gear grants through gearGain)
export function classMods(c) {
  const skip = new Set([...raceFeatures(c), ...itemGrants(c)]);
  return passiveMods(c, new Set(passives(c).filter((id) => !skip.has(id) && !id.startsWith('pt_'))));
}

// The people whose classes a character can take: its race's, or for a monster in your service whose kind is one of
// the peoples (Hamsuke is a magical beast), that kind's: so the Wise King can grow into an Elder Beast.
export function classRace(c) { const k = c?.monster && MONSTER_KIND[c.monster]; return k && RACES[k] ? k : c.race; }

// Hands. A body with none (a dragon, a magical beast, a beast in your service) can take any class and learns all it
// teaches, but cannot use what is done with something held: a bow, a gun, a sword or katana, a staff, two weapons at
// once, a flask thrown or poured, or a lockpick. Its claws and teeth serve for bare fists and for a blade or point,
// and its bulk for a shield. A beast that cannot speak has no voice for a song.
export function noHands(c) {
  if (!c || c.asIs) return false;
  if (c.monster) return !wearsGear(c);
  const R = RACES[c.race];
  return !!R?.gearSlots && !R.gearSlots.includes('main');
}
const HELD = { bow: 'a bow', gun: 'a gun', pistol: 'a pistol', katana: 'a katana', sword: 'a sword', greatsword: 'a greatsword', dagger: 'a dagger', staff: 'a staff', shuriken: 'shuriken', kunai: 'a kunai', whip: 'a whip' };
export const heldText = (ws) => asked(ws).map((w) => HELD[w] || `a ${w}`).join(' or ');
const HELD_WHEN = { ranged: 'a bow or other ranged weapon', sword: heldText(['sword']), gun: heldText(['gun']), ...(OVERHAUL ? { bow: 'a bow', whip: 'a whip', thrown: 'a shuriken or kunai', fans: 'war fans' } : {}) };
// Why this body cannot use the ability, or null.
export function handsNeed(c, id) {
  const A = ABILITIES[id];
  if (!A || !noHands(c)) return null;
  const R = A.requires, m = A.mods || {};
  if (R?.weapon && !R.unarmed) return `No hands to hold ${heldText(R.weapon)}`;
  if (A.school === 'alchemy') return 'No hands to throw or pour a flask';
  if (m.twoWeapon) return 'No hands to hold two weapons';
  if (HELD_WHEN[m.when]) return `Works only with ${HELD_WHEN[m.when]} in hand: no hands to hold one`;
  if (A.school === 'song' && c.beast) return 'No voice to sing with';
  return null;
}
// Why a body with no hands cannot take up a job at all, or null: half or more of its levels would teach only what is
// thrown, poured or shot (an Alchemist; a Gunner). c: a character, or { race }.
const HANDS_FOR = new Map();
export function handsBar(c, cls) {
  if (!CLASSES[cls]?.tree || !noHands(c)) return null;
  const up = CLASSES[cls].tree.up && handsBar(c, CLASSES[cls].tree.up); // (what it leads on to, no more than itself)
  if (up) return up;
  const sex = c.sex === 'f' ? 'f' : 'm', key = `${cls}:${sex}`, slots = Object.keys(OPTIONS[cls]?.[sex] || {});
  if (!HANDS_FOR.has(key)) {
    const me = { race: c.race, monster: c.monster, sex, classes: {} }, why = slots.map((s) => slotOptions(me, cls, s).map((x) => handsNeed(me, slotForm(me, cls, x)))).filter((l) => l.every(Boolean)).flat();
    HANDS_FOR.set(key, why.length && why.length * 2 >= 3 * slots.length ? why[0] : null);
  }
  return HANDS_FOR.get(key);
}
bodyBar.of = handsBar;
// The feature a race gets from a class (its family's), and the race's kind of divine energy.
export function raceFeatureFor(race, clsId) { const f = FAMILY[clsId]; return f && RACE_CLASS[race]?.[f] ? rcId(race, f) : null; }
export function energyOf(race) { return ENERGY[energyKey(race)] || null; }
// Every ability the character can use (active and passive).
// What a class of the tree teaches can be used from the level it is taught at, whatever its tier (super-tier magic still
// waits for total level 70): the tiers hold back what comes from tomes and scrolls, not a mentor's own line.
function treeTaught(c) {
  const out = new Set();
  for (const [k, l] of Object.entries(c.classes)) {
    const C = CLASSES[k];
    if (!C?.tree) continue;
    for (const [lv, ids] of Object.entries(C.grants || {})) if (l >= +lv) for (const i of ids) {
      const p = c.rolls?.[rollKey(k, i)] || i;
      for (const x of [p, raceSwap(c, p)]) if (!ABILITIES[x]?.superTier) out.add(x);
    }
  }
  return out;
}
export function knownAbilities(c) {
  const set = new Set(['attack']), formed = new Set(), jobs = new Set();
  for (const [k, l] of Object.entries(c.classes)) {
    const g = CLASSES[k]?.grants || {};
    for (const [lv, ids] of Object.entries(g)) if (l >= +lv) ids.forEach((i) => { const p = c.rolls?.[rollKey(k, i)] || i; if (!CLASSES[k].racial) { const x = raceSwap(c, p); set.add(x); jobs.add(x); return; } const f = callingSwap(c, p); if (f !== p) formed.add(p); set.add(raceSwap(c, f)); });
  }
  for (const id of c.learned || []) { const x = raceSwap(c, id); set.add(x); jobs.add(x); }
  const grows = OVERHAUL && EVOLVES[guestOf(c)]; // Rimuru: what his body comes to by his whole level (data/guests.js)
  if (grows) for (const [lv, ids] of Object.entries(grows)) if (totalLevel(c) >= +lv) for (const id of ids) { set.add(id); jobs.add(id); }
  for (const id of raceFeatures(c)) set.add(id);
  const wf = formOf(c); // the Dragon Form of a Wyrmling or a True Dragon
  if (wf) set.add(wf);
  const uq = !c.monster && uqId(c.race); // the race's Unique race passive (data/unique.js)
  if (uq) set.add(uq);
  if (!c.monster && c.race === 'fallen_angel' && bardLevels(c) > 0) set.add('fallen_muse'); // a Fallen Angel Bard's Song of the Fall
  if (lineMastered(c, 'vampire')) { set.add('daywalker'); set.add('true_immortality'); } // True Vampire, with the line it needs
  for (const t of c.traits || []) if (ABILITIES['pt_' + t]) set.add('pt_' + t); // personality (data/personality.js)
  // a racial ability in your calling's form replaces the plain one, but not the same skill a job class gives (a
  // Ranger's own Volley stays when a Sky Archer's Volley takes its gun form)
  for (const id of formed) if (!jobs.has(id)) set.delete(id);
  const own = treeTaught(c);
  const known = [...set].filter((id) => ABILITIES[id] && (own.has(id) || tierOk(c, id)));
  // what worn equipment lets you do (data/canon_gear.js grants): the item holds the power, so any tier works,
  // unless its charges are spent
  for (const id of itemGrants(c)) if (!known.includes(id)) known.push(id);
  return known;
}
// Abilities the equipment you wear gives you (an item's grants), while it still has charges to give them.
export function itemGrants(c) {
  const out = [];
  for (const s of SLOTS) {
    const it = ITEMS[c.equip?.[s]];
    if (!it?.grants || (it.grantsFor && !c.classes?.[it.grantsFor]) || (it.charges && chargesLeft(c, c.equip[s]) <= 0)) continue; // (grantsFor: only in the hands of that class)
    for (const id of it.grants) if (ABILITIES[id] && !out.includes(id)) out.push(id);
  }
  return out;
}
// Charges left on an item with a fixed number of uses (Shooting Star's three wishes), kept on the character.
export function chargesLeft(c, id) {
  const it = ITEMS[id];
  if (!it?.charges) return Infinity;
  return Math.max(0, it.charges - (c.spent?.[id] || 0));
}
export function spendCharge(c, id) {
  c.spent ||= {};
  c.spent[id] = (c.spent[id] || 0) + 1;
  return chargesLeft(c, id);
}
// Is c wearing this item (by id), or anything with this flag (avarice, worldItem...)?
export function wears(c, what) {
  return SLOTS.some((s) => { const id = c?.equip?.[s]; return !!id && (id === what || AF.forgeParts(id).plain === what || ITEMS[id]?.[what] === true); }); // a tempered or combined copy is still the piece
}
// White Dragon Bone (data/canon_gear.js): each battle won in it takes a point of Intelligence for good and makes it
// 2 Defence harder for that wearer, up to +16.
export const BONE = { perWin: 2, max: 16, floor: 3 };
export const boneHardness = (c) => Math.min(BONE.max, (c.boneFed || 0) * BONE.perWin);
export function feedBone(c) {
  if (!ITEMS[c.equip?.body]?.boneArmour || boneHardness(c) >= BONE.max || (c.attrs?.int ?? 0) <= BONE.floor) return false;
  c.attrs.int -= 1; c.boneFed = (c.boneFed || 0) + 1;
  return true;
}
// Spells your classes have taught that are beyond the tier your caster level reaches: what each waits for.
export function pendingSpells(c) {
  const out = [], own = treeTaught(c);
  for (const [k, l] of Object.entries(c.classes)) for (const [lv, ids] of Object.entries(CLASSES[k]?.grants || {})) {
    if (l < +lv) continue;
    for (const id0 of ids) {
      const id = slotPick(c, k, id0), a = ABILITIES[id];
      if (!a || own.has(id) || tierOk(c, id) || out.some((p) => p.id === id)) continue;
      const type = SCHOOL_CASTER[a.school] || a.school;
      out.push({ id, cls: k, tier: a.tier, type, need: SPELL_TIER_CASTER_LEVEL[a.tier], have: casterLevels(c)[type] || 0 });
    }
  }
  return out;
}
// Someone who fights by trade: a level in any job that teaches martial arts (what a martial-arts manual needs).
export function fightsByTrade(c) {
  return Object.entries(c.classes || {}).some(([k, l]) => l > 0 && Object.values(CLASSES[k]?.grants || {}).flat().some((id) => ABILITIES[id]?.school === 'martial'));
}
export function passives(c) { return knownAbilities(c).filter((id) => ABILITIES[id].kind === 'passive'); }
export function actives(c) { return knownAbilities(c).filter((id) => ABILITIES[id].kind !== 'passive'); }

function allowedArmor(c) {
  let r = OVERHAUL ? ARMOR_RANK[treeArmor(c)] : ARMOR_RANK.cloth;
  for (const k of Object.keys(c.classes)) { const cl = CLASSES[k]; if (cl?.armor && !cl.tree) r = Math.max(r, ARMOR_RANK[cl.armor]); }
  return r;
}
// Rimuru's rule (the owner: "Sword weapons, when equipped with Rimuru, use the intelligence stat instead of any other
// stat"): in his hands any sword (shortsword, longsword, greatsword, katana) aims and strikes with Intelligence, and he
// is trained with every one of them.
export const swordMind = (c) => Object.keys(c?.classes || {}).some((k) => CLASSES[k]?.tempest);
// (an instrument, a brew and a deck of cards are kinds of their own, by what they are)
const armKindOf = (W) => W.kind || (W.brew ? 'brew' : { Instrument: 'instrument', 'Deck of Cards': 'cards' }[W.name]);
const trainedWith = (c, W) => (OVERHAUL ? W.unarmed || treeWeapons(c).has(armKindOf(W)) || (!hasTree(c) && allowedWeapons(c).has(W.cls)) : allowedWeapons(c).has(W.cls)) || (!!W.sword && swordMind(c));
function allowedWeapons(c) {
  const s = new Set(['simple']);
  for (const k of Object.keys(c.classes)) {
    const w = CLASSES[k]?.weapons;
    if (w === 'martial') { s.add('martial'); }
    if (w === 'monk') s.add('monk');
    if (w === 'gun') { s.add('martial'); s.add('gun'); } // a Gunner is trained in guns and in the usual martial weapons
  }
  if (Object.keys(c.classes).some((k) => CLASSES[k]?.racial && !CLASSES[k]?.caster)) s.add('martial');
  return s;
}
// A crafting skill as it counts at a workbench: each Alchemist level counts as 3 levels of Alchemy.
export const ALCHEMIST_SKILL = 3;
export function craftSkill(c, skill) { return (c.skills?.[skill] || 0) + (skill === 'alchemy' ? ALCHEMIST_SKILL * alchemistLevels(c) : 0); }
// Bare-fist damage grows with monk (and ninja) training.
export function fistDamage(c) {
  const lv = (c.classes.monk || 0) + (c.classes.ninja || 0) + (OVERHAUL ? lineLevels(c, 'jb_martial') : 0);
  return [1 + Math.floor(lv * 0.5), 3 + lv];
}
// An Alchemist holds one of their brews in the weapon hand (data/items.js BREWS) and throws flasks of it
// a thief's kind of training: the locks, pockets and quiet feet of thieves, assassins and ninja (under the class tree, the
// whole of a Thief's line)
export const thiefLevels = (c) => (c?.classes?.thief || 0) + (c?.classes?.assassin || 0) + (c?.classes?.ninja || 0) + (OVERHAUL && c?.classes ? lineLevels(c, 'jb_thief') : 0);
export const alchemistLevels = (c) => (c?.classes?.alchemist || 0) + (OVERHAUL && c?.classes ? lineLevels(c, 'jb_alchemist') : 0);
export const isBrewer = (c) => alchemistLevels(c) > 0;
// A held brew as a weapon: its splash grows with the thrower's Alchemist levels (the flask is the same; the hand
// that mixed it is surer). brewFx: what else it does when it lands (combat.js brewSplash).
export function brewWeapon(c, it) {
  const b = it.brew, L = alchemistLevels(c);
  return {
    id: it.id, name: it.name, kind: 'brew', weapon: { ...BREW_W, dtype: b.dtype }, dmg: [b.dmg[0] + Math.floor(L / 3), b.dmg[1] + Math.floor(L / 2)],
    onHits: b.onHits || null, matk: 0, vis: { weapon: 'flask', metal: b.col }, brewFx: { mend: b.mend ? Math.round(b.mend[0] + b.mend[1] * L) : 0, mana: b.mana ? Math.round(b.mana[0] + b.mana[1] * L) : 0, vigor: b.vigor ? Math.round(b.vigor[0] + b.vigor[1] * L) : 0, cleanse: !!b.cleanse, col: b.col },
  };
}
export function weaponOf(c) {
  const it = ITEMS[c.equip.main];
  if (it?.brew && isBrewer(c) && !bardRefuses(c, it)) return brewWeapon(c, it);
  if (it?.type === 'weapon' && !bardRefuses(c, it)) {
    // hand wraps and knuckles add to the fist rather than replace it, so they never fall behind a monk's own training
    if (it.weapon?.unarmed) { const f = fistDamage(c); return { ...it, dmg: [f[0] + it.dmg[0], f[1] + it.dmg[1]], fist: f, bonus: it.dmg }; }
    if (it.grow?.dmg) { const g = grown(it, 'dmg', totalLevel(c)); return { ...it, dmg: [it.dmg[0] + g, it.dmg[1] + g] }; } // a signature weapon, grown with her
    return it;
  }
  if (RACES[c.race]?.natural) {
    // a dragon's (or a magical beast's) own claws and teeth: they grow with its level, and monk training adds to them
    // as it does to a fist
    const f = fistDamage(c), L = totalLevel(c), d = [f[0] + 3 + Math.floor(L * 0.3), f[1] + 6 + Math.floor(L * 0.6)], nat = RACES[c.race].natural;
    return { id: null, name: typeof nat === 'string' ? nat : 'Claws and teeth', weapon: { ...WEAPONS.wraps, unarmed: true, vis: 'none' }, dmg: d, dtype: 'slash', matk: 0, fist: d, natural: true };
  }
  return { id: null, name: 'Unarmed', weapon: { ...WEAPONS.wraps, unarmed: true, vis: 'none' }, dmg: fistDamage(c), dtype: 'blunt', matk: 0, fist: fistDamage(c) };
}
// Two weapons at once (Two-Weapon Fighting, data/abilities.js): what a weapon is to the hands. A one-handed melee
// weapon pairs with another; a pistol or revolver pairs with either. Two-handed weapons, bows, wands and hand wraps never go in
// the off hand.
const handKind = (W) => (!W || W.two || W.unarmed || W.magic ? null : W.both && W.thrown && W.vis !== 'kunai' ? 'melee' : W.ranged ? (W.gun ? 'pistol' : W.thrown ? 'thrown' : null) : 'melee');
export const canDualWield = (c) => passives(c).some((id) => ABILITIES[id]?.mods?.twoWeapon);
// Why the weapon id cannot go in c's off hand beside the main-hand weapon (or null if it can)
export function offHandProblem(c, id, mainId = c.equip.main) {
  const it = ITEMS[id];
  if (it?.type !== 'weapon') return null;
  if (!canDualWield(c)) return 'Only someone trained in Two-Weapon Fighting can hold a weapon in the off hand';
  const k = handKind(it.weapon);
  if (!k) return it.weapon.two ? 'It needs both hands' : 'It cannot be held in the off hand';
  const m = ITEMS[mainId];
  if (m?.type !== 'weapon' || m.weapon.unarmed) return 'Hold a weapon in your main hand first';
  if (handKind(m.weapon) !== k) return k === 'pistol' ? 'A second handgun needs a pistol or revolver in the main hand' : k === 'thrown' ? 'A second throwing weapon needs a shuriken or kunai in the main hand' : 'Your main-hand weapon must be a one-handed melee weapon';
  return null;
}
// The weapon in the off hand that is in use (none if it is a shield, or no longer fits beside the main hand)
export const offWeaponOf = (c) => { const it = ITEMS[c.equip.off]; return it?.type === 'weapon' && !offHandProblem(c, c.equip.off) ? it : null; };

// Conditions a passive can need (ABILITIES[id].mods.when). Each returns null when met, or why it is not.
export const PASSIVE_WHEN = {
  unarmoured: { text: 'nothing heavier than cloth in the body slot', test: (k) => (k.unarmored ? null : `you are wearing ${k.body?.name || 'body armour'} (${k.body?.wc || 'armour'})`) },
  light: { text: 'light armour or none', test: (k) => (k.worn <= ARMOR_RANK.light ? null : `${k.heaviest?.name || 'your armour'} is heavier than light armour`) },
  melee: { text: 'a melee weapon or bare hands', test: (k) => (k.ranged && !k.both ? 'you are holding a ranged weapon' : null) },
  ranged: { text: 'a ranged weapon in hand', test: (k) => (k.ranged ? null : 'you are not holding a bow or other ranged weapon') },
  armoured: { text: 'medium or heavy armour', test: (k) => (k.worn >= ARMOR_RANK.medium ? null : `${k.heaviest?.name || 'what you wear'} is lighter than medium armour`) },
  sword: { text: 'a sword in hand', test: (k) => (k.sword ? null : 'you are not holding a sword') },
  gun: { text: 'a gun in hand', test: (k) => (k.gun ? null : 'you are not holding a gun') },
  shield: { text: 'a shield', test: (k) => (k.shield ? null : 'you are not carrying a shield') },
  unarmed: { text: 'bare fists (wraps and knuckles count)', test: (k) => (k.unarmed ? null : `you are holding ${k.weaponName || 'a weapon'}`) },
  thrown: { text: 'a shuriken or kunai in hand', test: (k) => (k.thrown ? null : 'you are not holding a shuriken or kunai') },
  knife: { text: 'a dagger or kunai in hand', test: (k) => (k.knife ? null : 'you are not holding a dagger or kunai') },
  whip: { text: 'a whip in hand', test: (k) => (k.whip ? null : 'you are not holding a whip') },
  // the class tree's
  axe: { text: 'an axe in hand', test: (k) => (/axe$/.test(k.kind || '') ? null : 'you are not holding an axe') },
  pole: { text: 'a spear, halberd or javelin in hand', test: (k) => (['spear', 'halberd', 'javelin'].includes(k.kind) ? null : 'you are not holding a spear, halberd or javelin') },
  bow: { text: 'a bow in hand', test: (k) => (/bow$/.test(k.kind || '') ? null : 'you are not holding a bow') },
  two: { text: 'a two-handed weapon', test: (k) => (k.two ? null : 'you are not holding a two-handed weapon') },
  dual: { text: 'a weapon in each hand', test: (k) => (k.dual ? null : 'you have no weapon in your off hand') },
  rapier: { text: 'a rapier in hand', test: (k) => (k.kind === 'rapier' ? null : 'you are not holding a rapier') },
  scythe: { text: 'a scythe in hand', test: (k) => (k.kind === 'scythe' ? null : 'you are not holding a scythe') },
  hammer: { text: 'a warhammer, mace or club in hand', test: (k) => (['warhammer', 'mace', 'club'].includes(k.kind) ? null : 'you are not holding a warhammer, mace or club') },
  fans: { text: 'war fans in hand', test: (k) => (k.kind === 'fans' ? null : 'you are not holding war fans') },
  staff: { text: 'a staff, wand, scepter, orb or grimoire in hand', test: (k) => (['staff', 'wand', 'scepter', 'orb', 'grimoire'].includes(k.kind) ? null : 'you are not holding a staff, wand, scepter, orb or grimoire') },
  katana: { text: 'a katana in hand', test: (k) => (k.kind === 'katana' ? null : 'you are not holding a katana') },
  // a Spiritualist's: they work in battle while a prayer or chant is gathering (rpg/worship.js reads derived().wor)
  worship: { text: 'while you pray or chant', test: () => 'only while a prayer or chant of yours is gathering, in battle' },
};
// What each passive is doing right now. derived() applies exactly these mods, so the sheet can never disagree with battle.
export function passiveStates(c, k, without) {
  const A = k.A, L = k.L;
  return passives(c).filter((id) => id !== without).map((id) => {
    const ab = ABILITIES[id], m = ab.mods || {};
    const why = m.when && PASSIVE_WHEN[m.when] ? PASSIVE_WHEN[m.when].test(k) : null;
    const mods = { ...m };
    if (m.unarmoredDef) mods.def = (mods.def || 0) + Math.max(0, mod(A.dex)) + (OVERHAUL && hasTree(c) ? Math.floor(lineLevels(c, 'jb_martial') / 2) : Math.floor(L / 3)); // (under the class tree, by the levels in that job's own line)
    // trained footwork and timing, not magic
    return { id, name: ab.name, active: !why, why, when: m.when ? PASSIVE_WHEN[m.when]?.text : null, mods };
  });
}

// Full derived stats. ctx: {sun: bool (outdoors in daylight), without: a passive id to leave out (for the sheet's breakdown)}
// A signature piece that grows with its wearer (it.grow: so much a level, data/items.js tt_deck and the like)
export const grown = (it, k, L) => (it?.grow?.[k] ? Math.floor(it.grow[k] * L) : 0);
// levels in Trap Trick's own classes (data/trick.js)
// (under the class tree, whatever else she learns goes into the cards too: all her levels count, once she has one of hers)
export const trickLevels = (c) => { const n = Object.entries(c?.classes || {}).reduce((s, [k, l]) => s + (CLASSES[k]?.trick ? l : 0), 0); return OVERHAUL && n && guestOf(c) === 'trap_trick' ? totalLevel(c) : n; };
// What a healing skill draws on outside a fight, as rpg/combat.js spellPower has it in one (d: derived).
export function healPower(d, A) {
  if (A.school === 'trick') return d.tatk || 0;
  if (A.school === 'worship') return d.worship || 0;
  if (A.best) return Math.max(d.matk || 0, d.natk || 0, d.heal || 0, d.pres || 0, d.patk || 0);
  if (!A.kit || A.stat === 'heal' || A.school === 'divine') return d.heal || 0; // (the old healers' all drew on Healing power)
  if (A.school === 'nature' || A.school === 'spirit') return d.natk ?? d.matk ?? 0;
  if (A.school === 'song') return d.pres ?? d.matk ?? 0;
  return d.matk || 0;
}
// What attribute points do for harm (#402; the owner's rule: "make main stats give more damage"): every point someone has
// spent on the attribute a blow or a spell works with makes all the harm they do with it TRAIN stronger, on top of what
// the attribute itself gives. A point of Constitution is worth its owner's level in HP every other point, so without
// this it was the best place for everyone's points. Only points spent count: not what they began with (c.born), what
// their classes grow in them, or their gear. Harm only: mending, MP and the odds of a debuff are as they were.
export const TRAIN = { str: 0.03, dex: 0.02, int: 0.03, wis: 0.03, cha: 0.03 };
export function pointsIn(c) {
  const b = c.born || c.baseAttrs || guessBorn(c);
  return Object.fromEntries(ATTRS.map((a) => [a, Math.max(0, (c.attrs[a] || 0) - (b[a] ?? c.attrs[a] ?? 0))]));
}
export function derived(c, ctx = {}) {
  const race = RACES[c.race] || RACES.human;
  const A = effAttrs(c);
  const L = Math.max(1, totalLevel(c));
  let bab = 0, hpCls = 0, mpCls = 0, spCls = 0;
  for (const [k, l] of Object.entries(c.classes)) {
    const cl = CLASSES[k]; if (!cl) continue;
    bab += (cl.bab ?? 0.4) * l; hpCls += (cl.hp || 6) * l; mpCls += (cl.mp || 0) * l; spCls += (cl.sp ?? 1) * l;
  }
  // a Bard is held to a Bard's gear (bardOnly): anything else still on them (an older save) gives nothing
  const items = [];
  for (const s of SLOTS) { const it = ITEMS[c.equip[s]]; if (it && !bardRefuses(c, it)) items.push(it); }
  const sum = (k) => items.reduce((s, it) => s + (typeof it[k] === 'number' ? it[k] : 0) + grown(it, k, L), 0);
  const cast = casterLevels(c);
  const anyCaster = cast.arcane + cast.divine + cast.nature > 0 || mpCls > 0;
  // Each tradition draws on its own attribute: arcane magic on Intelligence, divine and nature magic on Wisdom.
  // MP comes from the attribute of the magic you actually cast (the better one if you cast both); a class with
  // MP but no casting of its own (a vampire's gaze, a ninja's tricks) uses the better of the two.
  const castMods = [cast.arcane > 0 && mod(A.int), cast.divine + cast.nature > 0 && mod(A.wis)].filter((x) => x !== false);
  const castMod = castMods.length ? Math.max(...castMods) : Math.max(mod(A.int), mod(A.wis));
  const w = weaponOf(c);
  const W = w.weapon;
  const finesse = W.finesse || W.unarmed;
  // a wand's bolt is magic: it aims and wounds with the caster's attribute, not a steady hand
  // an Alchemist's thrown brew is chemistry: Intelligence aims it and decides how hard it bites
  // an instrument, a Bard's weapon (data/gear.js), strikes with Charisma (owner's rule); Dexterity still aims it
  // a staff strikes with Intelligence, whoever holds it (owner's rule); Dexterity still aims it
  const mindBlade = !!W.sword && swordMind(c); // a sword in Rimuru's hands: Intelligence aims it and decides how hard it bites
  // under the class tree every kind says what its damage uses (data/items.js WEAPON_STATS), and a job may swing a kind
  // with its own attribute instead (rpg/tree.js handStat)
  const pts = pointsIn(c), betterOf = (a, b) => mod(A[a]) - mod(A[b]) || pts[a] - pts[b];
  // (a monster in your service strikes with its own body: by its Strength or its Dexterity, whichever is the higher)
  const hands = c.monster && W.unarmed ? (betterOf('str', 'dex') > 0 ? 'str' : 'dex') : OVERHAUL ? handStat(c, W.kind) : null;
  const kindMod = (X, k) => (hands && X === W ? mod(A[hands]) : k ? mod(A[k]) : X.stat ? X.stat.reduce((n, a) => n + mod(A[a]), 0) / X.stat.length : null);
  // which attributes those are, for what the points spent on them add (TRAIN)
  const trainFor = (as) => as.reduce((n, a) => n + pts[a] * (TRAIN[a] || 0), 0);
  const castAttr = cast.arcane > 0 && (cast.divine + cast.nature <= 0 || mod(A.int) >= mod(A.wis)) ? 'int' : cast.divine + cast.nature > 0 || mod(A.wis) > mod(A.int) ? 'wis' : 'int';
  const strDex = mod(A.dex) > mod(A.str) ? 'dex' : 'str';
  const hitAttrs = mindBlade ? ['int'] : w.instrument ? ['cha'] : W.stat ? (hands ? [hands] : W.stat) : W.brew || w.kind === 'staff' ? ['int'] : W.magic ? [castAttr] : W.ranged ? ['dex'] : finesse ? [strDex] : ['str'];
  const statMod = mindBlade ? mod(A.int) : w.instrument ? mod(A.cha) : W.stat ? kindMod(W) : w.instrument ? mod(A.cha) : W.brew || w.kind === 'staff' ? mod(A.int) : W.magic ? castMod : W.ranged ? mod(A.dex) : finesse ? Math.max(mod(A.str), mod(A.dex)) : mod(A.str);

  // Armour proficiency
  const allowed = allowedArmor(c);
  let worn = ARMOR_RANK.cloth, heaviest = null;
  for (const it of items) if (it.wc && ARMOR_RANK[it.wc] >= worn) { worn = ARMOR_RANK[it.wc]; heaviest = it; }
  const over = Math.max(0, worn - allowed);
  const prof = trainedWith(c, W) || W.unarmed || hasTalent(c, 'affinity'); // Item Affinity (Born Talent): any weapon
  const bodyItem = ITEMS[c.equip.body];
  const unarmored = !bodyItem || bodyItem.wc === 'cloth';

  // Passives (some only work under a condition: see PASSIVE_WHEN)
  const offIt = ITEMS[c.equip.off];
  const pstate = passiveStates(c, { A, L, unarmored, body: bodyItem, worn, heaviest, ranged: !!W.ranged, both: !!W.both, kind: W.unarmed ? 'fist' : w.kind || W.kind, two: !!W.two, dual: !!offWeaponOf(c), sword: !!W.sword, gun: !!W.gun, shield: offIt?.type === 'shield', unarmed: !!W.unarmed, thrown: !!W.thrown, knife: w.kind === 'dagger' || w.kind === 'kunai', whip: w.kind === 'whip', weaponName: w.name }, ctx.without);
  // the passives that are switched on, and the enchantments of what is worn (an item's mods work like a passive's)
  const on = [...pstate.filter((p) => p.active).map((p) => p.mods), ...items.filter((it) => it.mods).map((it) => it.mods), ...uniqueMods(c, purse()), ...(OVERHAUL ? suitMods(c, !!W.unarmed, L) : [])]; // a race passive's: Born Talent, Ore-Fed Fur, Dragon's Hoard
  const P = (k) => on.reduce((s, m) => s + (typeof m[k] === 'number' ? m[k] : 0), 0);
  const trained = P('armorPenalty') < 0 ? 0.5 : 1;
  const heavyPen = (worn >= ARMOR_RANK.heavy ? 6 : worn >= ARMOR_RANK.medium ? 3 : 0) * trained;

  let maxHp = Math.round(((12 + A.con) + hpCls + mod(A.con) * L) * (1 + (race.hpPct || 0) + sum('hpPct') + P('hpPct')));
  let maxMp = Math.max(0, Math.round((mpCls + (anyCaster ? 6 + Math.max(0, castMod) * (2 + L * 0.4) : 0) + sum('mp')) * (1 + P('mpPct'))) - (c.mpReserve || 0)); // mana bound into lasting summons
  let maxSp = Math.round(10 + spCls + Math.max(0, mod(A.con)) * 2 + Math.max(0, mod(A.dex)) + L * 0.5);
  let def = sum('def') + (race.def || 0) + P('def') + Math.max(0, mod(A.con)) * 0.5 + L * 0.25;
  if (bodyItem?.boneArmour) def += boneHardness(c); // White Dragon Bone: as hard as the mind it has eaten
  const mdef = 1 + Math.max(0, mod(A.wis)) + L * 0.5 + sum('mdef') + P('mdef');
  let acc = 75 + (mindBlade || W.brew ? mod(A.int) : hands ? mod(A[hands]) : W.magic ? (W.stat ? statMod : castMod) : mod(A.dex)) * 2 + bab * 0.8 + (race.acc || 0) + sum('acc') + P('acc') - (prof ? 0 : 15) - over * 6 + (W.acc || 0);
  let eva = 5 + mod(A.dex) * 2 + (race.eva || 0) + (ctx.forest ? race.forestEva || 0 : 0) + sum('eva') + P('eva') - over * 8 - heavyPen;
  // a night owl (personality) is sharp after dark and dull by day; ctx.night is only known in battle
  if (P('nightOwl') && ctx.night != null) { if (ctx.night) { acc += 10; eva += 10; } else acc -= 5; }
  // (both arms behind a two-handed melee weapon: what the attribute and the classes add counts twice, data/twohands.js)
  const arms = bothArms(W, !!w.instrument) ? 2 : 1;
  const atkFlat = (statMod + bab * 0.5) * arms + P('atkFlat');
  let atkPct = P('atkPct');
  // Spell power (arcane and necromantic spells): Intelligence. Nature power (druid spells): Wisdom.
  // Healing power (heals and divine spells): Wisdom. Item spell power (staffs, wands) adds to both kinds of spell.
  const chan = 1 + (W.heft?.channel || 0); // a staff's (data/twohands.js)
  const matk = (2 + mod(A.int) * 1.5 + cast.arcane * 0.8 + sum('matk')) * (1 + P('matkPct')) * chan;
  const natk = (2 + mod(A.wis) * 1.5 + cast.nature * 0.8 + sum('matk')) * (1 + P('natkPct')) * chan;
  const heal = (2 + Math.max(0, mod(A.wis)) * 1.5 + cast.divine * 0.8 + cast.nature * 0.5 + sum('heal')) * (1 + P('healPct')) * chan;
  // Trick power (Trap Trick's card magic, data/trick.js): Intelligence and Dexterity the same, her trick levels, her
  // gear's; 0 for anyone with no trick levels
  const trickL = trickLevels(c);
  const tatk = trickL ? (2 + (mod(A.int) + mod(A.dex)) * 0.75 + trickL * 0.8 + sum('tatk')) * (1 + P('tatkPct')) : 0;
  // What weapon and body techniques put statuses on a foe with (stuns, roots, poisons): the attribute of the
  // weapon in hand. Presence (Charisma) drives taunts, terror and charm. Fortitude (Constitution) resists the
  // bodily ones, as magic defence (Wisdom) resists spells and the mind-affecting ones.
  const patk = 2 + statMod * 1.5 + bab * 0.8;
  // a bard's levels train the voice: Presence is also what their songs work with
  const pres = (2 + mod(A.cha) * 1.5 + L * 0.4 + bardLevels(c) * 0.8 + sum('pres')) * (1 + P('presPct'));
  // a Spiritualist's prayers and chants (data/spiritualist.js): part of Healing power and part of Presence
  const worship = c.classes?.spiritualist || c.classes?.ja_spiritualist ? worshipOf(heal, pres) : 0;
  // the passives that work only while a prayer or chant gathers: summed for battle (rpg/worship.js)
  const wor = {};
  for (const p of pstate) if (p.mods.when === 'worship') for (const [k, v] of Object.entries(p.mods.wor || {})) wor[k] = (wor[k] || 0) + v;
  const fort = 1 + Math.max(0, mod(A.con)) + L * 0.5 + P('fort');
  const crit = 5 + (W.crit || 0) + Math.max(0, mod(A.dex)) * 0.5 + sum('crit') + P('crit');
  const critMult = (W.critMult || 1.5) + (race.critDmg || 0) + P('critDmg');
  const move = 4 + (race.move || 0) + P('move') - (over >= 2 ? 1 : 0);
  const speed = 10 + mod(A.dex) * 1.5 + L * 0.3 + P('speed');
  const range = (W.range || 1) + (W.ranged ? P('range') : 0);
  const resist = { ...(race.resist || {}) };
  // A ward softens what hurts you; it never turns what heals you into harm (negative energy mends the undead, and a
  // Shaman's Spirit Ward or a Necroplasmic Mantle on a Death Knight must not take that away).
  const ward = (k, v, next) => { resist[k] = (resist[k] ?? 1) < 0 && v >= 0 ? resist[k] : next; };
  for (const m of on) if (m.resist) for (const [k, v] of Object.entries(m.resist)) ward(k, v, (resist[k] ?? 1) * v);
  // (of two wards against one thing the better counts: a piece that takes a quarter off never undoes a half you had already)
  for (const it of items) if (it.resist) for (const [k, v] of Object.entries(it.resist)) ward(k, v, v <= 1 ? Math.min(v, resist[k] ?? 1) : v);
  const immune = new Set(race.immune || []);
  for (const m of on) if (m.immune) m.immune.forEach((x) => immune.add(x));
  if (resist.mental === 0) { immune.add('charm'); immune.add('fear'); immune.add('sleep'); }
  // Vampires are weakened in sunlight unless hooded.
  let sunWeak = false;
  if (race.sunWeak && ctx.sun && !P('sunproof')) { // (Daywalker: the sun no longer touches a vampire who has mastered the line)
    const head = ITEMS[c.equip.head];
    if (!(head && (head.disguise || 0) > 0)) { sunWeak = true; def *= 0.85; } // and 15% less damage (the battle's Sunlight status; hitDamage for the sheet)
  }
  if (c.injured > 0) { maxHp = Math.round(maxHp * 0.8); acc -= 5; }
  // racial class features: extra damage of one kind, extra against some foes, battle traits
  const dmgTypePct = {}, bane = {}, traits = [];
  for (const m of on) {
    for (const [k, v] of Object.entries(m.dmgType || {})) dmgTypePct[k] = (dmgTypePct[k] || 0) + v;
    for (const [k, v] of Object.entries(m.bane || {})) bane[k] = (bane[k] || 0) + v;
    for (const t of m.traits || []) traits.push(t);
  }
  // copies of each battle trait (rpg/traits.js traitCounts): each Slippery past the first is a step more a turn
  const traitN = traitCounts(charTraits(c.classes), traits);
  const slipMove = Math.max(0, (traitN.slippery || 0) - 1);
  const castFail = over * 0.15 * Math.max(0, 1 + P('castFailPct'));
  // the off-hand weapon (Two-Weapon Fighting): its own dice, critical chance and damage type; half the damage bonus and
  // −10 Accuracy, or all of the bonus and no penalty with Two-Weapon Mastery
  let offhand = null;
  const offW = offWeaponOf(c);
  if (offW) {
    const OW = offW.weapon, master = P('twoWeapon') >= 2, oProf = trainedWith(c, OW);
    const oHands = OVERHAUL ? handStat(c, OW.kind) : null;
    const oStat = OW.sword && swordMind(c) ? mod(A.int) : OW.stat ? kindMod(OW, oHands) : OW.ranged ? mod(A.dex) : OW.finesse ? Math.max(mod(A.str), mod(A.dex)) : mod(A.str);
    offhand = {
      id: offW.id, name: offW.name, dmg: offW.dmg, dtype: OW.dtype || 'blunt', vis: OW.vis,
      acc: acc - (W.acc || 0) + (OW.acc || 0) + (prof ? 0 : 15) - (oProf ? 0 : 15) - (master ? 0 : 10),
      atkFlat: (oStat + bab * 0.5 + P('atkFlat')) * (master ? 1 : 0.5),
      crit: crit - (W.crit || 0) + (OW.crit || 0), critMult: (OW.critMult || 1.5) + (race.critDmg || 0),
      range: (OW.range || 1) + (OW.ranged ? P('range') : 0), ranged: !!OW.ranged, both: !!OW.both, gun: !!OW.gun, shot: OW.shot || null, pierce: OW.pierce || 0,
      extra: offW.extra || null, onHit: offW.onHit || null, onHits: AF.onHitsOf(offW), prof: oProf, master,
      train: trainFor(OW.sword && swordMind(c) ? ['int'] : OW.stat ? (oHands ? [oHands] : OW.stat) : OW.ranged ? ['dex'] : OW.finesse ? [strDex] : ['str']),
      saviorK: offW.savior ? saviorMul(c) : 1, // World Savior in the off hand: what it has grown to (hitDamage)
    };
  }
  if (c.asIs && MONSTERS[c.monster]) { const st = monsterStats(c.monster, c.asIs.lvl); maxHp = st.hp; maxMp = st.mp; maxSp = st.sp; }
  const train = { hit: trainFor(hitAttrs), matk: trainFor(['int']), natk: trainFor(['wis']), heal: trainFor(['wis']), pres: trainFor(['cha']), worship: trainFor(['wis', 'cha']), tatk: trainFor(['int', 'dex']) };
  return {
    train, pts, hitAttrs, L, A, bab, maxHp, maxMp, maxSp, def: Math.max(0, def), mdef, acc, eva, crit, critMult, move: clamp(move, 2, 8) + slipMove, slipMove, speed,
    weapon: w, dmg: w.dmg, dtype: W.dtype === 'arcane' ? 'arcane' : (w.weapon.dtype || 'blunt'), range, minRange: W.minRange || 0, ranged: !!W.ranged, both: !!W.both, gun: !!W.gun, shot: W.shot || null, heft: W.heft || null, pierce: W.pierce || 0, // (shot: how a gun fires, data/guns.js; heft: what a two-handed weapon does besides, data/twohands.js)
    atkFlat, atkPct, matk, natk, heal, patk, pres, worship, tatk, wor, fort, resist, immune: [...immune], prof, armorOver: over, spellFail: castFail, worn, allowed,
    dmgTypePct, bane, traits, traitN, sneakDmg: race.sneakDmg || 0, regen: (race.regen || 0) + P('regen'), mpRegen: P('mpRegen'), drain: (race.drain || 0) + P('drain'), counter: P('counter'), killHeal: P('killHeal'), undying: (race.undying ? 1 : 0) + P('undying'), immortal: P('immortal') > 0 ? 1 : 0, avenge: P('avenge'), foodPct: P('foodPct'), panic: P('panic'), endless: P('endless'), extra: w.extra || null, onHit: w.onHit || null, onHits: AF.onHitsOf(w), brew: w.brewFx || null,
    ignoreDef: Math.min(0.9, P('ignoreDef')), thrall: P('thrall') > 0, worldItem: items.some((it) => it.worldItem),
    saviorK: ITEMS[c.equip?.main]?.savior ? saviorMul(c) : 1, // World Savior in the main hand: what it has grown to (hitDamage)
    nullify: P('nullify'), spellImmune: P('spellImmune'), standoff: P('standoff'), flying: !!race.flying, undead: !!race.undead, sunWeak, shield: !!ITEMS[c.equip.off] && ITEMS[c.equip.off].type === 'shield',
    castFail, cast, passives: pstate, offhand, art: artsOf(on),
  };
}

// Damage per hit as the sheet shows it: weapon dice plus flat bonuses, times % bonuses. grown: with World Savior's
// growth too (data/canon_items.js saviorMul), which multiplies the whole blow in battle (combat.js strikeRoll), for
// the sheets and previews that show what a blow really does.
export function hitDamage(d, grown = false) {
  const k = (1 + (d.atkPct || 0) - (d.sunWeak ? 0.15 : 0)) * (1 + (d.train?.hit || 0)) * (grown ? d.saviorK || 1 : 1);
  return [Math.max(1, Math.round((d.dmg[0] + d.atkFlat) * k)), Math.max(1, Math.round((d.dmg[1] + d.atkFlat) * k))];
}
// The off-hand weapon's blow as the sheet shows it (null with no weapon in the off hand)
export function offHit(d, grown = false) {
  const o = d.offhand;
  return o ? { name: o.name, dmg: hitDamage({ ...d, dmg: o.dmg, atkFlat: o.atkFlat, saviorK: o.saviorK, train: { hit: o.train } }, grown), dtype: o.dtype, acc: o.acc, crit: o.crit, grownK: grown ? o.saviorK || 1 : 1 } : null;
}
// The stats the character sheet lists, with how to show a change in each.
export const SHEET_STATS = [
  ['maxHp', 'Max HP'], ['maxMp', 'Max MP'], ['maxSp', 'Max SP'], ['def', 'Defence'], ['mdef', 'Magic defence'], ['acc', 'Accuracy'], ['eva', 'Evasion'],
  ['crit', 'Critical chance', '%'], ['move', 'Move'], ['range', 'Range'], ['hit', 'Damage per hit'], ['matk', 'Spell power'], ['natk', 'Nature power'], ['heal', 'Healing power'],
  ['pres', 'Presence'], ['worship', 'Worship power'], ['tatk', 'Trick power'], ['fort', 'Fortitude'], ['regen', 'Regeneration', '% HP/turn', 100], ['mpRegen', 'MP regeneration', '% MP/turn', 100], ['counter', 'Counter chance', '%', 100], ['killHeal', 'Heal on kill', '% HP', 100],
  ['drain', 'Life drain', '%', 100], ['castFail', 'Spell failure in armour', '%', 100],
];
const PCT_SHOWN = { tatkPct: ['tatk', 'Trick power'], presPct: ['pres', 'Presence'], matkPct: ['matk', 'Spell power'], natkPct: ['natk', 'Nature power'], healPct: ['heal', 'Healing power'], mpPct: ['maxMp', 'Max MP'], hpPct: ['maxHp', 'Max HP'], atkPct: ['hit', 'Damage per hit'] };
const sheetVal = (d, k) => (k === 'hit' ? hitDamage(d)[1] : Math.round((d[k] || 0) * 100) / 100);
// For each passive: whether it is on, why not, and exactly how much it changes each stat right now
// (worked out by recomputing the character without it, so conditional and scaling passives are exact).
export function passiveBreakdown(c, ctx = {}) {
  const d = derived(c, ctx);
  return d.passives.map((p) => {
    const out = { ...p, diffs: [], resist: [], immune: [] };
    if (!p.active) return out;
    const w = derived(c, { ...ctx, without: p.id });
    for (const [k, label, unit, scale] of SHEET_STATS) {
      const a = sheetVal(d, k), b = sheetVal(w, k);
      const v = Math.round((a - b) * (scale || 1) * 10) / 10;
      const shown = scale ? v : Math.round(a) - Math.round(b);
      if (Math.abs(shown) >= 0.1) out.diffs.push({ k, label, v: shown, unit: unit || '' });
    }
    // a percentage too small to move the rounded number yet (early levels) is still shown as what it is
    for (const [mk, [k, label]] of Object.entries(PCT_SHOWN)) if (p.mods[mk] && !out.diffs.some((x) => x.k === k)) out.resist.push(`${label} ${p.mods[mk] > 0 ? '+' : ''}${Math.round(p.mods[mk] * 100)}%`);
    for (const [k, v] of Object.entries(p.mods.resist || {})) out.resist.push(`${k} damage −${Math.round((1 - v) * 100)}%`);
    for (const [k, v] of Object.entries(p.mods.dmgType || {})) out.resist.push(`${k} damage dealt +${Math.round(v * 100)}%`);
    for (const [k, v] of Object.entries(p.mods.bane || {})) out.resist.push(`+${Math.round(v * 100)}% weapon damage vs ${k}`);
    for (const t of p.mods.traits || []) out.resist.push(`battle trait: ${TRAITS[t]?.name || t}`);
    out.immune = p.mods.immune || [];
    return out;
  });
}
// "Defence +3, Move +1" for a passive's current effect.
export function passiveEffectText(b) {
  const parts = b.diffs.map((x) => `${x.label} ${x.v > 0 ? '+' : ''}${x.v}${x.unit}`);
  parts.push(...b.resist, ...b.immune.map((x) => `immune to ${x}`));
  for (const a of ['str', 'dex', 'con', 'int', 'wis', 'cha']) if (b.mods[a]) parts.push(`${ATTR_NAMES[a]} ${b.mods[a] > 0 ? '+' : ''}${b.mods[a]}`);
  return parts.join(', ');
}

export function restore(c) { const d = derived(c); c.hp = d.maxHp; c.mp = d.maxMp; c.sp = d.maxSp; }
// At their best: no wound, and full HP, MP and SP (the wound first: it lowers max HP).
export function freshen(c) { c.injured = 0; restore(c); return c; }
// (owner's rule) The arenas are apart from the world: everyone goes into an arena's fight fresh, and what they were
// before it is what they are after it. fn is run with each of them fresh, and then they are put back as they were.
export function whileFresh(chars, fn) {
  const was = [...new Set(chars)].map((c) => [c, c.hp, c.mp, c.sp, c.injured]);
  try { for (const [c] of was) freshen(c); return fn(); } finally {
    for (const [c, hp, mp, sp, injured] of was) Object.assign(c, { hp, mp, sp, injured });
  }
}
// A class whose growth per level changed after people had levels in it (v: the change's number): a character made
// before it (c.gv below v) gets the difference for the levels it already had, once (game.js loadState, and before
// its next class level), so its old levels count the same as new ones. The Bard's 3 MP a level became Dexterity:
// its songs cost no MP (data/classes.js), so the pool went to the hands that play them.
export const GROWTH_FIXES = [{ v: 1, cls: 'bard', attr: 'dex', was: 0.25 }];
export const GROWTH_V = Math.max(0, ...GROWTH_FIXES.map((f) => f.v));
export function upgradeGrowth(c) {
  if (!c?.classes || !c.grow || (c.gv || 0) >= GROWTH_V) return 0;
  let n = 0;
  for (const f of GROWTH_FIXES) {
    const lv = f.v > (c.gv || 0) ? c.classes[f.cls] || 0 : 0;
    const d = ((CLASSES[f.cls]?.growth?.[f.attr] || 0) - f.was) * lv;
    if (d) { c.grow[f.attr] = (c.grow[f.attr] || 0) + d; n += d; }
  }
  c.gv = GROWTH_V;
  return n;
}
// The Bard's rule came in (owner's request): every Bard level anyone had goes back to be chosen again, once (c.bv),
// growth, rolled skills and all, and so do levels in a class made for one character (data/classes.js only:
// Frieren's studies) held by anyone else. A Spiritualist (who gives every level to the Spiritualist) may still take
// the Bard levels handed back (c.bardOwed). Returns null if nothing was due, else { bard, other, codex }: the Bard
// levels and other levels handed back, and codex: c also had job levels besides Bard (a Codex of Unmaking is owed).
export const BARD_V = 1;
export function upgradeBard(c) {
  if (!c?.classes || (c.bv || 0) >= BARD_V) return null;
  c.bv = BARD_V;
  const hadBard = (c.classes.bard || 0) > 0;
  const codex = hadBard && Object.keys(c.classes).some((k) => k !== 'bard' && c.classes[k] > 0 && !CLASSES[k]?.racial);
  const owed = Object.keys(c.classes).filter((k) => c.classes[k] > 0 && (k === 'bard' || (CLASSES[k]?.only && CLASSES[k].only !== whoIs(c))));
  if (!owed.length) return null;
  payAttrPoints(c);
  const b = derived(c), part = (v, m) => (m > 0 ? clamp(v / m, 0, 1) : 1);
  const fr = { hp: part(c.hp, b.maxHp), mp: part(c.mp, b.maxMp), sp: part(c.sp, b.maxSp) };
  c.peak = Math.max(c.peak || 0, totalLevel(c));
  const out = { bard: 0, other: 0, codex };
  for (const id of owed) {
    const lv = c.classes[id];
    for (const [a, g] of Object.entries(growthOf(CLASSES[id], c))) c.grow[a] = (c.grow[a] || 0) - g * lv;
    delete c.classes[id];
    for (const k of Object.keys(c.rolls || {})) if (k.startsWith(`${id}:`)) delete c.rolls[k];
    for (const k of Object.keys(c.picked || {})) if (k.startsWith(`${id}:`)) delete c.picked[k];
    c.pendingLevels = (c.pendingLevels || 0) + lv;
    if (id === 'bard') { out.bard = lv; if (c.classes.spiritualist) c.bardOwed = lv; } else out.other += lv;
  }
  const a = derived(c);
  c.hp = Math.max(1, Math.round(a.maxHp * fr.hp)); c.mp = Math.round(a.maxMp * fr.mp); c.sp = Math.round(a.maxSp * fr.sp);
  clampVitals(c);
  return out;
}
export function clampVitals(c) { const d = derived(c); c.hp = Math.min(c.hp, d.maxHp); c.mp = Math.min(c.mp, d.maxMp); c.sp = Math.min(c.sp, d.maxSp); }

// ---------------------------------------------------------------------------------------------
// Experience and levels
export function gainXP(c, n) {
  if (c.asIs) return { xp: 0, levels: 0 };
  const race = RACES[c.race];
  n = Math.round(n * (race?.xpMult || 1) * PER.xpMul(c) * [1, 1.1, 1.2][hasTalent(c, 'quick_study')]); // Quick Study (Born Talent)
  c.xp += n;
  let gained = 0;
  const cap = levelCap(c); // a Fog Knight stops where its classes do
  while (totalLevel(c) + c.pendingLevels < cap && c.xp >= xpToNext(totalLevel(c) + c.pendingLevels)) {
    // Preserve earned XP until Predator has enough successful analyses.
    if(c.predation && c.predation.samples < ({50:12,75:30,100:60}[totalLevel(c)+c.pendingLevels+1]||0)) break;
    c.xp -= xpToNext(totalLevel(c) + c.pendingLevels);
    c.pendingLevels++; gained++;
  }
  if (gained) payAttrPoints(c);
  if (whoIs(c)==='rimuru' && c.predation && !OVERHAUL) { // (under the class tree his levels are chosen, or taken along his road: rpg/guests.js)
    while(c.pendingLevels && totalLevel(c)<MAX_LEVEL) {
      const next=totalLevel(c)+1;
      const stage=TEMPEST.findLast(([l])=>next>=l)[0];
      if(!addClassLevel(c,'tempest_'+stage)) break;
      if(next===5) {
        c.preset='rimuru_human';
        c.equip.main ||= 'katana_steel';
      }
      if(next===75) c.preset='rimuru_lord';
    }
    gained=0;
  }
  return { xp: n, levels: gained };
}
// An attribute point for every fourth level, as soon as the level is earned, not when its class is chosen: they can be
// spent while levels still wait to be chosen. Once only: levels chosen again after unmakeLevels or changeRace do not
// pay twice. c.paid: the highest level paid for (an older save paid as classes were chosen, up to its highest level).
export function payAttrPoints(c) {
  if (c.asIs) return 0;
  const top = totalLevel(c) + (c.pendingLevels || 0);
  c.paid ??= Math.max(c.peak || 0, totalLevel(c));
  for (let L = c.paid + 1; L <= top; L++) if (L % 4 === 0) c.attrPoints = (c.attrPoints || 0) + 1;
  c.paid = Math.max(c.paid, top);
  return payOwed(c);
}
// Rudeus and Hellsing come to you with their first levels already taken (48 and 70, and what they have grown since), and
// c.paid began at those: nothing was ever paid for them (12 points, and 17). The owner: give them. Counted as what their
// levels earn less what they have, spent (above c.born, what they began with) or waiting, so an older save gets just
// what is missing, whenever they joined. Once (c.owed). Returns the points given.
const OWED = new Set(['rudeus', 'hellsing', 'gojo', 'sukuna']);
function payOwed(c) {
  if (c.owed || !OWED.has(guestOf(c))) return 0;
  c.owed = 1;
  const began = (a) => c.born?.[a] ?? ATTR_BASE + (RACES[c.race]?.attr?.[a] || 0);
  const has = (c.attrPoints || 0) + ATTRS.reduce((n, a) => n + Math.max(0, c.attrs[a] - began(a)), 0);
  const n = Math.max(0, Math.floor(c.paid / 4) - has);
  c.attrPoints = (c.attrPoints || 0) + n;
  return n;
}

// ---------------- Rolled skills (data/rolls.js) ----------------
// Every skill and passive a class teaches, job or racial, is a roll among three, chosen once, when the level is taken,
// and kept in c.rolls ('class:skill' -> what was rolled). Story characters (fixedKit, or one of the story's own) learn
// what the story gives them. A level taken before rolls existed teaches the class's own skill until it is rolled
// (rollOld). A racial class's own skill takes the form of c's calling (Blood Drain → Blood Bolt for a vampire mage);
// the other two it may roll have one form.
export const rollsOn = (c) => !!c && !c.fixedKit && !c.story && !c.canon;
const rollKey = (cls, id) => `${cls}:${id}`;
// The form one option of a slot takes for c: in its race's energy (an undead's heal is a dark one), and, for a racial
// class's own skill, in c's calling.
export function slotForm(c, cls, x) { return raceSwap(c, CLASSES[cls]?.racial ? callingSwap(c, x) : x); }
// What c learns from this slot: the roll, or the class's own.
export function slotPick(c, cls, id) { return slotForm(c, cls, c.rolls?.[rollKey(cls, id)] || id); }
export const slotRolled = (c, cls, id) => !!c.rolls?.[rollKey(cls, id)];
// Why an option is no use to c: what needs hands it does not have, holy power in the dead or the damned, or life
// energy an undead body cannot channel. null if it is fine.
export function unfitFor(c, id, swapped = false) {
  const A = ABILITIES[id], e = energyKey(c.race);
  if (!A) return 'unknown';
  const h = handsNeed(c, id);
  if (h) return h;
  if ((e === 'death' || e === 'infernal') && A.dtype === 'holy') return 'Holy power burns your kind';
  if (e === 'fallen' && A.dtype === 'holy') return 'Heaven\'s light left you when you fell';
  // (a swap that gives an undead life energy is meant: the faint life heals an undead cleric learns for the living)
  if (e === 'death' && A.kind === 'heal' && !A.energy && !A.revive && !swapped) return 'Life energy: the undead cannot channel it';
  return null;
}
// The three a slot offers c (as rolled: before the energy swap), most particular first: its race's, its kind's, anyone's.
export function slotOptions(c, cls, id) {
  if (CLASSES[cls]?.tree) { // the tree's three (data/treekit.js), his or hers, one of them the race's own
    const three = treeSlotOptions(c, cls, id, classRace(c));
    if (!noHands(c) || !SPARE[cls]?.[id] || !three.some((x) => handsNeed(c, slotForm(c, cls, x)))) return three;
    const spare = SPARE[cls][id].filter((x) => !handsNeed(c, slotForm(c, cls, x))); // (what a body with no hands cannot do gives way to what it can)
    return three.map((x) => (handsNeed(c, slotForm(c, cls, x)) && spare.shift()) || x);
  }
  const out = [], seen = new Set();
  for (const x of poolFor(classRace(c), cls, id, ABILITIES)) {
    const f = raceSwap(c, x);
    if (seen.has(f) || unfitFor(c, f, f !== x)) continue;
    seen.add(f); out.push(x);
    if (out.length === 3) break;
  }
  return out.length ? out : [id];
}
// The three as they are to be chosen from now: one that c knows already from somewhere else (known) gives way to what the
// class teaches instead (data/kits/spare.js), so there are still three. All of them, if every one is known.
const spares = (cls, id, options) => (OVERHAUL ? [...(SPARE[cls]?.[id] || SPARE.any[id] || []), ...SPARE.all[ABILITIES[options[0]]?.kind === 'passive' ? 'passive' : 'skill']] : []); // (its own, then what does for anybody)
export function slotThree(c, cls, id, known) {
  const options = slotOptions(c, cls, id), fresh = options.filter((x) => !known.has(slotForm(c, cls, x)));
  if (fresh.length < options.length) for (const x of spares(cls, id, options)) if (fresh.length < options.length && !fresh.includes(x) && !known.has(slotForm(c, cls, x)) && !handsNeed(c, slotForm(c, cls, x))) fresh.push(x);
  return fresh.length ? fresh : options;
}
// A third each, by c's own dice: the same character rolling the same slot always gets the same answer, so a reload
// cannot reroll it. What c already knows from another slot is not rolled again.
function dice(s, n) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) % n; }
// Dice fixed by a name: for someone rebuilt from a record for every fight (an arena gladiator, a rival adventurer).
export const seedOf = (s) => dice(String(s), 2 ** 31);
export function rollSlot(c, cls, id, known = new Set(knownAbilities(c)), choose = null) {
  const key = rollKey(cls, id);
  if (CLASSES[cls]?.tree && !slotOptions(c, cls, id).length) return null; // taught outright (data/guests.js gives)
  if ((!rollsOn(c) && !CLASSES[cls]?.tree) || c.rolls?.[key]) return null; // (the class tree gives nobody a skill unchosen, the story's people too)
  const options = slotOptions(c, cls, id), from = slotThree(c, cls, id, known), fresh = from.some((x) => !known.has(slotForm(c, cls, x)));
  // a choose that gives back nothing leaves it to the dice (a new character's picks: only the slots it was shown)
  const picked = choose ? choose(id, from, fresh ? from.length : 0) : undefined;
  // (a guest nobody chooses for keeps to what was always theirs: the first of the three)
  const choice = picked ?? from[CLASSES[cls]?.only ? 0 : dice(`${c.rollSeed ?? c.id ?? c.name}|${key}`, from.length)];
  if (!from.includes(choice)) throw new Error('Invalid skill choice');
  c.rolls ||= {};
  c.rolls[key] = choice;
  if (picked != null && choosesFree(cls)) (c.picked ||= {})[key] = 1; // a Bard's own choice, not the dice's
  // (known: which of the three were no choice at all; one another skill stood in for is not shown)
  const shown = fresh && from.length >= options.length ? from : options;
  return { cls, id, options: shown, choice, known: fresh ? shown.filter((x) => !from.includes(x)) : shown };
}
// A line on what c's kind of people learns differently (data/rolls.js KINS), or '' for humans and their near kin.
export function kinNote(c) { const k = kinOf(classRace(c)); return k === 'folk' ? '' : `${KINS[k].name}: ${KINS[k].text}`; }
// What c may roll in this slot that the class's own list does not offer: its kind's or its race's (data/rolls.js).
export function ownOptions(c, cls, id) { const base = POOLS[`${cls}:${id}`] || POOLS[id] || [id]; return slotOptions(c, cls, id).filter((x) => !base.includes(x)); }
// Why a race cannot take a class (for the creation screen).
export const classBarText = (race, id) => ((RACES[race]?.noClass || []).includes(id) ? 'not open to its people' : barredWhy(race, id) || (raceOnly(race, id) ? `${CLASSES[id].req.find((q) => Array.isArray(q.race)).race.map((r) => RACES[r]?.name || r).join(' or ')} only` : ''));
// The rolls c has made, as rollSlot returned them (for a character just made: its first level's).
export function rollsTaken(c) {
  return Object.entries(c.rolls || {}).map(([key, choice]) => { const [cls, id] = key.split(':'); return { cls, id, options: slotOptions(c, cls, id), choice, known: [] }; });
}
// Levels taken before rolls existed: the slots they hold that were never rolled. c.rolledOld is 2 once they have been
// (a save that rolled its job levels when only those rolled holds true, 1, and may still roll its racial ones).
export function unrolledSlots(c) {
  if (!rollsOn(c) || +c.rolledOld >= 2) return [];
  const out = [];
  for (const [k, l] of Object.entries(c.classes || {})) {
    const cl = CLASSES[k];
    if (!cl) continue;
    for (const [lv, ids] of Object.entries(cl.grants || {})) if (l >= +lv) for (const id of ids) if (!slotRolled(c, k, id)) out.push([k, id]);
  }
  return out;
}
// Roll them all, once (a save from before rolls). Returns the rolls made.
export function rollOld(c) {
  if (+c.rolledOld >= 2) return [];
  const slots = unrolledSlots(c), out = [];
  for (const [k, id] of slots) {
    const known = new Set(knownAbilities(c));
    known.delete(slotPick(c, k, id)); // this slot's own skill is not 'known from another slot'
    const r = rollSlot(c, k, id, known);
    if (r) out.push(r);
  }
  c.rolledOld = 2;
  return out;
}

// Levels a class did not teach anything at when c took them, and does now (every class teaches at every other level):
// each is filled by c's own dice, and waits to be chosen, once, like any slot nobody chose (unchosenSlots). Every load
// asks; it does nothing twice. Returns the slots filled, [class, slot] each.
export function fillSlots(c) {
  const out = [];
  if (!OVERHAUL || !c?.classes) return out;
  let known = null;
  for (const [k, l] of Object.entries(c.classes)) {
    const cl = CLASSES[k];
    if (!cl || !(cl.tree || rollsOn(c))) continue;
    for (const [lv, ids] of Object.entries(cl.grants || {})) if (l >= +lv) for (const id of ids) {
      if (slotRolled(c, k, id)) continue;
      // (a line from before the tree taught its own skill there all along: it is kept, and may be chosen again)
      if (!cl.tree && slotOptions(c, k, id).includes(id)) { (c.rolls ||= {})[rollKey(k, id)] = id; known?.add(slotPick(c, k, id)); if (slotOptions(c, k, id).length > 1) out.push([k, id]); continue; }
      known ||= new Set(knownAbilities(c));
      if (rollSlot(c, k, id, known)) { known.add(slotPick(c, k, id)); if (slotOptions(c, k, id).length > 1) out.push([k, id]); }
    }
  }
  return out;
}

const FAMILY_JOB = { martial: 'warrior', hunter: 'ranger', shadow: 'rogue', divine: 'priest', arcane: 'arcane', nature: 'druid', monk: 'monk' };
// Requirement checks. ctx: {flags: {}, hasItem(id)}
export function checkReq(c, r, ctx = {}) {
  // no levels in any class but these (the Spiritualist: Cleric, Bard and Priest only, and the race's own racial classes, r.own)
  if (r.pure) {
    const own = r.own?.[classRace(c)] || [];
    const off = Object.keys(c.classes || {}).filter((k) => c.classes[k] > 0 && !r.pure.includes(k) && !own.includes(k));
    return { ok: !off.length, text: r.text, have: off.map((k) => CLASSES[k]?.name || k).join(', ') };
  }
  if (r.cls) return { ok: (c.classes[r.cls] || 0) >= r.lvl, text: `${CLASSES[r.cls]?.name || r.cls} level ${r.lvl}`, have: c.classes[r.cls] || 0 };
  // levels in any job of these kinds, in any mix (a racial branch: Blood Knight needs 3 levels of warrior jobs)
  if (r.family) {
    const fams = [].concat(r.family), jobs = Object.keys(FAMILY).filter((k) => fams.includes(FAMILY[k]) && CLASSES[k] && !CLASSES[k].racial);
    const have = jobs.reduce((s, k) => s + (c.classes[k] || 0), 0);
    return { ok: have >= r.lvl, text: `${r.lvl} levels in ${fams.map((f) => FAMILY_JOB[f]).join(' or ')} jobs (${jobs.filter((k) => CLASSES[k].tier !== 'world').map((k) => CLASSES[k].name).join(', ')})`, have, need: r.lvl };
  }
  if (r.level) return { ok: totalLevel(c) >= r.level, text: `Character level ${r.level}`, have: totalLevel(c) };
  if (r.attr) return { ok: effAttrs(c)[r.attr] >= r.n, text: `${ATTR_NAMES[r.attr]} ${r.n}`, have: effAttrs(c)[r.attr] };
  if (r.karmaMin != null) return { ok: c.karma >= r.karmaMin, text: `Karma ${r.karmaMin} or higher (${karmaLabel(r.karmaMin)})`, have: c.karma };
  if (r.karmaMax != null) return { ok: c.karma <= r.karmaMax, text: `Karma ${r.karmaMax} or lower`, have: c.karma };
  if (r.deed) return { ok: (c.deeds[r.deed] || 0) >= r.n, text: r.text, have: c.deeds[r.deed] || 0, need: r.n };
  if (r.race) return { ok: r.race.includes(classRace(c)), text: `Race: ${r.race.map((x) => RACES[x]?.name).join(' or ')}` };
  if (r.flag) return { ok: !!ctx.flags?.[r.flag], text: r.text };
  if (r.item) return { ok: !!ctx.hasItem?.(r.item), text: r.text || `Possess ${ITEMS[r.item]?.name}` };
  if (r.equipTag) {
    const body = ITEMS[c.equip.body];
    return { ok: !!body && body.wc === r.equipTag, text: r.text };
  }
  if (r.anyOf) { const ok = r.anyOf.some((x) => checkReq(c, x, ctx).ok); return { ok, text: r.text }; }
  return { ok: true, text: '?' };
}

// Classes a people cannot take at all: its race's noClass, and what its body bars (data/rolls.js BARRED: a dragon on four
// legs cannot be a samurai, a bard or a gunner). A class already held stays held. In the other classes a body with no
// hands still greys out the skills done with something held (handsNeed), and its rolls offer it none of them.
// A class only one people can take (the Spiritualist: humans), by its own requirements.
const raceOnly = (race, id) => { const r = CLASSES[id]?.req?.find((q) => Array.isArray(q.race)); return !!r && !r.race.includes(race); };
export const classAllowed = (race, id) => !(RACES[race]?.noClass || []).includes(id) && !barredWhy(race, id) && !raceOnly(race, id);
// A monster kind in your service that follows only some classes, not every class its people can (owner's rule): a Fog
// Knight, and the Hollow Marshal who leads them, are dead knights with no will but the fight, so they take warrior and
// knight classes (the Samurai among the warriors) and the Death Knight's own line, nothing more: 105 levels of them, so
// they reach 100 like anyone (owner's rule). Paladin is not among them: it asks for Cleric 3 and good karma.
export const KIND_CLASSES = {
  fog_knight: ['warrior', 'fighter', 'samurai', 'death_knight', 'knight', 'dark_knight', 'berserker', 'dread_knight', 'flamberge_knight', 'swordmaster', 'sword_saint'],
};
if (OVERHAUL) KIND_CLASSES.fog_knight = KIND_SETS.fog_knight; // (the same rule in the class tree: data/follows.js)
KIND_CLASSES.hollow_marshal = KIND_CLASSES.fog_knight;
// The karma such a kind has (and never more): a Fog Knight is dark enough for the Dark Knight's karma (-150 or lower)
export const KIND_KARMA = { fog_knight: -200, hollow_marshal: -200 };
export const kindKarma = (c) => { const k = c?.monster && KIND_KARMA[c.monster]; if (k != null && (c.karma ?? 0) > k) c.karma = k; };
export const kindClasses = (c) => (c?.monster && KIND_CLASSES[c.monster]) || null;
export const levelCap = (c) => { const k = kindClasses(c); return k ? Math.min(MAX_LEVEL, k.reduce((s, id) => s + (CLASSES[id]?.max || 0), 0)) : MAX_LEVEL; };
// The order someone made above level 1 takes their classes in (a lair's monster follower, a made NPC): a kind's own
// list if it has one; else their own class, their people's racial classes, the base classes of the same family, the
// racial classes those open, the advanced classes of the family, and at the last any base class open to them (not the
// Bard, whose rule would strip their gear).
// known: what the player has been taught (c is theirs: someone they made or hired), or null for the world's own people,
// who learned what they know long before.
export function classPlan(c, first, known = null) {
  const kind = kindClasses(c);
  if (kind) return [...new Set([first, ...kind])].filter((id) => kind.includes(id));
  if (OVERHAUL) return worldRoad(c, [[first, 1]], known);
  const fam = FAMILY[first], race = classRace(c), racial = RACES[race]?.racial || [];
  const open = (id) => { const cl = CLASSES[id]; return !!cl && !cl.tempest && !cl.only && cl.tier !== 'world' && cl.tier !== 'archetype' && id !== 'spiritualist' && !classBar(c, id); };
  const ids = Object.keys(CLASSES).filter(open), job = (id) => !CLASSES[id].racial;
  const fits = (r) => (r.cls ? racial.includes(r.cls) || FAMILY[r.cls] === fam : r.family ? r.family.includes(fam) : !r.race || r.race.includes(race));
  return [...new Set([first,
    ...racial.filter(open),
    ...ids.filter((id) => job(id) && CLASSES[id].tier === 'base' && FAMILY[id] === fam),
    ...ids.filter((id) => !job(id) && !racial.includes(id) && (CLASSES[id].req || []).some((r) => r.cls && racial.includes(r.cls)) && (CLASSES[id].req || []).every(fits)),
    ...ids.filter((id) => job(id) && CLASSES[id].tier !== 'base' && FAMILY[id] === fam),
    ...ids.filter((id) => job(id) && CLASSES[id].tier === 'base' && id !== 'bard')])].filter((id) => CLASSES[id] && open(id));
}
// The same under the class tree (rpg/tree.js roadOf); one of a people with no line of its own there (an orc, a
// bogloid) keeps the racial classes it always had, after the job's base.
export function worldRoad(c, olds, known = null) {
  let road = roadOf(c, olds);
  if (known) road = road.filter((k) => { const T = CLASSES[k].tree; return (T.side === 'race' && T.step === 'base') || T.free || taught(c, k, { taught: known, hired: true }) || c.classes?.[k] > 0; });
  if (road.some((k) => CLASSES[k].tree.side === 'race')) return road;
  return [...road.slice(0, 1), ...shortLine(c, road.slice(0, 1)), ...road.slice(1)];
}
// The racial classes of a people with no line in the tree: its own, then what those lead on to for someone of these jobs.
export function shortLine(c, jobs = []) {
  const race = classRace(c), R = RACES[race];
  if (!R?.racial || raceBase(race)) return [];
  const fams = new Set(jobs.map((k) => FAMILY[k])), mine = R.racial.filter((k) => CLASSES[k] && !classBar(c, k));
  const more = Object.keys(CLASSES).filter((k) => CLASSES[k].racial && !CLASSES[k].tree && !mine.includes(k) && !classBar(c, k) && (CLASSES[k].req || []).some((r) => mine.includes(r.cls))
    && (CLASSES[k].req || []).every((r) => (r.cls ? mine.includes(r.cls) : r.family ? r.family.some((f) => fams.has(f)) : !r.race || r.race.includes(race))));
  return [...mine, ...more];
}
// Levels for someone of the world, from a record's own list ([[class, levels], ...]): as it says; under the class tree,
// as many levels along their road, but for the classes the tree left as they were. first: every one of them is what they
// come with (nothing is paid for or left to choose).
export function takeClasses(c, list, { first = false } = {}) {
  const put = (id) => { if (first || !Object.keys(c.classes).length) return addClassLevel(c, id, true); c.pendingLevels++; const r = addClassLevel(c, id); if (!r) c.pendingLevels--; return r; };
  const moved = OVERHAUL ? list.filter(([k]) => WAS[k] || CLASSES[k]?.tree) : [];
  let n = moved.reduce((s, [, k]) => s + k, 0);
  if (n) for (const id of worldRoad(c, moved)) while (n > 0 && (c.classes[id] || 0) < CLASSES[id].max && put(id)) n--;
  for (const x of list) if (!moved.includes(x)) for (let i = 0; i < x[1]; i++) put(x[0]);
  suitSkills(c);
  return c;
}
// Whether what c holds is what the skill asks for (as rpg/combat.js gearNeeds asks it in a battle).
const IN_HAND = new Set(['ranged', 'gun', 'sword', 'melee', 'unarmed', 'thrown', 'knife', 'whip', 'axe', 'pole', 'bow', 'rapier', 'scythe', 'hammer', 'fans', 'staff', 'katana']);
export function fitsHand(c, id) {
  const R = ABILITIES[id]?.requires, when = ABILITIES[id]?.mods?.when;
  if (!R && !when) return true;
  const it = weaponOf(c), W = it.weapon || {}, off = ITEMS[c.equip?.off];
  if (when === 'shield') return off?.type === 'shield';
  if (IN_HAND.has(when)) return !PASSIVE_WHEN[when].test({ ranged: !!W.ranged, both: !!W.both, kind: W.unarmed ? 'fist' : it.kind || W.kind, sword: !!W.sword, gun: !!W.gun, unarmed: !!W.unarmed, thrown: ['kunai', 'shuriken'].includes(W.vis), knife: ['dagger', 'kunai'].includes(W.vis), whip: W.vis === 'whip' });
  if (!R) return true;
  if (R.shield) return off?.type === 'shield';
  if (R.unarmed && W.unarmed) return true;
  if (R.weapon) return suits(R.weapon, W.vis);
  if (R.unarmed) return false;
  return !(R.melee && W.ranged && !W.both);
}
// Someone nobody chooses for, dressed at last: each skill the dice gave them that what they carry cannot do is changed
// for one of the same three that it can. What anyone picked is left alone. Returns how many were changed.
export function suitSkills(c) {
  if (!OVERHAUL) return 0;
  let n = 0;
  for (const [k, l] of Object.entries(c.classes || {})) {
    if (!CLASSES[k]?.tree) continue;
    for (const [at, slots] of Object.entries(CLASSES[k].grants)) if (l >= +at) for (const s of slots) {
      const key = rollKey(k, s), now = c.rolls?.[key];
      if (!now || c.picked?.[key] || fitsHand(c, now)) continue;
      const to = slotChoices(c, k, s).find((x) => x !== now && fitsHand(c, x));
      if (to) { c.rolls[key] = to; n++; }
    }
  }
  return n;
}
// n levels spread over plan, each class only up to its cap, in that order. Deeds are not asked: whoever is made at level
// 74 has fought its battles already. Returns the levels no class had room for.
export function spreadLevels(c, n, plan) {
  for (const id of plan) {
    while (n > 0 && (c.classes[id] || 0) < (CLASSES[id]?.max || 0)) {
      c.pendingLevels = (c.pendingLevels || 0) + 1;
      if (!addClassLevel(c, id)) { c.pendingLevels--; break; }
      n--;
    }
    if (n <= 0) break;
  }
  return n;
}
// Someone in your service whose levels went past a class's cap, or into classes their kind cannot follow (lair members
// and made NPCs were once given every level in one class): the levels past each cap, and in the barred classes, come off
// with their growth and rolled skills, and are spread again by classPlan, so the character keeps the level they had.
// Levels no class has room for are left to choose. Returns the levels moved (0: nothing was wrong).
export function fixClassCaps(c) {
  if (!c?.classes || whoIs(c) === 'rimuru') return 0;
  kindKarma(c);
  const kind = kindClasses(c);
  const bad = Object.entries(c.classes).filter(([id, lv]) => lv > 0 && CLASSES[id] && (lv > CLASSES[id].max || (kind && !kind.includes(id))));
  if (!bad.length) return 0;
  payAttrPoints(c);
  const b = derived(c), part = (v, m) => (m > 0 ? clamp(v / m, 0, 1) : 1);
  const fr = { hp: part(c.hp, b.maxHp), mp: part(c.mp, b.maxMp), sp: part(c.sp, b.maxSp) };
  c.peak = Math.max(c.peak || 0, totalLevel(c));
  const first = bad.reduce((a, x) => (x[1] > a[1] ? x : a))[0];
  let n = 0;
  for (const [id, lv] of bad) {
    const keep = kind && !kind.includes(id) ? 0 : CLASSES[id].max, drop = lv - keep;
    for (const [a, g] of Object.entries(growthOf(CLASSES[id], c))) c.grow[a] = (c.grow[a] || 0) - g * drop;
    if (keep) c.classes[id] = keep;
    else {
      delete c.classes[id];
      for (const k of Object.keys(c.rolls || {})) if (k.startsWith(`${id}:`)) delete c.rolls[k];
      for (const k of Object.keys(c.picked || {})) if (k.startsWith(`${id}:`)) delete c.picked[k];
    }
    n += drop;
  }
  c.pendingLevels = (c.pendingLevels || 0) + spreadLevels(c, n, classPlan(c, first));
  const a = derived(c);
  c.hp = Math.max(1, Math.round(a.maxHp * fr.hp)); c.mp = Math.round(a.maxMp * fr.mp); c.sp = Math.round(a.maxSp * fr.sp);
  clampVitals(c);
  return n;
}
// Why c cannot take up this class, or null: a monster in your service with no hands is barred as a beast is.
export function classBar(c, id) {
  if (OVERHAUL && WAS[id]) return 'No longer taught: it has its place in the class tree';
  if (CLASSES[id]?.tree) { const set = ownSet(c); if (CLASSES[id].only && !set?.includes(id)) return `${OWNER_NAME[CLASSES[id].only] || 'Its owner'}'s own: nobody else can take it`; if (set) return set.includes(id) ? null : `${c.name} does not follow this path`; }
  else if (CLASSES[id]?.tempest || whoIs(c)==='rimuru') return 'Rimuru evolves automatically.';
  // a class made for one character (data/classes.js only: Frieren's studies, Trap Trick's tree) is hers alone
  if (CLASSES[id]?.only && whoIs(c) !== CLASSES[id].only) return CLASSES[id].only === 'frieren' ? 'Only Frieren follows this path of study' : `${OWNER_NAME[CLASSES[id].only] || 'Its owner'}'s own: nobody else can take it`;
  // and the other way round: Trap Trick takes only her own (data/trick.js), none of the classes everyone else has (#362)
  if (whoIs(c) === 'trap_trick' && CLASSES[id]?.only !== 'trap_trick') return 'Trap Trick follows her own tree: her own classes only';
  const kind = kindClasses(c);
  if (kind && !kind.includes(id)) return `A ${MONSTERS[c.monster]?.name || 'monster'} is a dead knight with no will but the fight: warrior and knight classes (and the Samurai), and the Death Knight's own, only`;
  const race = classRace(c);
  if ((RACES[race]?.noClass || []).includes(id)) return `Not open to a ${RACES[race]?.name || race}`;
  return (noHands(c) ? BARRED.beast[id] : null) || barredWhy(race, id);
}
export function classStatus(c, id, ctx = {}) {
  const cl = CLASSES[id];
  if (cl.tree) return treeStatus(c, id, ctx, classRace(c));
  const cur = c.classes[id] || 0;
  if (cur >= cl.max) return { id, ok: false, maxed: true, reqs: [], cur };
  // a Spiritualist gives every level left to the Spiritualist (data/classes.js spiritualist), but for an angel's or a
  // fallen angel's own racial classes
  if (id !== 'spiritualist' && !(id === 'bard' && c.bardOwed > 0) && !CLASSES[id]?.racial && (c.classes.spiritualist || 0) > 0) { const why = 'A Spiritualist gives every level left to the Spiritualist'; return { id, ok: false, locked: true, why, reqs: [{ ok: false, text: why }], cur }; }
  const bar = !cur && classBar(c, id);
  if (bar) return { id, ok: false, barred: true, why: bar, reqs: [{ ok: false, text: bar }], cur };
  if (cur > 0) return { id, ok: true, reqs: [], cur };
  if (cl.tier === 'base') return { id, ok: true, reqs: [], cur };
  const reqs = (cl.req || []).map((r) => checkReq(c, r, ctx));
  return { id, ok: reqs.every((r) => r.ok), reqs, cur };
}

// Classes worth showing on the level-up screen: available ones plus locked ones whose path has begun.
export function levelChoices(c, ctx = {}) {
  const out = [];
  for (const id of Object.keys(CLASSES)) {
    const cl = CLASSES[id];
    const st = classStatus(c, id, ctx);
    if (st.barred || st.locked) continue;
    if (cl.tree) { out.push(treeShown(st) ? st : { ...st, hidden: true }); continue; }
    if (cl.racial) {
      const raceReq = (cl.req || []).find((r) => r.race);
      const chain = (cl.req || []).find((r) => r.cls);
      const relevant = raceReq ? raceReq.race.includes(classRace(c)) : chain && (c.classes[chain.cls] || 0) > 0;
      if (!relevant && !st.cur) continue;
    } else if (cl.tier === 'world' && !st.ok) continue;
    else if (cl.tier !== 'base' && !st.ok && !st.cur) {
      const partly = st.reqs.some((r) => r.ok && (r.text || '').match(/level/i));
      if (!partly && !(cl.req || []).some((r) => r.cls && c.classes[r.cls])) { out.push({ ...st, hidden: true }); continue; }
    }
    out.push(st);
  }
  return out;
}

// The dragon a Wyrmling is to be: asked as the first level of it is taken (ui/ui.js), and kept as a True Dragon.
export const needsElement = (c, cls) => cls === 'ra_wyrmling' && !(c.classes?.ra_wyrmling > 0);
export function pickElement(c, el) { if (!ELEMENTS[el]) return false; c.element = el; c.elementPicked = 1; return true; }
// A Demigod's second Born Talent: asked the same way, and kept (data/unique.js talentsOf)
export const needsTalent = (c, cls) => cls === 'rw_demigod' && !(c.classes?.rw_demigod > 0) && !!talentOf(c);
export function pickTalent(c, id) { if (!TALENTS[id] || id === talentOf(c)) return false; c.talent2 = id; return true; }
const elementByName = (c) => { const k = Object.keys(ELEMENTS), s = String(c.id || c.name || ''); return k[[...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % k.length]; };
export function addClassLevel(c, id, initial = false, choose = null) {
  if (OVERHAUL && WAS[id]) id = roadStep(c, id); // (a record of the world's that names an old trade: the next step of its road)
  const cl = CLASSES[id];
  if (cl?.tree && cl.only && !ownSet(c)?.includes(id)) return false;
  if (cl?.tree?.side === 'own' && ['gojo','sukuna'].includes(cl.only) && !treeStatus(c,id).ok) return false;
  if(!cl?.tree && cl?.only==='rudeus' && (whoIs(c)!=='rudeus' || (id==='mk_pilot' && (totalLevel(c)<54 || !(c.classes.engineering>=9)))))return false;
  if (!cl || (cl.tempest && !cl.tree && whoIs(c)!=='rimuru')) return false;
  if (!initial) { if (c.pendingLevels <= 0) return false; payAttrPoints(c); c.pendingLevels--; takeBack(c, id); } // the level's point, if not paid when it was earned
  upgradeGrowth(c); // levels from before a class's growth changed are made good first, so the new one counts once
  const before = derived(c), knew = new Set(knownAbilities(c)), was = callingOf(c);
  const prev = totalLevel(c), peak = Math.max(c.peak || 0, prev);
  // which dragon a new Wyrmling is: as chosen (pickElement), or for people nobody chooses for, by who they are
  if (id === 'ra_wyrmling' && !(c.classes[id] > 0) && (!ELEMENTS[c.element] || !c.elementPicked)) c.element = elementByName(c);
  c.classes[id] = (c.classes[id] || 0) + 1;
  if (id === 'bard' && c.bardOwed > 0) c.bardOwed--;
  // every skill and passive a class teaches at this level is a roll among three (data/rolls.js)
  const seen = new Set(knew), rolls = [];
  for (const x of cl.grants?.[c.classes[id]] || []) { const r = rollSlot(c, id, x, seen, choose); if (r) { rolls.push(r); seen.add(slotPick(c, id, x)); } }
  for (const [a, g] of Object.entries(growthOf(cl, c))) c.grow[a] = (c.grow[a] || 0) + g;
  const L = prev + 1;
  if(whoIs(c)==='rudeus') c.preset=greyratLook(L);
  if (OVERHAUL && guestOf(c) === 'rimuru') { if (L === 5) { c.preset = 'rimuru_human'; c.equip.main ||= 'katana_steel'; } if (L === 75) c.preset = 'rimuru_lord'; } // his shapes go by his whole level
  c.peak = Math.max(peak, L);
  const after = derived(c);
  c.hp += after.maxHp - before.maxHp; c.mp += after.maxMp - before.maxMp; c.sp += after.maxSp - before.maxSp;
  clampVitals(c);
  // everything this level made usable: the class's own grants, and spells from any class whose tier the new
  // caster level has just reached; plus what the class taught that is still beyond your tier
  const newAbilities = knownAbilities(c).filter((x) => !knew.has(x));
  const waiting = (cl.grants?.[c.classes[id]] || []).map((x) => slotPick(c, id, x)).filter((x) => !tierOk(c, x) && (!cl.tree || ABILITIES[x]?.superTier));
  const now = callingOf(c);
  return { newAbilities, waiting, rolls, level: c.classes[id], calling: now !== was && was ? { from: was, to: now } : null };
}

// Use the normal grant order on a draft. Each selection can change which
// options are fresh in later slots. No random draw or level payment on cancel.
// A class that chooses (data/classes.js choose: the Bard) needs no Seal of Choice and spends none.
// (the class tree, the owner's rule: every skill and passive any class teaches is chosen, never rolled)
export const choosesFree = (cls) => !!CLASSES[cls] && (OVERHAUL || !!CLASSES[cls].choose);
export function pickLevel(c, cls, inv, picks = {}, confirm = false) {
  const free = choosesFree(cls);
  if ((!free && !invCount(inv,'seal_choice')) || !(rollsOn(c) || CLASSES[cls]?.tree) || !(c.pendingLevels>0)) return null; // (the class tree's are chosen for everyone, the story's people too)
  const draft=structuredClone(c), rows=[];
  const r=addClassLevel(draft,cls,false,(id,options,fresh)=>{
    if (fresh>1) rows.push({id,options});
    return options.includes(picks[id]) ? picks[id] : options[0];
  });
  if (!r || !rows.length) return null;
  const next=rows.find(row=>!row.options.includes(picks[row.id]));
  if (next || !confirm) return {draft,rows,next};
  const byId=new Map(r.rolls.map(x=>[x.id,x.choice]));
  if (!free && !invRemove(inv,'seal_choice')) return null;
  return addClassLevel(c,cls,false,id=>byId.get(id));
}

export const canReroll = r => r.rolls.some(x=>x.options.length-x.known.length>1);

// A choosing class's slots the dice filled (levels taken before the Bard chose, or by a character made at a higher
// level): each may be chosen once, from the character sheet. [cls, slot] pairs.
export function unchosenSlots(c) {
  const out = [];
  for (const [k, l] of Object.entries(c.classes || {})) {
    if (!choosesFree(k) || !(rollsOn(c) || CLASSES[k].tree)) continue;
    for (const [lv, ids] of Object.entries(CLASSES[k].grants || {})) if (l >= +lv) for (const id of ids) {
      const key = rollKey(k, id);
      if (c.rolls?.[key] && !c.picked?.[key] && slotChoices(c, k, id).length > 1) out.push([k, id]);
    }
  }
  return out;
}
// What one of them may be chosen from: its options not already known from another slot (this slot's own counts as
// free), or all of them if every one is.
export function slotChoices(c, cls, id) {
  const known = new Set(knownAbilities(c));
  known.delete(slotPick(c, cls, id));
  const three = slotThree(c, cls, id, known), now = c.rolls?.[rollKey(cls, id)];
  return now && !three.includes(now) && !slotOptions(c, cls, id).includes(now) ? [now, ...three].slice(0, Math.max(3, three.length)) : three; // (what stood in when it was chosen is still one of them)
}
// Choose one (unchosenSlots): what it teaches changes to the choice, once. false if it cannot be.
export function chooseSlot(c, cls, id, choice) {
  const key = rollKey(cls, id);
  if (!choosesFree(cls) || !c.rolls?.[key] || c.picked?.[key] || !slotChoices(c, cls, id).includes(choice)) return false;
  c.rolls[key] = choice;
  (c.picked ||= {})[key] = 1;
  clampVitals(c);
  return true;
}

// Recalculate only the grants of the most recent level. Never pay XP or
// attribute points twice, or change the dice used by future levels.
export function rerollLevel(c, before, cls, last, inv) {
  if (!invCount(inv,'die_renewal') || !canReroll(last) || c.classes[cls]!==last.level ||
      last.rolls.some(x=>c.rolls[rollKey(cls,x.id)]!==x.choice)) return null;
  const draft=structuredClone(before);
  const result=addClassLevel(draft,cls,false,(id,options)=>{
    const old=c.rolls[rollKey(cls,id)];
    const pool=options.filter(x=>x!==old);
    return pool.length ? pool[Math.floor(Math.random()*pool.length)] : old;
  });
  if (!result || !invRemove(inv,'die_renewal')) return null;
  const prev=derived(c);
  for (const x of result.rolls) c.rolls[rollKey(cls,x.id)]=x.choice;
  const now=derived(c);
  for (const [stat,max] of [['hp','maxHp'],['mp','maxMp'],['sp','maxSp']])
    c[stat]=Math.max(stat==='hp' && c.hp>0 ? 1 : 0,c[stat]+now[max]-prev[max]);
  clampVitals(c);
  return result;
}

// What the classes a character holds asked of them, counted as done in their deeds: a story recruit comes with classes
// earned before they met you (Brain's Sword Master, Clementine's Assassin) and a record that starts on the day they
// joined, and the Codex of Unmaking must not make anyone earn a class twice. Only deeds: level, attributes, karma and
// the rest are asked again when the class is chosen again. A higher count is kept.
export function creditClassDeeds(c) {
  for (const id of Object.keys(c.classes || {})) for (const r of CLASSES[id]?.req || []) {
    if (r.deed) c.deeds[r.deed] = Math.max(c.deeds[r.deed] || 0, r.n);
  }
}

// Unmake every class level, racial and job alike, and hand them all back to be chosen again (the Codex of
// Unmaking). The character keeps its level (the levels wait as pending) and its experience; the attribute points it
// spent come back to be spent again (refundAttrs); its crafts and skills, and the spells it studied from tomes, stay. The growth its classes
// gave its attributes goes with them, and comes back with whatever it chooses now; the deeds the old classes asked for
// stay counted (creditClassDeeds), so any of them can be chosen again. Returns the levels unmade.
export function unmakeLevels(c, o = {}) {
  const n = totalLevel(c);
  if (!n) return 0;
  payAttrPoints(c); // what was earned is paid for before the levels go back to be chosen again
  creditClassDeeds(c);
  c.peak = Math.max(c.peak || 0, n);
  const b = derived(c);
  refundAttrs(c, o.guess);
  const part = (v, m) => (m > 0 ? clamp(v / m, 0, 1) : 1);
  const fr = { hp: part(c.hp, b.maxHp), mp: part(c.mp, b.maxMp), sp: part(c.sp, b.maxSp) };
  if (OVERHAUL) for (const k of Object.keys(c.classes)) teach(c, k); // (what they held they have learned, whoever taught it)
  c.classes = {};
  c.grow = Object.fromEntries(ATTRS.map((a) => [a, 0]));
  // the dice are cast again: every level chosen anew rolls anew
  if (OVERHAUL) { c.rolls = {}; c.picked = {}; } // (everyone's are chosen there, the story's people's too)
  if (rollsOn(c)) { const t = talentOf(c); if (t) c.talent = t; c.rolls = {}; c.rollSeed = Math.floor(Math.random() * 2 ** 31); c.rolledOld = 2; } // a Born Talent is kept
  c.pendingLevels += n;
  const a = derived(c);
  c.hp = Math.max(1, Math.round(a.maxHp * fr.hp)); c.mp = Math.round(a.maxMp * fr.mp); c.sp = Math.round(a.maxSp * fr.sp);
  clampVitals(c);
  return n;
}

// Take back the latest level of one class (the Page of Unmaking): it waits to be chosen again, in any class open to them;
// the character level, the attribute points and everything else stay. What that level taught goes with it, and so does
// its growth; the class stays taught (no mentor is asked for it again).
// Why it cannot be done to that class now, or null: a class that another one held is built on keeps the levels it asks.
export function unmakeBar(c, id) {
  const cur = c.classes?.[id] || 0;
  if (!cur || !CLASSES[id]) return 'No level in it.';
  const less = { ...c, classes: { ...c.classes, [id]: cur - 1 } };
  for (const k of Object.keys(c.classes)) {
    if (k === id || !(c.classes[k] > 0) || !CLASSES[k]) continue;
    const up = CLASSES[k].tree?.up === id || CLASSES[k].tree?.mastery?.includes(id), on = (x) => (x.cls || x.family || x.anyOf) && checkReq(c, x).ok && !checkReq(less, x).ok;
    if (up || (CLASSES[k].req || []).some(on)) return `${className(k, c)} is built on it. Take back ${className(k, c)}'s levels first.`;
  }
  return null;
}
// A whole class taken out, its growth and what was chosen in it with it; the levels are the caller's to put elsewhere
// (rpg/guests.js infinityRoad). How many there were.
export function dropClass(c, id) {
  const n = c.classes?.[id] || 0;
  if (!n) return 0;
  upgradeGrowth(c); creditClassDeeds(c);
  for (const [a, g] of Object.entries(growthOf(CLASSES[id], c))) c.grow[a] = Math.round(((c.grow[a] || 0) - g * n) * 1e6) / 1e6;
  for (const m of [c.rolls, c.picked]) for (const k of Object.keys(m || {})) if (k.startsWith(id + ':')) delete m[k];
  delete c.classes[id];
  return n;
}
// Returns { id, level: the one taken back, lost: the skills and passives gone with it }, or null.
export function unmakeOne(c, id) {
  if (unmakeBar(c, id)) return null;
  payAttrPoints(c); upgradeGrowth(c); creditClassDeeds(c);
  if (OVERHAUL) teach(c, id); // (what they held they have learned, whoever taught it)
  const cl = CLASSES[id], level = c.classes[id], knew = knownAbilities(c), b = derived(c);
  c.peak = Math.max(c.peak || 0, totalLevel(c));
  for (const [a, g] of Object.entries(growthOf(cl, c))) c.grow[a] = Math.round(((c.grow[a] || 0) - g) * 1e6) / 1e6;
  for (const x of cl.grants?.[level] || []) { delete c.rolls?.[rollKey(id, x)]; delete c.picked?.[rollKey(id, x)]; }
  if (level > 1) c.classes[id] = level - 1; else delete c.classes[id];
  c.pendingLevels = (c.pendingLevels || 0) + 1;
  const a = derived(c), part = (v, was, now) => (was > 0 ? Math.round(now * clamp(v / was, 0, 1)) : now);
  c.hp = c.hp > 0 ? Math.max(1, part(c.hp, b.maxHp, a.maxHp)) : c.hp; c.mp = part(c.mp, b.maxMp, a.maxMp); c.sp = part(c.sp, b.maxSp, a.maxSp);
  clampVitals(c);
  const now = new Set(knownAbilities(c));
  return { id, level, lost: knew.filter((x) => !now.has(x)) };
}

// Someone who comes to you with their levels already taken (made, hired, won over, or changed over from the old classes)
// has the classes their life gave them; which of the classes open to them each level goes into is yours to choose (the
// owner's rule), so once, at no cost, every level can be given back to be chosen again. (Their skills the dice filled are
// chosen one by one from the sheet: unchosenSlots.)
export function lateChoice(c) { if (OVERHAUL && !c.isPlayer && !c.asIs && c.anew == null && totalLevel(c) > 1) c.anew = 1; return c; } // (0: done)
export const canChooseAnew = (c) => OVERHAUL && !c?.asIs && !!c?.anew && totalLevel(c) > 0;

// The race a racial class belongs to: its own race requirement, or that of the class it grows from.
// A race's whole racial line: its own racial classes and every branch that grows from them (the vampire's: Vampire,
// True Vampire, Blood Knight, Blood Magus and Night Stalker). Mastered: every one of them at its max level.
const LINES = {};
export function racialLine(race) { return (LINES[race] ||= Object.keys(CLASSES).filter((k) => CLASSES[k].racial && (racialRoot(k) || []).includes(race))); }
export function lineMastered(c, race) {
  if (c?.monster || classRace(c) !== race) return false;
  const line = racialLine(race);
  return line.length > 0 && line.every((k) => (c.classes?.[k] || 0) >= (CLASSES[k].max || 1));
}
// True Vampire went from 5 levels to 1 (the owner's rule): levels over it in an older save are given back to be
// chosen again, with the growth they gave (as the Seeds of the World Tree do). Returns how many.
export function trimTrueVampire(c) {
  const cl = CLASSES.true_vampire, lv = c?.classes?.true_vampire || 0, n = lv - cl.max;
  if (n <= 0) return 0;
  for (const [a, g] of Object.entries(growthOf(cl, c))) c.grow[a] = (c.grow[a] || 0) - g * n;
  c.classes.true_vampire = cl.max;
  c.peak = Math.max(c.peak || 0, totalLevel(c) + n);
  c.pendingLevels = (c.pendingLevels || 0) + n;
  clampVitals(c);
  return n;
}
export function racialRoot(id, seen = new Set()) {
  const cl = CLASSES[id];
  if (!cl || seen.has(id)) return null;
  seen.add(id);
  for (const r of cl.req || []) if (r.race) return r.race;
  for (const r of cl.req || []) if (r.cls) { const x = racialRoot(r.cls, seen); if (x) return x; }
  return null;
}
// Become another race (the Seeds of the World Tree, data/canon_items.js). Attributes move by the difference between
// the two races' own bonuses; job levels stay, and the race features of your jobs follow the new race by themselves
// (data/raceclass.js). Racial class levels the new race cannot hold are unmade, with the growth they gave, and wait
// to be chosen again, as the Codex of Unmaking does. Returns the levels unmade.
export function changeRace(c, race) {
  const from = RACES[c.race], to = RACES[race];
  if (!to || race === c.race) return 0;
  payAttrPoints(c);
  const b = derived(c);
  const part = (v, m) => (m > 0 ? clamp(v / m, 0, 1) : 1);
  const fr = { hp: part(c.hp, b.maxHp), mp: part(c.mp, b.maxMp), sp: part(c.sp, b.maxSp) };
  for (const a of ATTRS) c.attrs[a] = Math.max(1, c.attrs[a] + (to.attr?.[a] || 0) - (from?.attr?.[a] || 0));
  if (c.born) for (const a of ATTRS) c.born[a] = Math.max(1, c.born[a] + (to.attr?.[a] || 0) - (from?.attr?.[a] || 0));
  let n = 0;
  for (const [id, lv] of Object.entries(c.classes)) {
    const cl = CLASSES[id];
    if (!cl?.racial) continue;
    const root = cl.tree ? (['race', 'kin'].includes(cl.tree.side) ? [CLASSES[cl.tree.root].race || cl.tree.root.slice(3)] : null) : racialRoot(id);
    if (!root || root.includes(race)) continue;
    for (const [a, g] of Object.entries(growthOf(cl, c))) c.grow[a] = (c.grow[a] || 0) - g * lv;
    delete c.classes[id];
    if (cl.tree) for (const k of Object.keys(c.rolls || {})) if (k.startsWith(id + ':')) delete c.rolls[k];
    n += lv;
  }
  c.peak = Math.max(c.peak || 0, totalLevel(c) + n);
  c.pendingLevels += n;
  c.race = race;
  if (OVERHAUL) swapRaceKits(c); // (what only the old race learns in a base class becomes what only the new one does: data/racekits.js)
  const a = derived(c);
  c.hp = Math.max(1, Math.round(a.maxHp * fr.hp)); c.mp = Math.round(a.maxMp * fr.mp); c.sp = Math.round(a.maxSp * fr.sp);
  clampVitals(c);
  return n;
}
// The Fall (this game's own): an angel whose karma has sunk to −150 or lower may fall, if it chooses. It becomes a
// Fallen Angel, and each of its angel racial classes becomes the fallen one in its place at the same level (growth
// and all); the fallen classes' skills are rolled afresh, and any rolled skill of holy light it can no longer use is
// rolled again. Job levels stay as they are.
export const FALL_KARMA = -150;
export const FALL_OF = { angel: 'fallen_angel', archangel: 'fallen_archangel', principality: 'lord_of_the_fall', dominion: 'knight_of_ruin', virtue: 'apostate' };
export const fallOf = () => (OVERHAUL ? { ...FALL_OF, ...TREE_FALL } : FALL_OF); // what each of an angel's classes becomes
export const canFall = (c) => c?.race === 'angel' && !c.monster && (c.karma || 0) <= FALL_KARMA;
export function fall(c) {
  if (!canFall(c)) return 'Only an angel whose karma has sunk to −150 or lower can fall.';
  c.grow ||= {};
  for (const [from, to] of Object.entries(fallOf())) {
    const lv = c.classes[from] || 0;
    if (!lv) continue;
    for (const [a, g] of Object.entries(growthOf(CLASSES[from], c))) c.grow[a] = (c.grow[a] || 0) - g * lv;
    for (const [a, g] of Object.entries(growthOf(CLASSES[to], c))) c.grow[a] = (c.grow[a] || 0) + g * lv;
    delete c.classes[from];
    c.classes[to] = lv;
    // (the tree's skills are chosen: each becomes the one in the same place of the fallen line)
    for (const k of Object.keys(c.rolls || {})) if (k.startsWith(`${from}:`)) { const s = k.slice(from.length + 1), i = treeOptions(from, s, c.sex).indexOf(c.rolls[k]), x = treeOptions(to, s, c.sex)[i]; delete c.rolls[k]; if (x) c.rolls[`${to}:${s}`] = x; }
    for (const k of Object.keys(c.picked || {})) if (k.startsWith(`${from}:`)) delete c.picked[k];
    if (c.taught?.[from]) { delete c.taught[from]; c.taught[to] = 1; }
  }
  changeRace(c, 'fallen_angel');
  // a rolled skill of heaven's light (a celestial's, from a job class) is rolled again among what a fallen one can use
  for (const k of Object.keys(c.rolls || {})) {
    const [cls, id] = k.split(':');
    if (unfitFor(c, slotForm(c, cls, c.rolls[k]))) { delete c.rolls[k]; if (c.picked) delete c.picked[k]; }
  }
  const known = new Set(knownAbilities(c));
  for (const [k, lv] of Object.entries(c.classes)) for (const [l, ids] of Object.entries(CLASSES[k]?.grants || {})) if (lv >= +l) for (const id of ids) {
    if (rollSlot(c, k, id, known)) known.add(slotPick(c, k, id));
  }
  return null;
}

// Give back every attribute point spent on c: the attributes go back to what it began with (c.born, kept from
// newCharacter on, or a monster's c.baseAttrs) and the points wait to be spent again. Returns the points given back.
// An older save never kept c.born: with guess, what it began with is worked out from the points it has earned and not
// saved (guessBorn). Without guess it gets nothing back.
export function refundAttrs(c, guess = false) {
  payAttrPoints(c);
  const base = c.born || c.baseAttrs || (guess ? guessBorn(c) : null);
  if (!base) return 0;
  let back = 0;
  for (const a of ATTRS) { const k = Math.max(0, c.attrs[a] - (base[a] ?? c.attrs[a])); c.attrs[a] -= k; back += k; }
  c.born = { ...c.attrs };
  c.attrPoints = (c.attrPoints || 0) + back;
  return back;
}
// The player began at creation (or, an heir, with a parent's gifts): points are taken first from what creation could
// not have given (above 16 before the race's own) and then from the highest attributes. Anyone else began at 10 in
// everything, plus their race's own (newCharacter): what is above that was spent, highest first. Never more than were
// earned and not saved, so the count is always right, even where which attribute they came off is a guess.
export function guessBorn(c) {
  const R = RACES[c.race], b = { ...c.attrs }, raw = (a) => b[a] - (R?.attr?.[a] || 0);
  let left = Math.max(0, Math.floor((c.paid || 0) / 4) - (c.attrPoints || 0)); // earned (a point every fourth level) and not saved
  if (!c.isPlayer) {
    for (const a of [...ATTRS].sort((x, y) => raw(y) - raw(x))) { const k = Math.max(0, Math.min(left, raw(a) - ATTR_BASE)); b[a] -= k; left -= k; }
    return b;
  }
  for (const a of ATTRS) { const k = Math.max(0, Math.min(left, raw(a) - ATTR_MAX_CREATION)); b[a] -= k; left -= k; }
  while (left > 0) {
    const a = ATTRS.filter((x) => raw(x) > ATTR_MIN_CREATION).sort((x, y) => raw(y) - raw(x))[0];
    if (!a) break;
    b[a]--; left--;
  }
  return b;
}
export function spendAttr(c, a) {
  if (c.attrPoints <= 0 || !ATTRS.includes(a)) return false;
  if (c.monster && !c.baseAttrs) c.baseAttrs = { ...c.attrs }; // what it had before the first point (attrGain)
  c.attrPoints--; c.attrs[a]++;
  return true;
}
// A monster in your service (c.monster: Hamsuke, a beast or undead you made) fights in its own body, with its own
// attacks (game.js monsterAlly): its level sets its strength, and the attribute points you have spent on it and its
// personality (Loyal to a fault's defence, a glutton's HP) add what they would add to anyone else of its level.
// null: neither adds anything.
export function attrGain(c) {
  if (!c.monster) return null;
  const d = derived(c), d0 = derived({ ...c, attrs: c.baseAttrs || c.attrs, traits: [] });
  const h = hitDamage({ ...d, train: null }), h0 = hitDamage({ ...d0, train: null }), r = (x) => Math.round(x * 10) / 10;
  // (train: what the points spent on Strength, or Dexterity, make of every blow of its own body: TRAIN)
  const g = { maxHp: d.maxHp - d0.maxHp, maxSp: d.maxSp - d0.maxSp, hit: Math.round((h[0] + h[1] - h0[0] - h0[1]) / 2), train: r(d.train.hit * 100) / 100,
    def: r(d.def - d0.def), mdef: r(d.mdef - d0.mdef), acc: r(d.acc - d0.acc), eva: r(d.eva - d0.eva), crit: r(d.crit - d0.crit),
    fort: r(d.fort - d0.fort), patk: r(d.patk - d0.patk), pres: r(d.pres - d0.pres), speed: r(d.speed - d0.speed) };
  return Object.values(g).some((v) => v) ? g : null;
}

// What the gear a monster of a person's shape has on adds to how it fights in its own body (game.js monsterAlly): what
// the same pieces add to anyone of its level, measured against them wearing nothing. Its weapon's reach, kind of blow
// and what it does on a hit replace its own. null: it wears nothing, or cannot wear gear at all.
const GEAR_NUM = ['def', 'mdef', 'acc', 'eva', 'crit', 'critMult', 'fort', 'patk', 'pres', 'speed', 'matk', 'natk', 'heal', 'regen', 'mpRegen', 'drain', 'counter', 'killHeal', 'pierce', 'ignoreDef', 'move', 'castFail'];
export function gearGain(c) {
  if (!c?.monster || !wearsGear(c) || !Object.values(c.equip || {}).some(Boolean)) return null;
  const d = derived(c), d0 = derived({ ...c, equip: Object.fromEntries(Object.keys(c.equip).map((k) => [k, null])) });
  const h = hitDamage({ ...d, train: null }), h0 = hitDamage({ ...d0, train: null }), r = (x) => Math.round(x * 100) / 100;
  const g = { maxHp: d.maxHp - d0.maxHp, maxMp: d.maxMp - d0.maxMp, maxSp: d.maxSp - d0.maxSp, hit: Math.round((h[0] + h[1] - h0[0] - h0[1]) / 2), num: {}, resist: {}, immune: [] };
  for (const k of GEAR_NUM) { const v = r((d[k] || 0) - (d0[k] || 0)); if (v) g.num[k] = v; }
  for (const [k, b] of Object.entries(d.resist || {})) { const a = d0.resist?.[k] ?? 1; if (b !== a) g.resist[k] = a > 0 && b > 0 ? { mul: b / a } : { set: b }; }
  g.immune = (d.immune || []).filter((x) => !(d0.immune || []).includes(x));
  if (c.equip.main && !d.weapon?.weapon?.unarmed) g.weapon = { dtype: d.dtype, range: d.range, minRange: d.minRange, ranged: d.ranged, both: d.both, gun: d.gun, shot: d.shot, heft: d.heft, extra: d.extra, onHit: d.onHit, onHits: d.onHits };
  g.shield = d.shield; g.worldItem = d.worldItem; g.offhand = d.offhand || null;
  return g;
}

export function addDeed(c, k, n = 1) { c.deeds[k] = (c.deeds[k] || 0) + n; }
export function addKarma(c, n) { c.karma = clamp(c.karma + n, -1000, 1000); }
export function raiseSkill(c, k, amt = 1) {
  const cur = c.skills[k] || 0;
  const gain = amt * Math.max(0.15, 1 - cur / 110);
  c.skills[k] = Math.min(100, cur + gain);
  return Math.floor(c.skills[k]) > Math.floor(cur);
}

// ---------------------------------------------------------------------------------------------
// Inventory: [{id, n}], and {id, n: 1, col} for a garment that keeps its own colours (below).
export function invCount(inv, id) { let n = 0; for (const s of inv) if (s.id === id) n += s.n; return n; }
export function invAdd(inv, id, n = 1, col = null) {
  const it = ITEMS[id];
  if (!it || n <= 0) return;
  if (it.stack) { const s = inv.find((x) => x.id === id); if (s) { s.n += n; return; } inv.push({ id, n }); return; }
  for (let i = 0; i < n; i++) inv.push(col ? { id, n: 1, col: { ...col } } : { id, n: 1 });
}
// Removing by kind takes plain ones first, so a garment in colours of its own is the last to go unless it is the
// one asked for (invTake).
export function invRemove(inv, id, n = 1) {
  for (const pass of [0, 1]) for (let i = inv.length - 1; i >= 0 && n > 0; i--) {
    if (inv[i].id !== id || (!pass && inv[i].col)) continue;
    const take = Math.min(n, inv[i].n);
    inv[i].n -= take; n -= take;
    if (inv[i].n <= 0) inv.splice(i, 1);
  }
  return n === 0;
}
// Take one particular thing out of the pack: that entry if it is there and of this kind, else one of the kind (a
// plain one first). Returns what was taken ({ id, n: 1, col? }) or null.
export function invTake(inv, id, entry = null) {
  let i = entry && entry.id === id ? inv.indexOf(entry) : -1;
  if (i < 0) for (const pass of [0, 1]) { for (let k = inv.length - 1; k >= 0; k--) if (inv[k].id === id && (pass || !inv[k].col)) { i = k; break; } if (i >= 0) break; }
  if (i < 0) return null;
  const s = inv[i];
  if (s.n > 1) { s.n--; return { id, n: 1 }; }
  inv.splice(i, 1);
  return s;
}
// Move things of a kind from one store to another ([{id, n, col?}] both), keeping a garment's colours with it.
// entry: one particular entry to move. Returns how many moved.
export function invMove(from, to, id, n = 1, entry = null) {
  let moved = 0;
  while (moved < n) {
    const s = invTake(from, id, moved ? null : entry);
    if (!s) break;
    invAdd(to, id, 1, s.col || null);
    moved++;
  }
  return moved;
}

// Clothes keep their own colours (this game's own rule, not the books'): the colours someone wears belong to what
// they have on. A garment taken off carries away the colours it was worn in; put on again, by anyone, it shows them.
// One never worn has none of its own yet and is first worn in the wearer's present colours. The body slot carries the
// shirt, trousers and dye (render: entities.js charSpec); the cloak, the cloak's colour.
export const GARMENT_COLS = { body: ['shirt', 'pants', 'dye'], cloak: ['capeCol'] };
export function garmentCol(c, slot) {
  const f = GARMENT_COLS[slot], L = c?.look;
  if (!f || !L || c.monster || c.beast) return null;
  const o = {};
  for (const k of f) if (L[k] != null) o[k] = L[k];
  return Object.keys(o).length ? o : null;
}
// Put a garment's own colours on whoever now wears it.
function wearCol(c, slot, col) {
  if (!col || !GARMENT_COLS[slot] || !c.look) return;
  c.look = { ...c.look };
  for (const k of GARMENT_COLS[slot]) if (col[k] != null) c.look[k] = col[k];
}
export function invWeight(inv) { return inv.reduce((s, x) => s + (ITEMS[x.id]?.weight || 0) * x.n, 0); }

export function slotFor(it, c) {
  if (!it) return null;
  if (it.type === 'weapon') return 'main';
  if (it.brew && isBrewer(c)) return 'main'; // an Alchemist's brew, held to throw (data/items.js BREWS)
  if (it.type === 'shield') return 'off';
  if (it.type === 'armor') return 'body';
  if (it.type === 'acc') return c && c.equip.acc1 && !c.equip.acc2 ? 'acc2' : 'acc1';
  return it.slot || null;
}
// Who can wear a person's gear. Golems and other made bodies (c.form) are a separate matter (game.js dressable). A
// monster in your service can if it has a person's shape: goblins, hobgoblins, ogres, trolls, lizardmen, the walking
// dead. Beasts (Hamsuke, wolves, horses) cannot.
export function wearsGear(c) {
  if (!c || c.beast || c.asIs) return false;
  if (!c.monster) return true;
  const t = MONSTERS[c.monster]?.tags || [];
  return !t.includes('beast') && (t.includes('humanoid') || t.includes('undead'));
}
// Why an item can't be equipped (or null).
// slot 'off' with a weapon: for the off hand (Two-Weapon Fighting).
export function equipProblem(c, id, slot) {
  const it = ITEMS[id];
  if (!it) return 'Unknown item';
  if (it.brew && it.type !== 'weapon' && (slot === 'main' || !slot) && !isBrewer(c)) return slot === 'main' ? 'Only an Alchemist fights with a brew in the weapon hand' : 'Not equipment';
  if (it.brew && it.type !== 'weapon' && slot && slot !== 'main') return 'A brew is held in the weapon hand';
  if (!slotFor(it, c)) return 'Not equipment';
  // a beast in your service (Hamsuke, a wolf you raised, a horse) fights in its own body (game.js monsterAlly), not
  // with a person's weapons, armour or rings
  if (c.asIs) return `${c.name} fights with their own powers and their own things, and takes none of yours`;
  if (!wearsGear(c)) return `${c.name || 'A beast'} fights in its own body, with tooth and claw: it has no use for a person's gear`;
  if ((it.lvl || 1) > totalLevel(c) && !hasTalent(c, 'affinity')) return `Requires level ${it.lvl}`; // Item Affinity (Born Talent): no item beyond you
  // a body with no hands (a dragon, a magical beast) wears only what its race allows
  if (RACES[c.race]?.gearSlots && !RACES[c.race].gearSlots.includes(slotFor(it, c))) return RACES[c.race].gearWhy;
  if (slotFor(it, c) === 'feet' && RACES[c.race]?.noLegs) return RACES[c.race].ghost ? 'A ghost has no feet to wear them on' : 'A serpent\'s body has no feet to wear them on';
  const own = ownerProblem(c, it);
  if (own) return own;
  if (bardRefuses(c, it)) return BARD_ONLY;
  if (it.type === 'shield' && ITEMS[c.equip.main]?.weapon?.two) return 'Your weapon needs both hands';
  if (slot === 'off' && it.type === 'weapon') return offHandProblem(c, id);
  return null;
}
// Can this weapon go in c's off hand now? (what the item screens offer as "Off hand")
export const offHandOk = (c, id) => ITEMS[id]?.type === 'weapon' && !equipProblem(c, id, 'off');
// After the main hand changes: a weapon in the off hand that no longer fits beside it goes back to the pack
function settleOffHand(c, inv) {
  if (ITEMS[c.equip.off]?.type === 'weapon' && offHandProblem(c, c.equip.off)) { if (inv) invAdd(inv, c.equip.off, 1); const id = c.equip.off; c.equip.off = null; return id; }
  return null;
}
// Gear that does not belong where it is goes to inv: a piece this game no longer has (dropped), anything but a
// trinket on an accessory strap (an instrument, now a two-handed weapon), and on a Bard anything not a Bard's gear.
// Who a piece is for: someone's signature gear (it.only: a character's id) is theirs alone, and a dress is a woman's.
const GROW_NAME = { dmg: 'damage', def: 'Defence', mdef: 'Magic defence', eva: 'Evasion', tatk: 'Trick power', acc: 'Accuracy', mp: 'Max MP' };
export const OWNER_NAME = { gojo:'Satoru Gojo', sukuna:'Ryomen Sukuna', rudeus:'Rudeus Greyrat', trap_trick: 'Trap Trick', frieren: 'Frieren', rimuru: 'Rimuru Tempest', hellsing: 'Hellsing' };
export function ownerProblem(c, it) {
  if (it?.only && whoIs(c) !== it.only) return `Only ${OWNER_NAME[it.only] || 'its owner'} can use this`;
  if (it?.dress && c?.sex !== 'f') return 'Only women wear dresses';
  return null;
}
export function settleGear(c, inv) {
  const moved = [];
  for (const s of SLOTS) {
    const id = c.equip?.[s];
    if (!id) continue;
    const it = ITEMS[id];
    if (!it) { c.equip[s] = null; continue; }
    // and a brew in the weapon hand of someone who is no longer an Alchemist (a respec)
    if (((s === 'acc1' || s === 'acc2') && it.type !== 'acc') || ownerProblem(c, it) || bardRefuses(c, it) || (it.brew && it.type !== 'weapon' && (s !== 'main' || !isBrewer(c)))) { unequip(c, inv, s); moved.push(id); }
  }
  return moved;
}
// Soft problems: equipping is allowed but penalised.
export function equipWarnings(c, id) {
  const it = ITEMS[id];
  const out = [];
  if (it?.type === 'weapon' && !trainedWith(c, it.weapon)) out.push('Not proficient: -15 accuracy');
  if (it?.wc && ARMOR_RANK[it.wc] > allowedArmor(c)) out.push(`Untrained in ${it.wc} armour: accuracy, evasion and spellcasting suffer`);
  return out;
}
// entry: the particular one in the pack (a garment in colours of its own); otherwise a plain one is taken first.
export function equipItem(c, inv, id, slot, entry = null) {
  const it = ITEMS[id];
  const prob = equipProblem(c, id, slot);
  if (prob) return prob;
  slot = slot || slotFor(it, c);
  const got = invTake(inv, id, entry);
  if (!got) return 'Not in inventory';
  if (c.equip[slot] && ITEMS[c.equip[slot]]?.cursed !== 'breaks') invAdd(inv, c.equip[slot], 1, garmentCol(c, slot));
  c.equip[slot] = id;
  wearCol(c, slot, got.col);
  if (it.weapon?.two && c.equip.off) { invAdd(inv, c.equip.off, 1); c.equip.off = null; }
  if (slot === 'main') settleOffHand(c, inv);
  clampVitals(c);
  return null;
}
export function unequip(c, inv, slot) {
  const id = c.equip[slot];
  if (!id) return;
  // a cursed piece (the Crown of Wisdom) does not come off whole: taking it off breaks it
  if (ITEMS[id]?.cursed !== 'breaks') invAdd(inv, id, 1, garmentCol(c, slot));
  c.equip[slot] = null;
  if (slot === 'main') settleOffHand(c, inv);
  clampVitals(c);
  return ITEMS[id]?.cursed === 'breaks' ? 'broken' : null;
}

// Everything the rules read off a piece of equipment, one row per stat, so no item window hides a number
// (two daggers can differ in critical chance; a greatsword trades accuracy for damage). derived() is the
// reader: a field that is not listed here does nothing.
const WC_TEXT = { cloth: 'Cloth', light: 'Light', medium: 'Medium', heavy: 'Heavy' };
const STATUS_SHOWN = { poison: 'Poison', burn: 'Burning', bleed: 'Bleeding', fester: 'Festering (no regeneration, heals halved)', slow: 'Slow', stun: 'Stun', root: 'Rooted', fear: 'Fear', charm: 'Charm', sleep: 'Sleep', blind: 'Blind', wet: 'Soaked', acid: 'Corroded', def_down: 'Defence down', mdef_down: 'Magic defence down', atk_down: 'Attack down', acc_down: 'Accuracy down', silence: 'Silenced', frozen: 'Frozen' };
const TRAINING = { simple: 'Simple', martial: 'Martial', monk: 'Monk', gun: 'Gun (Gunner)' };
const signed = (v) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '±0');
export const resistText = (v) => (v < 0 ? 'absorbs' : v === 0 ? 'immune' : v === 1 ? 'normal' : v < 1 ? `−${Math.round((1 - v) * 100)}%` : `+${Math.round((v - 1) * 100)}% (weak)`);
// Each row: label, value as shown, and n, a number where more is better (none for a trade-off such as range,
// hands or armour weight, which the before -> after preview judges for the actual character).
// grow: what World Savior has grown to (data/canon_items.js saviorMul), shown on its own Damage
// the enchantment keys itemStats has a row of its own for; the rest are shown by a plain row (MOD_NAMES)
const SHOWN_MODS = new Set(['regen', 'mpRegen', 'drain', 'counter', 'atkPct', 'atkFlat', 'presPct', 'move', 'range', 'mpPct', 'immune', 'bane', 'dmgType', 'undying', 'endless', 'traits', 'ignoreDef', 'natkPct', 'thrall', 'when', 'wor', 'gild']);
const MOD_NAMES = { tatkPct: 'Trick power bonus', def: 'Defence', mdef: 'Magic defence', acc: 'Accuracy', eva: 'Evasion', crit: 'Critical chance', fort: 'Fortitude', hpPct: 'Max HP bonus', matkPct: 'Spell power bonus', healPct: 'Healing power bonus', critDmg: 'Critical damage', armorPenalty: 'Armour penalty', killHeal: 'Heal on kill', speed: 'Speed' };
// what a piece can carry that is otherwise a passive (rpg/arts.js): said in the same words as the passive (data/kitlang.js)
const ART_NAMES = { thorns: 'Thorns', cover: 'Shelter', hardy: 'Holds out', tenacity: 'Steady', dmgRed: 'Damage taken' };
// (c: whose hands it would be in, when the card is for someone: a sword uses Intelligence in Rimuru's)
export function itemStats(it, grow = 1, c = null) {
  const out = [], row = (label, value, n, wide) => out.push({ label, value: String(value), n, wide: !!wide });
  if (!it) return out;
  const W = it.weapon;
  if (W) {
    const k = it.savior ? grow : 1, lo = Math.round(it.dmg[0] * k), hi = Math.round(it.dmg[1] * k);
    if (W.unarmed) row('Damage', `+${it.dmg[0]}–${it.dmg[1]} to bare fists`, undefined, true); // added to fists: not comparable with a blade's
    else if (k !== 1) row('Damage', `${lo}–${hi} ${W.dtype} (grown ×${+k.toFixed(2)} from ${it.dmg[0]}–${it.dmg[1]})`, (lo + hi) / 2, true);
    else row('Damage', `${it.dmg[0]}–${it.dmg[1]} ${W.dtype}`, (it.dmg[0] + it.dmg[1]) / 2);
    row('Critical chance', `+${W.crit || 0}%`, W.crit || 0);
    row('Critical damage', `×${W.critMult || 1.5}`, W.critMult || 1.5);
    row('Accuracy', signed(W.acc || 0), W.acc || 0);
    row('Range', W.minRange ? `${W.minRange}–${W.range}` : W.both ? `up close, or up to ${W.range} away` : W.ranged ? `1–${W.range}` : W.range > 1 ? `${W.range} (reach)` : '1');
    row('Hands', W.two ? 'Two' : 'One');
    if (bothArms(W, !!it.instrument)) row('Both arms behind it', 'the damage your attribute and your classes add to each blow counts twice');
    if (affixTimes(it) > 1) row('Affixes', 'each one worked into it counts twice');
    if (W.thrown) row('Thrown', 'from the hand: no point-blank penalty; a pair can be thrown, one from each hand (Two-Weapon Fighting)');
    if (W.pierce) row('Goes through armour', `${Math.round(W.pierce * 100)}% of defence ignored; cannot be deflected`, W.pierce);
    for (const [k, t] of shotRows(W.shot)) row(k, t);
    for (const [k, t] of heftRows(W.heft)) row(k, t);
    if (!OVERHAUL) row('Training', TRAINING[W.cls] || W.cls);
    else { const by = armsTaughtBy(it.instrument ? 'instrument' : W.kind, c); if (by) row('Taught by', by, undefined, true); }
    if (it.kind && WEAPONS[it.kind]) row('Type', WEAPONS[it.kind].name); // techniques that need a dagger, a sword, a bow...
    row('Damage uses', W.sword && swordMind(c) ? 'Intelligence (Rimuru)' : W.stat && !it.instrument ? (() => { const h = OVERHAUL && c ? handStat(c, W.kind) : null; return h ? `${ATTR_NAMES[h]} (yours to use so: ${classNameFor(CLASSES[mainJob(c)], c)})` : W.stat.length > 1 ? `half ${ATTR_NAMES[W.stat[0]]}, half ${ATTR_NAMES[W.stat[1]]}` : ATTR_NAMES[W.stat[0]]; })() : it.instrument ? 'Charisma' : it.kind === 'staff' ? 'Intelligence' : W.magic ? 'Int or Wis (your casting)' : W.ranged ? 'Dexterity' : W.finesse || W.unarmed ? 'Str or Dex, the better' : 'Strength', undefined, true);
  }
  if (it.def) row('Defence', signed(it.def), it.def);
  if (it.mdef) row('Magic defence', signed(it.mdef), it.mdef);
  if (it.eva) row('Evasion', signed(it.eva), it.eva);
  if (it.acc) row('Accuracy', signed(it.acc), it.acc);
  if (it.crit) row('Critical chance', `+${it.crit}%`, it.crit);
  if (it.wc) row('Armour', WC_TEXT[it.wc] || it.wc);
  if (it.matk) row('Spell power', signed(it.matk), it.matk);
  if (it.heal) row('Healing power', signed(it.heal), it.heal);
  if (it.pres) row('Presence', signed(it.pres), it.pres);
  if (it.tatk) row('Trick power', signed(it.tatk), it.tatk); // Trap Trick's card magic (data/trick.js)
  if (it.instrument) row('Instrument', 'needs both hands: a Bard\'s weapon, weak to strike with');
  if (it.bard) row('Bard\'s gear', 'a Bard wears only these', null, true);
  else if (bardGear(it)) row('Bard\'s gear', it.kind === 'fans' ? 'a Bard can fight with them' : 'a Bard can wear it: it raises Presence', null, true);
  if (it.mp) row('Max MP', signed(it.mp), it.mp);
  if (it.hpPct) row('Max HP', `+${Math.round(it.hpPct * 100)}%`, it.hpPct);
  for (const [a, v] of Object.entries(it.attr || {})) row(ATTR_NAMES[a], signed(v), v);
  for (const [k, v] of Object.entries(it.resist || {})) row(k === 'mental' ? 'Mind magic' : `${k[0].toUpperCase() + k.slice(1)} damage`, k === 'mental' && v === 0 ? 'immune (charm, fear, sleep)' : resistText(v), 1 - v, true);
  if (it.disguise) row('Disguise', `${Math.round(it.disguise * 100)}%`, it.disguise);
  if (it.extra) row('Added damage', `+${it.extra[1]} ${it.extra[0]} per hit`, it.extra[1]);
  // (poison, bleeding and burning tick for the weapon's number plus 0.4 for each of the wielder's levels: combat.js applyStatus)
  for (const h of AF.onHitsOf(it)) row('On hit', `${Math.round(h[1] * 100)}% chance: ${STATUS_SHOWN[h[0]] || h[0]} (${h[3] && ['poison', 'bleed', 'burn'].includes(h[0]) ? `${h[3]} + 0.4 × your level a turn, ` : ''}${h[2]} turn${h[2] > 1 ? 's' : ''})`, h[1], true);
  const M = it.mods || {};
  if (M.regen) row('Regeneration', `${Math.round(M.regen * 1000) / 10}% HP per turn, not while festering`, M.regen);
  if (M.mpRegen) row('MP regeneration', `${Math.round(M.mpRegen * 1000) / 10}% MP per turn`, M.mpRegen);
  if (M.drain) row('Life drain', `${Math.round(M.drain * 100)}% of weapon damage`, M.drain);
  if (M.counter) row('Counter chance', `+${Math.round(M.counter * 100)}%`, M.counter);
  if (M.atkPct) row('Damage bonus', `${M.atkPct > 0 ? '+' : '−'}${Math.round(Math.abs(M.atkPct) * 100)}% to every blow`, M.atkPct);
  if (M.atkFlat) row('Damage per hit', `${signed(M.atkFlat)} to every weapon blow`, M.atkFlat);
  if (M.presPct) row('Presence bonus', `+${Math.round(M.presPct * 100)}% Presence`, M.presPct);
  if (M.move) row('Move', signed(M.move), M.move);
  if (M.range) row('Range (bows, guns)', signed(M.range), M.range);
  if (M.mpPct) row('Max MP bonus', `+${Math.round(M.mpPct * 100)}% Max MP`, M.mpPct);
  if (M.immune) row('Immune to', M.immune.map((x) => STATUS_SHOWN[x] || x).join(', '), M.immune.length, true);
  for (const [k, v] of Object.entries(M.bane || {})) row(`Damage vs ${k}`, `+${Math.round(v * 100)}%`, v);
  for (const [k, v] of Object.entries(M.dmgType || {})) row(`${k[0].toUpperCase() + k.slice(1)} damage dealt`, `+${Math.round(v * 100)}%`, v);
  if (M.gild) row('Purse', `+${Math.round(M.gild * 1000) / 10}% damage each time your purse doubles past 1 gold, 10 times at most`, M.gild, true); // (rpg/arts.js PURSE)
  if (M.undying) row('Deathward', 'once a battle, a killing blow leaves you at 1 HP', 1, true);
  if (M.endless) row('Endless stamina', 'SP refills at the start of every turn', 1, true);
  const set = OVERHAUL && setLines(it); // (data/sets.js)
  if (set) { row(`${set.name} set, grade ${['I', 'II', 'III', 'IV', 'V'][it.grade]}`, `two pieces: ${set.two}`, undefined, true); row('Its whole suit', set.all, undefined, true); }
  // a battle trait (rpg/traits.js): named in the label, and what it does in the value, so a comparison shows it gained or lost
  for (const t of M.traits || []) row(`Battle trait: ${TRAITS[t]?.name || t}`, TRAITS[t]?.desc || 'yes', 1, true);
  if (M.ignoreDef) row('Ignores armour', `${Math.round(M.ignoreDef * 100)}% of the target's Defence, every weapon blow`, M.ignoreDef, true);
  if (M.natkPct) row('Nature power', `+${Math.round(M.natkPct * 100)}%`, M.natkPct);
  if (M.thrall) row('Takes your will', 'in battle you act on your own, beyond your orders', -1, true);
  // anything else a piece's enchantment holds still shows (a share as a percentage), so no bonus goes unseen
  for (const [k, v] of Object.entries(M)) {
    if (SHOWN_MODS.has(k) || !v) continue;
    if (ART_NAMES[k]) { const t = ART_TEXT[k](v); row(ART_NAMES[k], t[0].toUpperCase() + t.slice(1), v, true); continue; }
    const name = MOD_NAMES[k] || k.replace(/([A-Z])/g, ' $1').replace(/^./, (x) => x.toUpperCase());
    if (typeof v === 'number') row(name, k.endsWith('Pct') ? `${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}%` : signed(Math.round(v * 100) / 100), v);
    else row(name, Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? Object.entries(v).map(([a, b]) => `${a} ${b}`).join(', ') : 'yes', undefined, true);
  }
  for (const id of it.grants || []) row(`Grants: ${ABILITIES[id]?.name || id}`, `${it.grantsFor ? `Only to a ${CLASSES[it.grantsFor].name}. ` : ''}${ABILITIES[id]?.desc || ABILITIES[id]?.name || id}${ABILITIES[id]?.uses ? ` (${ABILITIES[id].uses === 1 ? 'once' : ABILITIES[id].uses + ' times'} a battle)` : ''}`, 1, true);
  // Raincheck (data/items.js tt_umbrella; rpg/trickery.js tkReflectOdds, combat.js and game.js falls)
  if (it.reflect) row('Turns it back', `${Math.round(it.reflect * 100)}% chance: an arrow, a shot, a thrown weapon or a spell aimed at you hits whoever sent it (not a blow at arm's length, nor a World Item's power)`, it.reflect, true);
  if (it.calms) row('Keeps the Thirst off', 'when Eclipse Form ends, no turn is lost to it', 1, true);
  if (it.noFall) row('Falls', 'no harm from a fall while you hold it', 1, true);
  if (it.charges) row('Charges', `${it.charges} in all; then it is spent`, it.charges);
  if (it.worldItem) row('World Item', 'untouched by other World Items\' powers', 1, true);
  if (it.savior) row('Grows', '+4% damage for good with every blow it lands, in either hand (up to 250 blows)', 1, true); // World Savior (data/canon_items.js)
  if (it.dress) row('Worn by', 'women only', undefined, true); // a dress (data/items.js DRESSES)
  if (it.only) row('Signature', `${OWNER_NAME[it.only] || 'its owner'}'s alone: nobody else can use it`, undefined, true);
  if (it.grow) row(it.only === 'hellsing' ? 'Grows with him' : 'Grows with her', Object.entries(it.grow).map(([k, v]) => `${GROW_NAME[k] || k} +1 every ${Math.round(1 / v)} levels`).join(', '), 1, true);
  if (it.boneArmour) row('Feeds on the mind', `each battle won in it: −1 Intelligence for good, +${BONE.perWin} Defence (up to +${BONE.max})`, undefined, true);
  if (it.avarice) row('Avarice and Generosity', 'stores the XP you earn; pour it into anyone (Use)', undefined, true);
  if (it.cursed) row('Cursed', 'taking it off destroys it', -1, true);
  const U = it.use;
  if (U) { // consumables: what using one actually does
    if (U.dmg) {
      row('Thrown damage', `${Math.round(U.dmg * (U.only && U.mult ? U.mult : 1))} ${U.dtype} (±10%)`, U.dmg);
      row('Harms', U.only ? `only ${U.only.map((t) => ({ undead: 'the undead', demon: 'demons', angel: 'angels', fallen: 'fallen angels' })[t] || t + 's').join(', ').replace(/, ([^,]*)$/, ' and $1')}` : U.dtype === 'negative' ? 'enemies (heals undead, ×1.6 to angels)' : 'enemies only', undefined, true);
      row('Area', U.aoe ? `${U.aoe * 2 + 1}×${U.aoe * 2 + 1} cells` : 'one cell');
      row('Throw range', `${U.range || 4} cells`);
      if (U.status) row('Inflicts', `${U.status[0]} (${Math.round(U.status[1] * 100)}%, ${U.status[2]} turns)`);
    }
    // potions carry positive energy (negative for the dark salve): the wrong kind of creature is hurt instead; food just feeds
    const wrong = U.food ? '' : U.negative ? ' (hurts the living instead)' : ' (hurts undead instead)';
    if (U.heal) row(U.negative ? 'Restores HP (undead)' : 'Restores HP', `${U.heal}${wrong}`, U.heal, !!wrong);
    if (U.healPct) row('Restores HP', `${Math.round(U.healPct * 100)}% of max${wrong}`, U.healPct, true);
    if (U.mp) row('Restores MP', U.mp, U.mp);
    if (U.sp) row('Restores SP', U.sp, U.sp);
    if (U.cure) row('Cures', U.cure.join(', '));
    if (U.cast) row('Casts', `${ABILITIES[U.cast]?.name || U.cast} (at tier strength or better)`, undefined, true);
    if (U.flee) row('Effect', 'your whole party escapes the battle', undefined, true);
    if (U.summon) row('Effect', `${U.summon.n} × ${U.summon.name} (level ${U.summon.lvl}) answer and fight for you to the end of the battle`, undefined, true);
    if (U.hourglass) row('Effect', 'your next super-tier spell this battle goes off at once, with no casting time; those already cast can be cast again; turning it costs no turn', undefined, true);
    // the story's items with a choice in them (game.js specialUse): what each one does, on its card
    const SPECIAL = {
      othersex: ['the drinker becomes the other sex: body, face and voice. Race, levels, name, skills and memories stay', 'Who can drink it', 'you, or anyone with you, but not the story\'s own people or monsters; another draught turns it back'],
      rebirth: ['the one it is burned for becomes a race of your choosing. Job levels stay; racial levels the new race cannot hold are unmade, to be chosen again', 'Who', 'you, or anyone with you of a playable race (not the story\'s own); it burns once'],
      seeds: ['the one who takes them becomes a race of your choosing. Job levels stay; racial levels the new race cannot hold are unmade, to be chosen again', 'Who', 'you, or anyone with you of a playable race (not the story\'s own); used up'],
      caloric: [`ask it for one of: ${CALORIC_ASKS.map((a) => a.label.toLowerCase()).join('; ')}`, 'Used up', 'either way'],
      exchange: [`turns one thing you carry that was never alive (metal, stone, gems, glass, potions) into ${Math.round(EXCHANGE_RATE * 100)}% of its value in coin, anywhere`],
      mirror: ['out in the wild, shows every monster band within 300 paces'],
    }[U.special];
    if (SPECIAL) { row('Effect', SPECIAL[0], undefined, true); if (SPECIAL[1]) row(SPECIAL[1], SPECIAL[2], undefined, true); }
    if (U.keep) row('Never runs out', 'using it does not use it up', undefined, true);
    row('Usable', [U.battle && 'in battle', U.field && 'outside battle'].filter(Boolean).join(' and ') || '—');
  }
  // an Alchemist can fight with it in the weapon hand (data/items.js BREWS; brewWeapon above)
  const B = it.brew;
  if (B && it.type !== 'weapon') {
    row('Alchemist\'s brew', 'an Alchemist can hold it in the weapon hand and throw flasks of it as their attack, none used up', undefined, true);
    row('Brew damage', `${B.dmg[0]}–${B.dmg[1]} ${B.dtype}, +1 / +1 for every 3 / 2 Alchemist levels`, (B.dmg[0] + B.dmg[1]) / 2, true);
    row('Brew range', '1–4, aimed and powered by Intelligence');
    row('Brew effect', B.text, undefined, true);
    for (const h of B.onHits || []) row('Brew on hit', `${Math.round(h[1] * 100)}% chance: ${STATUS_SHOWN[h[0]] || h[0]} (${h[2]} turn${h[2] > 1 ? 's' : ''})`, h[1], true);
    if (B.mend) row('Brew heals', `${B.mend[0]} + ${B.mend[1]} × Alchemist level, to the most hurt ally within 3 cells`, B.mend[0], true);
    if (B.mana) row('Brew restores MP', `${B.mana[0]} + ${B.mana[1]} × Alchemist level to you`, B.mana[0], true);
    if (B.vigor) row('Brew restores SP', `${B.vigor[0]} + ${B.vigor[1]} × Alchemist level to you`, B.vigor[0], true);
  }
  if ((it.lvl || 1) > 1) row('Requires', `level ${it.lvl}`);
  if (it.tier) row('Tier', TIER_NAMES[it.tier] + (it.temper ? ` (tempered +${it.temper})` : ''));
  // what was combined into it (data/affixes.js): already counted in the rows above; these say where it came from
  const grp = AF.groupOf(it), times = affixTimes(it);
  for (const [k, p] of Object.entries(it.affixes || {}).sort((a, b) => b[1] - a[1])) {
    const A = AF.AFFIXES[k], g = AF.gradeOf(p), nx = AF.toNextGrade(p);
    if (A) row(`Affix: ${A.name} ${AF.ROMAN[g]}`, `${A.text(g, grp, times)} · ${p} pt${p === 1 ? '' : 's'}${nx ? `, ${nx} more to ${AF.ROMAN[g + 1]}` : ', the most it holds'}`, undefined, true);
  }
  for (const r of it.resonances || []) { const R = AF.RESONANCES.find((x) => x.id === r.id); if (R) row(`Resonance: ${R.name}`, `${R.needs.map((k) => AF.AFFIXES[k].name).join(' + ')}: ${R.text(r.m * times)}`, undefined, true); }
  if (it.affixes) row('Affix room', `${Object.keys(it.affixes).length} of ${AF.FORGE_SLOTS[ITEMS[it.plain]?.rarity || 'common']}`);
  if (it.essence) { const A = AF.AFFIXES[it.essence.k], g = AF.gradeOf(it.essence.p); row('Essence', `${A.name} ${AF.ROMAN[g]} (${it.essence.p} pts): ${A.text(g, A.on[0])}`, undefined, true); }
  return out;
}
// An item's stats against the one worn in the slot it would go to, row by row: cmp 1 if this item is better
// in that stat, -1 if worse, 0 if the same, null if it is a trade-off. Stats only the worn item has come last
// (losing a bonus is worse; losing a penalty, like a tower shield's evasion, is better).
export function compareItems(it, worn, grow = 1, c = null) {
  const a = itemStats(it, grow, c), b = itemStats(worn, grow, c), bm = new Map(b.map((r) => [r.label, r]));
  const cmp = (x, y) => (x === undefined || y === undefined ? null : Math.sign(Math.round((x - y) * 1000)));
  const out = a.map((r) => {
    const o = bm.get(r.label);
    return { ...r, was: o ? o.value : '—', cmp: o ? (r.n === undefined && o.n === undefined ? (r.value === o.value ? 0 : null) : cmp(r.n, o.n)) : cmp(r.n, 0) };
  });
  for (const o of b) if (!a.some((r) => r.label === o.label)) out.push({ label: o.label, value: '—', n: undefined, was: o.value, wide: o.wide, cmp: o.n === undefined ? null : cmp(0, o.n) });
  return out;
}

// The same, in a few short figures for a card in the pack: what this piece gives, each with how far it is above (up) or
// below (down) what is worn there now (nothing worn: all of it is gained), then what the worn one gives that this one
// does not. note: the powers it has that are not a figure (a trait, a grant, an effect on a hit).
const SHORT_STAT = { 'Goes through armour': 'Armour piercing', 'Magic defence': 'Magic def', 'Critical chance': 'Crit', 'Critical damage': 'Crit damage', 'Damage bonus': 'All damage', 'Strength': 'STR', 'Dexterity': 'DEX', 'Constitution': 'CON', 'Intelligence': 'INT', 'Wisdom': 'WIS', 'Charisma': 'CHA' };
const CARD_SKIP = /^(Hands|Type|Training|Taught by|Damage uses|Armour|Bard's gear|Instrument|Thrown|Weight|Value|Level|Tier|Requires|Worth|Worn by|Signature|Falls|Grows|Its whole suit|World Item|Charges|Cursed|Cures|Effect|Restores|Harms|Area|Throw range|Thrown damage|Inflicts|Casts)/;
export function cardStats(it, worn = null, grow = 1, c = null) {
  const stats = [], note = [], bare = it.type === 'weapon' && !worn;
  for (const r of compareItems(it, worn || {}, grow, c)) {
    if (CARD_SKIP.test(r.label) || / set, grade /.test(r.label)) continue;
    const lost = r.value === '—', name = SHORT_STAT[r.label] || r.label.replace(/^Battle trait: |^Grants: /, '');
    if (r.wide && !/^Damage$/.test(r.label)) { if (r.cmp !== 0) note.push({ name, cmp: lost ? -1 : 1, lost }); continue; }
    if (!lost && !worn && !bare && r.n === 0) continue;
    if ((r.label === 'Critical chance' || r.label === 'Accuracy') && r.n === 0 && !(r.cmp < 0)) continue;
    if (r.label === 'Critical damage' && !r.cmp) continue;
    const v = r.label === 'Damage' && !lost ? r.value.replace(/^(\S+) (\w+)( \(.*)?$/, '$1 $2') : r.label === 'Goes through armour' && !lost ? `${Math.round(r.n * 100)}%` : lost ? String(r.was).replace(/^\+/, '−') : r.label === 'Range' ? String(r.value).replace('up close, or up to ', '1–').replace(' away', '') : r.value;
    stats.push({ name, value: lost ? '' : v, was: lost ? v : r.was, cmp: r.cmp, lost });
  }
  return { stats, note };
}

// The difference between two derived() results, in the sheet's own rounding: what changes, from what to what,
// and whether that is better. Lower is better only for spell failure and damage taken.
export function sheetDiffs(a, b) {
  const out = [], push = (k, label, from, to, better) => out.push({ k, label, from, to, better });
  // as a blow really lands: World Savior's growth counted (hitDamage)
  const ha = hitDamage(a, true), hb = hitDamage(b, true);
  if (ha[0] !== hb[0] || ha[1] !== hb[1] || a.dtype !== b.dtype) push('hit', 'Damage per hit', `${ha[0]}–${ha[1]} ${a.dtype}`, `${hb[0]}–${hb[1]} ${b.dtype}`, hb[0] + hb[1] - ha[0] - ha[1]);
  // the off-hand weapon's follow-up blow (Two-Weapon Fighting)
  const oa = offHit(a, true), ob = offHit(b, true), ot = (o) => (o ? `${o.dmg[0]}–${o.dmg[1]} ${o.dtype}, ${Math.round(o.acc)} acc` : 'none');
  if (ot(oa) !== ot(ob)) push('offhand', 'Off-hand blow', ot(oa), ot(ob), (ob ? ob.dmg[0] + ob.dmg[1] : 0) - (oa ? oa.dmg[0] + oa.dmg[1] : 0));
  for (const [k, label, unit, scale] of SHEET_STATS) {
    if (k === 'hit') continue;
    const r = (d) => (scale ? Math.round((d[k] || 0) * scale * 10) / 10 : Math.round(d[k] || 0));
    const x = r(a), y = r(b);
    if (x !== y) push(k, label, `${x}${unit || ''}`, `${y}${unit || ''}`, k === 'castFail' ? x - y : y - x);
  }
  if (a.critMult !== b.critMult) push('critMult', 'Critical damage', `×${a.critMult}`, `×${b.critMult}`, b.critMult - a.critMult);
  if (a.minRange !== b.minRange) push('minRange', 'Closest target', a.minRange ? `${a.minRange} away` : 'adjacent', b.minRange ? `${b.minRange} away` : 'adjacent', a.minRange - b.minRange);
  for (const k of new Set([...Object.keys(a.resist), ...Object.keys(b.resist)])) {
    const x = a.resist[k] ?? 1, y = b.resist[k] ?? 1;
    if (x !== y) push('resist', k === 'mental' ? 'Mind-affecting magic' : `${k[0].toUpperCase() + k.slice(1)} damage taken`, resistText(x), resistText(y), x - y);
  }
  return out;
}
// What equipping item id would change on c's sheet (id null: taking off what is in slot). Worked out by
// recomputing the character, so weapon training, armour training, a two-handed weapon putting the shield
// away and passives that need a sword, a bow, a shield or no armour are all counted.
export function equipPreview(c, id, slot) {
  const it = ITEMS[id];
  slot = slot || slotFor(it, c);
  const after = { ...c, equip: { ...c.equip } }, replaced = [];
  if (id) {
    if (c.equip[slot]) replaced.push(c.equip[slot]);
    after.equip[slot] = id;
    if (it.weapon?.two && after.equip.off) { replaced.push(after.equip.off); after.equip.off = null; }
  } else after.equip[slot] = null;
  if (slot === 'main') { const gone = settleOffHand(after, null); if (gone) replaced.push(gone); }
  const a = derived(c), b = derived(after);
  const was = new Set(a.passives.filter((p) => p.active).map((p) => p.id)), now = new Set(b.passives.filter((p) => p.active).map((p) => p.id));
  const ta = new Set(a.traits || []), tb = new Set(b.traits || []), ia = new Set(a.immune || []), ib = new Set(b.immune || []);
  const trait = (t) => ({ id: t, name: TRAITS[t]?.name || t, desc: TRAITS[t]?.desc || '' });
  return {
    slot, replaced, diffs: sheetDiffs(a, b),
    traitsOn: [...tb].filter((t) => !ta.has(t)).map(trait), traitsOff: [...ta].filter((t) => !tb.has(t)).map(trait),
    immuneOn: [...ib].filter((x) => !ia.has(x)).map((x) => STATUS_SHOWN[x] || x), immuneOff: [...ia].filter((x) => !ib.has(x)).map((x) => STATUS_SHOWN[x] || x),
    passiveDesc: Object.fromEntries([...a.passives, ...b.passives].map((p) => [p.name, ABILITIES[p.id]?.desc || ''])),
    passivesOn: b.passives.filter((p) => now.has(p.id) && !was.has(p.id)).map((p) => p.name),
    passivesOff: a.passives.filter((p) => was.has(p.id) && !now.has(p.id)).map((p) => p.name),
  };
}

// How the lands of men take somebody: by their race. (Rimuru in his human shape is a man to anybody who looks at him:
// a player who plays as him, sim/asguest.js.)
export const acceptanceOf = (c) => (whoIs(c) === 'rimuru' && c.isPlayer && c.preset && c.preset !== 'rimuru' ? 'accepted' : RACES[c?.race]?.acceptance);

// How well a character hides what they are. 0 = obvious, 1 = perfect.
export function disguiseLevel(c) {
  if (acceptanceOf(c) === 'accepted') return 1;
  let d = 0;
  for (const s of ['head', 'body', 'cloak']) d = Math.max(d, ITEMS[c.equip[s]]?.disguise || 0);
  if (c.equip.cloak && d > 0) d = Math.min(0.95, d + 0.1);
  if (ITEMS[c.equip.body]?.wc === 'heavy' && ITEMS[c.equip.head]?.disguise) d = Math.min(0.95, d + 0.15);
  if (['lizardman', 'orc', 'troll', 'quagoa', 'zern'].includes(c.race)) d *= 0.7; // body shape gives you away
  if (['frost_giant', 'naga', 'birdman'].includes(c.race)) d *= 0.4; // and no cloak hides a giant, a serpent's tail or wings
  if (['death_knight', 'succubus'].includes(c.race)) d *= 0.6; // a Death Knight's size and red eyes; a succubus's wings and horns
  if (c.race === 'ghost') d *= 0.3; // you can see through a ghost
  if (RACES[c.race]?.beast) d = 0; // nothing hides a dragon, or a beast on four legs
  // to the hundredth, so the lines drawn on it hold as written: 0.7 + 0.1 + 0.15 is 0.95 exactly, and the
  // Traveller's Hood alone leaves you 0.3 exposed, not 0.30000000000000004 (which read as "a monster" to anyone
  // checking for more than 0.3)
  return Math.round(d * 100) / 100;
}

// A class's name as c bears it (the tree has his and hers: Swordsman, Swordswoman).
export const className = (id, c) => (CLASSES[id] ? classNameFor(CLASSES[id], c) : id);
// Short build summary like "Fighter 3 / Mage 2".
export function buildLabel(c) {
  if (c.asIs) return 'Their own powers';
  return Object.entries(c.classes).sort((a, b) => b[1] - a[1]).map(([k, l]) => `${className(k, c)} ${l}`).join(' / ') || 'No class';
}

// Ore-Fed Fur (a quagoa's Unique race passive, data/unique.js): eat one piece of ore or metal from the pack. Only the
// tier being eaten counts (iron, then mithril, orichalcum, adamantite); returns an error, or null.
export function eatOre(c, inv, id) {
  if (c?.race !== 'quagoa' || c.monster) return 'Only a quagoa can eat ore';
  const tier = oreTierOf(id);
  if (tier < 0) return 'That is not ore a quagoa can eat';
  const f = furState(c);
  if (!f.next) return 'Your fur is as hard as fur can be';
  if (tier > f.done) return `Your fur is not ready for ${ORE_FUR[tier].name}: eat ${f.next.name} first (${f.have}/${f.next.need})`;
  if (tier < f.done) return `Your fur is past ${ORE_FUR[tier].name}: only ${f.next.name} hardens it now`;
  if (!invTake(inv, id)) return 'You have none';
  c.oreFed ||= {};
  c.oreFed[f.next.id] = (c.oreFed[f.next.id] || 0) + 1;
  return null;
}

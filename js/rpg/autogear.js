// Auto-equip, auto-sell and auto-buy, each with its own settings kept in the save (S.auto). All of it this game's own.
//
// Everything is judged on the character's own sheet (character.js derived): a piece is better if it makes that
// character better at what they do, with their training, their passives (a sword for Sword Mastery, no armour for
// Unarmoured Discipline), a two-handed weapon putting the shield away, and so on. What "better at what they do" means
// is a profile: weights on a handful of measures (STATS). Each character has one: worked out from their classes
// ('auto'), one of the presets, or weights you set yourself ('custom').
//
//   planEquip  the best gear each character can put on from the pack and what they wear, never taking what another
//              of the party has on. What several would put on goes to whoever's build it suits best (fitOf), not to the
//              first in line (#420). Slots can be locked, characters skipped, and there are rules (untrained weapons
//              and armour, disguise, cursed pieces, the least gain worth a swap).
//   planSell   what to sell to a shop, by rules: kinds of thing, rarity, value, pieces that would be an upgrade for
//              someone, spares to keep for each slot, consumables to keep, crafting materials, combined, tempered,
//              story and locked pieces.
//   planBuy    what to buy from a shop for whom: upgrades that beat what they could put on from the pack by enough,
//              within a budget, best gain or best value first, and consumables topped up to the counts you set.
import * as CH from './character.js';
import { ITEMS, RECIPES, WEAPONS, isEquip } from '../data/items.js';
import { ABILITIES } from '../data/abilities.js';
import { CLASSES } from '../data/classes.js';
import { hasTree } from './tree.js';
import { TREE, TREE_CLASSES, raceBase, raceTree } from '../data/tree.js';
import { groupOf, onHitsOf } from '../data/affixes.js';
import { charAI, treeTop, TRAITS } from './traits.js';
import { foldPlan, forgeable } from './forge.js';
import { SETS, SET_SLOTS } from '../data/sets.js';
import { OVERHAUL } from '../data/overhaul.js';
import { suits, isGun, shotWorth, GUN_KINDS } from '../data/guns.js';
import { heftWorth } from '../data/twohands.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const RARITY = ['common', 'fine', 'rare', 'legend', 'divine', 'world'];
export const RARITY_NAMES = { common: 'Common', fine: 'Fine', rare: 'Rare', legend: 'Legendary', divine: 'Divine', world: 'World' };

// ---------------------------------------------------------------------------------------------- scoring
export const STATS = {
  atk: 'Weapon damage (a blow, with accuracy and criticals)', def: 'Defence', mdef: 'Magic defence', eva: 'Evasion', hp: 'Max HP', mp: 'Max MP',
  matk: 'Spell power', natk: 'Nature power', heal: 'Healing power', pres: 'Presence', tatk: 'Trick power', worship: 'Worship power', fort: 'Fortitude', move: 'Move', range: 'Range (bows, guns)',
  sustain: 'Regeneration, life drain and counters', resist: 'Resistances and immunities', disguise: 'Disguise', fail: 'Spell failure in armour (a penalty)',
};
const W = (o) => ({ atk: 0, def: 0, mdef: 0, eva: 0, hp: 0, mp: 0, matk: 0, natk: 0, heal: 0, pres: 0, tatk: 0, worship: 0, fort: 0, move: 0, range: 0, sustain: 0, resist: 0, disguise: 0, fail: 0, ...o });
export const PROFILES = {
  striker: { name: 'Striker', desc: 'Hits hard up close; keeps enough armour to stay standing.', w: W({ atk: 3, def: 0.8, mdef: 0.4, eva: 0.6, hp: 1, mp: 0.1, move: 1, sustain: 1, resist: 0.3, fort: 0.3 }) },
  tank: { name: 'Defender', desc: 'Holds the line: armour, HP and magic defence first.', w: W({ atk: 1, def: 2, mdef: 1, eva: 0.8, hp: 2, sustain: 1, resist: 0.6, fort: 0.6, move: 0.5, pres: 0.3 }) },
  archer: { name: 'Archer', desc: 'Damage at range, and keeping out of reach.', w: W({ atk: 3, range: 1.5, eva: 1, def: 0.5, hp: 0.8, move: 1, sustain: 0.6, resist: 0.3 }) },
  rogue: { name: 'Skirmisher', desc: 'Quick and evasive: criticals, Evasion and Move.', w: W({ atk: 2.5, eva: 1.5, move: 1.2, def: 0.4, hp: 0.7, sustain: 0.8, disguise: 0.3, resist: 0.3 }) },
  arcanist: { name: 'Arcane caster', desc: 'Spell power and MP; no armour that spoils casting.', w: W({ matk: 3, mp: 1.5, mdef: 0.8, hp: 0.8, def: 0.4, eva: 0.4, sustain: 1, fail: 2, resist: 0.4 }) },
  healer: { name: 'Healer', desc: 'Healing power and MP, and lasting the fight.', w: W({ heal: 3, mp: 1.5, mdef: 0.8, hp: 0.9, def: 0.6, eva: 0.4, sustain: 1, pres: 0.3, fail: 2, resist: 0.4 }) },
  druid: { name: 'Nature caster', desc: 'Nature power and healing, MP to cast them.', w: W({ natk: 2.5, heal: 1, mp: 1.5, mdef: 0.8, hp: 0.9, def: 0.5, eva: 0.4, sustain: 1, fail: 2, resist: 0.4 }) },
  bard: { name: 'Bard', desc: 'Presence for songs and words, then staying alive.', w: W({ pres: 3, mp: 0.3, hp: 0.8, def: 0.5, eva: 0.7, atk: 0.6, mdef: 0.5, sustain: 0.6, fail: 1 }) },
  trickster: { name: 'Trickster', desc: 'Trick power for cards and stage magic, then quick feet and MP.', w: W({ tatk: 3, mp: 1, eva: 1.2, hp: 0.8, def: 0.4, mdef: 0.5, move: 1, sustain: 0.8, disguise: 0.2, resist: 0.3 }) },
  // spell and blade both: Rimuru, whose swords strike with Intelligence. With a sword in hand he is only ever given another
  // sword (keepsSword); with a staff, or nothing, whatever is best for him
  spellsword: { name: 'Magic swordsman', desc: 'Spell power first, then the blow of the blade. A sword in hand is only changed for a better sword.', sword: true, w: W({ matk: 3, atk: 2, mp: 1, mdef: 0.8, hp: 1, def: 0.6, eva: 0.6, move: 0.8, sustain: 1, fail: 2, resist: 0.4 }) },
  balanced: { name: 'Balanced', desc: 'A little of everything.', w: W({ atk: 1.5, def: 1, mdef: 0.7, eva: 0.7, hp: 1, mp: 0.5, matk: 0.7, natk: 0.4, heal: 0.4, pres: 0.3, move: 0.8, sustain: 0.8, resist: 0.5, fort: 0.4, fail: 0.5 }) },
};
// What someone's build works with (#420): the skills their classes have taught them, each counted by how far they have gone
// in the class it comes from (their main line whole, three levels of another job hardly at all; an advancement's and an
// awakening's skills more than a base's). Returns { share: { atk, matk, ... } of 1, needs: [{ p, w, R }] }: what those
// skills draw their strength from, and what each needs in hand. null when nothing is known of it (a monster, no class yet).
export const POWERS = ['atk', 'matk', 'natk', 'heal', 'pres', 'tatk', 'worship'];
const STEP = { base: 1, adv: 1.5, wake: 2.5 };
// what a skill draws on, as rpg/combat.js spellPower and attackCalc have it ('best': whatever they are best at)
function powerOf(A) {
  if (A.school === 'trick') return 'tatk';
  if (A.school === 'worship') return 'worship';
  if (A.best) return 'best';
  if (A.kind === 'melee' || A.kind === 'ranged' || (A.power && !A.stat)) return A.power ? 'atk' : null;
  if (!A.power && !A.base && !A.status?.length) return null;
  if (A.stat === 'heal' || A.school === 'divine') return 'heal';
  if (A.school === 'nature' || A.school === 'spirit') return 'natk';
  if (A.school === 'song') return 'pres';
  return A.stat || A.kind === 'spell' || A.kind === 'heal' ? 'matk' : null;
}
// ---- The class someone is dressed for (the owner's request, #421) ----
// Auto-equip asks which class you are looking for: any job's base, one of its advancements or true awakenings, or the same
// of their race. What is chosen is kept for each (S.auto.chars[...].aim, a class id) until it is changed; without one they
// are dressed for what they have learned. The gear is then judged as if they had walked that road to its end and no
// other: by what its skills draw on and need in hand, and with only its own kinds of weapon.
// The bases to choose from: { jobs, race }, those they have levels in first.
export function aimBases(c) {
  const open = (l) => l.filter((k) => !CH.classBar(c, k)), lv = (k) => roadLevels(c, k), base = raceBase(CH.classRace(c));
  const race = base ? open([base]) : CH.shortLine(c).concat(Object.keys(c.classes || {}).filter((k) => CLASSES[k]?.racial && !CLASSES[k].tree)).filter((k, i, l) => l.indexOf(k) === i);
  return { jobs: open([...Object.keys(TREE.own), ...Object.keys(TREE.job)]).map((k, i) => [k, i]).sort((a, b) => lv(b[0]) - lv(a[0]) || a[1] - b[1]).map(([k]) => k), race };
}
// What a base opens into: [[advancement, awakening], ...]
export const aimTree = (c, base) => ((TREE.job[base] || TREE.own[base] || raceTree(base))?.adv || []).filter(([a]) => !CH.classBar(c, a));
export function roadTo(id, c = null) {
  const line = c && CLASSES[id]?.racial && !CLASSES[id].tree ? CH.shortLine(c) : [];
  if (line.includes(id)) return line.slice(0, line.indexOf(id) + 1);
  const out = [];
  for (let k = id; k && CLASSES[k]; k = CLASSES[k].tree?.up) out.unshift(k);
  return out;
}
const roadLevels = (c, base) => Object.entries(c.classes || {}).reduce((n, [k, l]) => n + (k === base || TREE_CLASSES[k]?.tree.root === base ? l : 0), 0);
export function aimOf(A, c) {
  const cc = charCfg(A, c), id = cc.profile === 'auto' && cc.aim;
  if (!id || !CLASSES[id] || CH.classBar(c, id)) return null;
  const { jobs, race } = aimBases(c), root = roadTo(id)[0];
  return (CLASSES[id].racial ? race : jobs).includes(root) ? id : null;
}
// (id null: for what they are now)
export function setAim(A, c, id) { const cc = charCfg(A, c); cc.aim = id || null; if (id) cc.profile = 'auto'; }
// The settings with nobody's choice in them: how your people at the guild and the lair are dressed.
export const withoutAims = (A) => ({ ...A, chars: Object.fromEntries(Object.entries(A.chars || {}).map(([k, v]) => [k, { ...v, aim: null }])) });
// The choice as the scoring sees it, by their classes object, which every copy of them in other gear shares: { id, arms }.
// Set by weightsFor; arms: the class's own weapons, while they have one of them to put on (armAim), else null.
const aims = new WeakMap(), ROADS = new Map();
const aimed = (c) => (c?.classes && aims.get(c.classes)?.id) || null;
function classesOf(c) {
  const id = aimed(c);
  if (!id) return c.classes || {};
  if (!ROADS.has(id)) ROADS.set(id, Object.fromEntries(roadTo(id, c).map((k) => [k, CLASSES[k].max])));
  return ROADS.get(id);
}
function armAim(c, A, ids) {
  const a = c.classes && aims.get(c.classes), arms = a && aimArms(c, a.id);
  if (a) a.arms = arms && [...ids, ...Object.values(c.equip || {})].some((id) => ITEMS[id]?.type === 'weapon' && armFits(arms, id) && allowed(c, id, 'main', A.equip, c.equip.main)) ? arms : null;
}
const armKindOf = (it) => it?.weapon?.kind || (it?.brew ? 'brew' : it?.kind || { Instrument: 'instrument', 'Deck of Cards': 'cards' }[it?.weapon?.name]) || null;
// (the two lines of a race that go by their weapon: for whoever is trained with it)
const RACE_ARMS = { ra_skeleton_archer: ['shortbow', 'longbow'], ra_gunner_frame: GUN_KINDS };
// The weapons a class fights with: { kinds, needs }: what its base and advancement teach, and, where most of the
// advancement's blows are made with one kind (a Gunner's shots), that, for its awakening too. null for most of a race's classes: whatever
// their jobs have trained them with.
const ARMS = new Map();
export function aimArms(c, id) {
  const own = roadTo(id).map((k) => RACE_ARMS[k]).find(Boolean);
  if (own) return { kinds: new Set(own), needs: [], race: true };
  if (!id || CLASSES[id]?.racial) return null;
  const key = `${id}|${c.sex}|${CH.classRace(c)}`;
  if (!ARMS.has(key)) {
    const road = roadTo(id), kinds = new Set(road.flatMap((k) => TREE_CLASSES[k]?.weapons || [])), needs = [];
    let blows = 0;
    for (const k of road.slice(1, 2)) for (const x of Object.values(CLASSES[k].grants || {}).flat().flatMap((i) => CH.slotOptions(c, k, i))) {
      const B = ABILITIES[CH.slotForm(c, k, x)];
      if (!B?.power || B.kind === 'passive' || powerOf(B) !== 'atk') continue;
      blows++;
      if (B.requires?.weapon || B.requires?.unarmed) needs.push(B.requires);
    }
    ARMS.set(key, kinds.size ? { kinds, needs: needs.length * 2 > blows ? needs : [] } : null);
  }
  return ARMS.get(key);
}
const armFits = (arms, id) => { const it = ITEMS[id], W = it?.weapon || {}; return arms.kinds.has(armKindOf(it)) && (!arms.needs.length || arms.needs.some((R) => (R.unarmed && W.unarmed) || (R.weapon && suits(R.weapon, W.vis)))); };
export const aimFits = (c, id, item) => { const arms = aimArms(c, id); return !arms || (item ? ITEMS[item]?.type === 'weapon' && armFits(arms, item) : arms.kinds.has('wraps')); };
// ... their names, for the window ('pistol', 'musket')
export const aimArmNames = (c, id) => { const arms = aimArms(c, id); return arms ? [...arms.kinds].filter((k) => { const W = WEAPONS[k]; return !arms.needs.length || !W || arms.needs.some((R) => (R.unarmed && W.unarmed) || (R.weapon && suits(R.weapon, W.vis))); }) : []; };
const lineOf = (k) => CLASSES[k]?.tree?.root || k;
const linesOf = (classes) => { const n = {}; for (const [k, l] of Object.entries(classes)) if (CLASSES[k]?.tree?.side !== 'pet') n[lineOf(k)] = (n[lineOf(k)] || 0) + l; return n; };
const builds = new WeakMap(); // their classes -> { key, build } (a copy with other gear on shares them): worked out again when what they have learned changes
export function buildOf(c) {
  const aim = aimed(c), classes = classesOf(c), key = `${aim || ''}|${Object.entries(c.classes || {}).join()}|${Object.entries(c.rolls || {}).join()}|${Object.values(c.attrs || {}).join()}`, was = c.classes && builds.get(c.classes);
  if (was?.key === key) return was.build;
  const n = linesOf(classes), top = Math.max(1, ...Object.entries(n).filter(([k]) => !CLASSES[k]?.racial).map(([, l]) => l));
  const got = new Map();
  for (const [k, l] of Object.entries(classes)) {
    const C = CLASSES[k];
    if (!C || C.tree?.side === 'pet') continue; // (what a guest's beast knows is the beast's)
    const w = Math.min(1, n[lineOf(k)] / top) * (STEP[C.tree?.step] || 1);
    for (const [lv, ids] of Object.entries(C.grants || {})) if (l >= +lv) for (const i of ids) {
      // (of a level they have not taken, for a class chosen for them: any of the three it offers)
      const pick = CH.slotPick(c, k, i), take = !aim || ((c.classes?.[k] || 0) >= +lv && ABILITIES[pick]) ? [pick] : CH.slotOptions(c, k, i).map((x) => CH.slotForm(c, k, x));
      for (const id of take) {
        const A = ABILITIES[id], p = A && A.kind !== 'passive' && powerOf(A);
        if (p) got.set(id, { p, w: Math.max(w / take.length, got.get(id)?.w || 0), R: A.requires || (A.tk && !A.cat ? { weapon: ['cards'] } : null) });
      }
    }
  }
  const needs = [...got.values()];
  const heart = aim && CLASSES[aim].racial && grownFor(c, aim); // (what a race's class makes them good at)
  if (heart && needs.some((x) => x.p === 'best') && heart !== 'con') {
    const d = heart === 'wis' ? CH.derived({ ...c, equip: {} }) : null, p = { int: 'matk', cha: 'pres', wis: d && d.heal > d.natk ? 'heal' : 'natk' }[heart] || 'atk';
    for (const x of needs) if (x.p === 'best') x.p = p;
  }
  if (needs.some((x) => x.p === 'best')) { // the magic the rest of their skills use, if they have any; else whatever they are best at with empty hands
    const n = {};
    for (const x of needs) if (x.p !== 'best' && x.p !== 'atk') n[x.p] = (n[x.p] || 0) + x.w;
    let v = n;
    if (!Object.keys(n).length) { const d = CH.derived({ ...c, equip: {} }); v = { atk: d.patk, matk: d.matk, natk: d.natk, heal: d.heal, pres: d.pres }; }
    const b = Object.keys(v).sort((x, y) => (v[y] || 0) - (v[x] || 0))[0];
    for (const x of needs) if (x.p === 'best') x.p = b;
  }
  const all = needs.reduce((s, x) => s + x.w, 0), share = {};
  for (const x of needs) share[x.p] = (share[x.p] || 0) + x.w / all;
  // what they are trained to fight with: the chosen class's road, or for a race's class the jobs they have
  const jobs = heart ? linesOf(c.classes || {}) : n, arms = { classes: heart ? c.classes || {} : classes, lines: jobs, top: heart ? Math.max(1, ...Object.entries(jobs).filter(([k]) => !CLASSES[k]?.racial).map(([, l]) => l)) : top };
  const build = all ? { share, needs, arms } : null;
  if (c.classes) builds.set(c.classes, { key, build });
  return build;
}
// How far their build can use what is in hand, for each power: 1 when every skill that draws on it works with this weapon
// and it is one their main job is trained to fight with; less for each skill it leaves idle, and for a weapon only a
// job they have barely touched teaches (a Gunslinger's rapier). The plain blow is always left, so never below HELD.
const HELD = 0.3;
const lacks = (d, R) => { // (as rpg/combat.js gearNeeds)
  if (!R) return false;
  const g = d.weapon.weapon || {};
  if (R.shield && !d.shield) return true;
  if (R.unarmed && g.unarmed) return false;
  if (R.weapon) return !suits(R.weapon, g.vis);
  if (R.unarmed) return true;
  if (R.melee && d.ranged && !d.both) return true;
  return !!R.edged && !(d.dtype === 'slash' || d.dtype === 'pierce');
};
function trained(c, B, kind) {
  const T = B.arms;
  if (!kind || !hasTree(T)) return 1;
  const l = Object.keys(T.classes).filter((k) => T.classes[k] > 0 && CLASSES[k]?.weapons?.includes?.(kind)).map((k) => T.lines[lineOf(k)]);
  return l.length ? Math.min(1, Math.max(...l) / T.top) : 0;
}
const WRONG = 0.05; // (what is not the chosen class's weapon at all, while there is one that is)
export function holdOf(c, d) {
  const B = (aimed(c) || (!c.monster && !CH.swordMind(c))) && buildOf(c), out = {};
  for (const p of POWERS) out[p] = 1;
  out.off = 1;
  if (!B || CH.noHands(c)) return out;
  const all = {}, idle = {};
  for (const x of B.needs) { all[x.p] = (all[x.p] || 0) + x.w; if (lacks(d, x.R)) idle[x.p] = (idle[x.p] || 0) + x.w; }
  for (const p in all) out[p] = 1 - (idle[p] || 0) / all[p];
  const t = (w) => 0.5 + 0.5 * (w && !w.unarmed ? trained(c, B, w.kind) : trained(c, B, 'wraps'));
  out.off = HELD + (1 - HELD) * t(ITEMS[c.equip?.off]?.weapon);
  out.atk *= t(d.weapon.weapon);
  for (const p of POWERS) out[p] = HELD + (1 - HELD) * out[p];
  const arms = aims.get(c.classes)?.arms;
  if (arms) {
    const main = c.equip?.main, off = c.equip?.off;
    if (main ? !armFits(arms, main) : !arms.kinds.has('wraps')) for (const p of POWERS) out[p] *= WRONG;
    if (ITEMS[off]?.type === 'weapon' && !armFits(arms, off)) out.off *= WRONG;
  }
  return out;
}
// The profile a character's classes call for: by what their own skills draw on where that is magic of some kind, else by how
// the job fights.
const BY_POWER = { matk: 'arcanist', natk: 'druid', heal: 'healer', worship: 'healer', pres: 'bard', tatk: 'trickster' };
export function autoProfile(c, d = CH.derived(c)) {
  const aim = aimed(c), classes = classesOf(c);
  if (!aim && CH.swordMind(c)) return 'spellsword'; // Rimuru (his evolutions are no class the lists below know)
  const B = (aim || (!c.monster && hasTree(c))) && buildOf(c);
  if (aim && CLASSES[aim].racial) return raceProfile(c, aim, B);
  if (B) {
    if (treeTop(classes) === 'jb_bard') return 'bard'; // (a Dancer's fans too)
    // the magic most of their skills draw on; twice as much of it as blows where the job fights hand to hand (a Magic Swordsman
    // stays with the blade, a Defender who can also hearten people stays behind the shield)
    const best = Object.keys(B.share).filter((p) => p !== 'atk' && p !== 'pres').sort((a, b) => B.share[b] - B.share[a])[0];
    if (best && B.share[best] > (B.share.atk || 0) * (['defender', 'brute', 'flanker'].includes(charAI(classes, false)) ? 2 : 1)) return BY_POWER[best];
    if (treeTop(classes) === 'jb_swordsman' && (aim || !d.ranged)) return classes.ja_blade_dancer > 0 ? 'rogue' : 'striker'; // (they hold the line in a fight, but it is the blade they live by)
  }
  // (under the class tree, by the job they are: rpg/traits.js treeTop)
  const top = { jb_ranger: 'ranger', jb_bard: 'bard', jb_druid: 'shaman' }[treeTop(classes)] || Object.entries(classes).sort((a, b) => b[1] - a[1])[0]?.[0];
  // a ranger or gunner fights at range whatever is in hand now; anyone else holding a bow fights as an archer too
  const st = charAI(classes, (!aim && d.ranged) || top === 'ranger' || top === 'gunner' || (B && shoots(B)));
  if (st === 'skirmish') return 'archer';
  if (B && (st === 'caster' || st === 'support')) return !aim && d.ranged ? 'archer' : 'striker'; // (a job of magic, but all they have learned of it is blows)
  if (st === 'support') return top === 'bard' ? 'bard' : top === 'shaman' ? 'druid' : 'healer';
  if (st === 'caster') return (d.cast?.nature || 0) > (d.cast?.arcane || 0) ? 'druid' : 'arcanist';
  if (st === 'flanker') return 'rogue';
  if (st === 'defender') return 'tank';
  return 'striker';
}
// ... of a class of their race: by what it makes them good at (what they gain at each of its levels), and by its skills
const grownFor = (c, id) => { const G = CH.growthOf(CLASSES[id], c) || {}, l = ['str', 'dex', 'con', 'int', 'wis', 'cha'].filter((a) => G[a] > 0).sort((a, b) => G[b] - G[a]); return l[0] === 'str' && G.con >= 0.8 * G.str ? 'con' : l[0] || 'con'; };
function raceProfile(c, id, B) {
  let a = grownFor(c, id);
  if (roadTo(id).some((k) => RACE_ARMS[k]) || (B && shoots(B))) return 'archer';
  const S = B?.needs.length > 3 ? B.share : {}, best = Object.keys(S).filter((p) => p !== 'atk' && p !== 'pres').sort((x, y) => S[y] - S[x])[0];
  if ((S.atk || 0) > 0.5 && !['str', 'dex', 'con'].includes(a)) { const G = CH.growthOf(CLASSES[id], c); a = ['str', 'dex', 'con'].sort((x, y) => (G[y] || 0) - (G[x] || 0))[0]; }
  if (a === 'str') return 'striker';
  if (a === 'con') return 'tank';
  if (a === 'dex') return treeTop(c.classes) === 'jb_ranger' ? 'archer' : 'rogue';
  return BY_POWER[best] || (a === 'wis' ? 'druid' : 'arcanist');
}
// Whether most of their blows are shots (an Arcane Archer's, with a bow in hand or not yet).
const SHOOTS = (v) => v === 'bow' || v === 'crossbow' || isGun(v);
const shoots = (B) => { const l = B.needs.filter((x) => x.p === 'atk'), w = (a) => a.reduce((s, x) => s + x.w, 0); return w(l.filter((x) => x.R?.weapon?.every(SHOOTS))) > w(l) / 2; };
// The profile's weights bent to the build: whatever else their skills draw on counts by its share beside the main power (a Red
// Mage's spells beside the rapier, a Shapeshifter's claws beside nature's). A spell caster's blows count for less than
// their share, for a weapon's numbers run higher than a spell's.
function bent(id, c) {
  const w = { ...PROFILES[id].w }, B = (aimed(c) || (!c.monster && id !== 'spellsword' && hasTree(c))) && buildOf(c);
  if (!B) return w;
  const main = Object.keys(B.share).sort((a, b) => B.share[b] - B.share[a])[0], own = Math.max(...POWERS.map((p) => w[p]));
  for (const p of POWERS) {
    const k = B.share[p] / B.share[main];
    if (!(k >= 0.2)) continue;
    const v = own * k * (p === 'atk' && !(PROFILES[id].w.atk >= 1) ? (id === 'bard' ? 0.3 : 0.6) : 1);
    if (v > w[p]) w[p] = v;
  }
  return w;
}
// What a Bard's instrument traits are worth, in Presence: a song back sooner most of all.
const SONG_GEAR = { encore: 6, carry: 4, resonance: 4, harmony: 4 };
const songGear = (traits = []) => [...new Set(traits)].reduce((s, t) => s + (SONG_GEAR[t] || 0), 0);
// The measures a profile weighs, read off a derived sheet.
// held: how far their build can use what is in hand (holdOf; explainGain sets it apart)
export function statVector(c, d, held = holdOf(c, d)) {
  const h = CH.hitDamage(d, true), avg = (h[0] + h[1]) / 2 + (d.extra ? d.extra[1] : 0); // World Savior as it has grown
  const hitP = clamp((d.acc - 20) / 100, 0.25, 0.97), critF = 1 + clamp(d.crit, 0, 100) / 100 * Math.max(0, d.critMult - 1);
  let atk = avg * hitP * critF * (1 + 0.5 * ((d.pierce || 0) + (d.ignoreDef || 0)));
  atk *= shotWorth(d.shot, d.crit) * heftWorth(d.heft); // how a gun fires (data/guns.js), what a two-handed weapon does besides (data/twohands.js)
  for (const h of onHitsOf(d)) atk += h[1] * 10;
  // the class tree's battle passives, from an armour set (rpg/sets.js) or a class: roughly what each comes to in a fight
  const X = d.art || {}, x = (k) => X[k] || 0;
  const hitK = 1 + x('skillPct') * 0.7 + x('momentum') * 2 + x('opener') * 0.3 + x('finisher') * 0.25 + x('exploit') * 0.5 + x('packDmg') + x('lone') * 0.3 + x('farDmg') * 2 + x('runDmg') * 2 + x('echo') * 0.4 + x('areaPct') * 0.3 + x('bigDmg') * 0.4 + x('lastStand') * 0.35 + x('dotPct') * 0.25 + x('ailPct') * 0.2 + x('fresh') * 0.4 + x('thrift') * 0.2;
  const o = CH.offHit(d, true);
  let off = 0;
  if (o) off += ((o.dmg[0] + o.dmg[1]) / 2) * clamp((o.acc - 20) / 100, 0.25, 0.97);
  if (d.offhand) off += (d.offhand.extra?.[1] || 0) * hitP + onHitsOf(d.offhand).reduce((n, h) => n + h[1] * 10, 0); // (its skills carry them)
  // each kind of damage taken: 1 is normal, 0.5 half, 0 none, below 0 healed by it
  const resist = Object.values(d.resist || {}).reduce((s, v) => s + clamp(1 - v, -1, 1.5), 0) * 4 + (d.immune?.length || 0) * 1.5;
  return {
    // an instrument's trait (rpg/traits.js) is worth Presence to someone with songs to sing
    atk: (atk * held.atk + off * held.off) * hitK, def: d.def + x('dmgRed') * 60 + x('cover') * 25 + x('thorns') * 15 + x('hardy') * 12, mdef: d.mdef, eva: d.eva, hp: d.maxHp / 8, mp: (d.maxMp / 8) * (1 + x('thrift')), matk: d.matk * hitK * held.matk, natk: d.natk * hitK * held.natk, heal: d.heal * held.heal * (1 + x('fresh') * 0.4 + x('thrift') * 0.2), tatk: (d.tatk || 0) * hitK * held.tatk, worship: (d.worship || 0) * held.worship * (1 + x('thrift') * 0.2), pres: d.pres * held.pres + x('inspire') * 60 + x('summonPct') * 20 + x('tenacity') * 8 + x('first') * 2 + (CH.bardLevels(c) > 0 ? songGear(d.traits) : 0), fort: d.fort,
    move: d.move * 2, range: d.ranged ? 4 + d.range : 0, sustain: ((d.regen || 0) + (d.mpRegen || 0) + (d.drain || 0) * 0.5 + (d.counter || 0) * 0.5) * 100,
    resist, disguise: CH.disguiseLevel(c) * 10, fail: -(d.castFail || 0) * 100,
  };
}

// ---------------------------------------------------------------------------------------------- settings
export const EQUIP_DEFAULTS = { minGain: 0.5, untrainedWeapons: false, untrainedArmour: false, keepDisguise: true, noCursed: true, share: false, shareFollowers: true, shareLair: true };
export const SELL_DEFAULTS = {
  cats: { weapon: true, armour: true, trinket: true, essence: false, material: false, consumable: false, scroll: false, book: false, tool: false, trade: false },
  maxRarity: 'fine', keepUpgrades: true, upgradeGain: 1, keepSpares: 0, keepFold: false, keepConsumables: 5, keepCrafting: true,
  keepCombined: true, keepTempered: true, keepStory: true, minValue: 0, maxValue: 0,
};
export const BUY_DEFAULTS = {
  equip: true, restock: true, budgetPct: 50, reserve: 1000, maxEach: 0, minGain: 3, rank: 'gain', maxPerChar: 3, equipNow: true, trainedOnly: true,
  stock: { potion_minor: 5, potion_healing: 3, mana_potion: 3, antidote: 2, rations: 5 },
};
export const CHAR_DEFAULTS = { profile: 'auto', w: null, skip: false, aim: null }; // aim: the class they are dressed for (setAim)
// The settings in the save, filled in with defaults (and kept there, so changes stick).
export function autoCfg(S) {
  const A = S.auto ||= {};
  A.equip = { ...EQUIP_DEFAULTS, ...(A.equip || {}) };
  A.sell = { ...SELL_DEFAULTS, ...(A.sell || {}), cats: { ...SELL_DEFAULTS.cats, ...(A.sell?.cats || {}) } };
  A.buy = { ...BUY_DEFAULTS, ...(A.buy || {}), stock: { ...(A.buy?.stock || BUY_DEFAULTS.stock) } };
  A.chars ||= {};
  return A;
}
export const charKey = (c) => (c.isPlayer ? 'player' : c.id);
export function charCfg(A, c) {
  const k = charKey(c);
  // each its own object (a shared default would lock one slot for everyone)
  const was = A.chars[k];
  if (!was || was.profile === undefined) A.chars[k] = { ...CHAR_DEFAULTS, ...(was || {}), locked: { ...(was?.locked || {}) } };
  else was.locked ||= {};
  return A.chars[k];
}
// The weights a character is judged by, and the profile they come from.
export function weightsFor(A, c) {
  const cc = charCfg(A, c), aim = aimOf(A, c);
  if (c.classes && aimed(c) !== aim) { if (aim) aims.set(c.classes, { id: aim, arms: null }); else aims.delete(c.classes); }
  if (cc.profile === 'custom') return { id: 'custom', w: W(cc.w || PROFILES.balanced.w) };
  if (cc.profile !== 'auto' && PROFILES[cc.profile]) return { id: cc.profile, w: PROFILES[cc.profile].w };
  const id = autoProfile(c);
  return { id, w: bent(id, c), aim };
}
// Is this weapon one a sword profile (PROFILES.sword) leaves alone? Only while a sword is in hand: he used to be given a sword
// whatever he held, and the Aeonwell was put away for one that made him weaker (#400).
const isSword = (id) => !!ITEMS[id]?.weapon?.sword;
const keepsSword = (A, c) => isSword(c.equip.main) && !!PROFILES[weightsFor(A, c).id]?.sword;
const notHisBlade = (A, c, id) => ITEMS[id]?.type === 'weapon' && !isSword(id) && keepsSword(A, c);
export function score(c, w, equip = c.equip) {
  const sim = equip === c.equip ? c : { ...c, equip };
  return rate(w, statVector(sim, CH.derived(sim)));
}
const gainPct = (a, b) => ((b - a) / Math.max(1, Math.abs(a))) * 100;
// A piece on a shop's shelf, for the party it would go to (every shop shows it, ui.js shelfHTML): the level it needs,
// and for each of chars (those who wear gear), why they can't put it on (equipProblem), or how much stronger it would
// make them than what they have on now: auto-equip's own measure (explainGain, their profile's weights, in %), and
// the slot that is measured in (a second weapon can be best in the off hand). null if it is not equipment.
export function shelfGear(chars, A, id) {
  const it = ITEMS[id];
  if (!isEquip(it)) return null;
  return {
    lv: it.lvl || 1,
    who: chars.map((c) => {
      const why = CH.equipProblem(c, id), ex = why ? null : explainGain(c, A, id);
      return { c, why, gain: ex ? ex.gain : null, slot: ex?.slot || CH.slotFor(it, c) };
    }),
  };
}
// Why auto-equip rates item id as it does for c (the ▲ +n% in the pack): the slot it would go in, the gain, and each
// measure's share of it in points of that gain, largest first. A Bard's instrument trait is its own line (it is
// counted as Presence: SONG_GEAR). null if it cannot be worn.
export function explainGain(c, A, id) {
  const it = ITEMS[id];
  if (!c || c.form || !CH.wearsGear(c) || !isEquip(it) || notHisBlade(A, c, id)) return null;
  const { id: prof, w } = weightsFor(A, c);
  const da = CH.derived(c), ha = holdOf(c, da), va = statVector(c, da, ha), base = Object.keys(w).reduce((s, k) => s + (w[k] || 0) * (va[k] || 0), 0);
  const slots = it.type === 'acc' ? ['acc1', 'acc2'] : it.type === 'weapon' ? ['main', 'off'] : [CH.slotFor(it, c)];
  let best = null;
  for (const slot of slots) {
    if (!slot || !fitsSlot(it, slot, c) || CH.equipProblem(c, id, slot)) continue;
    const [e, freed] = put(c, c.equip, slot, id), sim = { ...c, equip: e }, db = CH.derived(sim), hb = holdOf(sim, db), vb = statVector(sim, db, hb), vh = statVector(sim, db, { ...hb, ...Object.fromEntries(POWERS.map((p) => [p, ha[p]])) });
    const parts = [], per = (x) => (x / Math.max(1, Math.abs(base))) * 100;
    const bard = CH.bardLevels(aimed(c) ? { classes: classesOf(c) } : c) > 0, song = (d) => (bard ? songGear(d.traits) : 0);
    for (const k of Object.keys(w)) {
      if (!w[k]) continue;
      let dv = (vh[k] || 0) - (va[k] || 0); // (as well held as what they have now; how much better or worse they can use it is a line of its own)
      if (k === 'pres' && bard) {
        const ds = song(db) - song(da);
        if (ds) {
          const tn = (d) => [...new Set(d.traits || [])].filter((t) => SONG_GEAR[t]);
          const on = tn(db).filter((t) => !tn(da).includes(t)), off = tn(da).filter((t) => !tn(db).includes(t));
          const name = (t) => `${TRAITS[t]?.name || t} (worth ${SONG_GEAR[t]} Presence to a Bard's songs)`;
          parts.push({ k: 'song', label: [on.length ? `gains ${on.map(name).join(', ')}` : '', off.length ? `loses ${off.map(name).join(', ')}` : ''].filter(Boolean).join('; '), pts: per(w[k] * ds) });
          dv -= ds;
        }
      }
      if (Math.abs(dv) > 1e-9) parts.push({ k, label: STATS[k] || k, pts: per(w[k] * dv) });
    }
    const held = Object.keys(w).reduce((n, k) => n + (w[k] || 0) * ((vb[k] || 0) - (vh[k] || 0)), 0);
    if (Math.abs(held) > 1e-9) parts.push({ k: 'hold', label: held > 0 ? 'Suits their classes: more of their skills work with it' : 'Suits their classes less: some of their skills or training need something else in hand', pts: per(held) });
    parts.sort((x, y) => Math.abs(y.pts) - Math.abs(x.pts));
    const gain = gainPct(base, base + parts.reduce((s, p) => s + p.pts * Math.max(1, Math.abs(base)) / 100, 0));
    if (!best || gain > best.gain) best = { slot, gain, parts: parts.filter((p) => Math.abs(p.pts) >= 0.05), freed, profile: PROFILES[prof]?.name || 'Your own weights' };
  }
  return best;
}

// ---------------------------------------------------------------------------------------------- auto-equip
const ORDER = ['main', 'off', 'body', 'head', 'hands', 'feet', 'cloak', 'acc1', 'acc2'];
// Could the item go in this slot at all (before the character's own problems)?
function fitsSlot(it, slot, c) {
  if (!isEquip(it)) return false;
  if (slot === 'main') return it.type === 'weapon';
  if (slot === 'off') return it.type === 'shield' || (it.type === 'weapon' && CH.canDualWield(c));
  if (slot === 'acc1' || slot === 'acc2') return it.type === 'acc';
  return CH.slotFor(it, c) === slot;
}
// Would the rules let this character wear it here?
function allowed(c, id, slot, cfg, cur) {
  const it = ITEMS[id];
  if (CH.equipProblem(c, id, slot)) return false;
  if (cfg.noCursed && it.cursed) return false;
  const warn = CH.equipWarnings(c, id);
  // (the class they are dressed for fights with it, whether or not they have learned it yet)
  const arms = aimed(c) && aimArms(c, aimed(c)), own = arms && !arms.race && it.type === 'weapon' && armFits(arms, id);
  if (!cfg.untrainedWeapons && !own && warn.some((x) => x.startsWith('Not proficient'))) return false;
  if (!cfg.untrainedArmour && warn.some((x) => x.startsWith('Untrained'))) return false;
  const was = ITEMS[cur];
  if (cfg.keepDisguise && was?.disguise && !((it.disguise || 0) >= was.disguise)) return false;
  return true;
}
// Put id in slot on a copy of equip; returns [equip, ids freed]
function put(c, equip, slot, id) {
  const e = { ...equip }, freed = [];
  if (e[slot]) freed.push(e[slot]);
  e[slot] = id;
  if (slot === 'main' && ITEMS[id]?.weapon?.two && e.off) { freed.push(e.off); e.off = null; }
  if (slot === 'main' && ITEMS[e.off]?.type === 'weapon' && CH.offHandProblem({ ...c, equip: e }, e.off, id)) { freed.push(e.off); e.off = null; }
  return [e, freed];
}
const take = (pool, id) => { pool.set(id, (pool.get(id) || 0) - 1); };
const give = (pool, id) => { if (id) pool.set(id, (pool.get(id) || 0) + 1); };
// Improve one character's gear from the pool (a Map id -> count, shared and changed as they take and give back).
// blades: only swords for them (keepsSword). Never ends below what they started with. Returns { equip, before, after }.
// The measures of a character in one set of gear after another, each worked out once: vectors(c)(equip).
function vectors(c) {
  const memo = new Map();
  return (e) => {
    const k = ORDER.map((s) => e[s] || '').join('|');
    if (!memo.has(k)) { const x = { ...c, equip: e }; memo.set(k, statVector(x, CH.derived(x))); }
    return memo.get(k);
  };
}
const rate = (w, v) => { let s = 0; for (const k in w) s += (w[k] || 0) * (v[k] || 0); return s; };
// (only: just these places, once over)
function bestFor(c, pool, A, blades = keepsSword(A, c), { w, vec, keep } = { w: weightsFor(A, c).w, vec: vectors(c) }, only = null) {
  const cfg = A.equip, cc = charCfg(A, c);
  let equip = { ...c.equip };
  const sc = (e) => rate(w, vec(e));
  const before = sc(equip);
  const lockedSlot = (s) => cc.locked[s] || keep?.has(s) || ITEMS[equip[s]]?.cursed;
  for (let pass = 0; pass < 4; pass++) {
    let changed = false;
    for (const slot of only || ORDER) {
      if (lockedSlot(slot)) continue;
      const sim = { ...c, equip };
      const cur = sc(equip);
      let best = null;
      const alone = []; // one-handed weapons for a bare off hand, by themselves
      for (const [id, n] of pool) {
        if (n <= 0 || id === equip[slot]) continue;
        const it = ITEMS[id];
        if (!it || (blades && it.type === 'weapon' && !isSword(id)) || !fitsSlot(it, slot, sim) || !allowed(sim, id, slot, cfg, equip[slot])) continue;
        if (slot === 'main' && it.weapon?.two && lockedSlot('off') && equip.off) continue;
        const [e, freed] = put(sim, equip, slot, id), s = sc(e);
        if (slot === 'main' && !e.off && !lockedSlot('off')) alone.push({ id, s, e, freed });
        if (!best || s > best.s) best = { id, s, e, freed, extra: null };
      }
      // a one-handed weapon with the off hand empty: the best few of them, each with the best shield or off-hand weapon there is
      for (const x of alone.sort((p, q) => q.s - p.s).slice(0, 5)) {
        const sim2 = { ...c, equip: x.e };
        for (const [oid, on] of pool) {
          if (on - (oid === x.id ? 1 : 0) + (x.freed.includes(oid) ? 1 : 0) <= 0) continue;
          if ((blades && ITEMS[oid]?.type === 'weapon' && !isSword(oid)) || !fitsSlot(ITEMS[oid], 'off', sim2) || !allowed(sim2, oid, 'off', cfg, null)) continue;
          const e2 = { ...x.e, off: oid }, s2 = sc(e2);
          if (s2 > best.s) best = { ...x, s: s2, e: e2, extra: oid };
        }
      }
      if (best && best.s > cur && gainPct(cur, best.s) >= cfg.minGain) {
        take(pool, best.id);
        if (best.extra) take(pool, best.extra);
        for (const f of best.freed) give(pool, f);
        equip = best.e;
        changed = true;
      }
    }
    if (only) break;
    if (OVERHAUL && wearSet()) changed = true;
    if (!changed) break;
  }
  // The class tree's armour sets (data/sets.js): one piece alone may not be worth it when two or all of them are, so each
  // set in reach is tried together: every piece there is, or the best two.
  function wearSet() {
    const free = SET_SLOTS.filter((s) => !lockedSlot(s)), cur = sc(equip), sim = { ...c, equip };
    let best = null;
    for (const key of Object.keys(SETS)) {
      const pick = {};
      for (const [id, n] of [...pool, ...free.map((s) => [equip[s], 1])]) {
        const it = ITEMS[id];
        if (n <= 0 || it?.set !== key || !free.includes(it.slot) || (pick[it.slot] && ITEMS[pick[it.slot]].grade >= it.grade)) continue;
        if (id === equip[it.slot] || allowed(sim, id, it.slot, cfg, equip[it.slot])) pick[it.slot] = id;
      }
      const have = Object.keys(pick);
      if (have.length < 2) continue;
      const tries = [have, ...have.flatMap((a, i) => have.slice(i + 1).map((b) => [a, b]))];
      for (const l of tries) { const e = { ...equip }; for (const s of l) e[s] = pick[s]; const v = sc(e); if (v > (best?.v ?? cur)) best = { v, e }; }
    }
    if (!best || gainPct(cur, best.v) < cfg.minGain) return false;
    for (const s of SET_SLOTS) if (best.e[s] !== equip[s]) { give(pool, equip[s]); take(pool, best.e[s]); }
    equip = best.e;
    return true;
  }
  return { equip, before, after: sc(equip) };
}
// How well a piece suits someone (#420), against nothing in its place: how much it adds to the powers their build works with
// (their profile's weights, bent to their own skills: a staff to whoever has the spells for it, a blade to whoever lives
// by it), and how much harder it makes them to put down, which is worth the same to anyone but one who holds the line
// (twice) or lives by dodging. Each power is measured against the most anyone here has of it (ref), so a spell's numbers
// and a sword's, and a beginner's and a master's, weigh alike. Not what it adds to what they have on already: the best
// ring there is suits a mage in a good ring better than a fighter in none, who then has the mage's old one.
const TOUGH = { def: 1, mdef: 0.8, eva: 0.8, hp: 1, resist: 0.5, fort: 0.4, sustain: 1, move: 1 };
const toughness = (v, w) => Object.keys(TOUGH).reduce((s, k) => s + TOUGH[k] * (k === 'eva' || k === 'move' ? Math.max(1, w[k] || 0) : 1) * (v[k] || 0), 0);
export function fitRef(list, A) {
  const ref = { tough: 1 };
  for (const c of list) {
    const { w } = weightsFor(A, c), v = statVector(c, CH.derived(c));
    for (const p of [...POWERS, 'mp']) if ((w[p] || 0) >= 0.5) ref[p] = Math.max(ref[p] || 1, v[p] || 0);
    ref.tough = Math.max(ref.tough, toughness(v, w));
  }
  return ref;
}
export function fitOf(c, A, id, equip = c.equip, ref = fitRef([c], A), { w, vec } = { w: weightsFor(A, c).w, vec: vectors(c) }) {
  const slot = ORDER.find((s) => equip[s] === id);
  if (!slot) return 0;
  const a = vec(equip), b = vec({ ...equip, [slot]: null });
  let n = 0;
  for (const p of [...POWERS, 'mp']) if (w[p] && ref[p]) n += (w[p] / 3) * (p === 'mp' ? 0.5 : 2) * ((a[p] || 0) - (b[p] || 0)) / ref[p];
  return n + (w.def >= 1.5 ? 2 : 1) * (toughness(a, w) - toughness(b, w)) / ref.tough;
}
const TIE = 1.1, WORN = 1.25; // (as good as the same: then whoever has it on keeps it, then whoever it improves the most, then the order set. What someone wears only leaves them for one it suits clearly better)
// The best gear for each character, from the pack and what each has on. Everyone is dressed as if they had the pack to
// themselves; whatever more would put on than there is of it goes to those it suits best (fitOf), and the others look
// again without it, until nothing is wanted twice. What is taken off for something better goes round again.
// Returns { rows: [{ c, from, to, before, after, gain, changes: [{ slot, from, to, over }] }] }, over: who else wanted it.
// share: pool what those listed wear (the setting for the party unless given: the Followers and Lair tabs give their own).
export function planEquip(chars, inv, A, share = A.equip.share) {
  const pool = new Map();
  for (const s of inv) if (isEquip(ITEMS[s.id])) pool.set(s.id, (pool.get(s.id) || 0) + s.n);
  const who = chars.filter((c) => !c.form && CH.wearsGear(c) && !charCfg(A, c).skip), many = who.length > 1;
  const T = new Map(who.map((c) => { const w = weightsFor(A, c).w; armAim(c, A, pool.keys()); const vec = vectors(c); return [c, { kit: { w, vec, keep: new Set() }, blades: keepsSword(A, c), equip: { ...c.equip }, before: rate(w, vec(c.equip)), rate: (e) => rate(w, vec(e)) }]; }));
  const fixed = (c, s) => charCfg(A, c).locked[s] || T.get(c).kit.keep.has(s) || ITEMS[c.equip[s]]?.cursed, lost = new Map(); // id -> who wanted it and went without
  const ref = many ? fitRef(who, A) : null, worn = (c, e) => ORDER.filter((s) => e[s] && !fixed(c, s)).map((s) => e[s]);
  // One round: together, all that is worn (but locked slots and cursed pieces) is in the pool too, and each keeps whatever
  // of their own nobody it suits better has claimed; otherwise each keeps what they have on unless the pack holds
  // better. Returns whether anything changed hands.
  const round = (together) => {
    if (together) for (const c of who) for (const id of worn(c, T.get(c).equip)) give(pool, id);
    const most = new Map(who.map((c) => [c, new Map()])), want = new Map();
    let todo = who;
    while (todo.length) {
      for (const c of todo) {
        const t = T.get(c), cap = most.get(c), mine = new Map([...pool].map(([id, n]) => [id, Math.min(n, cap.get(id) ?? n)]));
        if (!together) for (const id of worn(c, t.equip)) give(mine, id);
        // from what they chose last time but the pieces that went to someone else (their own back in that place, if it is
        // still theirs), or from what they have on
        const last = want.get(c)?.equip, start = {};
        for (const s of ORDER) if (fixed(c, s)) start[s] = t.equip[s] || null;
        const lay = (s, id) => { if (id && !(s in start) && mine.get(id) > 0 && !(s === 'off' && ITEMS[start.main]?.weapon?.two)) { take(mine, id); start[s] = id; } };
        for (const e of [last, t.equip]) if (e) for (const s of ORDER) lay(s, e[s]);
        for (const s of ORDER) start[s] ||= null;
        if (start.off && ITEMS[start.main]?.weapon?.two && !fixed(c, 'off')) { give(mine, start.off); start.off = null; }
        if (ITEMS[start.off]?.type === 'weapon' && !fixed(c, 'off') && CH.offHandProblem({ ...c, equip: start }, start.off, start.main)) { give(mine, start.off); start.off = null; }
        // (looking again: only the places something was lost from, and whatever else that opens up in the next round)
        const only = last && ORDER.filter((s) => !fixed(c, s) && (start[s] !== (last[s] || null) || !start[s]));
        let e = bestFor({ ...c, equip: start }, mine, A, t.blades, t.kit, only).equip;
        if (!together && t.rate(e) <= t.rate(t.equip)) e = { ...t.equip }; // (what was lost was what the rest was for, or it is no better)
        const n = new Map();
        for (const id of worn(c, e)) give(n, id);
        if (!together) for (const id of worn(c, t.equip)) take(n, id);
        want.set(c, { equip: e, claims: [...n].filter(([, k]) => k) });
      }
      const claims = new Map();
      for (const [c, x] of want) for (const [id, n] of x.claims) if (n > 0) { if (!claims.has(id)) claims.set(id, []); claims.get(id).push({ c, n }); }
      const again = new Set();
      for (const [id, l] of claims) {
        let left = pool.get(id) || 0;
        if (l.reduce((s, x) => s + x.n, 0) <= left) continue;
        for (const x of l) {
          const t = T.get(x.c), e = want.get(x.c).equip, slot = ORDER.find((s) => e[s] === id), had = t.equip[slot];
          x.fit = fitOf(x.c, A, id, e, ref, t.kit); x.has = worn(x.c, t.equip).includes(id) ? 1 : 0;
          x.up = x.fit - (had && had !== id && !worn(x.c, e).includes(had) ? fitOf(x.c, A, had, { ...e, [slot]: had }, ref, t.kit) : 0);
        }
        const best = Math.max(...l.map((x) => x.fit)), near = (x) => (x.fit * (x.has ? WORN : TIE) >= best ? 1 : 0);
        l.sort((a, b) => near(b) - near(a) || (near(a) ? b.has - a.has || b.up - a.up : b.fit - a.fit) || who.indexOf(a.c) - who.indexOf(b.c));
        for (const x of l) {
          const n = Math.min(x.n, left); left -= n;
          if (n === x.n) continue;
          most.get(x.c).set(id, n); again.add(x.c);
          if (!n) { if (!lost.has(id)) lost.set(id, new Set()); lost.get(id).add(x.c); }
        }
      }
      // nobody is left with a place bare that was filled: what they had there goes back to them (but a weapon that does next
      // to nothing for them, gone to someone who can use it)
      if (together && !again.size) for (const c of who) {
        const t = T.get(c), e = want.get(c).equip;
        for (const s of ORDER) {
          const id = t.equip[s];
          if (!id || e[s] || fixed(c, s) || (s === 'off' && ITEMS[e.main]?.weapon?.two)) continue;
          if (ITEMS[id].type === 'weapon' && gainPct(t.rate({ ...t.equip, [s]: null }), t.rate(t.equip)) < 5 && who.some((x) => x !== c && ORDER.some((k) => want.get(x).equip[k] === id) && fitOf(x, A, id, want.get(x).equip, ref, T.get(x).kit) > 2 * fitOf(c, A, id, t.equip, ref, t.kit))) continue;
          t.kit.keep.add(s); take(pool, id); again.add(c);
        }
      }
      todo = [...again];
    }
    let moved = false;
    for (const [c, x] of want) {
      for (const [id, n] of x.claims) pool.set(id, (pool.get(id) || 0) - n);
      const t = T.get(c);
      if (ORDER.some((s) => (t.equip[s] || null) !== (x.equip[s] || null))) moved = true;
      t.equip = { ...t.equip, ...x.equip };
    }
    return moved;
  };
  const settle = () => { for (let i = 0; i < 6 && round(false); i++); };
  // Shared out, then whatever that leaves over; and again from there, as long as they are the better for it (a second go
  // finds nothing more to do).
  const shareOut = () => { for (let i = 0; i < 3; i++) {
    const held = new Map(pool), wore = who.map((c) => T.get(c).equip), was = who.map((c, k) => T.get(c).rate(wore[k])), went = new Map([...lost].map(([id, l]) => [id, new Set(l)]));
    round(true);
    for (const c of who) T.get(c).kit.keep.clear();
    settle();
    if (who.reduce((n, c, k) => n + gainPct(was[k], T.get(c).rate(T.get(c).equip)), 0) >= Math.max(0.01, A.equip.minGain)) continue;
    for (const [m, o] of [[pool, held], [lost, went]]) { m.clear(); for (const [id, n] of o) m.set(id, n); }
    who.forEach((c, k) => { T.get(c).equip = { ...wore[k] }; });
    break;
  } };
  // And where two would do far better the other way about (a knight in a robe it is all one to him to wear, a mage left
  // with his iron), they change: what one gains is five times what the other gives up, or more.
  const barter = () => {
    let best = null;
    who.forEach((a, i) => { for (const b of who.slice(i + 1)) for (const s of ORDER) {
      if (s === 'main' || s === 'off') continue;
      const ta = T.get(a), tb = T.get(b), x = ta.equip[s], y = tb.equip[s];
      if (!x || !y || x === y || fixed(a, s) || fixed(b, s) || !allowed({ ...a, equip: ta.equip }, y, s, A.equip, x) || !allowed({ ...b, equip: tb.equip }, x, s, A.equip, y)) continue;
      const ea = { ...ta.equip, [s]: y }, eb = { ...tb.equip, [s]: x }, ga = gainPct(ta.rate(ta.equip), ta.rate(ea)), gb = gainPct(tb.rate(tb.equip), tb.rate(eb));
      if (Math.max(ga, gb) < 5 || Math.min(ga, gb) * -5 > Math.max(ga, gb) || (best && best.sum >= ga + gb)) continue;
      best = { sum: ga + gb, go() { ta.equip = ea; tb.equip = eb; } };
    } });
    best?.go();
    return !!best;
  };
  if (share && many) shareOut();
  settle();
  // (a change can open the way to more: shared out again after it, till there is nothing left to change)
  if (share && many) for (let i = 0; i < 4 && barter(); i++) { for (let k = 0; k < 11 && barter(); k++); shareOut(); settle(); }
  const rows = who.map((c) => {
    const t = T.get(c), after = t.rate(t.equip);
    const changes = ORDER.filter((s) => (t.equip[s] || null) !== (c.equip[s] || null)).map((s) => ({ slot: s, from: c.equip[s] || null, to: t.equip[s] || null, over: [...(lost.get(t.equip[s]) || [])].filter((x) => x !== c && !worn(x, T.get(x).equip).includes(t.equip[s])) }));
    return { c, from: { ...c.equip }, to: { ...c.equip, ...t.equip }, before: t.before, after, gain: gainPct(t.before, after), changes };
  });
  return { rows };
}
// Carry out a plan: everything that changes comes off into the pack first, then the new goes on (so a piece can pass
// from one character to another). fetch(id): brings a piece that is not in the pack from where you keep it (your own
// chests: rpg/homegear.js). Returns the problems met (normally none).
export function applyEquip(plan, inv, fetch = null) {
  const errs = [];
  for (const r of plan.rows) for (const ch of r.changes) if (r.c.equip[ch.slot] && ITEMS[r.c.equip[ch.slot]]?.cursed !== 'breaks') CH.unequip(r.c, inv, ch.slot);
  for (const r of plan.rows) {
    for (const s of ORDER) {
      const id = r.to[s];
      if (!id || r.c.equip[s] === id) continue;
      const got = CH.invCount(inv, id) < 1 ? fetch?.(id) : null, e = CH.equipItem(r.c, inv, id, s);
      if (e) got?.back();
      if (e) errs.push(`${r.c.name}: ${ITEMS[id].name}: ${e}`);
    }
  }
  return errs;
}

// ---------------------------------------------------------------------------------------------- auto-sell
export const SELL_CATS = { weapon: 'Weapons', armour: 'Armour and clothing', trinket: 'Rings, amulets and trinkets', essence: 'Essence shards', material: 'Materials', consumable: 'Potions, food and remedies', scroll: 'Scrolls', book: 'Books and tomes', tool: 'Tools', trade: 'Trade goods' };
export function sellCat(it) {
  const g = groupOf(it);
  if (g) return g;
  if (it.essence) return 'essence';
  if (it.trade) return 'trade';
  if (it.type === 'material') return 'material';
  if (it.type === 'consumable') return 'consumable';
  return ['scroll', 'book', 'tool'].includes(it.type) ? it.type : null;
}
// Pack pieces that would make a character better if they put them on (each in its best slot): id -> who.
export function upgradesIn(chars, inv, A, minGain = 1) {
  const out = new Map();
  for (const c of chars) {
    if (c.form || !CH.wearsGear(c) || charCfg(A, c).skip) continue;
    const { w } = weightsFor(A, c), base = score(c, w);
    for (const id of new Set(inv.map((s) => s.id))) {
      const it = ITEMS[id];
      if (!isEquip(it) || out.has(id) || notHisBlade(A, c, id)) continue;
      for (const slot of it.type === 'acc' ? ['acc1', 'acc2'] : [CH.slotFor(it, c)]) {
        if (!slot || charCfg(A, c).locked[slot] || !fitsSlot(it, slot, c) || !allowed(c, id, slot, A.equip, c.equip[slot])) continue;
        const [e] = put(c, c.equip, slot, id);
        if (gainPct(base, score(c, w, e)) >= minGain) { out.set(id, c); break; }
      }
    }
  }
  return out;
}
// For the pack: each piece of gear in it, whether this character could put it on at all, and how much better it would
// make them (in its best slot, by their profile; 0 or less is no better). id -> { ok, gain }
export function gearFor(c, inv, A) {
  const out = new Map();
  if (!c || c.form || !CH.wearsGear(c)) return out;
  const { w } = weightsFor(A, c);
  armAim(c, A, inv.map((s) => s.id));
  const base = score(c, w);
  for (const id of new Set(inv.map((s) => s.id))) {
    const it = ITEMS[id];
    if (!isEquip(it)) continue;
    if (notHisBlade(A, c, id)) { out.set(id, { ok: !CH.equipProblem(c, id), gain: 0 }); continue; }
    let ok = false, gain = -Infinity, at = null;
    const slots = it.type === 'acc' ? ['acc1', 'acc2'] : it.type === 'weapon' ? ['main', 'off'] : [CH.slotFor(it, c)];
    for (const slot of slots) {
      if (!slot || !fitsSlot(it, slot, c) || CH.equipProblem(c, id, slot)) continue;
      ok = true;
      const [e] = put(c, c.equip, slot, id);
      const x = gainPct(base, score(c, w, e));
      if (x > gain) { gain = x; at = slot; }
    }
    // one they only lack the levels for: what it will be worth to them once they have them
    const why = ok ? null : CH.equipProblem(c, id), would = /^Requires level/.test(why || '') ? gainPct(base, score(c, w, put(c, c.equip, CH.slotFor(it, c), id)[0])) : null;
    // (why: what keeps it off them; the slot it is measured in, and so what it is measured against)
    out.set(id, { ok, gain: ok ? gain : 0, slot: at || CH.slotFor(it, c), why, would });
  }
  return out;
}
// What to sell. market.sellPrice(id): what this shop pays for one (0: it won't buy it).
// Returns { rows: [{ id, n, price, why }], kept: [{ id, n, why }] }.
export function planSell(chars, inv, A, market, locked = {}) {
  const cfg = A.sell, rows = [], kept = [];
  const counts = new Map();
  for (const s of inv) counts.set(s.id, (counts.get(s.id) || 0) + s.n);
  const upg = cfg.keepUpgrades ? upgradesIn(chars, inv, A, cfg.upgradeGain) : new Map();
  const crafted = new Set(RECIPES.flatMap((r) => Object.keys(r.in)));
  const maxR = RARITY.indexOf(cfg.maxRarity);
  for (const [id, n] of counts) {
    const it = ITEMS[id];
    if (!it || it.type === 'quest') continue;
    const keep = (why) => kept.push({ id, n, why });
    const cat = sellCat(it), price = market.sellPrice(id);
    if (!cat || !cfg.cats[cat]) continue;
    if (price <= 0) { keep('this shop doesn\'t buy it'); continue; }
    if (locked[id]) { keep('locked'); continue; }
    if (RARITY.indexOf(it.rarity || 'common') > maxR) { keep(`${RARITY_NAMES[it.rarity]}: rarer than you sell`); continue; }
    if (cfg.keepStory && (it.canon || it.worldItem)) { keep('from the story'); continue; }
    if (cfg.keepCombined && it.affixes) { keep('combined'); continue; }
    if (cfg.keepTempered && it.temper) { keep('tempered'); continue; }
    if (cfg.minValue && it.value < cfg.minValue) { keep('worth too little to bother'); continue; }
    if (cfg.maxValue && it.value > cfg.maxValue) { keep('worth more than you sell without asking'); continue; }
    let sellN = n, why = '';
    if (cat === 'consumable' || cat === 'scroll') { sellN = Math.max(0, n - cfg.keepConsumables); if (!sellN) { keep(`keeping ${cfg.keepConsumables}`); continue; } why = `keeping ${Math.min(n, cfg.keepConsumables)}`; }
    if ((cat === 'material' || cat === 'essence') && cfg.keepCrafting && (crafted.has(id) || it.essence)) { keep(it.essence ? 'for combining' : 'used in crafting'); continue; }
    if (groupOf(it)) {
      if (upg.has(id)) { keep(`an upgrade for ${upg.get(id).isPlayer ? 'you' : upg.get(id).name}`); continue; }
      if (cfg.keepFold && forgeable(id) && !foldPlan(id, [{ id, n: 3 }]).why) { const k = Math.min(sellN, 3); sellN -= k; if (!sellN) { keep('three to fold'); continue; } why = 'keeping three to fold'; }
    }
    if (sellN > 0) rows.push({ id, n: sellN, price, why });
  }
  // spares: of what would be sold, the best of each kind of gear (by value) stay back
  if (cfg.keepSpares > 0) {
    const byKind = {};
    for (const r of rows) { const it = ITEMS[r.id]; if (isEquip(it)) for (let i = 0; i < r.n; i++) (byKind[it.type] ||= []).push(r); }
    for (const list of Object.values(byKind)) {
      for (const r of list.sort((a, b) => ITEMS[b.id].value - ITEMS[a.id].value).slice(0, cfg.keepSpares)) {
        r.n--; r.spare = (r.spare || 0) + 1;
      }
    }
    for (const r of rows) if (r.spare) { kept.push({ id: r.id, n: r.spare, why: r.spare > 1 ? `${r.spare} spares` : 'a spare' }); if (r.n) r.why = [r.why, `keeping ${r.spare} spare`].filter(Boolean).join(', '); delete r.spare; }
    for (let i = rows.length - 1; i >= 0; i--) if (rows[i].n <= 0) rows.splice(i, 1);
  }
  rows.sort((a, b) => b.price * b.n - a.price * a.n);
  return { rows, kept };
}

// ---------------------------------------------------------------------------------------------- auto-buy
// What to buy from a shop. market.stock: [{ id, price }]. coin: money now. Returns { rows: [{ id, n, price, who,
// slot, gain, kind }], budget, spent }.
export function planBuy(chars, inv, A, market, coin) {
  const cfg = A.buy, rows = [];
  const budget = Math.max(0, Math.min(coin - cfg.reserve, Math.floor(coin * cfg.budgetPct / 100)));
  let left = budget;
  if (cfg.equip) {
    // first what they could put on from the pack, so a purchase has to beat that
    const base = planEquip(chars, inv, A);
    const sims = new Map(base.rows.map((r) => [r.c, { ...r.c, equip: r.to }]));
    const bought = new Map();
    const eq = market.stock.filter((x) => isEquip(ITEMS[x.id]) && (!cfg.maxEach || x.price <= cfg.maxEach));
    const cands = [];
    const best = (c, x) => {
      const sim = sims.get(c), { w } = weightsFor(A, c), cc = charCfg(A, c), it = ITEMS[x.id];
      const cfgE = { ...A.equip, untrainedWeapons: !cfg.trainedOnly && A.equip.untrainedWeapons, untrainedArmour: !cfg.trainedOnly && A.equip.untrainedArmour };
      if (notHisBlade(A, c, x.id)) return null;
      const cur = score(sim, w);
      let b = null;
      for (const slot of it.type === 'acc' ? ['acc1', 'acc2'] : it.type === 'weapon' ? ['main', ...(CH.canDualWield(sim) ? ['off'] : [])] : [CH.slotFor(it, sim)]) {
        if (!slot || cc.locked[slot] || ITEMS[sim.equip[slot]]?.cursed || !fitsSlot(it, slot, sim) || !allowed(sim, x.id, slot, cfgE, sim.equip[slot])) continue;
        const [e] = put(sim, sim.equip, slot, x.id), s = score(sim, w, e), gn = gainPct(cur, s);
        if (!b || gn > b.gain) b = { c, id: x.id, price: x.price, slot, gain: gn, e };
      }
      return b;
    };
    for (const r of base.rows) for (const x of eq) { const b = best(r.c, x); if (b && b.gain >= cfg.minGain) cands.push(b); }
    const key = (b) => (cfg.rank === 'value' ? b.gain / Math.max(1, b.price) : b.gain);
    while (cands.length) {
      cands.sort((a, b) => key(b) - key(a));
      const b0 = cands.shift();
      const n = bought.get(b0.c) || { count: 0, slots: new Set() };
      if (n.count >= cfg.maxPerChar || n.slots.has(b0.slot) || b0.price > left) continue;
      const b = best(b0.c, b0);   // against what they have now (an earlier purchase may have changed it)
      if (!b || b.gain < cfg.minGain || b.slot !== b0.slot) { if (b && b.gain >= cfg.minGain) cands.push(b); continue; }
      rows.push({ kind: 'equip', id: b.id, n: 1, price: b.price, who: b.c, slot: b.slot, gain: b.gain });
      left -= b.price;
      sims.set(b.c, { ...sims.get(b.c), equip: b.e });
      n.count++; n.slots.add(b.slot); bought.set(b.c, n);
    }
  }
  if (cfg.restock) {
    for (const [id, want] of Object.entries(cfg.stock || {})) {
      const x = market.stock.find((y) => y.id === id);
      if (!x || !want) continue;
      const have = inv.filter((s) => s.id === id).reduce((a, s) => a + s.n, 0), n = Math.min(want - have, Math.floor(left / Math.max(1, x.price)));
      if (n > 0) { rows.push({ kind: 'stock', id, n, price: x.price, have, want }); left -= n * x.price; }
    }
  }
  return { rows, budget, spent: budget - left };
}

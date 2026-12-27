// Combining equipment at an anvil, yourself or at a smith's forge (data/affixes.js has the affixes). All of it this
// game's own. Five ways to put gear together:
//
//   Infuse  pour the essence of one thing into a piece of equipment, where it stays as an affix. The thing poured in
//           is used up: another piece of gear (its own essence, or one of its affixes, at the points it holds), a
//           material with an essence in it (an Ember Core burns, a Troll Hide mends), or an essence shard.
//   Distil  draw one essence out of a piece of gear into a shard, to keep, sell or pour in later. The piece is used up.
//   Purge   draw an affix back out of a piece to make room, as a shard at half its points.
//   Weld    two lesser pieces into a greater kind: two longswords into a greatsword, a spear and a battle axe into a
//           halberd, two chain shirts into a coat of chainmail. The lower of the two metals; both pieces' affixes.
//   Fold    three of the same piece into one of the next metal: three iron longswords into a steel one, and every
//           affix any of the three held.
//
// The higher the grade an affix reaches, the likelier it is to fail. A smith's hand counts for more than an amateur's,
// and your own smithing skill counts as you raise it. Three catalysts help: a gemstone steadies the work, ectoplasm
// keeps what was poured in from being lost if it fails, and lich dust sometimes makes it flawless (twice the points).
// What you poured in is used up even when a try fails, unless ectoplasm held it.
import { ITEMS, WEAPONS, tierOf, forgeableBase } from '../data/items.js';
import { AFFIXES, MAX_POINTS, FORGE_SLOTS, gradeOf, groupOf, affixFits, forgeParts, forgeId, essenceId, resonancesOf, ELEMENT_OF, ONHIT_OF, onHitsOf } from '../data/affixes.js';
import { METALS, SMITH_TIER, TEMPER_METAL, WORK_SKILL, smithCanWork, selfCanWork } from './smithing.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------------------------------------------------------------------------------------------- essence in things
// Points of a piece's own essence, by its tier and rarity: beginner 1, early 2, mid 4, late 8, end 16.
const BASE_PTS = { beginner: 1, early: 2, mid: 4, late: 8, end: 16 };
const RAR_MULT = { common: 1, fine: 1, rare: 1.5, legend: 2, divine: 2, world: 2 };
// The essence of each weapon kind.
export const WEAPON_ESSENCE = {
  dagger: 'keen', shortsword: 'keen', longsword: 'true', greatsword: 'cruel', handaxe: 'serrated', battleaxe: 'cruel', greataxe: 'brutal',
  mace: 'stunning', club: 'stunning', spear: 'sundering', halberd: 'sundering', shortbow: 'true', longbow: 'true', staff: 'arcane', wand: 'arcane',
  wraps: 'countering', knuckles: 'stunning', katana: 'keen', musket: 'sundering', pistol: 'true', revolver: 'keen', shotgun: 'brutal', rifle: 'true', repeater: 'serrated', assault_rifle: 'sundering', hand_cannon: 'stunning', shuriken: 'keen', kunai: 'serrated', whip: 'true',
};
const ATTR_AFFIX = { str: 'mighty', dex: 'deft', con: 'hardy', int: 'clever', wis: 'wise', cha: 'charming' };
const WARD_AFFIX = { fire: 'emberward', cold: 'frostward', lightning: 'stormward', negative: 'deathward', mental: 'warded' };
// Materials with an essence in them: [affix, points].
export const MATERIAL_ESSENCE = {
  ember_core: [['flaming', 4]], rime_shard: [['frost', 4]], storm_glass: [['shocking', 4], ['stormward', 4]], dragon_scale: [['guarding', 8], ['emberward', 8]],
  lich_dust: [['accursed', 4], ['vampiric', 2], ['festering', 2]], troll_hide: [['mending', 4]], ogre_tusk: [['cruel', 2]], ectoplasm: [['warded', 2]],
  wolf_pelt: [['frostward', 1]], boar_hide: [['guarding', 1]], bone_dust: [['accursed', 1], ['festering', 1]], silk: [['nimble', 1]],
  holy_water: [['hallowed', 2]], unholy_water: [['accursed', 2]], alchemist_fire: [['flaming', 1], ['searing', 1]], mana_potion: [['sage', 1]], enfine_herb: [['mending', 1]],
  // (a book's learning, drawn out at an anvil: the Kingdom's history for wit, the Six Great Gods' teaching for wisdom)
  book_history: [['clever', 2]], book_gods: [['wise', 2]],
};
// Catalysts: one of each at most to a try.
export const CATALYSTS = {
  gemstone: { name: 'Gemstone', text: '+20% chance the work takes' },
  ectoplasm: { name: 'Ectoplasm', text: 'if it fails, what you poured in is not lost' },
  lich_dust: { name: 'Lich Dust', text: '+15% chance of a flawless result (twice the points)' },
};

export const plainOf = (id) => forgeParts(id).plain;
// Can affixes be worked into this piece? (any Legendary or World piece; below that, not the story's own pieces, cursed
// ones or instruments)
export const forgeable = (id) => !!ITEMS[id] && forgeableBase(ITEMS[plainOf(id)]);
// One of a kind: the story's own pieces, World Items, cursed pieces and anyone's signature gear are never welded or
// folded away into a common piece, though affixes can be worked into them.
const oneOfAKind = (id) => { const p = ITEMS[plainOf(id)]; return !!(p?.canon || p?.worldItem || p?.cursed || p?.only); };
export const slotsOf = (id) => FORGE_SLOTS[ITEMS[plainOf(id)]?.rarity || 'common'] || 0;
export const affixesOf = (id) => forgeParts(id).aff;
export function ownPoints(id) {
  const P = forgeParts(id), p = ITEMS[P.plain];
  if (!p) return 0;
  return clamp(Math.round(BASE_PTS[p.tier || tierOf(p.lvl || 1)] * (RAR_MULT[p.rarity || 'common'] || 1)) + P.temper, 1, MAX_POINTS);
}
// The affixes a piece's own make holds (not counting what was combined into it).
export function ownEssences(p) {
  const s = new Set(), W = p.weapon;
  if (W) {
    if (WEAPON_ESSENCE[p.kind]) s.add(WEAPON_ESSENCE[p.kind]);
    if ((W.crit || 0) >= 10) s.add('keen');
    if ((W.critMult || 1.5) >= 2) s.add('brutal');
    if ((W.acc || 0) > 0) s.add('true');
    if (ELEMENT_OF[W.dtype]) s.add(ELEMENT_OF[W.dtype]);
  }
  if (p.extra && ELEMENT_OF[p.extra[0]]) s.add(ELEMENT_OF[p.extra[0]]);
  for (const h of onHitsOf(p)) { const k = ONHIT_OF[h[0]] || { burn: 'flaming', slow: 'frost' }[h[0]]; if (k) s.add(k); }
  if (p.matk > 0) s.add('arcane');
  if (p.mp > 0) s.add('sage');
  if (p.heal > 0) s.add('blessed');
  if (p.pres > 0) s.add('commanding');
  if (!W && p.def > 0) s.add('guarding');
  if (p.mdef > 0) s.add('warded');
  if (p.eva > 0) s.add('nimble');
  if (p.hpPct > 0) s.add('vital');
  if (p.crit > 0) s.add('keen');
  if (p.acc > 0) s.add('true');
  for (const [a, v] of Object.entries(p.attr || {})) if (v > 0 && ATTR_AFFIX[a]) s.add(ATTR_AFFIX[a]);
  for (const [k, v] of Object.entries(p.resist || {})) if (v < 1 && WARD_AFFIX[k]) s.add(WARD_AFFIX[k]);
  const M = p.mods || {};
  if (M.regen > 0) s.add('mending');
  if (M.mpRegen > 0) s.add('flowing');
  if (M.drain > 0) s.add('vampiric');
  if (M.counter > 0) s.add('countering');
  if (M.move > 0) s.add('striding');
  if (M.ignoreDef > 0) s.add('sundering');
  if (M.mpPct > 0) s.add('sage');
  return [...s];
}
// Every essence a thing can give, [{ k, p, from }] best first. from: 'own' (what it is), 'affix' (combined into it),
// 'material' or 'shard'.
export function essencesOf(id) {
  const it = ITEMS[id];
  if (!it) return [];
  if (it.essence) return [{ k: it.essence.k, p: it.essence.p, from: 'shard' }];
  if (MATERIAL_ESSENCE[id]) return MATERIAL_ESSENCE[id].map(([k, p]) => ({ k, p, from: 'material' }));
  if (!groupOf(it) || it.canon || it.worldItem || it.only) return []; // (someone's signature piece is never broken down)
  const P = forgeParts(id), plain = ITEMS[P.plain], own = ownPoints(id), out = new Map();
  for (const k of ownEssences(plain)) out.set(k, { k, p: own, from: 'own' });
  for (const [k, p] of Object.entries(P.aff)) if (!out.has(k) || out.get(k).p < p) out.set(k, { k, p, from: 'affix' });
  return [...out.values()].sort((a, b) => b.p - a.p || a.k.localeCompare(b.k));
}

// ---------------------------------------------------------------------------------------------- who can do it
// The metal the work is done in: the piece's own, or the metal its tier is tempered in (rpg/smithing.js).
export function workMetal(id) {
  const p = ITEMS[plainOf(id)];
  if (!p) return 'iron';
  if (p.mat && METALS.includes(p.mat)) return p.mat === 'crude' ? 'iron' : p.mat;
  return TEMPER_METAL[p.tier || tierOf(p.lvl || 1)];
}
// The smithing skill you need to bring an affix to each grade yourself, and the best grade each smith's forge reaches.
export const SELF_GRADE_SKILL = [0, 0, 0, 10, 25, 40];
const SMITH_GRADE = { iron: 2, steel: 3, mithril: 4, orichalcum: 5, adamantite: 5 };
export const smithGrade = (smithId) => SMITH_GRADE[SMITH_TIER[smithId] || 'steel'];
// Why this hand can't do the work (null if it can). who: { smith, skill }.
export function cannotWork(metal, grade, who) {
  if (who.smith) {
    if (!smithCanWork(who.smith.id, metal)) return `${who.smith.name} can't work ${metal}`;
    if (grade > smithGrade(who.smith.id)) return `${who.smith.name}'s forge can bring an affix only to grade ${['', 'I', 'II', 'III', 'IV', 'V'][smithGrade(who.smith.id)]}`;
    return null;
  }
  if (!selfCanWork(who.skill, metal)) return `working ${metal} takes smithing ${WORK_SKILL[metal]}`;
  if ((who.skill || 0) < SELF_GRADE_SKILL[grade]) return `grade ${['', 'I', 'II', 'III', 'IV', 'V'][grade]} takes smithing ${SELF_GRADE_SKILL[grade]}`;
  return null;
}
// The chance a try takes, and the chance it comes out flawless.
const BASE_CHANCE = [1, 1, 1, 0.92, 0.8, 0.62];
export function forgeChance(grade, who, cats = {}) {
  const c = BASE_CHANCE[clamp(grade, 0, 5)] + (who.smith ? 0.15 : Math.min(0.3, (who.skill || 0) / 250)) + (cats.gemstone ? 0.2 : 0);
  return clamp(c, 0.05, 1);
}
export function flawlessChance(who, cats = {}) { return clamp(0.05 + (who.smith ? 0.05 : Math.min(0.08, (who.skill || 0) / 1000)) + (cats.lich_dust ? 0.15 : 0), 0, 0.5); }
export const FORGE_MINS = { infuse: { smith: 60, self: 90 }, distil: { smith: 20, self: 40 }, purge: { smith: 60, self: 90 }, weld: { smith: 180, self: 240 }, fold: { smith: 150, self: 200 } };
const labourFor = (from, to, min) => Math.max(min, Math.round(((ITEMS[to]?.value || 0) - (ITEMS[from]?.value || 0)) * 0.3));
// What a smith charges for the work in a plan (before the price adjustments for who you are).
export function labourOf(plan) {
  if (plan.op === 'infuse') return labourFor(plan.host, plan.to, 20);
  if (plan.op === 'distil' || plan.op === 'purge') return plan.fee;
  return plan.labour || 0;
}

// ---------------------------------------------------------------------------------------------- infuse
// Pour k from feeder into host. opts.drop: the affix to burn away when the piece has no room left.
// Returns { why } when it can't, { full, choices } when it needs a drop, or the plan.
export function infusePlan(hostId, feederId, k, opts = {}) {
  if (!forgeable(hostId)) return { why: 'Nothing can be worked into that piece (below Legendary, the story\'s own gear, cursed pieces and instruments are as they are).' };
  const P = forgeParts(hostId), plain = ITEMS[P.plain], grp = groupOf(plain), A = AFFIXES[k];
  if (!A) return { why: 'No such essence.' };
  if (!affixFits(k, grp, plain.type)) return { why: `${A.name} does not take to ${plain.type === 'weapon' ? 'a weapon' : grp === 'trinket' ? 'a trinket' : A.slots ? 'anything but boots' : 'armour'}.` };
  const offer = essencesOf(feederId).find((e) => e.k === k);
  if (!offer) return { why: `${ITEMS[feederId]?.name || 'That'} holds no ${A.name.toLowerCase()} essence.` };
  if (A.x === 'element' && plain.extra && plain.extra[0] !== A.el) return { why: `${plain.name} already carries ${plain.extra[0]} damage, and a blade takes one element.` };
  const aff = { ...P.aff }, replaced = [];
  // (a blade takes one element; it can leave several things behind: poison, bleeding, a stun, each its own chance)
  if (A.x === 'element') for (const o of Object.keys(aff)) if (o !== k && AFFIXES[o].x === A.x) { replaced.push(o); delete aff[o]; }
  const before = aff[k] || 0, slots = slotsOf(hostId);
  if (!before && Object.keys(aff).length >= slots) {
    if (!opts.drop || !aff[opts.drop]) return { full: true, slots, choices: Object.keys(aff) };
    replaced.push(opts.drop); delete aff[opts.drop];
  }
  if (before >= MAX_POINTS) return { why: `${A.name} is already at grade V in it, as high as it goes.` };
  const after = Math.min(MAX_POINTS, before + offer.p), best = Math.min(MAX_POINTS, before + 2 * offer.p);
  const to = forgeId(P.plain, { ...aff, [k]: after }, P.temper), flawless = forgeId(P.plain, { ...aff, [k]: best }, P.temper);
  const was = new Set(resonancesOf(P.aff).map((x) => x.R.id));
  return {
    op: 'infuse', host: hostId, feeder: feederId, k, pts: offer.p, before, after, best, grade: gradeOf(after), gradeBefore: gradeOf(before), replaced, to, flawless,
    metal: workMetal(hostId), slots, used: Object.keys(aff).length + (before ? 0 : 1),
    rings: resonancesOf({ ...aff, [k]: after }).filter((x) => !was.has(x.R.id)).map((x) => x.R),
  };
}
// The pack's things that could be poured into host: [{ id, n, opts: [{ k, p, from }] }].
export function feedersFor(hostId, inv, hostInPack = false) {
  const P = forgeParts(hostId), plain = ITEMS[P.plain], grp = groupOf(plain), seen = new Map();
  if (!plain || !grp) return [];
  for (const s of inv) {
    const e = seen.get(s.id) || { id: s.id, n: 0 };
    e.n += s.n; seen.set(s.id, e);
  }
  const out = [];
  for (const e of seen.values()) {
    if (hostInPack && e.id === hostId && e.n < 2) continue;
    const opts = essencesOf(e.id).filter((o) => affixFits(o.k, grp, plain.type));
    if (opts.length) out.push({ ...e, opts });
  }
  const rank = (e) => (ITEMS[e.id].essence ? 0 : MATERIAL_ESSENCE[e.id] ? 1 : 2);
  return out.sort((a, b) => rank(a) - rank(b) || b.opts[0].p - a.opts[0].p || ITEMS[a.id].name.localeCompare(ITEMS[b.id].name));
}

// ---------------------------------------------------------------------------------------------- distil and purge
// How much of an essence comes out into a shard: a smith gets nine tenths; you half, and more as your skill grows.
export const distilYield = (who) => (who.smith ? 0.9 : Math.min(0.9, 0.5 + (who.skill || 0) / 150));
export function distilPlan(id, k, who) {
  const it = ITEMS[id];
  if (!it || !groupOf(it) || it.essence) return { why: 'Only a piece of equipment can be distilled.' };
  const e = essencesOf(id).find((x) => x.k === k);
  if (!e) return { why: 'It holds no such essence.' };
  const p = Math.max(1, Math.floor(e.p * distilYield(who)));
  return { op: 'distil', from: id, k, src: e.p, p, to: essenceId(k, p), metal: workMetal(id), grade: gradeOf(p), fee: 10 + 12 * p };
}
export function purgePlan(id, k) {
  if (!forgeable(id)) return { why: 'Nothing has been worked into that.' };
  const P = forgeParts(id);
  if (!P.aff[k]) return { why: 'It holds no such affix.' };
  const aff = { ...P.aff }, p = Math.floor(aff[k] / 2);
  delete aff[k];
  return { op: 'purge', from: id, k, had: P.aff[k], to: forgeId(P.plain, aff, P.temper), shard: p >= 1 ? essenceId(k, p) : null, p, metal: workMetal(id), grade: gradeOf(P.aff[k]), fee: 30 + 15 * gradeOf(P.aff[k]) };
}

// ---------------------------------------------------------------------------------------------- weld and fold
// Pairs of kinds that weld into a greater kind (either order).
export const WELDS = [
  ['dagger', 'dagger', 'shortsword'], ['shortsword', 'shortsword', 'longsword'], ['longsword', 'longsword', 'greatsword'], ['longsword', 'dagger', 'katana'],
  ['handaxe', 'handaxe', 'battleaxe'], ['battleaxe', 'battleaxe', 'greataxe'], ['spear', 'battleaxe', 'halberd'], ['spear', 'greataxe', 'halberd'],
  ['club', 'club', 'mace'], ['shortbow', 'shortbow', 'longbow'], ['wraps', 'wraps', 'knuckles'], ['pistol', 'pistol', 'musket'], ['pistol', 'revolver', 'repeater'], ['revolver', 'revolver', 'repeater'], ['pistol', 'musket', 'shotgun'], ['musket', 'musket', 'rifle'], ['shotgun', 'shotgun', 'hand_cannon'], ['repeater', 'rifle', 'assault_rifle'], ['shuriken', 'dagger', 'kunai'],
  ['clothes', 'clothes', 'gambeson'], ['leather_armor', 'leather_armor', 'studded_armor'], ['hide_armor', 'leather_armor', 'studded_armor'], ['robe', 'robe', 'magerobe'],
  ['chainshirt', 'chainshirt', 'chainmail'], ['chainmail', 'chainmail', 'banded'], ['banded', 'banded', 'fullplate'],
  ['buckler', 'buckler', 'wooden_shield'], ['wooden_shield', 'wooden_shield', 'iron_shield'], ['iron_shield', 'iron_shield', 'tower_shield'],
  ['leather_cap', 'leather_cap', 'iron_helm'], ['iron_helm', 'iron_helm', 'greathelm'], ['boots', 'boots', 'iron_boots'], ['leather_gloves', 'leather_gloves', 'gauntlets'],
];
// What kind of thing a plain piece is, for welding: a weapon its kind; generated armour its id without the metal.
export function kindOf(plainId) {
  const p = ITEMS[plainId];
  if (!p) return null;
  if (p.type === 'weapon' && p.kind && WEAPONS[p.kind]) return p.kind;
  if (p.mat && plainId.endsWith('_' + p.mat)) return plainId.slice(0, -(p.mat.length + 1));
  return plainId;
}
// The metal a plain piece is made of (null for wood, leather, cloth and named pieces).
export function metalIn(plainId) { const p = ITEMS[plainId]; return p?.mat && METALS.includes(p.mat) && plainId.endsWith('_' + p.mat) ? p.mat : null; }
function madeAs(kind, metal) {
  const tries = metal ? METALS.slice(METALS.indexOf(metal)).map((m) => `${kind}_${m}`) : [kind, `${kind}_iron`];
  if (metal) tries.push(kind);
  return tries.find((id) => ITEMS[id] && forgeableBase(ITEMS[id])) || null;
}
// Affixes of several pieces poured together: points add up; of two that can't share a piece, the stronger stays;
// then the strongest that fit. Returns { aff, lost: [keys] }.
export function mergeAffixes(list, plainId) {
  const p = ITEMS[plainId], grp = groupOf(p), sum = {};
  for (const a of list) for (const [k, v] of Object.entries(a)) sum[k] = Math.min(MAX_POINTS, (sum[k] || 0) + v);
  const lost = [];
  for (const k of Object.keys(sum)) if (!affixFits(k, grp, p.type)) { lost.push(k); delete sum[k]; }
  for (const x of ['element']) {
    const ks = Object.keys(sum).filter((k) => AFFIXES[k].x === x).sort((a, b) => sum[b] - sum[a]);
    const own = p.extra && ELEMENT_OF[p.extra[0]];
    for (const k of ks) if ((own && k !== own) || (!own && k !== ks[0])) { lost.push(k); delete sum[k]; }
  }
  const keep = Object.keys(sum).sort((a, b) => sum[b] - sum[a] || a.localeCompare(b));
  for (const k of keep.slice(FORGE_SLOTS[p.rarity || 'common'] || 0)) { lost.push(k); delete sum[k]; }
  return { aff: sum, lost };
}
export function weldPlan(aId, bId) {
  if (!forgeable(aId) || !forgeable(bId) || oneOfAKind(aId) || oneOfAKind(bId)) return { why: 'Only plain or combined gear can be welded: not the story\'s own pieces, cursed ones, World Items or anyone\'s signature gear.' };
  const A = forgeParts(aId), B = forgeParts(bId), ka = kindOf(A.plain), kb = kindOf(B.plain);
  const W = WELDS.find(([x, y]) => (x === ka && y === kb) || (x === kb && y === ka));
  if (!W) return { why: `${ITEMS[A.plain].name} and ${ITEMS[B.plain].name} don't weld into anything.` };
  const ms = [metalIn(A.plain), metalIn(B.plain)].filter(Boolean), metal = ms.length ? ms.sort((x, y) => METALS.indexOf(x) - METALS.indexOf(y))[0] : null;
  const plain = madeAs(W[2], metal);
  if (!plain) return { why: `No ${W[2]} can be made of that.` };
  const { aff, lost } = mergeAffixes([A.aff, B.aff], plain);
  const to = forgeId(plain, aff);
  return { op: 'weld', a: aId, b: bId, plain, to, aff, lost, tempers: A.temper + B.temper, metal: workMetal(plain), grade: Math.max(0, ...Object.values(aff).map(gradeOf)), labour: labourFor(ITEMS[aId].value > ITEMS[bId].value ? aId : bId, to, 40) };
}
// The next metal's piece for a plain one, or null.
function nextPlain(plainId) {
  const m = metalIn(plainId);
  if (!m) return null;
  const nx = METALS[METALS.indexOf(m) + 1];
  const id = nx && `${plainId.slice(0, -(m.length + 1))}_${nx}`;
  return id && ITEMS[id] && forgeableBase(ITEMS[id]) ? id : null;
}
// Three of one piece into one of the next metal. inv: the pack; locked: ids not to use. The host is one of them (in
// the pack); the other two are the plainest copies there.
export function foldPlan(hostId, inv, locked = {}) {
  if (!forgeable(hostId) || oneOfAKind(hostId)) return { why: 'That can\'t be folded.' };
  const H = forgeParts(hostId), up = nextPlain(H.plain);
  if (!up) return { why: metalIn(H.plain) ? 'It is already of the best metal there is.' : 'Only metal gear made in a metal (iron, steel and so on) can be folded.' };
  const pool = [];
  for (const s of inv) if (plainOf(s.id) === H.plain && !locked[s.id]) for (let i = 0; i < s.n; i++) pool.push(s.id);
  const i = pool.indexOf(hostId);
  if (i < 0) return { why: 'The piece to keep must be in your pack.' };
  pool.splice(i, 1);
  const cost = (id) => { const P = forgeParts(id); return Object.values(P.aff).reduce((s, v) => s + v, 0) + 5 * P.temper; };
  pool.sort((a, b) => cost(a) - cost(b));
  const with_ = pool.slice(0, 2);
  const { aff, lost } = mergeAffixes([H.aff, ...with_.map((id) => forgeParts(id).aff)], up);
  const to = forgeId(up, aff);
  return { op: 'fold', host: hostId, with: with_, short: 2 - with_.length, plain: up, to, aff, lost, metal: metalIn(up), grade: Math.max(0, ...Object.values(aff).map(gradeOf)), labour: Math.max(30, Math.round(ITEMS[up].value * 0.15)) };
}
// What in the pack could be welded with id: [{ id, plan }].
export function weldPartners(id, inv) {
  const n = {}, out = [];
  for (const s of inv) n[s.id] = (n[s.id] || 0) + s.n;
  for (const other of Object.keys(n)) {
    if ((other === id && n[other] < 2) || !forgeable(other) || oneOfAKind(other)) continue;
    const plan = weldPlan(id, other);
    if (!plan.why) out.push({ id: other, plan });
  }
  return out;
}

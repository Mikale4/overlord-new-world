// What armour does beside its Defence, under the class tree (docs/CLASS_PLAN.md "Armour"; data/overhaul.js):
//   kinds      each kind of body armour is strong against one sort of blow and weak to another (ARMOR_KIND)
//   mastery    a full suit of the kind your main job trains you in (masteryOf)
//   sets       pieces of one job's set worn together (wornSets; the sets themselves: data/sets.js)
// All of it comes to mods like a passive's, which character.js derived adds to the rest.
import { ITEMS } from '../data/items.js';
import { RACES } from '../data/races.js';
import { SETS, SET_SLOTS, setItemId } from '../data/sets.js';
import { readPassive, passiveText } from '../data/kitlang.js';
import { mainJob, treeArmor } from './tree.js';

const less = 0.85, more = 1.15;
const MAGIC = ['fire', 'cold', 'lightning', 'acid', 'arcane', 'holy', 'negative', 'sonic'];
export const ARMOR_KIND = {
  heavy: { name: 'Heavy', mods: { resist: { pierce: less, blunt: more } }, text: '15% less from piercing, 15% more from blunt' },
  medium: { name: 'Medium', mods: { resist: { slash: less, pierce: more } }, text: '15% less from slashing, 15% more from piercing' },
  light: { name: 'Light', mods: { resist: { blunt: less, slash: more } }, text: '15% less from blunt, 15% more from slashing' },
  cloth: { name: 'Cloth', mods: { resist: Object.fromEntries(MAGIC.map((k) => [k, less])) }, text: '15% less from magic of every kind' },
};
// The kind of armour on the body (null with nothing on).
export function armorKind(c) { const b = ITEMS[c?.equip?.body]; return b ? b.wc || 'cloth' : null; }

// The slots of a suit this body can fill (a ghost has no feet to put boots on).
export function suitSlots(c) {
  const R = RACES[c?.race] || {};
  return SET_SLOTS.filter((s) => !(s === 'feet' && R.noLegs) && !(R.gearSlots && !R.gearSlots.includes(s)));
}
// A full suit of your own kind: every slot of it filled, and nothing in it of another kind (plain gloves and hats of no
// kind go with any). null before there is a job.
//   { kind, on, missing: [slots], mods, text }
export function masteryOf(c, unarmed = false, L = 1) {
  const job = mainJob(c);
  if (!job) return null;
  const kind = treeArmor(c), missing = suitSlots(c).filter((s) => { const it = ITEMS[c.equip?.[s]]; return !it || (it.wc ? it.wc !== kind : s === 'body' && kind !== 'cloth'); });
  const grow = (a, b) => Math.round(a + (b - a) * Math.min(1, (L - 1) / 99));
  const fists = kind === 'cloth' && job === 'jb_martial';
  const mods = fists ? (unarmed ? { atkPct: 0.12, speed: 4 } : {}) : kind === 'heavy' ? { def: grow(2, 14) } : kind === 'medium' ? { hpPct: 0.12 } : kind === 'light' ? { eva: grow(3, 10), crit: grow(2, 7) } : { mpPct: 0.15, matkPct: 0.08, natkPct: 0.08, healPct: 0.08 };
  const text = fists ? 'bare-handed blows 12% harder, and your turns come round sooner' : kind === 'heavy' ? `+${mods.def} Defence` : kind === 'medium' ? '+12% Max HP' : kind === 'light' ? `+${mods.eva} Evasion, +${mods.crit}% critical chance` : '+15% Max MP, +8% Spell, Nature and Healing power';
  return { kind, name: ARMOR_KIND[kind].name, on: !missing.length, missing, mods, text };
}

// ---------------- Sets ----------------
const MEMO = new Map();
// The bonus of a set (which: 'two' or 'all') at a grade (0 to 4): { mods, text }
export function setBonus(key, which, grade) {
  const k = `${key}:${which}:${grade}`;
  if (!MEMO.has(k)) {
    const mods = readPassive(SETS[key][which].replace(/\{([^}]*)\}/g, (_, l) => l.split(',')[grade]).split(' '));
    MEMO.set(k, { mods, text: passiveText(mods) });
  }
  return MEMO.get(k);
}
// The sets with a piece on: [{ key, name, n, need, two, all }], two and all the grade each bonus works at (null: not on).
// Pieces of any grade count together; a bonus is only as good as the poorest piece it needs.
export function wornSets(c, equip = c?.equip) {
  const slots = suitSlots(c), by = {};
  for (const s of slots) { const it = ITEMS[equip?.[s]]; if (it?.set && SETS[it.set]) (by[it.set] ||= []).push(it.grade); }
  return Object.entries(by).map(([key, gs]) => {
    gs.sort((a, b) => b - a);
    const need = slots.length, n = gs.length;
    return { key, name: SETS[key].name, n, need, best: gs[0], two: n >= 2 ? gs[1] : null, all: n >= need && need > 2 ? gs[need - 1] : null };
  });
}
// The mods of everything above, for character.js derived.
export function suitMods(c, unarmed, L) {
  const out = [], kind = armorKind(c), M = masteryOf(c, unarmed, L);
  if (kind) out.push(ARMOR_KIND[kind].mods);
  if (M?.on) out.push(M.mods);
  for (const s of wornSets(c)) { if (s.two != null) out.push(setBonus(s.key, 'two', s.two).mods); if (s.all != null) out.push(setBonus(s.key, 'all', s.all).mods); }
  return out;
}
// What a piece says about its set: its name, and both bonuses at this piece's grade.
export function setLines(it) {
  const S = SETS[it?.set];
  return S ? { name: S.name, two: setBonus(it.set, 'two', it.grade).text, all: setBonus(it.set, 'all', it.grade).text } : null;
}

// ---------------- What the strong carry ----------------
// A piece of a set on what you have beaten: its grade by the level it fought at, seldom on the rank and file, often on a
// leader of its kind (a boss). Two times in three it is of a set one of your own party's jobs wears. Nothing the story's
// own people have on them. At most one a battle (combat.js).
export const DROP_LEVELS = [8, 25, 45, 68, 87]; // from this level it is grade I, II, III, IV, V
export const DROP_CHANCE = { boss: 0.3, other: 0.03 };
// The sets a person's own main job wears (samurai and warlord beside their base's, once they are one)
export const setsFor = (c) => { const j = c && mainJob(c); // (nobody: a world with no player in it yet)
  return Object.keys(SETS).filter((k) => SETS[k].job === j && (!SETS[k].adv || c.classes?.[SETS[k].adv] > 0)); };
export function setDrop(rng, m, lvl, party = []) {
  const grade = DROP_LEVELS.findLastIndex((l) => lvl >= l);
  if (grade < 0 || !m || m.unique || !rng.chance(m.tags?.includes('boss') ? DROP_CHANCE.boss : DROP_CHANCE.other)) return null;
  const own = party.flatMap(setsFor), all = Object.keys(SETS);
  return setItemId(own.length && rng.chance(2 / 3) ? rng.pick(own) : rng.pick(all), grade, rng.pick(SET_SLOTS));
}

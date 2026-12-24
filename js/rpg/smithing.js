// Melting gear down and reworking it into a better metal, at a smith or at your own forge and anvil.
//
// Only the metal in an item counts. A sword is so much iron by weight (the base weight of its kind, before mithril's
// lightness); leather, wood and cloth gear has no metal worth the fire. Crude gear is half slag. A smith recovers about
// two thirds of the metal as ingots; you recover less until your smithing skill catches up.
//
// Reworking puts an item through the fire with fresh ingots of the next metal (crude -> iron -> steel -> mithril ->
// orichalcum -> adamantite) and makes it that item: an Iron Longsword becomes a Steel Longsword. Half its weight in new
// ingots goes in. A smith charges for the labour and can supply ingots you lack from his own stock; at your own anvil
// you need every ingot and the skill to work the metal.
import { ITEMS, MATERIALS, MAX_TEMPER, RUNE_TEMPER, HIGH_RARITY, temperOf, baseOf, canTemper, canRune } from '../data/items.js';
import { forgeParts, forgeId } from '../data/affixes.js';
import { setItemId } from '../data/sets.js';

export const METALS = ['crude', 'iron', 'steel', 'mithril', 'orichalcum', 'adamantite'];
export const INGOT = { crude: 'iron_ingot', iron: 'iron_ingot', steel: 'steel_ingot', mithril: 'mithril_ingot', orichalcum: 'orichalcum_ingot', adamantite: 'adamantite_ingot' };
// Smithing skill you need to melt or work a metal yourself (smelt_mithril in data/items.js asks the same 30).
export const WORK_SKILL = { crude: 0, iron: 0, steel: 10, mithril: 30, orichalcum: 45, adamantite: 60 };
// The best metal each smith's forge and skill can handle. A provincial smithy runs iron and steel; mithril wants the
// capital's furnaces; the Imperial Armoury works orichalcum. Nobody in human lands works adamantite: only the dwarves, whose master smith in Feo Jera does.
export const SMITH_TIER = { smith_er: 'steel', cap_smith: 'mithril', arw_armourer: 'orichalcum', feo_smith_0: 'adamantite', feo_smith_1: 'mithril', feo_smith_2: 'mithril' };
// Gear that is not generated per material but is plainly metal: [metal, units].
const SPECIAL = {
  iron_shield: ['iron', 5], mithril_shield: ['mithril', 5], tower_shield: ['iron', 4], iron_helm: ['iron', 2], greathelm: ['steel', 3],
  gauntlets: ['iron', 2], iron_boots: ['iron', 2], pickaxe: ['iron', 2],
};
export const SMITH_YIELD = 0.67;
const MELT_FEE = 0.2; // of the ingots' value
const LABOUR = 0.35; // of the value the rework adds
export const MELT_MINS = { smith: 10, self: 20 };
export const REWORK_MINS = { smith: 180, self: 240 };

const tierIdx = (m) => METALS.indexOf(m);

// The metal in an item: { metal, units } or null. Generated metal gear has an id ending in its material; leather,
// cloth, wood and the one-of-a-kind named weapons have none.
// A combined piece (data/affixes.js) is the metal of the piece it was made as; a tempered one is not melted or reworked.
export function metalOf(id) {
  if (!ITEMS[id]) return null;
  const P = forgeParts(id);
  if (P.temper) return null;
  const plain = P.plain, it = ITEMS[plain];
  if (!it) return null;
  if (SPECIAL[plain]) return { metal: SPECIAL[plain][0], units: SPECIAL[plain][1] };
  if (!it.mat || !MATERIALS[it.mat] || !plain.endsWith('_' + it.mat)) return null;
  // (a shuriken weighs next to nothing in the pack, but it is still steel: one unit)
  const units = it.type === 'weapon' ? it.weapon.weight || 1 : it.weight;
  if (!units) return null;
  return { metal: it.mat, units };
}

// How well you melt and rework metal yourself: 0.4 of the metal at smithing 0, rising to 0.7 at smithing 30.
export function selfYield(skill = 0) { return 0.4 + Math.min(0.3, Math.max(0, skill) / 100); }

// What melting one item gives back: { ingot, n, metal } (n can be 0 for a crude scrap too small to bother with).
export function meltYield(id, yieldFrac = SMITH_YIELD) {
  const m = metalOf(id);
  if (!m) return null;
  const n = Math.round(m.units * yieldFrac * (m.metal === 'crude' ? 0.5 : 1));
  return { ingot: INGOT[m.metal], n, metal: m.metal };
}

// What a smith charges to melt one item (before the price adjustments for who you are).
export function meltFee(id) {
  const y = meltYield(id);
  if (!y) return 0;
  return Math.max(5, Math.round(ITEMS[y.ingot].value * Math.max(1, y.n) * MELT_FEE));
}

// The id this item becomes when reworked one metal up, or null (no metal, already adamantite, or no such item).
// A combined piece keeps its affixes through the fire.
export function nextMetalId(id) {
  const m = metalOf(id);
  const P = forgeParts(id);
  if (!m || SPECIAL[P.plain]) return null;
  const it = ITEMS[P.plain];
  const next = METALS[tierIdx(it.mat) + 1];
  if (!next) return null;
  const plain = P.plain.slice(0, -(it.mat.length + 1)) + '_' + next;
  if (!ITEMS[plain]) return null;
  const to = forgeId(plain, P.aff);
  return ITEMS[to] ? to : null;
}

// The rework from one metal to the next: { from, to, metal, ingot, need, labour } where labour is the smith's fee
// before price adjustments.
export function reworkPlan(id) {
  const to = nextMetalId(id);
  if (!to) return null;
  const m = metalOf(id);
  const metal = ITEMS[to].mat;
  const need = Math.max(1, Math.ceil(m.units / 2));
  const labour = Math.max(10, Math.round((ITEMS[to].value - ITEMS[id].value) * LABOUR));
  return { from: id, to, metal, ingot: INGOT[metal], need, labour };
}

// Can this smith (an NPC id) work the metal? Unknown smiths are provincial: up to steel.
export function smithCanWork(smithId, metal) {
  return tierIdx(metal) <= tierIdx(SMITH_TIER[smithId] || 'steel');
}
// Who can work the metal when this smith can't: a hint for the forge screen (null if nobody needs naming). On Feo
// Jera's smiths' row the master smith is a few steps away, so it names that forge rather than a far city.
export function whoElseWorks(smithId, metal) {
  if (/^feo_smith_[12]$/.test(smithId || '') && smithCanWork('feo_smith_0', metal)) return 'the Master Smith at the first forge on this row, the one furthest from the great furnace, can';
  return { mithril: 'the smith in the Royal Capital can', orichalcum: 'the Imperial Armoury in Arwintar can, and the Master Smith in Feo Jera', adamantite: 'only the Master Smith in Feo Jera, under the mountain, can' }[metal] || null;
}
// Can you work the metal yourself at this smithing skill?
export function selfCanWork(skill, metal) { return (skill || 0) >= (WORK_SKILL[metal] ?? 999); }

// The full price of a rework at a smith, given how many of the needed ingots you hand over yourself and what one of
// the smith's ingots costs you: { useOwn, buy, ingotCost, labour, total }.
export function reworkCost(plan, have, ingotPrice, labourMod = 1) {
  const useOwn = Math.min(have, plan.need);
  const buy = plan.need - useOwn;
  const ingotCost = buy * ingotPrice;
  const labour = Math.max(1, Math.round(plan.labour * labourMod));
  return { useOwn, buy, ingotCost, labour, total: ingotCost + labour };
}

// Which of a pile of inventory slots are worth melting, grouped by item id: [{ id, count, ingot, n }] — n per item.
export function meltable(inv, yieldFrac = SMITH_YIELD) {
  const by = new Map();
  for (const s of inv) {
    const y = meltYield(s.id, yieldFrac);
    if (!y) continue;
    const e = by.get(s.id) || { id: s.id, count: 0, ingot: y.ingot, n: y.n, metal: y.metal };
    e.count += s.n;
    by.set(s.id, e);
  }
  return [...by.values()].sort((a, b) => tierIdx(a.metal) - tierIdx(b.metal) || ITEMS[a.id].name.localeCompare(ITEMS[b.id].name));
}

// Tempering: any weapon, shield or piece of armour can go back to the smith to be hardened, up to three times
// (+1, +2, +3). A weapon gains +1 damage at the bottom of its range and about 10% at the top per level (and +1 spell
// power on a staff); armour gains +1 Defence per level. Each level takes ingots of the metal its tier is worked in
// (beginner and early gear iron and steel, mid mithril, late orichalcum, end adamantite) and labour. A tempered
// piece keeps its id with +N on the end, so it cannot also be reworked into a new metal or melted: the temper
// would be lost in the fire.
export const TEMPER_METAL = { beginner: 'iron', early: 'steel', mid: 'mithril', late: 'orichalcum', end: 'adamantite' };
export const TEMPER_MINS = { smith: 120, self: 180 };
export function temperPlan(id) {
  if (!canTemper(id)) return null;
  const n = temperOf(id) + 1, base = baseOf(id), it = ITEMS[base];
  const metal = TEMPER_METAL[it.tier || 'beginner'];
  const to = `${base}+${n}`;
  // a Legendary or World piece is worked at what its level is worth, not what it would fetch (most are beyond price)
  const worth = HIGH_RARITY.has(it.rarity) ? Math.max(30, it.lvl || 1) ** 2 * 120 : it.value;
  return { from: id, to, metal, ingot: INGOT[metal], need: n, labour: Math.max(20, Math.round(worth * 0.15 * n)), temper: n, max: MAX_TEMPER };
}

// Runes: a piece already tempered to +3 can take a dwarven rune cut into it (data/items.js canRune), which works as a
// fourth temper. Only a runesmith can do it, and there are none left but Gondo Firebeard, once your guild has paid for
// his research (game/game.js runeState). Two ingots of the metal the piece is tempered in, the gold and silver of the
// inlay, and most of a day. All of it this game's own.
export const RUNE_DAYS = 14;
export const RUNE_HOURS = 8;
export function runePlan(id) {
  if (!canRune(id)) return null;
  const base = baseOf(id), it = ITEMS[base], metal = TEMPER_METAL[it.tier || 'beginner'];
  return { from: id, to: `${base}+${RUNE_TEMPER}`, metal, ingot: INGOT[metal], need: 2, cost: Math.max(100, Math.round(it.value * 0.4)) };
}

// Raising: a piece of an armour set (data/sets.js) worked up into the same piece of the next grade, its affixes and
// temper kept. Each grade takes the metal it is made with, a kind's own stuff beside it (cloth its silk, medium and light
// their leather), and for the last one storm glass. Only the metal can come from the smith's stock.
const RAISE_METAL = [null, 'mithril', 'orichalcum', 'adamantite', 'adamantite'];
const RAISE_INGOTS = { heavy: { body: 4, head: 2, hands: 2, feet: 2 }, medium: { body: 3, head: 2, hands: 1, feet: 1 }, light: { body: 2, head: 1, hands: 1, feet: 1 }, cloth: { body: 1, head: 1, hands: 1, feet: 1 } };
const RAISE_STUFF = { medium: 'leather', light: 'leather', cloth: 'fine_silk' };
export function raisePlan(id) {
  const P = forgeParts(id), it = ITEMS[P.plain];
  if (!it?.set || it.grade >= 4) return null;
  const g = it.grade + 1, to = forgeId(setItemId(it.set, g, it.slot), P.aff, P.temper), metal = RAISE_METAL[g];
  if (!ITEMS[to]) return null;
  const also = [];
  if (RAISE_STUFF[it.wc]) also.push([RAISE_STUFF[it.wc], (it.slot === 'body' ? 2 : 1) * (it.wc === 'cloth' ? 1 : 2)]);
  if (g === 4) also.push(['storm_glass', it.slot === 'body' ? 2 : 1]);
  return { from: id, to, metal, ingot: INGOT[metal], need: RAISE_INGOTS[it.wc][it.slot] + (g === 4 ? 1 : 0), labour: Math.max(20, Math.round((ITEMS[setItemId(it.set, g, it.slot)].value - it.value) * LABOUR)), also };
}
export const PLANS = { rework: reworkPlan, temper: temperPlan, raise: raisePlan };

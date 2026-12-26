// Gear you keep at home. What lies in your own chests (the house you bought, your guild's house and the rooms under it,
// the buildings on your land and the land's store, the lair you hold and its hoard) can be put on from the menus, by you
// and by anyone of yours, without being carried: the pack page lists it, and every auto-equip counts it
// (Game.homeGear, gearPool, takeHome). It leaves the chest when it is put on; what comes off goes in the pack.
//
// Only what is yours: a rented room is not, nor another player's guild house, even one you serve in (their chests open
// to your hand there, as they did).
import { isEquip, ITEMS } from '../data/items.js';
import { invAdd, invTake } from './character.js';

// The chests that stand in a lair (world/structures.js), by what is in them the first time they are opened.
const LAIR_CHEST = { goblin_cache: 'goblincamp', mine_cache: 'mine', crypt_hoard: 'crypt', brain_chest: 'hideout', bandit_cache: 'hideout' };
export const lairChest = (S, loot) => !!loot && !!S.lair && !S.lair.lost && LAIR_CHEST[loot] === S.lair.id;

// The chests on your land are kept as '<this>:x,y,z' in S.chests. In a co-op world S.chests is everyone's and every
// player's land is a map of the same shape, so there the name has a mark of your own in it.
export function landKey(S) {
  if (!S.coop || !S.estate) return 'estate';
  S.estate.box ||= Math.random().toString(36).slice(2, 10);
  return 'estate.' + S.estate.box;
}
// Chests filled on your land in a co-op world before they had your mark: yours once you set foot there again (visit), or
// at once if the world has nobody else in it.
export function claimLand(S, visit) {
  if (!S.coop || !S.estate || !S.chests || (!visit && (S.coop.members || []).length > 1)) return;
  for (const k of Object.keys(S.chests)) {
    if (!k.startsWith('estate:')) continue;
    const to = landKey(S) + k.slice(6);
    if (!S.chests[to]) S.chests[to] = S.chests[k];
    else { S.chests[to].items.push(...(S.chests[k].items || [])); S.chests[to].coin = (S.chests[to].coin || 0) + (S.chests[k].coin || 0); }
    delete S.chests[k];
  }
}

// Your own stores: [{ where: 'in the chest at your house', items }]. plan: the borderlands' plan (whose chest is whose).
export function stores(S, plan) {
  const out = [], add = (where, items) => { if (items?.length) out.push({ where, items }); };
  claimLand(S, false);
  const base = S.guild?.base && S.guild.base !== 'estate' ? S.guild.base : null, land = S.estate ? landKey(S) + ':' : null;
  for (const [key, ch] of Object.entries(S.chests || {})) {
    if (!ch?.items?.length || ch.lock) continue;
    if (key.includes(':')) { if (land && key.startsWith(land)) add('in a chest on your land', ch.items); continue; }
    const info = plan?.interact.get(key), bid = info?.building;
    if (bid && bid === base) add('in a chest at your guild\'s house', ch.items);
    else if (bid && bid === S.house) add('in a chest at your house', ch.items);
    else if (lairChest(S, info?.loot)) add('in a chest at your lair', ch.items);
  }
  if (S.house) add('in your people\'s store at your house', S.houseChest);
  if (S.estate) add('in your land\'s store', S.estate.store?.items);
  if (S.lair && !S.lair.lost) add('in your lair\'s hoard', S.lair.hoard);
  return out;
}
// Every piece of gear in them: [{ id, n, col?, where, items, entry }]
export function gear(S, plan) {
  return stores(S, plan).flatMap(({ where, items }) => items.filter((x) => x.n > 0 && isEquip(ITEMS[x.id])).map((x) => ({ id: x.id, n: x.n, ...(x.col ? { col: x.col } : {}), where, items, entry: x })));
}
// One of a piece out of its chest and into the pack, to be put on: that one (from gear()), or the first of its kind (a
// plain one before a garment in colours of its own). Returns { entry: it in the pack, back() }, or null.
export function take(S, plan, id, one = null) {
  const list = gear(S, plan), from = one && one.items.includes(one.entry) ? one : list.find((x) => x.id === id && !x.col) || list.find((x) => x.id === id);
  if (!from) return null;
  const got = invTake(from.items, id, from.entry);
  if (!got) return null;
  invAdd(S.inv, id, 1, got.col);
  const entry = S.inv.findLast((x) => x.id === id && (!got.col || x.col)) || null;
  return { entry, where: from.where, back: () => { const x = invTake(S.inv, id, entry); if (x) invAdd(from.items, id, 1, x.col); } };
}
// The gear in a lair's hoard, taken out of it (a lair given up: what you kept there goes with you).
export function emptyHoard(S) {
  const H = S.lair?.hoard || [], out = H.filter((x) => isEquip(ITEMS[x.id]));
  for (const x of out) { H.splice(H.indexOf(x), 1); invAdd(S.inv, x.id, x.n, x.col); }
  return out.reduce((n, x) => n + x.n, 0);
}

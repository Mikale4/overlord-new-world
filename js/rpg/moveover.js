// A save from before the class tree (docs/CLASS_PLAN.md, data/overhaul.js), changed over once, as the owner decided:
//   the player keeps every level they had, all of them to be chosen again (c.regain: no mentor is asked for these), and
//   gear, money, guild, land, companions, crafts, karma, deeds, their race and what they have read;
//   everyone in their service keeps their level, their gear and what they have learned: the levels are taken again in the
//   classes that stand in the old ones' place, and may once be chosen anew (character.js lateChoice).
// The character as they were is kept in the save (S.before). Nothing here does anything while the tree is off.
import * as CH from './character.js';
import { OVERHAUL } from '../data/overhaul.js';
import { CLASSES } from '../data/classes.js';
import { RACES, RACE_ORDER } from '../data/races.js';
import { WAS, TREE, raceBase } from '../data/tree.js';
import { ITEMS, GONE } from '../data/items.js';
import { guestMove, oldClasses, onRoad } from './guests.js';

export const TREE_V = 1; // (c.tv on a player character: which tree they were made in or moved to)
// Who a player can be: every race there is. (For a while only the fifteen with a line of three ways in the tree were offered;
// the owner: "bring all of the races back to charactrer creation. ive changed my mind on ridding them from it".)
export const TREE_RACES = Object.values(TREE.race).map((R) => R.race);
export const NEW_RACES = RACE_ORDER.filter((r) => RACES[r]);
const offered = (race) => NEW_RACES.includes(race);
// The class of their own a race begins with: the tree's base, or for the others the first of the short line they always
// had (data/classes.js, data/oldraces.js), which nobody needs to teach them. A Half-Elf has none: a job from the start.
export const raceClass = (race) => raceBase(race) || RACES[race]?.racial?.[0] || null;
const share = (v, m) => (m > 0 ? Math.min(1, Math.max(0, (v ?? m) / m)) : 1);

// Somebody of the player's: the same level, along the road of what they were. Classes the tree left as they were (a
// troll's, a naga's: peoples with no line in it) stay as they are. The levels moved; 0 if there was nothing to move.
export function moveChar(c) {
  if (!OVERHAUL || !c?.classes || c.isPlayer) return 0;
  if (onRoad(c)) { const L = CH.totalLevel(c); if (!guestMove(c)) return 0; CH.lateChoice(c); return L; }
  const olds = oldClasses(c).filter((k) => WAS[k]).map((k) => [k, c.classes[k]]);
  if (!olds.length) return 0;
  CH.payAttrPoints(c); // (what was earned is paid for: the levels are taken a second time below)
  const L = CH.totalLevel(c), was = CH.derived(c), hp = share(c.hp, was.maxHp), mp = share(c.mp, was.maxMp), sp = share(c.sp, was.maxSp), pend = c.pendingLevels || 0;
  c.peak = Math.max(c.peak || 0, L);
  let n = 0;
  for (const [k, lv] of olds) {
    for (const [a, g] of Object.entries(CH.growthOf(CLASSES[k], c))) c.grow[a] = (c.grow[a] || 0) - g * lv;
    delete c.classes[k];
    for (const o of [c.rolls, c.picked]) for (const x of Object.keys(o || {})) if (x.startsWith(`${k}:`)) delete o[x];
    n += lv;
  }
  if (!Object.keys(c.classes).length) c.grow = Object.fromEntries(CH.ATTRS.map((a) => [a, 0])); // (no crumbs of the old sums left)
  c.pendingLevels = 0;
  const main = olds.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  const left = CH.spreadLevels(c, n, CH.kindClasses(c) ? CH.classPlan(c, main) : CH.worldRoad(c, olds));
  CH.suitSkills(c);
  c.pendingLevels = pend + left;
  CH.lateChoice(c);
  const now = CH.derived(c);
  c.hp = Math.max(c.hp > 0 ? 1 : 0, Math.round(now.maxHp * hp)); c.mp = Math.round(now.maxMp * mp); c.sp = Math.round(now.maxSp * sp);
  CH.clampVitals(c);
  return n;
}

// What a character of before had earned (their level, those not yet chosen among them, and the experience past it), with
// xp more on top: { lvl, xp }.
function earned(P, more = 0) {
  let lvl = CH.totalLevel(P) + (P.pendingLevels || 0), xp = Math.max(0, P.xp || 0) + more;
  while (lvl < CH.MAX_LEVEL && xp >= CH.xpToNext(lvl)) { xp -= CH.xpToNext(lvl); lvl++; }
  return { lvl, xp };
}
// c's levels as they should be: n of them waiting to be chosen, in any class, with their attribute points.
function giveLevels(c, n, xp) {
  c.pendingLevels = (c.pendingLevels || 0) + n;
  c.regain = Math.min(c.pendingLevels, (c.regain || 0) + n);
  c.xp = xp;
  CH.payAttrPoints(c);
  c.peak = Math.max(c.peak || 0, CH.totalLevel(c) + c.pendingLevels);
  c.back = 1; // (given back: never twice)
}

// The player: every level theirs to choose again, everything that is not a level kept. race: the one they chose (chooseRace below),
// if theirs is no longer offered; until they choose, they are human. inv: the pack, for gear they can no longer use.
export function movePlayer(S, race = null) {
  const P = race ? S.before?.player : S.player;
  if (!OVERHAUL || !P?.classes || (!race && P.tv)) return null;
  const c = structuredClone(P), born = P.born || CH.guessBorn(P), from = P.race;
  const to = race || (offered(from) ? from : 'human'), ask = !race && !offered(from);
  const had = earned(P);
  if (!race) S.before = { player: structuredClone(P), t: S.t, lvl: had.lvl };
  c.attrs = Object.fromEntries(CH.ATTRS.map((a) => [a, Math.max(1, (born[a] ?? 10) - (RACES[from]?.attr?.[a] || 0) + (RACES[to].attr?.[a] || 0))]));
  Object.assign(c, { race: to, tv: TREE_V, born: { ...c.attrs }, classes: {}, grow: Object.fromEntries(CH.ATTRS.map((a) => [a, 0])), rolls: {}, picked: {}, rolledOld: 2, xp: 0, pendingLevels: 0, attrPoints: 0, rollSeed: Math.floor(Math.random() * 2 ** 31) });
  const gift = to === 'human' ? CH.talentOf(P.race === 'human' ? P : c) : null;
  for (const k of ['peak', 'paid', 'element', 'elementPicked', 'bardOwed', 'dragonOut', 'taught', 'talent', 'talent2', 'regain', 'kept']) delete c[k];
  if (gift) c.talent = gift;
  if (race) c.equip = S.player.equip; // (chosen after the change: what they wear now, not what they wore then)
  c.paid = 0; // (the points spent before are earned again with the levels)
  giveLevels(c, had.lvl, had.xp);
  S.player = c;
  if (ask) S.raceAsk = from; else delete S.raceAsk;
  packGear(S, c);
  CH.restore(c);
  return c;
}
// What they cannot wear any more goes to the pack, whole: a cursed piece that breaks when it is taken off too (it is
// the change that takes it off, not they).
// (their level is what they will be once every level is chosen: nothing goes to the pack for want of levels they have)
const grown = (c) => ({ ...c, classes: { ...c.classes, [raceClass(c.race) || 'jb_warrior']: (c.classes[raceClass(c.race) || 'jb_warrior'] || 0) + (c.pendingLevels || 0) } });
function packGear(S, c) {
  for (const [slot, id] of Object.entries(c.equip || {})) {
    if (!id || !CH.equipProblem(grown(c), id, slot)) continue;
    if (ITEMS[id]?.cursed === 'breaks') { CH.invAdd(S.inv, id); c.equip[slot] = null; } else CH.unequip(c, S.inv, slot);
  }
  CH.settleGear(c, S.inv);
}
// The race they choose, when S.raceAsk says theirs is no longer offered.
export function chooseRace(S, race) {
  if (!S.raceAsk || !offered(race) || !RACES[race]) return null;
  if (S.player.race !== S.raceAsk) return movePlayer(S, race);
  // one who was changed over and left as they were (askLeft): what they have done since is kept, job classes and all;
  // the levels of their old race are taken again in the new one's
  const c = S.player;
  const n = CH.changeRace(c, race);
  if (n) { if (c.regain) c.regain = Math.min(c.pendingLevels, c.regain + n); else CH.addClassLevel(c, raceClass(race) || 'jb_warrior'); }
  delete S.raceAsk;
  packGear(S, c);
  CH.clampVitals(c);
  return c;
}
// A save that was still asking its player for another race, from when theirs was not offered: it is again, and they are
// what they were.
function askNoMore(S) {
  if (!S.raceAsk || !offered(S.raceAsk)) return;
  if (S.player.race !== S.raceAsk && S.before?.player) movePlayer(S, S.raceAsk);
  delete S.raceAsk;
}

// For a day the change took the levels as well (the owner: "Characters that were reset to level 1 should still have their
// levels. They just have to pick them all over again."): whoever it was done to gets them back, once. What they have
// taken since stays as it is, and the experience of it counts on top. The record of who they were (S.before), or null: an
// heir who went on in their place (game.js inherit) is somebody else, and is owed nothing.
export function owed(S) {
  const B = S?.before, P = S?.player;
  if (!OVERHAUL || !B?.player || !P?.tv || P.back || P.id !== B.player.id || (S.lineage || []).some((x) => x.died >= (B.t || 0))) return null;
  return B;
}
function giveBack(S) {
  const B = owed(S), c = S.player;
  if (!B || (S.raceAsk && c.race !== S.raceAsk)) return null; // (their race still to be chosen: movePlayer begins from what they were)
  const now = CH.totalLevel(c) + (c.pendingLevels || 0);
  let since = Math.max(0, c.xp || 0);
  for (let L = 1; L < now; L++) since += CH.xpToNext(L);
  const had = earned(B.player, since);
  if (had.lvl <= now) { c.back = 1; return null; }
  CH.payAttrPoints(c);
  // one who has not taken a level since: the first one, in their race's class, was not their choice either
  const only = Object.keys(c.classes);
  if (now === 1 && only.length === 1 && only[0] === raceClass(c.race)) { CH.unmakeLevels(c); c.regain = 1; }
  giveLevels(c, had.lvl - now, had.xp);
  // what went to the pack for want of the levels is put on again, where nothing else is worn
  for (const [slot, id] of Object.entries(B.player.equip || {})) {
    if (!id || c.equip[slot] || ITEMS[id]?.cursed || !CH.invCount(S.inv, id) || CH.equipProblem(grown(c), id, slot)) continue;
    if (CH.invRemove(S.inv, id, 1)) c.equip[slot] = id;
  }
  CH.settleGear(c, S.inv);
  CH.clampVitals(c);
  return { player: had.lvl, was: now, again: true, people: [], coin: 0 };
}

// The Dice of Renewal and Seals of Choice in the pack are of no use now: bought back at their whole price. Copper.
function buyBack(S) {
  let coin = 0;
  for (const id of GONE) { const n = CH.invCount(S.inv, id); if (n && CH.invRemove(S.inv, id, n)) coin += ITEMS[id].value * n; }
  S.coin = (S.coin || 0) + coin;
  return coin;
}

// What the classes of everyone in the save teach now and did not when they took them (character.js fillSlots): filled,
// and told of. [{ c, n }, ...], the player first; [] when there is nothing new.
export function fillSave(S) {
  if (!OVERHAUL || !S?.player || S.raceAsk) return [];
  const all = [S.player, ...Object.values(S.companions || {}), ...Object.values(S.npcs || {}).flatMap((n) => [n?.traveler, n?.fellowBuild])].filter((c) => c?.classes);
  const mine = new Set([S.player, ...Object.values(S.companions || {})]);
  return all.map((c) => ({ c, n: CH.fillSlots(c).length })).filter((r) => r.n && mine.has(r.c));
}

// The whole save, once: { player: the level they are, all to be chosen, people: [[name, level], ...], coin: paid for what
// is of no use now }, or null if it was done already. again: done before, and only the levels given back now (giveBack).
export function moveSave(S) {
  if (!OVERHAUL || !S?.player) return null;
  if (S.player.tv) { askNoMore(S); return giveBack(S); }
  const people = [];
  for (const c of [...Object.values(S.companions || {}), ...Object.values(S.npcs || {}).flatMap((n) => [n?.traveler, n?.fellowBuild])]) if (moveChar(c)) people.push([c.name, CH.totalLevel(c)]);
  movePlayer(S);
  return { player: S.before.lvl, people, coin: buyBack(S) };
}

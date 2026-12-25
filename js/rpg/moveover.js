// A save from before the class tree (docs/CLASS_PLAN.md, data/overhaul.js), changed over once, as the owner decided:
//   the player begins again at level 1, keeping gear, money, guild, land, companions, crafts, karma, deeds and what they
//   have read; one of a people no longer offered at creation chooses one of the fifteen that are;
//   everyone in their service keeps their level, their gear and what they have learned: the levels are taken again in the
//   classes that stand in the old ones' place, and may once be chosen anew (character.js lateChoice).
// The character as they were is kept in the save (S.before). Nothing here does anything while the tree is off.
import * as CH from './character.js';
import { OVERHAUL } from '../data/overhaul.js';
import { CLASSES } from '../data/classes.js';
import { RACES } from '../data/races.js';
import { WAS, TREE, raceBase } from '../data/tree.js';
import { ITEMS, GONE } from '../data/items.js';
import { guestMove, oldClasses, onRoad } from './guests.js';

export const TREE_V = 1; // (c.tv on a player character: which tree they were made in or moved to)
export const NEW_RACES = Object.values(TREE.race).map((R) => R.race);
// (the lizardmen and the magical beasts have lines too, for those of the world: no player is one of them now)
const offered = (race) => NEW_RACES.includes(race);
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

// The player: level 1 of their people, everything that is not a level kept. race: the one they chose (chooseRace below),
// if theirs is no longer offered; until they choose, they are human. inv: the pack, for gear they can no longer use.
export function movePlayer(S, race = null) {
  const P = race ? S.before?.player : S.player;
  if (!OVERHAUL || !P?.classes || (!race && P.tv)) return null;
  const c = structuredClone(P), born = P.born || CH.guessBorn(P), from = P.race;
  const to = race || (offered(from) ? from : 'human'), ask = !race && !offered(from);
  if (!race) S.before = { player: structuredClone(P), t: S.t, lvl: CH.totalLevel(P) };
  c.attrs = Object.fromEntries(CH.ATTRS.map((a) => [a, Math.max(1, (born[a] ?? 10) - (RACES[from]?.attr?.[a] || 0) + (RACES[to].attr?.[a] || 0))]));
  Object.assign(c, { race: to, tv: TREE_V, born: { ...c.attrs }, classes: {}, grow: Object.fromEntries(CH.ATTRS.map((a) => [a, 0])), rolls: {}, picked: {}, rolledOld: 2, xp: 0, pendingLevels: 0, attrPoints: 0, rollSeed: Math.floor(Math.random() * 2 ** 31) });
  const gift = to === 'human' ? CH.talentOf(P.race === 'human' ? P : c) : null;
  for (const k of ['peak', 'paid', 'element', 'elementPicked', 'bardOwed', 'dragonOut', 'taught', 'talent', 'talent2']) delete c[k];
  if (gift) c.talent = gift;
  if (race) c.equip = S.player.equip; // (chosen after the change: what they wear now, not what they wore then)
  CH.addClassLevel(c, raceBase(to), true);
  S.player = c;
  if (ask) S.raceAsk = from; else delete S.raceAsk;
  packGear(S, c);
  CH.restore(c);
  return c;
}
// What they cannot wear any more goes to the pack, whole: a cursed piece that breaks when it is taken off too (it is
// the change that takes it off, not they).
function packGear(S, c) {
  for (const [slot, id] of Object.entries(c.equip || {})) {
    if (!id || !CH.equipProblem(c, id, slot)) continue;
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
  if (CH.changeRace(c, race)) CH.addClassLevel(c, raceBase(race));
  delete S.raceAsk;
  packGear(S, c);
  CH.clampVitals(c);
  return c;
}
// For some hours a lizardman or a magical beast was changed over without being asked: they are asked now.
function askLeft(S) { const P = S.player; if (P.tv && !S.raceAsk && !offered(P.race) && raceBase(P.race) && S.before?.player?.race === P.race) S.raceAsk = P.race; }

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

// The whole save, once: { player: the level they were, people: [[name, level], ...], coin: paid for what is of no use
// now }, or null if it was done already.
export function moveSave(S) {
  if (!OVERHAUL || !S?.player) return null;
  if (S.player.tv) { askLeft(S); return null; }
  const lvl = CH.totalLevel(S.player), people = [];
  for (const c of [...Object.values(S.companions || {}), ...Object.values(S.npcs || {}).flatMap((n) => [n?.traveler, n?.fellowBuild])]) if (moveChar(c)) people.push([c.name, CH.totalLevel(c)]);
  movePlayer(S);
  return { player: lvl, people, coin: buyBack(S) };
}

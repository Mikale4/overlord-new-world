// The night Jaldabaoth came to the royal capital, as rules on the save state S (game/riot.js plays it in Re-Estize's
// streets, on the map's places in world/reestize.js riotMeta).
//
// From the books (volume 6): a demon calling himself Jaldabaoth (Demiurge, masked) raises a wall of flame round a
// district of the capital, and his demons hold the streets inside it; his maids, masked too, are with him. The
// capital's adventurers, Blue Rose among them, hold a line outside the flames, and Momon of E-Rantel goes in and fights
// him, until Jaldabaoth withdraws with his demons and the flames die. The demons carried off goods and people.
//
// This game's: the hours; which demons, how many, and where; the people held in the street to be carried off, and
// freeing them; the Crown's pay for those who stood on the line; and what each of these is worth.
import { DAY, HOUR } from '../sim/time.js';

// When: the wall goes up late on day 57 (after the raid on the eight houses, and Jaldabaoth at one of them: sim/
// director.js eight_houses, hellfire), Momon comes up the East Road in the small hours, and before dawn Jaldabaoth
// is gone. sim/director.js capital_riot (day 58, midnight) is the night as the rest of the world hears of it.
export const RIOT = {
  start: 57 * DAY + 23.5 * HOUR,
  momon: 58 * DAY + 1.5 * HOUR, // Momon and Nabe reach the line
  duel: 58 * DAY + 2 * HOUR, // and face Jaldabaoth in the road
  gone: 58 * DAY + 2.75 * HOUR, // he withdraws, his demons with him, and whoever they still hold
  end: 58 * DAY + 5 * HOUR, // dawn: the line breaks up
};
// The demons in a street, by how far in it is: imps at the edge, hell hounds further in, and the worst by the
// centre and round Jaldabaoth himself. [monster, level]
export const TIERS = {
  1: [['imp', 8], ['imp', 8], ['hell_hound', 12]],
  2: [['hell_hound', 16], ['hell_hound', 16], ['imp', 12]],
  3: [['hell_hound', 24], ['hell_hound', 24], ['imp', 18], ['imp', 18]],
};
export const PAY = { pack: 40, captive: 60 }; // the Crown's pay, per tier of a pack beaten and per person freed

export function riot(S) { return (S.riot ||= { started: null, asked: null, choice: null, beaten: [], freed: [], met: 0, jal: null, purse: 0, over: null }); }
// Is the night on now (the wall up, and not yet over)?
export function riotOn(S, t = S.t) { return t >= RIOT.start && t < RIOT.gone && !S.riot?.over && S.riot?.jal !== 'beaten'; }
// Where the night has got to: 'before', 'fire' (the wall is up), 'momon' (he is at the line), 'duel', 'after' (it is
// over; the line lingers until dawn), 'done'.
export function phase(S, t = S.t) {
  if (t < RIOT.start) return 'before';
  if (t >= RIOT.end) return 'done';
  if (S.riot?.over || S.riot?.jal === 'beaten' || t >= RIOT.gone) return 'after';
  if (t >= RIOT.duel) return 'duel';
  if (t >= RIOT.momon) return 'momon';
  return 'fire';
}
// The packs still in the streets: [{ id, x, y, z, tier, members }]
export function packsLeft(S, M) {
  const st = riot(S);
  return M.packs.filter((p) => !st.beaten.includes(p.id)).map((p) => ({ ...p, members: TIERS[p.tier].map(([m, l]) => [m, l]) }));
}
// A pack is beaten: what it is worth (the game applies it).
export function packBeaten(S, M, id) {
  const st = riot(S), p = M.packs.find((q) => q.id === id);
  if (!p || st.beaten.includes(id)) return null;
  st.beaten.push(id);
  st.purse += PAY.pack * p.tier;
  const guards = M.captives.filter((c) => c.guard === id).map((c) => c.id);
  return { rep: { crown: 1 + p.tier }, karma: 3 * p.tier, tier: p.tier, left: M.packs.length - st.beaten.length, guards };
}
// Can these people be led out? Not while the demons watching them are still there.
export function canFree(S, M, id) {
  const st = riot(S), c = M.captives.find((q) => q.id === id);
  if (!c || st.freed.includes(id) || st.over) return false;
  return st.beaten.includes(c.guard);
}
export function free(S, M, id) {
  if (!canFree(S, M, id)) return null;
  const st = riot(S), c = M.captives.find((q) => q.id === id);
  st.freed.push(id);
  st.purse += PAY.captive * c.n;
  return { rep: { crown: 2 * c.n }, karma: 6 * c.n, n: c.n };
}
// Morning: who was carried off, and what the Crown pays you for your night. Kept in S.riot.
export function settle(S, M) {
  const st = riot(S);
  if (st.over) return null;
  st.over = S.t;
  const held = M.captives.filter((c) => !st.freed.includes(c.id));
  st.taken = held.reduce((n, c) => n + c.n, 0);
  st.saved = M.captives.filter((c) => st.freed.includes(c.id)).reduce((n, c) => n + c.n, 0);
  const pay = st.choice === 'shelter' ? 0 : st.purse;
  st.paid = pay;
  S.coin = (S.coin || 0) + pay;
  return { taken: st.taken, saved: st.saved, beaten: st.beaten.length, pay, jal: st.jal };
}
// What the world says about it afterwards, if you did anything worth a word.
export function chronicleLine(S, name) {
  const st = S.riot;
  if (!st || !st.over) return null;
  if (st.jal === 'beaten') return `On the night of the demons in the royal capital, ${name} fought Jaldabaoth in the street, and the demon emperor withdrew.`;
  if (!st.beaten.length && !st.saved) return null;
  const bits = [];
  if (st.beaten.length) bits.push(`cut down ${st.beaten.length === 1 ? 'a pack' : `${st.beaten.length} packs`} of demons inside the wall of flame`);
  if (st.saved) bits.push(`brought ${st.saved} ${st.saved === 1 ? 'person' : 'people'} the demons had taken back out through the fire`);
  return `On the night of the demons in the royal capital, ${name} ${bits.join(' and ')}.`;
}

// The arena crowd (this game's own; the books have the Imperial Arena's crowds but nothing of how they behave in a
// fight). It watches every fight on the sand, yours and the bouts you watch from the stands, and answers what happens
// in it. Pure rules: the battle view (game/battleview.js) hands it each event as it is shown, makes the stands jump
// up, shout and roar, and the game (game.js arenaFight) pays what the crowd throws at the end of a fight of yours.
//
// Excitement runs from 0 to 100. A heavy blow, a critical, a fighter cut down and above all a turned fight raise it;
// blocks and parries draw a gasp; misses, a fight that drags, a long heal or someone running from it let it sink or
// draw boos. The crowd takes the side of whoever is losing (it wants a fight, not a rout) and roars for a comeback.
// At the end of a fight of yours that you won with the stands roused, coins rain onto the sand and the crowd talks
// about you (fame); lose a fight it loved and it still sees you off with applause.
import { clamp } from '../core/math.js';

export const START = 20;
export function newCrowd() { return { ex: START, peak: START, fav: null, n: 0, misses: 0, said: 0 }; }

// How much of a side's health is left (0..1).
export function sideShare(units, side) {
  let h = 0, m = 0;
  for (const u of units) if (u.side === side && !u.summoned) { h += u.alive ? Math.max(0, u.hp) : 0; m += u.maxHp || 1; }
  return m ? h / m : 0;
}
const SHOUTS = {
  kill: ['Blood on the sand!', 'Again! Again!', 'Did you see that?', 'Down he goes!', 'That\'s how it\'s done!'],
  big: ['Ooh, that one hurt!', 'Hit him again!', 'Yes!', 'Finish it!'],
  crit: ['What a blow!', 'Right through the guard!', 'Ha! Did you see that?'],
  turn: ['They\'re not done yet!', 'Get up! Get up!', 'Now it\'s a fight!', 'Look at that, look at that!'],
  block: ['Ooh!', 'Held it!', 'Close!'],
  miss: ['Hit something!', 'My grandmother swings better!', 'Get on with it!'],
  boo: ['Coward!', 'Fight, damn you!', 'Boo!', 'We paid to see a fight!'],
  drag: ['Wake up down there!', 'Is this a fight or a dance?', 'Get on with it!'],
};
// Hear one event of the battle (rpg/combat.js emit) with the units as they stand after it. Returns what the stands
// do, or null: { kind: 'roar' | 'gasp' | 'groan' | 'boo', size: 1..3, shout, fav } (fav: the side they are behind).
export function crowdHear(C, e, units) {
  let gain = 0, r = null;
  const unit = (id) => units.find((u) => u.uid === id);
  const line = (k) => SHOUTS[k][(C.said++) % SHOUTS[k].length];
  switch (e.type) {
    case 'damage': {
      const t = unit(e.uid), src = unit(e.src), frac = (e.amount || 0) / Math.max(1, t?.maxHp || 1);
      // a turned fight: the side that was losing lands something real
      const behind = src && src.side !== t?.side && sideShare(units, src.side) < 0.35 && sideShare(units, src.side) < sideShare(units, t.side);
      if (e.kill) { gain = 14; r = { kind: 'roar', size: 3, shout: line('kill') }; }
      else if (e.crit) { gain = 9; r = { kind: 'roar', size: 2, shout: line('crit') }; }
      else if (frac >= 0.25) { gain = 6; r = { kind: 'roar', size: 1, shout: C.n % 2 ? line('big') : null }; }
      else gain = 1.5;
      if (behind && (e.kill || frac >= 0.2)) { gain += 10; r = { kind: 'roar', size: 3, shout: line('turn') }; }
      C.misses = 0;
      break;
    }
    case 'miss': gain = 0.3; if (++C.misses >= 3) { C.misses = 0; gain = -3; r = { kind: 'groan', size: 1, shout: line('miss') }; } break;
    case 'block': case 'deflect': gain = 2.5; r = { kind: 'gasp', size: 1, shout: C.n % 3 ? null : line('block') }; break;
    case 'heal': { const t = unit(e.uid); if (t && (e.amount || 0) >= 0.3 * (t.maxHp || 1)) { gain = -2; r = { kind: 'boo', size: 1, shout: null }; } break; }
    case 'flee': case 'vanish': gain = -5; r = { kind: 'boo', size: 2, shout: line('boo') }; break;
    case 'act': gain = -1.2; if (C.ex < 15 && (C.n % 9) === 8) r = { kind: 'groan', size: 1, shout: line('drag') }; break;
    default: return null;
  }
  C.n++;
  C.ex = clamp(C.ex + gain, 0, 100);
  C.peak = Math.max(C.peak, C.ex);
  // the crowd is behind whoever is losing, once there is a clear difference
  const a = sideShare(units, 'ally'), b = sideShare(units, 'enemy');
  C.fav = Math.abs(a - b) > 0.15 ? (a < b ? 'ally' : 'enemy') : null;
  if (r) r.fav = C.fav;
  return r;
}
// How roused the stands are, in words, for the battle's log and the end.
export const moodOf = (ex) => (ex >= 80 ? 'on its feet' : ex >= 60 ? 'roaring' : ex >= 40 ? 'loud' : ex >= 20 ? 'watching' : 'restless');
// What the crowd gives at the end of a fight of yours. prize: the fight's purse (copper). The show is judged on the
// best of it and how it ended: { coin, fame, text }.
export function crowdPurse(C, prize, won) {
  const show = C ? (C.peak + C.ex) / 2 : 0;
  if (!won) return show >= 65 ? { coin: 0, fame: 1, text: 'The crowd liked the fight, and sees you off the sand with applause' } : { coin: 0, fame: 0, text: '' };
  const coin = Math.round((prize || 0) * clamp((show - 40) / 120, 0, 0.5));
  const fame = show >= 80 ? 3 : show >= 60 ? 1 : 0;
  if (!coin && !fame) return { coin: 0, fame: 0, text: '' };
  return { coin, fame, text: show >= 80 ? 'The whole arena is on its feet; coins rain onto the sand' : 'The crowd throws coins onto the sand' };
}

// ------------------------------------------------------------------------------- how many come (#411, this game's own)
// The stands are never empty, and they fill with what is at stake: a tournament round by round to its final, the
// Ranked Ladder by your tier (Copper to Adamantite), the gauntlet fight by fight to its last. A share of the arena's
// full house, 0..1 (its seats: seatPlan below; drawn by game/stands.js).
export const LADDER_TIERS = 8;
const CUP_LEFT = [1, 0.8, 0.6, 0.42]; // the final, the semi-finals, the quarter-finals, the first round of sixteen
const GAUNTLET = [0.36, 0.5, 0.66, 0.83, 1];
const KEPT = 0.85; // of a crowd that is still in its seats between two fights
export function attendance(kind, o = {}) {
  switch (kind) {
    case 'ladder': { const n = Math.max(2, o.of || LADDER_TIERS); return 0.36 + 0.64 * clamp((o.tier || 0) / (n - 1), 0, 1); }
    case 'cup': return CUP_LEFT[clamp((o.rounds || 3) - 1 - (o.round || 0), 0, CUP_LEFT.length - 1)];
    case 'gauntlet': return GAUNTLET[clamp((o.fight || 1) - 1, 0, GAUNTLET.length - 1)];
    case 'champion': return 1; // a fight with the champion always fills every seat (the owner's word)
    case 'wager': return 0.45;
    case 'card': return 0.32 + 0.05 * clamp(o.rank || 0, 0, 4);
    // no fight on: some about by day, fewer in the evening, a handful at night; and while a gauntlet or a tournament of
    // yours is going on (o.next: the share of the fight that comes next), the crowd that is waiting for it
    default: {
      const h = o.hour ?? 12, about = h >= 8 && h < 18 ? 0.3 : h >= 18 && h < 23 ? 0.2 : 0.1;
      return Math.max(about, (o.next || 0) * KEPT, (o.last || 0) * KEPT);
    }
  }
}
// Who sits where in a full house: of all the places there are in the stands (stands: the cells you can sit in, { x, y,
// z, r } with r the row, 0 the lowest), up to `full` of them, never two closer than an arm's length, in the order they
// are taken: the same every time, so a bigger crowd is the smaller one and more. They come in all round, the lower rows
// first, and sit at the edge of their step with their knees over it, turned to `at`, the middle of the sand: so only
// where the step has an edge to sit on. Gives [{ x, y, z, yaw, r }].
const APART = 1.05, KNEES = 0.54; // (how far in front of someone their knees are)
const mix = (n) => { let h = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
export function seatPlan(stands, at, full, seed = 1) {
  const top = new Map(stands.map((s) => [`${s.x},${s.z}`, s.y])), out = [];
  const order = stands.map((s, i) => [s, mix((i + 1) * 7919 + seed * 104729) + 0.16 * (s.r || 0), i]).sort((a, b) => a[1] - b[1]);
  for (const [s, , i] of order) {
    if (out.length >= full) break;
    const cx = s.x + 0.5, cz = s.z + 0.5, L = Math.hypot(at.x + 0.5 - cx, at.z + 0.5 - cz) || 1, dx = (at.x + 0.5 - cx) / L, dz = (at.z + 0.5 - cz) / L;
    const side = (mix(i * 31 + seed) - 0.5) * 0.4, px = cx - dz * side, pz = cz + dx * side;
    // on to where the step ends
    let e = 0;
    while (e < 1.2 && top.get(`${Math.floor(px + dx * e)},${Math.floor(pz + dz * e)}`) === s.y) e += 0.04;
    if (e < 0.1 || e >= 1.2) continue;
    const q = { x: px + dx * (e - KNEES), y: s.y, z: pz + dz * (e - KNEES), yaw: Math.atan2(dx, dz), r: s.r || 0 };
    if (!out.some((o) => (o.x - q.x) ** 2 + (o.z - q.z) ** 2 < APART * APART)) out.push(q);
  }
  return out;
}

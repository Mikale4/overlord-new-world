// Players on the wanted posters in a co-op world (docs/ONLINE.md, Fighting players).
//
// Who is on them: a player with a murder that people saw (of anyone: a villager, a guard, another player) whose bounty
// that town still holds, or a player whose karma has sunk to Extremely Evil. Each player's own game works it out from
// its own state (its crimes, its bounties, its karma) and puts its poster in the world (S.coopWanted[key]): the price
// the town pays for them (as for a felon of their level, sim/contracts.js felonPayFor), the fine they owe, why, and
// where they were last seen (written again every minute while they are online). Going offline does not take it down.
//
// Other players take the poster from the Guild's board. The hunt is a trail: the marker (on the map and the mini-map,
// with the quests) is where they were last seen; reach it and it moves to where they are now (online: where they
// stand; offline: where their character is, game/coopaway.js placeOf, or, if they left nothing to do, where they were
// last seen, lying low), and so on until the hunter catches up. Beating them (in a fight with the player, or with
// their character while they are away) brings them in: in a town they are knocked out, outside they die (game/cooppvp.js,
// game/coopdeath.js), and a character away is beaten as any is. Attacking someone whose poster you hold is no crime.
//
// Caught: the host takes it down (S.coopCaught[key], once, for the first hunter to bring them in) and the town pays
// that hunter the price. The one caught pays their fine from their coin (as much as they have; caught while away,
// from what their character carries, in their summary on return), their bounties in every town are cleared, and the
// posters come down. Paying the fine at any guard post takes them down too. After that, karma alone puts a player back
// on them only when it sinks another KARMA_STEP; a new murder seen does it at once.
import * as CH from '../rpg/character.js';
import { felonPayFor } from '../sim/contracts.js';
import { PLACES, settlementAt } from '../world/geo.js';
import { fmtCoins } from '../core/math.js';
import { carried, pushLog, when } from './coopaway.js';

export const WANTED_KARMA = -500; // Extremely Evil (rpg/character.js karmaLabel)
export const KARMA_STEP = 100; // once a poster is down, karma alone puts you back on them only this much lower
export const REACH = 12; // paces: a hunter this near the marker finds the trail moves on
export const SEEN_EVERY = 60000; // ms: how often a wanted player who is online is "last seen" again
export const CHECK_EVERY = 1000; // ms

const owed = (S) => Object.values(S.bounty || {}).reduce((a, b) => a + (b > 0 ? b : 0), 0);
// What being on the posters for karma alone adds to the fine: half what the town pays for you.
export const karmaFine = (lvl) => Math.round(felonPayFor(lvl).coin / 2);
// What the town pays the hunter who brings you in: what it pays for a felon of your level, and never less than you owe.
export function rewardFor(lvl, fine) { const p = felonPayFor(lvl); return { coin: Math.max(p.coin, fine || 0), pts: p.pts }; }
// Why S's player is on the posters now, or null: { murders: [{ place, desc, t }], karma, fine }.
export function wantedOf(S, lvl) {
  if (!S?.player) return null;
  const cl = S.coopCleared || null, k = S.player.karma || 0;
  const murders = (S.crimes || []).filter((c) => c.kind === 'murder' && c.witnesses > 0 && (!cl || c.t > cl.t) && (S.bounty?.[c.place] || 0) > 0);
  const karma = k <= WANTED_KARMA && (!cl || k <= (cl.karma ?? 0) - KARMA_STEP);
  if (!murders.length && !karma) return null;
  return { murders: murders.slice(-4).map((c) => ({ place: c.place, desc: c.desc, t: c.t })), karma, fine: owed(S) + (karma ? karmaFine(lvl) : 0) };
}
// A trail's marker reached? (same map, within REACH)
export const reached = (mark, m, x, z) => !!mark && mark.m === m && Math.hypot(mark.x - x, mark.z - z) < REACH;
// Settling a capture, for the one caught: what they pay (c.took: taken already from their character while away), and
// their state after (S changed in place). Returns { paid, short }.
export function settleCaught(S, c, fine) {
  const pay = c.took != null ? c.took : Math.min(Math.max(0, Math.round(S.coin || 0)), fine);
  if (c.took == null) S.coin = Math.max(0, Math.round((S.coin || 0) - pay));
  for (const p of Object.keys(S.bounty || {})) S.bounty[p] = 0;
  S.coopCleared = { t: S.t, karma: S.player?.karma || 0 };
  return { paid: pay, short: pay < fine };
}
// Where a mark is, in words.
export function markWords(g, mark) {
  if (!mark) return 'nobody knows where';
  if (mark.m === 'tomb') return 'in the Great Tomb of Nazarick';
  if (mark.m?.startsWith('city:')) return `in ${g.placeLabel(mark.m.slice(5))}`;
  if (mark.m !== 'world') return 'somewhere you cannot follow';
  const inside = settlementAt(mark.x, mark.z, 2);
  if (inside && PLACES[inside]?.name) return `in ${PLACES[inside].name}`;
  let best = null, bd = Infinity;
  for (const P of Object.values(PLACES)) { if (!P.name) continue; const d = Math.hypot(P.x - mark.x, P.z - mark.z); if (d < bd) { bd = d; best = P; } }
  return best ? (bd < 40 ? `at ${best.name}` : `near ${best.name}`) : 'in the wilds';
}

export class CoopWanted {
  constructor(g, C) {
    this.g = g; this.C = C;
    this.checkAt = 0; this.seenAt = -Infinity;
    this.here = new Set(); // hunts whose quarry you have found standing at the marker (said once)
    C.on('n.caught', (from, m) => this.gotCaught(from, m));
    C.on('n.paid', (from, m) => this.gotPaid(from, m));
    C.on('n.late', (from, m) => this.gotLate(from, m));
    (C.ticks ||= []).push(() => this.tick());
  }
  get S() { return this.g.S; }
  member(key) { return (this.C.world?.members || []).some((m) => m.key === key); }
  lvl() { return CH.totalLevel(this.S.player); }
  entry(key) { return this.S?.coopWanted?.[key] || null; }
  // Is `key`'s poster up? (theirs, not caught, still a member of this world)
  up(key) { return !!(this.entry(key) && !this.S.coopCaught?.[key] && this.member(key)); }
  // Your own poster, as your game works it out now (null: not wanted).
  mine() {
    const S = this.S;
    if (!S?.coop || S.coopCaught?.[this.C.meKey]) return null;
    return wantedOf(S, this.lvl());
  }
  // The posters up in this world, but yours: [{ key, ...entry, online }]
  posters() {
    return Object.entries(this.S?.coopWanted || {}).filter(([k]) => k !== this.C.meKey && this.up(k)).map(([key, w]) => ({ key, ...w, online: !this.C.away.absent(key) }));
  }
  hunts() { return this.S?.coopHunts || {}; }
  hunting(key) { return !!(key && this.hunts()[key] && this.up(key)); }

  // ------------------------------------------------------------------ every frame
  tick() {
    const S = this.S, C = this.C;
    if (!S?.coop || !C.online || (C.guest && !C.ready)) return;
    const now = performance.now();
    if (now - this.checkAt < CHECK_EVERY) return;
    this.checkAt = now;
    const c = S.coopCaught?.[C.meKey];
    if (c) this.settle(c);
    else this.write(now);
    this.trail();
  }
  // Your poster, into the world (or out of it).
  write(now) {
    const S = this.S, C = this.C, me = C.meKey, A = (S.coopWanted ||= {}), prev = A[me] || null;
    const w = wantedOf(S, this.lvl());
    if (!w) {
      if (prev) { delete A[me]; C.syncSoon(); this.g.journal('You are off the wanted posters.', true); }
      return;
    }
    const lvl = this.lvl(), P = this.g.player?.body?.pos;
    let at = prev?.at || null;
    if ((!at || now - this.seenAt >= SEEN_EVERY) && P && this.g.mode !== 'battle') { at = { m: C.mapId(), x: Math.round(P.x * 10) / 10, y: Math.round(P.y * 10) / 10, z: Math.round(P.z * 10) / 10, t: S.t }; this.seenAt = now; }
    const why = [...w.murders.map((m) => `${m.desc} (${this.g.placeLabel(m.place)})`), ...(w.karma ? [`deeds too dark to list (${CH.karmaLabel(S.player.karma)})`] : [])];
    const mine = { name: C.meName, lvl, fine: w.fine, reward: rewardFor(lvl, w.fine), why, since: prev?.since ?? S.t, at };
    if (prev && JSON.stringify(prev) === JSON.stringify(mine)) return;
    A[me] = mine;
    C.syncSoon();
    if (!prev) {
      this.g.journal(`You are on the wanted posters now, for ${why.join('; ')}. The town pays ${fmtCoins(mine.reward.coin)} to whoever brings you in or kills you; other players can take the poster from the Guild's board and hunt you, even while you are away. Pay your fine (${fmtCoins(w.fine)}) at any guard post to take it down.`, true);
      this.g.ui.toast?.(`You are on the wanted posters. Pay ${fmtCoins(w.fine)} at a guard post to take them down.`, 6000);
    }
  }
  // (you) caught: pay, and the posters come down
  settle(c) {
    const S = this.S, C = this.C, me = C.meKey, w = this.entry(me);
    const fine = w?.fine ?? wantedOf(S, this.lvl())?.fine ?? 0;
    const r = settleCaught(S, c, fine);
    delete S.coopCaught[me];
    if (S.coopWanted) delete S.coopWanted[me];
    C.syncSoon();
    const how = c.how === 'dead' ? 'killed you' : c.how === 'away' ? 'caught your character while you were away' : 'brought you in';
    this.g.journal(`${c.byName || 'A hunter'} ${how} for the price on your head. ${r.paid ? `Your fine was paid from your purse: ${fmtCoins(r.paid)}${r.short ? ' (all there was; the rest is let go)' : ''}` : 'There was nothing in your purse for the fine; it is let go'}. Your bounties in every town are cleared, and the posters are down.`, true);
    this.g.ui.toast?.('The wanted posters for you are down.', 5000);
  }
  // (you, at a guard post) pay the fine: the posters come down. Returns what was paid, or null.
  payFine() {
    const S = this.S, w = this.mine();
    if (!w || S.coin < w.fine) return null;
    S.coin -= w.fine;
    for (const p of Object.keys(S.bounty || {})) S.bounty[p] = 0;
    S.coopCleared = { t: S.t, karma: S.player.karma || 0 };
    this.g.journal(`Paid the price on your head, ${fmtCoins(w.fine)}, at a guard post: your bounties in every town are cleared, and the wanted posters are down.`, true);
    this.write(performance.now());
    return w.fine;
  }

  // ------------------------------------------------------------------ the hunt
  // Why you cannot take `key`'s poster, or null.
  problem(key) {
    if (key === this.C.meKey) return 'That poster is of you.';
    if (!this.up(key)) return 'That poster is down.';
    if (this.hunts()[key]) return 'You hold that poster already.';
    return null;
  }
  take(key) {
    const why = this.problem(key);
    if (why) return why;
    const w = this.entry(key), S = this.S;
    (S.coopHunts ||= {})[key] = { name: w.name, took: S.t, mark: w.at ? { m: w.at.m, x: w.at.x, y: w.at.y, z: w.at.z } : null, legs: 0 };
    this.g.journal(`You took the poster for ${w.name}: the town pays ${fmtCoins(w.reward.coin)} to whoever brings them in or kills them. Last seen ${markWords(this.g, w.at)}.`, true);
    return null;
  }
  drop(key) {
    const h = this.hunts()[key];
    if (!h) return;
    delete this.S.coopHunts[key];
    this.here.delete(key);
    this.g.journal(`You gave up the hunt for ${h.name}.`);
  }
  // Where `key` is now, as far as the trail can tell: { m, x, y, z } or null.
  whereNow(key) {
    const C = this.C, w = this.entry(key);
    if (!C.away.absent(key)) {
      const a = C.person(key)?.av;
      if (a?.m && a.x != null && a.mode !== 'battle') return { m: a.m, x: a.x, y: a.y, z: a.z };
      return w?.at || null;
    }
    const e = C.away.entry(key), at = e && C.away.placeOf(key, e, 'world');
    if (at?.x != null) return { m: at.m, x: at.x, y: at.y, z: at.z };
    return w?.at || null;
  }
  // (each second) your hunts: the trail moves on when you reach its marker; a hunt ends when the poster comes down
  trail() {
    const S = this.S, H = S.coopHunts;
    if (!H) return;
    const P = this.g.player?.body?.pos, m = this.C.mapId();
    for (const [key, h] of Object.entries(H)) {
      if (!this.up(key)) {
        delete H[key]; this.here.delete(key);
        const c = S.coopCaught?.[key];
        this.g.journal(c ? `${h.name} has been brought in by ${c.by === this.C.meKey ? 'you' : c.byName || 'another hunter'}: your poster for them is void.` : `The poster for ${h.name} is down: they paid their fine, or are no longer wanted. Your hunt is over.`, true);
        continue;
      }
      if (!P || this.g.mode === 'battle' || !reached(h.mark, m, P.x, P.z)) continue;
      const now = this.whereNow(key);
      if (!now) continue;
      if (reached(now, m, P.x, P.z)) {
        h.mark = { m: now.m, x: now.x, y: now.y, z: now.z };
        if (!this.here.has(key)) { this.here.add(key); this.g.ui.toast?.(`${h.name} is here.`, 4000); }
        continue;
      }
      this.here.delete(key);
      h.mark = { m: now.m, x: now.x, y: now.y, z: now.z };
      h.legs = (h.legs || 0) + 1;
      const words = markWords(this.g, now);
      this.g.journal(`${h.name} is not here any more. The trail leads on: ${words}.`);
      this.g.ui.toast?.(`${h.name} is gone from here. The trail leads on: ${words}.`, 5000);
    }
  }
  // Your hunts as quest markers (ui/minimap.js questTargets): [{ key, title, what, x, z }] (x null: not on this map)
  targets() {
    const S = this.S;
    if (!S?.coop || !S.coopHunts) return [];
    const m = this.C.mapId(), out = [];
    for (const [key, h] of Object.entries(S.coopHunts)) {
      if (!this.up(key)) continue;
      const on = h.mark && h.mark.m === m;
      out.push({ key, title: `Wanted: ${h.name}`, what: h.mark ? `${h.name}, last seen ${markWords(this.g, h.mark)}` : `${h.name}: nobody knows where`, x: on ? h.mark.x : null, z: on ? h.mark.z : null });
    }
    return out;
  }
  // (Game) an offline wanted player who left their character nothing to do: it lies low where they were last seen.
  hiding(key) {
    if (!this.up(key)) return null;
    const a = this.entry(key)?.at;
    if (!a || (a.m !== 'world' && !a.m?.startsWith('city:') && a.m !== 'tomb')) {
      const h = this.C.away.entry(key)?.home;
      return h?.m ? { m: h.m, x: h.x, y: h.y, z: h.z, r: 0, s: 'idle' } : null;
    }
    return { m: a.m, x: a.x, y: a.y, z: a.z, r: 0, s: 'idle' };
  }
  // (cooppvp / coopaway, the winner's game) you beat someone whose poster you hold: ask the host to take it down
  caught(key, how) {
    if (!this.hunting(key)) return false;
    this.C.send(this.C.hostKey(), { k: 'n.caught', key, how });
    return true;
  }
  // (the host) a hunter brought someone in: the first one is paid; the poster comes down
  gotCaught(from, m) {
    const S = this.S, C = this.C, key = String(m?.key || '');
    if (!C.host || !S?.coop) return;
    const w = this.entry(key);
    if (!w || key === from || !this.up(key) || !this.member(from)) { C.send(from, { k: 'n.late', key, name: w?.name || C.nameOf(key) }); return; }
    const how = ['in', 'dead', 'away'].includes(m.how) ? m.how : 'in';
    const c = { by: from, byName: C.nameOf(from), t: S.t, how };
    if (C.away.absent(key)) {
      // caught while away: the fine comes out of what their character carries, and it is in their summary on return
      const e = C.away.entry(key);
      if (e) {
        const took = Math.min(w.fine, carried(e));
        const log = [...(e.log || [])];
        pushLog(log, `${when(S.t)}: ${c.byName} caught you for the price on your head${took ? `, and your fine was paid from your purse (${fmtCoins(took)})` : ''}. Your bounties are cleared; the posters are down.`);
        S.coopAway[key] = { ...e, log, lost: (e.lost || 0) + took };
        c.took = took;
      }
    }
    (S.coopCaught ||= {})[key] = c;
    C.syncSoon();
    C.send(from, { k: 'n.paid', key, name: w.name, reward: w.reward, how });
  }
  // (the hunter) the town pays you
  gotPaid(from, m) {
    if (from !== this.C.hostKey()) return;
    const S = this.S, key = String(m?.key || ''), R = m.reward || {};
    const coin = Math.max(0, Math.round(+R.coin || 0)), pts = Math.max(0, Math.round(+R.pts || 0));
    S.coin += coin;
    if (S.rank && S.rank !== 'none') S.rankPts = (S.rankPts || 0) + pts;
    if (S.coopHunts) delete S.coopHunts[key];
    this.here.delete(key);
    const name = String(m.name || this.C.nameOf(key)).slice(0, 40);
    this.g.journal(`You ${m.how === 'dead' ? 'killed' : 'brought in'} ${name}, wanted on the posters: the town pays you ${fmtCoins(coin)}${S.rank && S.rank !== 'none' && pts ? ` (+${pts} guild points)` : ''}.`, true);
    this.g.ui.toast?.(`The price on ${name}'s head is yours: ${fmtCoins(coin)}.`, 5000);
  }
  gotLate(from, m) {
    if (from !== this.C.hostKey()) return;
    const key = String(m?.key || '');
    if (this.S.coopHunts) delete this.S.coopHunts[key];
    this.g.journal(`You beat ${String(m.name || 'them').slice(0, 40)}, but the poster was down already: nobody pays for it now.`, true);
  }
}

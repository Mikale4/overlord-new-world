// Monsters shared between the players of a co-op world (docs/ONLINE.md, Inside the world). The groups that roam the
// wild (game/entities.js spawnWild) turn up around each player as in solo, on that player's game, which moves them,
// as before; now every other player on the same map near one of them sees it too, where it is and what it is doing,
// and it can go for whichever player is nearest, not only the one whose game it is on.
//   - Your game's groups are in your avatar (tag: a.pk) while another player is within VIEW of them; theirs come in
//     theirs. Another player's group is drawn on your game as a "mirror" (pack.mirror = their key): moved where their
//     game says, never by yours.
//   - Walking into another player's group, or choosing Attack on it, asks their game for it (m.claim); it hands the
//     group over (m.give) and your game fights it as its own. A group that runs down another player is handed to that
//     player's game the same way, and the fight starts there. After the fight what is left of the group stays with
//     whoever fought it, and is shown to the others from there.
//   - A group whose player walks away from it while another player is near it is handed to that player instead of
//     being dropped.
// Groups at places (a lair's guards, a camp) stand where they always stand on every game; once beaten (S.locKilled,
// shared) they are gone from every game. A guild contract's groups, raiders on your land and the like stay yours.
import { isNight, hourOf } from '../sim/time.js';
import { RUN } from '../sim/senses.js';

export const VIEW = 150; // how near another player has to be to a group of yours to see it
const CLAIM_WAIT = 3000;

// What one group looks like in an avatar: id, members, home, state, cooldown, who it is after and how far it has
// noticed them, and each shown member where it is. (Pure: tests/coopmon.test.mjs.)
export function packEntry(p, meKey) {
  const r2 = (v) => Math.round(v * 100) / 100;
  return {
    ...(p.quarry ? { quarry: p.quarry } : {}),
    i: p.gid, m: p.members.map(([mid, lvl, named]) => (named ? [mid, lvl, named] : [mid, lvl])), h: { x: p.home.x, y: p.home.y, z: p.home.z }, r: p.r,
    st: p.inFight ? 'f' : p.state, c: Math.round(p.cool || 0), t: p.tk || meKey, n: r2(p.notice || 0),
    e: p.ents.map((e) => [r2(e.body.pos.x), r2(e.body.pos.y), r2(e.body.pos.z), r2(e.yaw || 0), e.state || 'idle']),
  };
}
// How a mirrored group reads on your game: its state toward you (it is after you, or busy with someone else).
export function mirrorState(entry, meKey) {
  const mine = entry.t === meKey;
  if (entry.st === 'f') return { state: 'fight', notice: 0 };
  if (entry.st === 'chase') return mine ? { state: 'chase', notice: 0 } : { state: 'busy', notice: 0 };
  return { state: entry.st, notice: mine ? entry.n : 0 };
}
// How fast an avatar is moving, from what it is doing (for how loud it is: sim/senses.js).
export const avatarMove = (s) => (s === 'run' || s === 'sprint' ? RUN + 2 : s === 'walk' ? 2.4 : 0);

export class CoopMonsters {
  constructor(g, C) {
    this.g = g; this.C = C;
    this.claiming = null;
    (C.tags ||= []).push((a) => this.tag(a));
    (C.ticks ||= []).push((dt) => this.tick(dt));
    C.on('m.claim', (from, m) => this.gotClaim(from, m));
    C.on('m.give', (from, m) => this.gotGive(from, m));
    C.on('m.no', (from, m) => { if (this.claiming) { this.claiming = null; this.g.ui.toast?.(String(m.why || 'Not now.').slice(0, 140), 3000); } });
  }
  get E() { return this.g.entities; }
  on() { return !!(this.g.S?.coop && this.C.role); }
  // other players on this map: { key, a }
  others() {
    const here = this.C.mapId(), out = [];
    for (const R of this.C.players.values()) if (R.key && R.av && R.av.m === here) out.push({ key: R.key, a: R.av, R });
    return out;
  }
  // ------------------------------------------------------------------ your groups, shown to the others
  tag(a) {
    const g = this.g, S = g.S;
    a.ok = g.mode === 'explore' && !g.ui.modalOpen?.() && !g.safeTime && !S.coopDown && !g.scenes?.active ? 1 : 0;
    a.stl = Math.round((g.stealthMul?.() || 1) * 100) / 100;
    const others = this.others();
    if (!others.length || g.city) { a.pk = []; return; }
    a.pk = [];
    for (const p of this.E.packs) {
      if (!p.wild || p.mirror || !p.ents.length) continue;
      const lp = p.ents[0].body.pos;
      if (!others.some((o) => Math.hypot(o.a.x - lp.x, o.a.z - lp.z) < VIEW)) continue;
      p.gid ||= this.C.meKey + ':' + p.id;
      a.pk.push(packEntry(p, this.C.meKey));
    }
  }
  // (entities.updatePack, a group of yours) who it is after: null for you (as in solo), or another player who is
  // nearer and free: { key, pos, ok, stl, ctx }
  target(pack, P, dMe) {
    if (!pack.wild || pack.mirror || !this.on()) { if (pack.tk) delete pack.tk; return null; }
    const g = this.g, lp = pack.ents[0].body.pos, prev = pack.tk || null;
    // the one it is running down stays its quarry while they are still about as near as anyone
    const sticky = (k) => (pack.state === 'chase' && prev === k ? 0.6 : 1);
    const meOk = g.mode === 'explore' && !g.safeTime && !g.S.coopDown;
    let best = null, bd = meOk ? dMe * sticky(null) : Infinity;
    for (const { key, a } of this.others()) {
      if (!a.ok || a.dn) continue;
      const d = Math.hypot(a.x - lp.x, a.z - lp.z) * sticky(key);
      if (d < bd) { bd = d; best = { key, a }; }
    }
    const next = best?.key || null;
    if (next !== prev && pack.state === 'chase') pack.state = 'return'; // (it has to notice the new one first)
    if (!next) { delete pack.tk; return null; }
    pack.tk = next;
    const a = best.a, W = g.weather;
    return {
      key: best.key, pos: { x: a.x, y: a.y, z: a.z }, ok: true, stl: a.stl || 1,
      ctx: { move: avatarMove(a.s), night: isNight(hourOf(g.S.t)), rain: (W?.rain || 0) > 0.15, lit: false },
    };
  }
  // (a group of yours) it ran down another player: their game takes it, and the fight starts there
  reach(pack, key) {
    if (pack.handing) return;
    this.give(key, pack, { go: true });
  }
  // (a group of yours, too far from you to keep) handed to another player near it, if there is one
  handOff(pack) {
    if (!pack.wild || !this.on() || pack.inFight) return false;
    const lp = pack.ents[0]?.body.pos;
    if (!lp) return false;
    const near = this.others().filter((o) => Math.hypot(o.a.x - lp.x, o.a.z - lp.z) < VIEW * 0.7).sort((x, y) => Math.hypot(x.a.x - lp.x, x.a.z - lp.z) - Math.hypot(y.a.x - lp.x, y.a.z - lp.z));
    if (!near.length) return false;
    this.give(near[0].key, pack, {});
    return true;
  }
  give(key, pack, o) {
    pack.gid ||= this.C.meKey + ':' + pack.id;
    if (pack.handing) return false;
    const entry = packEntry(pack, this.C.meKey);
    pack.handing = true;
    if (!this.C.send(key, { k: 'm.give', p: entry, go: !!o.go, sur: !!o.sur, st: pack.state === 'chase' ? 'return' : pack.state })) { pack.handing = false; return false; }
    if (this.E.packs.includes(pack)) this.E.removePack(pack);
    return true;
  }
  // (their game asks for a group of yours: they walked into it, or chose Attack)
  gotClaim(from, m) {
    const pack = this.E.packs.find((p) => p.gid === m.i && !p.mirror);
    if (!pack) { this.C.send(from, { k: 'm.no', why: 'They have gone.' }); return; }
    if (pack.inFight) { this.C.send(from, { k: 'm.no', why: `${this.C.meName} is fighting them already: join that fight from ${this.C.meName}'s player menu.` }); return; }
    this.give(from, pack, { go: true, sur: !!m.sur });
  }

  // ------------------------------------------------------------------ the others' groups, on your game
  // (Game.engagePack, a group of another player's) ask their game for it
  claim(pack, { surprise = false } = {}) {
    const now = performance.now();
    if (this.claiming && now - this.claiming.at < CLAIM_WAIT) return;
    if (pack.state === 'fight') { this.g.ui.toast?.(`${this.C.nameOf(pack.mirror)} is fighting them: join that fight from their player menu.`, 3500); pack.noReach = now + 3000; return; }
    this.claiming = { gid: pack.gid, at: now };
    pack.noReach = now + CLAIM_WAIT;
    if (!this.C.send(pack.mirror, { k: 'm.claim', i: pack.gid, sur: !!surprise })) this.claiming = null;
  }
  // a group handed to you: yours now (and if it was coming for you, or you for it, the fight starts)
  gotGive(from, m) {
    const g = this.g, E = this.E, p = m.p;
    if (!p?.e?.length || !g.S || g.city) return;
    const asked = this.claiming?.gid === p.i;
    this.claiming = null;
    let pack = E.packs.find((q) => q.gid === p.i);
    if (pack && !pack.mirror) return; // (yours already)
    if (pack) E.removePack(pack);
    pack = E.addPack({ members: p.m, home: p.h, r: p.r || 14, wander: true, wild: true, quarry: p.quarry, gid: p.i });
    pack.state = m.st === 'chase' || m.st === 'f' || m.st === 'busy' || m.st === 'fight' ? 'return' : m.st || 'wander';
    pack.cool = m.go ? 0 : Math.max(p.c || 0, 4);
    pack.notice = 0;
    pack.ents.forEach((e, j) => { const q = p.e[j]; if (q) { e.body.pos.x = q[0]; e.body.pos.y = q[1]; e.body.pos.z = q[2]; e.yaw = q[3]; } });
    if (m.go || asked) g.engagePack(pack, { surprise: !!m.sur });
  }
  // every frame: the others' groups, as their games last said
  tick(dt) {
    const g = this.g;
    if (!g.S || !this.on()) return;
    if (g.mode === 'battle') return; // (the field is drawn by the battle)
    const E = this.E, seen = new Set();
    if (!g.city) {
      for (const { key, a } of this.others()) {
        for (const p of a.pk || []) {
          if (!p?.i || !p.e?.length) continue;
          seen.add(p.i);
          let pack = E.packs.find((q) => q.gid === p.i);
          if (pack && !pack.mirror) continue; // (handed to you a moment ago: theirs still says it is theirs)
          if (!pack) {
            pack = E.addPack({ members: p.m, home: p.h, r: p.r || 14, wander: true, wild: true, quarry: p.quarry, gid: p.i, mirror: key, show: p.e.length });
            pack.ents.forEach((e, j) => { const q = p.e[j]; if (q) { e.body.pos.x = q[0]; e.body.pos.y = q[1]; e.body.pos.z = q[2]; e.yaw = q[3]; } });
          }
          pack.mirror = key; pack.entry = p;
          const ms = mirrorState(p, this.C.meKey);
          pack.state = ms.state; pack.notice = ms.notice; pack.cool = p.c || 0; pack.noticeRate = ms.notice > 0 ? 1 : 0;
        }
      }
    }
    for (const p of [...E.packs]) if (p.mirror && !seen.has(p.gid)) E.removePack(p);
  }
  // (entities.updatePack, another player's group) where their game says, smoothly; walking into it asks for it
  drive(pack, dt, P) {
    const g = this.g, q = pack.entry;
    if (!q) return;
    const k = Math.min(1, dt * 10);
    pack.ents.forEach((e, j) => {
      const t = q.e[j];
      if (!t) return;
      const p = e.body.pos;
      if (Math.hypot(t[0] - p.x, t[2] - p.z) > 8) { p.x = t[0]; p.y = t[1]; p.z = t[2]; }
      else { p.x += (t[0] - p.x) * k; p.y += (t[1] - p.y) * k; p.z += (t[2] - p.z) * k; }
      let dr = t[3] - (e.yaw || 0); while (dr > Math.PI) dr -= Math.PI * 2; while (dr < -Math.PI) dr += Math.PI * 2;
      e.yaw = (e.yaw || 0) + dr * k;
      e.state = t[4] || 'idle';
    });
    if (pack.hostile === false || pack.state === 'fight' || g.mode !== 'explore' || g.ui.modalOpen?.() || g.S.coopDown) return;
    if ((pack.noReach || 0) > performance.now()) return;
    const touch = pack.ents.some((e) => Math.hypot(P.x - e.body.pos.x, P.z - e.body.pos.z) < (pack.state === 'chase' ? 1.5 : 1.2) && Math.abs(P.y - e.body.pos.y) < 2.5);
    if (touch && (pack.state === 'chase' || pack.cool <= 9)) this.claim(pack, { surprise: this.E.unaware(pack) });
  }
}

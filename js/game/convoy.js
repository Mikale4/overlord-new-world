// Riding with your own wagon. A caravan (rpg/careers.js) sent to another town on this map with "Ride with it" is
// a real cart on the road: a driver and two horses, and the guards you hired walking beside it. It keeps to the
// roads at a horse's walking pace (2.4 paces a second) and stops to wait whenever you are more than 30 paces
// away. Walk beside it, or climb aboard and sit by the driver (E; jump or E again to climb down).
//
// Robbers may be waiting on the way: rideLeg rolled where, with the same odds as for a wagon sent alone and you
// and your companions counted among its defenders. They step out onto the road ahead and the driver reins in.
// The hired guards fight beside you (in any fight near the wagon, in fact, and the danger rating counts them),
// and the wagon stands on the battle field as cover. Beat the robbers and it rolls on; run, or fall, and they
// loot it: a third of the goods if your guards still stand, more if not. Walk off and leave it, and they help
// themselves to half. A guard killed in a fight is gone for the rest of the trip.
//
// At the far end you sell the cargo in person (a tenth more than the wagon gets alone) and are paid at once,
// then ride back with it, send it home on its own, or keep it there.
import { THREE } from '../render/renderer.js';
import { wagonModel, WAGON } from '../render/wagon.js';
import { presetModel, animate } from '../render/models.js';
import * as CAR from '../rpg/careers.js';
import * as CH from '../rpg/character.js';
import { unitFromMonster } from '../rpg/combat.js';
import { MONSTERS } from '../data/monsters.js';
import { RNG, clamp, fmtCoins } from '../core/math.js';

const SPEED = 2.4, WAIT = 30, LEAVE = 45, NEAR = 25;
// where the hired guards walk, in the wagon's frame (x to its right, z ahead): two at the back, two by the
// bench, then further out
const POSTS = [[-1.5, -2.5], [1.5, -2.5], [-1.5, 1.2], [1.5, 1.2], [-1.6, -4.3], [1.6, -4.3], [-2.6, -0.8], [2.6, -0.8]];

export class Convoy {
  constructor(g, w) {
    this.g = g; this.w = w;
    this.halt = null; this.guards = []; this.ent = null; this.wheelA = 0; this.waitSaid = false;
    this.plan();
    if (this.leg.sold) this.halt = { arrived: true }; // traded at the far end before a save: still waiting for your word
  }
  get T() { return this.w.trip; }
  get leg() { return this.w.trip?.ride; }
  // the road for this leg, and its length
  plan() {
    const T = this.T, L = this.leg;
    this.route = CAR.roadRoute(L.dir === 'out' ? T.from : T.to, L.dir === 'out' ? T.to : T.from);
    this.segs = []; let s = 0;
    for (let i = 0; i + 1 < this.route.length; i++) { const [ax, az] = this.route[i], [bx, bz] = this.route[i + 1], l = Math.hypot(bx - ax, bz - az); this.segs.push({ ax, az, bx, bz, l, s }); s += l; }
    this.len = s; L.len = s;
  }
  // the point s paces along the road, and which way the road runs there (turning smoothly through the corners)
  at(s) {
    s = clamp(s, 0, this.len);
    let G = this.segs[this.segs.length - 1];
    for (const q of this.segs) if (s <= q.s + q.l) { G = q; break; }
    const t = (s - G.s) / G.l, x = G.ax + (G.bx - G.ax) * t, z = G.az + (G.bz - G.az) * t;
    const head = (q) => Math.atan2(q.bx - q.ax, q.bz - q.az);
    let yaw = head(G);
    const i = this.segs.indexOf(G), R = 4;
    const lerpA = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
    if (i + 1 < this.segs.length && G.s + G.l - s < R) yaw = lerpA(yaw, head(this.segs[i + 1]), (1 - (G.s + G.l - s) / R) * 0.5);
    if (i > 0 && s - G.s < R) yaw = lerpA(yaw, head(this.segs[i - 1]), (1 - (s - G.s) / R) * 0.5);
    return { x, z, yaw };
  }
  ground(x, z, near) { return this.g.entities.groundY(Math.floor(x), Math.floor(z), near) ?? near ?? 30; }
  // the world position of a point in the wagon's frame
  local(dx, dz) { const e = this.ent, c = Math.cos(e.yaw), s = Math.sin(e.yaw); return { x: e.body.pos.x + dz * s + dx * c, z: e.body.pos.z + dz * c - dx * s }; }

  // ---------------------------------------------------------------------------------------- models
  spawned() { return this.ent && this.g.entities.list.includes(this.ent); }
  spawn() {
    const E = this.g.entities, p = this.at(this.leg.s), y = this.ground(p.x, p.z);
    const outer = new THREE.Group(), inner = wagonModel(this.w.id.length + (this.w.id.charCodeAt(1) || 0));
    outer.add(inner); outer.userData.height = 2.0;
    this.ent = E.makeEnt('scene', outer, p.x, y, p.z, { yaw: p.yaw, scenery: true, name: this.w.name, update: () => {} });
    this.inner = inner;
    this.guards = [];
    for (let i = 0; i < (this.T.guards || 0); i++) this.addGuard(i);
  }
  addGuard(i) {
    const E = this.g.entities, o = POSTS[i % POSTS.length], q = this.local(o[0], o[1]);
    const ge = E.makeEnt('scene', presetModel('mercenary', { seed: this.w.id + 'g' + i }), q.x, this.ground(q.x, q.z, this.ent.body.pos.y), q.z, { yaw: this.ent.yaw, name: 'Hired guard', guardIdx: i, update: () => {} });
    this.guards.push(ge);
  }
  despawn() {
    const E = this.g.entities;
    for (const e of [this.ent, ...this.guards]) if (e && E.list.includes(e)) E.remove(e);
    this.ent = null; this.guards = [];
    if (this.g.aboard === this) this.g.aboard = null;
  }

  // ---------------------------------------------------------------------------------------- each frame
  update(dt) {
    const g = this.g, P = g.player.body.pos, L = this.leg;
    if (!L) { this.end(); return; }
    if (!this.spawned()) this.spawn();
    const e = this.ent, d = Math.hypot(P.x - e.body.pos.x, P.z - e.body.pos.z);
    const busy = g.mode !== 'explore' || g.ui.modalOpen();
    // robbers who were left alone with the wagon help themselves and go
    if (this.halt?.pack && !busy) {
      const pk = this.halt.pack;
      if (!g.entities.packs.includes(pk)) this.halt = null, L.ambushAt = null;
      else if (d > LEAVE) { this.robbed(0.5, 'While you were away, the robbers looted the wagon and made off.'); g.entities.removePack(pk); }
    }
    let move = 0;
    if (!busy && !this.halt && L.s < this.len) {
      if (d <= WAIT || g.aboard === this) { move = SPEED * dt * Math.min(1, (this.rolled = (this.rolled || 0) + dt) / 1.5); this.waitSaid = false; }
      else { this.rolled = 0; if (!this.waitSaid) { this.waitSaid = true; g.ui.toast(`${this.w.name} stops to wait for you.`); } }
    } else this.rolled = 0;
    if (move) {
      L.s = Math.min(this.len, L.s + move);
      if (L.ambushAt != null && L.s >= L.ambushAt && !this.halt) this.ambush();
      if (L.s >= this.len) { this.arrive(); if (!this.leg || !this.spawned()) return; }
    }
    this.place(dt, move);
    if (g.aboard === this) this.seat();
    else this.pushOut();
  }
  // the wagon on its road: on the ground under its middle, pitched to the slope between its axles; wheels and
  // horses moving with it
  place(dt, move) {
    const e = this.ent, p = this.at(this.leg.s);
    const yM = this.ground(p.x, p.z, e.body.pos.y);
    e.body.pos.x = p.x; e.body.pos.z = p.z; e.body.pos.y += (yM - e.body.pos.y) * Math.min(1, dt * 8); e.yaw = p.yaw;
    const f = this.local(0, 0.96), r = this.local(0, -0.88), yF = this.ground(f.x, f.z, yM), yR = this.ground(r.x, r.z, yM);
    this.inner.rotation.x = -Math.atan2(yF - yR, 1.84) * 0.8;
    const U = this.inner.userData;
    this.wheelA += move;
    U.wheels.forEach((w, i) => { w.rotation.x = this.wheelA / U.radii[i]; });
    const walking = move > 0 && !this.halt;
    for (const h of U.horses) animate(h, dt, walking ? 'walk' : 'idle', walking ? 0.9 : 1);
    animate(U.driver, dt, 'sit');
    // the guards keep their places beside it
    this.guards.forEach((ge, i) => {
      const o = POSTS[i % POSTS.length], q = this.local(o[0], o[1]), gp = ge.body.pos;
      const dx = q.x - gp.x, dz = q.z - gp.z, dd = Math.hypot(dx, dz);
      if (dd > 8) { gp.x = q.x; gp.z = q.z; }
      else if (dd > 0.25) { const st = Math.min(dd, (dd > 2 ? 4.5 : SPEED + 0.6) * dt); gp.x += dx / dd * st; gp.z += dz / dd * st; ge.yaw = Math.atan2(dx, dz); }
      else if (this.halt?.pack?.ents[0]) { const r0 = this.halt.pack.ents[0].body.pos; ge.yaw = Math.atan2(r0.x - gp.x, r0.z - gp.z); }
      else ge.yaw = e.yaw;
      gp.y = this.ground(gp.x, gp.z, gp.y);
      ge.state = dd > 0.25 ? (dd > 2 ? 'run' : 'walk') : 'idle';
    });
  }
  // you are not a ghost: walking into the wagon or its team pushes you out to the nearer side
  pushOut() {
    const g = this.g, P = g.player.body.pos, e = this.ent, c = Math.cos(e.yaw), s = Math.sin(e.yaw);
    const dx = P.x - e.body.pos.x, dz = P.z - e.body.pos.z, lx = dx * c - dz * s, lz = dx * s + dz * c;
    const half = lz > 1.9 ? 1.15 : 0.95;
    if (lz < -1.6 || lz > 3.8 || Math.abs(lx) >= half || Math.abs(P.y - e.body.pos.y) > 2.5) return;
    const nx = Math.sign(lx || 1) * half, wx = nx * c + lz * s, wz = -nx * s + lz * c;
    P.x = e.body.pos.x + wx; P.z = e.body.pos.z + wz;
  }

  // ---------------------------------------------------------------------------------------- aboard
  canBoard() { return this.spawned() && !this.halt; }
  board() {
    const g = this.g;
    if (!this.canBoard()) { g.ui.toast(this.halt?.pack ? 'Not now: there are robbers on the road!' : 'You cannot climb aboard now.'); return; }
    g.aboard = this; g.sfx?.('step');
    g.ui.toast('You climb up beside the driver. (Jump or E to climb down)');
  }
  alight() {
    const g = this.g, P = g.player.body.pos;
    if (g.aboard !== this) return;
    g.aboard = null;
    const q = this.local(1.6, 1.0);
    P.x = q.x; P.z = q.z; P.y = this.ground(q.x, q.z, this.ent.body.pos.y) + 0.05;
    g.player.body.vel.x = g.player.body.vel.z = g.player.body.vel.y = 0;
  }
  seat() {
    const g = this.g, P = g.player, q = this.local(WAGON.seat.x, WAGON.seat.z);
    P.body.pos.x = q.x; P.body.pos.z = q.z; P.body.pos.y = this.ent.body.pos.y + WAGON.seat.y - 0.46;
    P.body.vel.x = P.body.vel.y = P.body.vel.z = 0; P.body.onGround = true;
    P.yaw = this.ent.yaw;
  }

  // ---------------------------------------------------------------------------------------- robbers
  ambush() {
    const g = this.g, S = g.S, L = this.leg;
    const chars = g.partyChars(), lvl = chars.reduce((a, c) => a + CH.totalLevel(c), 0) / chars.length;
    const rng = new RNG(((S.t | 0) ^ 0x5eed) + Math.floor(L.s));
    const n = clamp(2 + Math.floor((this.T.guards || 0) / 2) + chars.length - 1 + rng.int(0, 1), 2, 7);
    const members = [];
    for (let i = 0; i < n; i++) members.push([i === n - 1 && n >= 3 ? 'bandit_archer' : 'bandit', clamp(Math.round(lvl + rng.float(-1.5, 1)), 2, 40)]);
    if (lvl >= 10) members[0] = ['merc_captain', Math.max(MONSTERS.merc_captain.lvl, Math.round(lvl))];
    const p = this.at(Math.min(this.len, L.s + 14)), y = this.ground(p.x, p.z, this.ent.body.pos.y);
    const pk = g.entities.addPack({ members, home: { x: Math.floor(p.x), y, z: Math.floor(p.z) }, r: 1, wander: false, aggro: 30, robbers: true });
    pk.state = 'chase'; pk.spotted = performance.now();
    for (const e of pk.ents) e.yaw = p.yaw + Math.PI;
    this.halt = { pack: pk };
    if (g.aboard === this) this.alight();
    g.sfx?.('alert');
    g.journal(`Robbers step out onto the road ahead of ${this.w.name}! The driver reins in the horses.`, true);
  }
  robbed(frac, why) {
    const log = [];
    CAR.robWagon(this.g.S, this.w, frac, log);
    this.g.journal(why, true);
    for (const l of log) this.g.journal(l, true);
    this.halt = null; if (this.leg) this.leg.ambushAt = null;
  }
  // Hired guards, as battle units, when the wagon is near enough to the fight for them to join it.
  guardUnits() {
    if (!this.spawned()) return [];
    const P = this.g.player.body.pos, e = this.ent;
    if (Math.hypot(P.x - e.body.pos.x, P.z - e.body.pos.z) > NEAR) return [];
    return this.guards.map((ge, i) => { const u = unitFromMonster('mercenary', 'ally', { lvl: MONSTERS.mercenary.lvl, name: 'Hired guard', uid: 'hguard' + i }); u.ent = ge; u.hired = i; return u; });
  }
  // The wagon on the battle field: the cells under it and its team are blocked, and it gives cover.
  blockGrid(grid) {
    if (!this.spawned()) return;
    for (let lz = -1.6; lz <= 3.7; lz += 0.4) for (let lx = -0.85; lx <= 0.85; lx += 0.4) {
      const q = this.local(lx, lz), x = Math.floor(q.x) - grid.ox, z = Math.floor(q.z) - grid.oz;
      if (x < 0 || z < 0 || x >= grid.w || z >= grid.h) continue;
      const i = z * grid.w + x;
      grid.blocked[i] = 1; grid.blockH[i] = Math.max(grid.blockH[i], grid.height[i] + 2.5);
    }
  }
  // After any fight near the wagon: guards killed in it are gone; robbers beaten let it roll on, and robbers you
  // ran from or lost to loot it.
  afterFight(packs, res, battle) {
    const g = this.g, T = this.T;
    if (!T) return;
    const dead = battle.units.filter((u) => u.hired != null && !u.alive).map((u) => u.hired).sort((a, b) => b - a);
    for (const i of dead) { const ge = this.guards[i]; if (ge) { g.entities.remove(ge); this.guards.splice(i, 1); } T.guards = Math.max(0, (T.guards || 0) - 1); }
    if (dead.length) g.journal(`${dead.length === 1 ? 'One of your hired guards' : `${dead.length} of your hired guards`} fell in the fight.`, true);
    if (!this.halt || !packs.includes(this.halt.pack)) return;
    if (res.state === 'victory') { g.journal(`The robbers are beaten. ${this.w.name} rolls on.`, true); this.halt = null; this.leg.ambushAt = null; return; }
    const frac = res.state === 'defeat' ? 0.75 : T.guards > 0 ? 0.35 : 0.6;
    this.robbed(frac, res.state === 'defeat' ? 'The robbers beat you, and turn to the wagon.' : 'You got away, but the robbers fall on the wagon.');
    if (g.entities.packs.includes(packs[0])) g.entities.removePack(packs[0]);
  }

  // ---------------------------------------------------------------------------------------- the far end
  arrive() {
    const g = this.g, S = g.S, w = this.w;
    if (g.aboard === this) this.alight();
    const log = [];
    const r = CAR.rideArrive(S, w, log);
    for (const l of log) g.journal(l, true);
    if (r.home) { g.sfx?.('coin'); this.end(); return; }
    g.sfx?.('coin');
    this.halt = { arrived: true };
    const paid = [r.sale ? `${fmtCoins(r.sale)} for the goods` : '', r.left ? `${fmtCoins(r.left)} of the buying money it did not spend` : ''].filter(Boolean).join(', and ');
    this.decide(`${w.name} pulls in at ${CAR.placeName(this.T.to)}. ${log.join(' ')}${paid ? ` You are paid on the spot: ${paid}.` : ''}\n\nWhat now?`);
  }
  decide(text) {
    const g = this.g, S = g.S, w = this.w, T = this.T;
    g.ui.choice(text || `${w.name} stands at ${CAR.placeName(T.to)}. What now?`, [
      { label: `Ride back with it to ${CAR.placeName(T.from)}`, fn: () => { CAR.rideBack(S, w); this.plan(); this.halt = null; g.journal(`${w.name} turns for home, with you along.`, true); } },
      { label: 'Send it home on its own', fn: () => { CAR.sendHome(S, w, S.t); g.journal(`${w.name} sets off home without you.`, true); this.end(); } },
      { label: `Keep it here, at ${CAR.placeName(T.to)}`, fn: () => { CAR.keepAt(S, w); g.journal(`${w.name} stays at ${CAR.placeName(w.at)}.`, true); this.end(); } },
    ]);
  }
  // leave it to go on alone (the trade screen)
  sendOn() { const home = this.leg?.sold; CAR.sendOn(this.g.S, this.w, this.g.S.t); this.g.journal(`${this.w.name} ${home ? 'sets off home' : 'goes on'} without you.`, true); this.end(); }
  end() { this.despawn(); if (this.g.convoy === this) this.g.convoy = null; }
}

// Riding with your own wagon. A caravan (rpg/careers.js) sent to another town on this map with "Ride with it" is
// a real cart on the road: a driver and two horses, and the guards you hired walking beside it. It keeps to the
// roads at a horse's walking pace (2.4 paces a second) and stops to wait whenever you are more than 30 paces
// away. Walk beside it, or climb aboard and sit by the driver (E; jump or E again to climb down).
//
// Robbers may be waiting on the way: rideLeg rolled where, with the same odds as for a wagon sent alone and you
// and your companions counted among its defenders. They step out onto the road ahead and the driver reins in.
// The hired guards fight beside you (in any fight near the wagon, in fact, and the danger rating counts them),
// and the wagon stands on the battle field as cover. Beat the robbers and it rolls on; run, or fall, and they
// loot it: a third of the goods if your guards still stand, more if not. Walk off and leave it (more than 45
// paces), and its guards fight them without you, blow by blow in the world (game/brawl.js, WagonBody below); with
// no guards, they help themselves to half. A guard killed in a fight is gone for the rest of the trip.
//
// At the far end you sell the cargo in person (a tenth more than the wagon gets alone) and are paid at once,
// then ride back with it, send it home on its own, or keep it there.
//
// Bound for a land beyond the map, it rolls to the stop where the road leaves the borderlands. There you ride on
// with it (game.js wagonCross): whoever waits on the long road (the land's own dangers: robbers on the West Road,
// the dead of the Katze Plains, quagoa on the mountain trail) is met right there at the edge, the wagon standing
// in the fight. Then the days on the road pass, and in Re-Estize or Arwintar the wagon stands on the coach road
// outside the gate while you walk the city; elsewhere it waits outside. It comes home with you when you go.
import { THREE } from '../render/renderer.js';
import { wagonModel, WAGON } from '../render/wagon.js';
import { presetModel, animate, playAction, attackAnim, flash } from '../render/models.js';
import * as CAR from '../rpg/careers.js';
import * as CH from '../rpg/character.js';
import { unitFromMonster, unitFromChar, countNames } from '../rpg/combat.js';
import { Brawl, brawler } from './brawl.js';
import { moveBody } from './physics.js';
import { MONSTERS } from '../data/monsters.js';
import { RNG, clamp, fmtCoins } from '../core/math.js';
import { LROAD, roadPoint } from '../world/longroad.js';

const SPEED = 2.4, WAIT = 30, LEAVE = 45, NEAR = 25;
// a fight without you (game/brawl.js): how long the fallen lie in the road, and robbers who ran or made off with the
// goods stay in sight; its sounds heard within EAR paces
const LIE = 45, GONE = 12, EAR = 40, FAR = 120;
// where the hired guards walk, in the wagon's frame (x to its right, z ahead): two at the back, two by the
// bench, then further out
const POSTS = [[-1.5, -2.5], [1.5, -2.5], [-1.5, 1.2], [1.5, 1.2], [-1.6, -4.3], [1.6, -4.3], [-2.6, -0.8], [2.6, -0.8]];

// A wagon (render/wagon.js: its bed from 1.6 behind its middle, its team out to 3.8 ahead) is not a ghost: someone
// walking into it or its horses is pushed out to the nearer side. Your own wagon and the Borderland Post's coaches.
export function pushOutOf(P, e) {
  const c = Math.cos(e.yaw), s = Math.sin(e.yaw);
  const dx = P.x - e.body.pos.x, dz = P.z - e.body.pos.z, lx = dx * c - dz * s, lz = dx * s + dz * c;
  const half = lz > 1.9 ? 1.15 : 0.95;
  if (lz < -1.6 || lz > 3.8 || Math.abs(lx) >= half || Math.abs(P.y - e.body.pos.y) > 2.5) return false;
  const nx = Math.sign(lx || 1) * half, wx = nx * c + lz * s, wz = -nx * s + lz * c;
  P.x = e.body.pos.x + wx; P.z = e.body.pos.z + wz;
  return true;
}

// A wagon of yours drawn on the road, its hired guards walking beside it: the one you ride with (Convoy, below)
// and those you sent alone (game/lonewagon.js). pos() is how far along its route it stands.
export class WagonBody {
  constructor(g, w) { this.g = g; this.w = w; this.guards = []; this.ent = null; this.wheelA = 0; this.halt = null; this.brawl = null; this.fallen = []; this.leaving = []; this.regroup = 0; }
  get T() { return this.w.trip; }
  pos() { return 0; }
  get speed() { return SPEED; } // paces a second on the road
  // who walks beside it to keep it: hired guards (a coach's are its own: game/coachride.js)
  guardKind() { return { model: 'mercenary', name: 'Hired guard', monster: 'mercenary', lvl: MONSTERS.mercenary.lvl }; }
  guardUnit(i, uid) {
    const K = this.guardKind(), ge = this.guards[i];
    const u = unitFromMonster(K.monster, 'ally', { lvl: K.lvl, name: K.name, ...(uid ? { uid } : {}) });
    if (ge?.hpLeft != null) u.hp = Math.max(1, Math.min(u.hp, Math.round(ge.hpLeft))); // as hurt as a fight without you left them
    return u;
  }
  // the road it follows, as points [x, z]
  setRoute(route) {
    this.route = route;
    this.segs = []; let s = 0;
    for (let i = 0; i + 1 < route.length; i++) { const [ax, az] = route[i], [bx, bz] = route[i + 1], l = Math.hypot(bx - ax, bz - az); if (l > 0) { this.segs.push({ ax, az, bx, bz, l, s }); s += l; } }
    if (!this.segs.length) { const [x, z] = route[0]; this.segs.push({ ax: x, az: z - 0.01, bx: x, bz: z, l: 0.01, s: 0 }); }
    this.len = s;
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
  // where the ground really is under (x, z) (lower than the standing cell over a low top of ground)
  ground(x, z, near) { const y = this.g.entities.groundY(Math.floor(x), Math.floor(z), near); return y == null ? near ?? 30 : this.g.world.floorY ? this.g.world.floorY(x, y, z) : y; }
  // the world position of a point in the wagon's frame
  local(dx, dz) { const e = this.ent, c = Math.cos(e.yaw), s = Math.sin(e.yaw); return { x: e.body.pos.x + dz * s + dx * c, z: e.body.pos.z + dz * c - dx * s }; }

  // ---------------------------------------------------------------------------------------- models
  spawned() { return this.ent && this.g.entities.list.includes(this.ent); }
  spawn(s = this.pos()) {
    const E = this.g.entities, p = this.at(s), y = this.ground(p.x, p.z);
    const outer = new THREE.Group(), inner = wagonModel(this.w.id.length + (this.w.id.charCodeAt(1) || 0));
    outer.add(inner); outer.userData.height = 2.0;
    this.ent = E.makeEnt('scene', outer, p.x, y, p.z, { yaw: p.yaw, scenery: true, name: this.w.name, update: () => {} });
    this.inner = inner;
    this.guards = [];
    for (let i = 0; i < (this.T?.guards || 0); i++) this.addGuard(i);
  }
  addGuard(i) {
    const E = this.g.entities, o = POSTS[i % POSTS.length], q = this.local(o[0], o[1]), K = this.guardKind();
    const ge = E.makeEnt('scene', presetModel(K.model, { seed: this.w.id + 'g' + i }), q.x, this.ground(q.x, q.z, this.ent.body.pos.y), q.z, { yaw: this.ent.yaw, name: K.name, guardIdx: i, update: () => {} });
    this.guards.push(ge);
  }
  despawn() {
    const E = this.g.entities;
    for (const e of [this.ent, ...this.guards]) if (e && E.list.includes(e)) E.remove(e);
    this.ent = null; this.guards = [];
    for (const f of this.fallen) if (E.list.includes(f.e)) E.remove(f.e);
    this.fallen = [];
    for (const l of this.leaving) if (E.packs.includes(l.pack)) E.removePack(l.pack);
    this.leaving = [];
    if (this.g.aboard === this) this.g.aboard = null;
  }

  // the wagon on its road: on the ground under its middle, pitched to the slope between its axles; wheels and
  // horses moving with it
  place(dt, move) {
    const e = this.ent, p = this.at(this.pos());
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
    this.follow(this.guards, POSTS, dt); // the guards keep their places beside it
  }
  // people walking with the wagon (its guards; a lone wagon's escorts) keep their places in its frame
  follow(list, posts, dt) {
    if (this.brawl) return; // while they fight, they are where the fight takes them
    const e = this.ent;
    list.forEach((ge, i) => {
      const o = posts[i % posts.length], q = this.local(o[0], o[1]), gp = ge.body.pos;
      const dx = q.x - gp.x, dz = q.z - gp.z, dd = Math.hypot(dx, dz);
      if (dd > (this.regroup > 0 ? 40 : 8)) { gp.x = q.x; gp.z = q.z; } // (walking back to their places after a fight, from farther)
      else if (dd > 0.25) { const st = Math.min(dd, (dd > 2 ? Math.max(4.5, this.speed + 1.5) : this.speed + 0.6) * dt); gp.x += dx / dd * st; gp.z += dz / dd * st; ge.yaw = Math.atan2(dx, dz); }
      else if (this.halt?.pack?.ents[0]) { const r0 = this.halt.pack.ents[0].body.pos; ge.yaw = Math.atan2(r0.x - gp.x, r0.z - gp.z); }
      else ge.yaw = e.yaw;
      gp.y = this.ground(gp.x, gp.z, gp.y);
      ge.state = dd > 0.25 ? (dd > 2 ? 'run' : 'walk') : 'idle';
    });
  }
  // you are not a ghost: walking into the wagon or its team pushes you out to the nearer side
  pushOut() { pushOutOf(this.g.player.body.pos, this.ent); }

  // Hired guards, as battle units, when the wagon is near enough to the fight for them to join it.
  guardUnits() {
    if (!this.spawned()) return [];
    const P = this.g.player.body.pos, e = this.ent;
    if (Math.hypot(P.x - e.body.pos.x, P.z - e.body.pos.z) > NEAR) return [];
    return this.guards.map((ge, i) => {
      const u = this.guardUnit(i, 'hguard_' + this.w.id + '_' + i);
      u.ent = ge; u.hired = i; u.wagon = this.w.id; return u;
    });
  }

  // ---------------------------------------------------------------------------------------- a fight without you
  // Robbers stopped the wagon (this.halt.pack) and you keep out of it: its guards, and a lone wagon's escorts
  // (side a), fight them (side b) in the world, blow by blow (game/brawl.js), each as the battle unit it would be
  // with the body it has here. Go near enough that the robbers notice you and they come for you (the fight is
  // yours, game/entities.js engagePack), everyone as hurt as they are. Subclasses say how it ends (brawlOver).
  startBrawl() {
    const g = this.g, S = g.S, pk = this.halt.pack, F = [];
    pk.held = true; // moved by the fight, not by their own wandering (unless they come for you)
    this.guards.forEach((ge, i) => {
      const u = this.guardUnit(i);
      F.push(brawler(u, 'a', ge.body.pos, { ent: ge, guard: true, key: `${this.w.id}:g${i}` }));
    });
    for (const e of this.escorts || []) {
      const c = S.companions[e.compId];
      if (!c || c.hp <= 1 || e.downed) continue;
      F.push(brawler(unitFromChar(c, 'ally'), 'a', e.body.pos, { ent: e, comp: c, key: `${this.w.id}:c${e.compId}` }));
    }
    pk.ents.forEach((e, i) => {
      const [mid, lvl] = pk.members[i];
      const u = unitFromMonster(mid, 'enemy', { lvl });
      if (e.hpLeft != null) u.hp = Math.max(1, Math.min(u.hp, e.hpLeft));
      F.push(brawler(u, 'b', e.body.pos, { ent: e, robber: true, key: `${pk.id}:${i}:${mid}` }));
    });
    const r = new RNG(((S.t | 0) ^ 0xb4a1) + this.w.id.length);
    this.brawl = new Brawl(F, () => r.float(0, 1));
    this.brawl.lost = 0; this.brawl.killed = 0; this.brawl.downed = 0;
    for (const f of F) f.ent.hpLeft = f.hp;
  }
  // what a blow, a fall or a flight looks and sounds like (none of it, played out with nobody there: quiet)
  hooks(quiet = false) {
    const g = this.g, P = g.player.body.pos, B = this.brawl, T = this.T, pk = this.halt?.pack;
    const heard = (f) => !quiet && Math.hypot(f.pos.x - P.x, f.pos.z - P.z) < EAR;
    return {
      move: (f, vx, vz, dt) => {
        const b = f.ent.body, stuck = Math.hypot(vx, vz) > 0.5 && b.onGround && Math.hypot(b.vel.x, b.vel.z) < 0.2;
        moveBody(g.world, b, { x: vx, z: vz }, dt, { jump: stuck && Math.random() < dt * 4, swimUp: b.inWater });
        if (this.ent) pushOutOf(b.pos, this.ent);
        f.ent.yaw = g.entities.lerpYaw(f.ent.yaw, f.yaw, dt * 10);
        f.ent.state = f.moving ? 'run' : 'ready';
      },
      swing: (f, t, hit, dmg, crit) => {
        t.ent.hpLeft = t.hp;
        if (t.comp) t.comp.hp = Math.max(1, t.hp);
        if (quiet) return;
        playAction(f.ent.model, attackAnim(f.ent.model), 0.45);
        if (hit) { flash(t.ent.model); if (t.hp > 0) playAction(t.ent.model, 'stagger', 0.35); }
        if (heard(f)) { g.sfx?.(f.ranged ? 'bow' : 'swing', {}); g.sfx?.(hit ? 'hit' : 'miss', { crit }); }
        g.brawlView?.pop(t.ent, hit ? dmg : 'miss', crit);
      },
      fall: (t) => {
        t.ent.state = 'dead'; t.ent.hpLeft = 0;
        if (heard(t)) g.sfx?.('death', {});
        if (t.guard) {
          const i = this.guards.indexOf(t.ent);
          if (i >= 0) this.guards.splice(i, 1);
          if (T) T.guards = Math.max(0, (T.guards || 0) - 1);
          this.fallen.push({ e: t.ent, t: LIE });
          B.lost++;
        } else if (t.comp) { t.comp.hp = 1; t.comp.injured = true; t.ent.downed = true; B.downed++; }
        else if (t.robber && pk) {
          const i = pk.ents.indexOf(t.ent);
          if (i >= 0) { pk.ents.splice(i, 1); pk.members.splice(i, 1); }
          this.fallen.push({ e: t.ent, t: LIE });
          B.killed++;
        }
      },
      flee: (f) => { f.ent.hpLeft = f.hp; },
    };
  }
  brawlStep(dt) {
    const pk = this.halt.pack;
    // they came for you: it is your fight now (when they reach you); the guards stand ready
    if (pk.state === 'chase') { for (const f of this.brawl.f) if (!f.down && !f.robber) f.ent.state = 'ready'; return; }
    const r = this.brawl.step(Math.min(dt, 0.1), this.hooks());
    if (r) this.endBrawl(r);
  }
  // the rest of it played out at once where they stand (you went out of sight); started first if it had not yet
  finishBrawl() {
    if (!this.brawl) this.startBrawl();
    this.endBrawl(this.brawl.finish(this.hooks(true)), true);
  }
  // It is over: the robbers beaten (down, or run), or nobody left standing for the wagon. What it means for the
  // wagon is the subclass's (brawlOver); whoever is left of the robbers then goes, running or with what they took.
  endBrawl(r, quiet = false) {
    const g = this.g, B = this.brawl, pk = this.halt.pack;
    const I = { foes: this.halt.foes || 'robbers', thieves: this.halt.thieves !== false, cross: !!this.halt.cross };
    this.brawl = null; this.halt = null; this.regroup = 20;
    for (const f of B.f) if (!f.down && !f.robber) f.ent.state = 'idle';
    for (const e of this.escorts || []) if (e.downed) { e.downed = false; e.state = 'idle'; } // back on their feet, hurt
    const ran = B.f.filter((f) => f.robber && f.fled).length;
    I.beat = `${B.killed ? `: ${B.killed} lie in the road` : ''}${ran ? `${B.killed ? ', and' : ':'} ${ran === 1 ? (B.killed ? 'the last one ran' : 'one ran') : `${B.killed ? 'the other' : 'all'} ${ran} ran`}` : ''}`;
    I.lost = B.lost ? ` ${B.lost === 1 ? 'One of the guards' : `${B.lost} of the guards`} fell.` : '';
    I.hurt = B.downed ? ` ${B.downed === 1 ? 'One of the companions with it was' : `${B.downed} of the companions with it were`} cut down, and will need rest.` : '';
    this.brawlOver(r, B, quiet, I);
    if (!g.entities.packs.includes(pk)) return;
    if (quiet || !pk.ents.length) { g.entities.removePack(pk); return; }
    pk.held = false;
    const from = this.ent ? { x: this.ent.body.pos.x, z: this.ent.body.pos.z } : { x: pk.home.x, z: pk.home.z };
    g.entities.scare(pk, from, GONE);
    this.leaving.push({ pack: pk, from, t: GONE });
  }
  brawlOver() {}
  // what they take when nobody is left to stop them (beasts and the dead only spoil and scatter it)
  loot(frac, log, out, thieves = true) {
    CAR.robWagon(this.g.S, this.w, frac, log, out);
    if (!thieves) log[log.length - 1] = `They tore into ${this.w.name} before they moved on: about ${Math.round(frac * 100)}% of the goods are spoiled or scattered.`;
  }
  // after a fight: the fallen lie in the road a while; robbers who ran, or made off with the goods, go out of sight
  aftermath(dt) {
    const E = this.g.entities, P = this.g.player.body.pos;
    this.regroup = Math.max(0, this.regroup - dt);
    this.fallen = this.fallen.filter((f) => { if ((f.t -= dt) > 0 && E.list.includes(f.e)) return true; if (E.list.includes(f.e)) E.remove(f.e); return false; });
    this.leaving = this.leaving.filter((l) => {
      if (!E.packs.includes(l.pack)) return false;
      l.t -= dt;
      const far = l.pack.ents.every((e) => Math.hypot(e.body.pos.x - P.x, e.body.pos.z - P.z) > 30);
      if (l.t > 0 || (!far && l.t > -20)) { if (l.pack.state !== 'chase') E.scare(l.pack, l.from, 2); return true; }
      E.removePack(l.pack);
      return false;
    });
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
}

export class Convoy extends WagonBody {
  constructor(g, w) {
    super(g, w);
    this.waitSaid = false;
    this.plan();
    if (this.leg.abroad) this.halt = { parked: true }; // waiting for you in a foreign city
    else if (this.leg.sold) this.halt = { arrived: true }; // traded at the far end before a save: still waiting for your word
    else if (this.T.off && !this.leg.road && this.leg.dir === 'out' && this.leg.s >= this.len) this.halt = { edge: true }; // at the edge of the map
  }
  get leg() { return this.w.trip?.ride; }
  pos() { return this.leg.s; }
  // the road for this leg, and its length
  plan() {
    const T = this.T, L = this.leg;
    if (L.abroad) { // parked on the coach road outside a foreign city's gate, behind where travellers are set down
      const M = this.g.world.plan.meta[L.abroad], A = M.arrival, fx = Math.sin(M.arrivalYaw), fz = Math.cos(M.arrivalYaw);
      const px = A.x + 0.5 - fx * 7 + fz * 2.5, pz = A.z + 0.5 - fz * 7 - fx * 2.5;
      this.route = [[px - fx * 3, pz - fz * 3], [px, pz]];
    } else if (L.road) { // the long road (world/longroad.js), from the end you came onto it to the other
      const gen = this.g.world.gen, M = this.g.world.plan.meta.road, pts = [];
      for (let u = LROAD.END; u <= M.L - 1 - LROAD.END; u += 6) { const q = roadPoint(gen.C, u); pts.push([q.x + 0.5, q.z + 0.5]); }
      const q = roadPoint(gen.C, M.L - 1 - LROAD.END); pts.push([q.x + 0.5, q.z + 0.5]);
      this.route = L.dir === 'out' ? pts : pts.reverse();
    } else this.route = CAR.roadRoute(L.dir === 'out' ? T.from : T.to, L.dir === 'out' ? T.to : T.from);
    this.setRoute(this.route);
    if (L.abroad) L.s = this.len; else L.len = this.len;
    if (L.road && L.ambushF != null && L.ambushAt == null && !L.met) L.ambushAt = this.len * L.ambushF;
  }
  // ---------------------------------------------------------------------------------------- each frame
  update(dt) {
    const g = this.g, P = g.player.body.pos, L = this.leg;
    if (!L) { this.end(); return; }
    if (!this.spawned()) this.spawn();
    const e = this.ent, d = Math.hypot(P.x - e.body.pos.x, P.z - e.body.pos.z);
    const busy = g.mode !== 'explore' || g.ui.modalOpen();
    this.aftermath(dt);
    // Robbers left with the wagon: its guards fight them without you (out of sight, the rest is played out at
    // once); with no guards, they help themselves and go.
    if (this.halt?.pack && !busy) {
      const pk = this.halt.pack;
      if (!g.entities.packs.includes(pk)) { this.halt = null; this.brawl = null; L.ambushAt = null; }
      else if (this.brawl) { if (d > FAR) this.finishBrawl(); else this.brawlStep(dt); }
      else if (d > LEAVE) {
        if (this.guards.length && pk.ents.length) { this.startBrawl(); g.journal(`You are away from ${this.w.name}, and its guards close with the ${this.halt.foes} without you.`, true); }
        else { this.unguarded(); g.entities.removePack(pk); }
      }
    }
    if (!this.spawned() || !this.leg) return; // gone on without you (game/coachride.js leave)
    let move = 0;
    if (this.halt?.parked) { this.place(dt, 0); this.pushOut(); return; }
    if (!busy && !this.halt && L.s < this.len) {
      if (d <= WAIT || g.aboard === this) { move = this.speed * dt * Math.min(1, (this.rolled = (this.rolled || 0) + dt) / 1.5); this.waitSaid = false; }
      else { this.rolled = 0; if (!this.waitSaid) { this.waitSaid = true; g.ui.toast(`${this.w.name.replace(/^./, (c) => c.toUpperCase())} stops to wait for you.`); } }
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
  // ---------------------------------------------------------------------------------------- aboard
  canBoard() { return this.spawned() && !this.halt; }
  board() {
    const g = this.g;
    if (!this.canBoard()) { g.ui.toast(this.halt?.pack ? 'Not now: there are robbers on the road!' : 'You cannot climb aboard now.'); return; }
    g.aboard = this; g.sfx?.('step');
    const hitched = g.horseHitch?.(); // your horse, tied up close by, comes along behind
    g.ui.toast(`You climb up beside the driver.${hitched === true ? ` ${g.S.horse.name} is tied on behind.` : ''} (Jump or E to climb down)`);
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
  // foes: { title, members } from the long road beyond the map (rpg/travel.js ambushParty), else robbers sized to
  // your party; cross: met at the edge on the way out, and the wagon crosses once they are dealt with
  ambush(foes = this.leg.foes, cross = false) {
    const g = this.g, S = g.S, L = this.leg;
    const chars = g.partyChars(), lvl = chars.reduce((a, c) => a + CH.totalLevel(c), 0) / chars.length;
    const rng = new RNG(((S.t | 0) ^ 0x5eed) + Math.floor(L.s));
    let members = foes?.members;
    if (!members) {
      const n = clamp(2 + Math.floor((this.T.guards || 0) / 2) + chars.length - 1 + rng.int(0, 1), 2, 7);
      members = [];
      for (let i = 0; i < n; i++) members.push([i === n - 1 && n >= 3 ? 'bandit_archer' : 'bandit', clamp(Math.round(lvl + rng.float(-1.5, 1)), 2, 40)]);
      if (lvl >= 10) members[0] = ['merc_captain', Math.max(MONSTERS.merc_captain.lvl, Math.round(lvl))];
    }
    // ahead on the road; at the edge, on the last stretch between the wagon and the edge of the map
    let p;
    if (cross) { const G = this.segs[this.segs.length - 1], d = Math.hypot(G.bx - G.ax, G.bz - G.az) || 1, e = this.at(this.len); p = { x: e.x + (G.bx - G.ax) / d * 8, z: e.z + (G.bz - G.az) / d * 8, yaw: e.yaw }; }
    else p = this.at(Math.min(this.len, L.s + 14));
    const y = this.ground(p.x, p.z, this.ent.body.pos.y);
    // every one of them drawn (if you leave them to the guards, they all fight), and the wagon's to clear
    const pk = g.entities.addPack({ members: members.map((m) => [...m]), home: { x: Math.floor(p.x), y, z: Math.floor(p.z) }, r: 1, wander: false, aggro: 30, robbers: true, lone: this.w.id, show: members.length });
    pk.state = 'chase'; pk.spotted = performance.now();
    for (const e of pk.ents) e.yaw = p.yaw + Math.PI;
    const thieves = members.every(([m]) => /bandit|merc/.test(m));
    this.halt = { pack: pk, cross, foes: thieves ? 'robbers' : 'attackers', thieves };
    if (g.aboard === this) this.alight();
    g.sfx?.('alert');
    const who = foes?.members ? `${foes.title}: ${countNames(members.map(([id]) => MONSTERS[id].name))} on the road` : 'Robbers step out onto the road';
    g.journal(`${who} ahead of ${this.w.name}! The driver reins in the horses.`, true);
  }
  // robbers at the wagon, you gone and no guards to stop them
  unguarded() { this.robbed(0.5, `While you were away, the ${this.halt.foes} ${this.halt.thieves ? 'looted' : 'tore into'} the wagon and made off.`); }
  robbed(frac, why, cross = this.halt?.cross) {
    const log = [], thieves = this.halt?.thieves !== false;
    this.loot(frac, log, undefined, thieves);
    this.g.journal(why, true);
    for (const l of log) this.g.journal(l, true);
    this.halt = cross ? { edge: true } : null; if (this.leg) { this.leg.ambushAt = null; this.leg.foes = null; this.leg.met = true; }
  }
  // How a fight without you ends for the wagon you ride with: it can roll on when you come back, or it is looted.
  brawlOver(r, B, quiet, I) {
    const g = this.g, L = this.leg;
    if (r === 'a') {
      g.journal(`${quiet ? 'Out of your sight, your' : 'Your'} hired guards beat off the ${I.foes}${I.beat}.${I.lost}`, true);
      if (L) { L.ambushAt = null; L.foes = null; L.met = true; }
      if (I.cross) { this.halt = { edge: true }; setTimeout(() => g.crossOver(this), 0); }
      return;
    }
    this.halt = { thieves: I.thieves };
    this.robbed(0.6, `${quiet ? 'Out of your sight, the' : 'The'} ${I.foes} cut down your hired guards and fall on the wagon.${I.lost}`, I.cross);
    if (I.cross && !g.S.dead) setTimeout(() => g.crossOver(this), 0);
    if (!quiet) g.ui.toast(`${this.w.name} was ${I.thieves ? 'robbed' : 'overrun'} while you were away.`, 4000);
  }
  // After any fight near the wagon: guards killed in it are gone; robbers beaten let it roll on, and robbers you
  // ran from or lost to loot it.
  afterFight(packs, res, battle) {
    const g = this.g, T = this.T;
    if (!T) return;
    const dead = battle.units.filter((u) => u.wagon === this.w.id && u.hired != null && !u.alive).map((u) => u.hired).sort((a, b) => b - a);
    for (const i of dead) { const ge = this.guards[i]; if (ge) { g.entities.remove(ge); this.guards.splice(i, 1); } T.guards = Math.max(0, (T.guards || 0) - 1); }
    if (dead.length) g.journal(`${dead.length === 1 ? 'One of your hired guards' : `${dead.length} of your hired guards`} fell in the fight.`, true);
    for (const u of battle.units) if (u.alive && u.ent && u.ent.hpLeft != null) u.ent.hpLeft = u.foeHpK ? u.hp / u.foeHpK : u.hp; // (as it was before the world's difficulty: rpg/difficulty.js) // as hurt as the battle left them
    if (!this.halt || !packs.includes(this.halt.pack)) return;
    const cross = this.halt.cross, wild = !!this.leg.foes;
    this.brawl = null; this.regroup = 20;
    if (res.state === 'victory') {
      this.leg.ambushAt = null; this.leg.foes = null; this.leg.met = true;
      if (cross) { this.halt = { edge: true }; g.journal(`The road is clear. ${this.w.name} rolls on, out of the borderlands.`, true); setTimeout(() => g.crossOver(this), 0); return; }
      g.journal(`${wild ? 'The road is clear' : 'The robbers are beaten'}. ${this.w.name} rolls on.`, true); this.halt = null; return;
    }
    const frac = res.state === 'defeat' ? 0.75 : T.guards > 0 ? 0.35 : 0.6;
    this.robbed(frac, res.state === 'defeat' ? 'You are beaten, and they turn to the wagon.' : 'You got away, but they fall on the wagon.');
    if (g.entities.packs.includes(packs[0])) g.entities.removePack(packs[0]);
    if (cross && !g.S.dead) setTimeout(() => g.crossOver(this), 0); // what is left of the cargo goes on, and you with it
  }

  // ---------------------------------------------------------------------------------------- the far end
  arrive() {
    const g = this.g, S = g.S, w = this.w;
    if (g.aboard === this) this.alight();
    if (this.leg.road) { this.halt = { roadEnd: true }; setTimeout(() => g.roadEnd(this.leg.dir === 'out' ? 'far' : 'near', true), 0); return; }
    if (this.T.off && this.leg.dir === 'out') { this.halt = { edge: true }; g.sfx?.('page'); this.decide(); return; }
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
    if (this.leg?.abroad) { // waiting outside a foreign city's gate
      g.ui.choice(`${w.name} stands on the coach road outside the gate${this.T.guards ? `, its ${this.T.guards} hired guard${this.T.guards === 1 ? '' : 's'} with it` : ''}. When you set out for home you can ride back with it (the City menu's way home, or the road out).`, [
        { label: 'It waits for me here', fn: () => {} },
        { label: 'Send it home on its own now', fn: () => { CAR.sendHome(S, w, S.t); g.journal(`${w.name} sets off home without you.`, true); this.end(); } },
      ]);
      return;
    }
    if (this.halt?.edge) { // the road leaves the map here
      const R = CAR.placeName(T.to);
      g.ui.choice(text || `${w.name} has come to the edge of the borderlands. The road goes on to ${R}: ${T.days} day${T.days === 1 ? '' : 's'} more, and its dangers are the land's own (about ${Math.round(Math.min(0.9, T.risk) * 100)}% that something waits on the way).`, [
        { label: `Ride on with it to ${R}`, fn: () => g.wagonCross(this) },
        { label: 'Send it on without you', fn: () => this.sendOn() },
        { label: `Turn back for ${CAR.placeName(T.from)} with the goods`, fn: () => { CAR.turnBack(S, w); this.plan(); this.halt = null; g.journal(`${w.name} turns back for ${CAR.placeName(T.from)}, its goods unsold.`, true); } },
        { label: 'Not yet', fn: () => {} },
      ]);
      return;
    }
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

// Wagons sent alone (rpg/careers.js, without "Ride with it"), drawn where their timetable puts them (careers.js
// loneAt): on the roads across the borderlands at a horse's walking pace, standing at the far town until its goods
// are sold, and on the long road beyond the map when you walk that road yourself (world/longroad.js). A driver and
// team, the guards you hired walking beside it, and the companions you sent as its escort walking behind.
//
// Whoever waits for it on the way (careers.js loneRoll) steps out in front of it when it gets there, if you are
// near enough to see. Its guards and escorts stand to fight. Walk in and the fight is yours, with them beside you
// (in any fight near it, in fact) and the wagon on the field as cover: beat them and it rolls on; run, or fall, and
// they loot it (a third of the goods if guards still stand, more if not). Keep out of it and, after a moment's
// stand-off, they fight it out in front of you (game/brawl.js): blow by blow, with the battle's own numbers, until
// the robbers are down or run, or nobody is left standing for the wagon and they loot it. Step in at any point (go
// near enough that the robbers see you, and they come for you) and it becomes your battle, everyone as wounded as
// they are. Walk off before the end and the rest is played out where they stand. Too far off to see when it
// happens, the dice settle it (careers.js).
import { WagonBody } from './convoy.js';
import { modelForChar } from './entities.js';
import * as CAR from '../rpg/careers.js';
import * as CH from '../rpg/character.js';
import * as TR from '../rpg/travel.js';
import { unitFromChar, countNames } from '../rpg/combat.js';
import { MONSTERS } from '../data/monsters.js';
import { RNG, clamp } from '../core/math.js';
import { LROAD, roadV, fromUV } from '../world/longroad.js';

// drawn within SHOW paces of you; robbers met in person within WATCH; how long (seconds) they stand off before they
// fall on each other without you; how late (game seconds) a meeting can still be met in person (after a rest the
// wagon is long past the spot)
const SHOW = 120, WATCH = 90, STAND = 5, LATE = 240, NEAR = 25;
// Where wagons wait outside a foreign city's gate: on the coach road behind where travellers are set down, across
// it from where a wagon you rode with stands (game/convoy.js), one behind another.
function gateRoute(g, region) {
  const M = g.world.plan.meta[region], A = M.arrival, fx = Math.sin(M.arrivalYaw), fz = Math.cos(M.arrivalYaw);
  const px = A.x + 0.5 - fx * 7 - fz * 2.5, pz = A.z + 0.5 - fz * 7 + fx * 2.5;
  return [[px - fx * 40, pz - fz * 40], [px, pz]];
}
// A wagon at home (no trip): standing at the end of the road into its town, lined up with the others.
function homeRoute(at) {
  const from = at === 'erantel' ? 'carne' : 'erantel', r = CAR.roadRoute(from, at);
  if (!r || r.length < 2) return null;
  // the last 40 paces of the way in
  const out = [r[r.length - 1]];
  let left = 40;
  for (let i = r.length - 1; i > 0 && left > 0; i--) {
    const [ax, az] = r[i], [bx, bz] = r[i - 1], l = Math.hypot(bx - ax, bz - az), f = Math.min(1, left / l);
    out.unshift([ax + (bx - ax) * f, az + (bz - az) * f]); left -= l;
  }
  return out;
}
// where escorts walk, in the wagon's frame: behind its guards
const BEHIND = [[-0.9, -6.2], [0.9, -6.2], [-0.9, -7.8], [0.9, -7.8], [0, -9.2]];

export class LoneWagon extends WagonBody {
  constructor(g, w) { super(g, w); this.s = null; this.key = null; this.escorts = []; }
  pos() { return this.s ?? 0; }
  // where it is on the map you are on, or null: on the roads of the borderlands, or on the long road you walk
  locate() {
    const g = this.g, S = g.S, at = CAR.loneAt(this.T, S.t);
    if (!at) return null;
    // standing in a land beyond the map: on the coach road outside its gate, when you walk that city
    const land = CAR.loneInLand(at);
    if (land) return g.city?.region === land && g.world.plan.meta?.[land]?.arrival ? { at, key: `${at.leg}:land`, route: () => gateRoute(g, land), s: () => this.len } : null;
    if (at.kind === 'map') return g.city || S.abroad || g.tomb ? null : { at, key: `${at.leg}:${at.part}`, route: () => at.route, s: () => at.s };
    if (!g.city?.road || S.road?.region !== at.region || !g.world.gen.C) return null;
    return { at, key: `${at.leg}:${at.part}:road`, route: () => this.roadRoute(at.dir), s: () => at.s * this.len };
  }
  // the long road as points, from the borderlands' end out to the land beyond it (or back, coming in)
  roadRoute(dir) {
    const C = this.g.world.gen.C, { L, END } = LROAD, pts = [];
    for (let u = END; u <= L - END; u += 4) { const { x, z } = fromUV(C, u, roadV(C, u)); pts.push([x + 0.5, z + 0.5]); }
    return dir === 'in' ? pts.reverse() : pts;
  }

  // ---------------------------------------------------------------------------------------- each frame
  update(dt) {
    const g = this.g, T = this.T;
    this.aftermath(dt);
    const here = this.locate();
    if (!here) { this.gone(); return; }
    if (here.key !== this.key) { this.gone(); this.setRoute(here.route()); this.key = here.key; this.s = null; }
    let s = clamp(here.s(), 0, this.len);
    // standing at a town with others of yours: they wait in a line along the road, one behind the other
    if (!here.at.moving && !here.at.halted) {
      const end = s >= this.len - 0.5, q = this.at(s), spot = `${Math.round(q.x)},${Math.round(q.z)}`, k = (g.loneSpots[spot] = (g.loneSpots[spot] ?? -1) + 1);
      if (k) s = clamp(end ? s - 7 * k : s + 7 * k, 0, this.len);
    }
    const P = g.player.body.pos, p = this.at(s), d = Math.hypot(P.x - p.x, P.z - p.z);
    if (d > SHOW) { this.gone(); this.s = s; return; } // (robbers it had stopped: their fight is played out at once)
    if (!g.world.hasChunk(Math.floor(p.x) >> 5, Math.floor(p.z) >> 5)) return; // not built yet: next frame
    const fresh = !this.spawned();
    if (fresh) { this.despawn(); this.s = s; this.spawn(s); this.ent.blockGrid = (grid) => this.blockGrid(grid); this.spawnEscorts(); }
    const move = fresh || this.s == null ? 0 : clamp(s - this.s, 0, 60);
    this.s = s;
    if (T.halt && !this.halt) this.settle(); // stopped in a save made in the middle of it: the guards fought it out
    this.trim();
    this.place(dt, here.at.moving && !this.halt ? move : 0);
    this.follow(this.escorts, BEHIND, dt);
    this.pushOut();
    this.robbers(dt, here.at, d);
  }
  spawnEscorts() {
    const E = this.g.entities, S = this.g.S;
    this.escorts = [];
    (this.T.escorts || []).forEach((id, i) => {
      const c = S.companions[id];
      if (!c || c.caravan !== this.w.id) return;
      const o = BEHIND[i % BEHIND.length], q = this.local(o[0], o[1]);
      const e = E.makeEnt('scene', modelForChar(c), q.x, this.ground(q.x, q.z, this.ent.body.pos.y), q.z, { yaw: this.ent.yaw, name: c.name, escortOf: this.w.id, compId: id, update: () => {} });
      this.escorts.push(e);
    });
  }
  despawn() {
    const E = this.g.entities;
    for (const e of this.escorts) if (E.list.includes(e)) E.remove(e);
    this.escorts = [];
    super.despawn();
  }
  // out of sight, or off this map: nothing drawn; robbers it had stopped in front of you are left to the guards
  gone() { if (this.halt) this.settle(); if (this.ent || this.escorts.length || this.fallen.length || this.leaving.length) this.despawn(); }
  // guards who fell, and escorts no longer with it, are not drawn
  trim() {
    const E = this.g.entities, S = this.g.S, T = this.T;
    while (this.guards.length > (T.guards || 0)) E.remove(this.guards.pop());
    this.escorts = this.escorts.filter((e) => { const ok = S.companions[e.compId]?.caravan === this.w.id; if (!ok) E.remove(e); return ok; });
  }
  // ---------------------------------------------------------------------------------------- robbers
  robbers(dt, at, d) {
    const g = this.g, S = g.S, T = this.T, busy = g.mode !== 'explore' || g.ui.modalOpen();
    if (this.halt) {
      const pk = this.halt.pack;
      if (!g.entities.packs.includes(pk)) { this.halt = null; this.brawl = null; if (T.halt) CAR.loneResume(T, S.t); return; } // scattered some other way
      if (busy) return;
      this.halt.wait += dt;
      if (!this.brawl && this.halt.wait > STAND) this.startBrawl();
      if (this.brawl) this.brawlStep(dt);
      return;
    }
    const due = CAR.loneAmbushT(T, at.leg);
    if (due == null || S.t < due) return;
    if (d <= WATCH && S.t - due < LATE && !busy && !g.convoy?.halt?.pack) { this.ambush(at); return; }
    const log = [], r = new RNG((S.t | 0) ^ 0xd1ce);
    CAR.loneDice(S, this.w, at.leg, () => r.float(0, 1), log);
    for (const l of log) g.journal(l, true);
  }
  ambush(at) {
    const g = this.g, S = g.S, T = this.T, w = this.w;
    const chars = g.partyChars(), lvl = chars.reduce((a, c) => a + CH.totalLevel(c), 0) / chars.length;
    const rng = new RNG(((S.t | 0) ^ 0x10e5) + w.id.length);
    let members, title = null;
    if (at.kind === 'road') { const A = TR.ambushParty(at.region, lvl, () => rng.float(0, 1), S); members = A.members; title = A.title; }
    else {
      const n = clamp(2 + Math.floor((T.guards || 0) / 2) + (T.escorts?.length || 0) + rng.int(0, 1), 2, 7);
      members = [];
      for (let i = 0; i < n; i++) members.push([i === n - 1 && n >= 3 ? 'bandit_archer' : 'bandit', clamp(Math.round(lvl + rng.float(-1.5, 1)), 2, 40)]);
      if (lvl >= 10) members[0] = ['merc_captain', Math.max(MONSTERS.merc_captain.lvl, Math.round(lvl))];
    }
    const p = this.at(Math.min(this.len, this.s + 14)), y = this.ground(p.x, p.z, this.ent.body.pos.y);
    // every one of them drawn (they all fight), and held where they stand until they do
    const pk = g.entities.addPack({ members: members.map((m) => [...m]), home: { x: Math.floor(p.x), y, z: Math.floor(p.z) }, r: 1, wander: false, aggro: 9, robbers: true, lone: w.id, show: members.length, held: true });
    for (const e of pk.ents) e.yaw = p.yaw + Math.PI;
    CAR.loneHalt(T, at, S.t);
    // robbers loot; the dead, wolves and trolls only wreck and scatter
    const thieves = members.every(([m]) => /bandit|merc/.test(m));
    this.halt = { pack: pk, wait: 0, foes: thieves ? 'robbers' : 'attackers', thieves };
    g.sfx?.('alert');
    const who = title ? `${title}: ${countNames(members.map(([id]) => MONSTERS[id].name))} on the road` : 'Robbers step out onto the road';
    const n = (T.guards || 0) + this.escorts.length, word = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || n;
    g.journal(`${who} in front of ${w.name}${n ? `, and ${n === 1 ? 'the one with it draws steel' : `the ${word} with it draw steel`}` : ', and nobody with it to stop them'}. Go to its help, or keep out of it and watch them have it out.`, true);
    g.ui.toast(`${w.name} is stopped on the road!`, 4000);
  }

  // ---------------------------------------------------------------------------------------- the fight without you
  // (the fight itself: WagonBody in game/convoy.js) How it ends for a wagon sent alone: it rolls on, or is looted.
  brawlOver(r, B, quiet, I) {
    const g = this.g, S = g.S, T = this.T, w = this.w, out = T.halt?.leg === 'out', log = [];
    if (r === 'a') log.push(`${quiet ? 'Out of your sight, the' : 'The'} guards of ${w.name} beat off the ${I.foes}${I.beat}.${I.lost}${I.hurt}`);
    else {
      log.push(`${quiet ? 'Out of your sight, the' : 'The'} ${I.foes} ${B.start.a ? `cut down everyone with ${w.name}` : `had ${w.name} to themselves`}.${I.lost}${I.hurt}`);
      this.loot(B.start.a ? 0.6 : 0.75, log, out, I.thieves);
    }
    CAR.loneResume(T, S.t);
    for (const l of log) g.journal(l, true);
    if (!quiet) g.ui.toast(r === 'a' ? `${w.name}'s guards drove the ${I.foes} off.` : I.thieves ? `${w.name} was robbed on the road.` : `${w.name} was overrun on the road.`, 4000);
  }
  // left to them: if they were drawn, the rest of their fight is played out where they stand; if not (stopped in
  // a save made in the middle of it), the dice
  settle() {
    const g = this.g, S = g.S, pk = this.halt?.pack;
    if (this.halt && this.spawned() && pk && g.entities.packs.includes(pk) && pk.ents.length) { this.finishBrawl(); return; }
    const log = [], r = new RNG((S.t | 0) ^ 0x5e77);
    this.halt = null; this.brawl = null;
    if (this.T?.halt) CAR.loneSettle(S, this.w, () => r.float(0, 1), log, S.t);
    if (pk && g.entities.packs.includes(pk)) g.entities.removePack(pk);
    for (const l of log) g.journal(l, true);
  }
  // In a fight near it: its guards (the base class) and escorts fight beside you, as wounded as they are.
  allies() {
    const S = this.g.S, P = this.g.player.body.pos, out = this.guardUnits();
    if (!this.spawned() || Math.hypot(P.x - this.ent.body.pos.x, P.z - this.ent.body.pos.z) > NEAR) return out;
    for (const e of this.escorts) { const c = S.companions[e.compId]; if (c && c.hp > 0 && !e.downed) { const u = unitFromChar(c, 'ally'); u.ent = e; out.push(u); } }
    return out;
  }
  // After any fight near it: guards killed in it are gone; robbers beaten let it roll on; robbers you ran from or
  // lost to loot it.
  afterFight(packs, res, battle) {
    const g = this.g, T = this.T;
    if (!T) return;
    const dead = battle.units.filter((u) => u.wagon === this.w.id && u.hired != null && !u.alive).map((u) => u.hired).sort((a, b) => b - a);
    for (const i of dead) { const ge = this.guards[i]; if (ge) { g.entities.remove(ge); this.guards.splice(i, 1); } T.guards = Math.max(0, (T.guards || 0) - 1); }
    if (dead.length) g.journal(`${dead.length === 1 ? 'One of the guards' : `${dead.length} of the guards`} of ${this.w.name} fell in the fight.`, true);
    // whoever came through it is as hurt as the battle left them
    for (const u of battle.units) if (u.alive && u.ent && u.ent.hpLeft != null) u.ent.hpLeft = u.foeHpK ? u.hp / u.foeHpK : u.hp; // (as it was before the world's difficulty: rpg/difficulty.js)
    if (!this.halt || !packs.includes(this.halt.pack)) return;
    const pk = this.halt.pack, out = T.halt?.leg === 'out';
    this.halt = null; this.brawl = null; this.regroup = 20;
    for (const e of this.escorts) if (e.downed) { e.downed = false; e.state = 'idle'; }
    if (res.state === 'victory') { CAR.loneResume(T, g.S.t); g.journal(`The road is clear. ${this.w.name} rolls on.`, true); return; }
    const log = [];
    CAR.robWagon(g.S, this.w, res.state === 'defeat' ? 0.75 : T.guards > 0 ? 0.35 : 0.6, log, out);
    for (const l of log) g.journal(l, true);
    CAR.loneResume(T, g.S.t);
    if (g.entities.packs.includes(pk)) g.entities.removePack(pk);
  }
  end() { this.gone(); }
}

// A wagon of yours with nothing to do, drawn where it waits at home: at the end of the road into its town, with
// its driver up on the bench and the team in harness, in a line with your other wagons there.
export class ParkedWagon extends WagonBody {
  constructor(g, w) { super(g, w); this.s = 0; this.home = null; }
  pos() { return this.s; }
  update(dt) {
    const g = this.g, S = g.S, w = this.w;
    if (w.trip || !CAR.STOPS[w.at] || g.city || S.abroad || g.tomb) { this.end(); return; }
    if (this.home !== w.at) { const r = homeRoute(w.at); if (!r) return; this.despawn(); this.setRoute(r); this.home = w.at; }
    const q0 = this.at(this.len), spot = `${Math.round(q0.x)},${Math.round(q0.z)}`, k = (g.loneSpots[spot] = (g.loneSpots[spot] ?? -1) + 1);
    this.s = clamp(this.len - 7 * k, 0, this.len);
    const P = g.player.body.pos, p = this.at(this.s);
    if (Math.hypot(P.x - p.x, P.z - p.z) > SHOW) { this.end(); return; }
    if (!g.world.hasChunk(Math.floor(p.x) >> 5, Math.floor(p.z) >> 5)) return;
    if (!this.spawned()) { this.despawn(); this.spawn(this.s); this.ent.blockGrid = (grid) => this.blockGrid(grid); }
    this.place(dt, 0);
    this.pushOut();
  }
  allies() { return []; }
  afterFight() {}
  end() { if (this.ent) this.despawn(); }
}

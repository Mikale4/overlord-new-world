// A fight you only watch: two sides on foot in the world, in real time, with no battle screen. Each one runs at
// the nearest foe still standing, and swings when it is close enough (shoots, from a bow's distance, if it fights
// at range). Whether a blow lands and how much it takes come from the same numbers a battle uses (rpg/combat.js
// units): accuracy against evasion, the weapon's damage cut by armour, a critical now and then. Whoever's hit
// points run out falls. Side 'b' may break and run when two thirds of it are down and it is outnumbered.
//
// Used for the guards of a wagon sent alone and the robbers who step out in front of it (game/lonewagon.js) while
// you are near enough to see and keep out of it. Left mid-way (you walk off), finish() plays the rest out where
// they stand, with nobody to see.
//
// Pure logic: positions are {x, z} objects (an entity's body.pos in the game); how a fighter moves and what a
// swing or a fall looks like are left to the hooks given to step().
import { clamp } from '../core/math.js';

export const REACH = 1.6, SHOT = 7;
const RETARGET = 1.2, APART = 0.9;

// A fighter: a battle unit (unitFromMonster / unitFromChar), its side ('a' or 'b') and where it stands.
export function brawler(u, side, pos, o = {}) {
  const s = u.s, ranged = !!s.ranged;
  return {
    u, side, pos, hp: Math.max(1, u.hp), maxHp: u.maxHp, down: false, fled: false, ranged,
    reach: ranged ? Math.min(SHOT, Math.max(3, s.range || SHOT)) : REACH,
    v: o.v ?? clamp(1.6 + (s.move || 4) * 0.45, 2.5, 5),
    every: clamp(26 / (s.speed || 10), 1.8, 3.5), // seconds between blows
    cd: 0, tgt: null, rt: 0, yaw: 0, moving: false, ...o,
  };
}

export class Brawl {
  constructor(fighters, rng, o = {}) {
    this.f = fighters; this.rng = rng; this.t = 0;
    this.start = { a: this.alive('a').length, b: this.alive('b').length };
    this.canFlee = o.canFlee ?? true; this.broken = false;
    for (const f of fighters) f.cd = 0.3 + rng() * 1.2;
  }
  alive(side) { return this.f.filter((f) => f.side === side && !f.down && !f.fled); }
  result() { if (this.broken || !this.alive('b').length) return 'a'; if (!this.alive('a').length) return 'b'; return null; }
  nearest(f) {
    let best = null, bd = 1e9;
    for (const o of this.f) {
      if (o.side === f.side || o.down || o.fled) continue;
      // a little stickier to whoever it is already on, so they do not all swap foes every step
      const d = Math.hypot(o.pos.x - f.pos.x, o.pos.z - f.pos.z) - (o === f.tgt ? 1 : 0);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  // One step of dt seconds. H: { move(f, vx, vz, dt), swing(f, t, hit, dmg, crit), fall(f, by), flee(f) }.
  // Returns the side that won, or null while it goes on.
  step(dt, H = {}) {
    let r = this.result();
    if (r) return r;
    this.t += dt;
    const A = this.alive('a'), B = this.alive('b');
    if (this.canFlee && this.start.b >= 2 && B.length * 3 <= this.start.b && A.length > B.length) {
      this.broken = true;
      for (const f of B) { f.fled = true; H.flee?.(f); }
      return 'a';
    }
    for (const f of this.f) {
      if (f.down || f.fled) continue;
      f.cd -= dt; f.rt -= dt;
      if (!f.tgt || f.tgt.down || f.tgt.fled || f.rt <= 0) { f.tgt = this.nearest(f); f.rt = RETARGET; }
      const t = f.tgt;
      if (!t) continue;
      const dx = t.pos.x - f.pos.x, dz = t.pos.z - f.pos.z, d = Math.hypot(dx, dz) || 1e-6;
      let vx = 0, vz = 0;
      if (d > f.reach) { vx = dx / d * f.v; vz = dz / d * f.v; }
      else if (f.ranged && d < 2.5) { vx = -dx / d * f.v * 0.6; vz = -dz / d * f.v * 0.6; } // a bowman steps back
      // nobody stands inside anybody else
      for (const o of this.f) {
        if (o === f || o.down || o.fled) continue;
        const ox = f.pos.x - o.pos.x, oz = f.pos.z - o.pos.z, od = Math.hypot(ox, oz);
        if (od < APART && od > 1e-4) { vx += ox / od * 1.6; vz += oz / od * 1.6; }
      }
      f.moving = Math.hypot(vx, vz) > 0.4;
      if (H.move) H.move(f, vx, vz, dt); else { f.pos.x += vx * dt; f.pos.z += vz * dt; }
      f.yaw = Math.atan2(dx, dz);
      if (d <= f.reach + 0.25 && f.cd <= 0) { this.swing(f, t, H); f.cd = f.every * (0.85 + this.rng() * 0.3); }
    }
    return this.result();
  }
  swing(f, t, H) {
    const r = this.rng, s = f.u.s, ts = t.u.s;
    const hit = r() * 100 < clamp((s.acc ?? 70) - (ts.eva ?? 10), 5, 98);
    let dmg = 0, crit = false;
    if (hit) {
      const [a, b] = s.dmg || [2, 4];
      dmg = (a + (b - a) * r() + (s.atkFlat || 0)) * 20 / (20 + Math.max(0, ts.def || 0)) * (1 + (s.atkPct || 0));
      crit = r() * 100 < (s.crit || 0);
      if (crit) dmg *= s.critMult || 1.5;
      dmg = Math.max(1, Math.round(dmg));
      t.hp = Math.max(0, t.hp - dmg);
    }
    H.swing?.(f, t, hit, dmg, crit);
    if (hit && t.hp <= 0) { t.down = true; H.fall?.(t, f); }
  }
  // the rest of it played out at once, where they stand (nobody is there to see); a draw after max seconds goes
  // to whichever side has more standing
  finish(H = {}, max = 600) {
    let r = this.result();
    for (let i = 0; !r && i < max * 4; i++) r = this.step(0.25, { swing: H.swing, fall: H.fall, flee: H.flee });
    if (!r) { r = this.alive('a').length >= this.alive('b').length ? 'a' : 'b'; if (r === 'a') this.broken = true; }
    return r;
  }
}

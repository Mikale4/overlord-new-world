// Walking about Trap Trick's places, as her own game does it (the owner's Trap Trick: godot/scripts/stage.gd, town.gd
// and the Wonder Garden's js/tt/garden.js, ported): where a body may stand and how high, what is in the way, the doors
// that open and shut, and the townsfolk of Thistlewick going about their day. All in her places' own metres (the
// stage is drawn at an offset in this game's world: js/tt/land.js, game/ttland.js); nothing here draws.

export const NPC_R = 0.3;
const TAU = Math.PI * 2;
const wrap = (a) => { a = (a + Math.PI) % TAU; return a < 0 ? a + TAU - Math.PI : a - Math.PI; };
export const lerpAngle = (a, b, k) => a + wrap(b - a) * k;
const clampf = (v, a, b) => (v < a ? a : v > b ? b : v);
export const ease = (x) => x * x * (3 - 2 * x);

// ------------------------------------------------------------------------------------------ the place
export class TTPlace {
  /** name: 'town', 'garden', 'farm' or 'academy'; data: the baked place's data (assets/tt/<name>.json .data) */
  constructor(name, data, extraWalk = []) {
    this.name = name; this.data = data;
    this.kind = name === 'town' ? 'town' : name === 'garden' ? 'garden' : 'stage';
    this.walk = [...(data.walk || []), ...extraWalk];
    this.colliders = data.colliders || [];
    this.blocks = data.blocks || [];
    this.floors = data.floors || [];
    this.ramps = data.ramps || [];
    this.slabs = data.slabs || [];
    this.bound = data.bound || 0;
    this.houses = data.houses || [];
    this.doors = {};
    for (const d of data.doors || []) this.doors[d.id] = { id: d.id, x: d.x, y: d.y, z: d.z, dir: d.dir, leafs: d.leafs, block: d.block, locked: d.locked || '', label: d.label || '', room: d.room || '', stay: !!d.stay, open: d.stay ? 1 : 0, want: !!d.stay, hold: 0 };
    this.people = []; // others in the way (the townsfolk): [{ x, z, sit }]
  }
  // ---------------------------------------------------------------- the floor (stage.gd ground_y)
  /** The floor under a point: the highest within half a metre above its feet; NaN where there is none. */
  groundY(x, y, z) {
    if (!this.floors.length) return 0;
    let best = NaN;
    for (const f of this.floors) {
      if (x < f[0] || z < f[1] || x > f[2] || z > f[3]) continue;
      if (f[4] <= y + 0.5 && (Number.isNaN(best) || f[4] > best)) best = f[4];
    }
    for (const r of this.ramps) {
      if (x < r[0] || z < r[1] || x > r[2] || z > r[3]) continue;
      const v = r[4] + (r[5] - r[4]) * ((z - r[1]) / (r[3] - r[1]));
      if (v <= y + 0.5 && (Number.isNaN(best) || v > best)) best = v;
    }
    return best;
  }
  // ---------------------------------------------------------------- what is in the way
  /** Push a point {x, y, z} out of what is in the way and back into where one may walk (in place); returns it. */
  collide(p, r) {
    if (this.kind === 'town') return this.collideTown(p, r);
    if (this.kind === 'garden') return this.collideGarden(p, r);
    return this.collideStage(p, r);
  }
  keepOut(p, r) { // town.gd _keep_out: the scenery's circles, then the streets
    for (const c of this.colliders) {
      const dx = p.x - c[0], dz = p.z - c[1], d = Math.sqrt(dx * dx + dz * dz), m = c[2] + r;
      if (d < m && d > 1e-5) { p.x = c[0] + dx / d * m; p.z = c[1] + dz / d * m; }
    }
    return this.inWalk(p, r);
  }
  collideTown(p, r) { // town.gd collide: and out of the townsfolk (not those sitting)
    this.keepOut(p, r);
    for (const n of this.people) {
      if (n.sit || n.hidden) continue;
      const dx = p.x - n.x, dz = p.z - n.z, d = Math.sqrt(dx * dx + dz * dz), m = NPC_R + r;
      if (d < m && d > 1e-5) { p.x = n.x + dx / d * m; p.z = n.z + dz / d * m; }
    }
    return this.inWalk(p, r);
  }
  collideGarden(p, r) { // js/tt/garden.js collide: the circles, and the fence round the garden
    for (const c of this.colliders) {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r;
      if (d < m && d > 1e-5) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; }
    }
    const d = Math.hypot(p.x, p.z);
    if (this.bound && d > this.bound) { p.x *= this.bound / d; p.z *= this.bound / d; }
    return p;
  }
  // stage.gd collide: the circles (some only between two heights), the blocks, shut doors, the walks, the floors
  collideStage(p, r) {
    for (const c of this.colliders) {
      if (c.length > 3 && (p.y + 0.3 > c[4] || p.y + 1.4 < c[3])) continue;
      const dx = p.x - c[0], dz = p.z - c[1], m = c[2] + r;
      if (Math.abs(dx) > m || Math.abs(dz) > m) continue;
      const d = Math.sqrt(dx * dx + dz * dz);
      if (d < m && d > 1e-5) { p.x = c[0] + dx / d * m; p.z = c[1] + dz / d * m; }
    }
    for (const b of this.blocks) this.out(p, b, r);
    for (const k in this.doors) { const d = this.doors[k]; if (d.open < 0.5 && d.block) this.out(p, d.block, r); }
    if (this.walk.length) this.inWalk(p, r);
    return p;
  }
  blocked(b, y) { return b.length < 6 || (b[4] < y + 1.4 && b[5] > y + 0.3); }
  out(p, b, r) { // stage.gd _out: out of a box the shortest way
    const x0 = b[0] - r, z0 = b[1] - r, x1 = b[2] + r, z1 = b[3] + r;
    if (p.x <= x0 || p.x >= x1 || p.z <= z0 || p.z >= z1 || !this.blocked(b, p.y)) return p;
    const l = p.x - x0, rr = x1 - p.x, n = p.z - z0, s = z1 - p.z, m = Math.min(l, rr, n, s);
    if (m === l) p.x = x0; else if (m === rr) p.x = x1; else if (m === n) p.z = z0; else p.z = z1;
    return p;
  }
  inWalk(p, r) { // the walks are rectangles that overlap at the joins: stay inside one of them
    if (!this.walk.length) return p;
    let bx = p.x, bz = p.z, bd = Infinity;
    for (const w of this.walk) {
      const x0 = w[0] + r, z0 = w[1] + r, x1 = w[2] - r, z1 = w[3] - r;
      if (p.x >= x0 && p.x <= x1 && p.z >= z0 && p.z <= z1) return p;
      const qx = clampf(p.x, x0, x1), qz = clampf(p.z, z0, z1), d = (qx - p.x) ** 2 + (qz - p.z) ** 2;
      if (d < bd) { bd = d; bx = qx; bz = qz; }
    }
    p.x = bx; p.z = bz;
    return p;
  }
  inside(x, z, r = 0) { return !this.walk.length || this.walk.some((w) => x >= w[0] + r && x <= w[2] - r && z >= w[1] + r && z <= w[3] - r); }
  // ---------------------------------------------------------------- moving a body: one step, as her game does it
  /**
   * After a body has moved (game/physics.js moveBody, through the world's `after`): kept out of what is in the way
   * and on a floor. p: where it is now, prev: where it was, onGround: it stood on something before the step.
   * Returns { x, y, z, ground } (ground: it stands on a floor now; NaN y: no change to its height).
   */
  step(p, prev, onGround, vy, r = NPC_R) {
    const q = this.collide({ x: p.x, y: p.y, z: p.z }, r);
    if (!this.floors.length) return { x: q.x, y: NaN, z: q.z, ground: false };
    let y = this.groundY(q.x, q.y, q.z);
    if (Number.isNaN(y)) { // stepped off the floors: back to where it was
      q.x = prev.x; q.z = prev.z;
      y = this.groundY(q.x, Math.max(q.y, prev.y), q.z);
      if (Number.isNaN(y)) return { x: q.x, y: NaN, z: q.z, ground: false };
    }
    if (q.y <= y + 1e-3 || (onGround && vy <= 0 && q.y - y < 0.9)) return { x: q.x, y, z: q.z, ground: true };
    return { x: q.x, y: NaN, z: q.z, ground: false };
  }
  // ---------------------------------------------------------------- the camera (stage.gd solid)
  /** Is a point inside something the camera should not be in? (walls, ceilings, shut doors, the town's houses) */
  solid(x, y, z) {
    if (y < 0.1) return true;
    for (const b of this.blocks) {
      if (b.length < 6 || b[5] - b[4] < 1.2) continue;
      if (x > b[0] - 0.1 && x < b[2] + 0.1 && z > b[1] - 0.1 && z < b[3] + 0.1 && y > b[4] && y < b[5]) return true;
    }
    for (const b of this.slabs) if (x > b[0] && x < b[2] && z > b[1] && z < b[3] && y > b[4] - 0.12 && y < b[5] + 0.12) return true;
    for (const k in this.doors) {
      const d = this.doors[k], b = d.block;
      if (b && d.open < 0.4 && x > b[0] - 0.1 && x < b[2] + 0.1 && z > b[1] - 0.1 && z < b[3] + 0.1 && y > b[4] && y < b[5]) return true;
    }
    // the town's houses: [cx, cz, turn, width, depth, height to the eaves]
    for (const h of this.houses) {
      const dx = x - h[0], dz = z - h[1], c = Math.cos(-h[2]), s = Math.sin(-h[2]);
      const lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx) < h[3] / 2 && Math.abs(lz) < h[4] / 2 && y < h[5] + 1.5) return true;
    }
    return false;
  }
  // ---------------------------------------------------------------- doors (stage.gd)
  nearDoor(x, y, z, r = 1.35) {
    let best = null, bd = r;
    for (const k in this.doors) {
      const d = this.doors[k];
      if (Math.abs(d.y - y) > 1.0) continue;
      const l = Math.hypot(x - d.x, z - d.z);
      if (l < bd) { bd = l; best = d; }
    }
    return best;
  }
  updateDoors(dt) {
    for (const k in this.doors) {
      const d = this.doors[k];
      if (d.hold > 0) d.hold -= dt;
      const goal = d.want || d.hold > 0 ? 1 : 0, was = d.open;
      if (Math.abs(d.open - goal) < 1e-3) continue;
      d.open = goal > d.open ? Math.min(goal, d.open + dt * 2.2) : Math.max(goal, d.open - dt * 2.2);
      d.moved = was !== d.open;
    }
  }
  /** Someone walks up to a door that isn't locked: it opens for them, and shuts again a while after. */
  nudgeDoors(x, y, z) {
    for (const k in this.doors) {
      const d = this.doors[k];
      if (d.locked || d.want) continue;
      if (Math.abs(d.y - y) < 1.2 && Math.hypot(x - d.x, z - d.z) < 1.6) d.hold = Math.max(d.hold, 1.6);
    }
  }
}

// ------------------------------------------------------------------------------------------ the townsfolk
// town.gd _people/_npc/_apart: each of the townsfolk in the bake (data.npcs: their look, their job, where they stand or
// the way they walk, their lines) as plain state; game/ttfolk.js draws them and poses them from this.
export class TTFolk {
  constructor(place, specs, seed = 1) {
    this.place = place;
    let s = seed >>> 0 || 1;
    this.rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    this.list = specs.map((spec, i) => {
      const n = { i, spec, job: spec.job, x: 0, z: 0, yaw: 0, at: 0, wait: 0, phase: this.rnd() * TAU, t: this.rnd() * 10, moving: 0,
        line: 0, attend: 0, glance: 0, gap: 2 + this.rnd() * 12, callT: 4 + this.rnd() * 8, stuck: 0, lastX: 0, lastZ: 0, said: null, saidT: 0, hidden: false, kid: !!spec.look?.kid };
      if (spec.at) { n.x = spec.at[0]; n.z = spec.at[1]; n.yaw = spec.at[2]; }
      else if (spec.route) {
        const r0 = spec.route[0]; n.x = r0[0]; n.z = r0[1];
        if (spec.route.length > 1) { const r1 = spec.route[1]; n.yaw = Math.atan2(r1[0] - r0[0], r1[1] - r0[1]); }
        n.at = 1;
      }
      n.homeYaw = n.yaw;
      n.sit = n.job === 'sit';
      return n;
    });
    place.people = this.list;
  }
  /** Who is near enough to talk to (2.4 m, her game's reach), nearest first. */
  near(x, z, reach = 2.4) {
    let best = null, bd = reach;
    for (const n of this.list) { if (n.hidden) continue; const d = Math.hypot(x - n.x, z - n.z); if (d < bd) { bd = d; best = n; } }
    return best;
  }
  /** Talked to: they turn to you and say the next of their lines. */
  talk(n) {
    const lines = n.spec.lines;
    this.say(n, lines[n.line % lines.length]);
    n.line++;
    n.attend = n.saidT + 1.5;
    if (n.spec.route) n.wait = Math.max(n.wait, n.attend);
    return n.said;
  }
  say(n, text) { n.said = text; n.saidT = 4 + text.length * 0.03; n.saidNew = true; }
  /** A step of everyone's day. her: where you are; night: the town is abed (only the watch is out). */
  update(dt, her, night = false) {
    for (const n of this.list) {
      n.hidden = night && n.job !== 'patrol';
      if (n.hidden) { n.said = null; continue; }
      this.one(n, dt, her);
    }
    this.apart(dt);
  }
  one(n, dt, her) {
    n.t += dt;
    const spec = n.spec, job = n.job, run = job === 'run';
    const tx = her.x - n.x, tz = her.z - n.z, near = Math.hypot(tx, tz);
    n.moving = 0;
    if (spec.route) {
      const route = spec.route;
      if (n.wait > 0) n.wait -= dt;
      else {
        const tg = route[n.at];
        let dx = tg[0] - n.x, dz = tg[1] - n.z;
        const dl = Math.hypot(dx, dz);
        let speed = run ? 2.6 : job === 'sweep' ? 0.55 : spec.slow || job === 'carry' ? 0.95 : 1.25;
        const ax = Math.sin(n.yaw), az = Math.cos(n.yaw);
        const blocked = near < 0.95 && (tx * ax + tz * az) / (near || 1) > 0.5; // you are in the way: they wait
        if (dl < 0.25) { n.wait = tg[2]; n.at = (n.at + 1) % route.length; n.stuck = 0; }
        else if (!blocked) {
          let want = Math.atan2(dx, dz);
          // others in the way: pass on the right, or hang back until there's room
          const fx = dx / dl, fz = dz / dl;
          let swerve = 0, slow = 1;
          for (const o of this.list) {
            if (o === n || o.hidden) continue;
            const ox = o.x - n.x, oz = o.z - n.z, ol = Math.hypot(ox, oz);
            if (ol > 1.5 || ol < 1e-3 || dl < ol - 0.4) continue;
            const off = ox * fz - oz * fx;
            if (ox * fx + oz * fz < 0 || Math.abs(off) > 0.66) continue;
            const k = clampf(1 - (ol - 0.5) / 1, 0, 1);
            swerve += (off >= -0.04 ? -1 : 1) * k * 1.15;
            if (ol < 0.75) slow = Math.min(slow, 0.5);
          }
          // and you, if you are about to walk into them
          { const ol = near; if (ol < 1.9 && ol > 1e-3) { const off = tx * fz - tz * fx; if (tx * fx + tz * fz >= 0 && Math.abs(off) <= 0.8) swerve += (off >= -0.04 ? -1 : 1) * clampf(1 - (ol - 0.5) / 1.4, 0, 1) * 1.3; } }
          want += -clampf(swerve, -1.2, 1.2);
          speed *= slow;
          n.yaw = lerpAngle(n.yaw, want, 1 - Math.exp(-(run ? 9 : 6) * dt));
          let ddx = dx, ddz = dz;
          if (swerve !== 0) { ddx = Math.sin(want) * dl; ddz = Math.cos(want) * dl; }
          const step = Math.min(speed * dt, dl);
          let mx = Math.sin(n.yaw) + ddx / dl, mz = Math.cos(n.yaw) + ddz / dl; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
          n.x += mx * step; n.z += mz * step;
          this.place.keepOut(n, 0.25);
          n.moving = speed;
          n.phase += step / (n.kid ? 0.55 : 0.75) * Math.PI;
          // stuck against something for a while: on to the next point
          n.stuck += dt;
          if (n.stuck > 2) { if (Math.hypot(n.x - n.lastX, n.z - n.lastZ) < 0.15) n.at = (n.at + 1) % route.length; n.lastX = n.x; n.lastZ = n.z; n.stuck = 0; }
        }
      }
    }
    // whom they mind: their own business. Spoken to, they give you their attention, and a moment more when you're done;
    // otherwise a passing glance now and then, if you happen to be close by and before them
    const busy = ['knead', 'hammer', 'chop', 'fold', 'strum', 'read', 'sit'].includes(job);
    let look = 0;
    const bearing = wrap(Math.atan2(tx, tz) - n.yaw);
    if (n.attend > 0) {
      n.attend -= dt;
      if (near > 4) n.attend = Math.min(n.attend, 0.6); // you have walked off
      if (!['sit', 'hammer', 'chop'].includes(job) && n.moving === 0) {
        const turn = !busy || Math.abs(bearing) > 1 ? bearing : 0;
        if (turn) n.yaw = lerpAngle(n.yaw, n.yaw + turn, 1 - Math.exp(-3.5 * dt));
      }
      look = clampf(bearing, -1.15, 1.15);
      n.glance = -2 - this.rnd() * 4;
    } else {
      n.glance -= dt;
      if (n.glance > 0) look = clampf(bearing, -0.75, 0.75);
      else if (n.glance < -n.gap) { n.gap = 7 + this.rnd() * 14; n.glance = near < 2.6 && Math.abs(bearing) < 1.2 && !busy ? 0.6 + this.rnd() * 0.6 : 0; }
      if (!spec.route && job !== 'sit') n.yaw = lerpAngle(n.yaw, n.homeYaw, 1 - Math.exp(-2.5 * dt)); // back to the work
    }
    n.look = look; n.heed = n.attend > 0;
    // sellers call out their wares when you're about
    if (spec.call) {
      n.callT -= dt;
      if (n.callT <= 0) { n.callT = 9 + this.rnd() * 8; if (near < 16) this.say(n, spec.lines[Math.floor(this.rnd() * spec.lines.length)]); }
    }
    if (n.said) { n.saidT -= dt; if (n.saidT <= 0) n.said = null; }
  }
  // town.gd _apart: two never stand inside each other (those walking give way; those at work stay put)
  apart(dt) {
    const L = this.list;
    for (let i = 0; i < L.length; i++) {
      const a = L[i]; if (a.hidden) continue;
      for (let j = i + 1; j < L.length; j++) {
        const b = L[j]; if (b.hidden) continue;
        let dx = b.x - a.x, dz = b.z - a.z;
        if (Math.abs(dx) > 0.7 || Math.abs(dz) > 0.7) continue;
        let d = Math.sqrt(dx * dx + dz * dz);
        const need = a.kid && b.kid ? 0.5 : 0.64;
        if (d >= need) continue;
        const fa = !a.spec.route, fb = !b.spec.route;
        if (fa && fb) continue;
        if (d < 1e-3) { dx = 0.01; d = 0.01; }
        const push = (need - d) * (1 - Math.exp(-18 * dt)), ka = fa ? 0 : fb ? 1 : 0.5;
        if (!fa) { a.x -= dx / d * push * ka; a.z -= dz / d * push * ka; this.place.keepOut(a, 0.25); }
        if (!fb) { b.x += dx / d * push * (1 - ka); b.z += dz / d * push * (1 - ka); this.place.keepOut(b, 0.25); }
      }
    }
  }
}

// ------------------------------------------------------------------------------------------ the hens
// town.gd / stage.gd _hen: they peck about, wander a little, and scatter if you come close. The farm's are in their run
// (o.pen: they scatter only inside it) and come running for grain scattered for them (feed).
export class TTHens {
  constructor(place, list, home, o = {}) {
    this.place = place;
    let s = o.seed >>> 0 || 5;
    this.rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    this.home = home; // [x0, z0, x1, z1]: where they wander
    this.flee = o.flee || 1.6; this.pen = !!o.pen;
    this.list = list.map(([x, z, yaw]) => ({ x, z, yaw, tx: x, tz: z, wait: this.rnd() * 3, peck: this.rnd(), y: 0, pitch: 0, feed: 0 }));
  }
  /** Grain scattered at (x, z): each hen runs to a few grains of it and pecks for a while. */
  feed(x, z) {
    const n = this.list.length;
    this.list.forEach((h, i) => { const a = i * Math.PI * 2 / n; h.gx = x + Math.sin(a) * (0.25 + (i % 3) * 0.14); h.gz = z + Math.cos(a) * (0.25 + (i % 2) * 0.2); h.feed = 9; });
  }
  update(dt, her, t) {
    const [x0, z0, x1, z1] = this.home;
    for (const h of this.list) {
      const dx = h.x - her.x, dz = h.z - her.z, dh = Math.hypot(dx, dz);
      if (h.feed > 0) { h.feed -= dt; h.tx = h.gx; h.tz = h.gz; }
      else if (dh < this.flee) {
        const k = (this.pen ? 2 : 2.5) / (dh || 1);
        const q = this.pen ? { x: clampf(h.x + dx * k, x0 - 0.2, x1 + 0.1), z: clampf(h.z + dz * k, z0, z1) } : this.place.keepOut({ x: h.x + dx * k, z: h.z + dz * k }, 0.15);
        h.tx = q.x; h.tz = q.z; h.wait = 0;
      }
      const ex = h.tx - h.x, ez = h.tz - h.z, el = Math.hypot(ex, ez);
      if (el > 0.08) {
        const fast = dh < (this.pen ? 2 : 2.4) || h.feed > 0;
        h.yaw = lerpAngle(h.yaw, Math.atan2(ex, ez), 1 - Math.exp(-8 * dt));
        const step = Math.min((fast ? 2.2 : 0.5) * dt, el);
        h.x += Math.sin(h.yaw) * step; h.z += Math.cos(h.yaw) * step;
        h.y = Math.abs(Math.sin(t * 18)) * 0.03; h.pitch = 0;
      } else {
        h.wait -= dt; h.peck += dt; h.y = 0;
        h.pitch = h.peck % (h.feed > 0 ? 0.6 : 1.3) > (h.feed > 0 ? 0.3 : 0.9) ? 0.5 : 0;
        if (h.wait <= 0 && h.feed <= 0) {
          h.wait = 1.5 + this.rnd() * 4;
          h.tx = clampf(h.x + (this.rnd() * 3 - 1.5), x0, x1); h.tz = clampf(h.z + (this.rnd() * (this.pen ? 2.4 : 3) - (this.pen ? 1.2 : 1.5)), z0, z1);
        }
      }
    }
  }
}

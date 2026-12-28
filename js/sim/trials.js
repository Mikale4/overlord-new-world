// The mentors' tests that are not a duel (docs/CLASS_PLAN.md; #372): the rules of the six that run in real time. No
// screen in here (ui/mentortests.js draws them and passes on what you do), so tests/trials.test.mjs can play them.
// Each: new X(tier, rng); step(dt) moves it on; over: null, or { pass, how } once it has ended. tier 0 is a base job's
// (made easy), 1 an advancement's; 2 is harder still, and no mentor asks for it now (an awakening's last test is a duel). Time in seconds; ev: what just happened, for the screen to show.
import { clamp } from '../core/math.js';

const pickOf = (rng, a) => a[Math.floor(rng.next() * a.length)];
class Trial {
  constructor(tier, rng) { this.tier = tier; this.rng = rng; this.t = 0; this.ev = []; this.over = null; }
  end(pass, how) { if (!this.over) { this.over = { pass, how }; this.ev.push({ k: 'over', pass }); } }
  drain() { const e = this.ev; this.ev = []; return e; }
}

// ---------------- Hold the line ----------------
// Lanes that run down to the line you stand on. What comes down a lane is stopped if you are standing in it. The heavy
// ones are only knocked back the first time; arrows are quick. A shove throws back whoever is in your lane and beside it.
export class Hold extends Trial {
  constructor(tier, rng) {
    super(tier, rng);
    this.lanes = [3, 4, 5][tier]; this.time = [30, 42, 55][tier]; this.allow = [4, 5, 7][tier];
    this.at = (this.lanes - 1) / 2; this.want = Math.round(this.at); this.foes = []; this.through = 0; this.stopped = 0; this.cd = 0; this.shoveT = [7, 8, 8][tier];
    this.next = 0.8; this.lastAt = 0; this.lastLane = this.want; this.id = 0; this.run = [2.7, 2.35, 2.1][tier];
  }
  move(lane) { this.want = clamp(Math.round(lane), 0, this.lanes - 1); }
  shove() {
    if (this.cd > 0 || this.over) return false;
    this.cd = this.shoveT;
    for (const f of this.foes) if (f.kind !== 'arrow' && Math.abs(f.lane - this.at) < 1.4 && f.d < 0.55) { f.d = Math.min(1, f.d + 0.55); f.hit = 0.4; }
    this.ev.push({ k: 'shove', lane: this.at });
    return true;
  }
  spawn() {
    const { rng } = this, p = this.t / this.time, lane = rng.chance(0.24) ? this.lastLane : rng.int(0, this.lanes - 1);
    const kind = this.t > 7 && rng.chance([0.12, 0.18, 0.2][this.tier]) ? 'heavy' : this.t > 10 && rng.chance([0, 0.1, 0.14][this.tier]) ? 'arrow' : 'foe';
    const take = kind === 'arrow' ? 1.05 : kind === 'heavy' ? this.run * 1.35 : this.run * rng.float(0.9, 1.1);
    // no two arrive so close together that nobody could stand in front of both
    let when = Math.max(this.t + take, this.lastAt + [0.7, 0.62, 0.58][this.tier] + 0.15 * Math.abs(lane - this.lastLane));
    const d = 1 + (when - this.t - take) / take;
    this.foes.push({ id: this.id++, lane, kind, d, v: 1 / take, hp: kind === 'heavy' ? 2 : 1 });
    this.lastAt = when; this.lastLane = lane;
    this.next = this.t + ([1.5, 1.22, 1.08][this.tier] - [0.45, 0.36, 0.34][this.tier] * p) * rng.float(0.8, 1.2);
  }
  step(dt) {
    if (this.over) return;
    this.t += dt; this.cd = Math.max(0, this.cd - dt);
    this.at += clamp(this.want - this.at, -dt * 9, dt * 9);
    if (this.t >= this.next && this.t < this.time - 1.5) this.spawn();
    for (const f of this.foes) {
      if (f.gone != null) { f.gone += dt; continue; }
      if (f.hit > 0) { f.hit -= dt; continue; }
      f.d -= f.v * dt;
      if (f.d > 0) continue;
      if (Math.abs(f.lane - this.at) < 0.55) {
        if (--f.hp > 0) { f.d = 0.3; f.hit = 0.25; f.v *= 1.15; this.lastAt = Math.max(this.lastAt, this.t + 0.25 + 0.3 / f.v); this.ev.push({ k: 'block', lane: f.lane, heavy: true, id: f.id }); } else { f.gone = 0; f.out = 'stopped'; this.stopped++; this.ev.push({ k: 'block', lane: f.lane, id: f.id, arrow: f.kind === 'arrow' }); }
      } else { f.gone = 0; f.out = 'through'; this.through++; this.ev.push({ k: 'through', lane: f.lane, id: f.id }); if (this.through > this.allow) return this.end(false, `${this.through} got past you; ${this.allow} was the most.`); }
    }
    this.foes = this.foes.filter((f) => !(f.gone > 0.9));
    if (this.t >= this.time) this.end(true, `You held. ${this.stopped} stopped, ${this.through} got past.`);
  }
}

// ---------------- Hit the marks ----------------
// Sent up in an arc on a plane in front of you (x -1..1, y 0..1.3). A shot lands the moment it is fired, where it is
// aimed (the owner: "it's a hit scan. Boom. The moment I click on the target, boom."). White birds are not marks. Each
// shot costs one of your quiver.
export class Marks extends Trial {
  constructor(tier, rng) {
    super(tier, rng);
    this.total = [12, 16, 20][tier]; this.need = [5, 8, 12][tier]; this.ammo = [20, 26, 30][tier];
    this.list = []; this.last = -1; this.sent = 0; this.hits = 0; this.points = 0; this.next = 1; this.id = 0; this.r = [0.18, 0.16, 0.14][tier];
  }
  posAt(m, t) { const s = t - m.t0; return { x: m.x0 + m.vx * s + (m.weave ? Math.sin(s * 3.4 + m.weave) * 0.12 : 0), y: m.y0 + m.vy * s - 0.5 * m.g * s * s }; }
  send(bird) {
    const { rng } = this, side = rng.chance(0.5) ? -1 : 1, slow = [0.7, 0.75, 0.85][this.tier], long = [3.1, 2.9, 2.6][this.tier] * rng.float(0.92, 1.1), peak = rng.float(0.75, 1.12);
    const g = 8 * peak / (long * long), x0 = side * rng.float(0.25, 0.95), to = -side * rng.float(0, 0.75);
    this.list.push(bird ? { id: this.id++, kind: 'bird', t0: this.t, x0: side * 1.25, vx: -side * 0.75 * slow, y0: rng.float(0.5, 0.95), vy: 0.05, g: 0, life: 4.4, weave: 0 }
      : { id: this.id++, kind: this.tier && rng.chance(0.16) ? 'gold' : 'mark', t0: this.t, x0, vx: (to - x0) / long, y0: 0, vy: 4 * peak / long, g, life: long, weave: this.tier === 2 && rng.chance(0.35) ? rng.float(0.1, 6) : 0 });
  }
  // slack: how much wider than the mark still counts (a finger covers what it points at)
  shoot(x, y, slack = 0.03) {
    if (this.over || this.ammo <= 0 || this.t - this.last < 0.12) return false;
    this.ammo--; this.last = this.t; this.ev.push({ k: 'shot', x, y });
    let best = null, bd = 9; // (a mark, if one is there; a bird only if there is none, and only if it is squarely hit)
    for (const m of this.list) if (!m.dead) { const p = this.posAt(m, this.t), d = Math.hypot(p.x - x, p.y - y), bird = m.kind === 'bird', k = d + (bird ? 1 : 0); if (d < (bird ? this.r * 0.8 : this.r + slack) && k < bd) { bd = k; best = m; } }
    if (!best) this.ev.push({ k: 'miss', x, y });
    else {
      best.dead = this.t; const p = this.posAt(best, this.t), at = { x: p.x, y: p.y, id: best.id };
      if (best.kind === 'bird') { this.hits = Math.max(0, this.hits - 1); this.ev.push({ k: 'bird', ...at }); } else { this.hits += best.kind === 'gold' ? 2 : 1; this.ev.push({ k: 'hit', ...at, gold: best.kind === 'gold' }); }
    }
    return true;
  }
  step(dt) {
    if (this.over) return;
    this.t += dt;
    if (this.sent < this.total && this.t >= this.next) {
      this.sent++; this.send();
      if (this.tier && this.sent > 3 && this.rng.chance([0, 0.18, 0.3][this.tier])) this.send(true);
      const two = this.sent < this.total && this.sent > 4 && this.rng.chance([0.1, 0.2, 0.3][this.tier]);
      this.next = this.t + (two ? 0.6 : [2.1, 1.95, 1.75][this.tier] * this.rng.float(0.85, 1.15));
    }
    this.list = this.list.filter((m) => (m.dead ? this.t - m.dead < 0.8 : this.t - m.t0 < m.life));
    const left = this.list.filter((m) => !m.dead && m.kind !== 'bird').length, how = `You hit ${this.hits}; the mark is ${this.need}.`;
    if ((this.sent >= this.total && !left) || this.ammo <= 0) this.end(this.hits >= this.need, how);
  }
}

// ---------------- Keep time ----------------
// Notes come down to a line, each in its lane, on the beat of a tune made for the day. Close to the beat is worth more.
const SCALE = [0, 2, 4, 7, 9, 12, 14];
export class Rhythm extends Trial {
  constructor(tier, rng, bpm) {
    super(tier, rng);
    this.lanes = [3, 3, 4][tier]; this.bpm = bpm || [92, 108, 122][tier]; this.beat = 60 / this.bpm; this.bars = [9, 13, 18][tier]; this.need = [0.5, 0.62, 0.7][tier]; this.lead = 1.7;
    this.win = [[0.1, 0.2], [0.085, 0.17], [0.075, 0.15]][tier]; this.score = 0; this.combo = 0; this.best = 0; this.notes = this.tune(); this.extra = 0;
  }
  tune() {
    // a phrase of two bars, its answer, the first again, and a turn; the rhythm of each from a few that people can clap
    const { rng, beat, tier } = this, P = [[[0, 1, 2, 3], [0, 2, 3], [0, 1, 2]], [[0, 1, 1.5, 2, 3], [0, 0.5, 1, 2, 3], [0, 1, 2, 2.5, 3], [0, 1, 2, 3]], [[0, 0.5, 1, 1.5, 2, 3], [0, 0.75, 1.5, 2, 3], [0, 1, 1.5, 2, 2.5, 3], [0, 0.5, 1, 2, 2.5, 3]]][tier];
    const out = [], A = [], mk = () => { let l = rng.int(0, this.lanes - 1); return pickOf(rng, P).map((b) => { l = clamp(l + rng.int(-1, 1), 0, this.lanes - 1); return [b, l, SCALE[clamp(l * 2 + rng.int(0, 1), 0, 6)]]; }); };
    for (let k = 0; k < 4; k++) A.push(mk());
    for (let bar = 0; bar < this.bars; bar++) { const last = bar === this.bars - 1, ph = last ? [[0, 1, 0]] : A[[0, 1, 0, 2, 0, 1, 3, 2][bar % 8]]; for (const [b, lane, note] of ph) out.push({ t: this.lead + (bar * 4 + b) * beat, lane, note, hit: null }); }
    return out;
  }
  press(lane) {
    if (this.over) return null;
    let n = null, d = this.win[1];
    for (const q of this.notes) if (q.hit == null && q.lane === lane && Math.abs(q.t - this.t) <= d) { d = Math.abs(q.t - this.t); n = q; }
    if (!n) { this.extra++; this.combo = 0; this.ev.push({ k: 'off', lane }); return null; }
    n.hit = d <= this.win[0] ? 1 : 0.6; this.score += n.hit; this.combo++; this.best = Math.max(this.best, this.combo);
    this.ev.push({ k: 'note', lane, good: n.hit, note: n.note });
    return n.hit;
  }
  get part() { return Math.max(0, this.score - this.extra * 0.15) / this.notes.length; }
  step(dt) {
    if (this.over) return;
    this.t += dt;
    for (const q of this.notes) if (q.hit == null && this.t > q.t + this.win[1]) { q.hit = 0; this.combo = 0; this.ev.push({ k: 'missed', lane: q.lane }); }
    if (this.t > this.notes[this.notes.length - 1].t + 0.9) { const p = Math.round(this.part * 100); this.end(this.part >= this.need, `In time for ${p}% of it; the mark is ${Math.round(this.need * 100)}%.`); }
  }
}

// ---------------- Keep them alive ----------------
// The hurt, each getting worse by what is the matter with them. Pick what you need, then the one who needs it. The
// wrong thing helps nobody and costs you the time. The healing light mends anyone, and takes a while to come back.
export const AILS = { bleed: { tool: 'bandage', name: 'Bleeding', rate: 7 }, poison: { tool: 'antidote', name: 'Poisoned', rate: 4.4, grows: 0.5 }, burn: { tool: 'water', name: 'Burned', rate: 5.8 } };
export const TOOLS = { bandage: 'Bandage', antidote: 'Antidote', water: 'Cool water', light: 'Healing light' };
export class Heal extends Trial {
  constructor(tier, rng) {
    super(tier, rng);
    const n = [3, 4, 6][tier];
    this.time = [32, 44, 56][tier]; this.allow = [1, 1, 1][tier]; this.lightCd = [3.4, 4, 4.8][tier]; this.cd = 0; this.busy = 0; this.next = [3, 2.4, 2][tier];
    this.sick = Array.from({ length: n }, (_, i) => ({ i, hp: 100 - rng.int(0, 20 + tier * 12), ails: {}, dead: false }));
    this.sick.slice(0, tier + 1).forEach((p) => this.ail(p));
  }
  ail(p) { const free = Object.keys(AILS).filter((k) => !p.ails[k]); if (!free.length) return; const k = pickOf(this.rng, free); p.ails[k] = 0.001; this.ev.push({ k: 'ail', i: p.i, a: k }); }
  use(tool, i) {
    const p = this.sick[i];
    if (this.over || this.busy > 0 || !p || p.dead || (tool === 'light' && this.cd > 0)) return false;
    if (tool === 'light') { this.cd = this.lightCd; this.busy = 0.35; p.hp = Math.min(100, p.hp + 42); this.ev.push({ k: 'light', i }); return true; }
    const a = Object.keys(AILS).find((k) => AILS[k].tool === tool && p.ails[k]);
    this.busy = a ? 0.45 : 1.1;
    if (a) { delete p.ails[a]; p.hp = Math.min(100, p.hp + 6); }
    this.ev.push({ k: a ? 'cured' : 'wrong', i, tool });
    return !!a;
  }
  step(dt) {
    if (this.over) return;
    this.t += dt; this.cd = Math.max(0, this.cd - dt); this.busy = Math.max(0, this.busy - dt);
    if (this.t >= this.next && this.t < this.time - 4) {
      const L = this.sick.filter((p) => !p.dead && Object.keys(p.ails).length < 2).sort((a, b) => Object.keys(a.ails).length - Object.keys(b.ails).length);
      if (L.length) this.ail(L[this.rng.int(0, Math.min(1, L.length - 1))]);
      this.next = this.t + ([2.6, 1.7, 1.18][this.tier] - 0.5 * (this.t / this.time)) * this.rng.float(0.8, 1.2);
    }
    for (const p of this.sick) {
      if (p.dead) continue;
      for (const [k, s] of Object.entries(p.ails)) { p.hp -= dt * [1, 1.15, 1.42][this.tier] * (AILS[k].rate + (AILS[k].grows || 0) * s); p.ails[k] = s + dt; }
      if (p.hp <= 0) { p.hp = 0; p.dead = true; p.ails = {}; this.ev.push({ k: 'lost', i: p.i }); if (this.lost > this.allow) return this.end(false, `${this.lost} lost; ${this.allow || 'none'} was the most.`); }
    }
    if (this.t >= this.time) this.end(true, this.lost ? `Help came. ${this.sick.length - this.lost} of ${this.sick.length} lived.` : 'Help came. All of them lived.');
  }
  get lost() { return this.sick.filter((p) => p.dead).length; }
}

// ---------------- Unseen ----------------
// A place seen from above, in squares: # wall, . floor, g somewhere to hide, S the way in and out, * what you came for.
// Guards walk their rounds (a list of corners); their eyes reach a few squares ahead. In hiding you are not seen unless
// they all but step on you. Being seen for a moment is a doubt; for longer it is an alarm, and you begin again at the door.
export const HOUSES = [
  [{ m: ['###########', '#g...*...g#', '#.###.###.#', '#....g....#', '#.##...##.#', '#g...g...g#', '#.###.###.#', '#....S....#', '###########'], g: [[[1, 3], [9, 3], [9, 5], [1, 5]]] },
    { m: ['###########', '#*...g...g#', '#..##.##..#', '#g.#...#..#', '#....g....#', '#..#...#.g#', '#..##.##..#', '#g...S....#', '###########'], g: [[[1, 4], [9, 4]], { at: [4, 1], look: [[-1, 0], [1, 0], [0, 1]] }] }],
  [{ m: ['#############', '#*..g...#..g#', '#..##.#.#.#.#', '#g..#.#...#.#', '#...g.#g#...#', '#.#.#...#.#.#', '#.#...g...#g#', '#g..#.#.#...#', '#.....S.....#', '#############'], g: [[[1, 4], [3, 4], [3, 1], [1, 1]], [[5, 6], [9, 6], [9, 3], [7, 3], [7, 6]], { at: [2, 7], look: [[1, 0], [0, -1]] }] },
    { m: ['#############', '#g....*....g#', '#.###.#.###.#', '#...#...#...#', '#g#...g...#g#', '#.#.##.##.#.#', '#.....g.....#', '#g##.###.##g#', '#.....S.....#', '#############'], g: [[[1, 6], [11, 6]], [[3, 4], [9, 4], [9, 6], [3, 6]], { at: [4, 1], look: [[1, 0], [-1, 0]] }] }],
  [{ m: ['###############', '#*..g....#...g#', '#..##.##.#.#..#', '#g.#...g...#..#', '#....#.##.....#', '#.##.#....#.#g#', '#g.....#g.....#', '#..#.#.##.##..#', '#..#g......#..#', '#g.....S.....g#', '###############'], g: [[[1, 4], [4, 4], [4, 1], [1, 1]], [[4, 6], [9, 6], [9, 3], [4, 3]], [[13, 8], [13, 2], [10, 2], [10, 6], [13, 6]], { at: [2, 8], look: [[0, -1], [0, 1]] }] },
    { m: ['###############', '#g.....*.....g#', '#.##.#.#.#.##.#', '#....#...#....#', '#.#g...g...g#.#', '#.#.##.#.##.#.#', '#......g......#', '#g##.##.##.##g#', '#...g.....g...#', '#g.....S.....g#', '###############'], g: [[[1, 3], [4, 3], [4, 1], [1, 1]], [[13, 3], [10, 3], [10, 1], [13, 1]], [[1, 6], [13, 6]], { at: [7, 3], look: [[0, 1], [-1, 0], [0, 1], [1, 0]] }] }],
];
export const SIGHT = 5, CONE = Math.cos(0.6);
export class Stealth extends Trial {
  constructor(tier, rng, house = null) {
    super(tier, rng);
    const H = this.house = house || pickOf(rng, HOUSES[tier]);
    this.map = H.m; this.w = H.m[0].length; this.h = H.m.length; this.time = [80, 95, 120][tier]; this.lives = [3, 2, 2][tier]; this.speed = 2.2;
    this.map.forEach((row, z) => { for (let x = 0; x < row.length; x++) { if (row[x] === 'S') this.door = [x, z]; if (row[x] === '*') this.prize = [x, z]; } });
    this.x = this.door[0]; this.z = this.door[1]; this.path = []; this.has = false; this.sus = 0; this.guards = H.g.map((pts, i) => this.round(pts, i));
    this.moveGuards();
  }
  at(x, z) { return this.map[z]?.[x] ?? '#'; }
  open(x, z) { return this.at(x, z) !== '#'; }
  // the squares of a round, there and back (or about), and how long each is stood on
  round(pts, i) {
    if (pts.look) { const W = [2.4, 2, 1.7][this.tier], [x, z] = pts.at; return { sq: pts.look.map((l, k) => ({ x, z, look: l, t: k * W, wait: W })), T: W * pts.look.length, W, off: i * 0.7, x, z, dx: 0, dz: 1 }; }
    const sq = [], loop = pts.length > 2, L = loop ? [...pts, pts[0]] : [...pts, pts[0]];
    for (let k = 0; k < L.length - 1; k++) { const leg = this.route(L[k], L[k + 1], true); sq.push(...leg.slice(0, -1).map((p, q) => ({ x: p[0], z: p[1], wait: q === 0 ? 0.9 : 0 }))); }
    const v = [1.35, 1.5, 1.6][this.tier]; let T = 0;
    for (const s of sq) { s.t = T; T += s.wait + 1 / v; }
    return { sq, T, v, off: i * 2.3, x: 0, z: 0, dx: 0, dz: 1 };
  }
  route(a, b, guard = false) {
    if (!this.open(b[0], b[1])) return [];
    const key = (x, z) => z * 64 + x, from = new Map([[key(a[0], a[1]), null]]), Qs = [[a[0], a[1]]];
    while (Qs.length) { const [x, z] = Qs.shift(); if (x === b[0] && z === b[1]) break; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Z = z + dz; if (this.open(X, Z) && !from.has(key(X, Z))) { from.set(key(X, Z), [x, z]); Qs.push([X, Z]); } } }
    if (!from.has(key(b[0], b[1]))) return [];
    const out = []; for (let p = [b[0], b[1]]; p; p = from.get(key(p[0], p[1]))) out.unshift(p);
    return guard ? out : out.slice(1);
  }
  guardAt(G, t) {
    if (G.W) { // stands, and looks one way and then another
      const u = (((t + G.off) % G.T) + G.T) % G.T, i = Math.floor(u / G.W), a = G.sq[i].look, b = G.sq[(i + 1) % G.sq.length].look, f = clamp((u - i * G.W - (G.W - 0.45)) / 0.45, 0, 1), ya = Math.atan2(a[0], a[1]); let yb = Math.atan2(b[0], b[1]);
      while (yb - ya > Math.PI) yb -= 2 * Math.PI; while (yb - ya < -Math.PI) yb += 2 * Math.PI;
      const y = ya + (yb - ya) * f; return { x: G.x, z: G.z, dx: Math.sin(y), dz: Math.cos(y) };
    }
    const u = (((t + G.off) % G.T) + G.T) % G.T, n = G.sq.length; let i = 0; while (i < n - 1 && G.sq[i + 1].t <= u) i++;
    const s = G.sq[i], q = G.sq[(i + 1) % n], p = G.sq[(i + n - 1) % n], f = clamp((u - s.t - s.wait) * G.v, 0, 1), turn = s.wait ? clamp((u - s.t) / s.wait, 0, 1) : 1;
    const a = [Math.sign(s.x - p.x), Math.sign(s.z - p.z)], b = [Math.sign(q.x - s.x), Math.sign(q.z - s.z)], ya = Math.atan2(a[0], a[1]); let yb = Math.atan2(b[0], b[1]); while (yb - ya > Math.PI) yb -= 2 * Math.PI; while (yb - ya < -Math.PI) yb += 2 * Math.PI;
    const y = ya + (yb - ya) * turn;
    return { x: s.x + (q.x - s.x) * f, z: s.z + (q.z - s.z) * f, dx: Math.sin(y), dz: Math.cos(y) };
  }
  moveGuards() { for (const G of this.guards) Object.assign(G, this.guardAt(G, this.t)); }
  sees(G, x, z) {
    const dx = x - G.x, dz = z - G.z, d = Math.hypot(dx, dz);
    if (d < 0.75) return 1;
    if (this.at(Math.round(x), Math.round(z)) === 'g') return 0;
    if (d > SIGHT || (dx * G.dx + dz * G.dz) / d < CONE) return 0;
    for (let k = 1; k < d * 4; k++) if (!this.open(Math.round(G.x + dx * k / (d * 4)), Math.round(G.z + dz * k / (d * 4)))) return 0;
    return d < 1.6 ? 1 : 1 - (d - 1.6) / (SIGHT - 1.6) * 0.55;
  }
  go(x, z) { if (this.over || !this.open(x, z)) return false; const p = this.route([Math.round(this.x), Math.round(this.z)], [x, z]); this.path = p; return !!p.length; }
  step(dt) {
    if (this.over) return;
    this.t += dt; this.moveGuards();
    let left = this.speed * dt; this.moving = this.path.length > 0;
    while (left > 0 && this.path.length) { const [x, z] = this.path[0], d = Math.hypot(x - this.x, z - this.z); if (d <= left) { this.x = x; this.z = z; left -= d; this.path.shift(); } else { this.x += (x - this.x) / d * left; this.z += (z - this.z) / d * left; this.fx = (x - this.x) / d; this.fz = (z - this.z) / d; left = 0; } }
    const cx = Math.round(this.x), cz = Math.round(this.z), near = Math.hypot(this.x - cx, this.z - cz) < 0.3;
    if (!this.has && near && cx === this.prize[0] && cz === this.prize[1]) { this.has = true; this.ev.push({ k: 'got' }); }
    if (this.has && near && cx === this.door[0] && cz === this.door[1]) return this.end(true, `Out again with it in ${Math.round(this.t)} seconds${this.seen ? '' : ', and nobody ever knew'}.`);
    const v = Math.max(...this.guards.map((G) => this.sees(G, this.x, this.z)));
    if (v > 0) { if (!this.sus) this.ev.push({ k: 'doubt' }); this.sus += v * dt * [1.5, 1.8, 2.1][this.tier]; this.seen = true; } else this.sus = Math.max(0, this.sus - dt * 0.55);
    if (this.sus >= 1) {
      this.lives--; this.sus = 0; this.path = []; this.ev.push({ k: 'caught' });
      if (this.lives <= 0) return this.end(false, 'They saw you once too often.');
      this.x = this.door[0]; this.z = this.door[1]; this.has = false;
    }
    if (this.t >= this.time) this.end(false, 'Too slow: they are changing the guard.');
  }
}

// ---------------- Win it over ----------------
// Something wild, some way off. Hold to go nearer; stand still the moment it lifts its head. Three times it wants to
// know what you are, and each sign has its answer. Frighten it enough, and it is gone.
export const SIGNS = { sniff: { it: 'It stretches out its nose and sniffs.', a: 'hand', do: 'Hold out an open hand' }, growl: { it: 'It lays back its ears and growls, low.', a: 'low', do: 'Crouch and look away' }, tilt: { it: 'It puts its head on one side and listens.', a: 'hum', do: 'Hum something quiet' }, paw: { it: 'It scrapes at the ground and takes a step at you.', a: 'back', do: 'Take one step back' } };
export class Calm extends Trial {
  constructor(tier, rng) {
    super(tier, rng);
    this.time = [60, 62, 64][tier]; this.d = 1; this.fear = 0; this.mood = 'graze'; this.until = 2.4; this.hold = false; this.speed = [0.052, 0.05, 0.05][tier];
    const S = Object.keys(SIGNS).slice(0, [3, 4, 4][tier]); this.asks = Array.from({ length: [2, 3, 4][tier] }, (_, i, L) => i).map((i, _, L) => ({ at: 1 - (i + 1) / (L.length + 0.35), sign: null })); rng.shuffle(S); this.asks.forEach((a, i) => { a.sign = S[i % S.length]; });
    this.ask = null; this.k = 0;
  }
  answer(a) {
    if (!this.ask || this.over) return false;
    const ok = SIGNS[this.ask.sign].a === a;
    if (ok) { this.fear = Math.max(0, this.fear - 22); this.k++; this.ask = null; this.mood = 'graze'; this.until = this.t + 1.6; this.ev.push({ k: 'yes' }); } else { this.fear += [24, 30, 34][this.tier]; this.askT = this.t + this.askFor(); this.ev.push({ k: 'no' }); this.check(); }
    return ok;
  }
  askFor() { return [9, 6.5, 5][this.tier]; }
  check() { if (this.fear >= 100) this.end(false, 'It bolted.'); return !!this.over; }
  step(dt) {
    if (this.over) return;
    this.t += dt;
    if (this.ask) { if (this.t > this.askT) { this.fear += [18, 24, 28][this.tier]; this.askT = this.t + this.askFor(); this.ev.push({ k: 'waits' }); if (this.check()) return; } return this.late(); }
    if (this.t >= this.until) {
      const { rng } = this;
      if (this.mood === 'graze') { this.mood = 'stir'; this.until = this.t + [0.85, 0.5, 0.32][this.tier]; } else if (this.mood === 'stir') { const feint = this.tier && rng.chance(0.2); this.mood = feint ? 'graze' : 'watch'; this.until = this.t + (feint ? rng.float(0.5, 1.2) : rng.float(1.1, 2.3)); } else { this.mood = 'graze'; this.until = this.t + rng.float(...[[2.2, 3.8], [1.4, 3.1], [0.9, 2.7]][this.tier]); }
      this.ev.push({ k: 'mood', m: this.mood });
    }
    if (this.hold) {
      this.d = Math.max(0, this.d - this.speed * dt); this.moving = true;
      if (this.mood === 'watch') { this.fear += dt * [48, 100, 260][this.tier]; if (this.check()) return; }
    } else { this.moving = false; this.fear = Math.max(0, this.fear - dt * [2.2, 1.5, 1.1][this.tier]); }
    const a = this.asks[this.k];
    if (a && this.d <= a.at) { this.ask = a; this.askT = this.t + this.askFor(); this.mood = 'ask'; this.hold = false; this.moving = false; this.ev.push({ k: 'ask', sign: a.sign }); return; }
    if (this.d <= 0.02) return this.end(true, 'It let you touch it.');
    this.late();
  }
  late() { if (this.t >= this.time) this.end(false, 'It grew dark, and it went home.'); }
}
export const TRIALS = { hold: Hold, marks: Marks, rhythm: Rhythm, heal: Heal, stealth: Stealth, calm: Calm };

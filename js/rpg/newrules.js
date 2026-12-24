// The rules of the eight guardians who keep the class overhaul's new World weapons (data/newlegends.js NEW_BOSSES), in
// the same shape as the rest (rpg/bossrules.js, which takes them in and lists what each hook is for). Two hooks more:
//   use(B, u, id, ab)        anyone has used skill `id` (not a quick one: metamagic is part of the casting)
//   aiBlow(..., id)          the skill's id comes last
// All of it is this game's own.
const cheb = (ax, az, bx, bz) => Math.max(Math.abs(ax - bx), Math.abs(az - bz));
const pct = (u, f) => Math.max(1, Math.round(u.maxHp * f));
const N = {};

// ---------------------------------------------------------------- The Dawn Regent: a new decree every turn, against whatever you have been doing
const DECREES = {
  still: ['Nobody shall walk', 'nobody shall walk about', 'Stand where you are!'],
  hush: ['Nobody shall work magic', 'nobody shall work magic or pray', 'No spells! No prayers! No humming!'],
  peace: ['Nobody shall strike at arm\'s length', 'nobody shall strike a blow at arm\'s length', 'Hands to yourselves!'],
};
N.regents_decree = {
  init(B) { B.bqd.at = {}; B.bqd.owe = {}; B.bqd.did = {}; B.bqd.kept = 0; B.bqd.wait = this.bq.mods.obeyed ? 2 : 0; },
  fee() { return this.bq.mods.crossed ? 0.2 : 0.14; },
  turn(B) {
    const D = B.bqd, was = D.decree, kept = was && !D.broken && D.seen;
    D.decree = null; D.broken = 0; D.seen = 0; D.owe = {};
    this.unstat(B, 'decree');
    D.kept = kept ? D.kept + 1 : 0;
    if (kept) this.bqForce(B, 'def_down', 2, 0.3, B);
    if (D.kept >= 2) { // two running, and he is lost for words
      D.kept = 0;
      this.emit({ type: 'callout', uid: B.uid, label: 'Nothing to say', text: `Nobody has broken a decree of his for two turns. ${B.name} looks for something to object to, and cannot find it.` });
      this.bqSay(B, 'Well. That is... yes. Quite in order.');
      this.skipTurn = true;
      return;
    }
    if (kept) this.emit({ type: 'text', uid: B.uid, text: `The decree has been kept. ${B.name} is so put out that he lets his guard down.` });
    if (D.wait > 0) { D.wait--; this.emit({ type: 'text', uid: B.uid, text: `${B.name} is still looking for the right form.` }); return; }
    const pick = this.rng.shuffle(Object.keys(DECREES).filter((k) => k !== was)).sort((a, b) => (D.did[b] || 0) - (D.did[a] || 0))[0];
    D.decree = pick; D.did = {};
    B.statuses.push({ id: 'decree', turns: 99, bq: 1 });
    const [title, text, line] = DECREES[D.decree];
    this.emit({ type: 'phase', uid: B.uid, title, sub: 'By decree', text: `${B.name} stamps a new decree: until his next turn, ${text}. Whoever does will pay for it when their turn ends.` });
    this.bqSay(B, line);
  },
  any(B, u) { if (u.side !== B.side) { B.bqd.at[u.uid] = [u.x, u.z]; B.bqd.seen = 1; } },
  use(B, u, id, ab) {
    if (u.side === B.side || u.prop) return;
    const D = B.bqd, k = (ab.mp > 0 || ab.worship) ? 'hush' : N.regents_decree.close.call(this, u, ab) ? 'peace' : null;
    if (!k) return;
    D.did[k] = (D.did[k] || 0) + 1;
    if (k === D.decree) D.owe[u.uid] = 1;
  },
  // a blow struck at arm's length: a plain attack or a melee art, with a foe next to you
  close(u, ab) { return ab.kind === 'melee' && !!ab.power && this.units.some((v) => v.alive && this.hostile(u, v) && !v.prop && cheb(u.x, u.z, v.x, v.z) <= 1); },
  end(B, u) {
    if (u.side === B.side || u.prop || !u.alive) return;
    const at = B.bqd.at[u.uid], walked = u.moved && at && (at[0] !== u.x || at[1] !== u.z);
    if (walked) B.bqd.did.still = (B.bqd.did.still || 0) + 1;
    if (!B.bqd.decree || !(B.bqd.owe[u.uid] || (B.bqd.decree === 'still' && walked))) return;
    delete B.bqd.owe[u.uid];
    B.bqd.broken = 1;
    this.emit({ type: 'callout', uid: u.uid, label: 'Decree broken', text: `${u.name} has broken the decree: ${DECREES[B.bqd.decree][1]}.` });
    this.bqHit(u, pct(u, N.regents_decree.fee.call(this)), 'true', B, `The light comes down on ${u.name}.`);
    if (B.alive) this.heal(B, pct(B, 0.03), null);
  },
  aiBlow(B, u, t, ab, e) {
    const k = B.bqd.decree;
    return (k === 'hush' && (ab.mp > 0 || ab.worship)) || (k === 'peace' && ab.kind === 'melee' && cheb(u.x, u.z, t.x, t.z) <= 1) ? e - u.maxHp * 0.14 : e;
  },
  aiCell(B, u, x, z) { return B.bqd.decree === 'still' && (x !== u.x || z !== u.z) ? u.maxHp * 0.14 : 0; },
};

// ---------------------------------------------------------------- The Courteous Blade: the right distance
N.fencing_measure = {
  init(B) { if (this.bq.mods.read) B.bqd.read = 3; },
  turn(B) {
    if (B.bqd.read > 0) { B.bqd.read--; return; } // you have read him: he does not get his distance back
    const foes = this.bqFoes(B), gap = (x, z) => Math.min(99, ...foes.map((v) => cheb(x, z, v.x, v.z)));
    if (!foes.length || gap(B.x, B.z) >= 2) return;
    const c = this.bqCell(B.x, B.z, 5, (x, z) => { const d = gap(x, z); return d >= 2 && d <= 3; });
    if (!c) { this.emit({ type: 'text', uid: B.uid, text: `${B.name} has no room to step back into.` }); return; }
    this.bqMove(B, c[0], c[1], `${B.name} steps back to his measure.`);
    this.bqSay(B, 'A little room, please.');
  },
  dmg(B, t, n, dtype, src, o) {
    if (!src || src.side === t.side || o.env || o.dot) return n;
    const d = cheb(src.x, src.z, t.x, t.z);
    if (src === B) return d <= 1 ? n * 0.6 : d <= 3 ? n * 1.5 : n;
    if (t !== B) return n;
    if (d >= 4) { this.emit({ type: 'deflect', uid: B.uid, text: `${B.name} turns half of it aside.` }); return n * 0.5; }
    return d <= 1 ? n * 1.25 : n;
  },
  aiBlow(B, u, t, ab, e) { if (t !== B) return e; const d = cheb(u.x, u.z, B.x, B.z); return d >= 4 ? e * 0.5 : d <= 1 ? e * 1.25 : e; },
  aiCell(B, u, x, z) { const d = cheb(x, z, B.x, B.z); return d === 2 || d === 3 ? u.maxHp * 0.04 : 0; },
};

// ---------------------------------------------------------------- The Leaf-Gatherer: leaves on everyone, gathered in
N.falling_leaves = {
  init(B) { B.bqd.leaves = {}; B.bqd.count = this.bq.mods.palm ? -2 : 0; if (this.bq.mods.snatched) for (const v of this.bqParty()) N.falling_leaves.set.call(this, B, v, 2); },
  set(B, v, n) {
    n = Math.max(0, n); B.bqd.leaves[v.uid] = n;
    this.unstat(v, 'leaves');
    if (n) v.statuses.push({ id: 'leaves', turns: 99, value: n, bq: 1 });
  },
  any(B, u) { if (u.side !== B.side && !u.prop) N.falling_leaves.set.call(this, B, u, (B.bqd.leaves[u.uid] || 0) + 1); },
  end(B, u) {
    if (u.side === B.side || u.prop || !u.alive || !B.bqd.leaves[u.uid]) return;
    const f = this.bqAiNear(u, u.x, u.z, 1).filter((v) => v !== u).sort((a, b) => (B.bqd.leaves[b.uid] || 0) - (B.bqd.leaves[a.uid] || 0))[0];
    if (!f) return;
    for (const v of [u, f]) N.falling_leaves.set.call(this, B, v, (B.bqd.leaves[v.uid] || 0) - 2);
    this.emit({ type: 'text', uid: u.uid, text: `${u.name} and ${f.name} brush the leaves off each other.` });
  },
  turn(B) {
    B.bqd.count++;
    if (B.bqd.count <= 0) return;
    const k = B.bqd.count % 4;
    if (k === 3) { this.emit({ type: 'callout', uid: B.uid, label: 'About to gather', text: `${B.name} turns its scythe round. On its next turn it will gather every leaf on you.` }); return; }
    if (k !== 0) return;
    this.emit({ type: 'phase', uid: B.uid, title: 'The gathering', sub: B.name, text: `${B.name} gathers in the leaves.` });
    this.bqSay(B, 'There. All tidy.');
    for (const v of this.bqFoes(B)) {
      const n = B.bqd.leaves[v.uid] || 0;
      if (!n) continue;
      N.falling_leaves.set.call(this, B, v, 0);
      this.bqHit(v, pct(v, 0.055) * n, 'true', B, `${n} ${n === 1 ? 'leaf' : 'leaves'} came off ${v.name}, and took a piece of them along.`);
    }
  },
  aiCell(B, u, x, z) { const n = B.bqd.leaves[u.uid] || 0; return n && this.bqAiNear(u, x, z, 1).some((v) => v !== u) ? -u.maxHp * 0.055 * Math.min(2, n) : 0; },
};

// ---------------------------------------------------------------- The Long Runner: never still, and hopeless if stopped
N.long_run = {
  init(B) { B.bqd.speed = this.bq.mods.outrun ? 2 : 0; N.long_run.show.call(this, B); },
  show(B) { this.unstat(B, 'running'); if (B.bqd.speed) B.statuses.push({ id: 'running', turns: 99, value: B.bqd.speed, bq: 1 }); },
  fall(B, why) {
    B.bqd.speed = 0; B.bqd.down = 1; N.long_run.show.call(this, B);
    this.unstat(B, 'tripped'); B.statuses.push({ id: 'tripped', turns: 99, bq: 1 });
    this.emit({ type: 'phase', uid: B.uid, title: 'Flat on her face', sub: B.name, text: `${B.name} ${why}, and goes straight over. Until her next turn she takes half as much again from every blow.` });
    this.bqSay(B, 'Oh, NO—');
  },
  stunned(B) { if (!B.bqd.down) N.long_run.fall.call(this, B, 'is stopped dead'); },
  turn(B) {
    if (B.bqd.down) { // up again, and nothing holds her for this turn
      B.bqd.down = 0;
      for (const s of ['tripped', 'slow', 'root']) this.unstat(B, s);
      this.emit({ type: 'text', uid: B.uid, text: `${B.name} is up, and running.` });
      return;
    }
    const held = this.has(B, 'root') || this.has(B, 'slow'), by = this.bqFoes(B).filter((v) => cheb(v.x, v.z, B.x, B.z) <= 1);
    if (held || by.length >= 2 || (this.bq.mods.winded && B.bqd.turns === 1)) { N.long_run.fall.call(this, B, held ? 'cannot get her legs to go' : by.length >= 2 ? 'runs into somebody on both sides' : 'is still winded from the race'); this.skipTurn = true; }
  },
  end(B, u) {
    if (u !== B || !B.alive || B.bqd.down || this.disabled(B) || this.has(B, 'root')) return;
    const foes = this.bqFoes(B), gap = (x, z) => Math.min(99, ...foes.map((v) => cheb(x, z, v.x, v.z))), best = [];
    for (let z = B.z - 6; z <= B.z + 6; z++) for (let x = B.x - 6; x <= B.x + 6; x++) {
      if (!this.inside(x, z) || !this.free(x, z) || this.grid.water[this.idx(x, z)] || cheb(x, z, B.x, B.z) < 3) continue;
      best.push([gap(x, z) + this.rng.float() * 2, x, z]);
    }
    best.sort((a, b) => b[0] - a[0]);
    if (best.length) this.bqMove(B, best[0][1], best[0][2], `${B.name} is off again.`);
    B.bqd.speed = Math.min(5, B.bqd.speed + 1);
    N.long_run.show.call(this, B);
  },
  dmg(B, t, n, dtype, src, o) { return t === B && B.bqd.down ? n * 1.5 : src === B && !o.dot ? n * (1 + 0.1 * (B.bqd.speed || 0)) : n; },
  aiBlow(B, u, t, ab, e) { return t !== B ? e : B.bqd.down ? e * 1.5 : e + ((ab.status || []).some(([s]) => s === 'slow' || s === 'root' || s === 'stun') ? u.maxHp * 0.05 : 0); },
  aiCell(B, u, x, z) { return cheb(x, z, B.x, B.z) <= 1 ? -u.maxHp * 0.06 : 0; },
};

// ---------------------------------------------------------------- The White-Heat Smith: a hammer that heats, and must be quenched
N.white_heat = {
  init(B) { B.bqd.heat = this.bq.mods.scorned ? 2 : this.bq.mods.respect ? -1 : 0; B.bqd.touch = {}; N.white_heat.show.call(this, B); },
  show(B) { this.unstat(B, 'heated'); if (B.bqd.heat > 0) B.statuses.push({ id: 'heated', turns: 99, value: B.bqd.heat, bq: 1 }); },
  turn(B) {
    this.unstat(B, 'quenched');
    B.bqd.touch = {};
    B.bqd.heat++;
    N.white_heat.show.call(this, B);
    if (B.bqd.heat === 3) { this.emit({ type: 'callout', uid: B.uid, label: 'White hot', text: `${B.name}'s hammer is white hot. On his next turn it comes down: get more than 2 cells away from him, or cool it.` }); this.bqSay(B, 'There she is. One good blow in her.'); return; }
    if (B.bqd.heat < 4) return;
    this.emit({ type: 'phase', uid: B.uid, title: 'Strike', sub: B.name, text: `${B.name} brings the white hammer down.` });
    this.emit({ type: 'react', react: 'blast', uid: B.uid });
    const cells = [];
    for (let z = B.z - 2; z <= B.z + 2; z++) for (let x = B.x - 2; x <= B.x + 2; x++) if (this.inside(x, z) && (x !== B.x || z !== B.z)) cells.push([x, z]);
    for (const v of this.bqFoes(B)) if (cheb(v.x, v.z, B.x, B.z) <= 2) this.bqHit(v, pct(v, 0.27), 'fire', B, `The blow catches ${v.name}.`);
    this.addGround(cells, 'fire', 2, { uid: B.uid, side: B.side, lvl: 85 });
    B.bqd.heat = 0; N.white_heat.show.call(this, B);
    B.statuses.push({ id: 'quenched', turns: 99, bq: 1 });
    this.emit({ type: 'callout', uid: B.uid, label: 'Quenching', text: `${B.name} stands the hammer in the quenching trough. Until his next turn he takes far more from every blow.` });
    this.bqSay(B, 'Now it wants quenching. Don\'t rush me.');
    this.skipTurn = true;
  },
  dmg(B, t, n, dtype, src, o) {
    if (src === B && t !== B && !o.dot) return n * (1 + 0.1 * Math.max(0, B.bqd.heat));
    if (t !== B) return n;
    if (src && !o.dot && (dtype === 'cold' || dtype === 'fire') && !B.bqd.touch[src.uid]) {
      B.bqd.touch[src.uid] = 1;
      const was = B.bqd.heat;
      B.bqd.heat = dtype === 'cold' ? Math.max(0, was - 1) : Math.min(3, was + 1);
      if (B.bqd.heat !== was) {
        N.white_heat.show.call(this, B);
        this.emit({ type: 'callout', uid: B.uid, label: dtype === 'cold' ? 'Cooled' : 'Hotter', text: dtype === 'cold' ? `The hammer hisses, and dulls.` : `The hammer drinks the fire in, and brightens.` });
      }
    }
    return this.has(B, 'quenched') ? n * 1.6 : n;
  },
  marks(B) {
    const out = [];
    if (B.bqd.heat === 3) for (let z = B.z - 2; z <= B.z + 2; z++) for (let x = B.x - 2; x <= B.x + 2; x++) if (x !== B.x || z !== B.z) out.push({ x, z, type: 'bmark' });
    return out;
  },
  aiBlow(B, u, t, ab, e) { return t !== B ? e : this.has(B, 'quenched') ? e * 1.6 : ab.dtype === 'cold' && B.bqd.heat > 0 ? e + u.maxHp * 0.05 : ab.dtype === 'fire' ? e - u.maxHp * 0.06 : e; },
  aiCell(B, u, x, z) { return B.bqd.heat === 3 && cheb(x, z, B.x, B.z) <= 2 ? u.maxHp * 0.27 : 0; },
};

// ---------------------------------------------------------------- The Clockless One: a moment left lying about
N.stopped_moment = {
  init(B) { if (this.bq.mods.kept) B.bqd.late = 1; },
  turn(B) {
    const M = B.bqd.held;
    if (M) {
      B.bqd.held = null;
      const on = this.unitAt(M.x, M.z);
      if (on && on !== B && this.hostile(B, on)) {
        this.emit({ type: 'phase', uid: B.uid, title: 'Nowhere to go back to', sub: B.name, text: `${on.name} is standing in the moment that ${B.name} meant to go back to. It breaks.` });
        this.bqSay(B, 'Oh. You are in it.');
        this.bqHit(B, pct(B, 0.08), 'true', on);
        this.skipTurn = true;
        return;
      }
      const back = Math.max(0, Math.round((M.hp - B.hp) * 0.6)), c = on && on !== B ? this.bqCell(M.x, M.z, 3) : [M.x, M.z];
      if (c) this.bqMove(B, c[0], c[1], `${B.name} goes back to the moment it left.`);
      if (back > 0) this.heal(B, back, null);
      this.bqSay(B, 'As I was saying.');
      return;
    }
    if (B.bqd.late) { B.bqd.late = 0; return; }
    // some way off, on the side away from you
    const foes = this.bqFoes(B), gap = (x, z) => Math.min(99, ...foes.map((v) => cheb(x, z, v.x, v.z)));
    let c = null, best = -1;
    for (let z = B.z - 5; z <= B.z + 5; z++) for (let x = B.x - 5; x <= B.x + 5; x++) {
      if (!this.inside(x, z) || !this.free(x, z) || this.grid.water[this.idx(x, z)] || cheb(x, z, B.x, B.z) < 3) continue;
      const s = Math.min(7, gap(x, z)) + this.rng.float();
      if (s > best) { best = s; c = [x, z]; }
    }
    if (!c) return;
    B.bqd.held = { x: c[0], z: c[1], hp: B.hp };
    this.emit({ type: 'callout', uid: B.uid, label: 'A moment, held', text: `${B.name} leaves a moment of itself some way off, marked in gold. On its next turn it goes back to it, unless one of you is standing there.` });
  },
  marks(B) { return B.bqd.held ? [{ x: B.bqd.held.x, z: B.bqd.held.z, type: 'peak' }] : []; },
  aiCell(B, u, x, z) { const M = B.bqd.held; return M && M.x === x && M.z === z ? -u.maxHp * 0.4 : 0; },
};

// ---------------------------------------------------------------- The Lost Cartographer: a crease across the field, and the fold
N.folded_map = {
  init(B) { if (this.bq.mods.disputed) N.folded_map.draw.call(this, B); else if (this.bq.mods.oriented) B.bqd.wait = 2; },
  draw(B) {
    // through one of you, and not through himself if he can help it
    const turn = B.bqd.axis === 'x' ? ['z', 'x'] : ['x', 'z'], clear = (a) => this.bqParty().filter((v) => Math.abs(v[a] - B[a]) > 1);
    const axis = turn.find((a) => clear(a).length) || turn[0], v = this.rng.pick(clear(axis).length ? clear(axis) : this.bqParty());
    if (!v) return;
    B.bqd.axis = axis; B.bqd.crease = v[axis];
    this.emit({ type: 'callout', uid: v.uid, label: 'A crease', text: `${B.name} draws a crease across the map, right through ${v.name}. On his next turn he folds it.` });
    this.bqSay(B, 'Fold along THERE.');
  },
  in(B, v) { return B.bqd.crease != null && Math.abs(v[B.bqd.axis] - B.bqd.crease) <= 1; },
  turn(B) {
    if (B.bqd.crease == null) {
      if (B.bqd.wait > 0) { B.bqd.wait--; this.emit({ type: 'text', uid: B.uid, text: `${B.name} is looking for the page you told him about.` }); return; }
      N.folded_map.draw.call(this, B);
      return;
    }
    const caught = this.units.filter((v) => v.alive && !v.prop && N.folded_map.in(B, v)), axis = B.bqd.axis, mine = caught.includes(B);
    B.bqd.crease = null;
    this.emit({ type: 'phase', uid: B.uid, title: 'The fold', sub: B.name, text: `${B.name} folds the map.${caught.length ? '' : ' There is nobody in the crease.'}` });
    for (const v of caught) {
      if (v === B) continue;
      this.bqHit(v, pct(v, 0.18), 'true', B, `The fold closes on ${v.name}.`);
      if (!v.alive || v.boss) continue;
      const to = { x: v.x, z: v.z }, max = (axis === 'x' ? this.grid.w : this.grid.h) - 1;
      to[axis] = Math.max(0, Math.min(max, 2 * B[axis] - v[axis]));
      const c = this.bqCell(to.x, to.z, 4);
      if (c) this.bqMove(v, c[0], c[1], `${v.name} is somewhere else.`);
    }
    if (mine) {
      this.emit({ type: 'callout', uid: B.uid, label: 'In his own crease', text: `${B.name} was standing on his own map. The fold closes on him too.` });
      this.bqSay(B, 'NOT AGAIN—');
      this.bqHit(B, pct(B, 0.08), 'true', B);
      this.skipTurn = true;
    }
  },
  marks(B) {
    const out = [];
    if (B.bqd.crease != null) for (let i = -1; i <= 1; i++) for (let j = 0; j < (B.bqd.axis === 'x' ? this.grid.h : this.grid.w); j++) out.push(B.bqd.axis === 'x' ? { x: B.bqd.crease + i, z: j, type: 'bmark' } : { x: j, z: B.bqd.crease + i, type: 'bmark' });
    return out;
  },
  aiCell(B, u, x, z) { return N.folded_map.in(B, { x, z }) ? u.maxHp * 0.18 : 0; },
};

// ---------------------------------------------------------------- The Player of Every Part: a crowd that wants something new
const HOUSE = 8;
N.full_house = {
  init(B) { B.bqd.cheers = this.bq.mods.hit ? 3 : 0; B.bqd.last = {}; B.bqd.boo = {}; N.full_house.show.call(this, B); },
  show(B) { this.unstat(B, 'house'); if (B.bqd.cheers) B.statuses.push({ id: 'house', turns: 99, value: B.bqd.cheers, bq: 1 }); },
  use(B, u, id) {
    if (u.side === B.side || u.prop || !B.alive) return;
    const D = B.bqd, same = D.last[u.uid] === id;
    D.last[u.uid] = id;
    if (same) { D.boo[u.uid] = 1; D.cheers = Math.max(0, D.cheers - 1); this.emit({ type: 'callout', uid: u.uid, label: 'Boo!', text: `The crowd has seen ${u.name} do that already.` }); }
    else { D.cheers++; this.emit({ type: 'text', uid: u.uid, text: `The crowd cheers ${u.name}. (${Math.min(HOUSE, D.cheers)} of ${HOUSE})` }); }
    N.full_house.show.call(this, B);
  },
  end(B, u) {
    if (B.bqd.boo[u.uid]) { delete B.bqd.boo[u.uid]; if (u.alive) this.bqHit(u, pct(u, 0.07), 'true', null, `Something thrown out of the empty grass hits ${u.name}. It was a cabbage.`); }
    if (B.bqd.cheers < HOUSE || !B.alive) return;
    B.bqd.cheers = 0; N.full_house.show.call(this, B);
    this.emit({ type: 'phase', uid: B.uid, title: 'The house is yours', sub: 'A standing ovation', text: 'The whole invisible house is on its feet, and it is for you.' });
    this.bqSay(B, 'What? No. No, no. That is MY light.');
    for (const v of this.bqParty()) { this.heal(v, pct(v, 0.12), null); this.bqForce(v, 'atk_up', 2, 0.25, v); }
  },
  turn(B) {
    if (B.bqd.turns === 1 || B.bqd.cheers >= 2) return;
    this.emit({ type: 'callout', uid: B.uid, label: 'Steals the scene', text: `The house is bored with you, and ${B.name} knows it. He takes the middle of the stage.` });
    this.bqSay(B, this.rng.pick(['Eyes on ME, my darlings!', 'And now, the part you came for!', 'Watch THIS.']));
    this.bqForce(B, 'atk_up', 1, 0.3, B);
    this.heal(B, pct(B, 0.03), null);
  },
  aiBlow(B, u, t, ab, e, id) { return B.bqd.last[u.uid] === id ? e - u.maxHp * 0.09 : e + u.maxHp * 0.02; },
};

export const NEW_RULES = N;

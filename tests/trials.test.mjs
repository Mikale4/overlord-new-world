// The mentors' tests that run in real time (sim/trials.js; #372), played by someone with ordinary hands: each can be
// passed at every tier by a careful player, is not given away to one who does nothing or anything, and always ends.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RNG } from '../js/core/math.js';
import { TRIALS, AILS, SIGNS, HOUSES, Stealth } from '../js/sim/trials.js';

const DT = 1 / 30, late = (r, a = 0.22, b = 0.42) => a + (b - a) * r.next();
// how each is played. good: a careful player; else someone poking at it
const PLAY = {
  hold(T, r, good) { // sees the next one coming, a moment late, and now and then looks the wrong way
    let at = 0; return () => { if (!good) { if (r.chance(0.05)) T.move(r.int(0, T.lanes - 1)); return; } if (T.t < at) return; at = T.t + late(r, 0.12, 0.26); const f = T.foes.filter((x) => x.gone == null && x.d < 0.9).sort((a, b) => (a.d / a.v + Math.max(0, a.hit || 0)) - (b.d / b.v + Math.max(0, b.hit || 0))); if (f[0]) T.move(r.chance(0.05) ? r.int(0, T.lanes - 1) : f[0].lane); if (T.cd <= 0 && f.filter((x) => x.d < 0.35 && x.kind !== 'arrow').length > 1) T.shove(); };
  },
  marks(T, r, good) {
    // (points at where they see it: a little late, for a hand is, and never ahead of it)
    let at = 0; return () => { if (T.t < at) return; const m = T.list.find((x) => !x.dead && x.kind !== 'bird' && T.t - x.t0 > 0.55); if (!good) { at = T.t + 0.7; T.shoot(r.float(-1, 1), r.float(0, 1.2)); return; } if (!m) return; at = T.t + late(r, 0.45, 0.75); const p = T.posAt(m, T.t - late(r, 0.05, 0.13)); T.shoot(p.x + r.float(-0.09, 0.09), p.y + r.float(-0.09, 0.09)); };
  },
  rhythm(T, r, good) {
    const plan = T.notes.map((n) => ({ t: n.t + (good ? r.float(-0.135, 0.135) : r.float(-0.5, 0.5)), lane: good && r.chance(0.93) ? n.lane : r.int(0, T.lanes - 1) })).sort((a, b) => a.t - b.t); return () => { while (plan.length && plan[0].t <= T.t) T.press(plan.shift().lane); };
  },
  heal(T, r, good) {
    let at = 0; return () => { if (T.t < at || T.busy > 0) return; at = T.t + (good ? late(r, 0.6, 1.05) : 0.8); if (!good) { T.use(r.pick(['bandage', 'antidote', 'water', 'light']), r.int(0, T.sick.length - 1)); return; } const L = T.sick.filter((p) => !p.dead).sort((a, b) => a.hp - b.hp - (Object.keys(b.ails).length - Object.keys(a.ails).length) * -8); if (T.cd <= 0 && L[0].hp < 55) { T.use('light', L[0].i); return; } const p = L.find((x) => Object.keys(x.ails).length); if (p) T.use(r.chance(0.06) ? r.pick(['bandage', 'antidote', 'water']) : AILS[Object.keys(p.ails)[0]].tool, p.i); };
  },
  calm(T, r, good) {
    let react = 0, seen = 'graze'; return () => { if (T.ask) { if (!T._a) T._a = T.t + (good ? late(r, 1, 2) : 0.6); if (T.t >= T._a) { T._a = 0; T.answer(good && r.chance(0.92) ? SIGNS[T.ask.sign].a : r.pick(['hand', 'low', 'hum', 'back'])); } return; } T._a = 0; if (!good) { T.hold = true; return; } if (T.mood !== seen) { if (!react) react = T.t + late(r, 0.25, 0.5); if (T.t >= react) { seen = T.mood; react = 0; } } T.hold = seen === 'graze'; };
  },
};
// Unseen: whoever knows the rounds. The squares reachable at each quarter second without ever being looked at.
function sneak(T) {
  const q = 0.1, stepT = 1 / T.speed, solve = (from, t0, to) => {
    const key = (x, z, k) => `${x},${z},${k}`, seen = new Set(), Q = [{ x: from[0], z: from[1], t: t0, p: null }];
    const safe = (x0, z0, x1, z1, a, b) => { for (let t = a; t <= b + 1e-6; t += 0.05) { const f = b > a ? (t - a) / (b - a) : 1, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f; for (const G of T.guards) if (T.sees({ ...G, ...T.guardAt(G, t) }, x, z) > 0) return false; } return true; };
    while (Q.length) { const s = Q.shift(); if (s.x === to[0] && s.z === to[1]) { const out = []; for (let p = s; p; p = p.p) out.unshift(p); return out; } if (s.t > T.time) continue; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]]) { const x = s.x + dx, z = s.z + dz, t = s.t + (dx || dz ? stepT : q * 2); if (!T.open(x, z)) continue; const k = key(x, z, Math.round(t / q)); if (seen.has(k) || !safe(s.x, s.z, x, z, s.t, t)) continue; seen.add(k); Q.push({ x, z, t, p: s }); } }
    return null;
  };
  const a = solve(T.door, 0.3, T.prize); if (!a) return null; const b = solve(T.prize, a[a.length - 1].t, T.door); return b ? [...a, ...b.slice(1)] : null;
}
function run(kind, tier, seed, good) {
  const T = new TRIALS[kind](tier, new RNG(seed)), r = new RNG(seed * 7 + 3), act = PLAY[kind](T, r, good); let n = 0;
  while (!T.over && n++ < 200 / DT) { act(); T.step(DT); T.drain(); }
  assert.ok(T.over, `${kind} ${tier} never ended`); assert.ok(T.over.how && !/undefined|NaN/.test(T.over.how), T.over.how);
  return T;
}
for (const kind of Object.keys(PLAY)) test(`${kind}: a careful player passes, a careless one mostly does not`, (t) => {
  const N = 40, row = [];
  for (const tier of [0, 1, 2]) { let g = 0, b = 0, time = 0; for (let s = 1; s <= N; s++) { const T = run(kind, tier, s * 31 + tier, true); g += T.over.pass; time += T.t; b += run(kind, tier, s * 17 + tier, false).over.pass; } row.push([g / N, b / N, time / N]); }
  t.diagnostic(kind + ' ' + row.map(([g, b, s]) => `${Math.round(g * 100)}%/${Math.round(b * 100)}% ${Math.round(s)}s`).join('  '));
  assert.ok(row[0][0] >= 0.88, 'easy for beginners: ' + row[0][0]); assert.ok(row[1][0] >= 0.65, 'fair for an advancement: ' + row[1][0]); assert.ok(row[2][0] >= 0.42 && (kind === 'marks' || row[2][0] <= 0.97), /* (the shooting is meant to be easy: the owner, #456) */ 'hard but fair for an awakening: ' + row[2][0]);
  assert.ok(row[0][1] <= 0.35, 'not given away: ' + row[0][1]); assert.ok(row[1][1] <= 0.12 && row[2][1] <= 0.05, 'nor later on');
});
test('hit the marks: a shot lands the moment it is fired, on what is under it', () => {
  for (const tier of [0, 1, 2]) for (let k = 1; k < 12; k++) {
    const T = new TRIALS.marks(tier, new RNG(k)); while (!T.list.some((m) => m.kind !== 'bird') || T.t - T.list[0].t0 < 0.7) T.step(DT);
    const m = T.list.find((x) => x.kind !== 'bird'), p = T.posAt(m, T.t), was = T.hits, ammo = T.ammo; T.drain();
    assert.equal(T.shoot(p.x, p.y), true); assert.equal(m.dead, T.t, 'hit in the same instant, with no step between'); assert.ok(T.hits > was); assert.equal(T.ammo, ammo - 1); assert.deepEqual(T.drain().map((e) => e.k), ['shot', 'hit']);
    assert.equal(T.shoot(p.x, p.y), false, 'one press, one shot'); for (let i = 0; i < 5; i++) T.step(DT); T.drain(); T.shoot(-1.6, 1.6); assert.deepEqual(T.drain().map((e) => e.k), ['shot', 'miss']);
  }
});
test('stealth: every house has a way in and out unseen, walked as it was planned', (t) => {
  HOUSES.forEach((L, tier) => L.forEach((H, k) => {
    assert.ok(H.m.every((r) => r.length === H.m[0].length), `house ${tier}/${k} is not square`);
    const T = new Stealth(tier, new RNG(5), H), plan = sneak(T);
    assert.ok(plan, `house ${tier}/${k}: nobody could do it`); t.diagnostic(`house ${tier}/${k}: ${plan[plan.length - 1].t.toFixed(0)} s of ${T.time}`); assert.ok(plan[plan.length - 1].t < T.time * 0.7);
    const G = new Stealth(tier, new RNG(5), H); for (const g of G.guards) assert.ok(g.sq.length > (g.W ? 1 : 3), 'a guard has a round');
    let i = 1; while (!G.over && G.t < 130) { while (i < plan.length && plan[i - 1].t <= G.t) { if (plan[i].x !== plan[i - 1].x || plan[i].z !== plan[i - 1].z) G.go(plan[i].x, plan[i].z); i++; } G.step(1 / 60); G.drain(); if (i >= plan.length && !G.path.length) break; }
    assert.ok(G.over?.pass || G.has, `house ${tier}/${k} walked: ${JSON.stringify(G.over)} lives ${G.lives}`);
    const still = new Stealth(tier, new RNG(5), H); while (!still.over) { still.step(DT); still.drain(); } assert.equal(still.over.pass, false);
    const rush = new Stealth(tier, new RNG(5), H); while (!rush.over) { if (!rush.path.length) rush.go(...(rush.has ? rush.door : rush.prize)); rush.step(DT); rush.drain(); } t.diagnostic(`  walked straight in: ${rush.over.pass ? 'got away with it' : 'caught'}`); assert.ok(tier === 0 || !rush.over.pass || rush.lives < 2, 'walking straight in is not enough');
  }));
});

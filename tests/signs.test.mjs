// What a mentor sends you out for (game/signs.js, sim/mentors.js `find`, `follow` and `ask`; the owner's rule: "remove the
// mentor quests that deal with waiting hours. i hate that. replace them with something else"): none has you wait; what is
// to be found can be walked to from where you come in, and lies apart; and quests from before are the new ones.
import test from 'node:test';
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const { World } = await import('../js/world/world.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { WORDS } = await import('../js/data/mentorwords.js');
const { flood, lay, roofed } = await import('../js/game/signs.js');
const { bodyFits } = await import('../js/game/physics.js');
const M = await import('../js/sim/mentors.js');

const land = new World({}), plans = {};
const worldOf = (map) => (map === 'land' ? land : (plans[map] ||= new World({}, cityGenerator(map))));
const all = []; // every quest of every mentor, as told in every state of the story
for (const id of Object.keys(WORDS)) for (const st of [null, ...Object.keys(WORDS[id].states || {})]) {
  const W = M.wordsIn(id, st);
  for (const q of [...(W.quests || []), ...(W.wake?.steps || []).map((s) => [s[0], W.wake.title, ...s.slice(1)]), ...Object.values(W.wake?.instead || {}).map((s) => [s[0], W.wake.title, ...s.slice(1)]), ...(W.nerve || [])]) all.push({ id, st, q });
}

test('nobody has you wait about for hours', () => {
  const bad = all.filter(({ q }) => /^watch/.test(q[0]) || (/^(find|follow|ask)/.test(q[0]) && /\b(one|two|three|four|five|\d+) hours?\b|by night|after dark|\bat night\b/i.test(q[2]))).map(({ id, st, q }) => `${id} ${st || ''}: ${q[0]} ${q[2].slice(0, 60)}`);
  assert.deepEqual(bad, []);
  const n = {}; for (const { st, q } of all) if (!st) n[q[0].split(':')[0]] = (n[q[0].split(':')[0]] || 0) + 1;
  assert.ok(n.find > 25 && n.follow > 15 && n.ask > 12, 'and what came instead is not all the one thing: ' + JSON.stringify(n));
});

test('what is to be found, or followed, can be walked to wherever it is', () => {
  const seen = new Set(), bad = [];
  for (const { q } of all) {
    const [k, at, n] = q[0].split(':'); if (!['find', 'follow'].includes(k) || seen.has(k + at + n)) continue; seen.add(k + at + n);
    const P = M.placeAt({}, at), W = worldOf(P.map), L = P.mark ? M.markOf(P, W.plan.meta[P.map].landmarks) : P;
    // from a few sides, as anyone might come to it
    let i = 0, ok = 0, tries = 0;
    for (const [dx, dz] of at === 'lake' ? [[90, 6], [65, 65], [-60, 60], [-50, -50]] : [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]]) {
      const r = P.map === 'land' && P.r > 20 && at !== 'lake' ? 2 : 1, x = Math.floor(L.x + dx * r), z = Math.floor(L.z + dz * r), g = W.groundNear(x, z, 8), y = g?.y;
      if (!g) continue;
      const p = { x: g.x + 0.5, y, z: g.z + 0.5 }, F = flood(W, p); if (F.size < 500 || (P.map === 'land' && roofed(W, g))) continue; // (up on a roof, or shut in a yard)
      if (P.x != null && dx && at !== 'crypt' && at !== 'waystation') assert.ok(M.isHere({}, at, { map: P.map, x: p.x, z: p.z }), `${at} is reached at ${p.x},${p.z}`);
      tries++;
      let s = ++i * 7919; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
      const S = lay(W, p, k, +n, { wet: at === 'lake', rnd }), where = `${q[0]} from ${dx},${dz}: ${JSON.stringify(S)}`;
      if (S?.length !== +n) { bad.push('how many: ' + where); continue; }
      const near = Math.min(...S.flatMap((a, j) => S.slice(j + 1).map((b) => Math.hypot(a[0] - b[0], a[2] - b[2]))));
      for (const a of S) if (!F.has(a[0] * 4096 + a[2]) || !W.standable(...a) || !bodyFits(W, a[0] + 0.5, a[1], a[2] + 0.5)) bad.push('out of reach: ' + where);
      if (near >= 4) ok++; else if (near < 2) bad.push('one on top of another: ' + where);
    }
    if (!tries) bad.push('nowhere to stand: ' + q[0]); else if (!ok) bad.push('all in a heap: ' + q[0]);
  }
  assert.ok(seen.size > 25); assert.deepEqual(bad, []);
});

test('a waiting quest from before is the new one, or done if it was', () => {
  const q = (id, i, tier, progress) => ({ id: `mt_${id}_${tier}_${i}`, mentor: id, cls: tier === 2 ? M.wakeOf(id) : id, title: 'Old words (2 of 3)', desc: 'Three hours', state: 'active', kind: 'mentor', progress, target: { do: 'watch', at: 'tob', n: 3, night: true } });
  const S = { t: 0, quests: [q('jb_knight', 0, 1, 0.5), q('ja_beast_tamer', 1, 2, 2.4), q('jb_ranger', 1, 1, 3)], npcs: { a: { id: 'a', place: 'erantel' }, b: { id: 'b', place: 'erantel' } }, player: {} };
  assert.equal(M.renew(S).length, 2);
  assert.deepEqual(S.quests[0].target, { do: 'ask', at: 'erantel', n: 2, asked: [] }, 'and no more people than there are');
  assert.equal(S.quests[0].title, WORDS.jb_knight.quests[0][1] + ' (2 of 3)'); assert.equal(S.quests[0].desc, WORDS.jb_knight.quests[0][2]);
  assert.equal(S.quests[1].target.do, 'follow'); assert.equal(S.quests[1].progress, 0);
  assert.ok(M.questDone(S, S.quests[2]), 'hours already sat out are not asked for again');
  assert.equal(M.renew(S).length, 0, 'once');
  // asked, each of them once, and only where they are
  const Q = S.quests[0], here = { map: 'land', x: 745, z: 700 };
  assert.equal(M.toAsk(S, S.npcs.a, here), Q); assert.equal(M.toAsk(S, { id: 'c', place: 'carne' }, { map: 'land', x: 470, z: 440 }), null);
  assert.equal(M.asked(S, Q, S.npcs.a), WORDS.jb_knight.quests[0][4][1]); assert.equal(M.toAsk(S, S.npcs.a, here), null);
  assert.equal(M.asked(S, Q, S.npcs.b), WORDS.jb_knight.quests[0][4][2]); assert.ok(M.questDone(S, Q)); assert.equal(M.toAsk(S, { id: 'd', place: 'erantel' }, here), null);
});

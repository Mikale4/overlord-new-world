// A fight that drags on (rpg/combat.js RAMP). The owner: "every 5 rounds damage will be increased by 15%. This goes
// for everyone on the battlefield", then "the damage increase should be after round 20 ... it should still be 15."
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 };
const { Battle, unitFromMonster, rampAt } = await import('../js/rpg/combat.js');

const grid = (w = 13, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const fight = () => {
  const mk = (side) => { const u = unitFromMonster('ogre', side, { lvl: 30 }); u.hp = u.maxHp = 100000; return u; };
  return new Battle({ grid: grid(), seed: 7, allies: [mk('ally')], enemies: [mk('enemy')], inv: [] });
};
const dealTo = (b, round) => {
  const out = [];
  for (let i = 0; i < 2000 && b.round < round; i++) { const u = b.next(); out.push(...b.events); b.events.length = 0; if (!u) break; if (b.round >= round) break; b.endTurn(u); out.push(...b.events); b.events.length = 0; }
  return out;
};

test('nothing changes up to round 24; then +15% at 25, 30, 35 and on', () => {
  for (const r of [0, 1, 20, 21, 24]) assert.equal(rampAt(r), 1, `round ${r}`);
  assert.equal(rampAt(25), 1.15); assert.equal(rampAt(29), 1.15);
  assert.equal(rampAt(30), 1.3); assert.ok(Math.abs(rampAt(35) - 1.45) < 1e-9); assert.ok(Math.abs(rampAt(80) - 2.8) < 1e-9);
});

test('everyone on the field hits harder, either side, and so do fire, poison and the ground', () => {
  const b = fight(), [a, e] = b.units;
  const hit = (t, src, o) => b.damage(t, 100, 'true', src, o);
  assert.equal(hit(e, a), 100); assert.equal(hit(a, e), 100);
  b.round = 30;
  assert.equal(hit(e, a), 130, 'yours'); assert.equal(hit(a, e), 130, 'theirs');
  assert.equal(hit(a, null, { dot: true }), 130, 'what lingers'); assert.equal(hit(e, null, { env: true }), 130, 'the ground');
  assert.equal(hit(a, e, { grown: true }), 100, 'a share of a blow already grown is not grown twice');
});

test('lightning arcing on through the water takes half of the blow, grown once', () => {
  const b = new Battle({ grid: grid(), seed: 3, allies: [unitFromMonster('ogre', 'ally', { lvl: 30 })], enemies: [0, 1].map(() => unitFromMonster('ogre', 'enemy', { lvl: 30 })), inv: [] });
  const [a, x, y] = b.units;
  for (const u of [x, y]) { u.hp = u.maxHp = 100000; u.resist = {}; u.statuses.push({ id: 'wet', turns: 9 }); }
  [y.x, y.z] = [x.x, x.z + 1];
  b.round = 25; b.events.length = 0;
  b.damage(x, 1000, 'lightning', a, { spell: true });
  const got = b.events.filter((v) => v.type === 'damage').map((v) => v.amount);
  assert.equal(got[0], 1725); // 1000 x 1.5 (soaked) x 1.15
  assert.equal(got[1], Math.round(Math.round(1725 * 0.5) * 1.5), 'half of it, soaked too, and not x1.15 again');
});

test('the rise is told once each time, as the round comes round', () => {
  const b = fight();
  const said = dealTo(b, 36).filter((e) => e.type === 'ramp').map((e) => e.pct);
  assert.deepEqual(said, [15, 30, 45]);
});

test('the forecast and Auto count it', () => {
  const b = fight(), [a, e] = b.units;
  [a.x, a.z, e.x, e.z] = [5, 5, 6, 5];
  const was = b.forecast(a, e, 'attack'), exp = b.plainHit(a, e), kill = b.expectedHit(a, e);
  b.round = 40;
  const now = b.forecast(a, e, 'attack');
  assert.ok(Math.abs(now.max / was.max - 1.6) < 0.06, `${was.max} -> ${now.max}`);
  assert.ok(now.notes.includes('Long fight +60%'));
  assert.ok(Math.abs(b.plainHit(a, e) / exp - 1.6) < 1e-9);
  assert.ok(Math.abs(b.expectedHit(a, e) / kill - 1.6) < 1e-6);
});

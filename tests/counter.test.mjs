// Counter-attacks: who gets a chance to strike back (race by calling, class passives, shields), the +50% of being On
// Guard, and stances that are meant to last 2 turns (Instant Counter, Heavy Fortress) really lasting 2 turns.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { CANON_MARTIAL } from '../js/data/canon_magic.js';

const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const char = (race, cls, equip = {}) => {
  const c = CH.newCharacter({ name: race, race, cls, isPlayer: true, attrs: { str: 14, dex: 14, con: 12, int: 10, wis: 10, cha: 10 } });
  for (const k of Object.keys(c.equip)) c.equip[k] = null;
  Object.assign(c.equip, equip);
  return c;
};
const near = (a, b) => Math.abs(a - b) < 1e-9;

test('the races that strike back, by calling', () => {
  const cases = [['lizardman', 'fighter', 0.15], ['insectoid', 'fighter', 0.15], ['insectoid', 'monk', 0.15], ['lizardman', 'monk', 0.1], ['dark_elf', 'fighter', 0.1], ['slime', 'fighter', 0.1], ['human', 'fighter', 0], ['lizardman', 'mage', 0]];
  for (const [race, cls, want] of cases) assert.ok(near(CH.derived(char(race, cls)).counter, want), `${race} ${cls}: ${CH.derived(char(race, cls)).counter}`);
  // a spiked shield adds its 10% to the race's
  assert.ok(near(CH.derived(char('lizardman', 'fighter', { main: 'longsword_iron', off: 'spiked_shield' })).counter, 0.25));
});

test('a blow from an adjacent foe can be answered; a bow-holder never counters', () => {
  const u = unitFromChar(char('human', 'fighter', { main: 'longsword_iron' }), 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = new Battle({ grid: grid(), seed: 5, allies: [u], enemies: [g], inv: [] });
  u.x = 4; u.z = 4; g.x = 5; g.z = 4; u.hp = u.maxHp = 99999; g.hp = g.maxHp = 99999;
  u.s.counter = 1; g.s.acc = 999;
  b.cur = g; g.acted = g.moved = false; b.events.length = 0;
  b.act(g, 'attack', u.x, u.z);
  assert.ok(b.events.some((e) => e.react === 'counter' && e.uid === u.uid), 'struck back');
  u.s.ranged = true;
  b.cur = g; g.acted = g.moved = false; b.events.length = 0;
  b.act(g, 'attack', u.x, u.z);
  assert.ok(!b.events.some((e) => e.react === 'counter'), 'not with a bow in hand');
});

test('a blow you dodge can be answered too: evasion and counters work together', () => {
  let seen = false;
  for (let seed = 1; seed < 60 && !seen; seed++) {
    const u = unitFromChar(char('human', 'fighter', { main: 'longsword_iron' }), 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
    const b = new Battle({ grid: grid(), seed, allies: [u], enemies: [g], inv: [] });
    u.x = 4; u.z = 4; g.x = 5; g.z = 4; u.hp = u.maxHp = 99999; g.hp = g.maxHp = 99999;
    u.s.counter = 1; u.s.eva = 999; // the goblin hits 5% of the time at best
    b.cur = g; g.acted = g.moved = false; b.events.length = 0;
    b.act(g, 'attack', u.x, u.z);
    const missed = b.events.some((e) => e.type === 'miss' && e.uid === u.uid && e.src === g.uid);
    if (!missed) continue;
    assert.equal(u.hp, u.maxHp, 'the dodged blow did no harm');
    const c = b.events.find((e) => e.react === 'counter' && e.uid === u.uid);
    assert.ok(c, 'the dodged blow was answered');
    assert.match(c.text, /slips the blow and counters/);
    seen = true;
  }
  assert.ok(seen, 'found a dodged blow');
});

test('a counter drains like any blow of your own, but not from the undead', () => {
  for (const [foe, drains] of [['goblin', true], ['skeleton', false]]) {
    let u, back = 0, drunk;
    for (let seed = 1; seed < 40 && !(back > 0); seed++) { // a hit is never surer than 98%: find a fight where the counter lands
      u = unitFromChar(char('human', 'fighter', { main: 'longsword_iron' }), 'ally');
      const g = unitFromMonster(foe, 'enemy', { lvl: 1 });
      const b = new Battle({ grid: grid(), seed, allies: [u], enemies: [g], inv: [] });
      u.x = 4; u.z = 4; g.x = 5; g.z = 4; u.maxHp = 99999; u.hp = 50000; g.hp = g.maxHp = 99999;
      u.s.counter = 1; u.s.drain = 0.5; u.s.acc = g.s.acc = 999;
      drunk = [];
      const d0 = b.drink.bind(b);
      b.drink = (x, n) => { drunk.push([x.uid, n]); return d0(x, n); };
      b.cur = g; g.acted = g.moved = false; b.events.length = 0;
      const gHp = g.hp;
      b.act(g, 'attack', u.x, u.z);
      back = b.events.some((e) => e.react === 'counter' && e.uid === u.uid) ? gHp - g.hp : 0;
    }
    assert.ok(back > 0, `${foe}: struck back, and the counter landed`);
    if (drains) assert.deepEqual(drunk, [[u.uid, Math.round(back * 0.5)]], 'healed by half the counter');
    else assert.deepEqual(drunk, [], 'nothing drained from the undead');
  }
});

test('Instant Counter and Heavy Fortress hold for 2 turns, as they say; a plain guard for 1', () => {
  for (const [id, stance] of [['instant_counter', 'guard'], ['heavy_fortress', 'fortress']]) {
    assert.match(CANON_MARTIAL[id].desc, /2 turns/);
    assert.ok(CANON_MARTIAL[id].selfStatus.some(([s, , n]) => s === stance && n === 2));
    const u = unitFromChar(char('human', 'mage'), 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
    const b = new Battle({ grid: grid(), seed: 1, allies: [u], enemies: [g], inv: [] });
    b.cur = u; u.acted = true;
    b.applyStatus(u, u, stance, 1, 2);
    b.endTurn(u);
    assert.ok(b.has(u, stance), `${id}: through the first round`);
    b.startTurn(u); b.cur = u; u.acted = true; b.endTurn(u);
    assert.ok(b.has(u, stance), `${id}: still there through the second round`);
    b.startTurn(u);
    assert.ok(!b.has(u, stance), `${id}: gone on the turn after that`);
  }
  // a fighter who ends a turn without acting is On Guard until their next turn, no longer
  const f = unitFromChar(char('human', 'fighter', { main: 'longsword_iron' }), 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = new Battle({ grid: grid(), seed: 1, allies: [f], enemies: [g], inv: [] });
  b.cur = f; f.acted = false; b.endTurn(f);
  assert.ok(b.has(f, 'guard'));
  b.startTurn(f);
  assert.ok(!b.has(f, 'guard'));
});

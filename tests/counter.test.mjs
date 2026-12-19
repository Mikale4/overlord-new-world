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

// (everyone hard to kill, so a fight is only the blows in it)
const place = (list) => { for (const [v, x, z] of list) { v.x = x; v.z = z; v.hp = v.maxHp = 99999; } };
const countersBy = (b, v) => b.events.filter((e) => e.react === 'counter' && e.uid === v.uid);
const go = (b, a, id, x, z) => { b.cur = a; a.acted = a.moved = false; b.events.length = 0; b.act(a, id, x, z, { free: true }); };
// (only a Gunner is trained to fire a gun: anyone else holding one fights with their fists)
const fighter = (side, main) => unitFromChar(char('human', main === 'musket_iron' ? 'gunner' : 'fighter', main ? { main } : {}), side);
const mage = (side) => unitFromChar(char('human', 'mage'), side);

test('any weapon answers an attack it can reach: a gun or a bow shoots back, a sword only beside you', () => {
  const run = (main, foe, dist) => {
    const u = fighter('ally', main), g = unitFromMonster(foe, 'enemy', { lvl: 1 });
    const b = new Battle({ grid: grid(15, 9), seed: 3, allies: [u], enemies: [g], inv: [] });
    place([[u, 2, 4], [g, 2 + dist, 4]]);
    u.s.counter = 1;
    go(b, g, 'attack', u.x, u.z);
    return countersBy(b, u);
  };
  assert.equal(run('longsword_iron', 'goblin', 1).length, 1, 'a sword answers the blow beside it');
  assert.equal(run('longsword_iron', 'goblin_archer', 4).length, 0, 'a sword cannot reach an archer 4 cells off');
  const gun = run('musket_iron', 'goblin_archer', 4);
  assert.equal(gun.length, 1, 'a musket shoots back at the archer');
  assert.equal(gun[0].anim, 'shoot');
  assert.match(gun[0].text, /fires back/);
  assert.equal(run('musket_iron', 'goblin', 1).length, 1, 'and at a goblin beside it');
  assert.equal(run('musket_iron', 'goblin_archer', 9).length, 0, 'but not past its range of 6');
  assert.equal(run('shortbow', 'goblin_archer', 4).length, 1, 'a bow shoots back at the archer');
  assert.equal(run('shortbow', 'goblin', 1).length, 0, 'but not at a foe beside it: a bow cannot shoot that close');
});

test('a spell or skill that harms is answered too, as far as your weapon reaches; one that only hinders is not', () => {
  const run = (main, id, dist) => {
    const u = fighter('ally', main), m = mage('enemy');
    const b = new Battle({ grid: grid(15, 9), seed: 4, allies: [u], enemies: [m], inv: [] });
    place([[u, 2, 4], [m, 2 + dist, 4]]);
    u.s.counter = 1;
    go(b, m, id, u.x, u.z);
    return countersBy(b, u).length;
  };
  assert.equal(run('longsword_iron', 'magic_arrow', 1), 1, 'a sword answers a spell cast from beside it');
  assert.equal(run('longsword_iron', 'magic_arrow', 5), 0, 'but not one cast from 5 cells off');
  assert.equal(run('musket_iron', 'magic_arrow', 5), 1, 'a musket shoots the caster 5 cells off');
  assert.equal(run('musket_iron', 'hunters_mark', 5), 0, 'a mark that does no harm draws no counter');
});

test('one chance to answer each attack, however many cuts or bolts it strikes, and only once it is over', () => {
  const u = fighter('ally', 'longsword_iron'), f = fighter('enemy', 'longsword_iron'), m = mage('enemy');
  const b = new Battle({ grid: grid(), seed: 6, allies: [u], enemies: [f, m], inv: [] });
  place([[u, 4, 4], [f, 5, 4], [m, 4, 5]]);
  u.s.counter = 1; f.s.acc = 999; m.castL = 20; // five bolts
  for (const [a, id] of [[f, 'sixfold_slash'], [m, 'magic_arrow']]) {
    go(b, a, id, u.x, u.z);
    const struck = b.events.filter((e) => e.type === 'damage' && e.uid === u.uid && e.src === a.uid);
    assert.ok(struck.length >= 4, `${id}: many blows (${struck.length})`);
    const c = countersBy(b, u);
    assert.equal(c.length, 1, `${id}: answered once`);
    assert.ok(b.events.indexOf(c[0]) > b.events.indexOf(struck.at(-1)), `${id}: after its last blow`);
  }
});

test('an area spell is answered by each foe it harms who can reach the caster, never by a friend caught in it', () => {
  const g1 = fighter('ally', 'musket_iron'), g2 = fighter('ally', 'musket_iron'), s = fighter('ally', 'longsword_iron');
  const m = mage('enemy'), friend = unitFromMonster('goblin_archer', 'enemy', { lvl: 1 });
  const b = new Battle({ grid: grid(15, 9), seed: 7, allies: [g1, g2, s], enemies: [m, friend], inv: [] });
  place([[m, 10, 4], [g1, 4, 4], [g2, 4, 5], [s, 3, 3], [friend, 5, 3]]); // all five in the 3×3 round (4, 4)
  for (const v of [g1, g2, s, friend]) { v.s.counter = 1; v.s.eva = -999; } // (the fireball catches all of them)
  go(b, m, 'fireball', 4, 4);
  for (const v of [g1, g2, s, friend]) assert.ok(b.events.some((e) => e.type === 'damage' && e.uid === v.uid && e.src === m.uid), `${v.name} was caught in it`);
  assert.equal(countersBy(b, g1).length, 1, 'a musket 6 cells off shoots back');
  assert.equal(countersBy(b, g2).length, 1, 'and so does the other');
  assert.equal(countersBy(b, s).length, 0, 'a sword cannot reach the caster');
  assert.equal(countersBy(b, friend).length, 0, 'the caster\'s own archer, burnt too, does not turn on it');
});

test('enemies answer too: a goblin archer shoots back at the mage who hurt it', () => {
  const m = mage('ally'), g = unitFromMonster('goblin_archer', 'enemy', { lvl: 1 });
  const b = new Battle({ grid: grid(15, 9), seed: 8, allies: [m], enemies: [g], inv: [] });
  place([[m, 2, 4], [g, 6, 4]]);
  g.s.counter = 1;
  go(b, m, 'magic_arrow', g.x, g.z);
  assert.equal(countersBy(b, g).length, 1);
});

test('a birdman\'s dive from the sky is never answered; its shot from the sky is', () => {
  const run = (main, dist) => {
    const d = unitFromChar(char('birdman', main === 'musket_iron' ? 'gunner' : 'fighter', { main }), 'enemy'), u = fighter('ally', 'musket_iron');
    const b = new Battle({ grid: grid(15, 9), seed: 9, allies: [u], enemies: [d], inv: [] });
    place([[u, 2, 4], [d, 2 + dist, 4]]);
    u.s.counter = 1;
    b.cur = d; d.acted = false; d.flew = true; b.events.length = 0;
    b.act(d, 'attack', u.x, u.z, { free: true });
    return countersBy(b, u).length;
  };
  assert.equal(run('longsword_iron', 1), 0, 'Stooping Dive: no counter');
  assert.equal(run('musket_iron', 3), 1, 'a shot is no dive');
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

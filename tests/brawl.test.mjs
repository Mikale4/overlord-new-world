// A fight you only watch (game/brawl.js): real blows with the battle's numbers, falls, robbers who break and run,
// and the rest played out at once when nobody is there to see.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Brawl, brawler, REACH } from '../js/game/brawl.js';
import { unitFromMonster } from '../js/rpg/combat.js';
import { MONSTERS } from '../js/data/monsters.js';
import { RNG } from '../js/core/math.js';

const guard = (x) => brawler(unitFromMonster('mercenary', 'ally', { lvl: MONSTERS.mercenary.lvl }), 'a', { x, z: 0 });
const robber = (x, lvl = 3, id = 'bandit') => brawler(unitFromMonster(id, 'enemy', { lvl }), 'b', { x, z: 14 });

test('they close in and trade blows; hits take what a battle blow would, and whoever runs out of hit points falls', () => {
  const r = new RNG(7), F = [guard(0), guard(2), robber(0), robber(2)];
  const B = new Brawl(F, () => r.float(0, 1));
  const swings = [], falls = [];
  let res = null, t = 0, firstSwing = null;
  while (!res && t < 120) {
    res = B.step(1 / 30, {
      swing: (f, tg, hit, dmg, crit) => {
        assert.ok(!f.down, 'the fallen strike no more');
        swings.push({ f, tg, hit, dmg, crit });
        firstSwing ??= Math.hypot(f.pos.x - tg.pos.x, f.pos.z - tg.pos.z);
      },
      fall: (f) => falls.push(f),
    });
    t += 1 / 30;
  }
  assert.equal(res, 'a', 'two hired guards beat two low robbers');
  assert.ok(firstSwing <= REACH + 0.3, `blows are struck up close (${firstSwing.toFixed(2)})`);
  assert.ok(t > 4, `it takes a while to watch (${t.toFixed(1)} s)`);
  assert.ok(swings.some((s) => s.hit) && swings.some((s) => !s.hit), 'some land, some miss');
  for (const s of swings.filter((q) => q.hit && !q.crit)) {
    const [a, b] = s.f.u.s.dmg, k = 20 / (20 + s.tg.u.s.def);
    assert.ok(s.dmg >= Math.floor(a * k) && s.dmg <= Math.ceil(b * k), `${s.dmg} within ${a * k}..${b * k}`);
  }
  assert.ok(falls.length >= 1 && falls.every((f) => f.down && f.hp === 0));
});

test('robbers break and run when most of them are down and they are outnumbered', () => {
  const r = new RNG(3), F = [guard(0), guard(1.5), guard(3), robber(0), robber(1.5), robber(3)];
  const B = new Brawl(F, () => r.float(0, 1)), fled = [];
  let res = null;
  for (let i = 0; i < 6000 && !res; i++) res = B.step(1 / 30, { flee: (f) => fled.push(f) });
  assert.equal(res, 'a');
  const down = F.filter((f) => f.side === 'b' && f.down).length;
  assert.ok(down >= 2, 'two of the three were cut down first');
  assert.equal(down + fled.length, 3);
});

test('strong robbers cut the guards down; with nobody to stop them it is theirs at once', () => {
  const r = new RNG(11), F = [guard(0), robber(0, 16, 'merc_captain'), robber(2, 14)];
  const B = new Brawl(F, () => r.float(0, 1));
  let res = null;
  for (let i = 0; i < 6000 && !res; i++) res = B.step(1 / 30);
  assert.equal(res, 'b');
  assert.ok(F[0].down);
  const E = new Brawl([robber(0), robber(2)], () => 0.5);
  assert.equal(E.step(1 / 30), 'b');
});

test('walked away from: the rest is played out at once, where they stand', () => {
  const r = new RNG(5), F = [guard(0), guard(2), robber(0, 5), robber(2, 5), robber(4, 5, 'bandit_archer')];
  const B = new Brawl(F, () => r.float(0, 1));
  for (let i = 0; i < 30; i++) B.step(1 / 30);
  const res = B.finish();
  assert.ok(res === 'a' || res === 'b');
  assert.equal(B.result(), res);
  // an archer keeps its distance and still shoots
  const arch = F[4];
  assert.ok(arch.ranged && arch.reach > REACH);
});

// What a member's character does while they are offline, in a co-op world (game/coopaway.js): the hours of training
// and work, the board's fights (the very fight that can be watched), what others can take from it, and the summary
// on return.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newCharacter, addClassLevel, gainXP, totalLevel, xpToNext } from '../js/rpg/character.js';
import { startingKit } from '../js/data/kits.js';
import { unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { boutUnseen, boutBattle, flatFloor, boutCentre, fightOut } from '../js/rpg/arena.js';
import { connectGrid } from '../js/rpg/combat.js';
import { heightAt, settlementAt } from '../js/world/geo.js';
import { regionKeyAt } from '../js/sim/hunting.js';
import { DAY, HOUR, dayOf } from '../js/sim/time.js';

const A = await import('../js/game/coopaway.js');

const hero = (cls, lvl, id) => {
  const c = newCharacter({ fixedKit: true, rollSeed: 77, name: id || cls, race: 'human', cls, equip: startingKit('human', cls).equip, attrs: { str: 15, dex: 13, con: 14, int: 12, wis: 12, cha: 10 } });
  for (let i = 1; i < lvl; i++) { gainXP(c, 1e6); addClassLevel(c, cls); }
  c.pendingLevels = 0; c.xp = 0;
  if (id) c.id = id;
  return c;
};
const kitOf = (...chars) => ({ chars: chars.map((c, i) => ({ ...JSON.parse(JSON.stringify(c)), isPlayer: i === 0 })) });
const g = { monsterAlly: () => { throw new Error('no monster companions here'); } };
const noon = (d = 1) => d * DAY + 12 * HOUR;

test('awake from 6 am to 10 pm; asleep, nothing happens', () => {
  assert.equal(A.awake(DAY + 5 * HOUR), false);
  assert.equal(A.awake(DAY + 6 * HOUR), true);
  assert.equal(A.awake(DAY + 21.9 * HOUR), true);
  assert.equal(A.awake(DAY + 22 * HOUR), false);
  const e = { name: 'Ren', act: 'train', kit: kitOf(hero('fighter', 3)), coin: 100 };
  assert.equal(A.stepHour(g, e, 'k', DAY + 2 * HOUR), e, 'at 2 am it sleeps');
  const ea = { ...e, act: 'away' };
  assert.equal(A.stepHour(g, ea, 'k', noon()), ea, 'away: nothing');
});

test('training: a share of each one\'s next level, every waking hour, kept until they come back', () => {
  const p = hero('fighter', 4), c = hero('cleric', 2, 'comp1');
  let e = { name: 'Ren', act: 'train', kit: kitOf(p, c), coin: 50 };
  for (let h = 0; h < 10; h++) e = A.stepHour(g, e, 'k', noon() + h * HOUR - 4 * HOUR);
  assert.equal(e.hrs.train, 10);
  assert.equal(e.got.xp.player, 10 * Math.round(xpToNext(totalLevel(p)) * A.TRAIN_RATE));
  assert.equal(e.got.xp.comp1, 10 * Math.round(xpToNext(totalLevel(c)) * A.TRAIN_RATE));
  assert.ok(A.pending(e));
  // a day's training is well under a level: playing is always better
  assert.ok(e.got.xp.player < xpToNext(totalLevel(p)) / 2);
});

test('working: a labourer\'s pay by level, every waking hour', () => {
  let e = { name: 'Ren', act: 'work', kit: kitOf(hero('fighter', 5)), coin: 0 };
  for (let h = 0; h < 16; h++) e = A.stepHour(g, e, 'k', DAY + (6 + h) * HOUR);
  assert.equal(e.hrs.work, 16);
  assert.equal(e.got.coin, 16 * A.workPay(5));
  assert.equal(A.carried(e), 16 * A.workPay(5));
});

test('hunting spots: level open ground a walk out of E-Rantel, clear of every settlement', () => {
  const spots = A.huntSpots();
  assert.ok(spots.length > 50, `${spots.length} spots`);
  for (const s of spots.slice(0, 80)) {
    assert.ok(!settlementAt(s.x, s.z, 40));
    assert.ok(regionKeyAt(s.x, s.z, false));
    let lo = Infinity, hi = -Infinity;
    for (let dz = -5; dz <= 5; dz++) for (let dx = -6; dx <= 6; dx++) { const h = Math.floor(heightAt(s.x + dx, s.z + dz)); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    assert.ok(hi - lo <= 1, 'level ground');
  }
});

test('a bout fought unseen does not depend on how high its floor stands, and is the same every time', () => {
  const mk = () => ({ a: [unitFromChar(hero('fighter', 4), 'ally', { controlled: false, uid: 'h1' }), unitFromChar(hero('cleric', 3), 'ally', { controlled: false, uid: 'h2' })], b: [0, 1, 2].map((i) => unitFromMonster('wolf', 'enemy', { lvl: 2, uid: 'w' + i })) });
  const r = [20, 57, 33].map((y) => { const u = mk(); return boutUnseen({ x: 700, y, z: 420 }, u.a, u.b, { seed: 4242, sun: true }); });
  assert.deepEqual(r[0], r[1]);
  assert.deepEqual(r[0], r[2]);
  // and boutUnseen is boutBattle on a level floor, fought out
  const u = mk(), grid = flatFloor(700, 420, 20), c = boutCentre(grid, { x: 700, z: 420 });
  connectGrid(grid, c.x, c.z);
  assert.deepEqual(fightOut(boutBattle(grid, c, u.a, u.b, { seed: 4242, sun: true })), r[0]);
});

test('the board: only groups rated Fair or easier, fought and paid at half', () => {
  const p = hero('fighter', 6), c = hero('cleric', 5, 'comp1');
  let e = { name: 'Ren', act: 'board', kit: kitOf(p, c), coin: 1000 };
  let fights = 0, wins = 0, last = null;
  for (let h = 0; h < 16 * 6; h++) {
    const t = DAY + (6 + (h % 16)) * HOUR + Math.floor(h / 16) * DAY;
    e = A.stepHour(g, e, 'k', t);
    if (e.fight && e.fight !== last) {
      last = e.fight; fights++;
      if (e.fight.won) wins++;
      assert.ok(e.fight.foes.length >= 1 && e.fight.seed > 0);
      // replayed from its record, the fight comes out the same: what someone watching sees is what happened
      const f = e.fight;
      const again = boutUnseen({ x: f.x, y: 40, z: f.z }, A.kitUnits(g, e.kit, 'k', 'ally', A.fightCtx(f)), A.foeUnitsOf(f.foes), { seed: f.seed, sun: f.sun });
      assert.equal(again.winner === 'a', f.won);
      assert.equal(again.rounds, f.rounds);
    }
  }
  assert.ok(fights >= 10, `${fights} fights in 6 days`);
  assert.ok(wins / fights >= 0.75, `won ${wins} of ${fights}: only fights the danger rating calls safe`);
  assert.equal(e.fights.won + e.fights.lost, fights);
  // nothing split, and each paid by their own level: the level 5 cleric learns at least as much as the level 6 fighter
  assert.ok(e.got.xp.player > 0 && e.got.xp.comp1 >= e.got.xp.player, 'each by their own level');
  const G = A.fightGains(e.kit, [['wolf', 2], ['wolf', 2]]);
  assert.ok(G.xp > 0 && G.coin >= 0);
});

test('beaten: sent home to rest, a twentieth of its purse lost', () => {
  // a lone beginner takes on what the danger rating calls Fair, and Fair is lost now and then
  const base = { name: 'Ren', act: 'board', kit: kitOf(hero('fighter', 1)), coin: 2000 };
  let lost = null, fights = 0;
  for (let k = 0; k < 300 && !lost; k++) {
    const n = A.stepHour(g, base, 'k' + k, DAY * (1 + k) + 10 * HOUR);
    if (n.fight) fights++;
    if (n.fight && !n.fight.won) lost = n;
  }
  assert.ok(lost, `a loss in ${fights} fights`);
  assert.equal(lost.lost, Math.floor(2000 * A.KO_SHARE));
  assert.ok(lost.ko > lost.fight.t + A.FIGHT_SHOW, 'it rests once the fight is over');
  assert.match(lost.log.at(-1), /beaten by .*sent back to where you slept/);
  assert.equal(A.stepHour(g, lost, 'k', lost.fight.t + 2 * HOUR), lost, 'resting: nothing happens');
});

test('taking money from a character away: 5% beaten, up to 2% picked, once a day for each player', () => {
  const t = noon(3);
  const e = { name: 'Ren', act: 'work', kit: kitOf(hero('fighter', 3)), coin: 1000, got: { coin: 200 }, lost: 0 };
  const ko = A.takeFrom(e, 'p1', 'Alda', 'ko', t);
  assert.equal(ko.coin, Math.floor(1200 * A.KO_SHARE));
  assert.equal(ko.entry.taken.p1, dayOf(t));
  assert.ok(ko.entry.ko > t, 'sent home to rest');
  assert.match(ko.entry.log.at(-1), /Alda attacked you and won/);
  const twice = A.takeFrom(ko.entry, 'p1', 'Alda', 'pick', t + HOUR);
  assert.ok(twice.why && !twice.entry, 'once a day');
  const other = A.takeFrom(ko.entry, 'p2', 'Kel', 'pick', t + HOUR, () => 1);
  assert.ok(other.coin > 0 && other.coin <= Math.floor(A.carried(ko.entry) * A.PICK_SHARE));
  assert.match(other.entry.log.at(-1), /someone picked your pocket/);
  const tomorrow = A.takeFrom(other.entry, 'p1', 'Alda', 'pick', t + DAY);
  assert.ok(tomorrow.coin >= 0 && tomorrow.entry, 'the next day, again');
  assert.deepEqual(Object.keys(tomorrow.entry.taken), ['p1'], 'yesterday\'s are forgotten');
});

test('back: what it gained and lost, and the entry cleared of it', () => {
  const e = { name: 'Ren', act: 'train', coin: 300, got: { xp: { player: 40, comp1: 30 }, coin: 25 }, lost: 10, log: ['Day 2: beat a wolf'], hrs: { train: 5, work: 0 }, fights: { won: 1, lost: 0 }, taken: { p1: 2 } };
  const r = A.settleReturn(e);
  assert.deepEqual(r.xp, { player: 40, comp1: 30 });
  assert.equal(r.coin, 25); assert.equal(r.lost, 10);
  assert.deepEqual(r.log, ['Day 2: beat a wolf']);
  assert.ok(r.lines.some((l) => /Trained for 5 hours/.test(l)));
  assert.ok(r.lines.some((l) => /1 won, 0 lost/.test(l)));
  assert.equal(A.pending(r.entry), false);
  assert.deepEqual(r.entry.taken, { p1: 2 }, 'who took what today stays: once a day holds');
});

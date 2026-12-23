// The round counter on the battle screen and the Skip offered in a long fight (rpg/combat.js countRound,
// game/battleview.js roundNow, canSkip). The owner: "if the fight is taking way too long, even some several rounds
// there should eventually appear a skip button. also there should be a round counter on screen".
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 };
const { Battle, unitFromMonster } = await import('../js/rpg/combat.js');
const { BattleView } = await import('../js/game/battleview.js');

const grid = (w = 13, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const fight = (n = 2) => {
  const allies = Array.from({ length: n }, () => unitFromMonster('ogre', 'ally', { lvl: 30 }));
  const enemies = Array.from({ length: n }, () => unitFromMonster('ogre', 'enemy', { lvl: 30 }));
  return new Battle({ grid: grid(), seed: 7, allies, enemies, inv: [] });
};
// turns are dealt (and ended at once) until the battle reaches the given round, noting who had a turn in each
const dealTo = (b, round) => {
  const by = {};
  for (let guard = 0; guard < 500; guard++) {
    const u = b.next(); b.events.length = 0;
    if (!u || b.round > round) break;
    (by[b.round] ||= []).push(u.uid);
    b.endTurn(u); b.events.length = 0;
  }
  return by;
};

test('a round ends once everyone on the field has had a turn in it', () => {
  const b = fight(2);
  assert.equal(b.round, 0, 'no turn yet');
  const by = dealTo(b, 3);
  for (const r of [1, 2, 3]) assert.deepEqual([...new Set(by[r])].sort(), b.units.map((u) => u.uid).sort(), `round ${r}: all four`);
});

test('one quick enough to come round again takes that turn in the same round', () => {
  const b = fight(1);
  const [fast, slow] = b.units;
  fast.s.speed = slow.s.speed * 3;
  const by = dealTo(b, 3);
  for (const r of [1, 2, 3]) {
    assert.equal(by[r].filter((x) => x === slow.uid).length, 1, `round ${r}: the slow one once`);
    assert.ok(by[r].filter((x) => x === fast.uid).length >= 2, `round ${r}: the fast one more than once`);
  }
});

test('the fallen and the props do not hold a round open', () => {
  const b = fight(2);
  dealTo(b, 1);
  b.units[1].alive = false; // falls in round 1
  b.units[2].prop = true; // a guardian's keg: never takes a turn
  const by = dealTo(b, 3);
  assert.ok(by[2] && by[3], 'the rounds go on');
  assert.ok(!by[3].includes(b.units[1].uid) && !by[3].includes(b.units[2].uid));
});

test('the count packs as plain data, as a co-op battle is sent (game/coopbattle.js pack)', () => {
  const b = fight(2);
  dealTo(b, 2);
  const f = JSON.parse(JSON.stringify({ round: b.round, roundIn: b.roundIn }));
  assert.equal(f.round, b.round);
  assert.deepEqual(f.roundIn, b.roundIn);
});

test('Skip: at once for a bout watched from the stands, only from round 30 in a fight of yours, never in a shared one', () => {
  const v = Object.create(BattleView.prototype);
  v.b = { state: 'active', round: 3, turn: 12 }; v.watch = null; v.over = false; v.skip = false; v.auto = false;
  assert.equal(v.roundNow(), 3);
  assert.equal(v.canSkip(), false, 'round 3: not yet');
  v.b.round = 29; v.auto = true;
  assert.equal(v.canSkip(), false, 'round 29, even on Auto: not yet');
  v.b.round = 30; v.auto = false;
  assert.equal(v.canSkip(), true, 'round 30: offered');
  v.skipStuck = true;
  assert.equal(v.canSkip(), false, 'a skip that gave up on a stand-off is not offered again');
  v.skipStuck = false;
  v.b.shared = true;
  assert.equal(v.canSkip(), false, 'a co-op fight shared with other players: everyone plays the same turns');
  v.b = { state: 'active', round: 1, turn: 2 }; v.watch = { nameA: 'A', nameB: 'B' }; v.watchN = 2;
  assert.equal(v.canSkip(), true, 'a bout from the stands: at once');
  assert.equal(v.roundNow(), 1, 'a bout counts as its bell does');
  v.watch.play = true; v.auto = true;
  assert.equal(v.canSkip(), false, 'your own bout (the Ranked Ladder), even on Auto: not in round 1');
  v.b.turn = 2 * 30;
  assert.equal(v.canSkip(), true, 'your own bout in round 30');
  v.over = true;
  assert.equal(v.canSkip(), false, 'over');
});

test('a skip tells a stand-off from a fight that only drags: ground lost is a new low on either side', () => {
  const v = Object.create(BattleView.prototype);
  const A = { side: 'ally', alive: true, hp: 1000, maxHp: 1000 }, E = { side: 'enemy', alive: true, hp: 3000, maxHp: 3000 };
  v.b = { state: 'active', round: 40, units: [A, E] }; v.watch = null;
  v.skipLow = {}; v.skipMoved = 40;
  assert.equal(v.skipProgress(), 0);
  // a drag: the foe loses 15 a round, a new 1% low every few rounds, so the count never runs far
  let worst = 0;
  for (let r = 41; r <= 200; r++) { v.b.round = r; E.hp -= 15; worst = Math.max(worst, v.skipProgress()); }
  assert.ok(worst < 5, `a fight that drags keeps losing ground (longest wait ${worst})`);
  // a stand-off: blows taken and healed back, nobody falls
  assert.equal(E.hp, 600);
  for (let r = 201; r <= 300; r++) { v.b.round = r; E.hp = r % 2 ? 590 : 620; A.hp = r % 2 ? 995 : 1000; v.skipProgress(); }
  assert.ok(v.skipProgress() >= 100, 'a hundred rounds with no ground lost');
  // a summon falling (or coming and going) is not ground lost
  v.b.units.push({ side: 'ally', alive: false, hp: 0, maxHp: 500, summoner: 'x' });
  v.b.round = 301;
  assert.ok(v.skipProgress() >= 60);
  // one of the side falling is
  v.b.units.push({ side: 'enemy', alive: false, hp: 0, maxHp: 800 });
  v.b.round = 302;
  assert.equal(v.skipProgress(), 0);
});

// The casting time of super-tier magic (#426, rpg/supercast.js): drawn out until the caster's next turn, broken by enough
// damage and by nothing else, and not needed after an hourglass.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromMonster } from '../js/rpg/combat.js';
import { SUPER_BREAK } from '../js/data/canon_magic.js';
import { SUPER_REST } from '../js/rpg/tombarts.js';
import { ABILITIES, STATUS_NAMES, STATUS_HELP, abilityFacts } from '../js/data/abilities.js';
import { battleHash } from '../js/game/coopbattle.js';

const flatGrid = (w = 21, h = 21) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
function fight(n = 1, o = {}) {
  const T = unitFromMonster('ainz', 'enemy', { uid: 'ainz' }), F = Array.from({ length: n }, (_, i) => unitFromMonster('troll', 'ally', { lvl: 90, uid: 'f' + i }));
  const b = new Battle({ grid: flatGrid(), seed: o.seed || 5, allies: F, enemies: [T], inv: o.inv || [] });
  T.x = 10; T.z = 14; F.forEach((u, i) => { u.x = 8 + i * 2; u.z = 8; u.maxHp = u.hp = 1e6; u.immune = [...(u.immune || []), 'death']; });
  b.cur = T;
  const said = []; const emit = b.emit.bind(b); b.emit = (e) => { said.push(e); return emit(e); };
  return { b, T, F, f: F[0], said };
}
const mine = (b, u) => { b.cur = u; u.acted = false; u.moved = false; b.startTurn(u); }; // u's turn comes round

test('it is drawn out, and goes off at the start of the caster\'s next turn, which is then theirs', () => {
  const { b, T, f, said } = fight();
  assert.ok(b.act(T, 'fallen_down', f.x, f.z));
  assert.equal(f.hp, f.maxHp, 'nothing yet');
  assert.ok(T.casting && T.casting.id === 'fallen_down' && b.has(T, 'casting'));
  assert.equal(T.casting.need, Math.round(T.maxHp * SUPER_BREAK));
  assert.ok(T.acted && !b.canMove(T), 'it takes the turn, and they stand where they are');
  assert.ok(said.some((e) => e.type === 'act' && e.gather && e.ability === 'fallen_down'));
  T.acted = false; T.moved = false; assert.equal(b.canUse(T, 'attack'), 'Casting'); assert.ok(!b.canMove(T), 'nor with a turn given back');
  b.endTurn(T); said.length = 0;
  mine(b, T);
  assert.ok(f.hp < f.maxHp, 'it goes off'); assert.ok(!T.casting && !b.has(T, 'casting'));
  assert.ok(said.some((e) => e.type === 'act' && !e.gather && e.ability === 'fallen_down'));
  assert.ok(!T.acted && b.canMove(T) && !b.canUse(T, 'reality_slash'), 'and the turn is his');
  assert.equal(b.taSuperWait(T), SUPER_REST, 'the wait is counted from when it went off');
  assert.equal(T.uses.fallen_down, 1); assert.equal(T.superCast, 1);
});

test('damage short of the threshold does not break it; enough, in however many blows, does', () => {
  const { b, T, f, said } = fight();
  b.act(T, 'fallen_down', f.x, f.z);
  const need = T.casting.need;
  b.damage(T, Math.floor(need / 2), 'true', f); assert.ok(T.casting, 'half of it: he casts on');
  b.damage(T, need - Math.floor(need / 2) - 1, 'true', f); assert.ok(T.casting && T.casting.took === need - 1, 'one short');
  b.damage(T, 1, 'true', f);
  assert.ok(!T.casting && !b.has(T, 'casting'));
  assert.ok(said.some((e) => e.type === 'castbreak' && e.uid === 'ainz'));
  b.endTurn(T); mine(b, T);
  assert.equal(f.hp, f.maxHp, 'it never goes off');
  assert.match(String(b.canUse(T, 'fallen_down')), /Already used/); assert.match(String(b.canUse(T, 'pantheon')), /more rounds/, 'spent for nothing, and the wait all the same');
});

test('what a shield takes does not count, and a blow that kills him ends it', () => {
  const { b, T, f } = fight();
  b.act(T, 'fallen_down', f.x, f.z);
  T.statuses.push({ id: 'shield', turns: 5, value: 1e5 });
  b.damage(T, T.casting.need * 2, 'true', f); assert.ok(T.casting && T.casting.took === 0);
  T.statuses = T.statuses.filter((s) => s.id !== 'shield'); T.undying = 0; T.immortal = 0;
  b.kill(T, f); assert.equal(T.casting, null);
});

test('nothing but damage breaks it: stunned when it is due, he holds it until he can act', () => {
  const { b, T, f } = fight();
  b.act(T, 'fallen_down', f.x, f.z);
  T.statuses.push({ id: 'stun', turns: 1 }); b.endTurn(T);
  T.statuses.push({ id: 'stun', turns: 1 });
  mine(b, T); assert.ok(b.skipTurn, 'the turn is lost'); b.skipTurn = false; assert.ok(T.casting && f.hp === f.maxHp, 'the spell is not');
  b.endTurn(T, true); T.statuses = T.statuses.filter((s) => s.id !== 'stun');
  mine(b, T); assert.ok(f.hp < f.maxHp);
});

test('it follows the one it was meant for, and is laid over as many of the others as it can take in', () => {
  const { b, T, F } = fight(3);
  F[0].x = 5; F[0].z = 8; F[1].x = 15; F[1].z = 8; F[2].x = 16; F[2].z = 9;
  b.act(T, 'fallen_down', 5, 8);
  assert.equal(T.casting.tuid, 'f0');
  F[0].x = 12; F[0].z = 6; // away, and to where the others are
  const at = b.superAim(T, ABILITIES.fallen_down);
  for (const f of F) assert.ok(Math.max(Math.abs(f.x - at.x), Math.abs(f.z - at.z)) <= 2, `${f.uid} is in it`);
  b.endTurn(T); mine(b, T);
  assert.ok(F[0].hp < F[0].maxHp);
  // on empty ground it stays where it was laid
  const g = fight(); g.f.x = 2; g.f.z = 2; g.b.act(g.T, 'fallen_down', 10, 9); assert.equal(g.T.casting.tuid, null); g.f.x = 12; g.f.z = 12;
  assert.deepEqual(g.b.superAim(g.T, ABILITIES.fallen_down), { x: 10, z: 9 });
  // what is called up comes to a free cell, though somebody stands on the one chosen
  const p = fight(); p.b.act(p.T, 'pantheon', 10, 11); p.f.x = 10; p.f.z = 11; p.b.endTurn(p.T); mine(p.b, p.T);
  assert.equal(p.b.units.filter((u) => u.summoner === 'ainz' && u.alive).length, 6);
});

test('after an hourglass the next one goes off at once, and only that one', () => {
  const { b, T, f } = fight();
  b.act(T, 'cash_hourglass', T.x, T.z); assert.ok(T.hurry && !T.acted);
  b.act(T, 'fallen_down', f.x, f.z); assert.ok(f.hp < f.maxHp && !T.casting && !T.hurry);
  b.round += SUPER_REST; T.acted = false; b.act(T, 'pantheon', 10, 11); assert.ok(T.casting, 'the one after it is drawn out again');
});

test('the battle ends at the start of a turn, and no more turns go by (what it provoked killed him)', () => {
  const { b, T, f } = fight();
  T.hp = 1; T.undying = 0; T.immortal = 0; T.statuses.push({ id: 'poison', turns: 3, value: 50 }); T.immune = []; T.resist = {}; T.ct = 100; f.ct = 0;
  const t0 = b.turn; b.cur = null;
  for (let i = 0; i < 5 && b.state === 'active'; i++) { const u = b.next(); if (u) b.endTurn(u, true); }
  assert.equal(b.state, 'victory'); assert.ok(b.turn - t0 <= 2 && b.round <= 2, `turn ${b.turn}, round ${b.round}`);
});

test('those who fight him see it coming: a blow at a caster is worth more, most of all the one that breaks it', () => {
  const { b, T, f } = fight();
  const C = (u) => b.aiContext(u, null), at = () => b.actionValue(f, 'attack', ABILITIES.attack, { x: f.x, z: f.z }, T.x, T.z, C(f));
  f.boss = true; f.x = 10; f.z = 13; const plain = at();
  b.act(T, 'fallen_down', f.x, f.z); b.turn++; const cast = at();
  T.casting.took = T.casting.need - 1; b.turn++; const last = at();
  assert.ok(cast > plain && last > cast, `${plain} < ${cast} < ${last}`);
});

test('it is said in words, and both ends of a shared fight would notice if they disagreed about it', () => {
  assert.ok(STATUS_NAMES.casting && STATUS_HELP.casting.includes(`${SUPER_BREAK * 100}%`));
  for (const id of ['fallen_down', 'wish_upon_a_star', 'pantheon']) { assert.ok(abilityFacts(id).some((x) => x.includes('start of your next turn') && x.includes(`${SUPER_BREAK * 100}%`)), id); assert.match(ABILITIES[id].desc, /^Super-tier\. /); }
  const { b, T, f } = fight(); b.act(T, 'fallen_down', f.x, f.z); const h = battleHash(b); T.casting.took++; assert.notEqual(battleHash(b), h);
});

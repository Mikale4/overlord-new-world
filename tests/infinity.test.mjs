// Gojo's Infinity (#457, the owner: "don't you think it should resemble more of what the anime does?" and, of a version
// paid for in MP, "running out of MP is never going to happen"): js/data/infinity.js, js/rpg/infinity.js.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
await import('../js/game/game.js');
const { INF, INF_TEXT, infHolds } = await import('../js/data/infinity.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { buildSorcerer } = await import('../js/sim/jujutsu.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const { packBattle } = await import('../js/rpg/battlepack.js');
const { assess } = await import('../js/rpg/threat.js');
const CH = await import('../js/rpg/character.js');
const { fullText } = await import('../js/data/kitlang.js');

const flat = () => ({ w: 14, h: 14, blocked: new Uint8Array(196), height: new Float32Array(196), water: new Uint8Array(196), ox: 0, oz: 0, blockH: 1 });
const unit = (id, side, lvl = 70) => { const c = buildSorcerer(id, lvl); CH.restore(c); return unitFromChar(c, side, { uid: id, controlled: true }); };
const fight = (foes, lvl = 70, seed = 4) => {
  const g = unit('gojo', 'ally', lvl), b = new Battle({ grid: flat(), seed, allies: [g], enemies: foes, inv: [] });
  g.x = g.z = 5; foes.forEach((f, i) => { f.x = 6; f.z = 5 + i; }); b.events.length = 0;
  return { g, b, held: () => b.stat(g, 'infinity')?.value ?? 0 };
};
const ogre = (o = {}) => { const u = unitFromMonster('ogre', 'enemy', { lvl: 60, uid: 'ogre', ...o }); u.hp = u.maxHp = 99999; return u; };
const turn = (b, u) => { b.cur = u; b.turn++; b.startTurn(u); b.endTurn?.(u); };

test('it is a passive the class Infinity gives at its first level, and is up before anybody has moved', () => {
  const c = buildSorcerer('gojo', 70);
  assert.ok(CH.knownAbilities(c).includes('k_infinity'));
  assert.equal(ABILITIES.k_infinity.kind, 'passive');
  assert.ok(!('mp' in ABILITIES.k_infinity) || !ABILITIES.k_infinity.mp);
  const { g, b, held } = fight([ogre()]);
  assert.ok(b.has(g, 'infinity'));
  assert.equal(+held().toFixed(4), +infHolds(c.classes.gb_infinity, g.passives.includes('k_always_on')).toFixed(4));
  assert.ok(held() > 0.4 && held() < 0.7, `${held()}`);
  assert.ok(!unit('sukuna', 'enemy').inf);
});

test('while it is up nothing arrives: no damage, no debuff, no push; each thing it stops wears it by its share of his HP', () => {
  const o = ogre(), { g, b, held } = fight([o]), was = held(), hp = g.hp;
  b.damage(g, Math.round(g.maxHp * 0.2), 'slash', o);
  assert.equal(g.hp, hp); assert.ok(Math.abs(was - held() - 0.2) < 0.01);
  const e = b.events.find((x) => x.type === 'infinity'); assert.ok(e && e.left > 0 && /stops in front of/.test(e.text));
  b.damage(g, 1, 'slash', o); // however weak, a twentieth of him
  assert.ok(Math.abs(was - held() - 0.2 - INF.least) < 0.01);
  b.applyStatus(o, g, 'stun', 1, 2, 1, { irresistible: true }); assert.ok(!b.has(g, 'stun'));
  const at = [g.x, g.z]; b.push(o, g, 2); assert.deepEqual([g.x, g.z], at);
  assert.equal(b.forecast(o, g, 'attack').max, 0);
});

test('it overloads: the attack that breaks it is still stopped, then he is open for three turns, and nothing hurries it back', () => {
  const o = ogre(), { g, b } = fight([o], 100), hp = g.hp;
  b.damage(g, g.maxHp * 3, 'slash', o);
  assert.equal(g.hp, hp); assert.ok(!b.has(g, 'infinity')); assert.equal(b.stat(g, 'infdown').turns, INF.down);
  b.damage(g, 40, 'slash', o); assert.ok(g.hp < hp, 'he can be hurt now');
  g.mp = g.maxMp; b.act(g, 'k_strolls_right_up', g.x, g.z, { free: true }); // no MP, and no other skill of his
  assert.ok(b.has(g, 'infdown'));
  for (let i = 0; i < INF.down; i++) { assert.ok(!b.has(g, 'infinity'), `turn ${i}`); g.hp = g.maxHp; turn(b, g); }
  assert.ok(b.has(g, 'infinity')); assert.equal(b.stat(g, 'infinity').value, g.inf.cap);
  // many small ones break it as surely as one great one, at any level
  for (const lvl of [70, 100]) {
    const p = ogre(), F = fight([p], lvl); let n = 0;
    while (F.b.has(F.g, 'infinity') && n < 40) { F.b.damage(F.g, 1, 'slash', p); n++; }
    assert.ok(n >= 6 && n <= 14, `${n} at ${lvl}`);
  }
});

test('what goes straight through: a cut through space, a domain, a sorcerer with the technique, Mahoraga once he is used to it', () => {
  const s = unit('sukuna', 'enemy', 100), { g, b } = fight([s], 100), full = () => { g.hp = g.maxHp; g.statuses = g.statuses.filter((x) => !/^inf/.test(x.id)); g.statuses.push({ id: 'infinity', turns: 99, value: g.inf.cap }); };
  const past = (src, ab, o) => b.infPast(src, g, ab, o);
  assert.equal(past(s, ABILITIES.k_dismantle || {}), null);
  assert.ok(past(s, ABILITIES.k_world_cutting_slash) && past(s, ABILITIES.k_sever_space));
  s.statuses.push({ id: 'amplify', turns: 2, value: 0 }); s.x = 6; s.z = 5; assert.ok(past(s, {})); s.x = 9; assert.equal(past(s, {}), null, 'only right beside him');
  s.statuses = s.statuses.filter((x) => x.id !== 'amplify');
  b.jjDom = { world: 'shrine', uid: 'sukuna', from: 1, power: 10 }; assert.ok(past(s, {})); full(); b.damage(g, 50, 'slash', s); assert.ok(g.hp < g.maxHp); b.jjDom = null;
  b.jjDom = { world: 'void', uid: 'gojo', from: 1, power: 10 }; assert.equal(past(s, {}), null, 'his own lets nobody in'); b.jjEnd();
  assert.equal(b.stat(g, 'infdown').turns, INF.burnt, 'and burns it out when it closes');
  const m = unitFromMonster('jj_general', 'enemy', { lvl: 100, uid: 'm' }); b.units.push(m); m.x = 6; m.z = 6; full();
  if (!m.s.art?.adaptMost) (m.s.art ||= {}).adaptMost = 6;
  for (let i = 0; i < INF.wheel; i++) { full(); b.damage(g, 10, 'slash', m); assert.equal(g.hp, g.maxHp); }
  full(); b.damage(g, 50, 'slash', m); assert.ok(g.hp < g.maxHp, 'the fifth arrives');
});

test('a blow of a friend that goes astray stops too, and takes nothing out of it; what is on him already still burns', () => {
  const o = ogre(), { g, b, held } = fight([o]), f = unitFromMonster('ogre', 'ally', { lvl: 60, uid: 'f' }); b.units.push(f); f.x = 4; f.z = 5;
  const was = held(); b.damage(g, 100, 'fire', f); assert.equal(g.hp, g.maxHp); assert.equal(held(), was);
});

test('an old save that had chosen it for its first skill gets the new choice in its place, and keeps Infinity', async () => {
  const { sorcererSkills } = await import('../js/rpg/guests.js');
  const c = buildSorcerer('gojo', 70); c.rolls['gb_infinity:s1'] = 'k_infinity'; (c.picked ||= {})['gb_infinity:s1'] = 'k_infinity';
  sorcererSkills?.(c); CH.freshen(c);
  const K = CH.knownAbilities(c);
  assert.equal(K.filter((x) => x === 'k_infinity').length, 1); assert.ok(K.includes('k_strolls_right_up'));
});

test('it goes along to the other screens of a shared battle, and the danger rating knows he can be beaten', () => {
  const o = ogre(), { g, b } = fight([o]); b.damage(g, Math.round(g.maxHp * 0.2), 'slash', o);
  const p = JSON.parse(JSON.stringify(packBattle(b))), pg = (p.units || p.b?.units || []).find((u) => u.uid === 'gojo');
  assert.ok(pg.inf.cap === g.inf.cap && pg.statuses.some((s) => s.id === 'infinity' && s.value === b.stat(g, 'infinity').value));
  assert.ok(b.forecast(o, g, 'attack').stopped[1] > 0);
  const big = unit('sukuna', 'ally', 100), low = unit('gojo', 'enemy', 40), r = assess([big], [low]);
  assert.ok(!r.cantHurt, JSON.stringify(r).slice(0, 300)); assert.equal(r.danger.id, 'trivial');
});

test('the card says all of it in whole sentences, with the numbers it goes by', () => {
  const t = fullText(ABILITIES.k_infinity) || ABILITIES.k_infinity.desc;
  for (const s of INF_TEXT.k_infinity) assert.ok(t.includes(s), s);
  for (const n of ['30%', '2%', '5%', 'for 3 of your turns']) assert.ok(t.includes(n), n);
  for (const L of Object.values(INF_TEXT)) for (const s of L) assert.match(s, /^[A-Z].*\.$/);
});

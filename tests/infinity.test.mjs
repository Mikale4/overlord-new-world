// Gojo's Infinity (#457, #458). The owner: "Infinity is active for 1 round, and then it's not active for the next round",
// "Gojo can still take status effects and debuffs", "normal attacks will never get through it", "other high tier spells or
// skills" do: js/data/infinity.js, js/rpg/infinity.js.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
await import('../js/game/game.js');
const { INF, INF_TEXT, INF_PAST, INF_THROUGH, infinityOn } = await import('../js/data/infinity.js');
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
  return { g, b };
};
const ogre = (o = {}) => { const u = unitFromMonster('ogre', 'enemy', { lvl: 60, uid: 'ogre', ...o }); u.hp = u.maxHp = 99999; return u; };
const to = (b, round) => { b.round = round; for (const u of b.units) b.infSync(u); };

test('it is a passive the class Infinity gives at its first level, and is on before anybody has moved', () => {
  const c = buildSorcerer('gojo', 70);
  assert.ok(CH.knownAbilities(c).includes('k_infinity')); assert.equal(ABILITIES.k_infinity.kind, 'passive');
  const { g, b } = fight([ogre()]);
  assert.ok(b.has(g, 'infinity')); assert.ok(!unit('sukuna', 'enemy').inf);
});

test('on for a round, off for a round, as the battle itself counts them, at any level', () => {
  for (const lvl of [70, 100]) {
    const o = ogre(), { g, b } = fight([o], lvl), seen = new Map();
    for (let i = 0; i < 40 && (b.round || 1) < 7; i++) { const u = b.next(); if (!u) break; g.hp = g.maxHp; const r = b.round; assert.equal(b.has(g, 'infinity'), infinityOn(r), `round ${r}`); assert.equal(b.has(g, 'infdown'), !infinityOn(r)); seen.set(r, b.has(g, 'infinity')); b.endTurn(u); }
    assert.deepEqual([...seen].slice(0, 6), [[1, true], [2, false], [3, true], [4, false], [5, true], [6, false]]);
    const said = b.events.filter((e) => e.type === 'infinity' && e.uid === g.uid && (e.back || e.fall)).map((e) => !!e.back); assert.deepEqual(said.slice(0, 5), [false, true, false, true, false]);
  }
});

test('while it is on no attack harms or moves him, however many there are; while it is off they all do', () => {
  const o = ogre(), { g, b } = fight([o]), hp = g.hp;
  for (let i = 0; i < 60; i++) b.damage(g, g.maxHp, i % 2 ? 'slash' : 'fire', o, { ab: 'attack' });
  assert.equal(g.hp, hp); assert.ok(b.has(g, 'infinity')); assert.ok(b.events.some((e) => e.type === 'infinity' && /stops in front of/.test(e.text)));
  const at = [g.x, g.z]; b.push(o, g, 2); assert.deepEqual([g.x, g.z], at);
  const f = b.forecast(o, g, 'attack'); assert.equal(f.max, 0); assert.ok(f.stopped[1] > 0);
  to(b, 2); b.damage(g, 40, 'slash', o, { ab: 'attack' }); assert.ok(g.hp < hp); assert.ok(b.forecast(o, g, 'attack').max > 0);
});

test('debuffs land all the same, by themselves or with an attack that is stopped, and poison goes on hurting', () => {
  const o = ogre(), { g, b } = fight([o]);
  b.applyStatus(o, g, 'slow', 1, 2, 1, { irresistible: true }); assert.ok(b.has(g, 'slow'));
  ABILITIES.t_458 = { name: 'T', kind: 'melee', school: 'martial', target: 'enemy', range: 1, power: 2, sure: true, status: [['bleed', 1, 3, 5]], irresistible: true, execute: 1, slay: [1] };
  try {
    const hp = g.hp; g.immune = []; g.s.eva = -999; g.s.ailRes = 0; let n = 0;
    while (!b.has(g, 'bleed') && n++ < 40) { b.cur = o; o.acted = false; b.act(o, 't_458', g.x, g.z, { free: true }); }
    assert.ok(b.has(g, 'bleed'), 'the wound is there'); assert.equal(g.hp, hp, 'and the blow was not, nor the death that comes with it');
  } finally { delete ABILITIES.t_458; }
  const hp = g.hp; b.damage(g, 9, 'poison', o, { dot: true }); assert.ok(g.hp < hp);
});

test('what goes straight through: the greatest attacks, a domain, a sorcerer with the technique, Mahoraga once he is used to it', () => {
  const s = unit('sukuna', 'enemy', 100), { g, b } = fight([s], 100), past = (id, src = s) => b.infPast(src, g, typeof id === 'string' ? ABILITIES[id] : id);
  for (const id of ['fallen_down', 'judgement_of_osiris', 'sword_of_damocles', 'end_of_earth', 'reality_slash', 'k_world_cutting_slash', 'k_sever_space', 'k_hollow_purple', 'k_unrestricted_purple', ...INF_PAST]) assert.ok(ABILITIES[id] && past(id), id);
  for (const id of ['attack', 'k_dismantle', 'grasp_heart', 'meteor_fall', 'implosion', 'explosion']) assert.equal(past(id), null, id);
  for (const id of INF_PAST) assert.ok(fullText(ABILITIES[id]).includes(INF_THROUGH), id);
  assert.match(ABILITIES.reality_slash.desc, /through Infinity/);
  const hp = g.hp; b.damage(g, 50, 'slash', s, { ab: 'k_world_cutting_slash', sever: true }); assert.ok(g.hp < hp);
  s.statuses.push({ id: 'amplify', turns: 2, value: 0 }); s.x = 6; s.z = 5; assert.ok(past({})); s.x = 9; assert.equal(past({}), null, 'only right beside him');
  s.statuses = s.statuses.filter((x) => x.id !== 'amplify');
  s.statuses.push({ id: 'eclipse', turns: 9 }); assert.ok(past('grasp_heart')); s.statuses = s.statuses.filter((x) => x.id !== 'eclipse');
  b.jjDom = { world: 'shrine', uid: 'sukuna', from: 1, power: 10 }; assert.ok(past({})); b.jjDom = null;
  const m = unitFromMonster('jj_general', 'enemy', { lvl: 100, uid: 'm' }); b.units.push(m); m.x = 6; m.z = 6; g.hp = g.maxHp;
  if (!m.s.art?.adaptMost) (m.s.art ||= {}).adaptMost = 6;
  for (let i = 0; i < INF.wheel; i++) { b.damage(g, 10, 'slash', m, { ab: 'attack' }); assert.equal(g.hp, g.maxHp); }
  b.damage(g, 50, 'slash', m, { ab: 'attack' }); assert.ok(g.hp < g.maxHp, 'the fifth arrives');
});

test('his own domain burns it out: for the rest of that round and all of the next', () => {
  for (const [at, next] of [[3, 5], [4, 7]]) {
    const { g, b } = fight([ogre()], 100); to(b, at);
    b.jjDom = { world: 'void', uid: 'gojo', from: 1, power: 10 }; b.jjEnd();
    for (let r = at; r < next; r++) { to(b, r); assert.ok(!b.has(g, 'infinity'), `closed in ${at}, round ${r}`); }
    to(b, next); assert.ok(b.has(g, 'infinity'));
  }
});

test('Auto does not waste a blow on it, and still lays a debuff on him', () => {
  const s = unit('sukuna', 'enemy', 100), { g, b } = fight([s], 100), exp = (id) => b.expectedDamage(s, g, ABILITIES[id], id);
  assert.equal(exp('k_dismantle'), 0); assert.equal(exp('attack'), 0);
  assert.ok(exp('k_world_cutting_slash') > 0);
  to(b, 2); assert.ok(exp('attack') > 0);
});

test('an old save that had chosen it for its first skill gets the new choice in its place, and keeps Infinity', async () => {
  const { sorcererSkills } = await import('../js/rpg/guests.js');
  const c = buildSorcerer('gojo', 70); c.rolls['gb_infinity:s1'] = 'k_infinity'; (c.picked ||= {})['gb_infinity:s1'] = 'k_infinity';
  sorcererSkills?.(c); CH.freshen(c);
  const K = CH.knownAbilities(c);
  assert.equal(K.filter((x) => x === 'k_infinity').length, 1); assert.ok(K.includes('k_strolls_right_up'));
});

test('it goes along to the other screens of a shared battle, and the danger rating knows he can be beaten', () => {
  const { g, b } = fight([ogre()]); g.inf.burnt = 4;
  const p = JSON.parse(JSON.stringify(packBattle(b))), pg = (p.units || p.b?.units || []).find((u) => u.uid === 'gojo');
  assert.ok(pg.inf.burnt === 4 && pg.statuses.some((s) => s.id === 'infinity'));
  const big = unit('sukuna', 'ally', 100), low = unit('gojo', 'enemy', 40), r = assess([big], [low]);
  assert.ok(!r.cantHurt, JSON.stringify(r).slice(0, 300)); assert.equal(r.danger.id, 'trivial');
});

test('the card says all of it in whole sentences', () => {
  const t = fullText(ABILITIES.k_infinity) || ABILITIES.k_infinity.desc;
  for (const s of INF_TEXT.k_infinity) assert.ok(t.includes(s), s);
  for (const L of [...Object.values(INF_TEXT), [INF_THROUGH]]) for (const s of L) assert.match(s, /^[A-Z].*\.$/);
});

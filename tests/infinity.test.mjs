// Gojo's Infinity (#457, #458, #467). The owner: "It is always on, no matter the round. However, It operates as a buff now.
// So it is able to be dispelled. This buff cannot be copied by skills/passives/spells. If Gojo is cloned, the clones do not
// have the buff", "Use the same rule as after his domain", and of what removes buffs: "it should happen before damage
// calculation"; "its level up skills/passives should now find ways to improve the buff in various ways". js/data/infinity.js,
// js/rpg/infinity.js, js/rpg/knacks.js (knFirst, knOff).
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
await import('../js/game/game.js');
const { INF, INF_TEXT, INF_PAST, INF_THROUGH } = await import('../js/data/infinity.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { buildSorcerer } = await import('../js/sim/jujutsu.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const { packBattle } = await import('../js/rpg/battlepack.js');
const { assess } = await import('../js/rpg/threat.js');
const CH = await import('../js/rpg/character.js');
const { fullText, WORTH } = await import('../js/data/kitlang.js');
const { readKnack } = await import('../js/data/knacks.js');
const { treeOptions } = await import('../js/data/treekit.js');

const flat = () => ({ w: 14, h: 14, blocked: new Uint8Array(196), height: new Float32Array(196), water: new Uint8Array(196), ox: 0, oz: 0, blockH: 1 });
const unit = (id, side, lvl = 70) => { const c = buildSorcerer(id, lvl); CH.restore(c); return unitFromChar(c, side, { uid: id, controlled: true }); };
const fight = (foes, lvl = 70, seed = 4) => {
  const g = unit('gojo', 'ally', lvl), b = new Battle({ grid: flat(), seed, allies: [g], enemies: foes, inv: [] });
  g.inf.held = true; // (Always On, which every Gojo has whom nobody chose for, has been used up: its own test is below)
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

test('on in every round, as the battle itself counts them, at any level', () => {
  for (const lvl of [70, 100]) {
    const o = ogre(), { g, b } = fight([o], lvl), seen = new Set();
    for (let i = 0; i < 40 && (b.round || 1) < 7; i++) { const u = b.next(); if (!u) break; g.hp = g.maxHp; seen.add(b.round); assert.ok(b.has(g, 'infinity') && !b.has(g, 'infdown'), `round ${b.round}`); b.act(u, 'attack', u === o ? g.x : o.x, u === o ? g.z : o.z, { free: true }); b.endTurn?.(u); }
    assert.ok(seen.size >= 5); assert.equal(b.events.filter((e) => e.type === 'infinity' && (e.back || e.fall)).length, 0);
  }
});

// one attack by o on t with a skill made for the test, or one of the game's own
const does = (b, o, t, ab, before) => {
  const id = typeof ab === 'string' ? ab : 't_467';
  if (id === 't_467') ABILITIES.t_467 = { name: 'T', kind: 'melee', school: 'martial', target: 'enemy', range: 9, sure: true, mp: 0, sp: 0, ...ab };
  try { before?.(id); b.events.length = 0; b.cur = o; o.acted = false; b.act(o, id, t.x, t.z, { free: true }); return b.events.filter((e) => e.type === 'damage' && e.uid === t.uid).reduce((s, e) => s + e.amount, 0); } finally { delete ABILITIES.t_467; }
};
const knack = (w, passive = false) => readKnack(w, passive, WORTH);
const off = (g, b, foe, rounds) => { const at = b.round || 1; for (let r = at; r < at + rounds; r++) { to(b, r); assert.ok(!b.has(g, 'infinity') && b.has(g, 'infdown'), `round ${r}`); } to(b, at + rounds); assert.ok(b.has(g, 'infinity') && !b.has(g, 'infdown'), `back in ${at + rounds}`); };

test('a dispel, a skill that removes one buff and one that steals one all take it off, before their own damage; then it is off for that round and the next', () => {
  for (const ab of [{ power: 1, dispel: true }, { power: 1, kn: [knack('then>strip')] }, { power: 1, kn: [knack('hit>rob')] }]) {
    const o = ogre(), { g, b } = fight([o]); to(b, 3); g.statuses.unshift({ id: 'haste', turns: 3, value: 0 }); // (it goes before any other)
    let f; const d = does(b, o, g, ab, (id) => { f = b.forecast(o, g, id); });
    assert.ok(d > 0, 'the same attack hurts him'); assert.ok(f.max > 0 && f.notes.some((n) => /^Takes (Infinity|every buff) off them first$/.test(n)), f.notes.join());
    assert.equal(b.has(g, 'haste'), !ab.dispel); assert.ok(!b.has(o, 'infinity') && !o.inf, 'and whoever took it has nothing of it');
    assert.ok(b.events.some((e) => e.type === 'infinity' && e.fall && e.torn));
    off(g, b, o, 2);
  }
  const o = ogre(), { g, b } = fight([o]); // with no damage of its own
  assert.equal(does(b, o, g, { kind: 'debuff', dispel: true }), 0); assert.ok(!b.has(g, 'infinity'));
});

test('nobody else can come by it: no copy, no gift, no theft, no double and no borrowed shape', () => {
  const o = ogre(), { g, b } = fight([o]), pal = ogre({ uid: 'pal' }); pal.side = 'ally'; pal.x = 5; pal.z = 6; b.units.push(pal);
  for (const [who, w] of [[o, 'then>copy'], [g, 'then>lend'], [o, 'then>rob']]) b.knDo(who, knack(w), { foe: who === o ? g : o, foes: [who === o ? g : o] });
  assert.ok(!b.has(o, 'infinity') && !b.has(pal, 'infinity') && !o.inf && !pal.inf);
  const m = b.asDouble ? unitFromMonster('ogre', 'ally', { lvl: 70, uid: 'm' }) : null; if (m) { b.asDouble(m, g); assert.ok(!m.inf && !b.has(m, 'infinity')); }
});

test('a buff an attack takes off anybody is gone before its damage is worked out, and what the skill does to such a foe it still does', () => {
  const hit = (kn, st, seed = 9) => { const o = ogre({ uid: 'o' }), { g, b } = fight([o], 70, seed); g.s.crit = 0; o.s.eva = -999; if (st) o.statuses.push(st); let f; const d = does(b, g, o, { power: 1.5, kn: kn.map((w) => knack(w)) }, (id) => { f = b.forecast(g, o, id); }); return { d, f, o, g, b }; };
  const up = () => ({ id: 'def_up', turns: 3, value: 0.8 });
  const plain = hit([]).d, hard = hit([], up()).d, first = hit(['hit>strip'], up());
  assert.ok(hard < plain * 0.95, `${hard} ${plain}`); assert.equal(first.d, plain); assert.ok(!first.b.has(first.o, 'def_up')); assert.ok(first.f.notes.includes('Takes Defence up off them first'));
  assert.ok(first.b.events.some((e) => /loses Defence up/.test(e.text || '')));
  const robbed = hit(['hit>rob'], up()); assert.equal(robbed.d, plain); assert.ok(robbed.b.has(robbed.g, 'def_up'));
  const guard = hit(['steel>x1.4', 'steel>strip'], up()), bare = hit(['steel>x1.4', 'steel>strip']); assert.ok(guard.d > bare.d * 1.3, 'the 40% for a hardened foe is not lost with the hardening');
  assert.ok(first.b.expectedDamage(first.g, first.o, ABILITIES.attack, 'attack') > 0);
  // two buffs: it takes one, once, however many blows; and does not ask again after the damage
  const two = hit(['hit>strip'], up()); two.o.statuses.push(up(), { id: 'haste', turns: 3, value: 0 }); does(two.b, two.g, two.o, { power: 0.5, hits: 3, kn: [knack('hit>strip')] }); assert.equal(two.o.statuses.filter((x) => ['def_up', 'haste'].includes(x.id)).length, 1);
  // every skill in the game that does both says so
  for (const A of Object.values(ABILITIES)) if (A.kit && A.power && A.kind !== 'heal' && A.kind !== 'passive' && (A.kn || []).some((K) => K.do.some((D) => D.e === 'strip' || D.e === 'rob'))) assert.match(fullText(A), /before the damage is worked out/, A.name);
});

test('while it is on no attack harms or moves him, however many there are; while it is off they all do', () => {
  const o = ogre(), { g, b } = fight([o]), hp = g.hp;
  for (let i = 0; i < 60; i++) b.damage(g, g.maxHp, i % 2 ? 'slash' : 'fire', o, { ab: 'attack' });
  assert.equal(g.hp, hp); assert.ok(b.has(g, 'infinity')); assert.ok(b.events.some((e) => e.type === 'infinity' && /stops in front of/.test(e.text)));
  const at = [g.x, g.z]; b.push(o, g, 2); assert.deepEqual([g.x, g.z], at);
  const f = b.forecast(o, g, 'attack'); assert.equal(f.max, 0); assert.ok(f.stopped[1] > 0);
  b.infTorn(g, o); b.damage(g, 40, 'slash', o, { ab: 'attack' }); assert.ok(g.hp < hp); assert.ok(b.forecast(o, g, 'attack').max > 0);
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
  for (const [at, next] of [[3, 5], [4, 6]]) {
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
  b.infTorn(g, s); assert.ok(exp('attack') > 0);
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

// ---------------- what the class Infinity adds to it (data/kits/guest_gojo.js gb_infinity) ----------------
const ups = (g, o) => { const n = g.passives.filter((id) => ABILITIES[id]?.by === 'gb_infinity'); g.s.art = { ...g.s.art }; for (const k of Object.keys(g.s.art)) if (/^inf/.test(k)) delete g.s.art[k]; Object.assign(g.s.art, o); return n; };
const only = (g, b, ...ids) => { ups(g, {}); g.s.art.knacks = ids.flatMap((id) => ABILITIES[id].mods.knacks || []); for (const id of ids) for (const [k, v] of Object.entries(ABILITIES[id].mods)) if (/^inf/.test(k)) g.s.art[k] = v; b.kn = new Set(g.s.art.knacks.map((K) => K.on)); g.inf.held = false; };
const setUp = (...ids) => { const o = unitFromMonster('goblin', 'enemy', { lvl: 60, uid: 'goblin' }), F = fight([o]); only(F.g, F.b, ...ids); F.o = o; o.hp = o.maxHp = 99999; o.s.eva = -999; o.immune = []; return F; };

// The owner of #467's choices: "you didn't really give unique, like, skills or passives to the Infinity buff. Like, I'm
// talking about clearly unique things, like maybe for 1 or 2 rounds, nothing you get past Infinity, that includes status
// effects too. Or maybe, for 1 round, Infinity becomes at its strongest, and no damage at all can bypass" it (#469).
const use = (F, id, at) => { F.b.events.length = 0; F.b.cur = F.g; F.g.acted = false; F.g.mp = F.g.maxMp; F.g.s.acc = 999; return F.b.act(F.g, id, (at || F.g).x, (at || F.g).z, { free: true }); };
const add = (F, id, side, x, z) => { const u = unitFromMonster('goblin', side, { lvl: 60, uid: id }); u.hp = u.maxHp = 99999; u.s.eva = -999; u.immune = []; u.x = x; u.z = z; F.b.units.push(u); return u; };
const start = (F, u) => { F.b.turn++; F.b.cur = u; F.b.events.length = 0; F.b.startTurn(u); };
const steps = (F, u) => [...F.b.reachable(u).values()];
const over = (F, u) => F.b.endTurn(u);
const tear = (F) => { F.g.inf.held = true; F.b.infTorn(F.g, F.o); assert.ok(!F.b.has(F.g, 'infinity')); };
const WORLD = { power: 3, sever: true, through: true, ignoreDef: 1 }; // (an attack that goes straight through)

test('Always On, Half and Half Again, Sorts the Pebbles From the Knives', () => {
  { const { g, b, o } = setUp('k_always_on'); assert.equal(does(b, o, g, { power: 1, dispel: true }), 0); assert.ok(b.has(g, 'infinity'), 'it stays on the first time'); assert.ok(does(b, o, g, { power: 1, dispel: true }) > 0); assert.ok(!b.has(g, 'infinity')); }
  { const { g, b, o } = setUp('k_always_on'); const f = []; does(b, o, g, { power: 1, dispel: true }, (id) => f.push(b.forecast(o, g, id).max)); assert.equal(f[0], 0, 'and the forecast knows'); }
  { // a skill it stops takes two turns longer to come back, once however often it strikes; the plain Attack does not
    const { g, b, o } = setUp('k_half_and_half_again'); g.mp = 10; o.abilities = ['attack', 't_467'];
    does(b, o, g, 'attack'); assert.ok(!o.cds.attack); assert.ok(g.mp > 10, 'MP for a stopped attack');
    does(b, o, g, { power: 1, hits: 3, cd: 2 }); const late = o.cds.t_467; o.cds = {}; b.turn++; g.inf.held = true; b.infTorn(g, o); does(b, o, g, { power: 1, hits: 3, cd: 2 }); assert.equal(late, Math.max(1, o.cds.t_467 || 0) + 2, `${late} ${o.cds.t_467}`);
  }
  { // the first debuff that would have landed in a round does not; the second does; none is kept off while it is off
    const { g, b, o } = setUp('k_sorts_the_pebbles_from_the_knives'), hit = (id) => b.applyStatus(o, g, id, 1, 3, 1, { irresistible: true });
    to(b, 2); assert.ok(!hit('slow')); assert.ok(hit('slow')); b.unstat(g, 'slow'); to(b, 3); assert.ok(!hit('slow')); to(b, 4);
    b.rng.chance = () => false; b.applyStatus(o, g, 'slow', 0.1, 3, 1); delete b.rng.chance; assert.notEqual(g.inf.sift, 4, 'one that misses anyway does not use it up');
    g.inf.held = true; b.infTorn(g, o); assert.ok(hit('slow'));
  }
});

test('Strolls Right Up: through foes, and nobody strikes him for it', () => {
  const F = setUp(); F.o.s.traits; F.o.traits.add('zoc'); add(F, 'w1', 'enemy', 6, 4); add(F, 'w2', 'enemy', 6, 6); F.g.s.move = 3;
  const far = () => steps(F, F.g).some((c) => c.x === 7 && c.z === 5 && c.cost <= 2);
  F.b.cur = F.g; assert.ok(!far()); use(F, 'k_strolls_right_up'); assert.equal(F.g.extraMove, 4); assert.ok(far()); assert.equal(F.b.pathThreats(F.g, [[5, 5], [6, 5], [7, 5]]).length, 0);
  F.o.ct = 60; F.b.events.length = 0; F.b.walk(F.g, [[5, 5], [6, 5], [7, 5]]); assert.deepEqual([F.g.x, F.g.z], [7, 5]); assert.equal(F.o.ct, 60 - INF.behind); assert.ok(!F.b.events.some((e) => e.type === 'react' || (e.type === 'act' && e.uid !== 'gojo')));
  F.g.x = 5; tear(F); assert.ok(!far(), 'only while it is on'); F.g.extraMove = 0; use(F, 'k_strolls_right_up'); assert.equal(F.g.extraMove, 2);
});

test('Slower and Slower: a foe where nothing gets to and nothing comes from, but what goes straight through Infinity', () => {
  const F = setUp(), pal = add(F, 'pal', 'ally', 7, 5), two = add(F, 'two', 'enemy', 7, 6);
  F.b.rng.chance = () => true; use(F, 'k_slower_and_slower', F.o); delete F.b.rng.chance; assert.ok(F.b.has(F.o, 'infaway'));
  const hp = [F.o.hp, pal.hp];
  assert.equal(does(F.b, F.o, pal, { power: 2, status: [['slow', 1, 2]], irresistible: true }), 0); assert.ok(!F.b.has(pal, 'slow')); assert.equal(does(F.b, pal, F.o, { power: 2 }), 0); assert.equal(does(F.b, F.g, F.o, 'attack'), 0);
  assert.equal(F.b.forecast(pal, F.o, 'attack').max, 0); assert.equal(F.b.expectedDamage(pal, F.o, ABILITIES.attack, 'attack'), 0); assert.deepEqual([F.o.hp, pal.hp], hp);
  assert.ok(does(F.b, two, pal, { power: 2 }) > 0, 'nobody else is touched by it'); assert.ok(does(F.b, F.g, F.o, WORLD) > 0);
  F.b.damage(F.o, 9, 'poison', F.g, { dot: true }); assert.equal(F.o.hp < hp[0], true);
  for (let i = 0; i < 2; i++) { start(F, F.o); assert.ok(F.b.has(F.o, 'infaway')); over(F, F.o); } assert.ok(!F.b.has(F.o, 'infaway'), 'two turns of its own');
});

test('Umbrella, Unnecessary: for two turns no debuff lands on him, and it lands on whoever threw it', () => {
  const F = setUp(), hp = F.g.hp; F.g.statuses.push({ id: 'poison', turns: 5, value: 9 }); use(F, 'k_umbrella_unnecessary');
  for (const id of ['slow', 'def_down', 'silence']) { assert.ok(!F.b.applyStatus(F.o, F.g, id, 1, 2, 1, { irresistible: true })); assert.ok(!F.b.has(F.g, id)); }
  let n = 0; for (let i = 0; i < 12 && !n; i++) { F.b.applyStatus(F.o, F.g, 'atk_down', 1, 2, 0.2, { irresistible: true }); n += F.b.has(F.o, 'atk_down'); } assert.ok(n, 'back at it');
  assert.ok(F.b.has(F.o, 'slow') || F.b.has(F.o, 'def_down') || F.b.has(F.o, 'silence'));
  for (const d of ['fire', 'poison', 'bleed']) F.b.damage(F.g, 30, d, F.o, { dot: true }); assert.equal(F.g.hp, hp);
  tear(F); F.b.damage(F.g, 30, 'fire', F.o, { dot: true }); assert.ok(F.g.hp < hp); assert.ok(F.b.applyStatus(F.o, F.g, 'slow', 1, 2, 1, { irresistible: true }), 'only while it is on');
});

test('Folded Step brings his friends; Lends You the Gap; Holds It at Arm\'s Length', () => {
  { const F = setUp(), pal = add(F, 'pal', 'ally', 5, 6); F.o.x = 11; F.o.z = 9; const hp = F.o.hp; use(F, 'k_folded_step', { x: 11, z: 11 }); const on = hp - F.o.hp; assert.deepEqual([F.g.x, F.g.z], [11, 11]); assert.ok(Math.max(Math.abs(pal.x - 11), Math.abs(pal.z - 11)) === 1);
    F.g.x = F.g.z = 5; pal.x = 5; pal.z = 6; tear(F); const h2 = F.o.hp; use(F, 'k_folded_step', { x: 11, z: 11 }); assert.deepEqual([pal.x, pal.z], [5, 6]); assert.ok(on > (h2 - F.o.hp) * 1.7 && h2 > F.o.hp, `${on} ${h2 - F.o.hp}`); }
  { const F = setUp(), pal = add(F, 'pal', 'ally', 9, 5); F.o.x = 10; use(F, 'k_lends_you_the_gap', pal); assert.ok(F.b.has(pal, 'inflent'));
    const hp = [pal.hp, F.g.hp]; F.b.events.length = 0; assert.equal(F.b.forecast(F.o, pal, 'attack').max, 0); does(F.b, F.o, pal, 'attack'); assert.deepEqual([pal.hp, F.g.hp], hp, 'it comes to him, wherever he stands, and stops'); assert.ok(F.b.events.some((e) => e.type === 'infinity' && e.uid === 'gojo'));
    assert.ok(does(F.b, F.o, pal, { power: 1, aoe: 1, target: 'cell' }) > 0, 'not what strikes a whole place'); tear(F); assert.ok(does(F.b, F.o, pal, { power: 1 }) > 0); }
  { const F = setUp(), two = add(F, 'two', 'enemy', 5, 6); use(F, 'k_holds_it_at_arms_length'); does(F.b, F.o, F.g, 'attack'); does(F.b, F.o, F.g, 'attack'); const w = F.g.inf.hung.goblin; assert.ok(w > 0 && !F.g.inf.hung.two);
    const hp = [F.o.hp, two.hp]; F.b.packed = 0; assert.deepEqual(JSON.parse(JSON.stringify(packBattle(F.b))).units.find((u) => u.uid === 'gojo').inf.hung, F.g.inf.hung); start(F, F.g);
    const got = hp[0] - F.o.hp; assert.ok(got > w * INF.hurl * 0.4 && got < w * INF.hurl * 1.6, `${got} of ${w}`); assert.equal(two.hp, hp[1]); assert.ok(!F.g.inf.hung && !F.b.has(F.g, 'infhang')); assert.ok(F.b.events.some((e) => e.hurl && e.to[0] === 'goblin')); }
});

test('Personal Space, Leaves It Running Overnight, Once Was Enough', () => {
  { const F = setUp('k_personal_space'), hp = F.o.hp; start(F, F.g); assert.ok(F.o.hp < hp); assert.ok(F.o.x >= 8, `thrown to ${F.o.x}`); const h2 = F.o.hp; over(F, F.g); start(F, F.g); assert.equal(F.o.hp, h2, 'only whoever is beside him'); F.o.x = 6; F.o.z = 5; tear(F); start(F, F.g); assert.equal(F.o.hp, h2, 'and only while it is on'); }
  { const { g, b } = setUp('k_leaves_it_running_overnight'); to(b, 3); b.jjDom = { world: 'void', uid: 'gojo', from: 1, power: 10 }; b.jjEnd(); to(b, 3); assert.ok(b.has(g, 'infinity')); to(b, 4); assert.ok(b.has(g, 'infinity')); }
  { const F = setUp('k_never_the_same_distance'); tear(F); F.g.hp = 50; const hits = () => does(F.b, F.o, F.g, { power: 1 }), n = hits(); assert.ok(n > 0 && n < 50 || F.g.inf.saved);
    F.g.hp = 5; F.g.inf.saved = false; if (F.b.has(F.g, 'infinity')) tear(F); assert.equal(does(F.b, F.o, F.g, { power: 9 }), 0); assert.ok(F.g.alive && F.g.hp === 5 && F.b.has(F.g, 'infinity')); tear(F); does(F.b, F.o, F.g, { power: 9 }); assert.ok(!F.g.alive || F.g.hp < 5, 'once a battle');
    const W = setUp('k_never_the_same_distance'); tear(W); W.g.hp = 5; does(W.b, W.o, W.g, WORLD); assert.ok(!W.g.inf.saved, 'not what goes straight through'); }
});

test('Interval, Pinned to the Air, Runs Out of Road', () => {
  { const F = setUp(); F.o.x = 11; F.o.s.move = 9; use(F, 'k_interval'); const near = () => Math.min(...steps(F, F.o).map((c) => Math.max(Math.abs(c.x - 5), Math.abs(c.z - 5)))); F.b.cur = F.o; assert.equal(near(), INF.near); F.o.x = 7; assert.ok(steps(F, F.o).some((c) => c.x > 7), 'whoever is nearer may walk away'); assert.ok(steps(F, F.o).every((c) => Math.max(Math.abs(c.x - 5), Math.abs(c.z - 5)) >= 2)); F.o.x = 11; F.o.statuses.push({ id: 'amplify', turns: 2, value: 0 }); tear(F); assert.equal(near(), 1); }
  { const F = setUp(), two = add(F, 'two', 'enemy', 5, 6); F.b.rng.chance = () => true; use(F, 'k_pinned_to_the_air', F.o); delete F.b.rng.chance; assert.ok(F.b.has(F.o, 'infpin'));
    const hp = [F.g.hp, F.o.hp]; does(F.b, two, F.g, 'attack'); assert.ok(F.b.has(F.o, 'infpin'), 'not used up by what is stopped anyway'); does(F.b, two, F.g, { ...WORLD, hits: 2 }); assert.equal(F.g.hp, hp[0]); assert.ok(F.o.hp < hp[1]); assert.ok(!F.b.has(F.o, 'infpin')); F.b.turn++; assert.ok(does(F.b, two, F.g, WORLD) > 0, 'only the first'); }
  { const F = setUp(); F.o.x = 9; const R = () => F.b.abilityRange(F.o, { range: 6 })[1]; F.b.rng.chance = () => true; use(F, 'k_runs_out_of_road', F.o); delete F.b.rng.chance; assert.ok(F.b.has(F.o, 'infroad')); assert.equal(R(), 3); assert.deepEqual(F.b.abilityRange(F.o, { range: 1 }), [0, 1]); assert.equal(F.b.abilityRange(F.g, { range: 6 })[1], 6); }
  { const F = setUp(); to(F.b, 3); tear(F); use(F, 'k_runs_out_of_road', F.o); off(F.g, F.b, F.o, 1); }
});

test('Now You Have His Attention, Between One and Zero, Limitless Inheritance', () => {
  { const F = setUp('k_by_invitation_only'); F.g.ct = 0; F.g.knNext = 0; does(F.b, F.o, F.g, { kind: 'debuff', dispel: true }); assert.ok(!F.b.has(F.g, 'infinity')); assert.ok(F.g.ct >= 100 && Math.abs(F.g.knNext - 0.8) < 1e-9, `${F.g.ct} ${F.g.knNext}`); }
  { const { g, b, o } = setUp('k_between_one_and_zero'), hp = g.hp; b.damage(g, 100, 'slash', o, { ab: 'k_world_cutting_slash', sever: true }); assert.equal(hp - g.hp, 50); g.statuses.push({ id: 'haste', turns: 3, value: 0 }); assert.equal(does(b, o, g, { power: 1, kn: [knack('hit>strip')] }), 0); assert.ok(!b.has(g, 'haste') && b.has(g, 'infinity')); assert.ok(does(b, o, g, { power: 1, kn: [knack('hit>strip')] }) > 0); assert.ok(!b.has(g, 'infinity')); }
  { const { g, b, o } = setUp('k_limitless_inheritance'); to(b, 3); does(b, o, g, { kind: 'debuff', dispel: true }); off(g, b, o, 1); }
});

test('Squeezes the Gap Shut, Turns Up the Collar of It, Gives You All of It', () => {
  { const F = setUp(), id = 'k_squeezes_the_gap_shut', m = () => F.b.forecast(F.g, F.o, id).max, was = m(); for (let i = 0; i < 9; i++) does(F.b, F.o, F.g, 'attack'); assert.ok(m() > was * 1.5 && m() < was * 1.7, `${was} ${m()} ${F.g.inf.kept} ${F.b.forecast(F.g, F.o, id).notes}`); use(F, id, F.o); assert.equal(F.g.inf.kept, 0); assert.ok(Math.abs(m() - was) <= was * 0.1); }
  { const F = setUp(); tear(F); use(F, 'k_turns_up_the_collar_of_it'); assert.ok(F.b.has(F.g, 'infinity')); for (const kn of ['hit>strip', 'hit>rob']) assert.equal(does(F.b, F.o, F.g, { power: 1, kn: [knack(kn)] }), 0); assert.equal(does(F.b, F.o, F.g, { power: 1, dispel: true }), 0); assert.ok(F.b.has(F.g, 'infinity')); over(F, F.g); assert.ok(F.b.has(F.g, 'inflock')); start(F, F.g); over(F, F.g); assert.ok(!F.b.has(F.g, 'inflock')); assert.ok(does(F.b, F.o, F.g, { power: 1, dispel: true }) > 0); }
  { const F = setUp('k_always_on'), id = 'k_two_places_one_stride', on = F.b.forecast(F.g, F.o, id).max, hp = F.o.hp; to(F.b, 3); use(F, id, F.o); assert.ok(F.o.hp < hp); off(F.g, F.b, F.o, 2); F.b.round = 4; F.g.inf.burnt = 9; F.b.infSync(F.g); assert.ok(on > F.b.forecast(F.g, F.o, id).max * 1.8, 'twice as hard with it'); }
});

test('Infinite Distance: for two rounds nothing at all gets past it, whatever it is', () => {
  const F = setUp(), hp = F.g.hp, s = unit('sukuna', 'enemy', 100); s.x = 5; s.z = 4; F.b.units.push(s); use(F, 'k_infinite_distance'); assert.ok(F.b.has(F.g, 'infall'));
  for (const o of [WORLD, { power: 9, superTier: true }, { power: 5, worldPower: true }]) { assert.equal(does(F.b, F.o, F.g, o), 0, JSON.stringify(o)); assert.equal(F.b.expectedDamage(F.o, F.g, o, 'x') || 0, 0); }
  for (const id of ['k_world_cutting_slash', 'fallen_down', 'k_hollow_purple', 'k_sever_space']) F.b.damage(F.g, 500, 'slash', s, { ab: id, sever: /sever|cutting/.test(id) });
  s.statuses.push({ id: 'amplify', turns: 3, value: 0 }); F.b.damage(F.g, 500, 'slash', s, { ab: 'attack' }); F.b.jjDom = { world: 'shrine', uid: 'sukuna', from: 1, power: 10 }; F.b.damage(F.g, 500, 'slash', s, { spell: true, dot: true }); F.b.damage(F.g, 500, 'slash', s, { ab: 'attack' }); F.b.jjDom = null;
  for (const d of ['fire', 'poison', 'bleed']) F.b.damage(F.g, 50, d, F.o, { dot: true });
  for (const id of ['slow', 'stun', 'def_down']) assert.ok(!F.b.applyStatus(F.o, F.g, id, 1, 2, 1, { irresistible: true }));
  F.b.erase(F.o, F.g, 'longinus'); assert.ok(F.g.alive && F.g.hp === hp && F.b.has(F.g, 'infinity'));
  for (let i = 0; i < 4; i++) { over(F, F.g); start(F, F.g); } assert.ok(F.b.has(F.g, 'infall'), 'counted in rounds, not in his turns'); F.b.round = 2; F.b.infSync(F.g); assert.ok(F.b.has(F.g, 'infall')); F.b.round = 3; F.b.infSync(F.g); assert.ok(!F.b.has(F.g, 'infall') && F.b.has(F.g, 'infinity')); assert.ok(does(F.b, F.o, F.g, WORLD) > 0);
  const O = setUp(); tear(O); assert.ok(O.b.canUse(O.g, 'k_infinite_distance'), 'nothing to make stronger while it is off');
});

// The owner (#471): "Infinite distance lasts 2 rounds, and then it's on cooldown for 4 rounds. Its cooldown cannot be
// manipulated ... It's a hard cooldown." / "Even with infinite distance up, it can still be dispelled, by effects that would
// dispel it." / "If someone does dispel it, they'll take heavy damage, and Gojo will heal that amount."
const FAR = 'k_infinite_distance', begin = (F) => { F.b.cur = F.g; F.g.acted = false; F.g.mp = F.g.maxMp; return F.b.act(F.g, FAR, F.g.x, F.g.z); }, round = (F, n) => { F.b.round = n; F.b.infSync(F.g); start(F, F.g); F.g.acted = false; F.g.mp = F.g.maxMp; };
test('Infinite Distance: up for two rounds, then four of waiting that nothing shortens', () => {
  const F = setUp(), why = () => F.b.canUse(F.g, FAR); F.g.s.art = { ...F.g.s.art, fresh: 1, encore: 1 };
  round(F, 1); assert.equal(why(), null); assert.ok(begin(F)); assert.match(why(), /Up now: ready again 4 rounds after it ends/); assert.ok(!F.g.acted, 'it does not use up his action');
  round(F, 2); assert.ok(F.b.has(F.g, 'infall')); assert.match(why(), /Up now/);
  const soon = () => { for (const s of ['start>cool9', 'start>ready']) for (const D of knack(s, true).do) F.b.knDo(F.g, { ...knack(s, true), do: [D] }, { foe: null, foes: [], mate: null, corpse: null, ab: null }); };
  for (const [n, left] of [[3, 4], [4, 3], [5, 2], [6, 1]]) { round(F, n); soon(); for (let i = 0; i < 3; i++) start(F, F.g); assert.ok(!F.b.has(F.g, 'infall')); F.g.acted = false; assert.equal(why(), `Ready in ${left} round${left > 1 ? 's' : ''}`, `round ${n}`); }
  round(F, 7); assert.equal(why(), null);
  const t = fullText(ABILITIES[FAR]); for (const s of ['For 2 rounds', 'It is ready again 4 rounds after it ends, and nothing can bring it back sooner.', '250% of your highest power (whichever']) assert.ok(t.includes(s), t); assert.ok(!/undefined|NaN/.test(t));
});

test('Infinite Distance can be dispelled: whoever does it is badly hurt, and he is healed by as much', () => {
  for (const o of [{ power: 1, dispel: true }, { power: 1, kn: [knack('hit>strip')] }, { power: 1, kn: [knack('hit>rob')] }, { dispel: true }]) {
    const F = setUp(); round(F, 1); begin(F); F.g.hp = 10; F.g.maxHp = 5000; const hp = F.o.hp; F.b.round = 2; F.b.events.length = 0;
    does(F.b, F.o, F.g, o); const n = hp - F.o.hp, got = F.b.events.filter((e) => e.type === 'heal' && e.uid === F.g.uid).reduce((s, e) => s + e.amount, 0);
    assert.ok(!F.b.has(F.g, 'infall') && !F.b.has(F.g, 'infinity') && F.b.has(F.g, 'infdown'), JSON.stringify(o)); assert.ok(n > F.b.knPower(F.g, 150), `${n}`); assert.equal(got, n);
    assert.ok(F.b.events.some((e) => e.sting && e.to[0] === F.o.uid)); assert.equal(F.g.cds[FAR], 4, 'the wait begins when it ends');
    F.b.round = 5; F.g.inf.burnt = 0; F.b.infSync(F.g); start(F, F.g); F.g.acted = false; F.g.mp = F.g.maxMp; assert.equal(F.b.canUse(F.g, FAR), 'Ready in 1 round');
  }
  { const F = setUp(); begin(F); F.o.hp = 5; const hp = F.g.hp; does(F.b, F.o, F.g, { power: 3, dispel: true }); assert.ok(!F.o.alive); assert.equal(F.g.hp, hp, 'and the attack ends with them'); }
  { const F = setUp(); begin(F); F.o.hp = 5; const hp = F.g.hp; does(F.b, F.o, F.g, { power: 3, hits: 3, kn: [knack('hit>strip')] }); assert.ok(!F.o.alive); assert.equal(F.g.hp, hp); }
  { const F = setUp('k_always_on'); begin(F); const hp = F.o.hp; does(F.b, F.o, F.g, { power: 1, dispel: true }); assert.ok(F.b.has(F.g, 'infall') && F.b.has(F.g, 'infinity')); assert.equal(F.o.hp, hp, 'nothing came off'); does(F.b, F.o, F.g, { power: 1, dispel: true }); assert.ok(!F.b.has(F.g, 'infall')); assert.ok(F.o.hp < hp); }
  { const F = setUp(), hp = F.o.hp; begin(F); F.b.infBurn(F.g); assert.ok(!F.b.has(F.g, 'infall')); assert.equal(F.o.hp, hp, 'nobody dispelled it'); }
  { const F = setUp(), hp = F.o.hp; does(F.b, F.o, F.g, { dispel: true }); assert.equal(F.o.hp, hp, 'without Infinite Distance it costs nothing'); }
});

test('Auto counts what dispelling Infinite Distance would cost, and never kills itself with it', () => {
  const s = unit('sukuna', 'enemy', 100), { g, b } = fight([s], 100), C = b.aiContext(s, null), v = () => { s._infB = null; return b.infWorth(g, C, s); }, was = v(); assert.ok(was > 0);
  g.inf.held = true; const open = v(); g.statuses.push({ id: 'infall', turns: 2, over: 9, value: 0 }); assert.ok(v() < open - 100, `${v()} ${open}`); s.hp = 60; assert.ok(v() < 0); assert.equal(b.infWorth(g, C), 0, 'no domain opens it');
});

test('Auto keeps Infinite Distance until something would get to him, since it is a long wait for the next', () => {
  const s = unit('sukuna', 'enemy', 100), { g, b } = fight([s], 100), v = () => b.infWorthOf(g, g, 'infall', 1, 2, b.aiContext(g, null)); s.x = 13; s.z = 13; g.x = 1; g.z = 1;
  const calm = v(); assert.ok(calm < 40, `${calm}`); b.jjDom = { world: 'shrine', uid: s.uid, from: 1, power: 10 }; assert.ok(v() > calm + 150, 'in his domain everything lands'); b.jjDom = null;
  s.casting = { id: 'k_world_cutting_slash', tx: g.x, tz: g.z, need: 99, took: 0 }; assert.ok(v() > calm + 150, 'a super-tier cast is on its way');
});

test('Asks You to Try Again: what it stops goes on and hits somebody else; Lets the Whole World Catch Up: another turn', () => {
  const F = setUp(); use(F, 'k_asks_you_to_try_again'); assert.ok(F.b.has(F.o, 'taunt'));
  const h0 = F.o.hp; does(F.b, F.o, F.g, 'attack'); assert.ok(F.o.hp < h0, 'with nobody else there, whoever made it');
  const two = add(F, 'two', 'enemy', 5, 6), hp = [F.o.hp, two.hp]; does(F.b, F.o, F.g, 'attack'); assert.equal(F.o.hp, hp[0]); assert.ok(two.hp < hp[1]); assert.ok(F.b.events.some((e) => e.slide && e.to[0] === 'two'));
  const W = setUp(); W.g.ct = 0; use(W, 'k_lets_the_whole_world_catch_up'); assert.ok(W.g.ct >= 100); W.g.ct = 0; use(W, 'k_lets_the_whole_world_catch_up'); assert.equal(W.g.ct, 0, 'once a battle');
  const O = setUp(); tear(O); O.g.ct = 0; use(O, 'k_lets_the_whole_world_catch_up'); assert.equal(O.g.ct, 0);
});

test('Auto uses them when they are worth it, and nobody throws a debuff that would come back', () => {
  const s = unit('sukuna', 'enemy', 100), { g, b } = fight([s], 100), C = b.aiContext(g, null), w = (id, t = g, turns = 2) => b.statusValue(g, t, id, 1, turns, 0, C, {});
  assert.ok(w('infall', g, 1) > 40, `${w('infall', g, 1)}`); const o = fight([ogre()]), D = o.b.aiContext(o.g, null); assert.ok(o.b.statusValue(o.g, o.g, 'infall', 1, 1, 0, D, {}) < 25, 'no need of it against an ogre');
  g.statuses.push({ id: 'infdry', turns: 2, value: 0 }); assert.equal(b.statusValue(s, g, 'slow', 1, 2, 0, b.aiContext(s, null), {}), 0); const S = b.aiContext(s, null); assert.ok(b.infWorth(g, S) > 0); g.statuses.push({ id: 'infall', turns: 1, value: 0 }); assert.equal(b.infWorth(g, S), 0, 'nothing to take off him now');
});

test('three to choose from at each of its eight levels, every one about Infinity, no two alike, and Auto knows what they are worth', () => {
  const all = new Set();
  for (let i = 1; i <= 8; i++) { const O = treeOptions('gb_infinity', `s${i}`, 'm', 'human'); assert.equal(O.length, 3); for (const id of O) { const t = fullText(ABILITIES[id]); assert.match(t, /Infinity/, id); assert.ok(!/is the passive this class/.test(t), 'the player knows what Infinity is'); all.add((t.match(/[^.;]*Infinity[^.;]*/) || [''])[0].trim()); } }
  assert.equal(all.size, 24, [...all].join(' | '));
  const s = unit('sukuna', 'enemy', 100), { g, b } = fight([s], 100), A = ABILITIES.k_turns_up_the_collar_of_it, C = b.aiContext(g), v = () => b.knValue(g, g, A, 0, C);
  const on = v(); b.infTorn(g, s); g.inf.held = true; b.infTorn(g, s); assert.ok(!b.has(g, 'infinity')); assert.ok(v() > on + 20, `${v()} ${on}`);
});

test('the card says all of it in whole sentences', () => {
  const t = fullText(ABILITIES.k_infinity) || ABILITIES.k_infinity.desc;
  for (const s of INF_TEXT.k_infinity) assert.ok(t.includes(s), s);
  for (const L of [...Object.values(INF_TEXT), [INF_THROUGH]]) for (const s of L) assert.match(s, /^[A-Z].*\.$/);
});

// ---- Auto against it (#468). The owner: "make sure auto/ai in general knows how to deal with infinity" ----
const { buildTrapTrick } = await import('../js/sim/traptrick.js');
const { guestTo } = await import('../js/rpg/guests.js');
const { spawnFrieren } = await import('../js/sim/frieren.js');
const { GUEST_SETS } = await import('../js/data/guests.js');
const aged = (c, lvl) => { guestTo(c, lvl); CH.suitSkills(c); CH.restore(c); return c; };
const cast = (id, lvl) => aged(id === 'frieren' ? spawnFrieren({ npcs: {} }).traveler : id === 'trap_trick' ? buildTrapTrick(1) : buildSorcerer(id, lvl), lvl);
const duel = (id, lvl, seed, far = 8) => {
  const g = unitFromChar(cast('gojo', lvl), 'ally', { uid: 'gojo' }), o = unitFromChar(cast(id, lvl), 'enemy', { uid: id });
  const n = 20 * 16, b = new Battle({ grid: { w: 20, h: 16, blocked: new Uint8Array(n), height: new Float32Array(n), water: new Uint8Array(n), ox: 0, oz: 0, blockH: 1 }, seed, allies: [g], enemies: [o], inv: [] });
  g.x = 5; g.z = 7; o.x = 5 + far; o.z = 7; b.events.length = 0; return { g, o, b };
};
const plays = (b, u) => { const acts = [], act = b.act.bind(b); b.act = (w, id, ...r) => { if (w === u) acts.push(id); return act(w, id, ...r); }; return acts; };
const mine = (b, u) => { b.turn++; b.cur = u; u.acted = u.moved = false; b.runAI(u); };

test('Auto: what harm it does him is nothing while Infinity is on, to his own side and to the foes alike, and its worth while it is off', () => {
  const o = ogre(), { g, b } = fight([o]); to(b, 3);
  assert.equal(b.expectedHit(o, g), 0); assert.equal(b.harmOn ? b.threatTo(g) : 0, 0, 'so nobody fears for him');
  b.infBurn(g); b.turn++; assert.ok(b.expectedHit(o, g) > 0);
  const m = unitFromMonster('jj_general', 'enemy', { lvl: 90, uid: 'm' }), F = fight([m]); assert.ok(F.b.expectedHit(m, F.g) > 0, 'Mahoraga goes on: every blow it stops brings him nearer to going through');
});

test('Auto: whoever can take it off goes up to him and does that first, and then strikes', () => {
  let off = 0, struck = 0;
  for (let k = 0; k < 6; k++) { // (a blow can miss)
    const { g, o, b } = duel('sukuna', 70, 7 + k * 13, 2); g.inf.held = true; const did = plays(b, o); mine(b, o);
    assert.equal(did[0], 'k_cleave_the_guard', did.join()); if (b.has(g, 'infinity')) continue;
    off++; g.hp = g.maxHp; o.uses = {}; mine(b, o); struck += g.hp < g.maxHp;
  }
  assert.ok(off >= 3 && struck >= off - 1, `off ${off}, struck ${struck}`);
  // out of its reach: near enough for the next turn
  const far = duel('sukuna', 70, 7, 12), D = (w) => Math.max(Math.abs(w.o.x - w.g.x), Math.abs(w.o.z - w.g.z)); for (let i = 0; i < 3; i++) mine(far.b, far.o); assert.ok(D(far) < 9, `${D(far)}`);
  // whole fights show it: he goes for it in nearly every one (the first time it stays on: Always On)
  let opened = 0; for (let k = 0; k < 8; k++) { const w = duel('sukuna', 70, 50 + k); let i = 0; while (w.b.state === 'active' && w.b.round < 14 && i++ < 160) { const u = w.b.next(); if (!u) break; w.b.runAI(u); } opened += w.b.events.some((e) => (e.type === 'infinity' && e.fall && e.torn) || e.label === 'Always On'); } assert.ok(opened >= 6, `${opened} of 8`);
});

test('Auto: a big attack is kept for when it is off if somebody there can take it off, and nobody makes ready for blows it would stop', () => {
  const o = ogre(), s = unit('sukuna', 'enemy'), { g, b } = fight([o, s]); s.uid = 'suk'; to(b, 3);
  const C = b.aiContext(o, null), big = { name: 'B', kind: 'melee', school: 'martial', power: 3, target: 'enemy', range: 1, cd: 5, sp: 0 };
  ABILITIES.t_468 = big; try { assert.ok(b.infPlan(o, g, big, 't_468', 40, 0, C) < 40); const alone = fight([ogre()]); to(alone.b, 3); assert.equal(alone.b.infPlan(alone.b.units[1], alone.g, big, 't_468', 40, 0, alone.b.aiContext(alone.b.units[1], null)), 40, 'with nobody to open him there is nothing to wait for'); } finally { delete ABILITIES.t_468; }
  const solo = unit('sukuna', 'enemy'), F = fight([solo]); to(F.b, 3); solo.abilities = solo.abilities.filter((id) => !['k_cleave_the_guard'].includes(id)); solo._dpsV = null; F.b.turn++;
  const c = F.b.aiContext(solo, null); assert.equal(F.b.statusValue(solo, solo, 'flameblade', 1, 3, 0, c), 0, 'a burning blade burns nothing behind Infinity');
});

test('Auto: whoever has nothing that gets past it wears him down with fire, poison and wounds, and the fight ends', () => {
  for (const seed of [1, 2]) {
    const { g, o, b } = duel('frieren', 70, 900 + seed * 31); let i = 0;
    while (b.state === 'active' && b.round < 45 && i++ < 400) { const u = b.next(); if (!u) break; b.runAI(u); }
    assert.notEqual(b.state, 'active', `still at it in round ${b.round}: Gojo ${Math.round(g.hp)}, Frieren ${Math.round(o.hp)}`);
  }
  const { b, g, o } = duel('frieren', 70, 3), C = b.aiContext(o, null), was = b.statusValue(o, g, 'burn', 1, 3, 0, C); assert.ok(was > 0); g.statuses = g.statuses.filter((s) => s.id !== 'infinity'); b.turn++; assert.ok(was > b.statusValue(o, g, 'burn', 1, 3, 0, b.aiContext(o, null)));
});

test('Trap Trick\'s automatic levels lead to Wonderland, which opens him; one already on the other road goes on with it', () => {
  const t = cast('trap_trick', 70), knows = (c) => CH.knownAbilities(c).includes('wonderland');
  assert.ok(knows(t)); assert.equal(t.classes?.gw_wonderland_witch ?? t.levels?.gw_wonderland_witch, 5);
  const { b, o, g } = duel('trap_trick', 70, 5, 5), did = plays(b, o); let i = 0; while (b.state === 'active' && !did.includes('wonderland') && i++ < 12) { const u = b.next(); b.runAI(u); }
  assert.ok(did.includes('wonderland'), did.join()); assert.ok(b.infDomain(g));
  const road = GUEST_SETS.trap_trick.road; let old;
  try { GUEST_SETS.trap_trick.road = [['gb_magician', 15], ['gb_phantom_illusionist', 5], ['ga_grand_prestidigitator', 4], ['cb_cats_paw', 9]]; old = buildTrapTrick(1); guestTo(old, 33); } finally { GUEST_SETS.trap_trick.road = road; }
  guestTo(old, 100); const L = old.classes?.ga_grand_prestidigitator != null ? old.classes : old.levels;
  assert.equal(CH.totalLevel(old), 100); assert.equal(L.ga_grand_prestidigitator, 10); assert.equal(L.gw_paradox_magician, 5); assert.ok(!L.ga_mad_hatter && !knows(old));
});

test('a skill that Taunts all round, come back on whoever used it (Wonderland), does not go round for ever', () => {
  const o = ogre(), { b } = fight([o]); b.mirror = o; assert.ok(!b.calledOut(o).includes(o)); assert.doesNotThrow(() => b.applyStatus(o, o, 'taunt', 1, 2, 0, {}));
});

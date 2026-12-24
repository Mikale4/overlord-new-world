// Negative energy mends the undead and life energy mends the living, and the battle AI knows it: a wraith never
// strikes a lich with the touch that heals it (not even a free strike), it mends an undead friend who is hurt enough
// to need it, a summon is weighed by what it can do against the foes in front of it, and a healer on Auto waits
// for need instead of topping itself up at 75%. Every cleric learns a little of the other energy, poorly: a living one
// can mend an undead friend, an undead one a living friend.
import './old_classes.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster, cheb } from '../js/rpg/combat.js';
import { newCharacter, addClassLevel, gainXP, knownAbilities, derived } from '../js/rpg/character.js';
import { startingKit } from '../js/data/kits.js';
import { ABILITIES } from '../js/data/abilities.js';

const flatGrid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const cleric = (race, lvl) => {
  const c = newCharacter({ fixedKit: true, name: race + ' cleric', race, cls: 'cleric', equip: startingKit(race, 'cleric').equip, attrs: { str: 10, dex: 12, con: 12, int: 10, wis: 16, cha: 10 } });
  for (let i = 1; i < lvl; i++) { gainXP(c, 1e6); addClassLevel(c, 'cleric'); }
  c.pendingLevels = 0; c.hp = 9999; c.mp = 9999; c.sp = 9999;
  return c;
};
const fighter = (lvl) => {
  const c = newCharacter({ fixedKit: true, name: 'fighter', race: 'human', cls: 'fighter', equip: startingKit('human', 'fighter').equip, attrs: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 10 } });
  for (let i = 1; i < lvl; i++) { gainXP(c, 1e6); addClassLevel(c, 'fighter'); }
  c.pendingLevels = 0; c.hp = 9999; c.mp = 9999; c.sp = 9999;
  return c;
};
const unit = (c) => { const u = unitFromChar(c, 'ally', { controlled: false }); u.hp = u.maxHp; u.mp = u.maxMp; u.sp = u.maxSp; return u; };
function setup(allies, enemies, at, seed = 3) {
  const b = new Battle({ grid: flatGrid(), seed, allies, enemies, inv: [] });
  for (const [u, x, z, fx = 0, fz = 1] of at) { u.x = x; u.z = z; u.fx = fx; u.fz = fz; }
  b.events = [];
  return b;
}
const turnOf = (b, u) => { b.cur = u; u.moved = false; u.acted = false; u.extraMove = 0; };
const acts = (b, u) => b.events.filter((e) => e.type === 'act' && e.uid === u.uid && !e.react);
const wraithOf = (owner) => unitFromMonster('wraith', 'ally', { lvl: 14, summoner: owner.uid, summonTurns: 5 });

test('a wraith never strikes a lich with the negative energy that heals it', () => {
  for (const seed of [1, 2, 3, 4]) {
    const g = unit(cleric('ghost', 12)), w = wraithOf(g);
    const lich = unitFromMonster('elder_lich', 'enemy', { lvl: 22 });
    const b = setup([g, w], [lich], [[g, 6, 1], [w, 6, 6], [lich, 6, 7, 0, -1]], seed);
    lich.hp = Math.round(lich.maxHp * 0.6);
    const before = lich.hp;
    turnOf(b, w);
    b.runAI(w);
    assert.equal(lich.hp, before, `seed ${seed}: the lich was not mended (${acts(b, w).map((e) => e.ability).join(', ') || 'nothing done'})`);
    for (const e of acts(b, w)) assert.ok(e.tuid !== lich.uid, `seed ${seed}: no ${e.ability} on the lich`);
  }
});

test('nor a free strike, when the lich walks away from it', () => {
  const g = unit(cleric('ghost', 12)), w = wraithOf(g);
  w.traits.add('zoc'); // as though it held its ground like a fighter
  const lich = unitFromMonster('elder_lich', 'enemy', { lvl: 22 });
  const b = setup([g, w], [lich], [[g, 1, 1], [w, 6, 6], [lich, 6, 7, 0, -1]]);
  lich.hp = Math.round(lich.maxHp * 0.6);
  const before = lich.hp;
  turnOf(b, lich);
  b.move(lich, 6, 10);
  assert.ok(cheb(lich.x, lich.z, w.x, w.z) > 1, 'walked out of reach');
  assert.equal(lich.hp, before, 'no free strike mended it');
  assert.ok(!b.events.some((e) => e.react === 'zoc' && e.uid === w.uid), 'the wraith held back');
  // a living foe walking away still takes the free strike
  const bandit = unitFromMonster('bandit', 'enemy', { lvl: 10 });
  const b2 = setup([g, w], [bandit], [[g, 1, 1], [w, 6, 6], [bandit, 6, 7, 0, -1]]);
  turnOf(b2, bandit);
  b2.move(bandit, 6, 10);
  assert.ok(b2.events.some((e) => e.react === 'zoc' && e.uid === w.uid), 'struck the bandit');
});

test('a wraith mends an undead friend who needs it, and leaves one who does not', () => {
  const mk = (hpF) => {
    const g = unit(cleric('ghost', 12)), w = wraithOf(g);
    const lich = unitFromMonster('elder_lich', 'enemy', { lvl: 22 });
    const b = setup([g, w], [lich], [[g, 6, 3], [w, 6, 4], [lich, 6, 9, 0, -1]]);
    g.hp = Math.round(g.maxHp * hpF);
    turnOf(b, w);
    const before = g.hp;
    b.runAI(w);
    return { did: acts(b, w).map((e) => e.ability), healed: g.hp > before };
  };
  const low = mk(0.3);
  assert.ok(low.did.includes('grave_touch') && low.healed, `the cleric at 30%: ${low.did.join(', ')}`);
  const fine = mk(0.92);
  assert.ok(!fine.did.includes('grave_touch'), `the cleric at 92%: ${fine.did.join(', ')}`);
});

test('a summon is weighed by what it can do against these foes', () => {
  const g = unit(cleric('ghost', 15));
  const ab = ABILITIES.summon_wraith;
  const vs = (ids) => {
    const es = ids.map((id) => unitFromMonster(id, 'enemy', { lvl: 12 }));
    const b = setup([g], es, [[g, 6, 1], ...es.map((e, i) => [e, 4 + i * 2, 9])]);
    return b.summonWorth(g, ab, { foes: es, friends: [g] });
  };
  const living = vs(['bandit', 'bandit', 'bandit']), dead = vs(['skeleton', 'zombie', 'ghoul']);
  assert.ok(dead < living * 0.7, `a wraith against the undead ${Math.round(dead)}, against bandits ${Math.round(living)}`);
});

test('a healer on Auto does not mend itself at 75% when the foes cannot bring it low; at 30% it does', () => {
  const run = (hpF) => {
    const c = unit(cleric('human', 6));
    const gob = unitFromMonster('goblin', 'enemy', { lvl: 2 });
    gob.hp = gob.maxHp = 200;
    const b = setup([c], [gob], [[c, 6, 5], [gob, 6, 6, 0, -1]]);
    c.hp = Math.round(c.maxHp * hpF);
    turnOf(b, c);
    b.runAI(c);
    return acts(b, c).map((e) => e.ability);
  };
  const healing = (a) => a.some((id) => ABILITIES[id]?.kind === 'heal');
  const at75 = run(0.75);
  assert.ok(!healing(at75), `at 75%: ${at75.join(', ')}`);
  const at30 = run(0.3);
  assert.ok(healing(at30), `at 30%: ${at30.join(', ')}`);
});

test('every cleric learns a little of the other energy at 10 and 13: half as strong, dearer, shorter', () => {
  const human = cleric('human', 13), ghost = cleric('ghost', 13), young = cleric('human', 9), mid = cleric('ghost', 10);
  const hk = knownAbilities(human), gk = knownAbilities(ghost);
  assert.ok(hk.includes('faint_dark_mending') && hk.includes('faint_dark_cure'), 'a living cleric: the dark ones');
  assert.ok(!hk.includes('faint_light'));
  assert.ok(gk.includes('faint_light') && gk.includes('faint_cure'), 'an undead cleric: the life ones');
  assert.ok(!gk.includes('faint_dark_mending') && !gk.includes('light_healing'), 'and its own healing is still negative energy');
  assert.ok(!knownAbilities(young).some((id) => id.startsWith('faint_')), 'nothing before Cleric 10');
  assert.ok(knownAbilities(mid).includes('faint_light') && !knownAbilities(mid).includes('faint_cure'), 'the 1st-tier one at 10, the 2nd-tier one at 13');
  for (const [faint, full] of [['faint_light', 'light_healing'], ['faint_cure', 'middle_cure'], ['faint_dark_mending', 'dark_mending'], ['faint_dark_cure', 'dark_cure']]) {
    const F = ABILITIES[faint], P = ABILITIES[full];
    assert.equal(F.tier, P.tier, faint);
    assert.ok(F.power <= P.power * 0.6 && F.base <= P.base * 0.6, `${faint} mends about half of ${full}`);
    assert.ok(F.mp > P.mp && F.range < P.range, `${faint} costs more and reaches less far`);
  }
});

test('a ghost cleric mends its living friend with Faint Light Healing, and never itself with it', () => {
  const gc = cleric('ghost', 10), g = unit(gc), f = unit(fighter(10));
  // the Crypt's undead: the cleric's own dark spells would mend them, so the fighter's heal is what is left to do
  const gs = [0, 1].map(() => unitFromMonster('skeleton', 'enemy', { lvl: 8 }));
  const b = setup([g, f], gs, [[g, 6, 2], [f, 6, 5], [gs[0], 6, 6, 0, -1], [gs[1], 7, 6, -1, -1]]);
  f.hp = Math.round(f.maxHp * 0.25);
  turnOf(b, g);
  const before = f.hp;
  b.runAI(g);
  const a = acts(b, g);
  assert.ok(a.some((e) => (e.ability === 'faint_light' || e.ability === 'faint_cure') && e.tuid === f.uid), 'healed the fighter: ' + a.map((e) => e.ability).join(', '));
  assert.ok(f.hp > before);
  assert.equal(b.healEffect(ABILITIES.faint_light, g), 'harm', 'life energy would burn the ghost');
  assert.equal(b.healEffect(ABILITIES.faint_dark_mending, f), 'none', 'and a living cleric\'s faint dark mending does nothing to the living');
  assert.ok(derived(gc).heal > 0);
});

// A ghost cleric on Auto with Rabbit Foot (a tome's spell, through a level of Mage) hasted herself and her wraith turn
// after turn against skeletons and never struck: haste was worth a whole turn of her best spell against a practice
// target, and her best spell is negative energy, which mends the walking dead.
const ghostCleric = () => {
  const c = cleric('ghost', 15);
  for (let i = 0; i < 10; i++) { gainXP(c, 1e6); addClassLevel(c, 'priest'); }
  gainXP(c, 1e6); addClassLevel(c, 'mage');
  c.pendingLevels = 0; c.learned = [...(c.learned || []), 'rabbit_foot'];
  return c;
};
test('a ghost cleric on Auto fights the walking dead instead of hasting herself over and over', () => {
  for (const kind of ['skeleton', 'zombie']) {
    const me = unit(ghostCleric());
    assert.ok(me.abilities.includes('rabbit_foot'));
    const wr = wraithOf(me);
    const foes = Array.from({ length: 4 }, () => unitFromMonster(kind, 'enemy', { lvl: 8 }));
    for (const f of foes) f.hp = f.maxHp = 400;
    const b = setup([me, wr], foes, [[me, 6, 3], [wr, 6, 5], ...foes.map((f, i) => [f, 4 + i, 6, 0, -1])]);
    const used = [];
    for (let r = 0; r < 4; r++) { const n = b.events.length; turnOf(b, me); b.runAI(me); used.push(...b.events.slice(n).filter((e) => e.type === 'act' && e.uid === me.uid && !e.react).map((e) => e.ability)); }
    assert.ok(used.filter((id) => id === 'rabbit_foot').length <= 1, `${kind}: ${used.join(', ')}`);
    assert.ok(used.filter((id) => id === 'magic_arrow' || id === 'attack' || id === 'desecrate' || id === 'faint_light').length >= 2, `${kind}: ${used.join(', ')}`);
  }
});

test('a ghost cleric who has learned the holy spells burns the walking dead with them, and hastes no one at the end', () => {
  for (const kind of ['skeleton', 'zombie']) {
    const c = ghostCleric();
    c.learned.push('holy_light_spell', 'holy_ray', 'sunlight');
    const me = unit(c);
    const wr = wraithOf(me);
    const foes = [unitFromMonster('ghoul', 'enemy', { lvl: 10 }), ...Array.from({ length: 3 }, () => unitFromMonster(kind, 'enemy', { lvl: 8 }))];
    const b = setup([me, wr], foes, [[me, 7, 3], [wr, 7, 6], ...foes.map((f, i) => [f, 4 + i, i < 3 ? 4 : 7, 0, -1])]);
    const used = [];
    for (let r = 0; r < 4 && foes.some((f) => f.alive); r++) { const n = b.events.length; turnOf(b, me); b.runAI(me); used.push(...b.events.slice(n).filter((e) => e.type === 'act' && e.uid === me.uid && !e.react).map((e) => e.ability)); }
    assert.ok(['holy_light_spell', 'holy_ray', 'sunlight'].includes(used[0]), `${kind}: ${used.join(', ')}`);
    assert.ok(!used.includes('rabbit_foot'), `${kind}: ${used.join(', ')}`);
    assert.ok(used.filter((id) => ['holy_light_spell', 'holy_ray', 'sunlight'].includes(id)).length >= 2, `${kind}: ${used.join(', ')}`);
  }
});

test('haste still goes on a heavy hitter when the caster has little better to do, and not again while it holds', () => {
  const mage = newCharacter({ fixedKit: true, name: 'mage', race: 'human', cls: 'mage', equip: startingKit('human', 'mage').equip, attrs: { str: 8, dex: 12, con: 10, int: 16, wis: 10, cha: 10 } });
  mage.hp = mage.mp = mage.sp = 9999; mage.learned = ['rabbit_foot'];
  const m = unit(mage), f = unit(fighter(14));
  const gob = unitFromMonster('ogre', 'enemy', { lvl: 8 });
  gob.hp = gob.maxHp = 900;
  const b = setup([m, f], [gob], [[m, 6, 2], [f, 6, 5], [gob, 6, 6, 0, -1]]);
  turnOf(b, m);
  b.runAI(m);
  const a = acts(b, m);
  assert.equal(a[0]?.ability, 'rabbit_foot', a.map((e) => e.ability).join(', '));
  assert.ok(f.statuses.some((s) => s.id === 'haste'));
  // with its two turns still to run, another is worth nothing
  const C = { foes: [gob], friends: [m, f] };
  assert.equal(b.statusValue(m, f, 'haste', 1, 2, undefined, C), 0);
});

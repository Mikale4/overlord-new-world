// The Spiritualist (data/spiritualist.js, rpg/worship.js; this game's own): a human-only archetype class for a pure
// Cleric, Bard and Priest, whose prayers and chants gather for 1-3 turns before they land.
import './old_classes.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { ABILITIES, abilityFacts } from '../js/data/abilities.js';
import { CLASSES } from '../js/data/classes.js';
import { POOLS, poolFor } from '../js/data/rolls.js';
import { CHARGE, chargeCost, worshipOf, SPIRIT_SKILLS, SPIRIT_POOLS, SPIRIT_GRANTS } from '../js/data/spiritualist.js';
import { packUnit, unpackUnit, battleHash } from '../js/game/coopbattle.js';

const grid = (w = 15, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
// A level 100 Spiritualist: Cleric 15, Bard 15, Priest 10, Spiritualist 60. picks: the roll to take in a slot.
const spirit = (picks = []) => {
  const c = CH.newCharacter({ fixedKit: !picks.length, name: 'Sister', race: 'human', cls: 'cleric', isPlayer: true, attrs: { str: 8, dex: 12, con: 12, int: 10, wis: 18, cha: 18 } });
  c.pendingLevels = 99;
  const pick = (id, opts) => picks.find((p) => opts.includes(p)) || opts[0];
  for (let i = 1; i < 15; i++) CH.addClassLevel(c, 'cleric', false, pick);
  for (let i = 0; i < 15; i++) CH.addClassLevel(c, 'bard', false, pick);
  for (let i = 0; i < 10; i++) CH.addClassLevel(c, 'priest', false, pick);
  for (let i = 0; i < 60; i++) CH.addClassLevel(c, 'spiritualist', false, pick);
  CH.restore(c);
  return c;
};
const setup = (picks, foes = 1) => {
  const u = unitFromChar(spirit(picks), 'ally');
  const ally = unitFromMonster('goblin', 'ally', { lvl: 30 });
  const gs = Array.from({ length: foes }, () => unitFromMonster('goblin', 'enemy', { lvl: 30 }));
  const b = new Battle({ grid: grid(), seed: 7, allies: [u, ally], enemies: gs, inv: [] });
  u.x = 3; u.z = 5; ally.x = 2; ally.z = 5;
  gs.forEach((g, i) => { g.x = 7; g.z = 3 + i * 2; g.hp = g.maxHp = 99999; g.immune = []; });
  u.mp = u.maxMp = 9999;
  b.cur = u; u.acted = u.moved = false; b.events.length = 0;
  const turn = () => { b.endTurn(u); b.cur = u; u.acted = u.moved = false; b.turn++; b.startTurn(u); };
  return { b, u, ally, gs, turn };
};

test('the class: human only, after Cleric 15, Bard 15 and Priest 10, and nothing else', () => {
  const S = CLASSES.spiritualist;
  assert.equal(S.tier, 'archetype'); assert.equal(S.max, 60); assert.equal(S.caster, 'divine'); assert.equal(S.casterMult, 0.5);
  const c = CH.newCharacter({ name: 'T', race: 'human', cls: 'cleric' });
  c.classes = { cleric: 15, bard: 15, priest: 10 };
  assert.ok(CH.classStatus(c, 'spiritualist').ok);
  c.classes.fighter = 1;
  assert.ok(!CH.classStatus(c, 'spiritualist').ok, 'a level in another class bars it');
  delete c.classes.fighter;
  c.classes.bard = 14;
  assert.ok(!CH.classStatus(c, 'spiritualist').ok, 'Bard must be maxed');
  c.classes.bard = 15;
  const elf = structuredClone(c); elf.race = 'elf';
  assert.ok(!CH.classStatus(elf, 'spiritualist').ok, 'humans only');
  c.pendingLevels = 60;
  for (let i = 0; i < 60; i++) CH.addClassLevel(c, 'spiritualist');
  assert.equal(CH.totalLevel(c), 100);
  assert.ok(CH.classStatus(c, 'fighter').locked, 'every level left goes to the Spiritualist');
  const d = CH.derived(c);
  assert.ok(Math.abs(d.worship - worshipOf(d.heal, d.pres)) < 1e-9 && d.worship > 0);
  assert.equal(CH.maxTier(c, 'divine'), 8, 'half a divine caster level a level: tier 8 at 100');
});

test('every slot rolls three, and every ability is real', () => {
  for (const [lvl, ids] of Object.entries(SPIRIT_GRANTS)) for (const id of ids) {
    assert.ok(ABILITIES[id], id);
    assert.equal(POOLS[id]?.length, 3, `${id} at ${lvl} rolls 3`);
    for (const x of POOLS[id]) assert.ok(ABILITIES[x], x);
  }
  assert.deepEqual(poolFor('human', 'spiritualist', 'sp_smite', ABILITIES), ['sp_smite', 'sp_lance', 'sp_searing']);
  assert.equal(Object.keys(SPIRIT_POOLS).length, 22);
  for (const [id, a] of Object.entries(SPIRIT_SKILLS)) {
    assert.equal(a.school, 'worship', id);
    assert.ok(abilityFacts(id).length, id);
    if (a.kind !== 'passive') assert.ok(a.worship === 'prayer' || a.worship === 'chant', id);
  }
  assert.ok(abilityFacts('sp_smite').some((f) => /×1 \/ ×2\.2 \/ ×3\.6/.test(f)));
});

test('charges: 1-3 turns, more MP, stronger, longer', () => {
  assert.deepEqual([CHARGE[1].mul, CHARGE[2].mul, CHARGE[3].mul], [1, 2.2, 3.6]);
  assert.deepEqual([CHARGE[1].turns, CHARGE[2].turns, CHARGE[3].turns], [2, 3, 4]);
  const ab = ABILITIES.sp_smite;
  assert.deepEqual([1, 2, 3].map((n) => chargeCost(ab, n)), [10, 16, 22]);
  assert.equal(chargeCost(ABILITIES.sp_miracle, 3), 60, 'a capstone pays its own');
});

test('a prayer is paid when begun, kneels, and lands at the start of the turn its gathering ends', () => {
  const { b, u, gs, turn } = setup([]);
  const mp = u.mp;
  assert.ok(b.act(u, 'sp_smite', 7, 3, { charge: 1 }));
  assert.equal(mp - u.mp, 10);
  assert.ok(u.acted && u.moved && u.worship?.left === 1 && b.has(u, 'praying'));
  const h0 = gs[0].hp;
  turn();
  const one = h0 - gs[0].hp;
  assert.ok(one > 0 && !u.worship && !u.acted && !u.moved, 'landed, and the turn is the unit\'s own');
  u.echo = 0;
  assert.ok(b.act(u, 'sp_smite', 7, 3, { charge: 3 }));
  const h1 = gs[0].hp;
  turn(); assert.ok(u.worship && u.acted && u.moved && gs[0].hp === h1 && !b.canMove(u), 'kneeling: no moving, no acting');
  turn(); assert.ok(u.worship && gs[0].hp === h1);
  turn(); assert.ok(!u.worship);
  const three = h1 - gs[0].hp;
  assert.ok(three > one * 2.6, `×3.6 lands harder (${one} → ${three})`);
});

test('a chant dances: it can move between, but not act, and lands round the dancer', () => {
  const { b, u, gs, turn } = setup(['sp_ecstatic_dance']);
  const m0 = b.moveRange(u);
  assert.ok(b.act(u, 'sp_rebuke', 3, 5, { charge: 2 }));
  assert.equal(b.moveRange(u), m0 + 1, 'Ecstatic Dance: +1 Move while chanting');
  turn();
  assert.ok(u.worship && u.acted && b.canMove(u));
  assert.ok(b.canUse(u, 'sp_smite'), 'no second one while one gathers');
  b.move(u, 6, 4);
  const h = gs[0].hp;
  turn();
  assert.ok(!u.worship && gs[0].hp < h, 'it lands where the dancer stands now');
});

test('what breaks it, and what does not', () => {
  { const { b, u, gs } = setup(['sp_untroubled']); // no Unbroken Faith
    b.act(u, 'sp_smite', 7, 3, { charge: 2 }); const mp = u.mp;
    b.damage(u, 30, 'slash', gs[0]); assert.ok(u.worship, 'damage does not break it');
    b.worshipShaken(u, 'fear'); assert.ok(u.worship, 'Untroubled Mind: fear does not');
    b.worshipShaken(u, 'stun'); assert.ok(!u.worship && u.mp === mp && !b.has(u, 'praying'), 'a stun breaks it, and the MP is gone');
  }
  { const { b, u, gs } = setup(['sp_untroubled']);
    b.act(u, 'sp_smite', 7, 3, { charge: 2 }); u.x = 3; u.z = 6; gs[0].x = 4; gs[0].z = 5;
    b.push(gs[0], u, 1); assert.ok(!u.worship, 'knocked off their knees: a prayer breaks');
  }
  { const { b, u, gs } = setup(['sp_unshaken']);
    b.act(u, 'sp_rebuke', 3, 5, { charge: 2 }); u.x = 3; u.z = 6; gs[0].x = 4; gs[0].z = 5;
    b.push(gs[0], u, 1); assert.ok(u.worship, 'a dancer keeps their feet');
    b.worshipShaken(u, 'silence'); assert.ok(u.worship, 'Unshaken Voice: silence does not break a chant');
  }
  { const { b, u } = setup([]); // Unbroken Faith (the first roll)
    assert.ok(u.wor?.unbroken);
    b.act(u, 'sp_smite', 7, 3, { charge: 2 });
    b.worshipShaken(u, 'stun'); assert.ok(u.worship && u.unbrokenUsed, 'Unbroken Faith holds once');
    b.worshipShaken(u, 'stun'); assert.ok(!u.worship, 'and only once');
  }
  { const { b, u, gs } = setup(['sp_untroubled']);
    b.act(u, 'sp_smite', 7, 3, { charge: 2 });
    for (let i = 0; i < 40 && u.worship; i++) b.applyStatus(gs[0], u, 'stun', 1, 1, 0, null);
    assert.ok(!u.worship, 'a stun that lands breaks it');
  }
});

test('stopping on purpose: the MP is lost, a turn it took is given back', () => {
  const { b, u, turn } = setup([]);
  b.act(u, 'sp_smite', 7, 3, { charge: 3 });
  turn();
  const mp = u.mp;
  assert.ok(b.stopWorship(u));
  assert.ok(!u.worship && !u.acted && !u.moved && u.mp === mp);
  b.act(u, 'sp_smite', 7, 3, { charge: 2 });
  assert.ok(b.stopWorship(u) && u.acted, 'stopping the turn it began does not give the action back');
});

test('a mark strikes only the foes still on it; a prayer on one follows them, or finds another', () => {
  { const { b, u, ally, gs, turn } = setup([], 2);
    gs[0].x = 7; gs[0].z = 5; gs[1].x = 7; gs[1].z = 9; ally.x = 8; ally.z = 5;
    const ah = ally.hp, h0 = gs[0].hp, h1 = gs[1].hp;
    assert.ok(b.act(u, 'sp_pillar', 7, 5, { charge: 1 }));
    assert.deepEqual(b.worshipMarks().map((m) => [m.x, m.z, m.r]), [[7, 5, 2]]);
    turn();
    assert.ok(gs[0].hp < h0 && gs[1].hp === h1 && ally.hp === ah);
    assert.equal(b.worshipMarks().length, 0);
  }
  { const { b, u, gs, turn } = setup([], 2);
    b.act(u, 'sp_smite', 7, 3, { charge: 1 }); gs[0].x = 9; gs[0].z = 3; const h0 = gs[0].hp;
    turn(); assert.ok(gs[0].hp < h0, 'it follows them');
    u.echo = 0;
    b.act(u, 'sp_smite', 9, 3, { charge: 1 }); b.kill(gs[0], u); const h1 = gs[1].hp;
    turn(); assert.ok(gs[1].hp < h1, 'they fell: it turns to another');
  }
});

test('buffs last by charge; the fallen are raised; Miracle makes everyone whole', () => {
  { const { b, u, ally, turn } = setup([]);
    b.act(u, 'sp_courage', 3, 5, { charge: 3 }); turn(); turn(); turn();
    const s = ally.statuses.find((x) => x.id === 'atk_up');
    assert.ok(s && s.turns >= 3 && Math.abs(s.value - 0.225) < 1e-9, 'Chant of Courage ×3: 4 turns, 1.5× as strong');
  }
  { const { b, u, ally, turn } = setup(['sp_return']);
    b.damage(ally, ally.hp + 999, 'true', u, {});
    const [cell] = b.targetCells(u, 'sp_return');
    assert.ok(cell && b.act(u, 'sp_return', cell[0], cell[1], { charge: 2 }));
    turn(); turn();
    assert.ok(ally.alive && Math.abs(ally.hp - Math.round(ally.maxHp * 0.45)) <= 1);
  }
  { const { b, u, ally, turn } = setup(['sp_miracle']);
    b.damage(ally, ally.hp + 999, 'true', u, {}); u.hp = 10; u.statuses.push({ id: 'poison', turns: 3, value: 5 });
    assert.ok(b.act(u, 'sp_miracle', u.x, u.z, {}) && u.worship.n === 3, 'always gathered 3 turns');
    turn(); turn(); assert.ok(u.worship);
    turn();
    assert.ok(ally.alive && u.hp === u.maxHp && !b.has(u, 'poison'));
    assert.equal(b.canUse(u, 'sp_miracle'), 'Already used');
  }
});

test('Auto: gathers long when safe, short when threatened; foes step out of marks and go for the worshipper', () => {
  const run = (rooted) => {
    const u = unitFromChar(spirit(), 'ally', { controlled: false });
    u.abilities = u.abilities.filter((id) => id.startsWith('sp_') || id === 'attack');
    const ally = unitFromMonster('ogre', 'ally', { lvl: 60 });
    const foes = [unitFromMonster('ogre', 'enemy', { lvl: 60 }), unitFromMonster('ogre', 'enemy', { lvl: 60 })];
    const b = new Battle({ grid: grid(), seed: 11, allies: [u, ally], enemies: foes, inv: [] });
    u.x = 2; u.z = 5; ally.x = 3; ally.z = 5;
    foes[0].x = rooted ? 9 : 5; foes[0].z = 5; foes[1].x = rooted ? 9 : 13; foes[1].z = 7;
    foes.forEach((f) => { f.abilities = ['ogre_smash', 'attack']; if (rooted) f.statuses.push({ id: 'root', turns: 5 }); });
    b.cur = u; u.acted = u.moved = false;
    b.runAI(u);
    return u.worship;
  };
  assert.equal(run(true)?.n, 3, 'safe: 3 turns');
  assert.equal(run(false)?.n, 1, 'an ogre at hand: 1 turn');
  let out = 0, hit = 0;
  for (let seed = 1; seed <= 4; seed++) {
    { const u = unitFromChar(spirit(), 'ally', { controlled: false }), f = unitFromMonster('ogre', 'ally', { lvl: 60 }), g = unitFromMonster('goblin', 'enemy', { lvl: 60 });
      const b = new Battle({ grid: grid(), seed, allies: [u, f], enemies: [g], inv: [] });
      u.x = 2; u.z = 5; f.x = 2; f.z = 8; g.x = 9; g.z = 5; g.abilities = ['attack']; u.mp = 9999; b.cur = u; u.acted = u.moved = false;
      b.act(u, 'sp_pillar', 9, 5, { charge: 2 });
      b.cur = g; g.acted = g.moved = false; b.runAI(g);
      if (Math.max(Math.abs(g.x - 9), Math.abs(g.z - 5)) > 2) out++;
    }
    { const u = unitFromChar(spirit(), 'ally', { controlled: false }), f = unitFromMonster('goblin', 'ally', { lvl: 60 }), o = unitFromMonster('ogre', 'enemy', { lvl: 60 });
      const b = new Battle({ grid: grid(), seed, allies: [u, f], enemies: [o], inv: [] });
      u.x = 5; u.z = 5; f.x = 5; f.z = 7; o.x = 5; o.z = 6; o.abilities = ['ogre_smash', 'attack']; o.sp = 99; u.mp = 9999; u.unbrokenUsed = true; b.cur = u; u.acted = u.moved = false;
      b.act(u, 'sp_courage', 5, 5, { charge: 3 });
      const n0 = b.log.length;
      b.cur = o; o.acted = o.moved = false; b.runAI(o);
      if (b.log.slice(n0).some((t) => /Ogre uses Ogre Smash/.test(t)) && b.log.slice(n0).some((t) => /Sister takes/.test(t))) hit++;
    }
  }
  assert.ok(out >= 3, `foes step out of a mark (${out}/4)`);
  assert.ok(hit >= 3, `a foe that can stun goes for the one at prayer (${hit}/4)`);
});

test('a whole fight on Auto ends, and a gathering prayer travels with the unit in co-op', () => {
  const u = unitFromChar(spirit(), 'ally', { controlled: false });
  const fighter = unitFromMonster('ogre', 'ally', { lvl: 75 });
  const foes = [unitFromMonster('skeleton', 'enemy', { lvl: 70 }), unitFromMonster('skeleton', 'enemy', { lvl: 70 }), unitFromMonster('ghoul', 'enemy', { lvl: 70 })];
  const b = new Battle({ grid: grid(13, 11), seed: 3, allies: [u, fighter], enemies: foes, inv: [], placement: {} });
  let turns = 0, began = 0;
  while (b.state === 'active' && turns++ < 150) { const v = b.next(); if (!v) break; b.runAI(v); if (v === u && u.worship) began++; }
  assert.notEqual(b.state, 'active');
  assert.ok(b.log.some((t) => /begins to (pray|chant)/.test(t)), 'Auto prays');
  const { b: b2, u: u2 } = setup([]);
  b2.act(u2, 'sp_smite', 7, 3, { charge: 2 });
  const back = unpackUnit(packUnit(u2), {});
  assert.deepEqual(back.worship, u2.worship);
  const h = battleHash(b2); u2.worship.left = 1; assert.notEqual(battleHash(b2), h, 'the hash sees it');
});

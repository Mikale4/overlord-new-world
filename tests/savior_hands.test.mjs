// World Savior (data/canon_items.js) in either hand, on Auto, and in anyone's hands: an off-hand club grows and hits
// with what it has grown into; its Last Blow from the off hand is the club's blow, once a battle, and the club stays;
// Auto uses the Last Blow and weighs the club by what it has become; the numbers you aim by show it; and its growth is the club's, not its holder's.
import './old_classes.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document ||= {}; globalThis.window ||= { addEventListener() {} };

const CH = await import('../js/rpg/character.js');
const { ITEMS } = await import('../js/data/items.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { saviorMul, saviorLastMul } = await import('../js/data/canon_items.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const { Game } = await import('../js/game/game.js');

const grid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
// a thief (Two-Weapon Fighting from the thief's 2nd level): a dagger in the main hand, the club in the off hand
const rogue = (blows = 0) => {
  const c = CH.newCharacter({ fixedKit: true, name: 'R', race: 'human', cls: 'thief', isPlayer: true, attrs: { str: 14, dex: 16, con: 14, int: 12, wis: 10, cha: 10 } });
  for (let i = 1; i < 15; i++) { c.pendingLevels = 1; CH.addClassLevel(c, 'thief'); }
  const inv = [];
  CH.invAdd(inv, 'dagger_iron', 1); CH.invAdd(inv, 'world_savior', 1);
  assert.equal(CH.equipItem(c, inv, 'dagger_iron', 'main'), null);
  assert.equal(CH.equipItem(c, inv, 'world_savior', 'off'), null, 'the club goes in the off hand');
  c.saviorBlows = blows;
  CH.restore(c);
  return c;
};
const fight = (c, seed = 3) => {
  const u = unitFromChar(c, 'ally', { controlled: false }), t = unitFromMonster('ogre', 'enemy', { lvl: 20 });
  t.maxHp = t.hp = 1e7;
  const b = new Battle({ grid: grid(), seed, allies: [u], enemies: [t], inv: [] });
  u.x = 3; u.z = 5; u.fx = 1; u.fz = 0; t.x = 4; t.z = 5; t.fx = -1; t.fz = 0;
  b.cur = u; b.events.length = 0;
  return { b, u, t };
};

test('World Savior in the off hand grows with every off-hand blow it lands, and hits with what it has become', () => {
  const c = rogue(0), { b, u, t } = fight(c);
  assert.ok(u.s.offhand, 'an off-hand weapon');
  let landed = 0;
  for (let i = 0; i < 40; i++) if (b.strike(u, t, ABILITIES.attack, 'attack', { physical: true, offhand: true })) landed++;
  assert.ok(landed > 0);
  assert.equal(c.saviorBlows, landed, 'every off-hand blow it lands counts');
  // and the main hand's dagger is not World Savior: its blows do not count
  const before = c.saviorBlows;
  for (let i = 0; i < 10; i++) b.strike(u, t, ABILITIES.attack, 'attack', { physical: true });
  assert.equal(c.saviorBlows, before, 'the dagger\'s blows are not the club\'s');
  // grown: the off-hand blows hit about five times as hard at 100 blows
  const sum = (blows) => { let s = 0; for (let i = 0; i < 60; i++) { c.saviorBlows = blows; s += b.strike(u, t, ABILITIES.attack, 'attack', { physical: true, offhand: true }) || 0; } return s; };
  const r = sum(100) / sum(0);
  assert.ok(r > 4.3 && r < 5.7, `100 blows make the off-hand club about five times as strong (${r.toFixed(2)})`);
});

test('the Last Blow from the off hand is the club\'s own blow, with all it has grown into: once a battle, and the club stays', () => {
  const c = rogue(50), { b, u, t } = fight(c);
  assert.ok(u.abilities.includes('savior_last_blow'), 'the club in the off hand still offers its Last Blow');
  t.statuses.push({ id: 'stun', turns: 3 });
  const before = t.hp;
  u.acted = false;
  b.act(u, 'savior_last_blow', t.x, t.z);
  const dealt = before - t.hp;
  assert.ok(dealt > 0 && b.events.some((e) => /World Savior has become/.test(e.text || '')), 'it lands');
  assert.equal(c.equip.off, 'world_savior', 'World Savior never breaks');
  assert.equal(c.saviorBlows, 51, 'it keeps what it has grown into, and the Last Blow is one more blow landed');
  // once a battle: not again in this one, and again in the next
  u.acted = false;
  const after = t.hp;
  assert.ok(b.canUse(u, 'savior_last_blow'), 'not twice in one battle');
  b.act(u, 'savior_last_blow', t.x, t.z);
  assert.equal(t.hp, after);
  const next = fight(c, 4);
  assert.ok(!next.b.canUse(next.u, 'savior_last_blow'), 'ready again in the next battle');
  assert.equal(c.equip.main, 'dagger_iron', 'the dagger stays');
  assert.equal(u.saviorHand, 'off', 'struck from the off hand (combat.js strike rolls it with the off hand\'s dice)');
  assert.equal(saviorLastMul({ saviorBlows: 50 }), 11);
});

test('Auto strikes the Last Blow once a battle, keeps the club, and swings it more the more it has grown', () => {
  for (const blows of [120, 250]) {
    const c = rogue(blows), { b, u } = fight(c, 7);
    const used = [];
    for (let turn = 0; turn < 12 && b.state === 'active'; turn++) {
      const n = b.events.length;
      u.acted = u.moved = false; b.cur = u;
      b.runAI(u);
      for (const e of b.events.slice(n)) if (e.type === 'act' && e.uid === u.uid) used.push(e.ability);
    }
    assert.equal(used.filter((x) => x === 'savior_last_blow').length, 1, `at ${blows} blows Auto struck the Last Blow once (used: ${used.join(', ')})`);
    assert.ok(c.equip.off === 'world_savior', 'the club is still in hand');
  }
  // what the AI expects of a plain Attack grows with the club in the off hand
  const weak = rogue(0), strong = rogue(200);
  const ev = (c) => { const { b, u, t } = fight(c); return b.expectedDamage(u, t, ABILITIES.attack, 'attack', false); };
  assert.ok(ev(strong) > ev(weak) * 1.5, `a grown club makes a plain Attack worth more to Auto (${ev(weak).toFixed(1)} → ${ev(strong).toFixed(1)})`);
});

test('the numbers you aim by count the club\'s growth, and its Last Blow', () => {
  const inv = [], c = CH.newCharacter({ fixedKit: true, name: 'F', race: 'human', cls: 'fighter', isPlayer: true, attrs: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 10 } });
  for (let i = 1; i < 20; i++) { c.pendingLevels = 1; CH.addClassLevel(c, 'fighter'); }
  CH.invAdd(inv, 'world_savior', 1); CH.equipItem(c, inv, 'world_savior', 'main'); CH.restore(c);
  c.saviorBlows = 0;
  let { b, u, t } = fight(c);
  const plain = b.forecast(u, t, 'attack');
  c.saviorBlows = 100;
  const grown = b.forecast(u, t, 'attack');
  assert.ok(grown.max >= plain.max * 4.5, `the forecast grows with the club (${plain.max} → ${grown.max})`);
  assert.ok(grown.notes.some((n) => /World Savior ×5 \(100 blows\)/.test(n)), grown.notes.join(' | '));
  const last = b.forecast(u, t, 'savior_last_blow');
  assert.ok(last.notes.some((n) => /Last Blow ×21/.test(n)), last.notes.join(' | '));
});

test('World Savior\'s growth is the club\'s: it goes with the club to whoever holds it next, and is kept on the save', () => {
  const g = Object.create(Game.prototype);
  const a = rogue(0), z = rogue(0);
  z.equip.off = null;
  g.S = { player: a, companions: { z }, party: [] };
  a.saviorBlows = 37; // a save from before: the count was on its holder
  let held = g.saviorLend();
  assert.equal(g.S.saviorBlows, 37, 'the most anyone had landed with it is the club\'s');
  assert.deepEqual(held, [a]);
  a.saviorBlows += 5; // the fight's blows
  g.saviorReturn(held);
  assert.equal(g.S.saviorBlows, 42);
  // handed to another: they swing it with all 42
  a.equip.off = null; z.equip.off = 'world_savior';
  held = g.saviorLend();
  assert.deepEqual(held, [z]);
  assert.equal(z.saviorBlows, 42);
  assert.equal(saviorMul(z), saviorMul({ saviorBlows: 42 }));
  // its Last Blow struck: one more blow landed, and nothing it had become is lost
  z.saviorBlows += 1;
  g.saviorReturn(held);
  assert.equal(g.S.saviorBlows, 43);
});

test('the club and its Last Blow say so', () => {
  assert.match(ITEMS.world_savior.desc, /from either hand/);
  assert.match(ITEMS.world_savior.desc, /Once a battle, Last Blow/);
  assert.match(ITEMS.world_savior.desc, /never breaks/);
  assert.match(ABILITIES.savior_last_blow.desc, /once a battle/);
});

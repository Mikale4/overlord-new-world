// What attribute points add to harm (#402): js/rpg/character.js TRAIN, js/rpg/combat.js trainOf.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ||= { getItem: () => null, setItem() {}, removeItem() {} };
const CH = await import('../js/rpg/character.js');
const C = await import('../js/rpg/combat.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { ITEMS } = await import('../js/data/items.js');

const ARM = { jb_warrior: 'greataxe_iron', jb_ranger: 'shortbow' };
const mk = (cls, a, n, o = {}) => {
  const c = CH.newCharacter({ fixedKit: true, name: 'T', sex: 'f', race: 'human', cls, isPlayer: true, attrs: { str: 12, dex: 12, con: 12, int: 12, wis: 12, cha: 12 }, ...o });
  if (ARM[cls]) { assert.ok(ITEMS[ARM[cls]], ARM[cls]); c.equip.main = ARM[cls]; }
  c.attrPoints = n;
  for (let i = 0; i < n; i++) assert.ok(CH.spendAttr(c, a));
  CH.restore(c);
  return c;
};
const grid = () => ({ w: 12, h: 12, ox: 0, oz: 0, height: new Int16Array(144), blocked: new Uint8Array(144), water: new Uint8Array(144) });
const fight = (c) => {
  const u = C.unitFromChar(c, 'ally', { uid: 'u' }), t = C.unitFromMonster('troll', 'enemy', { lvl: 30, uid: 't' });
  Object.assign(u, { x: 5, z: 5 }); Object.assign(t, { x: 6, z: 5 });
  return [new C.Battle({ grid: grid(), units: [u, t], seed: 5, place: false }), u, t];
};
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

test('each point spent on the attribute a weapon uses adds to its harm; none for where they began', () => {
  near(CH.derived(mk('jb_warrior', 'str', 0)).train.hit, 0);
  near(CH.derived(mk('jb_warrior', 'str', 10)).train.hit, 10 * CH.TRAIN.str);
  near(CH.derived(mk('jb_warrior', 'con', 10)).train.hit, 0);
  near(CH.derived(mk('jb_ranger', 'dex', 10)).train.hit, 10 * CH.TRAIN.dex);
  const c = mk('jb_warrior', 'str', 10), h = CH.hitDamage(CH.derived(c)), h0 = CH.hitDamage({ ...CH.derived(c), train: null });
  assert.ok(h[1] > h0[1], 'the sheet shows it');
});

test('points given back by a Codex stop counting', () => {
  const c = mk('jb_warrior', 'str', 10);
  CH.refundAttrs(c);
  assert.equal(c.attrPoints, 10);
  near(CH.derived(c).train.hit, 0);
});

test('a spell takes the points of its own attribute, a blow those of its weapon', () => {
  const [B, u] = fight(mk('jb_arcane', 'int', 8));
  near(B.trainOf(u, { stat: 'matk', school: 'arcane' }), 8 * CH.TRAIN.int);
  near(B.trainOf(u, { stat: 'heal', school: 'divine' }), 0);
  near(B.trainOf(u, { kind: 'heal', school: 'divine' }), 0);
  u.s.train = { hit: 0.1, matk: 0.2, natk: 0.3, heal: 0.4, pres: 0.5, worship: 0.6, tatk: 0.7 };
  near(B.trainOf(u, ABILITIES.attack), 0.1);
  near(B.trainOf(u, { stat: 'matk', school: 'nature' }), 0.3);
  near(B.trainOf(u, { stat: 'heal', school: 'divine' }), 0.4);
  near(B.trainOf(u, { stat: 'matk', school: 'song' }), 0.5);
  near(B.trainOf(u, { stat: 'matk', school: 'worship' }), 0.6);
  near(B.trainOf(u, { stat: 'tatk', school: 'trick' }), 0.7);
});

test('the blow itself is that much stronger, and nothing else on the sheet moves', () => {
  const [B, u, t] = fight(mk('jb_warrior', 'str', 10));
  const mean = () => { const k = B.attackCalc(u, t, ABILITIES.attack); return (k.lo + k.hi) * k.mult; };
  const on = mean(), tr = u.s.train; u.s.train = null; const off = mean(); u.s.train = tr;
  assert.ok(Math.abs(on / off - (1 + 10 * CH.TRAIN.str)) < 0.02, `${on / off}`);
});

test('monsters fight as they did, the Tomb\'s own among them; one in your service has what you spent on it', async () => {
  for (const [id, lvl] of [['shalltear', 100], ['wolf', 10]]) assert.equal(C.unitFromMonster(id, 'enemy', { lvl }).s.train, undefined);
  for (const a of ['str', 'dex']) { // in its own body: by whichever is the higher
    const c = mk('jb_warrior', a, 0); c.monster = 'wolf'; c.equip.main = null; c.attrPoints = 6; delete c.baseAttrs;
    assert.equal(CH.attrGain(c)?.train || 0, 0);
    for (let i = 0; i < 6; i++) CH.spendAttr(c, a);
    near(CH.attrGain(c).train, 6 * CH.TRAIN[a]);
    assert.ok(CH.attrGain(c).hit > 0, a);
  }
});

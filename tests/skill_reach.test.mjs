// Skills the gear in hand (or the body) rules out for the whole battle: the battle panel leaves them out
// (rpg/combat.js outOfReach, game/battleview.js skillList). The owner: "if i cant use the skill because im wearing
// wrong equipment then it shouldnt even be visible here".
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 };
const CH = await import('../js/rpg/character.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const { BattleView } = await import('../js/game/battleview.js');

const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const hero = (equip) => { const c = CH.newCharacter({ name: 'H', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 12, int: 10, wis: 10, cha: 10 } }); Object.assign(c.equip, equip); return c; };
const battleWith = (equip) => {
  const u = unitFromChar(hero(equip), 'ally'), f = unitFromMonster('ogre', 'enemy', { lvl: 9 });
  const b = new Battle({ grid: grid(), seed: 5, allies: [u], enemies: [f], inv: [] });
  u.x = 3; u.z = 4; f.x = 4; f.z = 4; b.cur = u;
  return { b, u };
};

test('the wrong weapon or no shield rules a skill out; the right gear does not', () => {
  const { b, u } = battleWith({ main: 'shortsword_iron', off: null });
  assert.equal(b.outOfReach(u, 'aimed_shot'), 'Needs: bow');
  assert.equal(b.outOfReach(u, 'shield_bash'), 'Needs a shield');
  assert.equal(b.outOfReach(u, 'power_strike'), null);
  assert.equal(b.outOfReach(u, 'instant_slash'), null);
  const bow = battleWith({ main: 'shortbow', off: null });
  assert.equal(bow.b.outOfReach(bow.u, 'aimed_shot'), null);
  assert.equal(bow.b.outOfReach(bow.u, 'power_strike'), 'Needs a melee weapon');
});

test('outOfReach gives the same reason canUse does, so nothing hidden was usable', () => {
  const { b, u } = battleWith({ main: 'musket_iron', off: null });
  u.mp = u.sp = 9999;
  for (const id of ['aimed_shot', 'power_strike', 'shield_bash', 'instant_slash', 'cleave', 'pinning_shot']) {
    const why = b.outOfReach(u, id);
    if (why) assert.equal(b.canUse(u, id), why, id);
  }
});

test('the battle panel lists only what this gear can use; MP and cooldowns still show greyed', () => {
  const { b, u } = battleWith({ main: 'shortsword_iron', off: null });
  u.abilities = ['attack', 'aimed_shot', 'shield_bash', 'power_strike', 'instant_slash'];
  const v = Object.create(BattleView.prototype); v.b = b;
  assert.deepEqual(v.skillList(u), ['power_strike', 'instant_slash']);
  u.cds.power_strike = 2; u.sp = 0;
  assert.deepEqual(v.skillList(u), ['power_strike', 'instant_slash'], 'only out of reach for now: still listed');
});

// Two-Weapon Fighting: who may hold a weapon in the off hand, which weapons pair up, what the off hand adds to the
// sheet, and the follow-up blow in battle.
import './old_classes.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { CLASSES } from '../js/data/classes.js';
import { ABILITIES } from '../js/data/abilities.js';
import { STORY_RECRUITS } from '../js/data/story_recruits.js';

const grid = (w = 11, h = 9) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const char = (cls, lvl = 1, equip = {}) => {
  const c = CH.newCharacter({ fixedKit: true, name: cls, race: 'human', cls, isPlayer: true, attrs: { str: 12, dex: 14, con: 12, int: 10, wis: 10, cha: 10 } });
  for (let i = 1; i < lvl; i++) { c.pendingLevels = 1; CH.addClassLevel(c, cls); }
  for (const k of Object.keys(c.equip)) c.equip[k] = null;
  Object.assign(c.equip, equip);
  return c;
};

test('only the trained may hold a weapon in the off hand', () => {
  const trained = { thief: 2, gunner: 6 }; // (not a ranger: a bow takes both hands)
  for (const [cls, lvl] of Object.entries(trained)) {
    assert.ok(CH.canDualWield(char(cls, lvl)), `${cls} ${lvl}`);
    if (lvl > 1) assert.ok(!CH.canDualWield(char(cls, lvl - 1)), `${cls} ${lvl - 1} is not yet trained`);
  }
  for (const cls of ['fighter', 'cleric', 'mage', 'monk', 'warrior']) assert.ok(!CH.canDualWield(char(cls, 15)), cls);
  const f = char('fighter', 5, { main: 'longsword_iron' });
  assert.match(CH.equipProblem(f, 'dagger_iron', 'off'), /Two-Weapon Fighting/);
  // every class that grants it has the passive in its grants, and the grants exist
  // (not the Ranger: a bow takes both hands, so its level-1 slot is Steady Draw)
  assert.ok(!Object.values(CLASSES.ranger.grants).flat().some((x) => ABILITIES[x]?.mods?.twoWeapon), 'a ranger is taught nothing for two weapons');
  for (const k of ['thief', 'gunner', 'samurai', 'berserker', 'swordmaster', 'assassin', 'ninja']) {
    assert.ok(Object.values(CLASSES[k].grants).flat().includes('two_weapon'), k);
  }
});

test('which weapons pair up: one-handed melee with melee, a pistol with a pistol', () => {
  const r = char('thief', 3, { main: 'longsword_iron' });
  assert.equal(CH.equipProblem(r, 'dagger_iron', 'off'), null);
  assert.equal(CH.equipProblem(r, 'shortsword_iron', 'off'), null);
  assert.match(CH.equipProblem(r, 'greatsword_iron', 'off'), /both hands/);
  assert.match(CH.equipProblem(r, 'spear_iron', 'off'), /both hands/);
  assert.match(CH.equipProblem(r, 'pistol_iron', 'off'), /pistol or revolver in the main hand/);
  r.equip.main = 'greatsword_iron';
  assert.match(CH.equipProblem(r, 'dagger_iron', 'off'), /one-handed melee/);
  r.equip.main = null;
  assert.match(CH.equipProblem(r, 'dagger_iron', 'off'), /main hand first/);
  const gn = char('gunner', 6, { main: 'pistol_iron' });
  assert.equal(CH.equipProblem(gn, 'pistol_steel', 'off'), null);
  assert.match(CH.equipProblem(gn, 'dagger_iron', 'off'), /one-handed melee/);
  // a weapon still goes to the main hand by default; a shield still goes to the off hand
  assert.equal(CH.slotFor({ type: 'weapon' }), 'main');
});

test('equipping: the off-hand weapon goes back to the pack when the main hand no longer fits it', () => {
  const r = char('thief', 3), inv = [];
  for (const id of ['longsword_iron', 'dagger_iron', 'greatsword_iron', 'iron_shield']) CH.invAdd(inv, id, 1);
  assert.equal(CH.equipItem(r, inv, 'longsword_iron'), null);
  assert.equal(CH.equipItem(r, inv, 'dagger_iron', 'off'), null);
  assert.equal(r.equip.off, 'dagger_iron');
  assert.ok(!inv.some((x) => x.id === 'dagger_iron'));
  // a two-handed weapon in the main hand puts the dagger away
  assert.equal(CH.equipItem(r, inv, 'greatsword_iron'), null);
  assert.equal(r.equip.off, null);
  assert.ok(inv.some((x) => x.id === 'dagger_iron'));
  // back to the sword and dagger; taking the sword off puts the dagger away too
  CH.equipItem(r, inv, 'longsword_iron'); CH.equipItem(r, inv, 'dagger_iron', 'off');
  CH.unequip(r, inv, 'main');
  assert.equal(r.equip.off, null);
  assert.ok(inv.some((x) => x.id === 'dagger_iron') && inv.some((x) => x.id === 'longsword_iron'));
  // a shield takes the off hand's place as before
  CH.equipItem(r, inv, 'longsword_iron'); CH.equipItem(r, inv, 'dagger_iron', 'off');
  assert.equal(CH.equipItem(r, inv, 'iron_shield'), null);
  assert.equal(r.equip.off, 'iron_shield');
  assert.ok(inv.some((x) => x.id === 'dagger_iron'));
  // the preview counts the dagger going away with a two-handed weapon
  CH.equipItem(r, inv, 'dagger_iron', 'off');
  assert.ok(CH.equipPreview(r, 'greatsword_iron').replaced.includes('dagger_iron'));
});

test("the off hand on the sheet: its own dice, half the damage bonus and −10 accuracy; Mastery lifts both", () => {
  const r = char('thief', 3, { main: 'shortsword_iron', off: 'dagger_iron' }), d = CH.derived(r);
  assert.ok(d.offhand, 'an off-hand blow');
  assert.equal(d.offhand.name, 'Iron Dagger');
  assert.deepEqual(d.offhand.dmg, [2, 5]);
  assert.ok(CH.offHit(d).dmg[1] < CH.hitDamage(d)[1], 'a dagger hits lighter than the sword');
  assert.equal(d.offhand.dtype, 'pierce');
  assert.equal(Math.round(d.offhand.acc), Math.round(d.acc - 10));
  assert.ok(d.offhand.crit > d.crit, "the dagger's own critical chance");
  const r2 = char('thief', 3, { main: 'shortsword_iron' });
  assert.equal(CH.derived(r2).offhand, null);
  // Two-Weapon Mastery (thief 12): no penalty, the whole bonus
  const m = char('thief', 12, { main: 'shortsword_iron', off: 'dagger_iron' }), dm = CH.derived(m);
  assert.ok(dm.offhand.master);
  assert.equal(Math.round(dm.offhand.acc), Math.round(dm.acc));
  // a shield is not an off-hand weapon
  const s = char('thief', 3, { main: 'longsword_iron', off: 'iron_shield' });
  assert.equal(CH.derived(s).offhand, null);
  assert.ok(CH.derived(s).shield);
  // the preview shows the off-hand blow appearing
  const r3 = char('thief', 3, { main: 'longsword_iron' });
  assert.ok(CH.equipPreview(r3, 'dagger_iron', 'off').diffs.some((x) => x.k === 'offhand'));
});

test('in battle a plain Attack strikes twice; a counter or free strike does not', () => {
  const r = char('thief', 3, { main: 'longsword_iron', off: 'dagger_iron' });
  const u = unitFromChar(r, 'ally'), g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = new Battle({ grid: grid(), seed: 3, allies: [u], enemies: [g], inv: [] });
  u.x = 4; u.z = 4; u.fx = 1; u.fz = 0; g.x = 5; g.z = 4; g.fx = -1; g.fz = 0; g.hp = g.maxHp = 99999;
  u.s.acc = 999; u.s.offhand.acc = 999; // every blow lands, so the count is certain
  let offs = 0, blows = 0;
  for (let i = 0; i < 6; i++) {
    b.cur = u; u.acted = u.moved = false; b.events.length = 0;
    assert.ok(b.act(u, 'attack', g.x, g.z));
    offs += b.events.filter((e) => e.type === 'act' && e.offhand).length;
    blows += b.events.filter((e) => e.type === 'damage' && e.uid === g.uid).length;
  }
  assert.equal(offs, 6, 'one off-hand blow per Attack');
  assert.ok(blows >= 12, `both blows land (${blows})`);
  // the off-hand blow uses the dagger's damage type
  b.cur = u; u.acted = u.moved = false; b.events.length = 0;
  b.act(u, 'attack', g.x, g.z);
  const dmg = b.events.filter((e) => e.type === 'damage' && e.uid === g.uid);
  assert.equal(dmg.at(-1).dtype ?? 'pierce', 'pierce');
  // the stats are restored after the blow
  assert.equal(u.s.dtype, 'slash');
  // a counter-attack or a free strike is a single blow: only Attack, chosen on your turn, brings the off hand in
  b.events.length = 0;
  b.strike(u, g, { name: 'Attack', kind: 'melee', range: 'weapon', power: 1, dtype: 'weapon' }, 'attack', { physical: true });
  assert.equal(b.events.filter((e) => e.type === 'act' && e.offhand).length, 0);
});

test('the AI counts the second blow when it weighs a plain Attack', () => {
  const two = unitFromChar(char('thief', 3, { main: 'longsword_iron', off: 'dagger_iron' }), 'ally');
  const g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = new Battle({ grid: grid(), seed: 3, allies: [two], enemies: [g], inv: [] });
  two.x = 4; two.z = 4; g.x = 5; g.z = 4;
  const atk = { name: 'Attack', kind: 'melee', range: 'weapon', power: 1, dtype: 'weapon' };
  const e2 = b.expectedDamage(two, g, atk, 'attack', false);
  const off = two.s.offhand; two.s.offhand = null;
  const e1 = b.expectedDamage(two, g, atk, 'attack', false);
  two.s.offhand = off;
  assert.ok(e2 > e1 * 1.3, `${e2} vs ${e1}`);
});

test('Clementine joins with a stiletto in each hand and uses both', () => {
  const R = STORY_RECRUITS.clementine;
  assert.equal(R.equip.main, 'stiletto_clem');
  assert.equal(R.equip.off, 'stiletto_clem');
  const c = CH.newCharacter({ fixedKit: true, name: 'Clementine', race: 'human', cls: R.classes[0][0], attrs: { str: 14, dex: 18, con: 12, int: 10, wis: 10, cha: 10 } });
  for (const [cls, n] of R.classes) for (let i = 0; i < n; i++) { if (cls === R.classes[0][0] && i === 0) continue; c.pendingLevels = 1; CH.addClassLevel(c, cls); }
  Object.assign(c.equip, R.equip);
  const d = CH.derived(c);
  assert.ok(d.offhand, 'her second stiletto is in use');
  assert.ok(d.offhand.master, 'an assassin of her rank has Two-Weapon Mastery');
});

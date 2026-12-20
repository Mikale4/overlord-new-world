// An Alchemist's brews (this game's own): an Alchemist can hold one of their existing flasks (a smoke pellet,
// alchemist's fire, a healing potion...) in the weapon hand and fight with it, throwing flasks of it at range 4 with
// Intelligence. Each brew has its own effect: statuses on the foe hit, or a heal, a cleansing, mana or stamina for the
// thrower's side (combat.js brewSplash). Holy Water is not one.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document ||= {}; globalThis.window ||= { addEventListener() {} };
const CH = await import('../js/rpg/character.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const { ITEMS, BREWS, isEquip } = await import('../js/data/items.js');

const char = (cls, lvl = 1, attrs = { str: 10, dex: 10, con: 12, int: 16, wis: 10, cha: 10 }) => {
  const c = CH.newCharacter({ fixedKit: true, name: cls, race: 'human', cls, isPlayer: true, attrs });
  for (let i = 1; i < lvl; i++) { c.pendingLevels = 1; CH.addClassLevel(c, cls); }
  for (const k of Object.keys(c.equip)) c.equip[k] = null;
  return c;
};
const grid = (w = 9, h = 7) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });

test('the brews are the existing flasks, usable in battle; holy water is not one', () => {
  for (const [id, b] of Object.entries(BREWS)) {
    const it = ITEMS[id];
    assert.equal(it?.type, 'consumable', id);
    assert.ok(it.use?.battle, `${id} is a battle item`);
    assert.equal(it.brew, b, id);
    assert.ok(b.dmg[1] > b.dmg[0] && b.dtype && b.col && b.text, id);
    assert.ok(!isEquip(it), `${id} is not ordinary equipment`);
  }
  assert.ok(!ITEMS.holy_water.brew, 'holy water harms only the undead, demons and fallen: not a brew');
  for (const id of ['smoke_pellet', 'alchemist_fire', 'potion_minor', 'antidote', 'mana_potion', 'stamina_draught', 'dark_salve', 'unholy_water']) assert.ok(BREWS[id], id);
});

test('only an Alchemist holds a brew, in the weapon hand; it comes off the stack and goes back to it', () => {
  const a = char('alchemist'), f = char('fighter'), inv = [{ id: 'smoke_pellet', n: 3 }];
  assert.equal(CH.slotFor(ITEMS.smoke_pellet, a), 'main');
  assert.equal(CH.slotFor(ITEMS.smoke_pellet, f), null);
  assert.match(CH.equipProblem(f, 'smoke_pellet', 'main'), /Only an Alchemist/);
  assert.equal(CH.equipProblem(f, 'smoke_pellet'), 'Not equipment');
  assert.match(CH.equipProblem(a, 'smoke_pellet', 'off'), /weapon hand/);
  assert.equal(CH.equipItem(a, inv, 'smoke_pellet', 'main'), null);
  assert.equal(a.equip.main, 'smoke_pellet');
  assert.equal(inv[0].n, 2, 'one taken from the stack');
  CH.unequip(a, inv, 'main');
  assert.equal(inv[0].n, 3, 'back on the stack');
  assert.equal(CH.equipItem(f, inv, 'smoke_pellet', 'main') !== null, true);
});

test('a held brew is a thrown weapon: range 4, its own damage type, Intelligence, dice that grow with Alchemist levels', () => {
  const lo = char('alchemist', 1), hi = char('alchemist', 12);
  lo.equip.main = hi.equip.main = 'alchemist_fire';
  const d1 = CH.derived(lo), d2 = CH.derived(hi);
  assert.equal(d1.range, 4);
  assert.ok(d1.ranged);
  assert.equal(d1.dtype, 'fire');
  assert.deepEqual(d1.onHits.map((h) => h[0]), ['burn']);
  assert.ok(d2.dmg[0] > d1.dmg[0] && d2.dmg[1] > d1.dmg[1], 'more Alchemist levels, a surer hand');
  assert.equal(d1.weapon.vis.weapon, 'flask');
  // Intelligence aims it and powers it, not Dexterity
  const smart = char('alchemist', 1, { str: 10, dex: 10, con: 12, int: 18, wis: 10, cha: 10 }), nimble = char('alchemist', 1, { str: 10, dex: 18, con: 12, int: 10, wis: 10, cha: 10 });
  smart.equip.main = nimble.equip.main = 'alchemist_fire';
  assert.ok(CH.derived(smart).atkFlat > CH.derived(nimble).atkFlat);
  assert.ok(CH.derived(smart).acc > CH.derived(nimble).acc);
  // a healing brew carries what it does when it lands
  hi.equip.main = 'potion_healing';
  assert.equal(CH.derived(hi).brew.mend, Math.round(9 + 1.5 * 12));
});

test('a brew left in the hand of someone no longer an Alchemist goes back to the pack', () => {
  const a = char('alchemist'), inv = [];
  a.equip.main = 'antidote';
  delete a.classes.alchemist; a.classes.fighter = 1;
  assert.deepEqual(CH.settleGear(a, inv), ['antidote']);
  assert.equal(a.equip.main, null);
  assert.equal(inv[0].id, 'antidote');
  assert.equal(CH.weaponOf({ ...a, equip: { ...a.equip, main: 'antidote' } }).name, 'Unarmed', 'held by a non-Alchemist it is no weapon');
});

test('in battle: a healing brew mends the most hurt living ally within 3 cells; an antidote cleanses; mana and stamina come back', () => {
  const mk = (cls, main) => { const c = char(cls, 6); c.equip.main = main; return c; };
  const al = unitFromChar(mk('alchemist', 'potion_greater'), 'ally', { uid: 'al' }), near = unitFromChar(char('fighter', 3), 'ally', { uid: 'near' }), far = unitFromChar(char('fighter', 3), 'ally', { uid: 'far' });
  const b = new Battle({ grid: grid(), seed: 2, allies: [al, near, far], enemies: [unitFromMonster('goblin', 'enemy', { lvl: 1 })] });
  Object.assign(al, { x: 1, z: 1 }); Object.assign(near, { x: 3, z: 2 }); Object.assign(far, { x: 8, z: 6 });
  near.hp = Math.round(near.maxHp * 0.6); far.hp = 1;
  const hn = near.hp;
  b.brewSplash(al);
  assert.ok(near.hp > hn, 'the ally in reach is mended');
  assert.equal(far.hp, 1, 'the one out of reach is not');
  // an antidote lifts poison, festering and bleeding off one ally in reach
  al.s.brew = CH.brewWeapon(al.ref, ITEMS.antidote).brewFx;
  near.statuses.push({ id: 'poison', turns: 3, value: 4 }, { id: 'fester', turns: 2 });
  b.brewSplash(al);
  assert.ok(!near.statuses.some((s) => s.id === 'poison' || s.id === 'fester'));
  // mana and stamina brews give the thrower some back
  al.s.brew = CH.brewWeapon(al.ref, ITEMS.mana_potion).brewFx; al.mp = 0;
  b.brewSplash(al);
  assert.ok(al.mp > 0 || al.maxMp === 0);
  al.s.brew = CH.brewWeapon(al.ref, ITEMS.stamina_draught).brewFx; al.sp = 0;
  b.brewSplash(al);
  assert.ok(al.sp > 0);
});

test('a thrown brew lands like any weapon blow: the splash comes with it, and the off hand carries none', () => {
  const c = char('alchemist', 6); c.equip.main = 'smoke_pellet';
  const u = unitFromChar(c, 'ally', { uid: 'al' }), g = unitFromMonster('goblin', 'enemy', { lvl: 1 });
  const b = new Battle({ grid: grid(), seed: 3, allies: [u], enemies: [g] });
  assert.deepEqual(u.s.onHits.map((h) => h[0]), ['blind']);
  assert.ok(u.s.brew && u.s.ranged && u.s.range === 4);
  let splashed = 0; const orig = b.brewSplash.bind(b); b.brewSplash = (x) => { splashed++; return orig(x); };
  b.weaponRiders(u, g);
  assert.equal(splashed, 1);
  assert.equal(b.offStats({ s: { ...u.s, offhand: { dmg: [1, 2] } } }).brew, null);
});

test('the item window shows what a brew does in an Alchemist\'s hand', () => {
  const rows = CH.itemStats(ITEMS.potion_minor).map((r) => r.label);
  for (const l of ['Alchemist\'s brew', 'Brew damage', 'Brew range', 'Brew effect', 'Brew heals']) assert.ok(rows.includes(l), l);
  assert.ok(CH.itemStats(ITEMS.alchemist_fire).some((r) => r.label === 'Brew on hit' && /Burning/.test(r.value)));
  assert.ok(!CH.itemStats(ITEMS.holy_water).some((r) => r.label === 'Alchemist\'s brew'));
});

// Festering (combat.js): while it lasts, no regeneration of any kind (the passive kind, a troll's, Nature's Bond, gear,
// and the Regenerating status), and every heal restores half. A burn no longer stops regeneration: it only burns.
// It comes from the Festering affix (data/affixes.js), a few weapons (data/gear.js), and is cured by the cleansings that
// cure poison, the Antidote and a Spirit Circle.
import './old_classes.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document ||= {}; globalThis.window ||= { addEventListener() {} };
const CH = await import('../js/rpg/character.js');
const { Battle, unitFromChar, unitFromMonster, FESTER_HEAL } = await import('../js/rpg/combat.js');
const { STATUS_HELP, STATUS_NAMES, ABILITIES } = await import('../js/data/abilities.js');
const { ITEMS } = await import('../js/data/items.js');
const { AFFIXES, ONHIT_OF, onHitsOf } = await import('../js/data/affixes.js');

const grid = (w = 9, h = 7) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const setup = (race, cls, inv = []) => {
  const u = unitFromChar(CH.newCharacter({ fixedKit: true, name: race, race, cls, attrs: { con: 14 } }), 'ally');
  const b = new Battle({ grid: grid(), seed: 1, allies: [u], enemies: [unitFromMonster('goblin', 'enemy', { lvl: 1 })], inv });
  u.hp = Math.round(u.maxHp / 2);
  return { u, b };
};

test('a burn no longer stops regeneration: it burns, and the regeneration still comes', () => {
  const { u, b } = setup('human', 'druid'); // Nature's Bond (a druid's first passive): 3% a turn
  assert.ok(u.s.regen > 0);
  b.applyStatus(u, u, 'burn', 1, 2, 5);
  const h = u.hp;
  b.startTurn(u);
  assert.equal(u.hp, h - 5 + Math.max(1, Math.round(u.maxHp * u.s.regen)), 'the burn and the regeneration');
  assert.doesNotMatch(STATUS_HELP.burn, /regenerat/);
});

test('passive regeneration stops while festering, and comes back once it is cured', () => {
  const { u, b } = setup('human', 'druid');
  b.applyStatus(u, u, 'fester', 1, 2);
  assert.ok(b.has(u, 'fester'));
  const h = u.hp;
  b.startTurn(u);
  assert.equal(u.hp, h, 'no regeneration');
  u.statuses = u.statuses.filter((s) => s.id !== 'fester');
  const h2 = u.hp;
  b.startTurn(u);
  assert.ok(u.hp > h2, 'cured: it regenerates');
});

test('the Regenerating status heals nothing while festering, whichever comes first in the list', () => {
  for (const first of ['regen', 'fester']) {
    const { u, b } = setup('human', 'fighter');
    assert.equal(u.s.regen || 0, 0);
    const regen = { id: 'regen', turns: 3, value: 0.1 }, fester = { id: 'fester', turns: 2 };
    u.statuses.push(...(first === 'regen' ? [regen, fester] : [fester, regen]));
    const h = u.hp;
    b.startTurn(u);
    assert.equal(u.hp, h, `${first} first: nothing`);
    u.statuses = u.statuses.filter((s) => s.id !== 'fester');
    const h2 = u.hp;
    b.startTurn(u);
    assert.equal(u.hp, h2 + Math.round(u.maxHp * 0.1), 'cured: it heals');
  }
});

test('every heal restores half while festering', () => {
  const { u, b } = setup('human', 'fighter');
  u.maxHp = 500; u.hp = 10;
  b.heal(u, 40, null, true);
  assert.equal(u.hp, 50);
  b.applyStatus(u, u, 'fester', 1, 3);
  b.heal(u, 40, null, true);
  assert.equal(u.hp, 50 + Math.round(40 * FESTER_HEAL));
  assert.equal(FESTER_HEAL, 0.5);
});

test('it is named and explained, harmful, and cured by Cure Toxin, Purge, the Antidote and a Spirit Circle', () => {
  assert.equal(STATUS_NAMES.fester, 'Festering');
  assert.match(STATUS_HELP.fester, /no HP from regeneration/);
  assert.match(STATUS_HELP.fester, /half/);
  assert.match(STATUS_HELP.regen, /not while festering/);
  for (const id of ['cure_toxin', 'purge', 'restoration', 'mass_cleanse', 'herbal_poultice', 'grave_restoration', 'cure_disease']) {
    const a = ABILITIES[id];
    assert.ok(a, id);
    assert.ok(a.cleanse.includes('fester'), id);
    assert.match(a.desc, /fester/i, id);
  }
  assert.match(ABILITIES.spirit_circle.desc, /festering/);
  assert.ok(ITEMS.antidote.use.cure.includes('fester'));
  // the Antidote, in battle
  const { u, b } = setup('human', 'fighter', [{ id: 'antidote', n: 1 }]);
  b.applyStatus(u, u, 'fester', 1, 3);
  b.turn = u; u.acted = false;
  assert.ok(b.useItem(u, 'antidote', u.x, u.z));
  assert.ok(!b.has(u, 'fester'));
  // Cure Toxin, in battle
  const c = setup('human', 'cleric');
  c.b.applyStatus(c.u, c.u, 'fester', 1, 3);
  c.u.abilities.push('cure_toxin'); c.u.mp = 99; c.u.acted = false;
  c.b.act(c.u, 'cure_toxin', c.u.x, c.u.z);
  assert.ok(!c.b.has(c.u, 'fester'));
});

test('the Festering affix and the weapons that fester leave it with their blows', async () => {
  assert.equal(ONHIT_OF.fester, 'festering');
  const w = {};
  AFFIXES.festering.apply(w, 2);
  assert.deepEqual(w.onHit, ['fester', 0.2, 3]);
  for (const id of ['gravethorn_dirk', 'carrion_hook', 'blightbarb_spear']) {
    assert.ok(ITEMS[id], id);
    assert.ok(onHitsOf(ITEMS[id]).some(([s]) => s === 'fester'), id);
  }
  // a blow with a festering weapon
  const { u, b } = setup('human', 'fighter');
  const foe = b.units.find((x) => x.side === 'enemy');
  u.s.onHit = ['fester', 1, 3];
  foe.x = u.x + 1; foe.z = u.z; foe.statuses = [];
  u.s.acc = 999;
  b.act(u, 'attack', foe.x, foe.z);
  assert.ok(b.has(foe, 'fester') || !foe.alive);
});

test('every skill that regenerates or heals over turns says Festering stops it', () => {
  let n = 0;
  for (const [id, a] of Object.entries(ABILITIES)) {
    const st = [...(a.status || []), ...(a.selfStatus || [])].some((x) => Array.isArray(x) && x[0] === 'regen');
    if (!st && !((a.mods?.regen || 0) > 0)) continue;
    n++;
    assert.match(a.desc, /fester/i, id);
    assert.doesNotMatch(a.desc, /(not while|unless|while) burn/i, id);
  }
  assert.ok(n > 60, `${n} of them`);
});

test('the races that regenerate say Festering stops it', async () => {
  const { RACES } = await import('../js/data/races.js');
  for (const [id, r] of Object.entries(RACES)) if (r.regen) assert.ok(r.traits.some((t) => /not while festering/.test(t)), id);
});

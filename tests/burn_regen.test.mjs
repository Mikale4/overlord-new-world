// A burn stops regeneration of every kind while it lasts (combat.js startTurn): the passive kind (a troll's, Nature's
// Bond, gear) and the Regenerating status that heals over time (Regrowth, Blessed Rest, Mending Prayer, Bolster...).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document ||= {}; globalThis.window ||= { addEventListener() {} };
const CH = await import('../js/rpg/character.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const { STATUS_HELP } = await import('../js/data/abilities.js');

const grid = (w = 9, h = 7) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const setup = (race, cls) => {
  const u = unitFromChar(CH.newCharacter({ fixedKit: true, name: race, race, cls, attrs: { con: 14 } }), 'ally');
  const b = new Battle({ grid: grid(), seed: 1, allies: [u], enemies: [unitFromMonster('goblin', 'enemy', { lvl: 1 })], inv: [] });
  u.hp = Math.round(u.maxHp / 2);
  return { u, b };
};

test('passive regeneration stops while burning, and comes back once the burn is out', () => {
  const { u, b } = setup('human', 'druid'); // Nature's Bond (a druid's first passive): 3% a turn
  assert.ok(u.s.regen > 0);
  b.applyStatus(u, u, 'burn', 1, 2, 5);
  const h = u.hp;
  b.startTurn(u);
  assert.equal(u.hp, h - 5, 'the burn, and no regeneration');
  u.statuses = u.statuses.filter((s) => s.id !== 'burn');
  const h2 = u.hp;
  b.startTurn(u);
  assert.ok(u.hp > h2, 'no burn: it regenerates');
});

test('the Regenerating status heals nothing while burning, whichever comes first in the list', () => {
  for (const first of ['regen', 'burn']) {
    const { u, b } = setup('human', 'fighter');
    assert.equal(u.s.regen || 0, 0);
    const regen = { id: 'regen', turns: 3, value: 0.1 }, burn = { id: 'burn', turns: 2, value: 4 };
    u.statuses.push(...(first === 'regen' ? [regen, burn] : [burn, regen]));
    const h = u.hp;
    b.startTurn(u);
    assert.equal(u.hp, h - 4, `${first} first: only the burn`);
    u.statuses = u.statuses.filter((s) => s.id !== 'burn');
    const h2 = u.hp;
    b.startTurn(u);
    assert.equal(u.hp, h2 + Math.round(u.maxHp * 0.1), 'the burn out: it heals');
  }
  assert.match(STATUS_HELP.burn, /no HP from regeneration/);
  assert.match(STATUS_HELP.regen, /not while burning/);
});

test('every skill that regenerates or heals over turns says a burn stops it', async () => {
  const { ABILITIES } = await import('../js/data/abilities.js');
  const { RACES } = await import('../js/data/races.js');
  let n = 0;
  for (const [id, a] of Object.entries(ABILITIES)) {
    const st = [...(a.status || []), ...(a.selfStatus || [])].some((x) => Array.isArray(x) && x[0] === 'regen');
    if (!st && !((a.mods?.regen || 0) > 0)) continue;
    n++;
    assert.match(a.desc, /(not while|unless|while) burn/i, id);
  }
  assert.ok(n > 60, `${n} of them`);
  for (const [id, r] of Object.entries(RACES)) if (r.regen) assert.ok(r.traits.some((t) => /not while burning/.test(t)), id);
});

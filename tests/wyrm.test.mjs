// The Wyrmling's elements and the Dragon Form (js/data/wyrm.js, js/rpg/wyrmform.js), behind the overhaul's switch.
import test from 'node:test';
import assert from 'node:assert/strict';
process.env.OVERHAUL = '1';
const W = await import('../js/data/wyrm.js');
const { KIT_ERRORS } = await import('../js/data/treekit.js');
const { ABILITIES, STATUS_NAMES } = await import('../js/data/abilities.js');
const { CLASSES } = await import('../js/data/classes.js');
const { bodyFor, dragonLook } = await import('../js/data/bodies.js');
const CH = await import('../js/rpg/character.js');
const { growthOf } = await import('../js/rpg/tree.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const { outAsDragon } = await import('../js/rpg/wyrmform.js');

const ELS = Object.keys(W.ELEMENTS);
export function kin(el, { sex = 'm', wyrm = 10, dragon = 0, seed = 0 } = {}) {
  const c = CH.newCharacter({ name: 'Scale', race: 'dragonoid', sex, cls: null, isPlayer: true, attrs: { str: 14, dex: 10, con: 14, int: 10, wis: 10, cha: 10 } });
  c.classes = { rb_dragonoid: 15 }; c.pendingLevels = wyrm + dragon;
  if (el) assert.ok(CH.pickElement(c, el));
  for (const [cls, n] of [['ra_wyrmling', wyrm], ['rw_true_dragon', dragon]]) for (let i = 0; i < n; i++) {
    assert.ok(CH.addClassLevel(c, cls, false, (slot, from) => from[seed % from.length]), `${cls} ${i + 1}`);
  }
  const d = CH.derived(c); c.hp = d.maxHp; c.mp = d.maxMp; c.sp = d.maxSp;
  return c;
}

test('every fire skill of the line has its form in the other five elements, and no two are named alike', () => {
  assert.deepEqual(KIT_ERRORS, []);
  assert.equal(ELS.length, 6);
  const fire = Object.keys(W.WYRM_FORMS.frost);
  assert.equal(fire.length, W.FORMS.length);
  for (const [el, M] of Object.entries(W.WYRM_FORMS)) for (const id of fire) {
    const A = ABILITIES[M[id]], F = ABILITIES[id];
    assert.ok(F && A, `${el}: ${id}`);
    assert.equal(A.kind, F.kind, `${A.name} is what ${F.name} is`);
    assert.equal(A.power, F.power); assert.equal(A.cone, F.cone); assert.equal(A.range, F.range);
    if (F.dtype === 'fire') assert.equal(A.dtype, W.ELEMENTS[el].d, A.name);
    assert.ok(A.desc.length > 20 && !/undefined|NaN/.test(A.desc), A.desc);
  }
});

test('the element decides the skills, the growth and the body, and stays with a True Dragon', () => {
  const seen = new Set(), bodies = new Set();
  for (const el of ELS) for (const sex of ['m', 'f']) for (const seed of [0, 1, 2]) {
    const c = kin(el, { sex, dragon: 5, seed });
    assert.equal(c.element, el);
    const known = CH.knownAbilities(c).map((id) => ABILITIES[id]);
    for (const A of known) if (A.by === 'ra_wyrmling' && A.element) assert.equal(A.element, el, A.name);
    if (el !== 'fire') assert.ok(!known.some((A) => W.WYRM_FORMS.frost[Object.keys(ABILITIES).find((k) => ABILITIES[k] === A)]), `${el} breathes no fire`);
    seen.add(known.map((A) => A.name).join());
  }
  assert.ok(seen.size >= 30, `${seen.size} kits`);
  for (const el of ELS) {
    const base = CLASSES.ra_wyrmling.growths.m, g = growthOf(CLASSES.ra_wyrmling, { sex: 'm', element: el });
    const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum(g) - sum(base)) < 0.05, 'no more growth in all');
    assert.ok((g[W.ELEMENTS[el].g] || 0) > (base[W.ELEMENTS[el].g] || 0) * 0.8);
    bodies.add(JSON.stringify(bodyFor('rw_true_dragon', el).ops) + JSON.stringify(dragonLook(el, true)));
  }
  assert.equal(bodies.size, 6);
});

test('the element is asked for once, and people nobody chooses for get one of their own', () => {
  const c = CH.newCharacter({ name: 'Nobody', race: 'dragonoid', cls: null, attrs: { str: 14, dex: 10, con: 14, int: 10, wis: 10, cha: 10 } });
  c.classes = { rb_dragonoid: 15 }; c.pendingLevels = 2;
  assert.ok(CH.needsElement(c, 'ra_wyrmling')); assert.ok(!CH.needsElement(c, 'ra_drake') && !CH.needsElement(c, 'fighter'));
  assert.ok(CH.addClassLevel(c, 'ra_wyrmling'));
  assert.ok(W.ELEMENTS[c.element]); assert.ok(!CH.needsElement(c, 'ra_wyrmling'));
  assert.equal(CH.pickElement(c, 'mud'), false);
});

const flatGrid = (w = 17, h = 13, hgt = 20) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(hgt), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Uint8Array(w * h) });
const duel = (c, { controlled = true, foes = ['ogre'], seed = 5, hp = 9000 } = {}) => {
  const u = unitFromChar(c, 'ally', { controlled }), es = foes.map((m) => unitFromMonster(m, 'enemy', { lvl: 30 }));
  const b = new Battle({ grid: flatGrid(), seed, allies: [u], enemies: es, inv: [] });
  u.x = 4; u.z = 6; es.forEach((f, i) => { f.x = 5 + i; f.z = 6; f.hp = f.maxHp = hp; });
  b.cur = u; u.acted = false; u.moved = false;
  return { b, u, es, t: es[0] };
};

test('Dragon Form: the numbers it promises, and only while it lasts', () => {
  const c = kin('venom'), u = unitFromChar(c, 'ally', {});
  assert.equal(u.element, 'venom');
  assert.ok(u.abilities.includes('dragon_form'));
  assert.ok(!unitFromChar(kin('venom', { wyrm: 0 }), 'ally', {}).abilities.includes('dragon_form'));
  assert.equal(STATUS_NAMES.dragon, 'Dragon Form');
  assert.deepEqual(ABILITIES.dragon_form.selfStatus, [['dragon', 1, W.FORM_TURNS]]);
  const t = kin('holy', { dragon: 5 }), v = unitFromChar(t, 'ally', {});
  assert.ok(v.abilities.includes('true_dragon_form') && !v.abilities.includes('dragon_form'));
});

test('a True Dragon with the dragon out goes into a fight as it, unless it is folded away', () => {
  const t = kin('holy', { dragon: 5 });
  assert.ok(!outAsDragon(t));
  t.dragonOut = 1;
  assert.ok(outAsDragon(t));
  assert.ok(unitFromChar(t, 'ally', {}).statuses.some((s) => s.id === 'dragon'));
  t.dragonTuck = 1;
  assert.ok(!outAsDragon(t) && !unitFromChar(t, 'ally', {}).statuses.some((s) => s.id === 'dragon'));
  const w = kin('holy'); w.dragonOut = 1;
  assert.ok(!outAsDragon(w), 'a Wyrmling cannot');
});

test('in a fight: more damage, more defence, a cell further, and the element in every blow', () => {
  const { b, u, t } = duel(kin('venom', { sex: 'f' }));
  const reach = b.moveRange(u);
  assert.ok(b.act(u, 'dragon_form', u.x, u.z));
  assert.ok(b.has(u, 'dragon'));
  assert.equal(b.moveRange(u), reach + W.FORM.move);
  assert.ok(u.cds.dragon_form > W.FORM_TURNS, 'it has to be waited for');
  b.applyStatus(t, u, 'fear', 1, 2); assert.ok(!b.has(u, 'fear'), 'no fear');
  const hp = t.hp; let acid = 0;
  const dmg = b.damage.bind(b); b.damage = (x, n, d, ...r) => { if (x === t && d === 'acid') acid += n; return dmg(x, n, d, ...r); };
  for (let i = 0; i < 12; i++) { u.acted = false; b.act(u, 'attack', t.x, t.z); }
  assert.ok(acid > 0 && t.hp < hp, `acid ${acid}`);
});

test('a True Dragon puts it on and takes it off in one turn, at no cost', () => {
  const { b, u } = duel(kin('shadow', { dragon: 5 }));
  const sp = u.sp;
  assert.ok(b.act(u, 'true_dragon_form', u.x, u.z));
  assert.ok(b.has(u, 'dragon') && u.sp === sp && !u.acted);
  u.cds = {};
  b.act(u, 'true_dragon_form', u.x, u.z);
  assert.ok(!b.has(u, 'dragon'));
});

test('Auto takes the form, and never folds it away in the middle of a fight', () => {
  for (const [el, dragon] of [['fire', 0], ['frost', 0], ['holy', 5], ['shadow', 5]]) {
    const { b, u } = duel(kin(el, { dragon, seed: 1 }), { controlled: false, foes: ['ogre', 'ogre'], hp: 600 });
    let on = 0, off = 0, was = false;
    for (let i = 0; i < 80 && b.state === 'active'; i++) {
      const v = b.next(); if (!v) break;
      b.runAI(v); b.events.length = 0;
      const is = b.has(u, 'dragon'); if (is && !was) on++; if (!is && was && v === u && dragon) off++; was = is;
    }
    assert.ok(on >= 1, `${el} ${dragon}: took it ${on}`); assert.equal(off, 0, el);
  }
});

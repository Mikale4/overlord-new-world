// The body each racial advancement and awakening gives (data/bodies.js, render/evolve.js, rpg/bodies.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { BODIES } from '../js/data/bodies.js';
import { TREE, WAS } from '../js/data/tree.js';
import { CLASSES } from '../js/data/classes.js';
import { RACES } from '../js/data/races.js';
import { EVOLVE_OPS, ORBIT_BITS, BODY_OPTS } from '../js/render/evolve.js';
import { bodyOfClass, evolvedBody } from '../js/rpg/bodies.js';
import { bodyWith, lookForChar } from '../js/game/entities.js';
import { humanoid, setDetailedPeople } from '../js/render/models.js';

const RACE_IDS = Object.values(TREE.race).map((b) => b.race), forms = Object.values(TREE.race).flatMap((b) => b.adv.flat());
const char = (race, sex, classes, equip = {}) => ({ id: 'b' + race + sex, race, sex, look: {}, equip, classes });

test('every racial advancement and awakening has a body, and no two are the same', () => {
  assert.equal(forms.length, 90);
  const seen = new Map();
  for (const id of forms) {
    const b = BODIES[id];
    assert.ok(b, `${id} has no body`);
    assert.ok((b.ops || []).length >= 2, `${id} hardly changes`);
    const k = JSON.stringify(b.ops);
    assert.ok(!seen.has(k), `${id} and ${seen.get(k)} are the same`);
    seen.set(k, id);
  }
  // an awakening is grander than the advancement it grows from
  for (const b of Object.values(TREE.race)) for (const [a, w] of b.adv) assert.ok(BODIES[w].ops.length >= BODIES[a].ops.length && (BODIES[w].size || 1) >= (BODIES[a].size || 1), `${w} is less than ${a}`);
});
test('everything in them is something that can be drawn', () => {
  for (const [id, b] of Object.entries(BODIES)) for (const [op, kind] of b.ops) {
    assert.ok(EVOLVE_OPS.includes(op), `${id}: ${op}`);
    if (op === 'orbit') assert.ok(ORBIT_BITS.includes(kind), `${id}: ${kind}`);
  }
});
test('each one is drawn, for him and for her, armed and armoured, and differs from the body it began as', () => {
  setDetailedPeople(true);
  const warn = console.warn; let failed = null; console.warn = (...a) => { failed = a.map(String).join(' '); };
  try {
    for (const b of Object.values(TREE.race)) for (const sex of ['m', 'f']) {
      const born = lookForChar(char(b.race, sex, {})), h0 = humanoid(born).userData.height;
      for (const id of b.adv.flat()) {
        const look = lookForChar(bodyWith(char(b.race, sex, {}), id));
        assert.equal(look.evo, id);
        const m = humanoid(look);
        assert.equal(failed, null, `${id} ${sex}: ${failed}`);
        let n = 0; m.traverse((o) => { if (o.geometry) { n += o.geometry.attributes.position.count; const a = o.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 97) assert.ok(Number.isFinite(a[i]), `${id}: a broken point`); } });
        assert.ok(n > 2000, `${id}: ${n}`);
        assert.ok(m.userData.height >= h0 * 0.98 && m.userData.height < h0 * (b.race === 'goblin' ? 2 : 1.6), `${id}: ${m.userData.height} beside ${h0}`);
      }
    }
  } finally { console.warn = warn; }
});
test("today's racial classes give the body of the class that takes their place", () => {
  for (const race of RACE_IDS) for (const cls of RACES[race]?.racial || []) if (!(WAS[cls] || []).some((t) => t.startsWith('rb_')) && WAS[cls]) assert.ok(bodyOfClass(cls), `${cls} (${race})`);
  assert.equal(bodyOfClass('vampire'), null, 'the first class of a race keeps the body you made');
  assert.equal(bodyOfClass('fighter'), null);
  assert.equal(evolvedBody({ classes: { vampire: 5, blood_knight: 3 } }), 'ra_blood_knight');
  assert.equal(evolvedBody({ classes: { vampire: 5, true_vampire: 1, blood_knight: 5 } }), 'rw_true_vampire', 'an awakening before an advancement');
  assert.equal(evolvedBody({ classes: { skeleton: 5, skeleton_mage: 5, elder_lich: 1 } }), 'ra_elder_lich', 'the class built on another');
  assert.equal(evolvedBody({ classes: { ghost: 5, wraith: 2, poltergeist: 4 } }), 'ra_poltergeist', 'the higher of two');
  assert.equal(evolvedBody({ classes: { fighter: 10 } }), null);
  // no two of a race's classes above the first show the same body on their tiles
  for (const race of RACE_IDS) {
    const seen = new Map();
    for (const cls of Object.keys(CLASSES)) { const b = !cls.startsWith('r') || CLASSES[cls].racial ? bodyOfClass(cls) : null; if (!b || CLASSES[cls].tree || !RACES[race]?.racial?.includes(cls)) continue; assert.ok(!seen.has(b), `${cls} and ${seen.get(b)}`); seen.set(b, cls); }
  }
});
test('the setting keeps the body you made', () => {
  const look = lookForChar(char('vampire', 'f', { vampire: 5, true_vampire: 1 }));
  assert.equal(look.evo, 'rw_true_vampire');
  BODY_OPTS.on = false;
  try { assert.ok(!humanoid(look).userData.wings, 'no wings'); } finally { BODY_OPTS.on = true; }
  assert.ok(humanoid(look).userData.wings, 'wings');
  setDetailedPeople(false);
  try { assert.ok(humanoid(look), 'the classic body too'); } finally { setDetailedPeople(true); }
});
test('a tile shows its own class\'s body, whatever the character has become', () => {
  const c = char('ghost', 'm', { ghost: 5, wraith: 5 });
  assert.equal(lookForChar(c).evo, 'ra_wraith');
  assert.equal(lookForChar(bodyWith(c, 'poltergeist')).evo, 'ra_poltergeist');
  assert.equal(lookForChar(bodyWith(c, 'ghost')).evo, undefined);
});

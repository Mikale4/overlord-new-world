// The barber's chair and the Mirror of Remaking (rpg/barber.js): what each changes, what it costs, who they will not
// touch, and the barbers at their chairs in E-Rantel, Arwintar and the Royal Capital.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as BB from '../js/rpg/barber.js';
import * as LK from '../js/data/looks.js';
import { ITEMS } from '../js/data/items.js';
import { SHOPS } from '../js/sim/society.js';
import { World } from '../js/world/world.js';
import { cityGenerator } from '../js/world/cities.js';
import { B } from '../js/data/blocks.js';
import { buildRoster, scheduleFor, resolveAnchor } from '../js/sim/npcs.js';
import { buildCityRoster } from '../js/sim/cityfolk.js';
import { findPath } from '../js/game/physics.js';

const man = { name: 'Ilse', race: 'human', sex: 'm', look: { hair: 0x1a1a1a, hairStyle: 0, skin: 0xe0b090, shirt: 0x7a5a3a } };
const woman = { ...man, sex: 'f' };

test('the barber cuts, dyes, sees to a beard and rings ears, and charges for each', () => {
  const rows = BB.barberRows('human', 'm').map((r) => r.key);
  assert.deepEqual(rows.sort(), ['beard', 'earring', 'hair', 'hairStyle'].sort());
  assert.ok(!BB.barberRows('human', 'f').some((r) => r.key === 'beard'), 'no beard for a woman');
  const hairs = LK.hairsFor('human').filter((h) => h !== man.look.hair), styles = LK.lookOptions('human', 'm').find((r) => r.key === 'hairStyle').values;
  const q = BB.barberQuote(man, { hair: hairs[3], hairStyle: styles[2][0], beard: 'short', earring: 'gold' });
  assert.equal(q.changes.length, 4);
  assert.equal(q.fee, BB.BARBER_PRICE.hair + BB.BARBER_PRICE.hairStyle + BB.BARBER_PRICE.beard + BB.BARBER_PRICE.earring.gold);
  assert.equal(q.hours, 1);
  // what they have already is no change, and costs nothing
  assert.equal(BB.barberQuote(man, { hair: 0x1a1a1a, hairStyle: 0 }).changes.length, 0);
  assert.equal(BB.barberQuote(man, {}).fee, 0);
  // the barber does not touch skin, eyes or clothes, and offers no beard to a woman
  assert.equal(BB.barberQuote(man, { skin: 0x5a3a2a, eyes: 0x4568b4, shirt: 0x2a2a2a }).changes.length, 0);
  assert.equal(BB.barberQuote(woman, { beard: 'long' }).changes.length, 0);
  // a colour the race cannot have is refused
  assert.equal(BB.barberQuote(man, { hair: 0x123456 }).changes.length, 0);
  // prices follow who you are
  assert.equal(BB.barberQuote(man, { hair: hairs[3] }, 2).fee, BB.BARBER_PRICE.hair * 2);
});

test('the Mirror remakes everything but clothes, race and sex', () => {
  const skins = LK.skinsFor('human'), eyes = LK.eyesFor('human');
  const ch = BB.mirrorChanges(man, { skin: skins[3], eyes: eyes[2], height: 2, build: 'stocky', scar: 'eye', freckles: true, hair: LK.hairsFor('human').find((h) => h !== man.look.hair), shirt: 0x2a2a2a, race: 'elf', sex: 'f' });
  const keys = ch.map(([k]) => k).sort();
  assert.deepEqual(keys, ['build', 'eyes', 'freckles', 'hair', 'height', 'scar', 'skin'].sort());
  const after = BB.applyChanges(man.look, ch);
  assert.equal(after.skin, skins[3]);
  assert.equal(after.shirt, 0x7a5a3a, 'the shirt is the tailor\'s');
  // back to the race's usual removes the field
  assert.equal(BB.applyChanges({ scar: 'eye' }, [['scar', null]]).scar, undefined);
  // a race's own features are offered to that race only
  const elf = { ...man, race: 'elf' };
  assert.ok(BB.mirrorChanges(elf, { ears: 'swept' }).length === 1);
  assert.equal(BB.mirrorChanges(man, { ears: 'swept' }).length, 0);
  // the item, sold at the Magician Guild
  assert.ok(ITEMS.mirror_remaking?.remake);
  assert.ok(SHOPS.magic.items.includes('mirror_remaking'));
});

test('neither touches the famous, or bodies with no hair or face', () => {
  assert.match(BB.changeable({ name: 'Clementine', preset: 'clementine', look: {} }), /story/);
  assert.match(BB.changeable({ name: 'Golem', form: 'golem' }), /no hair/);
  assert.equal(BB.changeable(man), null);
});

const at = (w, p, id) => w.getBlock(p.x, p.y, p.z) === id;
test('a barber keeps a chair in each of the three cities, and is there by day', () => {
  const main = new World({}), arw = new World({}, cityGenerator('arwintar', {})), cap = new World({}, cityGenerator('capital', {}));
  const cases = [
    [main, buildRoster(main.plan), 'barber_er'],
    [arw, buildCityRoster(arw.plan, 'arwintar'), 'arw_barber'],
    [cap, buildCityRoster(cap.plan, 'capital'), 'cap_barber'],
  ];
  for (const [w, roster, id] of cases) {
    const n = roster[id], M = w.plan.meta.market;
    assert.ok(n, `${id} is on the roster`);
    assert.ok(BB.isBarber(id) && n.barber && n.title === 'Barber');
    assert.ok(at(w, M.barber.chair, B.CHAIR), `${id}: the chair is there`);
    assert.ok(w.standable(M.barber.work.x, M.barber.work.y, M.barber.work.z), `${id}: the barber has somewhere to stand`);
    const p = findPath(w, M.center.x, M.center.y, M.center.z, M.barber.work.x, M.barber.work.y, M.barber.work.z, 20000);
    assert.ok(p && p.complete, `${id}: the chair can be walked to from the market`);
    const s = scheduleFor(n, 10, 3);
    assert.equal(s.act, 'work');
    const spot = resolveAnchor(w.plan, n, s.anchor, 3);
    assert.deepEqual([spot.x, spot.z], [M.barber.work.x, M.barber.work.z], `${id}: at the chair by day`);
    assert.equal(scheduleFor(n, 23, 3).act, 'away', 'gone at night, like the stalls');
  }
  assert.ok(buildRoster(main.plan).barber_er.late, 'older saves get the E-Rantel barber');
});

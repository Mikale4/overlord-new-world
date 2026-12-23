// A ghost is seen through, but what it wears and carries is not (render/folk.js ghostVoxels, models.js folkHumanoid).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildFolk } from '../js/render/folk.js';
import { humanoid, setFaded, RACE_LOOK } from '../js/render/models.js';

const AISHA = { race: 'ghost', sex: 'f', skin: 14214380, hair: 9083562, hairStyle: 0, armor: 'robe', armorCol: 0x2a1a3a, helm: 'none', weapon: 'pistol', metal: 'adamantite', shield: true, cape: 0x4a3a2a, build: 'heavy', wisp: 'chains' };
const meshes = (o) => { const out = []; o.traverse((m) => { if (m.isMesh) out.push(m); }); return out; };

test('a ghost\'s body and its clothes mesh apart; nobody else\'s do', () => {
  const g = buildFolk(AISHA, RACE_LOOK.ghost).data;
  assert.ok(g.worn, 'a ghost has a worn half');
  assert.ok(g.parts.head && g.worn.torso, 'its head is its own; its robe is worn');
  const h = buildFolk({ ...AISHA, race: 'human', wisp: null }, RACE_LOOK.human).data;
  assert.equal(h.worn, undefined, 'a person is one mesh as before');
});

test('the ghost\'s body is half seen through; its robe, cloak, shield and pistol are solid', () => {
  const m = humanoid(AISHA), [body, worn] = m.userData.mats;
  assert.ok(body.transparent && body.opacity === 0.62);
  assert.ok(!worn.transparent && worn.opacity === 1);
  const all = meshes(m).filter((x) => x.material === body || x.material === worn);
  assert.ok(all.some((x) => x.material === body) && all.some((x) => x.material === worn));
  assert.ok(meshes(m.userData.rig.rWeapon).every((x) => x.material === worn), 'the pistol is solid');
  // hidden in battle, both fade; seen again, each is as it was
  setFaded(m, true);
  assert.ok(body.opacity < 0.62 && worn.opacity < 1 && worn.transparent);
  setFaded(m, false);
  assert.ok(body.transparent && body.opacity === 0.62 && !worn.transparent && worn.opacity === 1);
});

// The wisp stays under the clothes (render/folk.js ghostWisp, people.js cover): under a robe or a gown to the floor none
// of it trails out (no tail part at all); below a tunic or leather it trails behind from under the hem.
test('a ghost\'s wisp never trails out through a robe or a gown', () => {
  const tail = (sp) => buildFolk(sp, RACE_LOOK.ghost).data.parts.tail?.lit?.attributes.position.count || 0;
  assert.equal(tail(AISHA), 0, 'Aisha\'s robe hides it');
  assert.equal(tail({ ...AISHA, armor: 'cloth', weapon: 'none', shield: false, wisp: null }), 0, 'a ghost woman\'s gown (plain clothes, unarmed) hides it');
  assert.ok(tail({ ...AISHA, armor: 'leather' }) > 0, 'leather ends at the hips: the wisp trails below');
  assert.ok(tail({ ...AISHA, sex: 'm', armor: 'cloth', wisp: null }) > 0, 'below a man\'s tunic it trails behind');
  assert.ok(humanoid(AISHA).userData.tail === undefined, 'nothing to swing under the robe');
});

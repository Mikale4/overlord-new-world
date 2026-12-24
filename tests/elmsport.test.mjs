// Elmsport, the port town of the Roble Holy Kingdom, is a town you walk once the class overhaul is on (world/elmsport.js,
// on world/citymap.js): its map is whole and walkable from the coach yard to every place the game sends you or its
// people, everyone's routine leads somewhere they can stand, and the ride north and back starts and ends there.
process.env.OVERHAUL = '1';
import test from 'node:test';
import assert from 'node:assert/strict';
const { ElmsportGenerator, ELM, districtAt, elmMapImage } = await import('../js/world/elmsport.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { World } = await import('../js/world/world.js');
const { findPath } = await import('../js/game/physics.js');
const { buildCityRoster } = await import('../js/sim/cityfolk.js');
const { scheduleFor, resolveAnchor } = await import('../js/sim/npcs.js');
const TR = await import('../js/rpg/travel.js');
const { ITEMS } = await import('../js/data/items.js');
const { B } = await import('../js/data/blocks.js');

const world = new World({}, cityGenerator('holy')), plan = world.plan, M = plan.meta, A = M.holy.arrival;
const reach = (t, iters = 60000) => findPath(world, A.x, A.y, A.z, t.x, t.y, t.z, iters);

test('the town, the sea and the way out', () => {
  assert.ok(world.gen instanceof ElmsportGenerator);
  assert.ok(TR.CITY_MAPS.holy, 'walked with the overhaul on');
  assert.ok(world.standable(A.x, A.y, A.z), 'you arrive on your feet by the coach yard');
  assert.ok(world.gen.exitAt(ELM.X - 6, A.z) && !world.gen.exitAt(A.x, A.z), 'the road out leaves by the east edge');
  assert.equal(world.gen.placeAt(100, 100), 'holy'); assert.equal(world.gen.placeAt(A.x, A.z), null);
  assert.match(districtAt(85, 100), /market/); assert.match(districtAt(20, 100), /harbour/); assert.match(districtAt(120, 80), /Paladin Order/);
  assert.equal(world.getBlock(10, ELM.sea, 100), B.WATER); assert.equal(world.getBlock(10, ELM.sea + 1, 100), 0, 'flat sea, open sky');
  const img = elmMapImage(plan); assert.equal(img.length, ELM.X * ELM.Z * 4);
});
test('every place can be walked to from the coach yard', () => {
  const Bd = plan.buildings, goals = { centre: M.holy.center, inn: Bd.elm_inn.inside, order: Bd.elm_order.inside, harbour: Bd.elm_harbour.inside, store: Bd.elm_store_0.inside, store1: Bd.elm_store_1.inside, jail: M.holy.jail, coach: M.coach.work, field: M.holy.field, barber: M.market.barber.work };
  M.quay.forEach((q, i) => (goals['quay' + i] = q)); M.posts.forEach((q, i) => (goals['post' + i] = q)); M.holy.streets.forEach((q, i) => (goals['street' + i] = q)); M.market.stalls.forEach((s, i) => (goals['stall' + i] = s.work));
  for (const [k, t] of Object.entries(goals)) assert.ok(reach(t)?.complete, `${k} at ${t.x},${t.y},${t.z}`);
  const homes = Object.entries(Bd).filter(([id]) => id.startsWith('elm_house')); assert.ok(homes.length >= 14, `houses (${homes.length})`);
  for (const [id, b] of homes) assert.ok(reach(b.inside, 40000)?.complete, `${id} can be walked into`);
});
test('everyone has a routine that leads somewhere they can stand', () => {
  const npcs = buildCityRoster(plan, 'holy'), list = Object.values(npcs);
  assert.ok(list.length > 45, `a town full of people (${list.length})`);
  for (const n of list) {
    assert.equal(n.place, 'holy'); assert.equal(n.city, 'holy');
    for (const h of [3, 8, 12, 15, 19, 23]) {
      const sc = scheduleFor(n, h, 4); if (!sc.anchor || sc.anchor === 'g_bed' || sc.anchor === 'g_sit') continue; // (a mentor's own bed and bench are blocks: they lie down and sit on them)
      const p = resolveAnchor(plan, n, sc.anchor, 4);
      assert.ok(p && p.x >= 0 && p.z >= 0 && p.x < ELM.X && p.z < ELM.Z, `${n.id} at ${h}h (${sc.anchor})`);
      const y = p.y != null && !p.loose ? p.y : world.surfaceY(p.x, p.z, p.y ?? 27, 3, 6) ?? world.surfaceY(p.x, p.z);
      assert.ok(world.standable(Math.floor(p.x), y, Math.floor(p.z)) || world.surfaceY(Math.floor(p.x), Math.floor(p.z), y, 2, 3) != null, `${n.id} at ${h}h can stand at ${sc.anchor} (${p.x},${p.y},${p.z})`);
    }
  }
  for (const v of ['order', 'front', 'market', 'home']) assert.ok(list.some((n) => n.venue === v), `someone keeps the ${v} venue`);
  assert.equal(new Set(list.map((n) => n.name)).size, list.length, 'no two share a name');
  for (const [k, shop] of Object.entries(TR.CITY_SHOPS.holy)) for (const id of shop.sells) assert.ok(ITEMS[id], `${k}: ${id}`);
});

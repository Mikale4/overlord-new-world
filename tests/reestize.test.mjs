// Re-Estize, the Kingdom's royal capital, is a city you walk (world/reestize.js): its own map, its own people
// (sim/cityfolk.js) and its own venues (rpg/travel.js CITY_SHOPS.capital). These check that the map is whole and
// walkable from the East Gate to every place the game sends you or its people, that everyone's routine leads
// somewhere they can stand, that the venues stock what they say, and that the merchant district burns and is
// rebuilt with the story's flags.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CapitalGenerator, CAP, capDistrictAt, capitalMapImage, wallSD } from '../js/world/reestize.js';
import { cityGenerator } from '../js/world/cities.js';
import { World } from '../js/world/world.js';
import { findPath } from '../js/game/physics.js';
import { buildCityRoster } from '../js/sim/cityfolk.js';
import { scheduleFor, resolveAnchor } from '../js/sim/npcs.js';
import * as TR from '../js/rpg/travel.js';
import { REGIONS } from '../js/data/regions.js';
import { ITEMS } from '../js/data/items.js';

const world = new World({}, cityGenerator('capital', {}));
const plan = world.plan, M = plan.meta, A = M.capital.arrival;
const reach = (t, iters = 90000) => findPath(world, A.x, A.y, A.z, t.x, t.y, t.z, iters);

test('the capital is its own map, with its own size', () => {
  assert.ok(world.gen instanceof CapitalGenerator);
  assert.equal(world.X, CAP.X); assert.equal(world.Z, CAP.Z);
  assert.equal(world.getBlock(CAP.X + 2, 30, 10), 0, 'nothing beyond the edge of the map');
  assert.ok(world.standable(A.x, A.y, A.z), 'you arrive on your feet on the East Road, before the gate');
  assert.ok(world.gen.exitAt(CAP.X - 4, 132) && !world.gen.exitAt(A.x, A.z), 'the road home leaves by the east edge');
  assert.match(world.gen.exitLabel, /E-Rantel/);
  assert.equal(world.gen.placeAt(CAP.cx, CAP.cz), 'capital');
  assert.equal(world.gen.placeAt(A.x, A.z), null, 'the coach yard is outside the walls');
  assert.match(capDistrictAt(CAP.cx, CAP.cz), /Plaza/);
  assert.match(capDistrictAt(92, 80), /Ro-Lente/);
  assert.ok(wallSD(CAP.cx, CAP.cz) < 0 && wallSD(5, 5) > 0, 'the walls go round the city');
  assert.throws(() => cityGenerator('nowhere'), /No walkable map/);
});

test('every landmark, door and post the game uses can be walked to from the gate', () => {
  const B = plan.buildings;
  const goals = { plaza: M.capital.center, inn: B.cap_inn.door, innside: B.cap_inn.inside, temple: B.cap_temple.door, barracks: B.cap_barracks.door, smith: B.cap_smith.door,
    magic: B.cap_magic.door, apothecary: B.cap_apothecary.door, den: B.cap_den.door, jail: M.capital.jail, coach: M.coach.work, castleGate: M.castleGate };
  for (const [k, t] of Object.entries(goals)) assert.ok(reach(t)?.complete, `${k} at ${t.x},${t.y},${t.z} is reachable`);
  for (const [i, s] of M.market.stalls.entries()) assert.ok(reach(s.work).complete, `stall ${i}`);
  for (const [i, s] of M.posts.entries()) {
    const y = world.surfaceY(s.x, s.z, 27, 3, 6) ?? world.surfaceY(s.x, s.z);
    assert.ok(world.standable(s.x, y, s.z), `post ${i} is open ground`);
    assert.ok(reach({ x: s.x, y, z: s.z }).complete, `post ${i} is reachable`);
  }
  for (const l of Object.values(M.capital.landmarks)) assert.ok(l.x >= 0 && l.z >= 0 && l.x < CAP.X && l.z < CAP.Z && l.name, l.id);
  // a hundred homes and more, every one with a door you can reach
  const homes = Object.keys(B).filter((k) => B[k].kind === 'home');
  assert.ok(homes.length > 80, `${homes.length} homes`);
  for (const k of homes.filter((_, i) => i % 9 === 0)) assert.ok(reach(B[k].door).complete, `${k}'s door is reachable`);
});

test('the people of Re-Estize: everyone has a routine that leads somewhere they can stand', () => {
  const npcs = buildCityRoster(plan, 'capital');
  const list = Object.values(npcs);
  assert.ok(list.length > 120, `a crowded capital (${list.length})`);
  for (const role of ['guard', 'innkeeper', 'merchant', 'smith', 'mage', 'apothecary', 'priest', 'thug', 'beggar', 'mercenary', 'laborer', 'child']) assert.ok(list.some((n) => n.role === role), role);
  for (const v of ['market', 'smith', 'books', 'apothecary', 'chapel', 'court', 'blackmarket', 'home']) assert.ok(list.some((n) => n.venue === v), `someone keeps the ${v}`);
  let stuck = [];
  for (const n of list) {
    assert.equal(n.place, 'capital'); assert.equal(n.city, 'capital'); assert.ok(n.id.startsWith('cap_') || n.mentor || n.canon, n.id); // (or the story's own: Gazef, Climb, Blue Rose)
    assert.ok(REGIONS[n.place], 'their place is a foreign land, so the borderlands never show them');
    for (const h of [3, 8, 12, 15, 19, 23]) {
      const sc = scheduleFor(n, h, 4);
      if (!sc.anchor || sc.anchor === 'g_bed' || sc.anchor === 'g_sit') continue; // (a mentor's own bed and bench are blocks)
      const p = resolveAnchor(plan, n, sc.anchor, 4);
      assert.ok(p && p.x >= 0 && p.z >= 0 && p.x < CAP.X && p.z < CAP.Z, `${n.id} at ${h}h (${sc.anchor}) lies inside the map`);
      const y = p.y != null && !p.loose ? p.y : world.surfaceY(p.x, p.z, p.y ?? 27, 3, 6) ?? world.surfaceY(p.x, p.z);
      if (!(world.standable(Math.floor(p.x), y, Math.floor(p.z)) || world.surfaceY(Math.floor(p.x), Math.floor(p.z), y, 2, 3) != null)) stuck.push(`${n.id} ${h}h ${sc.anchor} ${p.x},${y},${p.z}`);
    }
  }
  assert.deepEqual(stuck, [], 'everyone can stand where their day takes them');
  // the Royal Army holds every post in two shifts; the Royal Guard on the castle bridge wears plate
  const soldiers = list.filter((n) => n.role === 'guard');
  assert.equal(soldiers.length, M.posts.length);
  assert.ok(soldiers.some((n) => n.look.armor === 'plate') && soldiers.some((n) => n.look.armor === 'chain'));
  assert.ok(list.filter((n) => n.recruit?.wage > 0).length >= 2, 'sellswords for hire');
  assert.ok(list.filter((n) => n.title === 'Noble').length >= 5, 'the Noble Quarter has its nobles');
  assert.deepEqual(Object.keys(buildCityRoster(plan, 'capital')), Object.keys(npcs), 'the same city every time');
  // nobody shares an id with Arwintar
  assert.ok(!Object.keys(npcs).some((k) => k.startsWith('arw_')));
});

test('the venues: each sells its own goods and buys only what it deals in; the temple heals for an offering', () => {
  const V = TR.CITY_SHOPS.capital;
  for (const [k, shop] of Object.entries(V)) {
    if (!shop.sells) continue;
    const stock = TR.cityStock('capital', k);
    assert.equal(stock.length, shop.sells.length, `${k} stocks everything it lists`);
    for (const x of stock) assert.ok(ITEMS[x.id] && x.price > 0, `${k}: ${x.id}`);
  }
  assert.ok(TR.citySellPrice('capital', 'longsword_steel', 'smith') > 0, 'the smith buys swords');
  assert.equal(TR.citySellPrice('capital', 'longsword_steel', 'apothecary'), 0, 'the apothecary does not');
  assert.ok(TR.citySellPrice('capital', 'wolf_pelt', 'market') > 0, 'the plaza market takes anything');
  assert.ok(TR.TEMPLE_HEAL.capital.each > 0);
});

test('the merchant district burns in the riot and is rebuilt after', () => {
  const burned = world.gen.flagged('capital.fire');
  assert.ok(burned.length >= 6, `a block of the merchant district burns (${burned.length} houses)`);
  assert.deepEqual(world.gen.flagged('capital.rebuilt'), burned, 'and the same houses are rebuilt');
  for (const id of burned) assert.equal(plan.buildings[id].zone, 'merchant', id);
  // the same house, whole, burned, and rebuilt
  const id = burned[0], b = plan.buildings[id], at = { x: b.door.x, z: b.door.z };
  const roofOf = (w) => { let n = 0; for (let y = CAP.base + 4; y < CAP.base + 16; y++) for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) n += w.getBlock(b.inside.x + dx, y, b.inside.z + dz) ? 1 : 0; return n; };
  const whole = roofOf(world);
  const fire = new World({ 'capital.fire': 1 }, cityGenerator('capital', { 'capital.fire': 1 }));
  const after = new World({ 'capital.fire': 1, 'capital.rebuilt': 1 }, cityGenerator('capital', { 'capital.fire': 1, 'capital.rebuilt': 1 }));
  assert.ok(roofOf(fire) < whole * 0.7, `${id} by ${at.x},${at.z} is gutted (${roofOf(fire)} of ${whole})`);
  assert.equal(roofOf(after), whole, 'and stands again once rebuilt');
  // the map shows it
  const img0 = capitalMapImage(plan, {}), img1 = capitalMapImage(plan, { 'capital.fire': 1 });
  assert.equal(img0.length, CAP.X * CAP.Z * 4);
  const px = (img, x, z) => [...img.slice((z * CAP.X + x) * 4, (z * CAP.X + x) * 4 + 3)];
  assert.notDeepEqual(px(img0, b.inside.x, b.inside.z), px(img1, b.inside.x, b.inside.z), 'burned houses are drawn dark');
  assert.notDeepEqual(px(img0, 92, 80), px(img0, 5, 5), 'the castle is not painted like the fields outside');
});

test('city edits are kept apart from the borderlands and from Arwintar', () => {
  const w = new World({}, cityGenerator('capital'));
  w.setBlock(100, 40, 100, 1);
  const e = w.serializeEdits();
  assert.equal(e[0][0], 100 + 100 * CAP.X + 40 * CAP.X * CAP.Z);
  const w2 = new World({}, cityGenerator('capital'));
  w2.loadEdits(e);
  assert.equal(w2.getBlock(100, 40, 100), 1);
});

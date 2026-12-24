// Arwintar, the Empire's capital, is a city you walk (world/arwintar.js): its own map and size, its own people
// (sim/cityfolk.js) and its own venues (rpg/travel.js CITY_SHOPS). These check that the map is whole and
// walkable from the coach yard to every place the game sends you or its people, that everyone's routine leads
// somewhere they can stand, and that the venues stock and buy what they say.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CityGenerator, ARW, districtAt, cityMapImage } from '../js/world/arwintar.js';
import { World } from '../js/world/world.js';
import { findPath } from '../js/game/physics.js';
import { buildCityRoster } from '../js/sim/cityfolk.js';
import { scheduleFor, resolveAnchor } from '../js/sim/npcs.js';
import * as TR from '../js/rpg/travel.js';
import { REGIONS } from '../js/data/regions.js';
import { ITEMS } from '../js/data/items.js';

const world = new World({}, new CityGenerator({}));
const plan = world.plan, M = plan.meta, A = M.arwintar.arrival;
const reach = (t, iters = 60000) => findPath(world, A.x, A.y, A.z, t.x, t.y, t.z, iters);

test('the city is its own map, with its own size', () => {
  assert.equal(world.X, ARW.X); assert.equal(world.Z, ARW.Z);
  assert.equal(world.getBlock(ARW.X + 2, 30, 10), 0, 'nothing beyond the edge of the city map');
  assert.ok(world.standable(A.x, A.y, A.z), 'you arrive on your feet in the coach yard');
  assert.ok(world.gen.exitAt(10, ARW.cz) && !world.gen.exitAt(A.x, A.z), 'the coach road out leaves by the west edge, past the coach yard');
  assert.equal(world.gen.placeAt(ARW.cx, ARW.cz), 'arwintar');
  assert.equal(world.gen.placeAt(A.x, A.z), null, 'the coach yard is outside the walls');
  assert.match(districtAt(ARW.cx, ARW.cz), /Plaza/);
});

test('every landmark, door and seat the game uses can be walked to from the gate', () => {
  const B = plan.buildings;
  const goals = {
    plaza: M.arwintar.center, inn: B.arw_inn.door, innside: B.arw_inn.inside, armoury: B.arw_armoury.door, academy: B.arw_academy.door,
    barracks: B.arw_barracks.door, jail: M.arwintar.jail, arenaGate: M.arena.gate, arenaSand: M.arena.fight, arenaOut: M.arena.out,
    towerTop: M.tower.top, coach: M.coach.work,
  };
  for (const [k, t] of Object.entries(goals)) {
    const p = reach(t);
    assert.ok(p && p.complete, `${k} at ${t.x},${t.y},${t.z} is reachable`);
  }
  for (const i of [0, 30, 61, 90, M.arena.seats.length - 1]) assert.ok(reach(M.arena.seats[i]).complete, `arena seat ${i}`);
  for (const [i, s] of M.market.stalls.entries()) assert.ok(reach(s.work).complete, `stall ${i}`);
  for (const [i, s] of M.posts.entries()) assert.ok(world.standable(s.x, s.y, s.z), `guard post ${i} is open ground`);
});

test('the people of Arwintar: everyone has a routine that leads somewhere they can stand', () => {
  const npcs = buildCityRoster(plan, 'arwintar');
  const list = Object.values(npcs);
  assert.ok(list.length > 60, `a city full of people (${list.length})`);
  for (const role of ['guard', 'innkeeper', 'merchant', 'smith', 'mage', 'mercenary', 'child']) assert.ok(list.some((n) => n.role === role), role);
  for (const n of list) {
    assert.equal(n.place, 'arwintar'); assert.equal(n.city, 'arwintar'); assert.ok(n.id.startsWith('arw_') || n.mentor || n.canon, n.id); // (the story's own keep their names: Foresight)
    assert.ok(REGIONS[n.place], 'their place is a foreign land, so the borderlands never show them');
    for (const h of [3, 8, 12, 15, 19, 23]) {
      const sc = scheduleFor(n, h, 4);
      if (!sc.anchor || sc.anchor === 'g_bed' || sc.anchor === 'g_sit') continue; // (a mentor's own bed and bench are blocks)
      const p = resolveAnchor(plan, n, sc.anchor, 4);
      assert.ok(p && p.x >= 0 && p.z >= 0 && p.x < ARW.X && p.z < ARW.Z, `${n.id} at ${h}h (${sc.anchor}) lies inside the city`);
      const y = p.y != null && !p.loose ? p.y : world.surfaceY(p.x, p.z, p.y ?? 27, 3, 6) ?? world.surfaceY(p.x, p.z);
      assert.ok(world.standable(Math.floor(p.x), y, Math.floor(p.z)) || world.surfaceY(Math.floor(p.x), Math.floor(p.z), y, 2, 3) != null, `${n.id} at ${h}h can stand at ${sc.anchor}`);
    }
  }
  // the knights hold the eight posts in two shifts; arena-goers sit in the stands by day
  const knights = list.filter((n) => n.role === 'guard');
  assert.equal(knights.length, M.posts.length);
  const crowd = list.find((n) => n.sched === 'arena');
  assert.deepEqual(resolveAnchor(plan, crowd, scheduleFor(crowd, 13, 2).anchor), M.arena.seats[crowd.seat]);
  // workers for hire, with a wage
  assert.ok(list.filter((n) => n.recruit?.wage > 0).length >= 3);
  // the same city every time
  assert.deepEqual(Object.keys(buildCityRoster(plan, 'arwintar')), Object.keys(npcs));
});

test('the venues: each sells its own goods and buys only what it deals in', () => {
  const V = TR.CITY_SHOPS.arwintar;
  for (const [k, shop] of Object.entries(V)) {
    const stock = TR.cityStock('arwintar', k);
    assert.equal(stock.length, shop.sells.length, `${k} stocks everything it lists`);
    for (const x of stock) assert.ok(ITEMS[x.id] && x.price > 0);
  }
  assert.ok(TR.citySellPrice('arwintar', 'mana_potion', 'academy') > 0, 'the Academy buys potions');
  assert.equal(TR.citySellPrice('arwintar', 'longsword_steel', 'academy'), 0, 'but not swords');
  assert.ok(TR.citySellPrice('arwintar', 'longsword_steel', 'armoury') > 0, 'the Armoury does');
  assert.ok(TR.citySellPrice('arwintar', 'wolf_pelt', 'market') > 0, 'the plaza market takes anything');
  assert.ok(TR.CITY_MAPS.arwintar && TR.CITY_MAPS.capital, 'Arwintar and the Royal Capital are walkable');
});

test('the map picture covers the city', () => {
  const img = cityMapImage(plan);
  assert.equal(img.length, ARW.X * ARW.Z * 4);
  const at = (x, z) => [...img.slice((z * ARW.X + x) * 4, (z * ARW.X + x) * 4 + 3)];
  assert.notDeepEqual(at(ARW.cx, 60), at(5, 5), 'the palace roof is not painted like the fields outside');
});

test('city edits are kept apart from the borderlands', () => {
  const w = new World({}, new CityGenerator({}));
  w.setBlock(100, 40, 100, 1);
  const e = w.serializeEdits();
  assert.equal(e.length, 1);
  assert.equal(e[0][0], 100 + 100 * ARW.X + 40 * ARW.X * ARW.Z, 'edit keys use the city\'s own width');
  const w2 = new World({}, new CityGenerator({}));
  w2.loadEdits(e);
  assert.equal(w2.getBlock(100, 40, 100), 1);
});

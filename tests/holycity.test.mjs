// The Holy City of the Slane Theocracy is a city you walk (world/holycity.js, on world/citymap.js): its own map,
// its own people (sim/cityfolk.js buildHolyRoster), all of them human, and its own venues (the market square, the
// Cathedral's sacristy, the priests' healing). These check that the map is whole and walkable from the coach yard to
// every place the game sends you or its people, and that everyone's routine leads somewhere they can stand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HolyCityGenerator, HOLY, districtAt, holyMapImage, GODS } from '../js/world/holycity.js';
import { cityGenerator, CITY_GENERATORS } from '../js/world/cities.js';
import { World } from '../js/world/world.js';
import { findPath } from '../js/game/physics.js';
import { buildCityRoster } from '../js/sim/cityfolk.js';
import { scheduleFor, resolveAnchor } from '../js/sim/npcs.js';
import { BARBERS } from '../js/rpg/barber.js';
import { TAILORS } from '../js/rpg/tailor.js';
import * as TR from '../js/rpg/travel.js';
import { REGIONS } from '../js/data/regions.js';
import { ITEMS } from '../js/data/items.js';
import { B as BL } from '../js/data/blocks.js';

const world = new World({}, cityGenerator('theocracy'));
const plan = world.plan, M = plan.meta, A = M.theocracy.arrival;
const reach = (t, iters = 60000) => findPath(world, A.x, A.y, A.z, t.x, t.y, t.z, iters);

test('the Holy City is its own map, with its own size, and every walkable city has a map', () => {
  assert.ok(world.gen instanceof HolyCityGenerator);
  assert.equal(world.X, HOLY.X); assert.equal(world.Z, HOLY.Z);
  assert.equal(world.getBlock(HOLY.X + 2, 30, 10), 0, 'nothing beyond the edge of the map');
  assert.ok(world.standable(A.x, A.y, A.z), 'you arrive on your feet by the coach yard');
  assert.ok(world.gen.exitAt(HOLY.cx, 8) && !world.gen.exitAt(A.x, A.z), 'the road out leaves by the north edge, past the coach yard');
  assert.equal(world.gen.placeAt(HOLY.cx, HOLY.cz), 'theocracy');
  assert.equal(world.gen.placeAt(A.x, A.z), null, 'the coach yard is outside the walls');
  assert.match(districtAt(HOLY.cx, 92), /Plaza of the Six/);
  assert.match(districtAt(HOLY.cx, 120), /Cathedral/);
  for (const k of Object.keys(TR.CITY_MAPS)) assert.ok(CITY_GENERATORS[k], `${k} has a map`);
  assert.ok(TR.CITY_MAPS.theocracy);
});

test('every landmark, door and post the game uses can be walked to from the coach yard', () => {
  const Bd = plan.buildings, C = M.cathedral;
  const goals = {
    plaza: M.theocracy.center, cathedral: Bd.holy_cathedral.door, altar: C.priest, sacristan: C.sacristan, inn: Bd.holy_inn.door, innside: Bd.holy_inn.inside,
    barracks: Bd.holy_barracks.door, jail: M.theocracy.jail, coach: M.coach.work, market: M.market.center, barber: M.market.barber.work,
  };
  for (const [k, t] of Object.entries(goals)) assert.ok(reach(t)?.complete, `${k} at ${t.x},${t.y},${t.z} is reachable`);
  for (const [i, s] of C.pews.entries()) assert.ok(reach(s)?.complete, `pew ${i}`);
  for (const [i, s] of M.market.stalls.entries()) assert.ok(reach(s.work)?.complete, `stall ${i}`);
  for (const [i, s] of M.posts.entries()) assert.ok(world.standable(s.x, s.y, s.z), `guard post ${i} is open ground`);
  for (const [i, s] of M.theocracy.streets.entries()) assert.ok(world.standable(s.x, s.y, s.z), `street ${i} is open ground`);
  for (const L of M.theocracy.landmarks) assert.ok(L.x >= 0 && L.x < HOLY.X && L.z >= 0 && L.z < HOLY.Z, L.id);
  // the houses all have a way in
  for (const [id, b] of Object.entries(Bd)) if (id.startsWith('holy_house')) assert.ok(reach(b.inside, 30000)?.complete, `${id} can be walked into`);
});

test('the Six stand round the plaza, and their colours are in the wall behind the altar', () => {
  const C = M.cathedral, back = C.priest.z + 2;
  const seen = new Set();
  for (let x = C.priest.x - 8; x <= C.priest.x + 8; x++) for (let y = C.priest.y; y <= C.priest.y + 5; y++) seen.add(world.getBlock(x, y, back));
  for (const g of GODS) assert.ok(seen.has(g.b), `${g.name}'s colour`);
  let statues = 0;
  for (let x = 90; x < 135; x++) for (let z = 70; z < 115; z++) if (world.getBlock(x, HOLY.base + 3, z) === BL.STATUE) statues++;
  assert.equal(statues, 6, 'six statues on the plaza');
});

test('the people of the Holy City: all human, and everyone has a routine that leads somewhere they can stand', () => {
  const npcs = buildCityRoster(plan, 'theocracy');
  const list = Object.values(npcs);
  assert.ok(list.length > 70, `a city full of people (${list.length})`);
  for (const role of ['guard', 'innkeeper', 'merchant', 'priest', 'traveler', 'clerk', 'child']) assert.ok(list.some((n) => n.role === role), role);
  for (const n of list) {
    assert.equal(n.race, 'human', `${n.id}: the Theocracy suffers only humans`);
    assert.equal(n.place, 'theocracy'); assert.equal(n.city, 'theocracy'); assert.ok(n.id.startsWith('holy_') || n.mentor, n.id);
    assert.ok(REGIONS[n.place]);
    assert.equal(n.name.split(' ').length, 3, `${n.name}: three names, the Theocracy's way`);
    for (const h of [3, 8, 12, 15, 19, 23]) {
      const sc = scheduleFor(n, h, 4);
      if (!sc.anchor || sc.anchor === 'g_bed' || sc.anchor === 'g_sit') continue; // (a mentor's own bed and bench are blocks)
      const p = resolveAnchor(plan, n, sc.anchor, 4);
      assert.ok(p && p.x >= 0 && p.z >= 0 && p.x < HOLY.X && p.z < HOLY.Z, `${n.id} at ${h}h (${sc.anchor}) lies inside the map`);
      const y = p.y != null && !p.loose ? p.y : world.surfaceY(p.x, p.z, p.y ?? 27, 3, 6) ?? world.surfaceY(p.x, p.z);
      assert.ok(world.standable(Math.floor(p.x), y, Math.floor(p.z)) || world.surfaceY(Math.floor(p.x), Math.floor(p.z), y, 2, 3) != null, `${n.id} at ${h}h can stand at ${sc.anchor}`);
    }
  }
  assert.equal(list.filter((n) => n.role === 'guard').length, M.posts.length, 'the Temple Guard holds every post');
  for (const v of ['temple', 'relics', 'market', 'home']) assert.ok(list.some((n) => n.venue === v), `someone keeps the ${v} venue`);
  assert.equal(npcs.holy_barber?.title, BARBERS.holy_barber.title);
  assert.equal(npcs.holy_stall_2?.title, TAILORS.holy_stall_2.title);
  assert.deepEqual(Object.keys(buildCityRoster(plan, 'theocracy')), Object.keys(npcs), 'the same city every time');
});

test('the venues: the market takes anything, the sacristy sells holy goods and buys only magic', () => {
  for (const [k, shop] of Object.entries(TR.CITY_SHOPS.theocracy)) {
    const stock = TR.cityStock('theocracy', k);
    assert.equal(stock.length, shop.sells.length, `${k} stocks everything it lists`);
    for (const x of stock) assert.ok(ITEMS[x.id] && x.price > 0);
  }
  assert.ok(TR.cityStock('theocracy', 'relics').some((x) => x.id === 'holy_water'));
  assert.ok(TR.citySellPrice('theocracy', 'scroll_healing', 'relics') > 0, 'the sacristy buys scrolls');
  assert.equal(TR.citySellPrice('theocracy', 'wolf_pelt', 'relics'), 0, 'but not pelts');
  assert.ok(TR.citySellPrice('theocracy', 'wolf_pelt', 'market') > 0, 'the market takes anything');
});

test('the map picture covers the city', () => {
  const img = holyMapImage(plan);
  assert.equal(img.length, HOLY.X * HOLY.Z * 4);
  const at = (x, z) => [...img.slice((z * HOLY.X + x) * 4, (z * HOLY.X + x) * 4 + 3)];
  assert.notDeepEqual(at(HOLY.cx, 120), at(5, 5), 'the cathedral is not painted like the fields outside');
});

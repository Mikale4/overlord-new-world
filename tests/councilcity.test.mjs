// The city of the Argland Council State is a city you walk (world/councilcity.js, on world/citymap.js): its own map,
// its own people of many races (sim/cityfolk.js buildCouncilRoster) and its own venues (the market square, the
// arcanists' house, the Council's envoy). These check that the map is whole and walkable from the coach yard to every
// place the game sends you or its people, that the river can be crossed and climbed out of, and that everyone's
// routine leads somewhere they can stand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CouncilCityGenerator, COUNCIL, RIVER, BRIDGES, HALL, SEATS, districtAt, councilMapImage } from '../js/world/councilcity.js';
import { cityGenerator } from '../js/world/cities.js';
import { World } from '../js/world/world.js';
import { findPath } from '../js/game/physics.js';
import { buildCityRoster } from '../js/sim/cityfolk.js';
import { scheduleFor, resolveAnchor } from '../js/sim/npcs.js';
import { BARBERS } from '../js/rpg/barber.js';
import { TAILORS } from '../js/rpg/tailor.js';
import * as TR from '../js/rpg/travel.js';
import { REGIONS } from '../js/data/regions.js';
import { ITEMS } from '../js/data/items.js';
import { RACES } from '../js/data/races.js';
import { RACE_LOOK } from '../js/render/models.js';
import { B as BL } from '../js/data/blocks.js';

const world = new World({}, cityGenerator('argland'));
const plan = world.plan, M = plan.meta, A = M.argland.arrival, BASE = COUNCIL.base;
const reach = (t, iters = 60000) => findPath(world, A.x, A.y, A.z, t.x, t.y, t.z, iters);

test('the Council City is its own map, entered by the West Gate', () => {
  assert.ok(world.gen instanceof CouncilCityGenerator);
  assert.equal(world.X, COUNCIL.X); assert.equal(world.Z, COUNCIL.Z);
  assert.ok(TR.CITY_MAPS.argland);
  assert.ok(world.standable(A.x, A.y, A.z), 'you arrive on your feet by the coach yard');
  assert.ok(world.gen.exitAt(4, COUNCIL.cz) && !world.gen.exitAt(A.x, A.z), 'the road out leaves by the west edge, past the coach yard');
  assert.equal(world.gen.placeAt(COUNCIL.cx, COUNCIL.cz), 'argland');
  assert.equal(world.gen.placeAt(A.x, A.z), null, 'the coach yard is outside the walls');
  assert.match(districtAt(HALL.x, HALL.z), /Council Hall/);
  assert.match(districtAt(RIVER.x, COUNCIL.cz), /bridge/);
  assert.match(districtAt(RIVER.x, COUNCIL.cz + 20), /river/);
});

test('every landmark, door and post the game uses can be walked to from the coach yard, across the bridges', () => {
  const Bd = plan.buildings, C = M.council;
  const goals = {
    market: M.argland.center, inn: Bd.cc_inn.door, innside: Bd.cc_inn.inside, barracks: Bd.cc_barracks.door, jail: M.argland.jail,
    arcana: Bd.cc_arcana.door, arcanist: Bd.cc_arcana.work, coach: M.coach.work, stalls: M.market.center, barber: M.market.barber.work,
    hall: C.door, envoy: C.envoy,
  };
  for (const [k, t] of Object.entries(goals)) assert.ok(reach(t)?.complete, `${k} at ${t.x},${t.y},${t.z} is reachable`);
  for (const [i, s] of C.clerks.entries()) assert.ok(reach(s)?.complete, `clerk ${i}`);
  for (const [i, s] of C.seats.entries()) assert.ok(reach(s)?.complete, `representative's place ${i}`);
  for (const [i, s] of M.market.stalls.entries()) assert.ok(reach(s.work)?.complete, `stall ${i}`);
  for (const [i, s] of M.posts.entries()) assert.ok(world.standable(s.x, s.y, s.z), `guard post ${i} is open ground`);
  for (const [i, s] of M.argland.streets.entries()) assert.ok(world.standable(s.x, s.y, s.z), `street ${i} is open ground`);
  for (const L of M.argland.landmarks) assert.ok(L.x >= 0 && L.x < COUNCIL.X && L.z >= 0 && L.z < COUNCIL.Z, L.id);
  for (const [id, b] of Object.entries(Bd)) if (id.startsWith('cc_house')) assert.ok(reach(b.inside, 30000)?.complete, `${id} can be walked into`);
});

test('the river: water between the quays, three bridges over it, steps to climb out by, and a grille under the walls', () => {
  const z = COUNCIL.cz + 20;
  assert.equal(world.getBlock(RIVER.x, BASE - 1, z), BL.WATER, 'water in the river');
  assert.equal(world.getBlock(RIVER.x, BASE, z), 0, 'open to the sky');
  for (const b of BRIDGES) {
    assert.ok(world.standable(RIVER.x, BASE + 1, b.z), `the bridge at ${b.z} carries you over`);
    assert.ok(reach({ x: RIVER.x + RIVER.w + 3, y: BASE + 1, z: b.z })?.complete, `and to the far bank at ${b.z}`);
  }
  // a step at the quay, at water level, every so often
  let steps = 0;
  for (let zz = 30; zz < 194; zz++) if (world.getBlock(RIVER.x - RIVER.w, BASE - 1, zz) === BL.STONEBRICK) steps++;
  assert.ok(steps >= 6, `steps out of the water (${steps})`);
  // nobody swims out of the city under the walls
  let bars = 0;
  for (let zz = 30; zz < 40; zz++) if (world.getBlock(RIVER.x, BASE - 1, zz) === BL.IRON_BARS) bars++;
  assert.ok(bars >= 1, 'a grille in the water under the north wall');
  // and outside the walls the banks come down a step at a time
  for (const z of [10, 200]) for (let x = RIVER.x + RIVER.w; x < RIVER.x + RIVER.w + 6; x++) {
    const a = Math.floor(world.gen.heightAt(x, z)), b = Math.floor(world.gen.heightAt(x + 1, z));
    assert.ok(b - a <= 1 && b >= a, `the bank at ${x},${z} is a single step (${a} to ${b})`);
  }
  assert.equal(world.getBlock(RIVER.x, BASE - 1, 10), BL.WATER, 'the river runs on outside the walls');
});

test('the Council Hall: a dome over two rings of benches and the five great seats of the dragons', () => {
  let gold = 0, cloth = new Set();
  for (const s of SEATS) { if (world.getBlock(s.x, BASE + 1, s.z) === BL.GOLD) gold++; }
  assert.equal(gold, 5, 'five great seats');
  for (const s of SEATS) for (let x = HALL.x + 12; x <= HALL.x + HALL.r; x++) for (let zz = HALL.z - 10; zz <= HALL.z + 10; zz++) cloth.add(world.getBlock(x, BASE + 5, zz));
  for (const s of SEATS) assert.ok(cloth.has(s.b), 'each seat\'s colour hangs on the wall');
  assert.equal(world.getBlock(HALL.x, BASE + 12 + 5, HALL.z), 0, 'open under the dome');
  let roof = 0;
  for (let y = BASE + 13; y < BASE + 30; y++) if (world.getBlock(HALL.x, y, HALL.z) === BL.ROOF_COPPER) roof++;
  assert.ok(roof >= 1, 'the dome closes over the middle');
  let benches = 0;
  for (let x = HALL.x - HALL.r; x <= HALL.x + HALL.r; x++) for (let zz = HALL.z - HALL.r; zz <= HALL.z + HALL.r; zz++) if (world.getBlock(x, BASE + 1, zz) === BL.BENCH) benches++;
  assert.ok(benches > 40, `benches for the representatives (${benches})`);
});

test('the people of the Council City: many peoples, humans fewer than one in ten, and everyone has somewhere to stand', () => {
  const npcs = buildCityRoster(plan, 'argland');
  const list = Object.values(npcs);
  assert.ok(list.length > 90, `a city full of people (${list.length})`);
  const races = new Set(list.map((n) => n.race));
  assert.ok(races.size >= 8, `many peoples (${[...races].join(', ')})`);
  const born = list.filter((n) => !n.mentor); // (those who came here to teach are counted apart)
  assert.ok(born.filter((n) => n.race === 'human').length / born.length < 0.1, 'humans are fewer than one in ten');
  for (const role of ['guard', 'innkeeper', 'merchant', 'clerk', 'child', 'laborer']) assert.ok(list.some((n) => n.role === role), role);
  for (const n of list) {
    assert.ok(RACES[n.race] && RACE_LOOK[n.race], `${n.id}: ${n.race} is a race the game knows and draws`);
    assert.ok(!RACES[n.race].undead, `${n.id} is alive`);
    assert.equal(n.place, 'argland'); assert.equal(n.city, 'argland'); assert.ok(n.id.startsWith('cc_') || n.mentor, n.id);
    assert.ok(REGIONS[n.place]);
    assert.ok(n.name && n.name.split(' ').length >= 2 && !n.name.includes('undefined'), `${n.id} has a name (${n.name})`);
    for (const h of [3, 8, 12, 15, 19, 23]) {
      const sc = scheduleFor(n, h, 4);
      if (!sc.anchor || sc.anchor === 'g_bed' || sc.anchor === 'g_sit') continue; // (a mentor's own bed and bench are blocks)
      const p = resolveAnchor(plan, n, sc.anchor, 4);
      assert.ok(p && p.x >= 0 && p.z >= 0 && p.x < COUNCIL.X && p.z < COUNCIL.Z, `${n.id} at ${h}h (${sc.anchor}) lies inside the map`);
      const y = p.y != null && !p.loose ? p.y : world.surfaceY(p.x, p.z, p.y ?? BASE + 1, 3, 6) ?? world.surfaceY(p.x, p.z);
      assert.ok(world.standable(Math.floor(p.x), y, Math.floor(p.z)) || world.surfaceY(Math.floor(p.x), Math.floor(p.z), y, 2, 3) != null, `${n.id} at ${h}h can stand at ${sc.anchor}`);
    }
  }
  // each house is one family of one people
  const fam = {};
  for (const n of list) if (n.home?.startsWith('cc_house') && n.id.startsWith(n.home)) (fam[n.home] ||= new Set()).add(n.race);
  for (const [h, s] of Object.entries(fam)) assert.equal(s.size, 1, `${h} is one family`);
  const guards = list.filter((n) => n.role === 'guard');
  assert.equal(guards.length, M.posts.length, 'the city guard holds every post');
  assert.ok(new Set(guards.map((n) => n.race)).size >= 6, 'the guard is drawn from every people');
  for (const v of ['council', 'arcana', 'market', 'home']) assert.ok(list.some((n) => n.venue === v), `someone keeps the ${v} venue`);
  assert.equal(npcs.cc_barber?.title, BARBERS.cc_barber.title);
  assert.equal(npcs.cc_stall_2?.title, TAILORS.cc_stall_2.title);
  assert.deepEqual(Object.keys(buildCityRoster(plan, 'argland')), Object.keys(npcs), 'the same city every time');
});

test('the venues: the market takes anything, the arcanists buy only magic and potions', () => {
  for (const [k, shop] of Object.entries(TR.CITY_SHOPS.argland)) {
    const stock = TR.cityStock('argland', k);
    assert.equal(stock.length, shop.sells.length, `${k} stocks everything it lists`);
    for (const x of stock) assert.ok(ITEMS[x.id] && x.price > 0);
  }
  assert.ok(TR.citySellPrice('argland', 'potion_minor', 'arcana') > 0, 'the arcanists buy potions');
  assert.equal(TR.citySellPrice('argland', 'wolf_pelt', 'arcana'), 0, 'but not pelts');
  assert.ok(TR.citySellPrice('argland', 'wolf_pelt', 'market') > 0, 'the market takes anything');
  assert.ok(TR.CITIES.argland.special.includes('council'));
});

test('the map picture covers the city', () => {
  const img = councilMapImage(plan);
  assert.equal(img.length, COUNCIL.X * COUNCIL.Z * 4);
  const at = (x, z) => [...img.slice((z * COUNCIL.X + x) * 4, (z * COUNCIL.X + x) * 4 + 3)];
  assert.notDeepEqual(at(HALL.x, HALL.z), at(5, 5), 'the hall is not painted like the fields outside');
  assert.notDeepEqual(at(RIVER.x, COUNCIL.cz + 20), at(RIVER.x - 20, COUNCIL.cz + 20), 'the river shows');
});

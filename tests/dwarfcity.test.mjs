// Feo Jera, the dwarves' capital, is a city you walk (world/dwarfcity.js, on world/citymap.js): the mountain trail,
// the bridge over the Great Rift, the garrison, the gate tunnel and the great cavern hollowed out of the mountain, with
// its own people (sim/cityfolk.js buildFeoRoster) and its own venues (the market, the master smith, the warden of the
// outer tunnels, the gatewarden). These check that the map is whole and walkable from the trail to every place the
// game sends you or its people, that the rift is deep and fenced, and that the cavern has its own light.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FeoJeraGenerator, FEO, RIFT, BRIDGE, CAVE, GALLERY, CHAMBER, caveE, ceilAt, districtAt, feoMapImage } from '../js/world/dwarfcity.js';
import { cityGenerator } from '../js/world/cities.js';
import { World } from '../js/world/world.js';
import { findPath } from '../js/game/physics.js';
import { buildCityRoster } from '../js/sim/cityfolk.js';
import { scheduleFor, resolveAnchor } from '../js/sim/npcs.js';
import { BARBERS } from '../js/rpg/barber.js';
import { TAILORS } from '../js/rpg/tailor.js';
import { SMITH_TIER, whoElseWorks } from '../js/rpg/smithing.js';
import * as TR from '../js/rpg/travel.js';
import { REGIONS } from '../js/data/regions.js';
import { ITEMS } from '../js/data/items.js';
import { B as BL, BLOCKS } from '../js/data/blocks.js';

const world = new World({}, cityGenerator('dwarves'));
const plan = world.plan, M = plan.meta, A = M.dwarves.arrival, SY = FEO.base;
const reach = (t, iters = 80000) => findPath(world, A.x, A.y, A.z, t.x, t.y, t.z, iters);

test('Feo Jera is its own map, entered up the mountain trail', () => {
  assert.ok(world.gen instanceof FeoJeraGenerator);
  assert.equal(world.X, FEO.X); assert.equal(world.Z, FEO.Z);
  assert.ok(TR.CITY_MAPS.dwarves);
  assert.equal(REGIONS.dwarves.name, 'Feo Jera');
  assert.ok(world.standable(A.x, A.y, A.z), 'you arrive on your feet on the trail');
  assert.ok(world.gen.exitAt(3, BRIDGE.z) && !world.gen.exitAt(A.x, A.z), 'the way out is back down the trail at the west edge');
  assert.ok(world.gen.exitAt(world.gen.margin + 0.5, BRIDGE.z), 'and you can reach it: the map stops you short of its very edge');
  assert.equal(world.gen.placeAt(CAVE.cx, CAVE.cz), 'dwarves');
  assert.equal(world.gen.placeAt(A.x, A.z), null, 'the trail is outside the kingdom');
  assert.match(districtAt(RIFT.x, BRIDGE.z), /bridge/);
  assert.match(districtAt(RIFT.x, 20), /Great Rift/);
  assert.match(districtAt(88, BRIDGE.z), /garrison/);
  assert.match(districtAt(105, BRIDGE.z), /gate tunnel/);
  assert.match(districtAt(CHAMBER.x0 + 4, BRIDGE.z), /Council Chamber/);
  assert.match(districtAt(CAVE.cx, 10), /outer tunnels/);
});

test('every landmark, door and post the game uses can be walked to from the trail, over the bridge and through the tunnel', () => {
  const Bd = plan.buildings;
  const goals = {
    market: M.dwarves.center, inn: Bd.feo_inn.door, innside: Bd.feo_inn.inside, barracks: Bd.feo_barracks.door, jail: M.dwarves.jail,
    chamber: Bd.feo_chamber.door, clerk: M.chamber.clerk, warden: M.tunnels.warden, fight: M.tunnels.fight, gatewarden: M.coach.work,
    barber: M.market.barber.work,
  };
  for (const [k, t] of Object.entries(goals)) assert.ok(reach(t)?.complete, `${k} at ${t.x},${t.y},${t.z} is reachable`);
  for (const id of ['feo_smith_0', 'feo_smith_1', 'feo_smith_2']) {
    assert.ok(reach(Bd[id].door)?.complete, `${id}'s door`);
    assert.ok(reach(Bd[id].work)?.complete, `${id}'s forge`);
  }
  for (const [i, s] of M.market.stalls.entries()) assert.ok(reach(s.work)?.complete, `stall ${i}`);
  for (const [i, s] of M.posts.entries()) assert.ok(world.standable(s.x, s.y, s.z), `guard post ${i} at ${s.x},${s.z} is open ground`);
  for (const [i, s] of M.dwarves.streets.entries()) assert.ok(world.standable(s.x, s.y, s.z), `street ${i} at ${s.x},${s.z} is open ground`);
  for (const L of M.dwarves.landmarks) assert.ok(L.x >= 0 && L.x < FEO.X && L.z >= 0 && L.z < FEO.Z, L.id);
  for (const [id, b] of Object.entries(Bd)) if (id.startsWith('feo_house')) assert.ok(reach(b.inside, 40000)?.complete, `${id} can be walked into`);
  assert.ok(Object.keys(Bd).filter((k) => k.startsWith('feo_house')).length >= 4, 'houses in the cavern');
});

test('the Great Rift: a chasm far below, a bridge across it, parapets on both brinks', () => {
  assert.equal(world.gen.heightAt(RIFT.x, 20), RIFT.floor, 'the rift floor is far below');
  for (let y = RIFT.floor + 2; y <= SY; y++) assert.equal(world.getBlock(RIFT.x, y, 20), 0, `open air in the rift at ${y}`);
  for (let x = RIFT.x - RIFT.w; x <= RIFT.x + RIFT.w; x++) assert.ok(world.standable(x, SY + 1, BRIDGE.z), `the bridge deck at ${x}`);
  for (const x of [RIFT.x - RIFT.w, RIFT.x + RIFT.w]) assert.equal(world.getBlock(x, SY + 1, BRIDGE.z + BRIDGE.h), BL.FENCE, 'railings on the bridge');
  // parapets on the brinks everywhere but where the bridge comes in
  const W = RIFT.x - RIFT.w - 1, E = RIFT.x + RIFT.w + 1;
  for (const z of [30, 60, 100, 130]) for (const x of [W, E]) {
    const h = Math.floor(world.gen.heightAt(x, z));
    assert.notEqual(world.getBlock(x, h + 1, z), 0, `a parapet at ${x},${z}`);
  }
  for (const x of [W, E]) assert.ok(world.standable(x, SY + 1, BRIDGE.z), 'the bridge comes in through a gap in the parapet');
});

test('the Great Rift: whoever falls in can climb out, up the crystal-cutters\' stairs on either wall', () => {
  const floorY = (x, z) => { for (let y = RIFT.floor + 1; y < SY + 4; y++) if (world.standable(x, y, z)) return y; return null; };
  // from the rift floor north and south of the bridge, on both sides of the chasm, back up to the trail
  for (const [x, z] of [[RIFT.x - 4, 30], [RIFT.x + 4, 30], [RIFT.x - 4, 130], [RIFT.x + 4, 130], [RIFT.x, BRIDGE.z + 20]]) {
    const y = floorY(x, z);
    assert.ok(y != null && y < RIFT.floor + 4, `down on the rift floor at ${x},${z}`);
    const p = findPath(world, x, y, z, A.x, A.y, A.z, 120000);
    assert.ok(p?.complete, `a way up out of the rift from ${x},${z}`);
  }
});

test('the cavern: hollowed out of the mountain, roofed, held up by pillars and lit by its own lamps', () => {
  const y = SY + 1;
  assert.equal(world.getBlock(CAVE.cx, y, CAVE.cz), 0, 'open floor in the cavern');
  assert.notEqual(world.getBlock(CAVE.cx, ceilAt(CAVE.cx, CAVE.cz) + 1, CAVE.cz), 0, 'a roof of rock over it');
  assert.ok(world.gen.heightAt(CAVE.cx, CAVE.cz) > ceilAt(CAVE.cx, CAVE.cz) + 2, 'the mountain stands over the roof');
  assert.notEqual(world.getBlock(CAVE.cx + CAVE.rx + 3, y, CAVE.cz), 0, 'solid rock beyond the cavern');
  // light: the cavern is lit only by what burns or glows in it
  let lights = 0, crystals = 0;
  for (let x = Math.ceil(CAVE.cx - CAVE.rx); x <= CAVE.cx + CAVE.rx; x++) for (let z = 0; z < FEO.Z; z++) {
    if (!(caveE(x, z) < 1)) continue;
    for (let yy = SY + 1; yy <= SY + 26; yy++) {
      const b = world.getBlock(x, yy, z);
      if (b === BL.LANTERN) lights++;
      if (b === BL.CRYSTAL) crystals++;
    }
  }
  assert.ok(lights >= 30, `lamps in the cavern (${lights})`);
  assert.ok(crystals >= 20, `crystals glimmer in the roof (${crystals})`);
  assert.ok(BLOCKS[BL.LANTERN].light > 0 && BLOCKS[BL.CRYSTAL].light > 0);
  // and the furnace, the farm, the outer tunnels' barricade
  let lava = 0, mushrooms = 0, barricade = 0;
  for (let x = 164; x <= 168; x++) for (let z = 102; z <= 106; z++) for (let yy = SY; yy <= SY + 4; yy++) if (world.getBlock(x, yy, z) === BL.LAVA) lava++;
  for (let x = 148; x <= 182; x++) for (let z = 114; z <= 128; z++) if (world.getBlock(x, SY + 1, z) === BL.MUSHROOM) mushrooms++;
  for (let x = GALLERY.x0; x <= GALLERY.x1; x++) for (let yy = SY + 1; yy <= SY + 3; yy++) if (world.getBlock(x, yy, 12) !== 0) barricade++;
  assert.ok(lava >= 1, 'the great furnace burns');
  assert.ok(mushrooms >= 20, `mushrooms in the farm (${mushrooms})`);
  assert.ok(barricade >= 10, `a barricade across the outer tunnels (${barricade})`);
  assert.ok(reach({ x: CAVE.cx, y: SY + 1, z: 6 }, 90000)?.complete, 'a way through the barricade into the outer tunnels');
});

test('the people of Feo Jera: dwarves all, the garrison on its posts, and everyone has somewhere to stand', () => {
  const npcs = buildCityRoster(plan, 'dwarves');
  const list = Object.values(npcs);
  assert.ok(list.length >= 35, `a city of people (${list.length})`);
  for (const role of ['guard', 'innkeeper', 'merchant', 'clerk', 'child', 'laborer', 'smith']) assert.ok(list.some((n) => n.role === role), role);
  for (const n of list) {
    assert.equal(n.race, n.id === 'm_ra_war_automaton' ? 'automaton' : 'dwarf', `${n.id} is a dwarf`); // (Rampart Nine, who teaches at the proving yard, was made here)
    assert.equal(n.place, 'dwarves'); assert.equal(n.city, 'dwarves'); assert.ok(n.id.startsWith('feo_') || n.mentor || n.canon, n.id); // (Gondo Firebeard keeps his name)
    assert.ok(n.name && n.name.split(' ').length >= 2 && !n.name.includes('undefined'), `${n.id} has a name (${n.name})`);
    for (const h of [3, 8, 12, 15, 19, 23]) {
      const sc = scheduleFor(n, h, 4);
      if (!sc.anchor || sc.anchor === 'g_bed' || sc.anchor === 'g_sit') continue; // (a mentor's own bed and bench are blocks)
      const p = resolveAnchor(plan, n, sc.anchor, 4);
      assert.ok(p && p.x >= 0 && p.z >= 0 && p.x < FEO.X && p.z < FEO.Z, `${n.id} at ${h}h (${sc.anchor}) lies inside the map`);
      const y = p.y != null && !p.loose ? p.y : world.surfaceY(p.x, p.z, p.y ?? SY + 1, 3, 6) ?? world.surfaceY(p.x, p.z);
      assert.ok(world.standable(Math.floor(p.x), y, Math.floor(p.z)) || world.surfaceY(Math.floor(p.x), Math.floor(p.z), y, 2, 3) != null, `${n.id} at ${h}h can stand at ${sc.anchor}`);
    }
  }
  const guards = list.filter((n) => n.role === 'guard');
  assert.equal(guards.length, M.posts.length, 'the garrison holds every post');
  for (const v of ['smith', 'tunnels', 'market', 'home']) assert.ok(list.some((n) => n.venue === v), `someone keeps the ${v} venue`);
  assert.equal(npcs.feo_smith_0.venue, 'smith');
  assert.equal(SMITH_TIER.feo_smith_0, 'adamantite', 'the master smith works adamantite');
  // the row's other smiths send you a few steps along to the master, not to a far city
  for (const id of ['feo_smith_1', 'feo_smith_2']) for (const m of ['orichalcum', 'adamantite']) assert.match(whoElseWorks(id, m), /Master Smith at the first forge on this row/);
  assert.match(whoElseWorks('smith_er', 'adamantite'), /Master Smith in Feo Jera/, 'elsewhere the hint names Feo Jera');
  for (const id of ['feo_smith_0', 'feo_smith_1', 'feo_smith_2']) assert.equal(npcs[id]?.role, 'smith');
  assert.equal(npcs.feo_barber?.title, BARBERS.feo_barber.title);
  assert.equal(npcs.feo_stall_2?.title, TAILORS.feo_stall_2.title);
  assert.deepEqual(Object.keys(buildCityRoster(plan, 'dwarves')), Object.keys(npcs), 'the same city every time');
});

test('the venues: the market and the master smith stock what they list', () => {
  for (const [k, shop] of Object.entries(TR.CITY_SHOPS.dwarves)) {
    const stock = TR.cityStock('dwarves', k);
    assert.equal(stock.length, shop.sells.length, `${k} stocks everything it lists`);
    for (const x of stock) assert.ok(ITEMS[x.id] && x.price > 0, x.id);
  }
  assert.ok(TR.citySellPrice('dwarves', 'wolf_pelt', 'market') > 0, 'the market takes anything');
  assert.equal(TR.citySellPrice('dwarves', 'wolf_pelt', 'smith'), 0, 'the smith does not buy pelts');
  assert.ok(TR.CITIES.dwarves.special.includes('tunnels'));
});

test('the map picture covers the city', () => {
  const img = feoMapImage(plan);
  assert.equal(img.length, FEO.X * FEO.Z * 4);
  const at = (x, z) => [...img.slice((z * FEO.X + x) * 4, (z * FEO.X + x) * 4 + 3)];
  assert.notDeepEqual(at(RIFT.x, 20), at(RIFT.x, BRIDGE.z), 'the bridge shows over the rift');
  assert.notDeepEqual(at(CAVE.cx, CAVE.cz), at(220, 5), 'the cavern is not painted like the rock');
});

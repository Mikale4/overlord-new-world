// What you own shows in the world: your stalls and shopfront with your goods on them, and the rooms you build
// under your guild house, which you can walk down into and which your guild's people work in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { B, BLOCKS } from '../js/data/blocks.js';
import { World } from '../js/world/world.js';
import { BASE_HOUSES, ROOM_ORDER, displayOf } from '../js/world/structures.js';
import { findPath } from '../js/game/physics.js';
import { PROPERTIES } from '../js/game/dialogue.js';
import { PREMISES } from '../js/rpg/careers.js';
import { ORDER } from '../js/rpg/guildbase.js';
import * as OWN from '../js/rpg/owned.js';
import { scheduleFor, resolveAnchor } from '../js/sim/npcs.js';

const shop = (stock) => ({ stock, markup: 0.15, till: 0, clerk: null, rep: 20, since: 0, paidUntil: 1e12, sold: 0, earned: 0 });
const save = (o = {}) => ({ flags: {}, biz: { licence: null, shops: {}, wagons: [], log: [] }, guild: null, house: null, npcs: {}, made: {}, companions: {}, ...o });
const blocksOf = (w, kind) => { const out = []; for (const [k, v] of w.gen.plan.interact) if (v.type === kind || v.shop === kind) out.push(k.split(',').map(Number)); return out; };

test('a shop shows the kinds of goods it holds, most stocked first, and more of them as the shelves fill', () => {
  assert.equal(OWN.displayCode(shop([])), '0');
  assert.equal(OWN.displayCode(shop([{ id: 'potion_minor', n: 3 }])), 'p1');
  const c = OWN.displayCode(shop([{ id: 'dagger_iron', n: 2 }, { id: 'potion_minor', n: 12 }, { id: 'leather_armor', n: 4 }, { id: 'tome_sleep', n: 1 }]));
  assert.equal(c, 'pawm4', 'potions, then armour, weapons and books; 19 items fill four places');
  assert.deepEqual(displayOf(c), { cats: ['p', 'a', 'w', 'm'], n: 4 });
  assert.equal(OWN.displayCode(shop([{ id: 'iron_ore', n: 500 }])), 'o9', 'nine places at most');
});

test('the world flags follow the save: shops by premises, the guild base and each room', () => {
  const S = save();
  const f0 = OWN.ownedFlags(S);
  for (const pid of Object.keys(PREMISES)) assert.equal(f0['shop.' + pid], 0);
  assert.equal(f0['guild.base'], 0);
  S.biz.shops.er_stall = shop([{ id: 'potion_minor', n: 6 }]);
  S.house = 'er_forsale_a';
  S.guild = { name: 'G', base: 'er_forsale_a', members: [], rooms: { barracks: 1, vault: 1 } };
  let f = OWN.ownedFlags(S);
  assert.equal(f['shop.er_stall'], 'p1');
  assert.equal(f['guild.base'], 'er_forsale_a');
  assert.equal(f['guild.room.barracks'], 2); assert.equal(f['guild.room.vault'], 2); assert.equal(f['guild.room.yard'], 0);
  S.guild.unpaid = true;
  assert.equal(OWN.ownedFlags(S)['guild.room.barracks'], 1, 'unstaffed rooms stand dark');
  S.house = 'er_forsale_b';
  f = OWN.ownedFlags(S);
  assert.equal(f['guild.base'], 0, 'sell the base and the rooms go with it');
  assert.equal(f['guild.room.barracks'], 0);
  assert.deepEqual([...ROOM_ORDER].sort(), [...ORDER].sort(), 'every room of the base has a chamber');
  for (const id of Object.keys(PROPERTIES)) assert.ok(BASE_HOUSES.includes(id), id + ' can be a guild base');
});

test('premises are bare and to let until they are yours, then a counter and your goods', () => {
  const flags = {};
  const W = new World(flags);
  for (const pid of Object.keys(PREMISES)) {
    const counters = blocksOf(W, pid).filter(([x, y, z]) => W.gen.plan.interact.get(`${x},${y},${z}`).type === 'counter');
    assert.ok(counters.length >= 1, pid + ' has a counter place');
    assert.ok(counters.every(([x, y, z]) => W.getBlock(x, y, z) !== B.COUNTER), pid + ' has no counter while it is not yours');
  }
  const stall = blocksOf(W, 'er_stall').find(([x, y, z]) => W.gen.plan.interact.get(`${x},${y},${z}`).premises);
  assert.equal(W.getBlock(...stall), B.SIGN, 'a to-let sign where the counter will stand');
  for (const pid of Object.keys(PREMISES)) flags['shop.' + pid] = 'pwa5';
  const W2 = new World(flags);
  for (const pid of Object.keys(PREMISES)) {
    const counters = blocksOf(W2, pid).filter(([x, y, z]) => W2.gen.plan.interact.get(`${x},${y},${z}`).type === 'counter');
    assert.ok(counters.every(([x, y, z]) => W2.getBlock(x, y, z) === B.COUNTER), pid + ' has its counter');
  }
  // the goods: somewhere near each counter, a shelf, a rack and an armour stand
  for (const pid of Object.keys(PREMISES)) {
    const [cx, cy, cz] = blocksOf(W2, pid)[0], seen = new Set();
    for (let x = cx - 8; x <= cx + 8; x++) for (let z = cz - 8; z <= cz + 8; z++) for (let y = cy; y <= cy + 1; y++) seen.add(W2.getBlock(x, y, z));
    assert.ok(seen.has(B.SHELF), pid + ' shows potions on a shelf');
    if (pid !== 'carne_corner') assert.ok(seen.has(B.RACK) && seen.has(B.ARMORSTAND), pid + ' shows weapons and armour');
  }
});

test('the guild undercroft: a stair down from the house, a chamber for each room you have built', () => {
  const flags = { 'guild.base': 'er_forsale_a', 'guild.room.barracks': 2, 'guild.room.workshop': 2, 'guild.room.vault': 1 };
  const W = new World(flags);
  const m = W.gen.plan.buildings.er_forsale_a, U = m.undercroft;
  // you can walk from the floor of the house down to the corridor, and from it into a built room
  const down = findPath(W, U.stairTop.x, U.stairTop.y, U.stairTop.z, U.landing.x, U.landing.y, U.landing.z, 6000);
  assert.ok(down && down.complete, 'the stair is walkable');
  const up = findPath(W, U.landing.x, U.landing.y, U.landing.z, U.stairTop.x, U.stairTop.y, U.stairTop.z, 6000);
  assert.ok(up && up.complete, 'and back up');
  const wk = m.gr_workshop;
  assert.ok(findPath(W, U.landing.x, U.landing.y, U.landing.z, wk.x, wk.y, wk.z, 6000)?.complete, 'into the workshops');
  assert.ok(!findPath(W, U.landing.x, U.landing.y, U.landing.z, m.gr_office.x, m.gr_office.y, m.gr_office.z, 6000)?.complete, 'not into the office you have not built');
  // what is in them
  const kinds = (id) => { const out = new Set(); for (const [k, v] of W.gen.plan.interact) if (v.building === 'er_forsale_a') { const [x, y, z] = k.split(',').map(Number); out.add(BLOCKS[W.getBlock(x, y, z)].key); } return out; };
  const k = kinds();
  for (const b of ['BED', 'FORGE', 'ANVIL', 'ALCHEMY', 'KITCHEN', 'STRONGBOX']) assert.ok(k.has(b), 'built rooms hold a ' + b);
  assert.ok(!k.has('DESK'), 'the office is not built');
  // the unstaffed vault is dark: furnished, but no lantern, and a sign at its arch says why
  let lamps = 0; const v = m.gr_vault;
  for (let x = v.x - 6; x <= v.x + 6; x++) for (let z = v.z - 6; z <= v.z + 6; z++) for (let y = v.y; y <= v.y + 3; y++) if (W.getBlock(x, y, z) === B.LANTERN) lamps++;
  assert.equal(lamps, 0);
  const signs = [...W.gen.plan.interact].filter(([, i]) => i.room && i.building === undefined).map(([key, i]) => [i.room, W.getBlock(...key.split(',').map(Number))]);
  assert.deepEqual(signs.filter(([, b]) => b === B.SIGN).map(([r]) => r).sort(), ['infirmary', 'office', 'vault', 'yard'], 'signs at the bricked-up rooms and the unstaffed vault');
  // and none of it while this house is not the guild's base
  const W0 = new World({});
  assert.notEqual(W0.getBlock(U.landing.x, U.landing.y, U.landing.z), 0, 'solid ground under a house that is not a base');
});

test('every house that can be a base has a walkable stair down to its rooms', () => {
  for (const id of BASE_HOUSES) {
    const flags = { 'guild.base': id }; for (const r of ROOM_ORDER) flags['guild.room.' + r] = 2;
    const W = new World(flags), m = W.gen.plan.buildings[id], U = m.undercroft;
    assert.ok(findPath(W, U.stairTop.x, U.stairTop.y, U.stairTop.z, U.landing.x, U.landing.y, U.landing.z, 6000)?.complete, id + ': down');
    for (const r of ROOM_ORDER) assert.ok(findPath(W, U.landing.x, U.landing.y, U.landing.z, m['gr_' + r].x, m['gr_' + r].y, m['gr_' + r].z, 6000)?.complete, id + ': into the ' + r);
    assert.ok(W.standable(U.stairTop.x, U.stairTop.y, U.stairTop.z), id + ': the top step is the house floor');
  }
});

test('guild members work in the room for their job and sleep in the barracks', () => {
  const W = new World({});
  const plan = W.gen.plan;
  const S = save({ house: 'er_forsale_a', guild: { name: 'G', base: 'er_forsale_a', members: ['made_a', 'made_b', 'made_c'], rooms: { workshop: 1, barracks: 1, yard: 1 } } });
  for (const id of S.guild.members) S.npcs[id] = { id, sched: 'guild', home: 'er_forsale_a', bed: 0, place: 'erantel' };
  S.made = { made_a: { job: 'smith' }, made_b: { job: 'healer' }, made_c: { job: null } };
  OWN.assignRooms(S);
  assert.equal(S.npcs.made_a.work, 'er_forsale_a:gr_workshop');
  assert.equal(S.npcs.made_b.work, null, 'no infirmary yet');
  assert.equal(S.npcs.made_c.work, 'er_forsale_a:gr_yard', 'no job: training');
  const n = S.npcs.made_a;
  assert.deepEqual(scheduleFor(n, 10, 3), { act: 'work', anchor: 'work' });
  assert.deepEqual(resolveAnchor(plan, n, 'work'), plan.buildings.er_forsale_a.gr_workshop);
  assert.deepEqual(resolveAnchor(plan, n, 'bed'), plan.buildings.er_forsale_a[n.bunk], 'a bunk');
  assert.deepEqual(scheduleFor(n, 20, 3), { act: 'home', anchor: 'home' }, 'evenings upstairs');
  S.house = null; OWN.assignRooms(S);
  assert.equal(n.work, null); assert.equal(n.bunk, null);
});

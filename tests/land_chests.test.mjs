// The chests left about in the lands beyond the borderlands (data/landchests.js; world/world.js setChests): each stands
// on whole ground with a free lid, in every state of its land; you can walk to it from where you come in, and stand
// beside it on three sides; it is nobody's (not in or against a house that would make opening it a theft); facing it you
// are offered to open it, and it holds what it should, once; Locate Object, the item window and the Journal know of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { LongRoadGenerator, roadConf, toUV, roadV } = await import('../js/world/longroad.js');
const { TTGenerator, TT_PLACES } = await import('../js/world/thistlewick.js');
const { TTPlace } = await import('../js/tt/walk.js');
const { WORLD_CHESTS } = await import('../js/data/treasure.js');
const { LAND_CHESTS, LAND_CHEST_LIST, LAND_IN, WILD_MORE, landChestKey } = await import('../js/data/landchests.js');
const { ITEMS } = await import('../js/data/items.js');
const { BLOCKS, B } = await import('../js/data/blocks.js');
const { completion } = await import('../js/game/completion.js');
const { gearSources } = await import('../js/ui/ui.js');

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const worldOf = (land, flags = {}) => new World(flags, land.startsWith('road_') ? new LongRoadGenerator(land.slice(5), flags) : land.startsWith('tt_') ? new TTGenerator(land.slice(3), flags) : cityGenerator(land, flags));
const STATES = { capital: [{ 'capital.fire': 1 }, { 'capital.fire': 1, 'capital.rebuilt': 1 }], road_capital: [{ 'erantel.sorcerer': 1 }, { 'kingdom.fallen': 1, 'erantel.sorcerer': 1 }], holy_north: [{ 'holy.war': 1 }, { 'holy.united': 1 }] };
const WALKED = Object.keys(LAND_CHESTS).filter((l) => !l.startsWith('tt_'));

test('every land you can walk has its own, and each is told apart', () => {
  for (const land of ['arwintar', 'capital', 'theocracy', 'argland', 'dwarves', 'holy', 'holy_north', 'tt_town', 'tt_farm', 'tt_academy', ...['capital', 'holy', 'arwintar', 'argland', 'theocracy', 'dwarves'].map((r) => 'road_' + r)]) assert.ok(LAND_CHESTS[land].length >= 3, land);
  assert.ok(WILD_MORE.length >= 20 && WILD_MORE.every((c) => WORLD_CHESTS.includes(c)), 'and more of them in the borderlands');
  const all = [...WORLD_CHESTS, ...LAND_CHEST_LIST];
  assert.equal(new Set(all.map((c) => c.id)).size, all.length, 'ids');
  assert.equal(new Set(LAND_CHEST_LIST.map(landChestKey)).size, LAND_CHEST_LIST.length, 'no two kept in the save under one name');
  for (const c of all) { assert.ok(c.always.length && c.label, c.id); for (const i of c.always) assert.ok(ITEMS[i] && !ITEMS[i].only, `${c.id}: ${i}`); }
  for (const c of LAND_CHEST_LIST) { assert.ok(LAND_IN[c.land], c.land); assert.ok(!c.always.some((i) => ITEMS[i].worldItem || (ITEMS[i].canon && !['book', 'scroll'].includes(ITEMS[i].type)) || ['legend', 'world'].includes(ITEMS[i].rarity)), `${c.id}: nothing one of a kind`); }
});

test('each stands on whole ground, its lid free, on nobody\'s plot, whatever has happened to the land', () => {
  for (const land of WALKED) for (const flags of [{}, ...(STATES[land] || [])]) {
    const w = worldOf(land, flags);
    for (const c of LAND_CHESTS[land]) {
      const at = `${land} ${JSON.stringify(flags)} ${c.id}`;
      assert.equal(w.getBlock(c.x, c.y, c.z), B.CHEST, at);
      assert.ok(BLOCKS[w.getBlock(c.x, c.y - 1, c.z)]?.solid && w.fill(c.x, c.y - 1, c.z) === 1, `${at}: on whole ground`);
      assert.ok(!BLOCKS[w.getBlock(c.x, c.y + 1, c.z)]?.solid, `${at}: nothing on its lid`);
      assert.equal(w.plan.interact.get(`${c.x},${c.y},${c.z}`)?.loot, 'tc_' + c.id, at);
      assert.equal(Game.prototype.buildingAt.call({ world: w }, c.x, c.z), null, `${at}: nobody's`);
    }
  }
});

test('you can walk to every one from where you come in, and stand beside it on three sides', () => {
  for (const land of WALKED) {
    const w = worldOf(land), m = land.startsWith('road_') ? w.plan.meta.road.near : (w.plan.meta[land] || Object.values(w.plan.meta)[0]).arrival;
    const S = (x, y, z) => w.isSolid(x, y, z), K = (x, y, z) => (x * 1024 + z) * 128 + y;
    const st = [Math.floor(m.x), Math.floor(m.y), Math.floor(m.z)], seen = new Set([K(...st)]), q = [st];
    while (q.length) {
      const [x, y, z] = q.pop();
      for (const [dx, dz] of SIDES) {
        const nx = x + dx, nz = z + dz;
        if (nx < 1 || nz < 1 || nx > w.X - 2 || nz > w.Z - 2) continue;
        let ny = y;
        if (!S(nx, y, nz) && !S(nx, y + 1, nz)) { while (ny > 1 && !S(nx, ny - 1, nz) && !w.isWater(nx, ny, nz)) ny--; if (y - ny > 3 || w.isWater(nx, ny, nz)) continue; }
        else if (S(nx, y, nz) && !S(nx, y + 1, nz) && !S(nx, y + 2, nz) && !S(x, y + 2, z)) ny = y + 1;
        else continue;
        if (!seen.has(K(nx, ny, nz))) { seen.add(K(nx, ny, nz)); q.push([nx, ny, nz]); }
      }
    }
    for (const c of LAND_CHESTS[land]) {
      const sides = SIDES.filter(([dx, dz]) => seen.has(K(c.x + dx, c.y, c.z + dz)) || seen.has(K(c.x + dx, c.y + 1, c.z + dz))).length;
      assert.ok(sides >= 3, `${land} ${c.id}: ${sides} sides`);
    }
    if (land.startsWith('road_')) { // off the road itself, where the wagons go
      const C = roadConf(land.slice(5), {});
      for (const c of LAND_CHESTS[land]) { const { u, v } = toUV(C, c.x, c.z); assert.ok(Math.abs(v - roadV(C, u)) > 6, `${c.id} is not on the road`); }
    }
  }
  // Trap Trick's places are walked as her own game has it (js/tt/walk.js)
  for (const land of ['tt_town', 'tt_farm', 'tt_academy', 'tt_garden']) {
    const name = land.slice(3), P = new TTPlace(name, JSON.parse(fs.readFileSync(new URL(`../assets/tt/${name}.json`, import.meta.url))).data, []), [ox, oz] = TT_PLACES[name].O;
    const free = (x, z) => { const r = P.collide({ x, y: 0, z }, 0.3), y = P.groundY(x, 0, z); return Math.hypot(r.x - x, r.z - z) < 0.02 && Math.abs(y) < 0.15; };
    const [sx, sz] = Object.values(TT_PLACES[name].arrive)[0], K = (i, j) => (i + 500) * 4096 + j + 500, st = [Math.round(sx * 2), Math.round(sz * 2)], seen = new Set([K(...st)]), q = [st];
    while (q.length) { const [i, j] = q.pop(); for (const [a, b] of SIDES) { const x = (i + a) / 2, z = (j + b) / 2; if (Math.abs(x) > 80 || Math.abs(z) > 80 || seen.has(K(i + a, j + b)) || !free(x, z)) continue; seen.add(K(i + a, j + b)); q.push([i + a, j + b]); } }
    for (const c of LAND_CHESTS[land]) {
      const x = c.x - ox + 0.5, z = c.z - oz + 0.5;
      assert.ok(SIDES.filter(([a, b]) => seen.has(K(Math.round((x + a) * 2), Math.round((z + b) * 2)))).length >= 3, `${land} ${c.id}`);
    }
  }
});

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({}); g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.said = [];
  g.ui = new Proxy({ toast: (t) => g.said.push(t), modalOpen: () => false, openChest: (c, o) => { g.opened = [c, o]; }, openLock: (c, o) => { g.opened = [c, o]; } }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {}, nearestTalkable: () => null };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} }; g.simAcc = 0; g.refreshPlayerModel = () => {}; g.sfx = () => {};
  g.newGame({ name: 'Mihe', sex: 'f', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  return g;
}

test('facing one you are offered to open it, and it holds what it should: once', () => {
  const g = makeGame(), P = g.player, S = g.S;
  for (const [land, list] of Object.entries(LAND_CHESTS)) {
    g.world = worldOf(land);
    const region = land.startsWith('road_') ? 'road' : land;
    g.city = { region, gen: g.world.gen, ...(land.startsWith('road_') ? { road: true } : {}), ...(land.startsWith('tt_') ? { tt: true } : {}) };
    g.tt = land.startsWith('tt_') ? { lookAhead: () => null } : null;
    for (const c of list) {
      let t = null;
      for (const [dx, dz] of SIDES) {
        if (g.world.isSolid(c.x + dx, c.y, c.z + dz) || g.world.isSolid(c.x + dx, c.y + 1, c.z + dz)) continue;
        Object.assign(P.body.pos, { x: c.x + dx + 0.5, y: c.y, z: c.z + dz + 0.5 }); P.yaw = Math.atan2(-dx, -dz);
        t = g.lookTarget();
        assert.equal(t?.label, `Open chest: ${c.label}`, `${c.id} from ${dx},${dz}`);
      }
      g.opened = null; g.openChest(t.block, t.block.info);
      const [ch, o] = g.opened;
      assert.deepEqual(ch.items.map((i) => i.id), c.always, c.id);
      assert.ok(ch.coin >= c.coin[0] && ch.coin <= c.coin[1], `${c.id}: ${ch.coin}`);
      assert.equal(ch.lock || 0, c.lock || 0, c.id);
      assert.ok(!o.owned && !o.mine, `${c.id}: nobody's`);
      assert.equal(S.chests[landChestKey(c)], ch, `${c.id}: kept under ${landChestKey(c)}`);
      ch.items = []; ch.coin = 0; g.openChest(t.block, t.block.info);
      assert.equal(g.opened[0].items.length, 0, `${c.id}: not twice`);
    }
  }
  // a world started over from Day 1 fills them again
  assert.equal(Object.keys(g.freshChests(S.chests)).filter((k) => LAND_CHEST_LIST.some((c) => landChestKey(c) === k)).length, 0);
});

test('the Journal counts them, and the item window says where they are', () => {
  const g = makeGame(), S = g.S, part = () => completion(S, { plan: g.world.plan }).parts.find((p) => p.id === 'chests');
  const c = LAND_CHESTS.arwintar[0], item = () => part().items.find((i) => i.id === landChestKey(c));
  assert.ok(item() && !item().done && /Arwintar/.test(item().name));
  (S.chests ||= {})[landChestKey(c)] = { items: [], coin: 0 };
  assert.ok(item().done);
  assert.ok(!part().items.some((i) => /Wonder Garden/.test(i.name)), 'not one only Trap Trick can take you to');
  S.flags['kingdom.fallen'] = 1;
  assert.ok(part().items.filter((i) => /Re-Estize/.test(i.name)).every((i) => i.missed), 'gone with the Kingdom');
  const src = gearSources('dragontooth_halberd').find(([k]) => k === 'Found in')?.[1] || '';
  assert.match(src, /Scale-marked chest, in the Council City \(locked\)/);
});

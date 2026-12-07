// The chests left in the wild (data/treasure.js WORLD_CHESTS; world/geo.js restY; world/structures.js treasurePlan):
// each stands on the ground as it is drawn round about, not sunk a block into it, and standing beside one on that
// ground, facing it, you are offered to open it (game/game.js lookTarget), the low tops of ground counted (you can
// stand up to three quarters of a block above the block it is in). A save from when one was sunk keeps what you did
// to it (S.chests, moved to where it stands now).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { heightAt, restY } = await import('../js/world/geo.js');
const { WORLD_CHESTS } = await import('../js/data/treasure.js');
const { BLOCKS, B } = await import('../js/data/blocks.js');

const world = new World({});
// where your feet are, standing on the column at (x, z) near height y (a low top of ground counts its height)
const feet = (x, z, y) => { for (let k = y + 4; k > y - 5; k--) { const b = world.getBlock(x, k, z); if (b && BLOCKS[b]?.solid) return k + world.fill(x, k, z); } return NaN; };
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

test('every chest in the wild stands on the ground: not sunk a block into it, nor up on a step', () => {
  for (const c of WORLD_CHESTS) {
    const y = restY(c.x, c.z);
    assert.equal(world.getBlock(c.x, y, c.z), B.CHEST, c.id);
    assert.ok(BLOCKS[world.getBlock(c.x, y - 1, c.z)]?.solid && world.fill(c.x, y - 1, c.z) === 1, `${c.id}: on solid ground, whole under it`);
    assert.ok(!BLOCKS[world.getBlock(c.x, y + 1, c.z)]?.solid, `${c.id}: nothing on its lid`);
    for (const [dx, dz] of SIDES) {
      const f = feet(c.x + dx, c.z + dz, y);
      if (c.id === 'tob_heartwood' && f - y > 2) continue; // the old oak's trunk beside it
      assert.ok(f - y > -1 && f - y < 1, `${c.id}: the ground beside it is ${(f - y).toFixed(2)} from its foot`);
    }
  }
  const E = WORLD_CHESTS.find((c) => c.id === 'east_hills');
  assert.equal(restY(E.x, E.z), Math.floor(heightAt(E.x, E.z)) + 2, 'the Smuggler\'s chest is up out of the hole it was in');
});

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {}, nearestTalkable: () => null };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mihe', sex: 'f', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  return g;
}

test('standing beside one, facing it, you are offered to open it: from every side, at every chest', () => {
  const g = makeGame(), P = g.player;
  for (const c of WORLD_CHESTS) {
    const y = restY(c.x, c.z);
    let sides = 0;
    for (const [dx, dz] of SIDES) {
      const x = c.x + dx + 0.5, z = c.z + dz + 0.5, f = feet(c.x + dx, c.z + dz, y);
      if (!(Math.abs(f - y) < 1)) continue;
      P.body.pos.x = x; P.body.pos.z = z; P.body.pos.y = f;
      P.yaw = Math.atan2(-dx, -dz); // (forward is sin(yaw), cos(yaw)): towards the chest
      const t = g.lookTarget();
      assert.equal(t?.block?.type, 'chest', `${c.id}, from ${dx},${dz} (feet ${(f - y).toFixed(2)} above its foot): ${t?.label}`);
      assert.match(t.label, new RegExp(`^Open chest: ${c.label}`));
      sides++;
    }
    assert.ok(sides >= 3, `${c.id}: reachable from ${sides} sides`);
  }
});

test('a save from when a chest was sunk keeps what you did to it', () => {
  const g = makeGame(), S = g.S;
  const E = WORLD_CHESTS.find((c) => c.id === 'east_hills');
  const old = `${E.x},${Math.floor(heightAt(E.x, E.z)) + 1},${E.z}`, now = `${E.x},${restY(E.x, E.z)},${E.z}`;
  assert.notEqual(old, now);
  S.chests = { [old]: { items: [], coin: 0 } }; // opened and emptied, under where it used to stand
  assert.ok(g.save('1'));
  assert.ok(g.load('1'));
  assert.ok(g.S.chests[now] && !g.S.chests[old], 'emptied where it stands now');
  assert.equal(g.S.chests[now].items.length, 0);
});

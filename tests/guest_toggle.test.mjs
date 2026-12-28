// The four guests at character creation: Rimuru, Frieren, Trap Trick and Rudeus each have a box on the Origin step,
// and each can be added to a save later from Settings (Game.enableRimuru / enableFrieren / enableTrapTrick / enableRudeus).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const world = new World({});

function makeGame(cfg = {}) {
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
  g.newGame({ name: 'Mihe', sex: 'f', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 }, look: {}, origin: 'road', ...cfg });
  g.mode = 'explore';
  return g;
}
const has = (S) => ['rimuru', 'frieren', 'trap_trick', 'rudeus', 'hellsing'].filter((id) => S.npcs[id]);

test('every box ticked (as the creation screen sends it): all five guests', () => {
  const g = makeGame({ rimuru: true, frieren: true, traptrick: true, rudeus: true, hellsing: true });
  assert.deepEqual(has(g.S), ['rimuru', 'frieren', 'trap_trick', 'rudeus', 'hellsing']);
});

test('every box cleared: none of them, and loading the save brings nobody back', () => {
  const g = makeGame({ rimuru: false, frieren: false, traptrick: false, rudeus: false, hellsing: false });
  assert.deepEqual(has(g.S), []);
  assert.equal(g.S.noGreyrat, true);
  g.loadState(g.S);
  assert.equal(g.S.npcs.rudeus, undefined, 'an unticked Rudeus stays out of that world');
  assert.equal(g.S.npcs.hellsing, undefined, 'and so does Hellsing');
});

test('Rudeus cleared, then added from Settings: he joins and stays on loading', () => {
  const g = makeGame({ rudeus: false });
  assert.equal(g.S.npcs.rudeus, undefined);
  g.enableRudeus();
  const n = g.S.npcs.rudeus;
  assert.ok(n?.traveler);
  assert.equal(n.lvl, 48);
  assert.equal(g.S.noGreyrat, undefined);
  g.enableRudeus();
  assert.equal(g.S.npcs.rudeus, n, 'adding him twice does nothing more');
  g.loadState(g.S);
  assert.equal(g.S.npcs.rudeus, n);
});

test('a save from before his box (no flag) still has Rudeus, as before', () => {
  const g = makeGame();
  assert.ok(g.S.npcs.rudeus);
  delete g.S.npcs.rudeus;
  g.loadState(g.S);
  assert.ok(g.S.npcs.rudeus, 'an older world without the flag gets him on loading, as it always did');
});

test('sorcerers join once, retain their builds and save both cosmetics independently', async () => {
  const {swapGuestOutfit}=await import('../js/sim/jujutsu.js');
  const {guestTo}=await import('../js/rpg/guests.js');
  const g=makeGame({gojo:true,sukuna:false});
  assert.ok(g.S.npcs.gojo);
  assert.equal(g.S.npcs.sukuna,undefined);
  g.enableSorcerer('sukuna');
  for(const id of ['gojo','sukuna']){
    const n=g.S.npcs[id], c=n.traveler;
    g.enableSorcerer(id);
    assert.equal(g.S.npcs[id],n);
    assert.equal(c.race,'human');
    assert.equal(c.classes[id==='gojo'?'gb_six_sorcerer':'gb_curse_sorcerer'],15);
    g.recruit(n,0,{forced:true}); // (one will not join the other for nothing: tests/pair.test.mjs)
    assert.equal(g.S.companions[id],c);
  }
  const {gojo,sukuna}=g.S.companions;
  const before=JSON.stringify(gojo);
  swapGuestOutfit(g.S,gojo);
  assert.equal(gojo.preset,'gojo_shinjuku');
  assert.equal(JSON.stringify({...gojo,preset:'gojo'}),before);
  assert.equal(sukuna.classes.ga_heian_incarnation,undefined);
  swapGuestOutfit(g.S,sukuna);
  assert.equal(g.S.npcs.sukuna.preset,'sukuna_battle');
  g.loadState(JSON.parse(JSON.stringify(g.S)));
  const saved=g.S.companions.sukuna;
  assert.equal(saved.preset,'sukuna_battle');
  swapGuestOutfit(g.S,saved);
  assert.equal(saved.preset,'sukuna');
  swapGuestOutfit(g.S,saved);
  guestTo(saved,71);
  swapGuestOutfit(g.S,saved);
  assert.equal(saved.preset,'sukuna_battle');
  assert.equal(saved.classes.ga_mahoraga,1);
  g.loadState(JSON.parse(JSON.stringify(g.S)));
  assert.equal(g.S.companions.gojo.preset,'gojo_shinjuku');
  swapGuestOutfit(g.S,g.S.companions.gojo);
  assert.equal(g.S.npcs.gojo.preset,'gojo');
});

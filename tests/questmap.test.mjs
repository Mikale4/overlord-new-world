// Active quests on the maps (sim/hunting.js, ui/minimap.js questTargets): every quest gets a numbered place to
// go, and hunting and gathering jobs point only where the spawn rules really put their quarry.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const H = await import('../js/sim/hunting.js');
const { questTargets, howFar, spreadMarker } = await import('../js/ui/minimap.js');
const { ENCOUNTERS } = await import('../js/data/monsters.js');
const { settlementAt, biomeAt, heightAt, BIOME, PLACES } = await import('../js/world/geo.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 745, y: 30, z: 700 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.player.body.pos.x = 745; g.player.body.pos.z = 700;
  return g;
}
const q = (kind, target, extra = {}) => ({ id: 'q' + Math.random(), kind, title: `${kind} job`, giver: 'guild', target, progress: 0, state: 'active', ...extra });

test('hunting grounds hold the quarry, away from settlements, as the spawner would', () => {
  for (const mons of [['wolf'], ['boar'], ['goblin', 'goblin_archer'], ['ogre'], ['bandit'], ['zombie', 'skeleton']]) {
    const cells = H.groundsFor({ mons });
    assert.ok(cells.length > 0, mons.join());
    for (const c of cells) {
      assert.ok(!settlementAt(c.x, c.z, H.SPAWN_CLEAR), `${mons} ground at ${c.x},${c.z} is too close to a settlement`);
      const key = H.regionKeyAt(c.x, c.z, c.night);
      assert.ok(ENCOUNTERS[key].some((e) => e[1].some((m) => mons.includes(m[0]))), `${mons} cannot spawn at ${c.x},${c.z} (${key})`);
    }
  }
  // goblins stray onto the plains one pack in twelve, but they live at the forest edge, and that is what is marked
  assert.ok(H.groundsFor({ mons: ['goblin'] }).every((c) => c.key.startsWith('forest')));
  // herbs grow in forest
  for (const c of H.groundsFor({ forage: 'forest' })) assert.equal(biomeAt(c.x, c.z, heightAt(c.x, c.z)), BIOME.FOREST);
});

test('every hunting and gathering job on the board has ground within a day\'s walk of E-Rantel', () => {
  const E = PLACES.erantel;
  for (const job of [q('kill', { monster: ['wolf'], n: 3 }), q('bring', { item: 'goblin_ear', n: 4 }), q('bring', { item: 'enfine_herb', n: 5 }), q('bring', { item: 'boar_hide', n: 3 }),
    q('kill', { monster: ['ogre'], n: 1 }), q('kill', { monster: ['bandit', 'bandit_archer'], n: 4 }), q('bring', { item: 'wolf_pelt', n: 4 })]) {
    const g = H.nearestGround(H.questQuarry(job), E.x, E.z);
    assert.ok(g && g.d < 450, `${job.target.monster || job.target.item}: ${g && Math.round(g.d)}`);
    assert.ok(g.area);
  }
  assert.equal(H.questQuarry(q('bring', { item: 'book_history', n: 1 })), null, 'a book is not hunted');
  assert.equal(H.bearing(0, 0, 0, -10), 'north');
  assert.equal(H.bearing(0, 0, 10, 10), 'south-east');
});

test('questTargets gives every active quest a number, a colour, a place and what to do there', () => {
  const g = makeGame(), S = g.S;
  S.quests = [
    q('kill', { monster: ['wolf'], n: 3 }, { title: 'Cull the wolves (3)' }),
    q('bring', { item: 'enfine_herb', n: 5 }, { title: 'Gather Enfine herbs (5)' }),
    q('deliver', { npc: 'carne_chief', item: 'supplies', n: 1 }, { title: 'Deliver supplies to Carne' }),
    q('clear', { loc: 'goblincamp' }, { title: 'Destroy the goblin camp' }),
    q('kill', { monster: ['boar'], n: 1 }, { title: 'Boar', progress: 1 }), // done: report
    q('abroad', { region: 'argland', item: 'sealed_report' }, { title: 'Carry word to the Council State' }),
  ];
  const t = questTargets(g);
  assert.deepEqual(t.map((x) => x.n), [1, 2, 3, 4, 5, 6]);
  assert.ok(new Set(t.slice(0, 5).map((x) => x.col)).size === 5, 'neighbouring quests have different colours');
  const [wolves, herbs, deliver, clear, report, abroad] = t;
  assert.match(wolves.what, /Wolves roam open country/);
  assert.ok(wolves.quarry && wolves.x != null && wolves.d < 200);
  assert.match(herbs.what, /Enfine Herb grows in the forest/);
  assert.match(deliver.what, /^Deliver to /);
  assert.ok(Math.hypot(deliver.x - PLACES.carne.x, deliver.z - PLACES.carne.z) < 60);
  assert.deepEqual([clear.x, clear.z], [PLACES.goblincamp.x, PLACES.goblincamp.z]);
  assert.match(report.what, /Report to the Adventurers' Guild/);
  const door = g.world.plan.buildings.er_guild.door;
  assert.deepEqual([report.x, report.z], [door.x, door.z]);
  // a land abroad: the road off the map that leads there, the East Road for the Council State
  assert.deepEqual([abroad.x, abroad.z], [PLACES.edge_e.x, PLACES.edge_e.z]);
  assert.match(abroad.what, /Take the East Road off the map to the Argland Council State, and deliver Sealed Report/);
  assert.match(howFar(clear), /^about \d+ paces (north|north-west|north-east|west|east)/);
});

// Quest markers that would sit on top of each other on the Map tab are moved apart (ui.js tab_map). Carne is at 235
// across the map, just left of its middle (256): the old spacing moved a marker right until it passed the middle and
// then back left, so a fourth marker at Carne bounced between two taken spots for ever and the map froze.
test('quest markers on one spot spread out, and the search always ends', () => {
  const carne = [PLACES.carne.x / 2, PLACES.carne.z / 2];
  for (const u of [1, 1.5, 3]) {
    const dots = [];
    for (let i = 0; i < 12; i++) {
      const [x, y] = spreadMarker(dots, carne[0], carne[1], u);
      assert.ok(x >= 9 * u && x <= 512 - 9 * u && y >= 9 * u && y <= 512 - 9 * u, 'on the map');
      assert.ok(dots.every(([dx, dy]) => Math.hypot(dx - x, dy - y) >= 13 * u), `marker ${i + 1} (u ${u}) covers no other`);
      assert.ok(Math.hypot(x - carne[0], y - carne[1]) <= 60 * u, `marker ${i + 1} stays by Carne`);
      dots.push([x, y]);
    }
    // the first is on Carne itself; the next ones side by side before any goes above or below
    assert.deepEqual(dots[0], carne);
    assert.equal(dots[1][1], carne[1]); assert.equal(dots[2][1], carne[1]);
  }
  // at the edge of the map (the road off it to a land abroad), still whole and inside it
  const [x, y] = spreadMarker([], -40, 600, 1);
  assert.deepEqual([x, y], [9, 503]);
  // a spot hemmed in on every side for five markers out gives up and draws on top, rather than searching for ever
  const full = [];
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) full.push([256 + i * 13, 256 + j * 13]);
  assert.deepEqual(spreadMarker(full, 256, 256, 1), [256, 256]);
});

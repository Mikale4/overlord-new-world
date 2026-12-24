// The north of the Holy Kingdom (world/roble.js), ridden to from Elmsport (game.js enterNorth): its map as the war
// changes it, its people by the story (sim/cityfolk.js buildNorthRoster, northSettle), the way there and back and
// a save in between, and its two battles (rpg/war.js STORY holy_wall, holy_camp; sim/director.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { OVERHAUL } from './when.mjs';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const { NorthGenerator, FIELDS, SPOT, WALL, GATE, BREACH, PRISON, northHeight } = await import('../js/world/roble.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { buildCityRoster, northSettle } = await import('../js/sim/cityfolk.js');
const { gridFromWorld, unitFromMonster } = await import('../js/rpg/combat.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { PRESETS } = await import('../js/render/models.js');
const { CONVOS } = await import('../js/data/convos.js');
const { EVENT_BY_ID, outcome } = await import('../js/sim/director.js');
const WAR = await import('../js/rpg/war.js');
const TR = await import('../js/rpg/travel.js');
const CH = await import('../js/rpg/character.js');
const { scheduleFor, resolveAnchor } = await import('../js/sim/npcs.js');

const at = (d, h = 0) => d * DAY + h * HOUR;
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = []; g.said = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  g.player.body.pos.x = 1000; g.player.body.pos.z = 20;
  return g;
}
const block = (w, x, y, z) => w.getBlock(x, y, z);
const solid = (w, x, y, z) => block(w, x, y, z) !== 0;

test('the map: the Wall stands with its gate open until the war, then breaks; the camps come and go with the story', () => {
  const states = [{}, { 'holy.war': 1 }, { 'holy.war': 1, 'holy.camp_freed': 1 }, { 'holy.war': 1, 'holy.freed': 1 }, { 'holy.war': 1, 'holy.freed': 1, 'holy.rebuilt': 1 }];
  const seen = states.map((f) => {
    const gen = new NorthGenerator(f), w = new World(f, gen);
    for (let cx = 0; cx < 7; cx++) for (let cz = 0; cz < 7; cz++) w.getChunk(cx, cz);
    const g0 = 24, mid = (BREACH.z0 + BREACH.z1) >> 1;
    return {
      gate: !solid(w, WALL.x0, g0 + 2, GATE.z) && !solid(w, WALL.x1, g0 + 2, GATE.z), // you can walk through it
      wallUp: solid(w, WALL.x0, g0 + WALL.h, 70), // a stretch away from the breach
      breach: !solid(w, WALL.x0 + 1, g0 + 3, mid), // broken low enough to climb through
      prison: solid(w, PRISON.x0, Math.floor(northHeight(PRISON.x0, PRISON.z0 + 7)) + 3, PRISON.z0 + 7),
      lib: gen.regionName(SPOT.hq.x, SPOT.hq.z),
      plan: Object.keys(w.plan.buildings).length,
    };
  });
  assert.ok(seen.every((s) => s.gate && s.wallUp), 'the gate open and the Wall up elsewhere, always');
  assert.deepEqual(seen.map((s) => s.breach), [false, true, true, false, false], 'broken by the war, shored up after it');
  assert.equal(seen[1].prison, true, 'the prison camp\'s palisade stands during the war');
  assert.equal(seen[2].prison, false, 'and is torn down once it is raided');
  assert.equal(seen[0].prison, false);
  assert.deepEqual(seen.map((s) => /liberation/.test(s.lib)), [false, true, true, true, false], 'the liberation army camps in the hills from the war until the north is rebuilt');
  assert.equal(seen[0].plan, 9, 'eight houses in Varrow and the barracks');
});

test('every fight up north is on open, level ground, and the arrival and the gate yard are standable', () => {
  for (const f of [{}, { 'holy.war': 1 }, { 'holy.war': 1, 'holy.freed': 1 }]) {
    const w = new World(f, new NorthGenerator(f));
    for (const [k, p] of Object.entries({ wall: FIELDS.wall, camp: FIELDS.camp, ...FIELDS.front })) {
      const y = w.surfaceY(p.x, p.z), G = gridFromWorld(w, p.x, p.z, y, 25, 19);
      let bl = 0, wa = 0; for (let i = 0; i < G.w * G.h; i++) { bl += G.blocked[i] ? 1 : 0; wa += G.water[i] ? 1 : 0; }
      assert.ok(bl <= 6 && wa === 0, `${k} in ${JSON.stringify(f)}: ${bl} blocked, ${wa} water`);
    }
    const a = SPOT.arrival;
    assert.ok(w.standable(a.x, w.surfaceY(a.x, a.z), a.z), 'the arrival');
    assert.ok(w.gen.exitAt(64, 220) && !w.gen.exitAt(64, 200), 'the road out is at the south edge');
  }
});

test('its people: Remedios, Gustav and Neia as the war has them; the garrison, Varrow and the camp by the story', () => {
  const plan = new NorthGenerator({}).plan;
  const R = buildCityRoster(plan, 'holy_north');
  for (const id of ['remedios', 'gustav', 'neia']) {
    assert.ok(R[id] && PRESETS[R[id].preset] && MONSTERS[id] && CONVOS[id], id);
    assert.equal(R[id].city, 'holy_north');
  }
  assert.ok(Object.values(R).filter((n) => n.north === 'village').length === 16);
  const S = { t: at(190), flags: {}, npcs: structuredClone(R) };
  const here = () => Object.values(S.npcs).filter((n) => n.alive && !n.away).map((n) => n.id);
  northSettle(S);
  let h = here();
  assert.ok(h.includes('rn_wallcap') && h.includes('rn_vil_0') && !h.includes('remedios') && !h.includes('rn_quarter') && !h.includes('neia'), 'before the war: the Wall and Varrow');
  // the Wall falls without you: its garrison is lost; Varrow is in the pens
  S.t = at(200); S.flags['holy.war'] = 1; northSettle(S); h = here();
  assert.ok(!S.npcs.rn_wallcap.alive && h.includes('remedios') && h.includes('gustav') && h.includes('rn_quarter') && !h.includes('neia'));
  assert.ok(S.npcs.rn_vil_0.prisoner && S.npcs.rn_vil_0.campAt.z < PRISON.z1, 'the people of Varrow kept in the prison camp');
  S.t = at(204); northSettle(S);
  assert.ok(S.npcs.remedios.away && !S.npcs.gustav.away, 'Remedios south with the envoys');
  // the camp raided without you: freed, though not all of them
  S.t = at(214); S.flags['holy.camp_freed'] = 1; northSettle(S);
  assert.ok(!S.npcs.rn_vil_0.prisoner && S.npcs.rn_vil_0.campAt.x < 72, 'in the liberation army\'s camp now');
  assert.equal(S.npcs.rn_vil_4.alive, false);
  S.t = at(220); S.flags['sorcerer.fallen'] = 1; northSettle(S);
  assert.ok(!S.npcs.neia.away, 'Neia in the camp after the Sorcerer King falls');
  S.t = at(230); S.flags['sorcerer.fallen'] = 0; S.flags['holy.freed'] = 1; northSettle(S); h = here();
  assert.ok(!h.includes('remedios') && h.includes('neia') && /justice/.test(S.npcs.neia.title));
  S.t = at(243); S.flags['holy.rebuilt'] = 1; northSettle(S); h = here();
  assert.ok(h.includes('rn_vil_0') && !h.includes('rn_quarter') && S.npcs.rn_vil_0.sched === 'farmer', 'home in Varrow, and the camp struck');
  // and if you held the Wall, its garrison lives, in the camp
  const S2 = { t: at(200), flags: { 'holy.war': 1, 'holy.wall_held': 1 }, npcs: structuredClone(R) };
  northSettle(S2);
  assert.ok(S2.npcs.rn_wallcap.alive && !S2.npcs.rn_wallcap.away && S2.npcs.rn_wallcap.campAt.x < 72 && !S2.npcs.rn_wallcap.venue);
  // everyone has somewhere to be at every hour, in every state
  for (const st of [S, S2]) for (const n of Object.values(st.npcs)) for (const hr of [3, 8, 13, 20]) {
    if (!n.alive || n.away) continue;
    const s = scheduleFor(n, hr, 200);
    const p = resolveAnchor(plan, n, s.anchor, 200);
    assert.ok(p && Number.isFinite(p.x) && p.x >= 0 && p.x < 224 && p.z >= 0 && p.z < 224, `${n.id} at ${hr}: ${s.anchor}`);
  }
});

test('ride north from Elmsport, save and load there, and ride back: the borderlands kept the whole time', () => {
  const g = makeGame();
  g.S.t = at(190);
  g.S.abroad = { region: 'holy', since: g.S.t, mode: 'coach', court: false };
  const t0 = g.S.t;
  assert.equal(g.enterNorth(), null);
  assert.equal(g.city.region, 'holy_north');
  assert.ok(g.S.abroad.north && g.S.t >= t0 + 2 * DAY - 1);
  assert.ok(g.S.npcs.rn_wallcap && g.S.npcs.remedios, 'its people, made on the first visit');
  assert.equal(g.S.pos.x, 1000, 'where you left the borderlands is kept');
  assert.match(g.enterNorth(), /Only from Elmsport/);
  // a save up north loads up north
  g.player.body.pos.x = 100; g.player.body.pos.z = 140;
  const S = JSON.parse(g.serialize());
  assert.equal(S.abroad.pos.x, 100);
  assert.ok(S.cityEdits.holy_north);
  const h = makeGame();
  h.loadState(S);
  assert.equal(h.city?.region, 'holy_north');
  assert.ok(Math.abs(h.player.body.pos.x - 100) < 1);
  // the road south
  const exit = g.city.gen.exitAt(64, 220);
  assert.ok(exit);
  g.leaveNorth();
  assert.ok(!g.S.abroad.north && g.S.abroad.region === 'holy');
  if (OVERHAUL) return assert.equal(g.city?.region, 'holy', 'Elmsport is walked now: at its gate');
  assert.equal(g.city, null);
  assert.equal(g.mode, 'abroad');
  assert.equal(g.player.body.pos.x, 1000);
});

test('the shop and the field hospital up north are real', () => {
  const stock = TR.cityStock('holy', 'quartermaster');
  assert.ok(stock.length >= 8 && stock.every((x) => x.price > 0));
  assert.ok(TR.TEMPLE_HEAL.holy.each > 0);
});

test('the Wall falls: fight in the gate yard (hold), and the garrison lives; not there, and the story goes on', () => {
  const g = makeGame();
  const def = WAR.fieldDef('holy_wall', g.S);
  assert.equal(def.objective, 'hold');
  const F = WAR.forces(def, 20, (mid, side, o) => unitFromMonster(mid, side, o));
  assert.ok(F.ally.length >= 6 && F.enemy.length >= 6 && F.waves.length === 3);
  // the demons are a late wave, Jaldabaoth himself never on the field
  assert.ok(!JSON.stringify(def).includes('jaldabaoth'));
  const ev = EVENT_BY_ID.holy_wall;
  assert.ok(ev.t < EVENT_BY_ID.holy_invasion.t && ev.map === 'holy_north');
  // nobody up north: the story as it is
  g.S.t = at(194, 20);
  g.advanceTime(at(195, 6) - g.S.t);
  assert.equal(outcome(g.S, 'holy_wall'), 'story');
  assert.ok(g.S.flags['holy.war'] && !g.S.flags['holy.wall_held']);
});

test('the raid on the prison camp: Remedios and Gustav beside you at their own levels, the camp broken either way', () => {
  const g = makeGame();
  const def = WAR.fieldDef('holy_camp', g.S);
  for (const P of [5, 60]) {
    const F = WAR.forces(def, P, (mid, side, o) => unitFromMonster(mid, side, o));
    const rem = F.ally.find((u) => u.mid === 'remedios' || u.name === 'Remedios Custodio');
    assert.ok(rem && rem.lvl === 31, `Remedios at 31 with a party of ${P}`);
    assert.ok(!F.ally.some((u) => /ainz|sorcerer/i.test(u.name || '')), 'the Sorcerer King is not here');
  }
  g.S.t = at(194);
  g.advanceTime(at(214, 2) - g.S.t);
  assert.equal(outcome(g.S, 'holy_camp'), 'story');
  assert.ok(g.S.flags['holy.camp_freed'] && !g.S.flags['holy.camp_you']);
  assert.ok(g.S.chronicle.some((c) => c.id === 'holy_camp' && /not all of them/.test(c.text)));
});

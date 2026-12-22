// The Kingdom's war as battles you can be in (the books, volume 14; sim/director.js caravan_attacked,
// border_crossing, enaeurl; game/scenes.js; rpg/war.js STORY caravan, crossing_watch, crossing_tomb): the caravan on
// the West Road, the night the dead cross the border before the day they named, and E-Naeurl, told.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const { outcome, EVENT_BY_ID } = await import('../js/sim/director.js');
const WAR = await import('../js/rpg/war.js');
const { unitFromMonster, gridFromWorld } = await import('../js/rpg/combat.js');
const { TURNS } = await import('../js/rpg/milestones.js');
const { PRESETS } = await import('../js/render/models.js');

const at = (d, h = 0) => d * DAY + h * HOUR;
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = [];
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
const until = (g, t) => g.advanceTime(Math.max(0, t - g.S.t));
// one world run up to the eve of it, copied for each way it can go
const base = makeGame();
until(base, at(233));
const SAVE = base.serialize();
const fromBase = () => { const g = makeGame(); g.loadState(JSON.parse(SAVE)); g.player.body.pos.x = 1000; g.player.body.pos.z = 20; return g; };

test('left alone, the war goes as the books have it: the caravan robbed, the border crossed early, E-Naeurl held', () => {
  const g = fromBase();
  until(g, at(245));
  for (const id of ['caravan_attacked', 'kingdom_war', 'border_crossing', 'enaeurl']) assert.equal(outcome(g.S, id), 'story', id);
  const ch = (id) => g.S.chronicle.find((c) => c.id === id)?.text || '';
  assert.match(ch('caravan_attacked'), /noble house/);
  assert.match(ch('kingdom_war'), /names the day/);
  assert.match(ch('border_crossing'), /before the day it named/);
  assert.match(ch('enaeurl'), /Azuth Aindra/);
  assert.ok(g.S.flags['kingdom.crossed'] && g.S.flags['enaeurl.held'] && !g.S.flags['caravan.saved']);
  assert.ok(EVENT_BY_ID.caravan_attacked.t < EVENT_BY_ID.kingdom_war.t && EVENT_BY_ID.kingdom_war.t < EVENT_BY_ID.border_crossing.t && EVENT_BY_ID.border_crossing.t < EVENT_BY_ID.royal_army.t);
});

test('saving the caravan, holding the road or marching with the dead changes what the chronicle says, not that the war comes', () => {
  for (const [flag, re] of [['caravan.saved', /drivers live/], ['border.watch_saved', /holds the West Road/], ['border.marched', /marches with it/]]) {
    const g = fromBase();
    g.S.flags[flag] = 1;
    until(g, at(240));
    const id = flag.startsWith('caravan') ? 'caravan_attacked' : 'border_crossing';
    assert.match(g.S.chronicle.find((c) => c.id === id).text, re, flag);
    assert.ok(g.S.flags['kingdom.war'] && g.S.flags['kingdom.crossed']);
    assert.ok(Object.values(TURNS).some((T) => T.flags?.includes(flag)), `${flag} is a turning point`);
  }
});

test('the three fights: who is on each side, on open ground, and no Sorcerer King or Cocytus on the field', () => {
  const g = makeGame();
  const w = new World({});
  for (const id of ['caravan', 'crossing_watch', 'crossing_tomb']) {
    const def = WAR.fieldDef(id, g.S);
    for (const P of [5, 40, 80]) {
      const F = WAR.forces(def, P, (mid, side, o) => unitFromMonster(mid, side, o));
      assert.ok(F.ally.length >= 5 && F.enemy.length >= 5, `${id} at ${P}`);
      const all = [...F.ally, ...F.enemy, ...F.waves.flatMap((x) => x.units)];
      assert.ok(!all.some((u) => /ainz|sorcerer king|cocytus/i.test(u.name || '') || /ainz|cocytus/.test(u.mid || '')), id);
      const dk = all.find((u) => u.mid === 'death_knight');
      if (dk) assert.equal(dk.lvl, 35, 'a Death Knight is a Death Knight');
    }
    const f = def.field, G = gridFromWorld(w, f.x, f.z, w.surfaceY(f.x, f.z), 25, 19);
    let bl = 0; for (let i = 0; i < G.w * G.h; i++) bl += G.blocked[i] ? 1 : 0;
    assert.ok(bl < 8, `${id}: ${bl} blocked`);
  }
  assert.equal(WAR.fieldDef('crossing_watch', g.S).objective, 'hold');
  assert.ok(WAR.forces(WAR.fieldDef('crossing_tomb', g.S), 30, (m, s, o) => unitFromMonster(m, s, o)).ally.some((u) => u.mid === 'death_knight'), 'marching with the dead');
});

test('the events are put to you near the road, or for the caravan as a guard of the guild, or for the crossing as the Tomb\'s', () => {
  const g = makeGame();
  const C = EVENT_BY_ID.caravan_attacked, B = EVENT_BY_ID.border_crossing;
  assert.ok(C.live && B.live && C.scene === 'caravan_attacked' && B.scene === 'border_crossing');
  assert.equal(C.involves(g), null);
  g.S.rank = 'iron';
  assert.match(C.involves(g), /guards/);
  assert.ok(!B.involves(g));
  g.S.naz = { ...(g.S.naz || {}), stance: 'servant' };
  assert.match(B.involves(g), /Tomb you serve/);
  // the staging builds, with people the models know
  for (const ev of [C, B]) {
    const def = ev.live(g, null);
    for (const b of def.beats) for (const [, preset] of b.put || []) assert.ok(preset === 'wagon' || preset.startsWith('prop_') || PRESETS[preset] || ['skeleton', 'death_knight'].includes(preset), `${ev.id}: ${preset}`);
  }
});

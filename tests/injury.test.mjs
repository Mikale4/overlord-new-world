// Battle wounds (Injured: max HP x0.8, accuracy -5). One eight-hour sleep mends them, and they are gone at the turn of
// the day in any case: yours, your companions', and those of the story who walk their own road. A practice bout or a
// challenge to Zenberu leaves nobody wounded (game/game.js daily, fullRest, wake, defeat; sim/roamers.js).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const CH = await import('../js/rpg/character.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  g.player.body.pos.x = 1000; g.player.body.pos.z = 20; // far from every event
  g.mode = 'explore';
  return g;
}
const until = (g, t) => g.advanceTime(Math.max(0, t - g.S.t));
const quiet = 20 * DAY; // nothing of the story for days

test('an injury lowers max HP by a fifth and accuracy by 5', () => {
  const g = makeGame(), P = g.S.player, whole = CH.derived(P);
  P.injured = 2;
  const hurt = CH.derived(P);
  assert.equal(hurt.maxHp, Math.round(whole.maxHp * 0.8));
  assert.equal(hurt.acc, whole.acc - 5);
});

test('eight hours of sleep mend a wound, and restore you to your whole max HP', () => {
  const g = makeGame(), P = g.S.player;
  until(g, quiet + 8 * HOUR); // 08:00: eight hours end at 16:00, before the day turns
  P.injured = 2; P.hp = 3;
  assert.equal(g.rest(8, true, 'bed'), true);
  assert.equal(P.injured, 0);
  assert.equal(P.hp, CH.derived(P).maxHp, 'full HP, the wound gone first');
});

test('six hours restore you but leave the wound until the day turns', () => {
  const g = makeGame(), P = g.S.player;
  until(g, quiet + 8 * HOUR);
  P.injured = 2; P.hp = 3;
  g.rest(6, true, 'bed');
  assert.ok(P.injured, 'still wounded after six hours');
  assert.equal(P.hp, CH.derived(P).maxHp, 'but rested to the wounded max');
  until(g, quiet + DAY + HOUR);
  assert.equal(P.injured, 0, 'gone at the turn of the day');
});

test('a wound is gone within the day: yours, your companions\', and a traveller\'s', () => {
  const g = makeGame(), S = g.S;
  until(g, quiet + 22 * HOUR);
  g.enableFrieren();
  const f = S.npcs.frieren.traveler;
  S.player.injured = 3;
  const c = CH.newCharacter({ name: 'Ally', race: 'human' });
  S.companions.ally = c; c.injured = 5;
  f.injured = 2;
  until(g, quiet + DAY + HOUR);
  assert.equal(S.player.injured, 0);
  assert.equal(c.injured, 0);
  assert.equal(f.injured, 0, 'Frieren, camping on her own road, mends too');
});

test('lying down to sleep in a co-op world for eight hours mends a wound; less does not', () => {
  const g = makeGame(), P = g.S.player;
  until(g, quiet + 7 * HOUR);
  P.injured = 2;
  assert.equal(g.doze(), null);
  until(g, quiet + 10 * HOUR);
  g.wake();
  assert.ok(P.injured, 'three hours are not enough');
  g.doze();
  until(g, quiet + 18 * HOUR);
  g.wake();
  assert.equal(P.injured, 0);
  assert.ok(g.toasts.some((t) => /mended your wounds/.test(t)));
});

test('a practice bout or Zenberu\'s challenge leaves nobody wounded; a real duel still does', () => {
  const g = makeGame(), P = g.S.player;
  for (const meta of [{ duel: true, spar: true, solo: true }, { duel: true, unhurt: true, solo: true }]) {
    P.injured = 0;
    g.defeat({ meta });
    assert.equal(P.injured, 0, JSON.stringify(meta));
    assert.ok(P.hp >= 1);
  }
  g.defeat({ meta: { duel: true, solo: true } });
  assert.ok(P.injured > 0, 'a felon\'s duel is no practice');
});

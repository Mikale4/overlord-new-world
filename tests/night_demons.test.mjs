// The night of the demons in the royal capital, before the wall of flame (sim/director.js eight_houses, hellfire,
// bluerose_raised; game/scenes.js s_eight_houses; game/riot.js): the raid on the eight houses, the house where
// Gagaran and Tia meet Entoma and then Jaldabaoth, and who stands on the line afterwards.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { World } = await import('../js/world/world.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { Scenes } = await import('../js/game/scenes.js');
const { CapitalRiot } = await import('../js/game/riot.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { TIMELINE, EVENT_BY_ID } = await import('../js/sim/director.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { PRESETS } = await import('../js/render/models.js');
const RT = await import('../js/rpg/riot.js');
const { DAY, HOUR } = await import('../js/sim/time.js');

const at = (d, h = 0) => d * DAY + h * HOUR;
const E = EVENT_BY_ID;
const capital = new World({}, cityGenerator('capital', {}));

function makeGame({ inCapital = false } = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = inCapital ? capital : new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 128.5, y: 25, z: 137.5 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false, openScene: (s) => { g.shown = s; }, closeScene: () => { g.shown = null; }, choice: (text, opts) => { g.asked = { text, opts }; } }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), comp: new Map(), packs: [], clear() { this.list = []; }, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {}, nearestTalkable: () => null, addPack() { return {}; },
    groundY: (x, z, y) => g.world.surfaceY?.(Math.floor(x), Math.floor(z), Math.floor(y ?? 25), 4, 8) ?? null, lerpYaw: (a, b) => b,
    makeEnt(kind, model, x, y, z, o = {}) { const e = { kind, model: model || { visible: true }, body: { pos: { x, y, z }, vel: { x: 0, y: 0, z: 0 }, onGround: true }, yaw: 0, state: 'idle', ...o }; this.list.push(e); return e; },
    remove(e) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); } };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.autosave = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  g.scenes = new Scenes(g);
  g.startBattle = (o) => { g.fought = o; g.mode = 'battle'; };
  g.mode = 'explore';
  if (inCapital) { g.world = capital; g.S.abroad = { region: 'capital' }; g.city = { region: 'capital', gen: { placeAt: () => 'capital', regionName: () => 'Re-Estize', flagged: () => [] } }; }
  return g;
}
const pick = (g, re) => {
  const o = g.shown?.opts.find((x) => re.test(x.label));
  assert.ok(o, `an option ${re} in "${g.shown?.title}": ${g.shown?.opts.map((x) => x.label).join(' / ')}`);
  o.fn();
};
// the raid's scene open in the street, as the director starts it at ten o'clock
function raidNight(g) {
  g.S.t = E.eight_houses.t;
  for (const id of ['brain_raid', 'six_arms']) g.S.arcsDone[id] = g.S.t;
  g.S.arcsDone.eight_houses = g.S.t;
  (g.S.eventPending ||= {}).eight_houses = g.S.t;
  assert.ok(g.scenes.start('eight_houses', E.eight_houses));
}

test('the night in order: the houses, Jaldabaoth at one of them, the two raised, then the wall of flame', () => {
  const h = E.eight_houses, f = E.hellfire, r = E.bluerose_raised;
  assert.ok(h && f && r);
  assert.ok(h.t > E.six_arms.t && h.after.includes('six_arms'), 'after Six Arms');
  assert.ok(f.t > h.t && f.after.includes('eight_houses'));
  assert.ok(r.t > f.t && r.after.includes('hellfire'));
  assert.ok(RT.RIOT.start > r.t, 'the wall goes up after Lakyus has raised them');
  assert.ok(RT.RIOT.start < E.capital_riot.t);
  assert.equal(h.abroad, 'capital');
  assert.ok(TIMELINE.includes(h) && TIMELINE.includes(f));
});

test('Entoma: a real enemy, with a body to draw and abilities that exist', () => {
  const m = MONSTERS.entoma;
  assert.ok(m && m.lvl === 51 && m.unique, 'her level is the Tomb\'s record of her');
  assert.ok(PRESETS[m.model], 'drawn as herself');
  for (const a of m.abilities) assert.ok(ABILITIES[a], a);
});

test('away from the capital: the story\'s night, and Lakyus raises them', () => {
  const g = makeGame();
  for (const ev of TIMELINE) (g.S.eventSkip ||= {})[ev.id] = 0;
  g.advanceTime(at(57, 23.4) - g.S.t);
  assert.ok(g.S.arcsDone.eight_houses != null && g.S.arcsDone.hellfire != null && g.S.arcsDone.bluerose_raised != null);
  assert.equal(g.S.outcomes.hellfire.how, 'story');
  assert.equal(g.S.flags['bluerose.raised'], 1);
  assert.ok(!g.S.flags['bluerose.saved']);
});

test('with Gagaran and Tia: Entoma, Evileye, then the Hellfire Wall, taken on yourself; nobody needs raising', () => {
  const g = makeGame({ inCapital: true }), S = g.S;
  raidNight(g);
  assert.equal(g.shown.title, 'Blue Rose, at a run');
  for (const o of g.shown.opts.filter((x) => x.fight)) assert.ok(o.threat, `${o.label} is sized up before you choose`);
  pick(g, /Gagaran and Tia/);
  // out in front of the house, facing its door
  const b = capital.plan.buildings.cap_house_57, P = g.player.body.pos;
  assert.ok(Math.hypot(P.x - b.door.x, P.z - b.door.z) < 5, 'at the house in the south lanes');
  assert.match(g.shown.text, /insect where her face should be/);
  pick(g, /^Fight$/);
  assert.ok(g.fought.enemies.some((u) => /Entoma/.test(u.name)), 'Entoma');
  assert.deepEqual(g.fought.allies.map((u) => u.npcRec?.id).sort(), ['evileye', 'gagaran', 'tia'], 'beside Gagaran, Tia and Evileye, as themselves');
  g.mode = 'explore';
  g.fought.onEnd({ state: 'victory' });
  assert.match(g.shown.text, /Hellfire Wall/);
  const hp0 = S.player.hp;
  pick(g, /Throw yourself/);
  assert.equal(S.flags['bluerose.saved'], 'shield');
  assert.ok(S.player.hp <= Math.max(1, Math.round(hp0 * 0.08)), 'it nearly kills you');
  assert.match(g.shown.text, /Interesting/);
  assert.ok(g.shown.opts.some((o) => /Stand with Evileye/.test(o.label) && o.threat), 'you can stand against him');
  pick(g, /Hold on/);
  assert.match(g.shown.text, /Momon/);
  assert.match(g.shown.text, /Gagaran sits down in the road/);
  pick(g, /Continue/);
  assert.equal(g.mode, 'explore');
  assert.equal(S.flags['houses.joined'], 'gagaran');
  // the rest of the night: nobody to raise
  g.advanceTime(at(57, 23.4) - S.t);
  assert.equal(S.outcomes.hellfire.how, 'saved');
  assert.equal(S.outcomes.bluerose_raised.how, 'saved');
  assert.ok(!S.flags['bluerose.raised']);
});

test('reaching for them and missing: they die, as in the story, and you saw it', () => {
  const g = makeGame({ inCapital: true }), S = g.S;
  raidNight(g);
  pick(g, /Gagaran and Tia/);
  pick(g, /^Fight$/);
  g.mode = 'explore';
  g.fought.onEnd({ state: 'defeat' });
  assert.match(g.shown.text, /Vermin Bane/, 'Evileye fights on when you fall');
  const rnd = Math.random; Math.random = () => 0.99;
  try { pick(g, /Pull them out/); } finally { Math.random = rnd; }
  assert.ok(!S.flags['bluerose.saved']);
  assert.equal(S.flags['hellfire.seen'], 1);
  assert.match(g.shown.text, /not moving/);
  pick(g, /Stand with Evileye/);
  assert.ok(g.fought.enemies.some((u) => /Jaldabaoth/.test(u.name)));
  assert.deepEqual(g.fought.allies.map((u) => u.npcRec?.id), ['evileye'], 'only Evileye is left standing');
  g.mode = 'explore';
  g.fought.onEnd({ state: 'defeat' });
  assert.match(g.shown.text, /Lakyus can bring them back/);
  pick(g, /Continue/);
  g.advanceTime(at(57, 23.4) - S.t);
  assert.equal(S.flags['bluerose.raised'], 1);
  assert.ok(S.chronicle.some((c) => /kills Gagaran and Tia/.test(c.text) && c.seen), 'you saw it happen');
});

test('with Lakyus and Tina: the guards, an empty strongroom, and the Crown\'s pay', () => {
  const g = makeGame({ inCapital: true }), S = g.S;
  raidNight(g);
  const coin = S.coin;
  pick(g, /Lakyus and Tina/);
  assert.deepEqual(g.fought.allies.map((u) => u.npcRec?.id), ['lakyus', 'tina']);
  g.mode = 'explore';
  g.fought.onEnd({ state: 'victory' });
  assert.match(g.shown.text, /strongroom is empty/);
  assert.equal(S.coin, coin + 150);
  pick(g, /Continue/);
  assert.equal(S.flags['houses.joined'], 'lakyus');
  g.advanceTime(at(57, 22.5) - S.t);
  assert.ok(S.chronicle.some((c) => /eight houses/.test(c.text) && c.seen));
});

test('on the line: Gagaran and Tia stand with Blue Rose if you saved them, and sit behind it if they were raised', () => {
  for (const [flag, want] of [['bluerose.saved', 'stand'], ['bluerose.raised', 'sit'], [null, 'none']]) {
    const g = makeGame({ inCapital: true }), S = g.S;
    if (flag) S.flags[flag] = 1;
    S.t = RT.RIOT.start + HOUR;
    const R = new CapitalRiot(g);
    RT.riot(S).started = RT.RIOT.start;
    R.build('fire');
    const L = capital.plan.meta.riot.line, a = R.actors.gagaran, b = R.actors.tia;
    if (want === 'none') { assert.ok(!a && !b, 'nobody told them to be there'); continue; }
    assert.ok(a && b, `${flag}: both there`);
    const spot = want === 'stand' ? L.gagaran : L.rest[0];
    assert.ok(Math.hypot(a.body.pos.x - spot.x - 0.5, a.body.pos.z - spot.z - 0.5) < 1, `${flag}: Gagaran where she should be`);
    assert.equal(a.state, want === 'sit' ? 'sit' : 'idle');
    assert.equal(a.kind2, want === 'sit' ? 'gagaran_raised' : 'gagaran');
    R.use(a);
    assert.match(g.shown.text, want === 'sit' ? /Died/ : /Thanks to you/);
  }
});

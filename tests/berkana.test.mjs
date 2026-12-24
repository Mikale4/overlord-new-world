// Feo Berkana taken back (sim/director.js feo_berkana; sim/live_events.js; game/scenes.js s_feo_berkana;
// game/berkana.js; world/berkana.js): the expedition leaves from Feo Jera's barricade, you may ask to go with it, and
// then you walk the dwarves' lost capital with the Sorcerer King, Aura and Shalltear: the quagoa's camp and Pe Riyuro,
// Hejinmal, the frost dragons' lord in the palace hall, and back again.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { World } = await import('../js/world/world.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { Scenes } = await import('../js/game/scenes.js');
const { Live } = await import('../js/game/live.js');
const { cityGenerator, CITY_GENERATORS } = await import('../js/world/cities.js');
const { TIMELINE, EVENT_BY_ID, outcome } = await import('../js/sim/director.js');
const { LIVE, INVOLVES } = await import('../js/sim/live_events.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { unitFromMonster } = await import('../js/rpg/combat.js');
const { presetModel } = await import('../js/render/models.js');
const NZ = await import('../js/rpg/nazarick.js');
const CH = await import('../js/rpg/character.js');
const BK = await import('../js/game/berkana.js');
const WB = await import('../js/world/berkana.js');
const { DAY, HOUR } = await import('../js/sim/time.js');

const at = (d, h = 0) => d * DAY + h * HOUR;
const EV = EVENT_BY_ID.feo_berkana;
const map = new World({}, cityGenerator('berkana', {}));
const standY = (w, q) => { w.getChunk(q.x >> 5, q.z >> 5); return w.surfaceY(q.x, q.z, 41, 4, 8); };

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 165.5, y: 41, z: 28.5 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false, openScene: (s) => { g.shown = s; }, closeScene: () => { g.shown = null; }, choice: (text, opts) => { g.asked = { text, opts }; } }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), comp: new Map(), packs: [], clear() { this.list = []; }, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {}, nearestTalkable: () => null,
    groundY: (x, z, y) => g.world.surfaceY?.(Math.floor(x), Math.floor(z), Math.floor(y ?? 41), 4, 8) ?? null, lerpYaw: (a, b) => b,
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
  g.spectateBout = (id, A, B, o) => { g.watched = o; g.mode = 'battle'; };
  for (const ev of TIMELINE) if (ev.id !== 'feo_berkana') (g.S.eventSkip ||= {})[ev.id] = 0;
  g.mode = 'explore';
  return g;
}
const until = (g, t) => g.advanceTime(Math.max(0, t - g.S.t));
// A game on the eve of the expedition. The 178 days before it are lived once, hour by hour, and each test gets a copy
// of the world they left (they take most of a minute, and this file used to live them again for every scene).
let eve = null;
function eveGame() {
  if (!eve) { const g = makeGame(); until(g, EV.t - 30); eve = structuredClone(g.S); }
  const g = makeGame();
  for (const k of Object.keys(g.S)) delete g.S[k];
  Object.assign(g.S, structuredClone(eve));
  return g;
}
const pick = (g, re) => {
  const o = g.shown?.opts.find((x) => re.test(x.label));
  assert.ok(o, `an option ${re} in "${g.shown?.title}": ${g.shown?.opts.map((x) => x.label).join(' / ')}`);
  o.fn();
};
const gondo = (g, aff = 0) => { g.S.npcs.gondo = { id: 'gondo', name: 'Gondo Firebeard', sex: 'm', race: 'dwarf', role: 'villager', preset: 'gondo', place: 'dwarves', city: 'dwarves', home: 'feo_inn', alive: true, met: true, aff, trust: 0, mem: [], lvl: 11 }; return g.S.npcs.gondo; };
// at the barricade as the expedition comes up the north road: its scene open
function barricade(g) {
  until(g, EV.t - 30);
  g.S.abroad = { region: 'dwarves' };
  g.city = { region: 'dwarves', gen: { placeAt: () => 'dwarves', regionName: () => 'Feo Jera', flagged: () => [] } };
  g.S.arcsDone.dwarf_visit = g.S.t;
  g.S.arcsDone.feo_berkana = g.S.t;
  (g.S.eventPending ||= {}).feo_berkana = g.S.t;
  assert.ok(g.scenes.start(EV.scene, EV));
}
// asked, and let go: in Feo Berkana with them
function inside(g) {
  g.setFlag('feojera.watched', 1); // you were at the garrison: let in
  barricade(g);
  pick(g, /Ask to go/);
  pick(g, /Go with them/);
  assert.ok(g.tomb?.berkana, 'in Feo Berkana');
  return g.tomb;
}
// time passing for everyone there, with you keeping close behind whoever you follow
function walk(g, follow, done, steps = 6000) {
  const v = g.tomb, P = g.player.body.pos;
  for (let i = 0; i < steps && !done(); i++) {
    if (g.mode !== 'explore') break;
    const e = v.find(follow);
    // two paces behind them (not ahead: in under the palace door before the dragon is warned off)
    if (e) { P.x = e.body.pos.x - Math.sin(e.yaw || 0) * 2; P.z = e.body.pos.z - Math.cos(e.yaw || 0) * 2; }
    for (const e of [...g.entities.list]) e.update?.(e, 0.1);
    if (done()) break;
    v.check();
  }
  assert.ok(done(), `got there (stage ${v.stage}, ${follow} at ${v.find(follow)?.body.pos.x.toFixed(1)},${v.find(follow)?.body.pos.z.toFixed(1)})`);
}

test('the map: a city of its own, every spot standable, every quarter named', () => {
  assert.equal(CITY_GENERATORS.berkana, WB.FeoBerkanaGenerator);
  const S = BK.SPOT;
  for (const [k, q] of Object.entries({ you: S.you, ainz: S.ainz, aura: S.aura, shalltear: S.shalltear, guide: S.guide, campAura: S.campAura, campShall: S.campShall, pe: S.peRiyuro, yields: S.peYields, hallAinz: S.hallAinz, hallGuide: S.hallGuide, hallHej: S.hallHej, lord: S.lord, hallYou: S.hallYou, door: S.hallDoor, c0: S.consorts[0], c1: S.consorts[1], c2: S.consorts[2] })) {
    const y = standY(map, q);
    assert.ok(y != null && y >= WB.BERK.base && y < WB.BERK.base + 4, `${k} at ${q.x},${q.z}: ${y}`);
  }
  assert.match(map.gen.regionName(96, 184), /road from Feo Jera/);
  assert.match(map.gen.regionName(96, 158), /great gate/);
  assert.match(map.gen.regionName(96, 104), /old square/);
  assert.match(map.gen.regionName(141, 102), /quagoa's camp/);
  assert.match(map.gen.regionName(96, 30), /hall of the royal palace/);
  assert.match(map.gen.regionName(64, 22), /books/);
  assert.ok(map.gen.underground(), 'under the mountains: no sky');
  // a roof of rock over all of it
  let roof = null; map.getChunk(96 >> 5, 104 >> 5);
  for (let y = 44; y < 120; y++) if (map.isSolid(96, y, 104)) { roof = y; break; }
  assert.ok(roof != null, 'the cavern has a roof');
});

test('the palace: walked into on foot, in under the great door from the avenue (and from the gate and the square)', async () => {
  const { findPath } = await import('../js/game/physics.js');
  const S = BK.SPOT, to = S.hallYou;
  for (let cx = 0; cx < 8; cx++) for (let cz = 0; cz < 8; cz++) map.getChunk(cx, cz);
  for (const [k, q] of Object.entries({ door: S.hallDoor, square: { x: 96, z: 104 }, gate: S.you })) {
    const p = findPath(map, q.x + 0.5, standY(map, q), q.z + 0.5, to.x + 0.5, standY(map, to), to.z + 0.5, 300000);
    const e = p?.[p.length - 1];
    assert.ok(p?.complete && Math.floor(e.x) === to.x && Math.floor(e.z) === to.z, `from the ${k}: got only to ${e && [e.x, e.y, e.z]}`);
  }
  // the facade itself is still a wall either side of the door
  assert.ok(map.isSolid(WB.HALL.x0 + 2, WB.BERK.base + 2, WB.HALL.z1) && map.isSolid(WB.HALL.x1 - 2, WB.BERK.base + 2, WB.HALL.z1));
  assert.ok(!map.isSolid(96, WB.BERK.base + 2, WB.HALL.z1) && !map.isSolid(96, WB.BERK.base + 2, WB.HALL.z1 + 1), 'the door and the way up to it are open');
});

test('the frost dragons, Pe Riyuro, and Frost Breath: records and models', () => {
  const L = MONSTERS.olasirdarc, C = MONSTERS.frost_dragon, H = MONSTERS.hejinmal, P = MONSTERS.pe_riyuro;
  assert.ok(L && C && H && P);
  assert.ok(L.lvl > C.lvl && C.lvl > H.lvl, 'the lord strongest, his son weakest');
  assert.ok(L.tags.includes('boss') && L.tags.includes('dragon'));
  for (const m of [L, C, H]) { assert.equal(m.model, 'frost_dragon'); assert.ok(m.abilities.includes('frost_breath')); }
  assert.deepEqual([L.look.variant, C.look.variant, H.look.variant], [0, 1, 2]);
  const fb = ABILITIES.frost_breath;
  assert.equal(fb.dtype, 'cold');
  assert.ok(fb.status.some((s) => s[0] === 'slow'));
  const u = unitFromMonster('olasirdarc', 'enemy');
  assert.ok(u.hp > unitFromMonster('hejinmal', 'enemy').hp);
  for (const v of [0, 1, 2]) {
    const m = presetModel('frost_dragon', { seed: 'test' + v, look: { variant: v } });
    assert.ok(m && m.userData.rig, `variant ${v} builds`);
  }
});

test('the event: put to you at the barricade in Feo Jera, after the Sorcerer King\'s visit', () => {
  assert.equal(EV.abroad, 'dwarves');
  assert.equal(EV.scene, 'feo_berkana');
  assert.ok(EV.after.includes('dwarf_visit'));
  for (const k of ['no_gondo', 'gondo_yours', 'stayed']) assert.equal(EV.altScene[k], 'feo_berkana', `${k}: you can still go`);
  const g = makeGame();
  assert.equal(INVOLVES.feo_berkana(g), null);
  gondo(g);
  assert.match(INVOLVES.feo_berkana(g), /Gondo/);
  const def = LIVE.feo_berkana(g);
  assert.ok(def.beats.some((b) => b.scene));
  const put = def.beats[0].put.find((p) => p[0] === 'guide');
  assert.equal(put[1], '@gondo');
  g.setFlag('gondo.stays', 1);
  assert.equal(LIVE.feo_berkana(g).beats[0].put.find((p) => p[0] === 'guide')[1], 'dwarf_soldier', 'another dwarf guides them');
});

test('who may go: the Tomb\'s servants, those at the garrison, Gondo\'s friends, the strong; not the Tomb\'s enemies', () => {
  const asks = (setup) => { const g = eveGame(); setup(g); barricade(g); pick(g, /Ask to go/); return g; };
  let g = asks(() => {});
  assert.match(g.shown.text, /not an outing/);
  pick(g, /Continue/);
  assert.ok(!g.tomb, 'turned away');
  assert.equal(outcome(g.S, 'feo_berkana'), 'story');

  g = asks((g) => { const N = NZ.naz(g.S); N.stance = 'servant'; N.rank = 2; });
  assert.match(g.shown.text, /One of ours/);
  g = asks((g) => g.setFlag('feojera.watched', 1));
  assert.match(g.shown.text, /at the garrison/);
  g = asks((g) => gondo(g, 12));
  assert.match(g.shown.text, /This one's with me/);
  g = asks((g) => { g.S.player.classes.fighter = 20; });
  assert.match(g.shown.text, /curious what you are/);
  g = asks((g) => { g.S.player.classes.fighter = 20; NZ.naz(g.S).stance = 'enemy'; });
  assert.match(g.shown.text, /not coming anywhere with us/);
  assert.ok(!g.shown.opts.some((o) => /Go with them/.test(o.label)));

  g = asks((g) => g.setFlag('feojera.fought', 1));
  pick(g, /Stay in Feo Jera/);
  assert.ok(!g.tomb && g.scenes.active == null);
});

test('in Feo Berkana: its own map, nothing saved, companions left behind, the story waiting', () => {
  const g = eveGame(); gondo(g, 12);
  const v = inside(g);
  assert.equal(g.city.region, 'berkana');
  assert.ok(g.city.visit);
  assert.equal(g.scenes.active?.id, 'berkana', 'the event is still in hand');
  assert.ok(v.noSave);
  assert.equal(g.S.flags['berkana.went'], 'gate');
  for (const k of ['ainz', 'aura', 'shalltear', 'guide']) assert.ok(v.find(k), k);
  assert.equal(v.find('guide').name, 'Gondo Firebeard');
  assert.match(g.shown.text, /Gondo has gone quiet/);
  const P = g.player.body.pos;
  assert.ok(Math.abs(P.x - (BK.SPOT.you.x + 0.5)) < 0.01 && P.y >= WB.BERK.base);
});

test('with the Sorcerer King: Hejinmal comes down the avenue, carries him to the palace; you fight the dragon lord and win', () => {
  const g = eveGame(), S = g.S; gondo(g, 12);
  const v = inside(g);
  pick(g, /Sorcerer King and Gondo/);
  assert.equal(v.stage, 'north');
  assert.equal(S.flags['berkana.went'], 'palace');
  assert.ok(v.find('lord') && v.find('consort2'), 'the dragons are in the hall');
  walk(g, 'ainz', () => g.shown?.title === 'Hejinmal');
  assert.ok(v.find('hejinmal'));
  pick(g, /speak the dwarves' tongue/);
  assert.ok(S.flags['berkana.hejinmal_books']);
  pick(g, /Follow them on foot/);
  assert.equal(v.stage, 'ride');
  const a = v.find('ainz'), h = v.find('hejinmal');
  assert.equal(a.mount, h);
  for (const e of [...g.entities.list]) e.update?.(e, 0.1);
  assert.ok(a.body.pos.y > h.body.pos.y + 1, 'up on his back');
  walk(g, 'hejinmal', () => v.stage === 'hall');
  assert.ok(!a.mount, 'down again in the hall');
  // you go in after them
  g.placePlayer(BK.SPOT.hallYou, Math.PI);
  v.check();
  assert.equal(v.stage, 'throne');
  assert.match(g.shown.text, /Leave them at my feet/);
  assert.ok(g.shown.opts.find((o) => /fight the dragon/.test(o.label)).threat, 'a danger rating');
  pick(g, /fight the dragon yourself/);
  pick(g, /Fight Olasird'arc/);
  const o = g.fought;
  assert.equal(o.enemies.length, 1);
  assert.equal(o.enemies[0].mid, 'olasirdarc');
  assert.equal(o.enemies[0].ent, v.find('lord'), 'he fights where he stands');
  assert.ok(o.cut && o.cut.y < WB.BERK.base + 16, 'the hall cut open to see');
  assert.equal(o.meta.lethal, false);
  const gems = CH.invCount(S.inv, 'gemstone');
  o.onEnd({ state: 'victory' });
  assert.equal(S.flags['berkana.lord'], 'yours');
  assert.equal(CH.invCount(S.inv, 'gemstone'), gems + 3);
  assert.equal(v.find('lord').state, 'dead');
  assert.ok(S.npcs.gondo.mem.some((m) => /frost dragons' lord/.test(m.text)));
  pick(g, /Spare them/);
  assert.equal(S.flags['berkana.consorts'], 'spoke');
  pick(g, /Continue/);
  assert.ok(v.find('aura') && v.find('shalltear'), 'Aura and Shalltear come in from the quagoa');
  pick(g, /Go back to Feo Jera/);
  assert.ok(!g.tomb && g.scenes.active == null);
  assert.equal(g.city?.region, 'dwarves');
  assert.equal(outcome(S, 'feo_berkana'), 'story');
  assert.ok(S.chronicle.some((c) => /and you go with him/.test(c.text) && /falls in his own hall to one who came with the expedition/.test(c.text)), 'the chronicle has it');
  assert.match(g.asked.text, /You killed the dragon lord yourself/);
  assert.equal(S.npcs.gondo.place, 'erantel', 'and Gondo goes to the Sorcerer Kingdom after all');
});

test('talk the dragon lord onto his knees, or fail and watch him die; going in early is turned back', () => {
  const run = (won) => {
    const g = eveGame(), S = g.S;
    g.setFlag('gondo.stays', 1); // talked out of going: another dwarf guides them
    const v = inside(g);
    assert.equal(v.find('guide').name, 'A dwarf of Feo Jera, the guide');
    pick(g, /Sorcerer King and the guide/);
    // in at the great door ahead of everyone
    g.placePlayer(BK.SPOT.hallYou, Math.PI);
    v.check();
    assert.match(g.shown.text, /back out, slowly/);
    pick(g, /Continue/);
    v.hejinmalComes(); v.hejinmalScene(); pick(g, /Say nothing/); pick(g, /Follow/); v.dismount();
    g.placePlayer(BK.SPOT.hallYou, Math.PI);
    v.check();
    g.setFlag('berkana.argued', won ? 'won' : 'lost'); // the roll, made
    assert.match(g.shown.opts.find((o) => /Kneel, dragon/.test(o.label)).label, /Persuasion: \d+%/);
    pick(g, /Kneel, dragon/);
    return { g, S, v };
  };
  let { g, S, v } = run(true);
  assert.equal(S.flags['berkana.lord'], 'knelt');
  assert.equal(v.find('lord').state, 'kneel');
  assert.match(g.shown.text, /lowers himself to the frost/);
  pick(g, /Continue/);
  pick(g, /Go back/);
  assert.ok(S.chronicle.some((c) => /talked onto his knees/.test(c.text)));
  assert.ok(S.chronicle.some((c) => /Guided by a dwarf of Feo Jera/.test(c.text)));

  ({ g, S, v } = run(false));
  assert.equal(S.flags['berkana.lord'], 'killed');
  assert.match(g.shown.text, /not worth answering/);
  pick(g, /Finish it/);
  assert.equal(S.flags['berkana.consorts'], 'kill');
  assert.match(g.shown.text, /I do not kill what kneels to me/);
  pick(g, /Continue/);
  pick(g, /Look round/);
  assert.equal(g.mode, 'explore');
  v.use({ id: 'ainz' });
  pick(g, /Go back/);
  assert.ok(S.chronicle.some((c) => /kills him with a single spell/.test(c.text)));
});

test('with Aura and Shalltear: the band that comes at you, a fight where they stand, and Pe Riyuro yields', () => {
  const g = eveGame(), S = g.S;
  const v = inside(g);
  pick(g, /Go with Aura and Shalltear/);
  assert.equal(S.flags['berkana.went'], 'quagoa');
  const n = BK.bandSize(CH.totalLevel(S.player));
  assert.ok(BK.BAND.slice(0, n).every((k) => v.find(k)) && BK.HOST.every((k) => v.find(k)) && v.find('pe'));
  assert.ok(v.find('lord').state === 'dead' && v.find('hejinmal'), 'the hall already as it will be when you get there');
  walk(g, 'aura', () => g.shown?.title === 'The quagoa\'s camp');
  pick(g, /Meet the band/);
  const o = g.fought;
  assert.equal(o.enemies.length, n);
  assert.ok(o.enemies.every((u) => u.ent), 'they fight where they stand');
  assert.equal(o.enemies.at(-1).mid, 'quagoa_lord');
  assert.equal(o.allies.length, 0);
  o.onEnd({ state: 'victory' });
  assert.equal(S.flags['berkana.quagoa'], 'fought');
  assert.equal(g.shown.title, 'Pe Riyuro');
  assert.equal(v.find('pe').state, 'kneel');
  const k0 = S.player.karma || 0;
  pick(g, /Spare the ones/);
  assert.equal(S.flags['berkana.pe'], 'mercy');
  assert.ok((S.player.karma || 0) > k0);
  pick(g, /Go to the palace/);
  assert.equal(v.stage, 'toHall');
  walk(g, 'shalltear', () => g.shown?.title === 'The royal palace');
  assert.match(g.shown.text, /would not kneel/);
  pick(g, /Go back/);
  assert.ok(S.chronicle.some((c) => /and you go with him/.test(c.text) && /kills him with a single spell/.test(c.text)));
  assert.match(g.asked.text, /You fought a band of the quagoa/);
});

test('or watch: Shalltear and two of Aura\'s beasts against the clans, seen where they stand', () => {
  const g = eveGame(), S = g.S;
  const v = inside(g);
  pick(g, /Go with Aura and Shalltear/);
  v.campScene();
  pick(g, /watch Shalltear/);
  const o = g.watched;
  assert.equal(o.units.a.length, 3);
  assert.equal(o.units.a[0].mid, 'shalltear');
  assert.ok(o.units.a.every((u) => u.ent) && o.units.b.every((u) => u.ent));
  assert.equal(o.units.b.length, BK.bandSize(CH.totalLevel(S.player)) + BK.HOST.length);
  assert.ok(v.find('aura').scenery, 'Aura stands and watches beside you');
  o.onDone();
  assert.ok(!v.find('aura').scenery);
  assert.equal(S.flags['berkana.quagoa'], 'watched');
  assert.ok(BK.HOST.every((k) => v.find(k).state === 'dead'));
  pick(g, /Finish them/);
  assert.equal(S.flags['berkana.pe'], 'cull');
  assert.match(g.shown.text, /Vassals aren't much use dead/);
});

test('beaten in Feo Berkana: knocked down where you stand, not robbed or carried off', () => {
  const g = eveGame(), S = g.S;
  const v = inside(g);
  pick(g, /Go with Aura and Shalltear/);
  S.coin = 500;
  const P = g.player.body.pos, was = { x: P.x, z: P.z }, t = S.t;
  g.defeat({ meta: { lethal: false, berkana: true }, units: [] });
  assert.ok(!S.dead && g.mode !== 'dead');
  assert.equal(S.coin, 500);
  assert.deepEqual({ x: P.x, z: P.z }, was);
  assert.equal(S.t, t);
  assert.ok(S.player.hp >= 1 && S.player.injured >= 3);
  assert.ok(g.tomb === v);
});

test('the band grows with you', () => {
  assert.equal(BK.bandSize(1), 3);
  assert.equal(BK.bandSize(12), 5);
  assert.equal(BK.bandSize(40), BK.BAND.length);
});

test('left alone, the story as it is: the expedition goes without you', () => {
  const g = eveGame(), S = g.S;
  until(g, at(181));
  assert.equal(outcome(S, 'feo_berkana'), 'story');
  assert.ok(S.chronicle.some((c) => /takes back Feo Berkana/.test(c.text) && !/you go with him/.test(c.text) && /single spell/.test(c.text)));
  assert.ok(S.flags['dwarves.berkana']);
});

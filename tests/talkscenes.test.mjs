// Conversations that open scenes (game/convo.js option `scene`, game/game.js talkScene, game/scenes.js talkWhy,
// startTalk and s_talk_*): Enri's goblin drill, Nfirea's workbench, Gagaran's drinking match, a bout with Brain.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { World } = await import('../js/world/world.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { Scenes } = await import('../js/game/scenes.js');
const { CONVOS } = await import('../js/data/convos.js');
const CV = await import('../js/game/convo.js');
const CH = await import('../js/rpg/character.js');
const { PLACES } = await import('../js/world/geo.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const { RACES } = await import('../js/data/races.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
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
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 12, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  g.scenes = new Scenes(g);
  g.startBattle = (o) => { g.fought = o; g.mode = 'battle'; };
  g.mode = 'dialogue';
  return g;
}
const pick = (g, re) => {
  const o = g.shown?.opts.find((x) => re.test(x.label));
  assert.ok(o, `an option ${re} in "${g.shown?.title}": ${g.shown?.opts.map((x) => x.label).join(' / ')}`);
  o.fn();
};
// the option of a conversation node that opens a scene
const sceneOpt = (g, n, node, re) => CV.nodeOf(g, n, node, { label: 'Bye', fn: () => null }).opts.find((o) => re.test(o.label));
const withRandom = (v, fn) => { const r = Math.random; let i = 0; Math.random = () => (Array.isArray(v) ? v[Math.min(i++, v.length - 1)] : v); try { return fn(); } finally { Math.random = r; } };
// someone who only comes to be in a city you have not walked yet (sim/cityfolk.js), or who joins you later
const rec = (g, id, name, o = {}) => (g.S.npcs[id] ||= { id, name, alive: true, aff: 0, trust: 0, fear: 0, mem: [], ...o });
const atCarne = (g) => { g.player.body.pos.x = PLACES.carne.x + 0.5; g.player.body.pos.z = PLACES.carne.z + 0.5; };
const day = (g, h) => { g.S.t = 3 * DAY + h * HOUR; };
const nextDay = (g, h) => { g.S.t = (Math.floor(g.S.t / DAY) + 1) * DAY + h * HOUR; };

test('every scene a conversation names is a scene there is', () => {
  let n = 0;
  for (const [id, C] of Object.entries(CONVOS)) for (const [k, N] of Object.entries(C.nodes)) for (const o of N.opts || []) {
    if (!o.scene) continue;
    n++;
    assert.equal(typeof Scenes.prototype['s_' + o.scene], 'function', `${id}.${k}: scene ${o.scene}`);
    assert.ok(!o.to && !o.check, `${id}.${k}: a scene option leaves the talk, it goes nowhere else`);
  }
  assert.ok(n >= 6, 'Enri, Nfirea (two), Gagaran (three) and Brain');
});

test('Enri\'s goblin drill: only at Carne, in the day, once a day; Jugem\'s bout is a real spar', () => {
  const g = makeGame(), S = g.S, enri = S.npcs.enri, j = S.npcs.carne_goblin_0;
  S.flags['carne.goblins'] = 1; j.away = false;
  day(g, 10);
  let o = sceneOpt(g, enri, 'gob2', /drill/);
  assert.ok(o.off && /only at Carne/.test(o.label), o.label);
  atCarne(g);
  day(g, 22);
  assert.match(sceneOpt(g, enri, 'gob2', /drill/).label, /in the day/);
  day(g, 10);
  // the world's own Jugem is put away while the scene's stands in his place, and comes back after
  const jugemEnt = { kind: 'npc', npcId: 'carne_goblin_0', model: { visible: true }, body: { pos: { x: 0, y: 0, z: 0 } } };
  g.entities.npc.set('carne_goblin_0', jugemEnt);
  o = sceneOpt(g, enri, 'gob2', /drill/);
  assert.ok(!o.off, o.label);
  assert.equal(o.fn(), null, 'the talk closes');
  assert.equal(g.mode, 'scene');
  assert.equal(g.shown.title, 'Behind the barns');
  assert.ok(jugemEnt.sceneHidden && !jugemEnt.model.visible);
  assert.equal(g.scenes.actors.length, 4, 'Jugem, Kaijali and two more of the troop');
  pick(g, /Jugem up on it/);
  assert.equal(g.fought.enemies[0].name, 'Jugem');
  assert.equal(g.fought.enemies[0].lvl, j.lvl);
  assert.ok(g.fought.meta.spar && !g.fought.meta.lethal);
  g.fought.onEnd({ state: 'victory' });
  assert.equal(S.flags['carne.jugem_beaten'], 1);
  assert.ok(j.mem.some((m) => /on my back/.test(m.text)));
  pick(g, /Go back/);
  assert.equal(g.mode, 'explore');
  assert.equal(g.scenes.active, null);
  assert.ok(!jugemEnt.sceneHidden && jugemEnt.model.visible, 'Jugem is back where he was');
  assert.equal(g.scenes.actors.length, 0);
  assert.match(sceneOpt(g, enri, 'gob2', /drill/).label, /once a day/);
  // too hurt to spar: watching is all there is
  const g2 = makeGame(); g2.S.flags['carne.goblins'] = 1; g2.S.npcs.carne_goblin_0.away = false; atCarne(g2); day(g2, 10);
  g2.S.player.hp = 1;
  sceneOpt(g2, g2.S.npcs.enri, 'gob2', /drill/).fn();
  assert.ok(!g2.shown.opts.some((x) => /Jugem/.test(x.label)));
  pick(g2, /Just watch/);
  assert.ok(g2.S.npcs.enri.mem.some((m) => /watch the goblins/.test(m.text)));
});

test('Nfirea\'s workbench: a potion made or a burnt hand, the hour spent, and the red potion if you carry one', () => {
  const g = makeGame(), S = g.S, P = S.player, nf = S.npcs.nfirea;
  day(g, 10);
  const t0 = S.t, alch0 = P.skills.alchemy || 0, minor0 = CH.invCount(S.inv, 'potion_minor');
  const o = sceneOpt(g, nf, 't3', /try making/);
  assert.ok(!o.off, o.label);
  o.fn();
  assert.equal(g.shown.title, 'The workbench');
  assert.ok(!g.shown.opts.some((x) => /red potion/.test(x.label)), 'no red potion to show');
  withRandom(0, () => pick(g, /Grind, steep/));
  assert.equal(CH.invCount(S.inv, 'potion_minor'), minor0 + 2);
  assert.ok((P.skills.alchemy || 0) > alch0);
  assert.ok(S.t >= t0 + HOUR - 1, 'an hour at the bench');
  pick(g, /Thank him/);
  assert.equal(g.scenes.active, null);
  assert.match(sceneOpt(g, nf, 't3', /try making/).label, /once a day/);
  // the next day: it goes wrong
  nextDay(g, 10);
  const hp0 = P.hp;
  sceneOpt(g, nf, 'p4', /how you work/).fn();
  withRandom(0.999, () => pick(g, /Grind, steep/));
  assert.ok(P.hp < hp0 && P.hp >= 1, 'the flask spat at you');
  pick(g, /Nurse/);
  // with a red potion: he asks to keep it
  nextDay(g, 10);
  CH.invAdd(S.inv, 'potion_red', 1);
  sceneOpt(g, nf, 'p4', /how you work/).fn();
  pick(g, /red potion/);
  pick(g, /Let him keep it/);
  assert.equal(CH.invCount(S.inv, 'potion_red'), 0);
  assert.ok(S.flags['nfirea.red_given']);
  pick(g, /Leave them/);
  // at night the shop's shut
  nextDay(g, 23);
  assert.match(sceneOpt(g, nf, 't3', /try making/).label, /in the day/);
});

test('Gagaran\'s drinking match: in the evening, the stake won or lost, and four hours under the table', () => {
  const g = makeGame(), S = g.S, gag = rec(g, 'gagaran', 'Gagaran');
  day(g, 12);
  assert.match(sceneOpt(g, gag, 'a1', /Drink with me/).label, /in the evening/);
  day(g, 20);
  S.coin = 1000;
  sceneOpt(g, gag, 'a1', /Drink with me/).fn();
  assert.equal(g.shown.title, 'The match');
  assert.ok(g.shown.opts.some((x) => /2g says/.test(x.label)), g.shown.opts.map((x) => x.label).join(' / '));
  pick(g, /2g says/);
  // you keep the first down and so does she; the second, she does not
  withRandom([0, 0], () => pick(g, /Drink \(Constitution \d+%\)/));
  withRandom([0, 0.999], () => pick(g, /Drink \(Constitution/));
  assert.equal(S.coin, 1200, 'her stake is yours, and the drinks are on her');
  assert.equal(S.flags['gagaran.drink_won'], 1);
  assert.ok(gag.mem.some((m) => /under the table/.test(m.text)));
  pick(g, /Go, while/);
  assert.equal(g.scenes.active, null);
  assert.match(sceneOpt(g, gag, 'a1', /Drink with me/).label, /once a day/);
  // the next evening: you go under, the stake and the bill are yours, and four hours are gone
  nextDay(g, 20);
  const t0 = S.t;
  sceneOpt(g, gag, 'a1', /Drink with me/).fn();
  pick(g, /50s says|5s says|says I outlast/);
  const stake = 50;
  withRandom([0, 0], () => pick(g, /Drink \(/));
  withRandom([0.999], () => pick(g, /Drink \(/));
  assert.equal(S.coin, 1200 - stake - 2 * 2 * 3, 'the stake and two rounds of two mugs');
  assert.ok(S.t >= t0 + 4 * HOUR - 1);
  assert.equal(g.shown.title, 'Under the table');
  pick(g, /Get up/);
  // the odds follow your Constitution and the round
  const o1 = g.scenes.drinkOdds(1), o6 = g.scenes.drinkOdds(6);
  assert.ok(o6.you < o1.you && o6.her < o1.her);
  // the dead cannot drink
  const dead = Object.keys(RACES).find((k) => RACES[k].undead);
  const g2 = makeGame(); g2.S.player.race = dead; day(g2, 20);
  assert.match(sceneOpt(g2, rec(g2, 'gagaran', 'Gagaran'), 'a1', /Drink with me/).label, /cannot drink/);
});

test('Brain: a bout once he is yours, once a day, not while you are hurt', () => {
  const g = makeGame(), S = g.S, br = rec(g, 'brain', 'Brain Unglaus', { lvl: 30 });
  day(g, 15);
  assert.equal(g.scenes.talkWhy('talk_brain', br), 'only once he is yours');
  br.guildNPC = true;
  const o = sceneOpt(g, br, 'b1', /I don't/);
  assert.ok(!o.off, o.label);
  o.fn();
  pick(g, /Show me/);
  pick(g, /Face him/);
  assert.equal(g.fought.enemies[0].mid, 'brain');
  assert.ok(g.fought.meta.spar && g.fought.solo);
  g.fought.onEnd({ state: 'defeat' });
  assert.equal(g.mode, 'scene', 'a lost bout is not the end of you');
  assert.ok(br.mem.some((m) => /Sparred with me/.test(m.text)));
  pick(g, /^Go$/);
  assert.equal(g.scenes.active, null);
  assert.equal(g.mode, 'explore');
  assert.equal(g.scenes.talkWhy('talk_brain', br), 'once a day');
  nextDay(g, 15); S.player.hp = 1;
  assert.equal(g.scenes.talkWhy('talk_brain', br), 'you are hurt');
});

test('no scene while another plays or in a fight: the option says so, and the talk goes on', () => {
  const g = makeGame(), S = g.S, br = rec(g, 'brain', 'Brain Unglaus', { lvl: 30 });
  br.guildNPC = true; day(g, 15);
  g.scenes.active = { id: 'something' };
  const o = sceneOpt(g, br, 'b1', /I don't/);
  assert.ok(o.off && /not now/.test(o.label));
  g.scenes.active = null;
  const ok = sceneOpt(g, br, 'b1', /I don't/);
  g.scenes.active = { id: 'something' }; // it started meanwhile
  const back = ok.fn();
  assert.ok(back && /Not now/.test(back.text), 'the topics again, with the reason');
});

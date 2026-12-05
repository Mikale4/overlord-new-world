// The timeline's events: what each needs, what happens instead when it is missing, and what follows from that.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const { TIMELINE, outcome, divergences } = await import('../js/sim/director.js');
const { LOCATIONS } = await import('../js/sim/quests.js');
const { talkCtx } = await import('../js/sim/talk.js');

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
  g.player.body.pos.x = 1000; g.player.body.pos.z = 20; // far from every event
  return g;
}
const until = (g, t) => g.advanceTime(Math.max(0, t - g.S.t));
const how = (g, id) => outcome(g.S, id);
const said = (g, re) => g.S.chronicle.some((c) => re.test(c.text));

test('left alone, every event goes as the story has it, and nothing is listed as changed', () => {
  const g = makeGame();
  until(g, at(200));
  for (const ev of TIMELINE) assert.equal(how(g, ev.id), 'story', ev.id);
  assert.deepEqual(divergences(g.S), []);
  assert.equal(g.S.teams.darkwarrior.rank, 'adamantite');
  assert.equal(g.S.npcs.gazef.alive, false, 'Gazef falls at Katze');
  assert.equal(g.S.npcs.nfirea.place, 'carne', 'the Bareares move to Carne');
  assert.ok(g.S.flags['brain.fled'] && g.S.flags['carne.goblins'] && g.S.flags['lizardmen.subjugated']);
  assert.ok(!g.S.flags['lizardmen.divided']);
  // the events every event comes after went first
  for (const ev of TIMELINE) for (const a of ev.after || []) assert.ok(g.S.arcsDone[a] <= g.S.arcsDone[ev.id], `${a} before ${ev.id}`);
});

test('Clementine killed at the shop: the Swords live, the Dance of Death is a lesser rite, Momon is made gold, and the Bareares stay', () => {
  const g = makeGame();
  until(g, at(6, 12));
  g.setFlag('clementine.dead', 1); g.setFlag('swords.saved', 1); // as the shop scene leaves it when you win
  until(g, at(10));
  assert.equal(how(g, 'clementine'), 'slain');
  assert.equal(how(g, 'dance_of_death'), 'no_captive');
  assert.equal(how(g, 'momon_ends'), 'lesser');
  assert.equal(how(g, 'bareare_move'), 'no_debt');
  for (const id of ['peter', 'lukrut', 'ninya', 'dyne']) assert.ok(g.S.npcs[id].alive, id);
  assert.equal(g.S.teams.darkwarrior.rank, 'gold');
  assert.equal(g.S.npcs.nfirea.place, 'erantel', 'the apothecary stays in E-Rantel');
  assert.ok(g.S.flags['khajit.dead'] && g.S.flags['zurrernorn.gone'], 'Momon destroys Khajit');
  assert.ok(said(g, /on the Orb of Death alone/) && !said(g, /uses Nfirea/), 'the record says what happened, and nothing it did not');
  assert.ok(!said(g, /kill Clementine and rescue Nfirea/));
  // what people say follows it
  const n = g.S.npcs[Object.keys(g.S.npcs).find((k) => g.S.npcs[k].role === 'guard')];
  const c = talkCtx(g.S, n);
  assert.ok(c.arc('dance_of_death') && !c.story('dance_of_death') && c.out('dance_of_death') === 'no_captive');
  const D = divergences(g.S).map((d) => d.id);
  assert.deepEqual(D, ['clementine', 'dance_of_death', 'momon_ends', 'bareare_move']);
  // Momon still becomes adamantite: the vampire is slain as in the story
  until(g, at(16));
  assert.equal(g.S.teams.darkwarrior.rank, 'adamantite');
});

test('Khajit destroyed in his crypt first: no Dance of Death, and Momon brings Nfirea back from Clementine', () => {
  const g = makeGame();
  until(g, at(4));
  g.setFlag('khajit.dead', 1);
  until(g, at(10));
  assert.equal(how(g, 'clementine'), 'story', 'Clementine still takes Nfirea');
  assert.equal(g.S.npcs.peter.alive, false, 'and kills the Swords');
  assert.equal(how(g, 'dance_of_death'), 'khajit_dead');
  assert.equal(g.S.flags['cemetery.outbreak'] || 0, 0);
  assert.equal(how(g, 'momon_ends'), 'rescue');
  assert.equal(g.S.flags['nfirea.taken'], 0);
  assert.equal(g.S.npcs.nfirea.away, false);
  assert.equal(how(g, 'bareare_move'), 'story', 'saved by Momon, the Bareares owe him and go to Carne');
  assert.equal(g.S.teams.darkwarrior.rank, 'gold');
  // the cult's crypt is gone from the world once its night is past
  assert.ok(g.S.flags['zurrernorn.gone']);
});

test('both of them dead: a quiet night, and Momon is not promoted', () => {
  const g = makeGame();
  until(g, at(4));
  g.setFlag('khajit.dead', 1); g.setFlag('clementine.dead', 1); g.setFlag('swords.saved', 1);
  until(g, at(8));
  assert.equal(how(g, 'momon_ends'), 'quiet');
  assert.equal(g.S.teams.darkwarrior.rank, 'copper');
  assert.ok(said(g, /nothing rises/));
});

test('Nfirea travelling with you: Clementine waits for him two days, then goes without, and everything after waits on her', () => {
  const g = makeGame();
  until(g, at(6, 18));
  g.S.npcs.nfirea.inParty = true;
  until(g, at(7, 12));
  for (const id of ['clementine', 'dance_of_death', 'momon_ends']) assert.equal(g.S.arcsDone[id], undefined, `${id} waits`);
  until(g, at(9, 0));
  assert.equal(how(g, 'clementine'), 'no_nfirea');
  assert.ok(g.S.arcsDone.clementine >= at(8, 19.5));
  assert.equal(how(g, 'dance_of_death'), 'no_captive');
  assert.equal(how(g, 'momon_ends'), 'lesser');
  assert.ok(g.S.npcs.nfirea.alive && !g.S.flags['nfirea.taken']);
  // the Swords who walked in on her
  assert.equal(g.S.npcs.peter.alive, false);
  assert.ok(said(g, /he is not there/));
});

test('if he comes home in time, she takes him after all', () => {
  const g = makeGame();
  until(g, at(6, 18));
  g.S.npcs.nfirea.inParty = true;
  until(g, at(7, 6));
  g.S.npcs.nfirea.inParty = false;
  until(g, at(8));
  assert.equal(how(g, 'clementine'), 'story');
  assert.equal(how(g, 'dance_of_death'), 'story', 'the Dance of Death, late');
  assert.equal(how(g, 'momon_ends'), 'story');
  assert.equal(g.S.teams.darkwarrior.rank, 'mithril');
});

test('Brain Unglaus killed in his cave: nobody flees from Shalltear to tell of her; or the cave is empty', () => {
  const a = makeGame();
  a.setFlag('brain.dead', 1);
  until(a, at(12, 4));
  assert.equal(how(a, 'hideout_massacre'), 'no_brain');
  assert.ok(a.S.flags['hideout.massacre'] && !a.S.flags['brain.fled']);
  assert.ok(said(a, /Brain Unglaus, was already dead/) && !said(a, /flees in terror/));
  assert.equal(how(a, 'world_item'), 'story', 'the rest of her story goes on');
  const b = makeGame();
  b.setFlag('hideout.cleared', 1);
  until(b, at(12));
  assert.equal(how(b, 'hideout_massacre'), 'empty');
  assert.ok(!b.S.flags['hideout.massacre']);
});

test('Shalltear driven off at the cave: no World Item, no vampire hunt, Igvarge lives, and Momon makes adamantite after the capital instead', () => {
  const g = makeGame();
  until(g, at(11, 22));
  g.setFlag('shalltear.repelled', 1);
  until(g, at(20));
  assert.equal(how(g, 'hideout_massacre'), 'story');
  assert.equal(how(g, 'world_item'), 'repelled');
  for (const id of ['vampire_hunt', 'igvarge', 'god_battle', 'adamantite']) assert.equal(how(g, id), 'no_vampire', id);
  assert.ok(g.S.npcs.igvarge.alive);
  assert.equal(g.S.teams.darkwarrior.rank, 'mithril');
  const D = divergences(g.S);
  assert.deepEqual(D.map((d) => d.id), ['world_item'], 'one line for the World tab, not four');
  assert.ok(D[0].secret, 'and only with spoilers on: you do not know about the Black Scripture');
  until(g, at(61));
  assert.equal(g.S.teams.darkwarrior.rank, 'adamantite');
});

test('the Wise King of the Forest slain first: Momon finds nothing', () => {
  const g = makeGame();
  g.setFlag('hamsuke.dead', 1);
  until(g, at(6));
  assert.equal(how(g, 'hamsuke'), 'slain');
  assert.ok(!g.S.flags['hamsuke.gone']);
  assert.match(divergences(g.S)[0].note, /Momon rides no Hamsuke/);
});

test('Gazef Stronoff dead: the Sunlight Scripture finds nobody to kill, and nobody duels the Sorcerer King at Katze', () => {
  const g = makeGame();
  until(g, at(1, 16));
  g.npcDie('gazef', 'test');
  until(g, at(161));
  assert.equal(how(g, 'sunlight'), 'no_gazef');
  assert.ok(!g.S.flags['gazef.debt']);
  assert.equal(how(g, 'massacre'), 'no_gazef');
  assert.ok(g.S.nations.sorcerer.exists, 'the massacre happens all the same');
  assert.ok(!said(g, /duel with the Sorcerer King/));
});

test('the lizardmen without Zaryusu Shasha: divided against the first army, and nobody for Ainz to raise', () => {
  const g = makeGame();
  g.npcDie('zaryusu', 'test');
  until(g, at(37));
  assert.equal(how(g, 'lizard_first'), 'no_zaryusu');
  assert.equal(how(g, 'lizard_second'), 'no_zaryusu');
  assert.ok(g.S.flags['lizardmen.divided'] && g.S.flags['lizardmen.subjugated']);
  assert.equal(g.S.npcs.shasryu.alive, false);
  assert.ok(said(g, /no Zaryusu Shasha for him to raise/));
});

test('Enri Emmot dead: nobody blows the horn, and Carne has no goblins', () => {
  const g = makeGame();
  until(g, at(3));
  g.npcDie('enri', 'test');
  until(g, at(9));
  assert.equal(how(g, 'goblins'), 'no_enri');
  assert.ok(!g.S.flags['carne.goblins']);
});

test('a scene left unfinished plays again; while it plays the rest wait', () => {
  const g = makeGame();
  let started = 0;
  g.scenes = { active: null, clearActors() {}, start(id, ev) { started++; this.active = { id, ev }; return true; } };
  g.playerNear = () => true; // a witness to everything
  until(g, at(0, 15.5));
  assert.equal(g.scenes.active?.ev.id, 'hollin_raid');
  assert.equal(how(g, 'hollin_raid'), null, 'not settled while its scene plays');
  until(g, at(1, 12));
  assert.equal(g.S.arcsDone.mirror, undefined, 'nothing after it fires meanwhile');
  // you fall in its fight: the scene is gone, never finished
  g.scenes.active = null;
  g.simTick();
  assert.equal(g.scenes.active?.ev.id, 'hollin_raid', 'it plays again');
  assert.equal(started, 2);
  // this time you see it through, and drive the knights off
  g.setFlag('hollin.saved', 1);
  g.scenes.active = null;
  const { resolveEvent } = await_resolve;
  resolveEvent(g, 'hollin_raid', true);
  assert.equal(how(g, 'hollin_raid'), 'saved');
});
const await_resolve = await import('../js/sim/director.js');

test('a lead and a place to act before the Dance of Death: lights in the cemetery, and Khajit\'s crypt under it', () => {
  const g = makeGame();
  until(g, at(3));
  assert.ok(g.S.rumors.some((r) => r.id === 'cemetery_lights'));
  const L = LOCATIONS.cemetery;
  assert.equal(L.boss, 'khajit');
  const [mk, ak] = L.anchor.split('.');
  const a = g.world.plan.meta[mk]?.[ak];
  assert.ok(a, 'the crypt is in the world');
  assert.ok(a.y < g.world.plan.meta.cemetery.mausoleum.y, 'under the mausoleum');
  g.uniqueKilled('khajit');
  assert.ok(g.S.flags['khajit.dead']);
  g.locationCleared('cemetery');
  assert.ok(g.S.flags['zurrernorn.gone'] && g.S.rumors.some((r) => r.id === 'zurrernorn_broken'));
  const h = makeGame(); h.setFlag('khajit.dead', 1); until(h, at(3));
  assert.ok(!h.S.rumors.some((r) => r.id === 'cemetery_lights'), 'no lights once he is dead');
});

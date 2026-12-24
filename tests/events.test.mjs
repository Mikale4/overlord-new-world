// The timeline's events: what each needs, what happens instead when it is missing, and what follows from that.
import test from 'node:test';
import assert from 'node:assert/strict';
import { OVERHAUL } from './when.mjs';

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
  until(g, at(282)); // past the last event (the Elf King's death, day 281)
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

test('Clementine killed before the shop: Khajit takes Nfirea himself and kills the Swords; without her Crown of Wisdom the Dance is a lesser rite, and Momon brings the boy home', () => {
  const g = makeGame();
  until(g, at(6, 12));
  g.setFlag('clementine.dead', 1);
  until(g, at(10));
  assert.equal(how(g, 'clementine'), 'khajit');
  for (const id of ['peter', 'lukrut', 'ninya', 'dyne']) assert.equal(g.S.npcs[id].alive, false, `${id} dies at the shop all the same`);
  assert.equal(how(g, 'dance_of_death'), 'no_crown');
  assert.equal(how(g, 'momon_ends'), 'lesser');
  assert.equal(how(g, 'bareare_move'), 'story', 'Momon brought Nfirea out: the Bareares owe him, and go to Carne');
  assert.equal(g.S.teams.darkwarrior.rank, 'gold');
  assert.ok(g.S.flags['khajit.dead'] && g.S.flags['zurrernorn.gone'], 'Momon destroys Khajit');
  assert.ok(said(g, /Crown of Wisdom/) && !said(g, /uses Nfirea/), 'the record says what happened, and nothing it did not');
  assert.ok(!said(g, /kill Clementine/));
  // what people say follows it
  const n = g.S.npcs[Object.keys(g.S.npcs).find((k) => g.S.npcs[k].role === 'guard')];
  const c = talkCtx(g.S, n);
  assert.ok(c.arc('dance_of_death') && !c.story('dance_of_death') && c.out('dance_of_death') === 'no_crown');
  assert.deepEqual(divergences(g.S).map((d) => d.id), ['clementine', 'dance_of_death', 'momon_ends']);
  // Momon still becomes adamantite: the vampire is slain as in the story
  until(g, at(16));
  assert.equal(g.S.teams.darkwarrior.rank, 'adamantite');
});

test('the Swords of Darkness hired away for three times Nfirea\'s fee: they live, whoever comes for him', () => {
  for (const kill of [false, true]) {
    const g = makeGame();
    until(g, at(2));
    assert.equal(g.swordsHire().price, 4500);
    g.S.coin = 4000;
    assert.match(g.hireSwords(), /Come back when you have it/);
    g.S.coin = 5000;
    assert.equal(g.hireSwords(), null);
    assert.equal(g.S.coin, 500);
    assert.equal(g.swordsHire(), null, 'once');
    assert.ok(g.S.npcs.peter.away);
    if (kill) { until(g, at(6, 12)); g.setFlag('clementine.dead', 1); }
    until(g, at(8));
    assert.equal(how(g, 'clementine'), kill ? 'khajit' : 'story');
    assert.equal(g.S.flags['nfirea.taken'], 0, 'Momon brings him home all the same');
    for (const id of ['peter', 'lukrut', 'ninya', 'dyne']) assert.ok(g.S.npcs[id].alive, id);
    assert.equal(g.S.npcs.peter.away, false, 'back in town from the job');
  }
});

test('Clementine spared: she drops her part and hunts you; three times driven off, and she asks into your guild with her own gear', () => {
  const g = makeGame();
  g.S.guild = { name: 'Test Guild', base: 'er_forsale_a', founded: 0, members: [], npcBudgetUsed: 0 };
  g.guildHome = () => ({ place: 'erantel', home: 'er_forsale_a' });
  g.assignGuildRooms = () => {};
  g.setFlag('clementine.spared', 1);
  const { clemInStory } = await_resolve;
  assert.equal(clemInStory(g), false);
  const c = g.joinStory('clementine', true);
  assert.equal(c.equip.main, 'stiletto_clem');
  assert.equal(c.equip.body, 'clementine_mail');
  assert.ok(['stinger', 'flow_accel', 'greater_evasion', 'stride_of_wind'].every((a) => c.learned.includes(a)));
  if (OVERHAUL) assert.ok(c.classes.jb_thief === 15 && c.classes.ja_assassin, JSON.stringify(c.classes)); else assert.equal(c.classes.assassin, 10);
  assert.equal(c.preset, 'clementine');
  assert.ok(g.S.guild.members.includes('clementine') && g.S.npcs.clementine.guildNPC);
  assert.ok(g.S.party.includes('clementine'), 'she comes with you');
  assert.ok(g.S.inv.some((x) => x.id === 'morningstar_clem'), 'her morning star is in the pack');
  until(g, at(8));
  assert.equal(how(g, 'clementine'), 'khajit');
  assert.equal(how(g, 'dance_of_death'), 'no_crown');
});

test('Brain Unglaus: only beaten before the Katze Plains; joins your guild as himself', () => {
  const g = makeGame();
  assert.equal(g.storyYields('brain'), true);
  assert.equal(g.storyYields('hamsuke'), true);
  assert.equal(g.storyYields('clementine'), true);
  assert.equal(g.storyYields('khajit'), false);
  assert.equal(g.joinStory('brain'), null, 'nobody joins a guild you do not have');
  g.S.guild = { name: 'Test Guild', base: 'er_forsale_a', founded: 0, members: [], npcBudgetUsed: 0 };
  g.guildHome = () => ({ place: 'erantel', home: 'er_forsale_a' });
  g.assignGuildRooms = () => {};
  const c = g.joinStory('brain', false);
  assert.equal(c.equip.main, 'katana_brain');
  assert.ok(c.learned.includes('nail_clipper') && c.learned.includes('instantaneous_flash'));
  assert.equal(Object.values(c.classes).reduce((a, b) => a + b, 0), 30);
  assert.ok(!g.S.party.includes('brain'), 'sent to the guild house');
  // in the guild, not in the party: his events go on as the story has them
  until(g, at(12, 4));
  assert.equal(how(g, 'hideout_massacre'), 'story');
  assert.equal(g.S.flags['brain.away'], 'cave');
  until(g, at(14));
  assert.equal(g.S.flags['brain.away'], 0);
  until(g, at(161));
  assert.equal(g.storyYields('brain'), OVERHAUL, 'after Katze he can die (in the class tree he teaches, and a mentor is never killed)');
  assert.equal(g.S.flags['brain.away'], 0, 'home from Katze');
});

test('the Wise King beaten first: it can join your guild; the forest edge has no master', () => {
  const g = makeGame();
  g.S.guild = { name: 'Test Guild', base: 'er_forsale_a', founded: 0, members: [], npcBudgetUsed: 0 };
  g.guildHome = () => ({ place: 'erantel', home: 'er_forsale_a' });
  g.assignGuildRooms = () => {};
  g.joinStory('hamsuke', false);
  assert.equal(g.S.companions.hamsuke.monster, 'hamsuke');
  assert.ok(g.S.flags['hamsuke.player']);
  until(g, at(6));
  assert.equal(how(g, 'hamsuke'), 'joined');
  assert.equal(g.storyYields('hamsuke'), true, 'never tamed by Momon');
});

test('Ainz rewards whoever stood with Carne: in person, or the chief keeps it', () => {
  const g = makeGame();
  until(g, at(1, 12));
  g.setFlag('carne.emmots', 1);
  until(g, at(2));
  assert.equal(g.S.flags['carne.reward'], 1, 'you were not there: the chief has it');
  const before = g.S.inv.find((x) => x.id === 'potion_red')?.n || 0;
  assert.match(g.ainzReward(false), /two small bottles/);
  assert.equal(g.S.inv.find((x) => x.id === 'potion_red').n, before + 2);
  assert.equal(g.S.flags['carne.reward'], 2);
  assert.doesNotMatch(g.ainzReward(false), /two small bottles/, 'once');
  const h = makeGame();
  until(h, at(2));
  assert.equal(h.S.flags['carne.reward'], undefined, 'nobody stood with Carne: nothing');
});

test('Shalltear killed: the Tomb raises her in a day or two, then hunts you', async () => {
  const NZ = await import('../js/rpg/nazarick.js');
  const g = makeGame();
  until(g, at(5));
  g.nazarickFallen('shalltear');
  assert.ok(g.S.flags['shalltear.killed']);
  assert.ok(NZ.isFallen(g.S, 'shalltear', g.S.t));
  assert.equal(NZ.naz(g.S).stance, 'enemy');
  assert.equal(NZ.revengeDue(g.S, g.S.t), false, 'not before she is back and it is planned');
  const f = NZ.naz(g.S).fallen.shalltear;
  assert.ok(f.back - f.t >= 24 * HOUR && f.back - f.t <= 48 * HOUR);
  assert.ok(!NZ.isFallen(g.S, 'shalltear', f.back));
  assert.deepEqual(NZ.raised(g.S, f.back), ['shalltear']);
  assert.deepEqual(NZ.raised(g.S, f.back), [], 'told once');
  assert.ok(NZ.revengeDue(g.S, f.back + 12 * HOUR));
  assert.equal(NZ.revengeParty(g.S).who, 'shalltear', 'she comes herself');
  NZ.revengeSurvived(g.S, f.back + 12 * HOUR);
  assert.equal(NZ.revengeParty(g.S).who, 'albedo', 'then worse');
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

test('Shalltear killed at the cave: no World Item, no vampire hunt, Igvarge lives, and Momon makes adamantite after the capital instead', () => {
  const g = makeGame();
  until(g, at(11, 22));
  g.setFlag('shalltear.killed', 1);
  until(g, at(20));
  assert.equal(how(g, 'hideout_massacre'), 'story');
  assert.equal(how(g, 'world_item'), 'killed');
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

test('an event is put to you as it happens, not before: carry on and it goes by without you; let the time pass and you are told how it went', async () => {
  const { Live } = await import('../js/game/live.js');
  const { dueSoon } = await_resolve;
  const { PLACES } = await import('../js/world/geo.js');
  for (const pick of [1, 2]) {
    const g = makeGame();
    let asked = null, scenes = 0;
    g.ui.choice = (text, opts) => { asked ??= { text, opts }; };
    g.scenes = { active: null, clearActors() {}, start() { scenes++; return false; } };
    g.live = new Live(g);
    g.mode = 'explore';
    g.player.body.pos.x = PLACES.hollin.x + 20; g.player.body.pos.z = PLACES.hollin.z;
    until(g, at(0, 14.7));
    assert.equal(dueSoon(g, g.S.t), null, 'not yet');
    until(g, at(0, 14.75));
    assert.equal(dueSoon(g, g.S.t)?.ev.id, 'hollin_raid');
    g.live.check();
    assert.match(asked.text, /Riders in Imperial armour/);
    assert.match(asked.text, /It is happening now, right here/);
    assert.deepEqual(asked.opts.map((o) => o.label.split(' (')[0].split(':')[0]), ['Stay and take part', 'Carry on as usual', 'Let the time pass until it is over']);
    assert.equal(dueSoon(g, g.S.t), null, 'asked once');
    asked.opts[pick].fn();
    if (pick === 1) until(g, at(0, 16));
    assert.equal(how(g, 'hollin_raid'), 'story');
    assert.equal(scenes, 0, 'turned down: it was not played around you');
    assert.equal(g.live.run, null);
  }
});

test('Momon and the Wise King: put it off, say no or wander away, and come to the hollow yourself: it is put to you there', async () => {
  const { Live } = await import('../js/game/live.js');
  const { PLACES } = await import('../js/world/geo.js');
  const W = PLACES.wiseking;
  const fresh = (mark) => {
    const g = makeGame(), told = [];
    g.setFlag('hamsuke.player', 1); // it serves you: Momon does not know, and comes for it all the same
    g.asked = [];
    g.ui.choice = (text, opts) => { g.asked.push({ text, opts }); };
    g.ui.toast = (t) => told.push(t);
    g.told = told;
    Object.assign(g.entities, { groundY: () => 30, pathBudget: 0, packs: [], makeEnt: (kind, model, x, y, z, o) => ({ kind, model, body: { pos: { x, y, z }, vel: { x: 0, y: 0, z: 0 } }, ...o }), remove() {} });
    g.live = new Live(g); g.mode = 'explore';
    g.player.body.pos.x = 700; g.player.body.pos.z = 690;
    until(g, at(5, 13.1));
    for (const id of ['hollin_raid', 'carne_raid', 'sunlight', 'momon_registers']) (g.S.eventAsked ||= {})[id] ??= 1;
    (g.S[mark] ||= {}).hamsuke = g.S.t;
    return g;
  };
  const go = (g, x, z) => { g.player.body.pos.x = x; g.player.body.pos.z = z; };
  for (const mark of ['eventAsked', 'eventSkip']) {
    const g = fresh(mark);
    go(g, W.x, W.z + 15);
    g.live.check();
    assert.equal(g.asked.length, 0, 'nobody is there yet at one');
    until(g, at(5, 13.7));
    g.live.check(); g.live.check();
    assert.equal(g.asked.length, 1, 'put to you once, now that it is going on');
    assert.match(g.asked[0].text, /It is happening now/);
    g.asked[0].opts[0].fn();
    assert.equal(g.live.run?.ev.id, 'hamsuke');
    assert.equal(g.live.run.why, 'joined');
    g.live.update(0.1);
    assert.ok(g.live.run.actors.momon, 'and Momon is there');
    assert.ok(g.told.some((t) => /Momon is about \d+ blocks to the south/.test(t)), g.told.join(' | '));
    // you wander off, and come back
    go(g, 700, 690); g.live.update(0.1);
    assert.equal(g.live.run, null);
    g.live.check();
    assert.equal(g.asked.length, 1, 'not out here');
    go(g, W.x, W.z + 15); g.live.check();
    assert.equal(g.asked.length, 2, 'back at the hollow: put to you again');
    g.asked[1].opts[1].fn(); // carry on as usual
    g.live.check();
    assert.equal(g.asked.length, 2);
  }
});

test('Hamsuke of your guild is not in the hollow for Momon to tame, whatever became of the flag', async () => {
  const { hamsukeBeaten } = await import('../js/sim/director.js');
  const g = makeGame();
  assert.equal(hamsukeBeaten(g), null);
  g.S.npcs.hamsuke = { id: 'hamsuke', name: 'Hamsuke', alive: true, guildNPC: true };
  assert.equal(hamsukeBeaten(g), 'joined');
});

test('every event opens on its turning point: a short opening, that you see from its first moment', async () => {
  const { LIVE } = await import('../js/sim/live_events.js');
  const { Live, OPENING } = await import('../js/game/live.js');
  const { EVENT_BY_ID } = await import('../js/sim/director.js');
  const g = makeGame();
  for (const id of Object.keys(LIVE)) {
    for (const why of [null, ...Object.keys(EVENT_BY_ID[id].altScene || {})]) {
      const def = LIVE[id](g, why), m = def.beats.map((b) => b.m), turn = def.beats.findIndex((b) => b.scene);
      assert.ok(m[0] < 0 && -m[0] <= OPENING, `${id}: opens ${-m[0]} minutes before its turning point`);
      for (let i = 1; i < m.length; i++) assert.ok(m[i] >= m[i - 1], `${id}: beats in order`);
      for (let i = 1; i <= turn; i++) assert.ok(m[i] - m[i - 1] <= 10, `${id}: nothing for ${m[i] - m[i - 1]} minutes before ${m[i]}`);
      assert.equal(m[turn], 0);
    }
  }
  // there as it begins: its people come in, their first words said, and it goes at the time the story has it
  g.live = new Live(g); g.mode = 'explore';
  const ev = EVENT_BY_ID.hamsuke, opening = -LIVE.hamsuke(g, null).beats[0].m * 60;
  until(g, ev.t - opening);
  g.S.eventJoin = { hamsuke: g.S.t };
  assert.ok(g.live.start(ev, null));
  assert.equal(g.live.run.t0, ev.t);
  assert.equal(g.live.run.i, 0);
});

test('Six Arms in the royal capital: put to you once the brothel raid is over, near it or not; you see it only near the warehouse', async () => {
  const { dueSoon, EVENT_BY_ID } = await import('../js/sim/director.js');
  const { LIVE } = await import('../js/sim/live_events.js');
  const ev = EVENT_BY_ID.six_arms, raid = EVENT_BY_ID.brain_raid;
  assert.ok(ev.t > raid.t && ev.t < at(57, 22), 'after the brothel raid, before the wall of flame');
  const g = makeGame();
  const started = [];
  g.scenes = { active: null, clearActors() {}, start(id) { started.push(id); return false; } };
  until(g, at(57, 20.5));
  g.mode = 'explore';
  assert.notEqual(dueSoon(g, at(57, 21.3))?.ev.id, 'six_arms', 'not before the brothel raid is over, in the borderlands either');
  g.S.abroad = { region: 'capital' }; g.city = { region: 'capital', gen: { placeAt: () => 'capital', regionName: () => 'Re-Estize', flagged: () => [] } };
  assert.notEqual(dueSoon(g, at(57, 20.9))?.ev.id, 'six_arms', 'not before the brothel raid is over');
  g.player.body.pos.x = 30; g.player.body.pos.z = 40; // across the city from the warehouse
  until(g, at(57, 21.05));
  assert.notEqual(dueSoon(g, g.S.t)?.ev.id, 'six_arms', 'not before it begins');
  until(g, ev.t - 20 * 60);
  assert.equal(how(g, 'brain_raid'), 'story');
  assert.deepEqual(started, ['brain_raid'], 'the brothel raid is seen anywhere in the city');
  const far = dueSoon(g, g.S.t);
  assert.equal(far?.ev.id, 'six_arms', 'across the city: put to you all the same (the Chronicle opens on it)');
  assert.equal(far.near, false);
  assert.equal(far.how, null, 'and no part of it: no reason to give');
  g.setFlag('raid.joined', 1);
  const due = dueSoon(g, g.S.t);
  assert.equal(due?.ev.id, 'six_arms');
  assert.match(due.how, /brothel/, 'you went into the brothel with them: told why it concerns you');
  g.setFlag('raid.joined', 0);
  g.player.body.pos.x = 150; g.player.body.pos.z = 150;
  assert.equal(dueSoon(g, g.S.t)?.near, true, 'in the warehouses\' part of the city: near enough, asked there');
  assert.equal(dueSoon(g, g.S.t).how, null);
  assert.match(ev.tease(g, null), /warehouse/);
  g.S.eventSkip = { six_arms: g.S.t };
  g.player.body.pos.x = 30; g.player.body.pos.z = 40;
  // far off in the city it goes by without you, as the story has it
  until(g, at(57, 21.8));
  assert.equal(how(g, 'six_arms'), 'story');
  assert.ok(!started.includes('six_arms'));
  assert.ok(g.S.flags['sixarms.broken']);
  assert.ok(g.S.chronicle.some((c) => /kills Zero/.test(c.text) && c.spoiler));

  // there, by the warehouse: its scene
  const h = makeGame(), seen = [];
  h.scenes = { active: null, clearActors() {}, start(id) { seen.push(id); return false; } };
  until(h, at(57, 20.5));
  h.mode = 'explore'; h.S.abroad = { region: 'capital' }; h.city = { region: 'capital', gen: { placeAt: () => 'capital', regionName: () => 'Re-Estize', flagged: () => [] } };
  h.player.body.pos.x = 124; h.player.body.pos.z = 205;
  until(h, at(57, 21.8));
  assert.deepEqual(seen, ['brain_raid', 'six_arms']);

  // Brain's part: dead, or away with you
  h.setFlag('brain.dead', 1);
  assert.equal(ev.needs(h), 'no_brain');
  h.setFlag('brain.dead', 0); h.S.npcs.brain = { id: 'brain', alive: true, inParty: true }; h.S.abroad = null;
  assert.equal(ev.needs(h), 'with_you');
  h.S.abroad = { region: 'capital' };
  assert.equal(ev.needs(h), null, 'with you in the capital, he is there');

  // its beats are all timed; Brain stands in the lane unless he is with you; Climb and Lockmeier beat Succulent only
  // if you did not
  const keys = (d) => d.beats.flatMap((b) => (b.put || []).map((q) => q[0]));
  assert.ok(!keys(LIVE.six_arms(h, null)).includes('brain'), 'with you, he is not put in the lane');
  delete h.S.npcs.brain;
  assert.ok(keys(LIVE.six_arms(h, null)).includes('brain'), 'as in the story, he is');
  const def = LIVE.six_arms(h, null), shown = [];
  assert.ok(def.beats.every((b) => Number.isFinite(b.m)) && def.beats.filter((b) => b.scene).length === 1);
  const L = { beat: (b) => shown.push(b) };
  const succ = def.beats.filter((b) => b.do);
  for (const b of succ) b.do(h, L, false);
  assert.equal(shown.length, 2);
  h.setFlag('sixarms.succulent', 'you'); shown.length = 0;
  for (const b of succ) b.do(h, L, false);
  assert.equal(shown.length, 0);
});

test('an event is put to you wherever you are; far off, you are told if it concerns you: by the story, by your people, by what you carry or by what you have done', async () => {
  const { dueSoon, EVENT_BY_ID, vicinity } = await import('../js/sim/director.js');
  const { INVOLVES, LIVE } = await import('../js/sim/live_events.js');
  const { PLACES } = await import('../js/world/geo.js');
  // every event you can see has its reasons
  for (const id of Object.keys(LIVE)) assert.equal(typeof INVOLVES[id], 'function', id);
  const g = makeGame();
  until(g, at(1, 9.82));
  g.mode = 'explore';
  // the raid on Carne at 10:00: far off on the road, nothing; near Carne, asked
  const f = dueSoon(g, g.S.t);
  assert.equal(f?.ev.id, 'carne_raid', 'far away: put to you all the same (the Chronicle opens on it)');
  assert.equal(f.near, false);
  assert.equal(f.how, null, 'and none of yours there: no reason to give');
  const def = EVENT_BY_ID.carne_raid.live(g, null);
  g.player.body.pos.x = PLACES.carne.x + vicinity(def) - 10; g.player.body.pos.z = PLACES.carne.z;
  assert.equal(dueSoon(g, g.S.t)?.ev.id, 'carne_raid');
  assert.equal(dueSoon(g, g.S.t).near, true, 'near: asked there');
  assert.equal(dueSoon(g, g.S.t).how, null, 'near: no other reason needed');
  // far again, but Enri travels with you: asked, and told why
  g.player.body.pos.x = 1000; g.player.body.pos.z = 20;
  g.S.npcs.enri.inParty = true;
  const d = dueSoon(g, g.S.t);
  assert.equal(d?.ev.id, 'carne_raid');
  assert.match(d.how, /Enri.*travels with you/);
  g.S.npcs.enri.inParty = false;
  // of your guild counts as well
  g.S.npcs.enri.guildNPC = true;
  assert.match(dueSoon(g, g.S.t)?.how || '', /of your guild/);
  g.S.npcs.enri.guildNPC = false;
  // by the story: you started at Carne's forest edge
  g.S.origin = 'carne';
  assert.match(dueSoon(g, g.S.t)?.how || '', /living at the forest/);
  g.S.origin = 'road';
  assert.equal(dueSoon(g, g.S.t)?.how, null);
  // what you carry: the Crown of Wisdom puts the Dance of Death to you from anywhere
  const h = makeGame();
  until(h, at(6, 20.92));
  h.mode = 'explore';
  assert.equal(dueSoon(h, h.S.t)?.how ?? null, null);
  h.S.inv.push({ id: 'crown_wisdom', n: 1 });
  const dd = dueSoon(h, h.S.t);
  assert.equal(dd?.ev.id, 'dance_of_death');
  assert.match(dd.how, /Crown of Wisdom/);
  // what you have done: heard of the lights in the cemetery
  h.S.inv.pop(); h.S.heard.cemetery_lights = h.S.t;
  assert.match(dueSoon(h, h.S.t)?.how || '', /lights in the cemetery/);
  // far off, the Chronicle opens on it, and says why
  const { Live } = await import('../js/game/live.js');
  let opened = null;
  h.ui.openChronicle = (id, why) => { opened = [id, why]; };
  h.live = new Live(h);
  h.live.check();
  assert.equal(opened?.[0], 'dance_of_death');
  assert.match(opened[1], /you heard about the lights in the cemetery/);
  assert.ok(h.S.eventAsked.dance_of_death != null, 'asked once');
});

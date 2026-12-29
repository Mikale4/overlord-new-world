// Those of the story who served you and were let go take to the road instead of leaving the world (sim/roamers.js):
// released from your guild, driven out of your lair, or from a save made before this.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const CH = await import('../js/rpg/character.js');
const LR = await import('../js/rpg/lair.js');
const RO = await import('../js/sim/roamers.js');
const Q = await import('../js/sim/quests.js');
const { spawnFrieren } = await import('../js/sim/frieren.js');
const { buildDialogue } = await import('../js/game/dialogue.js');

function makeGame(race = 'human') {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {}, dropLoc() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race, cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  g.player.body.pos.x = 1000; g.player.body.pos.z = 20; // far from every event
  return g;
}
const guild = (g) => {
  g.S.guild = { name: 'Test Guild', base: 'er_forsale_a', founded: 0, members: [], npcBudgetUsed: 0 };
  g.guildHome = () => ({ place: 'erantel', home: 'er_forsale_a' });
  g.assignGuildRooms = () => {};
};
// the troll in the Old Iron Mine beaten (its group killed): the mine can be your lair (a troll's)
function takeMine(g) {
  g.S.locKilled.mine = [Q.LOCATIONS.mine.groups.findIndex((x) => x.some(([m]) => m === 'troll'))];
  return g.claimLair('mine');
}
const labels = (g, id) => (buildDialogue(g, 'npc', { npc: g.S.npcs[id], ent: null })?.opts || []).map((o) => o.label);
const pick = (d, re) => d.opts.find((o) => re.test(o.label));

test('every haunt is a real place on the borderlands map, by a road', () => {
  for (const id of ['hamsuke', 'brain', 'clementine', 'zenberu', 'gondo', 'hekkeran', 'imina', 'roberdyck', 'arche']) {
    const st = RO.stopsOf(id);
    assert.ok(st.length >= 3, id);
    for (const s of st) assert.ok(Number.isFinite(s.x) && Number.isFinite(s.z) && s.x > 0 && s.x < 1024 && s.z > 0 && s.z < 1024 && s.place, `${id} ${JSON.stringify(s)}`);
  }
});

test('Brain released from your guild takes to the road with all he learned, and can be met and asked back', () => {
  const g = makeGame(), S = g.S;
  guild(g);
  const c = g.joinStory('brain', true);
  assert.ok(c && S.party.includes('brain') && S.guild.members.includes('brain'));
  c.equip.acc1 = 'ring_protection';
  const lvl = CH.totalLevel(c), aff = S.npcs.brain.aff || 0;
  g.player.body.pos.x = 760; g.player.body.pos.z = 600; // let go by E-Rantel
  g.releaseMade('brain');
  const n = S.npcs.brain;
  assert.ok(n.alive, 'not gone from the world');
  assert.ok(n.roamer && n.traveler === c, 'on the road, with the build he served you with');
  assert.equal(n.traveler.equip.acc1, 'ring_protection', 'and what he wore');
  assert.ok(!S.companions.brain && !S.made.brain && !S.party.includes('brain') && !S.guild.members.includes('brain'));
  assert.ok(!n.guildNPC && n.sched === 'wander');
  assert.equal(n.lvl, lvl);
  assert.equal(n.aff, aff - 5, 'he thinks a little less of you for it');
  assert.equal(n.place, 'erantel', 'he starts from the haunt nearest where you let him go');
  assert.ok(Math.hypot(n.route.x - 750, n.route.z - 597) < 1);
  assert.ok(S.journal.some((j) => /takes to the road/.test(j.text || j)));
  // met on the road
  const L = labels(g, 'brain');
  assert.ok(L.includes('Travel with me') && L.includes('Come back to my guild'), L.join(', '));
  // travels with you; let go again, back on the road (not gone)
  assert.equal(g.recruit(n), null);
  assert.ok(S.party.includes('brain') && S.companions.brain === c && !n.traveler);
  g.dismiss('brain', true);
  assert.ok(n.roamer && n.traveler === c && !S.companions.brain && n.alive);
  // and back to the guild, as he was
  assert.equal(g.guestJoin('brain', 'guild'), null);
  assert.ok(S.guild.members.includes('brain') && S.companions.brain === c && n.guildNPC && !n.roamer && !n.traveler);
  assert.ok(S.made.brain?.story);
  assert.equal(CH.totalLevel(S.companions.brain), lvl, 'no levels added again');
  assert.equal(g.joinStory('brain'), null, 'one Brain');
});

test('the road: they walk from haunt to haunt by day, stay a while at each, and camp at night', () => {
  const g = makeGame(), S = g.S;
  guild(g);
  g.joinStory('hamsuke', false);
  g.releaseMade('hamsuke');
  const n = S.npcs.hamsuke, r = n.route, st = RO.stopsOf('hamsuke');
  assert.ok(n.roamer && st.some((s) => s.x === r.x && s.z === r.z));
  // night: nobody moves
  S.t = 10 * DAY + 22 * HOUR;
  r.rest = 0; r.stop = 2;
  const before = { x: r.x, z: r.z };
  RO.roamHour(S, 22);
  assert.deepEqual({ x: r.x, z: r.z }, before, 'camped at night');
  // day: a step toward the next haunt, no more than 30 at a time
  S.t = 11 * DAY + 9 * HOUR;
  RO.roamHour(S, 9);
  const moved = Math.hypot(r.x - before.x, r.z - before.z);
  assert.ok(moved > 0 && moved <= 31, `moved ${moved}`);
  RO.roamHour(S, 9);
  assert.equal(Math.hypot(r.x - before.x, r.z - before.z), moved, 'once an hour');
  // on until they arrive, then they stay a while
  let h = 10, day = 11;
  for (let i = 0; i < 200 && n.place !== st[2].place; i++) { S.t = day * DAY + h * HOUR; RO.roamHour(S, h); if (++h >= 20) { h = 7; day++; } }
  assert.equal(n.place, st[2].place, 'got there');
  assert.ok(r.rest >= 4, 'and stays a while');
  assert.notEqual(r.stop, 2, 'before going on somewhere else');
  // talking to you, they wait
  const at = { x: r.x, z: r.z, rest: r.rest };
  S.t = (day + 1) * DAY + 8 * HOUR;
  RO.roamHour(S, 8, (id) => id === 'hamsuke');
  assert.deepEqual({ x: r.x, z: r.z, rest: r.rest }, at);
});

test('driven out of your lair: they take to the road sorer, and a gift mends it', () => {
  const g = makeGame('troll'), S = g.S;
  assert.ok(takeMine(g));
  const c = g.joinStory('zenberu', false);
  assert.ok(c && LR.members(S).includes('zenberu'), 'he lives in the lair');
  S.npcs.zenberu.aff = 5;
  g.lairGone('zenberu', 'Driven out of your lair');
  const n = S.npcs.zenberu;
  assert.ok(n.alive && n.roamer && n.traveler === c && !LR.members(S).includes('zenberu'));
  assert.equal(n.aff, -10);
  const L = labels(g, 'zenberu');
  assert.ok(!L.includes('Travel with me') && !L.includes('Come back to my lair'), 'not after that');
  assert.ok(L.includes('Offer a gift'), L.join(', '));
  n.aff = 1; // (as gifts would)
  assert.ok(labels(g, 'zenberu').includes('Come back to my lair'));
  // killed in the lair, someone of the story is dead, not on the road
  const g2 = makeGame('troll');
  takeMine(g2);
  g2.joinStory('zenberu', false);
  g2.lairGone('zenberu', 'Killed in a raid', true);
  assert.ok(!g2.S.npcs.zenberu.alive && !g2.S.npcs.zenberu.roamer);
});

test('a save from before this: whoever of the story you released is back on the road when it loads', () => {
  const g = makeGame(), S = g.S;
  guild(g);
  const c = g.joinStory('clementine', false);
  // as the old release left them: gone, marked released, the build still kept
  S.made.clementine.gone = 'released';
  S.npcs.clementine.alive = false;
  S.guild.members = S.guild.members.filter((x) => x !== 'clementine');
  assert.deepEqual(RO.backOnRoad(S), ['clementine']);
  const n = S.npcs.clementine;
  assert.ok(n.alive && n.roamer && n.traveler === c && !S.made.clementine && !S.companions.clementine);
  assert.deepEqual(RO.backOnRoad(S), [], 'once');
  // someone you made yourself stays released
  S.made.wren = { method: 'guild', gone: 'released' };
  S.npcs.wren = { id: 'wren', alive: false };
  S.companions.wren = CH.newCharacter({ id: 'wren', name: 'Wren', race: 'human', cls: 'fighter' });
  assert.deepEqual(RO.backOnRoad(S), []);
  assert.equal(S.npcs.wren.alive, false);
});

test('Frieren let go from your guild goes back to her own road, not a roamer\'s', () => {
  const g = makeGame(), S = g.S;
  guild(g);
  const n = spawnFrieren(S);
  n.met = true;
  assert.equal(g.guestJoin('frieren', 'guild'), null);
  assert.ok(n.guildNPC && S.made.frieren);
  g.releaseMade('frieren');
  assert.ok(n.alive && n.traveler && !n.roamer && !n.guildNPC && !S.made.frieren && !S.guild.members.includes('frieren'));
  assert.equal(n.role, 'mage');
  assert.equal(n.title, 'Wandering Mage');
  assert.ok(Array.isArray(n.route.queue));
});

test('townspeople say where the guests were last seen, and it goes on your map for a day (#479)', async () => {
  const SEE = await import('../js/sim/sightings.js'), { spawnHellsing, dieFor } = await import('../js/sim/hellsing.js'), J = await import('../js/sim/jujutsu.js');
  const { spawnTrapTrick } = await import('../js/sim/traptrick.js');
  const g = makeGame(), S = g.S;
  for (const id of J.PAIR) J.spawnSorcerer(S, id);
  spawnHellsing(S); spawnFrieren(S); spawnTrapTrick(S);
  const folk = Object.values(S.npcs).find((n) => n.place === 'erantel' && n.role === 'innkeeper' && n.alive);
  assert.ok(folk, 'an innkeeper');
  const menu = () => pick(buildDialogue(g, 'npc', { npc: folk, ent: null }), /looking for a traveller/).fn();
  for (const re of [/^Satoru Gojo \(/, /^Ryomen Sukuna \(/, /^Frieren \(/, /^Trap Trick \(/]) assert.ok(pick(menu(), re), String(re));
  const gojo = S.npcs.gojo;
  Object.assign(gojo.route, { x: 471, z: 472, rest: 6 });
  let d = pick(menu(), /Gojo/).fn();
  assert.match(d.text, /last seen near Carne Village, and in no hurry to leave/);
  assert.match(d.text, /paces [a-z-]+ of here/);
  assert.match(d.text, /on your map/);
  assert.deepEqual(SEE.spotsOn(S, 'world').map((m) => [m.id, m.x, m.z]), [['gojo', 471, 472]]);
  // on the road: which way he is walking
  Object.assign(gojo.route, { x: 540, z: 520, rest: 0, stop: 1 });
  S.t = 2 * DAY + 12 * HOUR;
  assert.match(SEE.lastSeen(S, 'gojo').text, /on the road .*, walking to the Roadside Waystation/);
  assert.equal(SEE.spotsOn(S, 'world').length, 0, 'a day old: gone from the map');
  // Hellsing dead: where, and how many hours until he is up again
  const hs = S.npcs.hellsing;
  dieFor(g, hs, 'red_lady');
  hs.grave.back = S.t + 14 * HOUR;
  assert.match(SEE.lastSeen(S, 'hellsing').text, /He's dead: killed .* in about 14 hours, right where he fell/);
  // Trap Trick by day: where she will be tonight
  assert.match(SEE.lastSeen(S, 'trap_trick').text, /Tonight, from eight, try /);
  // with you, or played by you: nobody to look for
  S.party.push('gojo'); S.companions.gojo = gojo.traveler;
  assert.ok(!SEE.strangers(S).includes('gojo'));
  // someone with another player
  Object.assign(S.npcs.frieren, { inParty: true, fellow: 'k2' });
  assert.match(SEE.lastSeen(S, 'frieren', (k) => (k === 'k2' ? 'Dada' : null)).text, /travelling with Dada/);
});

// Headless tests of the game layer: a real Game object with the renderer, entities and UI stubbed out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { teachJobs, job } from './when.mjs';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { Entities } = await import('../js/game/entities.js');
const CH = await import('../js/rpg/character.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const { PERSONAL } = await import('../js/sim/quests.js');
const { buildDialogue } = await import('../js/game/dialogue.js');

function makeGame(cfg = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 0, y: 30, z: 0 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road', ...cfg });
  return g;
}

test('new game starts at level 1 with starter gear and a save', () => {
  const g = makeGame();
  assert.equal(CH.totalLevel(g.S.player), 1);
  assert.equal(g.S.player.equip.main, 'longsword_crude');
  assert.ok(g.S.board.length > 0, 'guild board is populated');
  assert.ok(store.get('overlord_nw_save_auto'), 'autosaved');
  assert.equal(g.mode, 'explore');
});

test('the canon timeline runs on its own for 200 days', () => {
  const g = makeGame();
  g.player.body.pos.x = 1000; g.player.body.pos.z = 20; // far from every event
  g.advanceTime(200 * DAY);
  const S = g.S;
  for (const id of ['carne_raid', 'clementine', 'hideout_massacre', 'massacre', 'sorcerer_kingdom', 'guild_reform']) assert.ok(S.arcsDone[id], 'event fired: ' + id);
  assert.equal(S.flags['erantel.sorcerer'], 1);
  assert.ok(S.nations.sorcerer.exists, 'the Sorcerer Kingdom exists');
  assert.equal(S.npcs.emmot_father.alive, false, 'canon deaths happen off-screen');
  assert.ok(S.chronicle.length > 20);
  assert.ok(S.chronicle.every((c) => !c.seen), 'nothing was witnessed by a player who was far away');
  assert.ok(S.rumors.length > 10);
  assert.equal(Math.floor(S.t / DAY), 200);
});

test('a player can change canon: saving the Swords of Darkness', () => {
  const g = makeGame();
  g.setFlag('swords.saved', 1); g.setFlag('clementine.dead', 1);
  g.player.body.pos.x = 1000; g.player.body.pos.z = 20;
  g.advanceTime(8 * DAY);
  assert.equal(g.S.npcs.peter.alive, true);
});

test('personal quest: accept, fulfil and turn in', () => {
  const g = makeGame();
  const P = PERSONAL.enri_herbs;
  g.acceptQuest({ ...P, id: 'pq_enri_herbs', pid: 'enri_herbs', state: 'active', progress: 0 });
  CH.invAdd(g.S.inv, 'enfine_herb', 5);
  const coin = g.S.coin;
  const q = g.S.quests[0];
  g.completeQuest(q);
  assert.equal(g.S.coin, coin + P.reward.coin);
  assert.equal(CH.invCount(g.S.inv, 'enfine_herb'), 0);
  assert.ok(g.S.questsDone.includes('enri_herbs'));
  assert.ok(g.S.npcs.enri.aff > 0);
});

test('guild registration, board quest and promotion points', () => {
  const g = makeGame();
  const n = g.S.npcs.guild_clerk;
  let node = buildDialogue(g, 'npc', { npc: n });
  const reg = node.opts.find((o) => /register/.test(o.label));
  reg.fn();
  assert.equal(g.S.rank, 'copper');
  const q = g.S.board.find((x) => x.kind === 'bring' && x.rank === 'copper');
  g.acceptQuest(q);
  CH.invAdd(g.S.inv, q.target.item, q.target.n);
  node = buildDialogue(g, 'npc', { npc: n });
  const rep = node.opts.find((o) => o.label.startsWith('Report'));
  assert.ok(rep, 'can report the finished request');
  rep.fn();
  assert.ok(g.S.rankPts > 0);
});

test('economy: buying moves supply and prices, selling pays', () => {
  const g = makeGame();
  g.S.coin = 10000;
  const npc = g.S.npcs.smith_er;
  const p0 = g.buyPrice('longsword_iron', npc);
  for (let i = 0; i < 6; i++) assert.equal(g.buy('longsword_iron', 1, npc), null);
  assert.ok(g.buyPrice('longsword_iron', npc) > p0, 'prices rise as stock is bought up');
  const c = g.S.coin;
  assert.equal(g.sell('longsword_iron', 1, npc, {}), null);
  assert.ok(g.S.coin > c);
});

test('crime: witnessed theft creates a bounty and memories', () => {
  const g = makeGame();
  const victim = g.S.npcs.smith_er;
  g.entities.witnesses = () => [{ npcId: 'general_er' }];
  g.entities.seesCrime = () => true;
  assert.equal(g.crime('theft', 'erantel', victim, 'stole a sword', 40), true);
  assert.equal(g.S.bounty.erantel, 40);
  assert.ok(g.S.npcs.general_er.mem.length > 0);
  assert.ok(g.S.player.karma < 0);
  g.jail(1, 'erantel');
  assert.equal(g.S.bounty.erantel, 0);
});

test('crime: who sees a quiet crime depends on where they look, how near, the dark and your stealth', () => {
  const g = makeGame();
  const P = { x: 0, y: 30, z: 0 };
  const at = (x, z, yaw) => ({ body: { pos: { x, y: 30, z } }, yaw });
  const E = new Entities(g);
  const front = E.crimeSeenChance(at(0, 2, Math.PI), P, 11, false); // two paces off, facing you
  const back = E.crimeSeenChance(at(0, 6, 0), P, 11, false); // six paces off, back to you
  assert.ok(front > 0.98, 'someone close and facing you sees it: ' + front.toFixed(3));
  assert.ok(back < 0.4, 'someone further off with their back turned may well not: ' + back.toFixed(3));
  assert.equal(E.crimeSeenChance(at(0, 6, 0), P, 20, true), 1, 'violence is seen by anyone who could see it');
  const side = (night) => { g.S.t = Math.floor(g.S.t / 86400) * 86400 + (night ? 23 : 12) * 3600; return E.crimeSeenChance(at(5, 0, 0), P, 11, false); };
  assert.ok(side(true) < side(false), 'the dark hides you');
  const plain = E.crimeSeenChance(at(5, 0, 0), P, 11, false);
  g.S.player.classes.thief = 1;
  assert.ok(E.crimeSeenChance(at(5, 0, 0), P, 11, false) < plain, 'a thief is harder to catch');
});

test('property, guild founding and a custom guild NPC', () => {
  const g = makeGame();
  g.S.coin = 50000;
  assert.ok(g.foundGuild('Test') , 'cannot found a guild without meeting requirements');
  g.S.house = 'er_forsale_b';
  for (let i = 0; i < 12; i++) { g.S.player.pendingLevels++; CH.addClassLevel(g.S.player, 'fighter'); }
  g.S.rank = 'iron';
  assert.equal(g.foundGuild('Lanterns of Tob'), null);
  assert.equal(g.S.guild.name, 'Lanterns of Tob');
  teachJobs(g.S.player);
  assert.equal(g.createNPC('guild', { name: 'Sable', race: 'dark_elf', sex: 'f', cls: job('ranger'), lvl: 5, type: 'guard', personality: 'quiet', bio: 'Made by you.' }).err, null);
  const id = g.S.guild.members[0];
  assert.equal(CH.totalLevel(g.S.companions[id]), 5);
  assert.equal(g.S.npcs[id].home, 'er_forsale_b');
  assert.equal(g.S.made[id].job, 'guard', 'guards the guild base');
  assert.ok(!g.S.party.includes(id));
  assert.equal(g.setJob(id, 'fighter'), null);
  assert.ok(g.S.party.includes(id), 'and joins the party when told to fight');
  assert.match(g.createNPC('guild', { name: 'Too Big', race: 'human', cls: 'fighter', type: 'fighter', lvl: 40 }).err, /Level must be/);
});

test('save and load round-trip', () => {
  const g = makeGame();
  g.S.coin = 777; g.S.flags.test = 1;
  g.world.setBlock(500, 40, 500, 1);
  assert.equal(g.save('2'), true);
  g.S.coin = 0;
  g.load('2');
  assert.equal(g.S.coin, 777);
  assert.equal(g.S.flags.test, 1);
  assert.equal(g.world.getBlock(500, 40, 500), 1, 'world edits persist');
});

test('heteromorph acceptance changes once E-Rantel becomes the Sorcerer Kingdom', () => {
  const g = makeGame({ race: 'skeleton', cls: 'mage' });
  const er = g.world.plan.meta.market?.center || { x: 745, z: 700 };
  g.player.body.pos.x = er.x; g.player.body.pos.z = er.z;
  assert.equal(g.acceptance(), 'hostile');
  g.S.flags['erantel.sorcerer'] = 1;
  assert.equal(g.acceptance(), 'shunned');
  assert.ok(g.exposed() > 0.5);
  CH.invAdd(g.S.inv, 'hood_mask', 1);
  CH.equipItem(g.S.player, g.S.inv, 'hood_mask');
  assert.ok(g.exposed() < 0.5, 'a mask hides what you are');
});

test('a disguised vampire: the hood alone gets you served and hired, hood, cloak and heavy armour hide you outright', () => {
  const g = makeGame({ race: 'vampire', cls: 'fighter' });
  const er = g.world.plan.meta.market?.center || { x: 745, z: 700 };
  g.player.body.pos.x = er.x; g.player.body.pos.z = er.z;
  assert.equal(g.acceptance(), 'hostile');
  const wear = (id) => { CH.invAdd(g.S.inv, id, 1); assert.equal(CH.equipItem(g.S.player, g.S.inv, id), null, id); };
  for (const s of ['head', 'body', 'cloak']) g.S.player.equip[s] = null;
  wear('hood_mask');
  assert.equal(g.exposed(), 0.3);
  assert.ok(!(g.exposed() > 0.3), 'not past the line shops, the guild and hired swords draw ("I don\'t work for monsters")');
  wear('cloak');
  assert.equal(g.exposed(), 0.2);
  wear('banded_iron'); // heavy armour, level 1
  assert.equal(CH.disguiseLevel(g.S.player), 0.95);
  assert.equal(g.exposed(), 0.05);
  // the townsfolk never put it together: no stare builds up however long you stand among them
  assert.equal(g.placeAt(), 'erantel');
  g.S.t = 2 * DAY + 12 * 3600; // midday
  const P = g.player.body.pos, folk = ['w', 'x', 'y', 'z'].map((id, i) => ({ npcId: id, body: { pos: { x: P.x + 8 - i * 2, y: P.y, z: P.z } } }));
  let crowd = folk.slice(1); // x, y and z: 6, 4 and 2 paces off
  g.entities.witnesses = () => crowd;
  const toasts = []; g.ui.toast = (t) => toasts.push(t);
  const secs = (n) => { for (let i = 0; i < n && !g.alarm; i++) g.exposureCheck(); };
  // the townsfolk never put it together: no stare builds up however long you stand among them
  g.exposeT = 0; secs(600);
  assert.equal(g.exposeT, 0);
  assert.equal(g.alarm, undefined);
  // hood and cloak, no heavy armour: three people need a couple of minutes' good look by day; two never see through it
  g.S.player.equip.body = 'leather_armor';
  assert.equal(g.exposed(), 0.2);
  crowd = folk.slice(1, 3); secs(600);
  assert.equal(g.alarm, undefined, 'two onlookers never see through a hood and cloak');
  assert.equal(g.stareView(), null, 'and no stare meter shows');
  crowd = folk; secs(75); // four now: the three nearest count, and wear the meter
  assert.equal(g.alarm, undefined, 'not inside a minute and more');
  assert.ok(toasts.some((t) => /second looks/.test(t)), 'a warning before it comes to shouting');
  let sv = g.stareView();
  assert.ok(sv.fill > 0.5 && sv.fill < 1 && !sv.cried, `the stare meter, past half: ${sv.fill}`);
  assert.deepEqual(sv.who.map((e) => e.npcId), ['z', 'y', 'x'], 'over the three nearest who can see you');
  // step out of sight and the stare fades
  const half = g.exposeT; crowd = []; secs(5);
  assert.ok(g.exposeT < half, 'glimpses are forgotten');
  assert.deepEqual(g.stareView().who, [], 'nobody looking: the fading meter goes over your own head');
  crowd = folk.slice(1); secs(300);
  assert.ok(g.alarm, 'but linger in a crowd and they see what you are');
  sv = g.stareView();
  assert.ok(sv.cried && sv.fill === 1 && sv.who.length === 3, '"!" over the ones who cried out');
  g.stareCry = null;
  // with nothing hiding you, they see it at once
  g.alarm = undefined; g.exposeT = 0;
  for (const s of ['head', 'cloak']) g.S.player.equip[s] = null;
  let n = 0; while (!g.alarm && n < 10) { g.exposureCheck(); n++; }
  assert.ok(g.alarm && n <= 2, `undisguised: seen in ${n} s`);
});

test('resting restores, and time advances honestly; something of the story about to happen wakes you to ask', async () => {
  const g = makeGame();
  g.S.t = 20 * DAY; // a quiet stretch: nothing of the story for days
  g.S.player.hp = 5;
  const t = g.S.t;
  g.rest(8, true, 'bed');
  assert.equal(Math.round((g.S.t - t) / HOUR), 8);
  assert.equal(g.S.player.hp, CH.derived(g.S.player).maxHp);
  // the first army at the lake (day 33, 07:00): asleep by the lake, you are woken an hour or so before it to be
  // asked; asleep far from it, and none of it yours, you sleep through
  const { PLACES } = await import('../js/world/geo.js');
  for (const near of [true, false]) {
    const h = makeGame(), toasts = [];
    h.ui.toast = (m) => toasts.push(m);
    if (near) { h.player.body.pos.x = PLACES.greenclaw.x + 40; h.player.body.pos.z = PLACES.greenclaw.z; }
    h.S.t = 32 * DAY + 20 * HOUR;
    h.rest(12, true, 'bed');
    if (near) {
      assert.ok(h.S.t < 33 * DAY + 7 * HOUR, 'woken before it');
      assert.ok(toasts.some((m) => /You are woken: something of the story is happening/.test(m)));
    } else assert.ok(!toasts.some((m) => /You are woken/.test(m)), 'far away, it does not wake you');
  }
});

test('companions wait where told and leave battles until called back', () => {
  const g = makeGame();
  const n = Object.values(g.S.npcs).find((x) => x.recruit && !x.recruit.wage) || Object.values(g.S.npcs).find((x) => x.role === 'adventurer');
  n.recruit ||= { cls: 'fighter', lvl: 1, aff: -100 };
  assert.equal(g.recruit(n, 0), null);
  assert.equal(g.partyChars().length, 2);
  g.companionWait(n.id, 'here');
  assert.ok(g.S.companions[n.id].waitAt, 'waiting');
  assert.equal(g.partyChars().length, 1, 'a waiting companion does not fight or share experience');
  assert.ok(g.S.party.includes(n.id), 'but is still in your party');
  g.companionFollow(n.id);
  assert.equal(g.partyChars().length, 2);
});

test('romance: courting, confessing, engagement and a wedding', () => {
  const g = makeGame({ attrs: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 18 } });
  const n = Object.values(g.S.npcs).find((x) => x.role === 'barmaid' || x.role === 'shopkeeper');
  const pick = (node, re) => { const o = node.opts.find((x) => re.test(x.label)); assert.ok(o, `option ${re} in ${node.opts.map((x) => x.label).join(' | ')}`); return o.fn(); };
  n.aff = 20; n.trust = 20;
  let node = buildDialogue(g, 'npc', { npc: n });
  assert.ok(!node.opts.some((o) => /spend some time/.test(o.label)), 'strangers cannot be courted');
  n.aff = 70; n.trust = 50;
  const R = Math.random; Math.random = () => 0.01; // every roll succeeds
  try {
    node = pick(buildDialogue(g, 'npc', { npc: n }), /spend some time/);
    assert.equal(n.romance, 1);
    node = pick(buildDialogue(g, 'npc', { npc: n }), /Take a walk/);
    assert.ok(n.dated !== undefined, "the outing happened");
    assert.ok(buildDialogue(g, 'npc', { npc: n }).opts.find((o) => /Take a walk/.test(o.label)).off, 'one outing a day');
    n.aff = 80; n.trust = 65;
    pick(buildDialogue(g, 'npc', { npc: n }), /how you feel/);
    assert.equal(n.romance, 2);
    n.aff = 95; n.trust = 85; g.S.coin = 2000;
    pick(buildDialogue(g, 'npc', { npc: n }), /marry you/);
    assert.equal(n.romance, 3);
    pick(buildDialogue(g, 'altar', {}), /wedding/);
    assert.equal(n.romance, 4);
    assert.equal(g.S.spouse, n.id);
  } finally { Math.random = R; }
});

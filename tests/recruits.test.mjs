// The story's people who are already somewhere in the world and can join your guild (Zenberu Gugu no longer: only who
// already has him keeps him, and he is tested here for them; tests/tombmission.test.mjs has what he does now), beaten in single
// combat at the Dragon Tusk; Foresight, hired away from the workers' tomb job so they live; Gondo Firebeard of Feo
// Jera, whose rune research you pay for (data/story_recruits.js; game/game.js zenberuDuel, hireForesight, runeState).
import test from 'node:test';
import assert from 'node:assert/strict';
import { OVERHAUL } from './when.mjs';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const OW = await import('../js/game/owed.js');
const EST = await import('../js/rpg/estate.js');
const { Game, DEFAULT_SETTINGS, settleForesight } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const { outcome, FORESIGHT } = await import('../js/sim/director.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { buildCityRoster } = await import('../js/sim/cityfolk.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { ITEMS, canRune, canTemper, temperOf, baseOf } = await import('../js/data/items.js');
const SM = await import('../js/rpg/smithing.js');
const CH = await import('../js/rpg/character.js');
const { buildDialogue } = await import('../js/game/dialogue.js');

const at = (d, h = 0) => d * DAY + h * HOUR;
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
  return g;
}
const guild = (g) => {
  g.S.guild = { name: 'Test Guild', base: 'er_forsale_a', founded: 0, members: [], npcBudgetUsed: 0 };
  g.guildHome = () => ({ place: 'erantel', home: 'er_forsale_a' });
  g.assignGuildRooms = () => {};
};
const until = (g, t) => g.advanceTime(Math.max(0, t - g.S.t));
// the people of a foreign city, as if you had been there (game.js enterCity)
const visit = (g, region) => { for (const [id, n] of Object.entries(buildCityRoster(cityGenerator(region, {}).plan, region))) if (!g.S.npcs[id]) g.S.npcs[id] = n; };
// what you can say to them (the talk menu, as game/dialogue.js builds it)
const optLabels = (g, id) => {
  const d = buildDialogue(g, 'npc', { npc: g.S.npcs[id], ent: null });
  return (d?.opts || []).map((o) => o.label);
};

test('Zenberu Gugu: the story\'s level 18 bare-handed monk, fought one on one and never killed', () => {
  const g = makeGame(), n = g.S.npcs.zenberu;
  assert.equal(n.lvl, 18);
  assert.equal(n.preset, 'zenberu');
  assert.equal(n.look.bigArm > 1, true, 'his great right arm');
  const M = MONSTERS.zenberu;
  assert.ok(M.unique && M.lvl === 18 && M.abilities.includes('ki_strike'));
  assert.equal(g.storyYields('zenberu'), true, 'beaten, he yields');
  const d = g.zenberuDuel();
  assert.deepEqual(d, { lvl: 18, sore: false });
  // the duel itself: you alone, to the first to yield
  let o = null;
  g.startBattle = (x) => { o = x; };
  assert.equal(g.startZenberuDuel(), null);
  assert.ok(o.solo && o.meta.duel && o.meta.solo && o.meta.unhurt && o.meta.lethal === false && !o.canFlee);
  assert.equal(o.enemies[0].mid, 'zenberu');
  o.onEnd({ state: 'victory' });
  assert.equal(g.S.flags['zenberu.beaten'], 1);
  assert.ok(!(g.S.npcs.zenberu.hurtUntil > g.S.t), 'a challenge leaves him unwounded');
  assert.equal(g.zenberuDuel().sore, true, 'one challenge a day');
  assert.match(g.startZenberuDuel(), /not fit/);
  // win or lose he trusts you more, once a day; walked off from, nothing
  const z = g.S.npcs.zenberu; assert.equal(z.trust, 15);
  z.beatenDay = -1; g.startZenberuDuel(); assert.match(o.meta.yieldText, /\+8 trust: he trusts you 23/); o.onEnd({ state: 'fled' }); assert.equal(z.trust, 15); assert.equal(g.zenberuDuel().sore, false);
  o.onEnd({ state: 'defeat' }); assert.equal(z.trust, 23); assert.equal(g.zenberuDuel().sore, true, 'one a day, whoever won it');
  until(g, (Math.floor(g.S.t / DAY) + 1) * DAY + HOUR);
  assert.equal(g.zenberuDuel().sore, false, 'again tomorrow');
});

test('whoever had Zenberu from before keeps him: he lives with your guild from the lake, keeps what he remembers of you, and is not at the lake when Cocytus comes', () => {
  const g = makeGame();
  g.S.npcs.zenberu.mem.push({ day: 3, text: 'Beat me fist to fist in front of my whole tribe' });
  assert.equal(g.joinStory('zenberu'), null, 'not without a guild');
  guild(g);
  const c = g.joinStory('zenberu', false);
  assert.ok(c, 'he joins');
  if (OVERHAUL) assert.equal(c.classes.jb_martial, 15, JSON.stringify(c.classes)); else assert.equal(c.classes.monk, 10);
  assert.equal(CH.totalLevel(c), 18);
  assert.equal(c.preset, 'zenberu');
  const n = g.S.npcs.zenberu;
  assert.ok(n.guildNPC && n.place === 'erantel' && n.home === 'er_forsale_a', 'he lives at the guild\'s house now');
  assert.ok(n.mem.some((m) => /fist to fist/.test(m.text)), 'and remembers the fight');
  assert.equal(g.joinStory('zenberu'), null, 'once');
  assert.equal(g.zenberuDuel(), null, 'no more duels at the lake: he is not there');
  until(g, at(37));
  assert.ok(g.S.flags['lizardmen.subjugated']);
  assert.ok(n.alive, 'he was not at the lake to fall');
  const sub = g.S.chronicle.find((x) => /Cocytus defeats/.test(x.text));
  assert.ok(sub && !/Zenberu/.test(sub.text), sub?.text);
});

test('Foresight: left alone, they take the noble\'s tomb job, set out, and never come back', () => {
  const g = makeGame();
  visit(g, 'arwintar');
  for (const id of FORESIGHT) assert.ok(g.S.npcs[id]?.alive && g.S.npcs[id].place === 'arwintar' && g.S.npcs[id].home === 'arw_inn', id);
  assert.equal(g.foresightHire(), null, 'no job to hire them away from yet');
  until(g, at(89));
  assert.ok(g.S.flags['workers.offer']);
  assert.equal(g.foresightHire().price, 15000);
  until(g, at(96));
  assert.equal(g.foresightHire(), null, 'they have set out');
  assert.ok(FORESIGHT.every((id) => g.S.npcs[id].away));
  until(g, at(102));
  assert.equal(outcome(g.S, 'workers_raid'), 'story');
  for (const id of FORESIGHT) assert.equal(g.S.npcs[id].alive, false, id);
  assert.ok(g.S.flags['foresight.lost']);
});

test('Foresight hired away: they live, and come back after the other teams are lost; but they never had to be saved, and do not ask to join', () => {
  const g = makeGame();
  visit(g, 'arwintar');
  guild(g);
  until(g, at(90));
  g.S.coin = 10000;
  assert.match(g.hireForesight(), /Come back when you have it/);
  g.S.coin = 16000;
  assert.equal(g.hireForesight(), null);
  assert.equal(g.S.coin, 1000);
  assert.equal(g.foresightHire(), null, 'once');
  assert.ok(FORESIGHT.every((id) => g.S.npcs[id].away), 'out of the city on your job');
  until(g, at(102));
  assert.equal(outcome(g.S, 'workers_raid'), 'hired');
  for (const id of FORESIGHT) assert.ok(g.S.npcs[id].alive && !g.S.npcs[id].away, id);
  assert.ok(g.S.chronicle.some((x) => /None of them come out\. Foresight were not with them/.test(x.text)));
  g.S.estate = EST.newEstate('meadow', g.S.t);
  assert.equal(OW.owes(g, 'foresight'), null, 'kept off the job: friends, and no more');
  g.S.flags['foresight.owe'] = g.S.t;
  assert.deepEqual(OW.owes(g, 'foresight'), FORESIGHT, 'saved: all of them');
  const c = g.joinStory('arche', true);
  assert.equal(c.preset, 'arche');
  assert.ok(c.learned.includes('fly'));
  assert.ok(g.S.party.includes('arche') && g.S.npcs.arche.guildNPC);
  const h = g.joinStory('hekkeran', false);
  assert.equal(h.equip.off, 'shortsword_steel', 'a blade in each hand');
  assert.ok(CH.canDualWield(h));
});

test('Foresight met for the first time after the tomb took them: they are not waiting at the inn', () => {
  const g = makeGame();
  until(g, at(102));
  assert.ok(g.S.flags['foresight.lost']);
  // what enterCity does after it adds the city's people
  visit(g, 'arwintar');
  for (const id of FORESIGHT) settleForesight(g.S, id, g.S.npcs[id]);
  assert.ok(FORESIGHT.every((id) => !g.S.npcs[id].alive));
});

test('runes: a fourth level for a piece tempered to +3, and nothing past it', () => {
  assert.equal(canRune('longsword_steel'), false);
  assert.equal(canRune('longsword_steel+2'), false);
  assert.equal(canRune('longsword_steel+3'), true);
  assert.equal(canTemper('longsword_steel+3'), false, 'a smith can go no further');
  const r = ITEMS['longsword_steel+4'], t = ITEMS['longsword_steel+3'];
  assert.ok(r && r.rune && r.temper === 4 && temperOf(r.id) === 4 && baseOf(r.id) === 'longsword_steel');
  assert.ok(r.dmg[0] > t.dmg[0] && r.dmg[1] >= t.dmg[1] && r.value > t.value);
  assert.match(r.name, /^Rune-carved .* \+3$/);
  assert.equal(canRune(r.id), false);
  assert.equal(ITEMS['chainmail_steel+4'].def, ITEMS.chainmail_steel.def + 4);
  assert.equal(canRune('katana_brain+3'), false, 'the story\'s own pieces are as they are');
  const p = SM.runePlan('longsword_steel+3');
  assert.equal(p.to, 'longsword_steel+4');
  assert.equal(p.ingot, SM.INGOT[SM.TEMPER_METAL[ITEMS.longsword_steel.tier || 'beginner']]);
});

test('Gondo Firebeard: in Feo Jera; joins your guild; paid for, his research brings runes back', () => {
  const g = makeGame();
  visit(g, 'dwarves');
  const n = g.S.npcs.gondo;
  assert.ok(n && n.race === 'dwarf' && n.lvl === 11 && n.place === 'dwarves');
  assert.ok(optLabels(g, 'gondo').some((l) => /^"Let's talk\."/.test(l)), 'his runes are a topic of talk (data/convos.js)');
  assert.ok(!optLabels(g, 'gondo').some((l) => /My guild would back you/.test(l)), 'no guild, nothing to offer him');
  guild(g);
  assert.ok(optLabels(g, 'gondo').some((l) => /My guild would back you/.test(l)));
  const c = g.joinStory('gondo', false);
  assert.ok(c && c.skills.smithing >= 40 && CH.totalLevel(c) === 11);
  assert.deepEqual(g.runeState(), { funded: false, ready: false, readyAt: null, cost: 5000 });
  assert.equal(g.carveRune({ id: 'longsword_steel+3', where: 'pack' }), 'Gondo cannot cut runes yet.');
  g.S.coin = 100;
  assert.match(g.fundRunes(), /The books alone cost/);
  g.S.coin = 6000;
  assert.equal(g.fundRunes(), null);
  assert.equal(g.runeState().funded, true);
  assert.equal(g.runeState().ready, false);
  until(g, g.S.t + SM.RUNE_DAYS * DAY);
  assert.equal(g.runeState().ready, true);
  // a +3 sword in the pack, and one worn
  CH.invAdd(g.S.inv, 'longsword_steel+3', 1);
  g.S.player.equip.main = 'shortsword_steel+3';
  const list = g.runeable().map((x) => x.id);
  assert.ok(list.includes('longsword_steel+3') && list.includes('shortsword_steel+3'));
  const plan = SM.runePlan('longsword_steel+3');
  assert.match(g.carveRune({ id: 'longsword_steel+3', where: 'pack' }), /needs 2/);
  CH.invAdd(g.S.inv, plan.ingot, 4);
  g.S.coin = 10000;
  const t0 = g.S.t;
  assert.equal(g.carveRune({ id: 'longsword_steel+3', where: 'pack' }), null);
  assert.equal(CH.invCount(g.S.inv, 'longsword_steel+3'), 0);
  assert.equal(CH.invCount(g.S.inv, 'longsword_steel+4'), 1);
  assert.equal(CH.invCount(g.S.inv, plan.ingot), 2);
  assert.equal(g.S.coin, 10000 - plan.cost);
  assert.ok(g.S.t - t0 >= SM.RUNE_HOURS * HOUR, 'most of a day');
  assert.equal(g.carveRune({ id: 'shortsword_steel+3', where: 'main', who: g.S.player }), null);
  assert.equal(g.S.player.equip.main, 'shortsword_steel+4');
});

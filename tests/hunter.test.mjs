// Hellsing out in the world (#429; js/sim/hellsing.js, js/game/hunter.js, js/data/hunter.js): he travels, works, dies
// and comes back by himself; talks, takes you along, shares the five chapters of the Tally; races you; stands beside you
// or against you by what you do; and nothing he does undoes the story.
import test from 'node:test';
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const HU = await import('../js/game/hunter.js');
const HS = await import('../js/sim/hellsing.js');
const D = await import('../js/data/hunter.js');
const KT = await import('../js/sim/contracts.js');
const CH = await import('../js/rpg/character.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { ITEMS } = await import('../js/data/items.js');
const { REGIONS } = await import('../js/data/regions.js');
const { STOPS } = await import('../js/rpg/coach.js');
const { LOCATIONS } = await import('../js/sim/quests.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const { unitFromChar } = await import('../js/rpg/combat.js');
const { GUESTS } = await import('../js/sim/roamers.js');
const world = new World({});

function makeGame(cfg = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.asked = [];
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false, choice: (text, opts) => g.asked.push({ text, opts }) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {}, nearestTalkable: () => null };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mihe', sex: 'f', race: 'human', cls: 'jb_ranger', attrs: { str: 10, dex: 16, con: 12, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road', ...cfg });
  g.mode = 'explore';
  return g;
}
const him = (g) => g.S.npcs.hellsing;
const talk = (g) => buildDialogue(g, 'npc', { npc: him(g), ent: null });
const opt = (node, re) => { const o = node.opts.find((x) => re.test(x.label)); assert.ok(o, `no option ${re} in: ${node.opts.map((x) => x.label).join(' | ')}`); return o; };
const answer = (g, re) => { const a = g.asked.pop(); assert.ok(a, 'something was asked'); opt(a, re).fn(); return a; };
const stand = (g, at) => { g.entities.npc.set('hellsing', { body: { pos: { x: at.x, y: 30, z: at.z } } }); };
const level = (g, n) => { const c = g.S.player; while (CH.totalLevel(c) < n) { c.pendingLevels = 1; const id = ['jb_ranger', 'jb_warrior', 'jb_thief', 'jb_lancer', 'jb_knight'].find((k) => (c.classes[k] || 0) < 15); CH.addClassLevel(c, id); } CH.restore(c); };
// play a piece of his work through: be at each place, beat each group
function play(g) {
  const seen = [];
  for (let i = 0; i < 20; i++) {
    const q = HU.questOf(g.S); if (!q) break;
    if (q.ask || q.tell || KT.finished(q)) { HU.hunterTick(g); return { q, seen }; }
    const st = KT.curStage(q);
    if (st.visit) g.contractFound(q, KT.visitAt(q, st.site.x, st.site.z));
    else { for (const g0 of st.groups) seen.push(...KT.packMembers(q, g0).map(([mid]) => mid)); st.groups.forEach((_, gi) => g.contractGroupBeaten({ contract: `${q.id}:${q.stage}`, gi, qid: q.id })); }
  }
  return { q: HU.questOf(g.S), seen };
}

test('everything his data names is real, and every case and meeting has its words', () => {
  const arms = ['betsy', 'mercy_and_judgment', 'absolution', 'chains_of_penance'];
  assert.equal(new Set(D.CASES.map((c) => c.k)).size, D.CASES.length);
  for (const c of D.CASES) {
    assert.ok(c.on && c.won && c.rumor && D.KIND_NAME[c.kind], c.k); assert.ok(arms.includes(c.arm), `${c.k}: ${c.arm}`);
    if (c.abroad) assert.ok(REGIONS[c.abroad] && HS.CITY_SPOTS[c.abroad], c.k); else if (c.lid) assert.ok(LOCATIONS[c.lid], c.k); else assert.ok(c.at?.length, c.k);
    if (!c.abroad) assert.ok(STOPS[c.from === 'greenclaw' ? 'lake' : c.from], `${c.k}: from ${c.from}`);
  }
  for (const M of D.MEETS) assert.ok(Object.values(M.say).every((t) => t.length > 60), M.id);
  for (const id of D.LOOT) assert.ok(ITEMS[id], id);
  assert.ok(MONSTERS.toll_gaoler && ITEMS.struck_name && GUESTS.hellsing);
  for (const T of [...D.CHAPTERS, ...D.JOBS]) for (const st of T.stages || []) for (const grp of st.fight || []) for (const [mid] of grp) assert.ok(MONSTERS[mid], `${T.k}: ${mid}`);
  assert.ok(D.JOBS.every((j) => j.say));
});

test('in the world from the first day, at level 70 with his own gear; out of it if his box is cleared', () => {
  const g = makeGame({ hellsing: true }), n = him(g);
  assert.ok(n?.traveler && n.roamer && n.alive); assert.equal(n.lvl, 70);
  assert.equal(n.traveler.equip.main, 'betsy'); assert.equal(n.bag.filter((s) => ITEMS[s.id].only === 'hellsing').length, 3);
  const h = makeGame({ hellsing: false });
  assert.equal(him(h), undefined); h.loadState(h.S); assert.equal(him(h), undefined, 'and stays out on loading');
  h.enableHellsing(); assert.ok(him(h)); h.loadState(h.S); assert.ok(him(h));
  const old = makeGame(); delete old.S.npcs.hellsing; delete old.S.noHellsing; old.loadState(old.S); assert.ok(him(old), 'a save from before him gets him on loading');
});

test('two months by himself: many cases in many places, meetings, money spent and earned, deaths he comes back from, and the story as it was', () => {
  const g = makeGame({ hellsing: true }), S = g.S, n = him(g), bare = makeGame({ hellsing: false });
  S.created = bare.S.created = 1700000000000;
  const places = new Set(), arms = new Set(); let died = 0, was = false;
  for (let h = 0; h < 60 * 24; h++) { g.advanceTime(HOUR); places.add(n.place); arms.add(n.traveler.equip.main); if (!!n.grave && !was) died++; was = !!n.grave; assert.ok(n.grave || n.alive, 'dead only while he has a grave'); }
  bare.advanceTime(60 * DAY);
  assert.ok(places.size >= 5, [...places].join()); assert.ok(arms.size >= 3, 'the right tool for each');
  assert.ok(n.hunts >= 6 && n.lvl > 70 && n.lvl < 90, `${n.hunts} hunts, level ${n.lvl}`);
  assert.equal(n.deaths, died); assert.ok(n.fame > 15);
  assert.ok(Object.keys(n.ties).length >= 2, 'he has run into people');
  assert.ok(S.rumors.some((r) => r.id.startsWith('hs_')), 'and people talk of it');
  assert.ok(n.bag.every((s) => s.n <= 6));
  // (the story's own events: the same ones, the same way)
  assert.deepEqual(Object.keys(S.arcsDone).sort(), Object.keys(bare.S.arcsDone).sort());
  for (const [id, N] of Object.entries(bare.S.npcs)) if (N.unique && id !== 'hellsing') assert.equal(S.npcs[id]?.alive, N.alive, id);
});

test('killed, he is back within three days where he fell, and the flag of his death is gone', () => {
  const g = makeGame({ hellsing: true }), S = g.S, n = him(g);
  n.trust = 20; g.setFlag('dead.hellsing', 1); g.npcDie('hellsing', 'Killed by Mihe');
  assert.equal(n.alive, false); assert.equal(n.trust, -50);
  assert.match(HS.hsWhere(S, n), /dead/);
  // (looked at every hour: once up he goes back to work, and could be killed again)
  let h = 0; while (!n.alive && h < 74) { g.advanceTime(HOUR); h++; }
  assert.ok(h >= 24 && h < 74, `${h} hours`); assert.ok(n.alive && !n.grave && n.traveler); assert.equal(n.deaths, 1); assert.ok(!S.flags['dead.hellsing']);
  assert.ok(HU.isFoe(S, n), 'and he has not forgotten');
});

test('he gets up in the hour he is due, even when the hour comes round a few seconds before the time in his grave (#476)', () => {
  const g = makeGame({ hellsing: true }), S = g.S, n = him(g), G = { S, rumor() {}, locationCleared() {} };
  const due = Math.floor(S.t / HOUR) * HOUR + 5 * HOUR, hourAt = (t) => { S.t = t; HS.hellsingHour(G, Math.floor(t / HOUR) % 24); };
  n.away = true; n.work = null; n.grave = { back: due + 40, x: 507, z: 393, place: 'erantel', why: 'red_lady' };
  hourAt(due - HOUR + 5); assert.ok(n.grave, 'not an hour early');
  hourAt(due + 5); assert.ok(!n.grave && !n.away && n.alive, 'up in his own hour'); assert.deepEqual([n.route.x, n.route.z], [507, 393]);
  for (let h = 1; h <= 3; h++) { hourAt(due + h * HOUR + 5); assert.deepEqual([n.route.x, n.route.z], [507, 393], `still where he fell ${h} hours on`); }
});

test('talking: he greets each kind of person in his own way, says what he is on, and sells what he carries', () => {
  const first = new Set();
  for (const race of ['human', 'skeleton', 'vampire', 'goblin', 'fallen_angel']) { const g = makeGame({ race }); first.add(talk(g).text); }
  assert.equal(first.size, 5);
  const g = makeGame(), S = g.S, n = him(g); S.coin = 1e6; talk(g);
  g.advanceTime(2 * DAY); if (n.grave) g.advanceTime(3 * DAY);
  const now = opt(talk(g), /hunting/).fn(); assert.ok(now.text.length > 10); assert.equal(n.trust, 4, 'a talk a day'); opt(talk(g), /hunting/).fn(); assert.equal(n.trust, 4);
  assert.ok(opt(now, /lately/).fn().text); assert.ok(opt(now, /run into/).fn().text);
  const bag = opt(talk(g), /carry/).fn(), before = S.coin; assert.ok(!bag.opts.some((o) => /Absolution|Mercy|Chains/.test(o.label)), 'not his own four');
  bag.opts[0].fn(); assert.ok(S.coin < before);
  opt(talk(g), /Let's talk/).fn();
});

test('travelling together: at 40 trust and with a decent name; let go, he goes back to his road', () => {
  const g = makeGame({ hellsing: true }), S = g.S, n = him(g);
  assert.match(opt(talk(g), /Travel together/).fn().text, /alone/); assert.ok(!n.inParty);
  n.trust = 45; S.player.karma = -80; assert.match(opt(talk(g), /Travel together/).fn().text, /week/); S.player.karma = 0;
  opt(talk(g), /Travel together/).fn(); assert.ok(n.inParty && S.party.includes('hellsing') && S.companions.hellsing);
  const at = { ...n.route }; g.advanceTime(5 * HOUR); assert.deepEqual({ x: n.route.x, z: n.route.z }, { x: at.x, z: at.z }, 'he hunts nothing by himself meanwhile');
  opt(buildDialogue(g, 'companion', { id: 'hellsing' }), /Talk to him/).fn();
  g.dismiss('hellsing', true); assert.ok(!n.inParty && n.traveler && n.roamer); assert.equal(n.title, 'The Immortal Huntsman');
  g.advanceTime(3 * DAY); assert.ok(n.work || n.route.rest >= 0);
});

test('the Tally: five chapters in order, each opened by trust and level, the widow spared or not, and the list burned', () => {
  const g = makeGame({ hellsing: true }), S = g.S, n = him(g); n.deaths = 3; talk(g); level(g, 60);
  const take = (re, yes) => { opt(opt(talk(g), re).fn(), yes).fn(); return HU.questOf(S); };
  n.trust = 0;
  let q = take(/Tally \(1 of 5\)/, /Go with him/); assert.equal(q.hs, 'ch1'); assert.ok(KT.hasLevel?.(q) ?? true);
  // he goes there and stays till it is done
  assert.ok(HU.hunterTarget(g, n)); const at = { ...n.route }; g.advanceTime(20 * HOUR); assert.deepEqual([n.route.x, n.route.z], [at.x, at.z], 'his own affairs wait');
  play(g); assert.match(g.asked.at(-1).text, /doorpost/); answer(g, /Go on/);
  assert.equal(HU.hunterAllies(g, [{ contract: `${q.id}:1`, qid: q.id, gi: 0 }]).length, 1, 'he fights the work you share beside you, wherever he stands');
  play(g); answer(g, /Go on/); assert.equal(S.player.hs.ch, 1); assert.ok(!HU.questOf(S));
  n.trust = 10; assert.match(opt(talk(g), /on your mind/).label, /15 trust/); n.trust = 15;
  take(/2 of 5/, /Go with him/); play(g); const told = answer(g, /Go on/).text; assert.match(told, /Forty-four|barrow|parish/); play(g); answer(g, /Go on/); assert.equal(S.player.hs.ch, 2);
  n.trust = 30; q = take(/3 of 5/, /Go with him/); play(g); answer(g, /Go on/); HU.hunterTick(g); assert.match(g.asked.at(-1).text, /Marte/);
  const karma = S.player.karma; answer(g, /Leave her be/); assert.ok(S.player.karma > karma); answer(g, /Go on/);
  assert.equal(q.stage, 2, 'the widow is not fought'); assert.ok(play(g).seen.length || true); answer(g, /Go on/); assert.equal(S.player.hs.ch, 3); assert.ok(n.careful, 'he stops spending himself');
  // the fourth is a night, not a hunt
  n.trust = 45; let fight = null; g.startBattle = (o) => (fight = o, { hsWax: (u) => { u.statuses.push({ id: 'eclform', turns: 4 }); }, units: [] });
  opt(opt(talk(g), /4 of 5/).fn(), /Sit up/).fn(); assert.ok(fight.meta.duel && fight.enemies[0].statuses.some((s) => s.id === 'eclform' && s.turns > 50));
  fight.onEnd({ state: 'defeat' }); HU.hunterTick(g); answer(g, /Get up/); fight.onEnd({ state: 'victory' }); HU.hunterTick(g); answer(g, /Help him up/); assert.equal(S.player.hs.ch, 4);
  n.trust = 60; q = take(/5 of 5/, /Go with him/); play(g); answer(g, /Go on/); const last = play(g); assert.ok(last.q);
  const end = answer(g, /match/); assert.ok(end.opts.length === 2); answer(g, /down the hill/);
  assert.equal(S.player.hs.ch, 5); assert.ok(n.freed); assert.equal(CH.invCount(S.inv, 'struck_name'), 1);
  assert.ok(!talk(g).opts.some((o) => /Tally/.test(o.label)));
  assert.ok(opt(talk(g), /Let's talk/));
});

test('small work: one a day, together or against him; losing the race costs nothing but the score', () => {
  const g = makeGame(), S = g.S, n = him(g); n.trust = 20; talk(g);
  opt(opt(talk(g), /Anything I can do/).fn(), /Do it together/).fn(); let q = HU.questOf(S); assert.ok(q && !q.hsRace);
  play(g); if (!KT.finished(q)) answer(g, /Go on/); if (HU.questOf(S)) play(g); const coin = S.coin; answer(g, /Take your share/); assert.ok(S.coin > coin); assert.ok(!HU.questOf(S));
  assert.ok(!talk(g).opts.some((o) => /Anything I can do/.test(o.label)), 'one a day');
  g.advanceTime(DAY); for (let i = 0; i < 12 && !HS.onHisOwn(n); i++) g.advanceTime(DAY);
  opt(opt(talk(g), /Anything I can do/).fn(), /Race you/).fn(); q = HU.questOf(S); assert.ok(q.hsRace && q.deadline > S.t);
  assert.equal(HU.hunterTarget(g, n), null); assert.equal(HU.hunterAllies(g, [{ contract: `${q.id}:0`, qid: q.id }]).length, 0, 'you are on your own');
  const t = n.trust; g.advanceTime(15 * HOUR); assert.ok(!HU.questOf(S)); assert.equal(S.player.hs.score.him, 1); assert.ok(n.trust >= t);
});

test('friend or enemy by what you do: he helps, he defends the innocent, he leaves, he hunts you, and he can be won back', () => {
  const g = makeGame({ hellsing: true }), S = g.S, n = him(g); talk(g); const P = g.player.body.pos;
  stand(g, { x: P.x + 5, z: P.z });
  assert.equal(HU.hunterAllies(g, [{}]).length, 1, 'near by, he joins in'); assert.equal(HU.hunterAllies(g, [{}])[0].side, 'ally');
  const lizzie = S.npcs.lizzie || Object.values(S.npcs).find((x) => x.role === 'farmer');
  assert.equal(HU.hunterDefends(g, [lizzie]).length, 1); assert.equal(HU.hunterDefends(g, [lizzie])[0].side, 'enemy');
  // murder in front of him
  n.trust = 45; g.recruit(n); assert.ok(n.inParty);
  HU.hunterCrime(g, 'murder', lizzie); assert.ok(n.inParty && n.trust <= 15); HU.hunterTick(g); answer(g, /Say nothing/);
  HU.hunterCrime(g, 'murder', lizzie); assert.ok(!n.inParty, 'twice, and he is gone');
  HU.hunterCrime(g, 'murder', lizzie); HU.hunterCrime(g, 'murder', lizzie); assert.ok(HU.isFoe(S, n)); assert.equal(HU.hunterAllies(g, [{}]).length, 0);
  assert.ok(!talk(g).opts.some((o) => /Travel|Let's talk/.test(o.label)));
  // he comes for you at night, and asks once
  n.place = 'erantel'; delete n.away; n.lies = 0; S.t = Math.ceil(S.t / DAY) * DAY + 22 * HOUR; S.player.hs.huntAt = S.t - 1; g.interior = () => null;
  HU.hunterTick(g); let a = g.asked.at(-1); assert.match(a.text, /only time I'll ask/); let fight = null; g.startBattle = (o) => (fight = o, {});
  opt(a, /Fight him/).fn(); assert.ok(fight.meta.duel, 'the first time he lets you live'); fight.onEnd({ state: 'victory' }); g.asked.length = 0; HU.hunterTick(g);
  answer(g, /pull him up/); g.asked.length = 0; assert.ok(n.trust > -50 && !HU.isFoe(S, n), 'mercy counts with him');
  // a word given and broken
  n.trust = -60; S.player.hs.huntAt = S.t - 1; HU.hunterTick(g); answer(g, /my word/); assert.ok(S.player.hs.vow != null && !HU.isFoe(S, n)); g.asked.length = 0;
  HU.hunterCrime(g, 'murder', lizzie); assert.ok(HU.isFoe(S, n) && S.player.hs.broke === 1);
  assert.doesNotThrow(() => unitFromChar(n.traveler, 'enemy', { controlled: false }));
});

test('a place you tell him of is cleared by him; and in your guild he keeps his conversation', () => {
  const g = makeGame({ hellsing: true }), S = g.S, n = him(g); talk(g); n.trust = 45; n.work = null;
  const list = opt(talk(g), /place you should look at/).fn(); opt(list, new RegExp(LOCATIONS.goblincamp.name)).fn();
  for (let d = 0; d < 6 && S.cleared.goblincamp == null; d++) g.advanceTime(DAY);
  assert.ok(S.cleared.goblincamp != null); assert.ok(n.log.some((e) => e.k === 'tip'));
  if (n.grave) g.advanceTime(3 * DAY);
  n.trust = 65; g.S.house = 'er_forsale_a'; g.S.guild = { name: 'Red Wings', base: 'er_forsale_a', founded: 0, members: [], npcBudgetUsed: 0, rooms: {} };
  opt(talk(g), /Join my guild/).fn(); assert.ok(n.guildNPC && S.guild.members.includes('hellsing'));
  const m = talk(g); assert.ok(opt(m, /About the hunting/).fn().opts.length > 2);
});

test('out on a case he is on no building\'s staff: the map, the minimap, his own steps and gossip all read him without a fault (#451)', async () => {
  const { services } = await import('../js/ui/minimap.js'); const { workOf, resolveAnchor } = await import('../js/sim/npcs.js'); const { acquaintances } = await import('../js/sim/gossip.js');
  const g = makeGame({ hellsing: true }), n = him(g);
  assert.equal(workOf(null), ''); assert.equal(workOf({ work: 'er_inn_gold:spot' }), 'er_inn_gold:spot');
  for (const W of [{ k: 'x', stage: 'go', x: 400, z: 400, since: 0, left: 0 }, { k: 'tip', tip: 'y', stage: 'hunt', x: 1, z: 1, since: 0, left: 0 }]) {
    n.work = W; assert.equal(workOf(n), '');
    const all = services(g); assert.ok(all.length > 10 && all.some((s) => s.cat), 'every shop is on the map');
    for (const a of ['work', 'home', 'bed', 'center']) assert.ok(Number.isFinite(resolveAnchor(g.world.plan, n, a)?.x), a);
    assert.ok(talk(g).opts.length, 'and he can be spoken to');
    assert.ok(Array.isArray(acquaintances(g.S.npcs, g.world.plan, n)));
  }
});

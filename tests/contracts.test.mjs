// Guild contracts (sim/contracts.js) on the E-Rantel board (sim/quests.js refreshBoard): every template makes a quest
// that sends you somewhere real; the board posts work for your plate, wanted posters beside it, and the sealed tiers
// above Adamantite only to those who have earned them; scaling contracts are set to your party when taken and fixed
// ones are not; a contract's stages are walked (a place found, groups on the ground there beaten) through
// game/entities.js syncContracts and game/game.js contractGroupBeaten; a felon beaten is brought in alive, finished,
// or let go for a bribe.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { Entities } = await import('../js/game/entities.js');
const Q = await import('../js/sim/quests.js');
const KT = await import('../js/sim/contracts.js');
const CH = await import('../js/rpg/character.js');
const { RNG } = await import('../js/core/math.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { ITEMS } = await import('../js/data/items.js');
const { FACTIONS, RANKS } = await import('../js/sim/society.js');
const { heightAt, WORLD, PLACES } = await import('../js/world/geo.js');

const DAY = 86400;
const world = new World({});
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.asked = [];
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false, choice: (text, opts) => g.asked.push({ text, opts }) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mihe', sex: 'f', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  return g;
}
const levelTo = (g, n) => { while (CH.totalLevel(g.S.player) < n) { g.S.player.pendingLevels++; CH.addClassLevel(g.S.player, 'cleric'); } };
const TPL = (k) => Q.BOARD_TEMPLATES.find((t) => t.k === k);
const post = (g, k, seed = 5) => { const q = Q.makeQuestFromTemplate(TPL(k), new RNG(seed), g.S.t); assert.ok(q, `${k} made a quest`); g.S.board.push(q); return q; };
// a world the entities can stand packs on without loading chunks
const flat = { hasChunk: () => true, surfaceY: () => 30, isSolid: (x, y) => y < 30, standable: (x, y) => y === 30, groundNear: (x, z) => ({ x, y: 30, z }), isWater: () => false, plan: world.plan };
const KEEP = [...['nazarick', 'goblincamp', 'hideout', 'mine', 'crypt', 'wiseking', 'proving'].map((k) => [PLACES[k].x, PLACES[k].z, 60]), [860, 960, 75]];

test('every contract and poster makes a quest at a real spot, with real monsters, items and patrons', () => {
  const g = makeGame();
  const contracts = Q.BOARD_TEMPLATES.filter((t) => t.contract);
  assert.ok(contracts.length >= 60, 'a board worth the name: ' + contracts.length);
  for (const tpl of contracts) for (const seed of [1, 2, 3, 4]) {
    const q = Q.makeQuestFromTemplate(tpl, new RNG(seed * 977 + 3), g.S.t);
    const who = `${tpl.k} (seed ${seed})`;
    assert.ok(q, who + ' has somewhere to go');
    assert.ok(RANKS.some((r) => r.id === q.rank), who + ' rank');
    assert.ok(q.reward && (q.reward.coin > 0), who + ' pays');
    for (const [id] of q.reward.items || []) assert.ok(ITEMS[id], `${who}: item ${id}`);
    for (const f of Object.keys(q.reward.rep || {})) assert.ok(FACTIONS[f], `${who}: faction ${f}`);
    if (q.patron) assert.ok(FACTIONS[q.patron], `${who}: patron ${q.patron}`);
    const all = JSON.stringify(q);
    assert.ok(!all.includes('$'), `${who}: a name left unfilled: ${all.slice(0, 200)}`);
    const plain = (v) => v == null || ['string', 'number', 'boolean'].includes(typeof v) || (Array.isArray(v) ? v.every(plain) : Object.getPrototypeOf(v) === Object.prototype && Object.values(v).every(plain));
    assert.ok(plain(q), `${who} is plain data that saves and loads as it is`);
    if (q.kind === 'bring') { assert.ok(ITEMS[q.target.item] && q.target.n > 0, who); continue; }
    if (q.kind === 'deliver') { assert.ok(g.S.npcs[q.target.npc] && ITEMS[q.target.item], who); continue; }
    assert.equal(q.kind, 'hunt', who);
    assert.ok(q.scale ? q.scale.lo <= q.scale.hi : q.lvl > 0, who + ' has a level or a band');
    let prev = null;
    for (const st of q.stages) {
      const { x, z } = st.site;
      assert.ok(x > 0 && z > 0 && x < WORLD.X && z < WORLD.Z && heightAt(x, z) >= WORLD.SEA, `${who}: ${st.note} is on dry land`);
      for (const [kx, kz, kr] of KEEP) assert.ok(Math.hypot(x - kx, z - kz) >= kr, `${who}: ${st.note} is clear of another place's guards`);
      assert.ok(st.site.where && st.note, who);
      if (prev) assert.ok(Math.hypot(x - prev.x, z - prev.z) <= 200, `${who}: the trail goes on nearby`);
      prev = st.site;
      if (st.visit) { assert.ok(st.found && !st.groups, who + ' a visit says what is found'); continue; }
      assert.ok(st.groups.length > 0, who);
      for (const grp of st.groups) for (const lv of q.scale ? [q.scale.lo, q.scale.hi] : [q.lvl]) {
        const ms = KT.packMembers({ ...q, lvl: lv }, grp);
        assert.ok(ms.length > 0 && ms.length <= 6, `${who}: a group of ${ms.length}`);
        for (const [mid, l] of ms) { assert.ok(MONSTERS[mid], `${who}: monster ${mid}`); assert.ok(l >= 1, `${who}: ${mid} at level ${l}`); }
      }
    }
    if (q.poster) {
      assert.ok(q.bounty?.name && q.title.includes(q.bounty.name) && q.desc.startsWith('WANTED'), who + ' a poster names its quarry');
      assert.equal(q.stages[0].groups[0][0][3], q.bounty.name, who + ' and the quarry on the ground carries the name');
    }
  }
});

test('the board posts work for your plate, three wanted posters beside it, and sealed work only to adamantite', () => {
  const g = makeGame();
  const S = g.S;
  for (const rank of RANKS.slice(1).map((r) => r.id)) {
    S.rank = rank;
    const ri = KT.tierIndex(rank), tiers = [];
    let sealed = 0;
    for (let d = 0; d < 12; d++) {
      S.board = [];
      const t = S.t + d * DAY;
      Q.refreshBoard(S, t, d * 31 + 7);
      const posters = S.board.filter((q) => q.poster), reqs = S.board.filter((q) => !q.poster);
      assert.equal(posters.length, 3, `${rank}: three posters (day ${d})`);
      assert.ok(reqs.length >= 5, `${rank}: requests (day ${d})`);
      for (const q of S.board) { tiers.push(KT.tierIndex(KT.tierOf(q))); if (q.tier) sealed++; }
    }
    const near = tiers.filter((i) => Math.abs(i - ri) <= 1).length / tiers.length;
    assert.ok(near >= 0.6, `${rank}: most of the board is near your plate (${(near * 100).toFixed(0)}%)`);
    assert.ok(tiers.includes(ri), `${rank}: work of your own plate`);
    if (KT.tierIndex(rank) < KT.tierIndex('orichalcum')) assert.equal(sealed, 0, `${rank}: no sealed work`);
    if (rank === 'adamantite') assert.ok(sealed > 0, 'adamantite: sealed work');
  }
  // the seals: Legend is not posted until two Cataclysm requests are done
  S.rank = 'adamantite';
  const seen = (done) => { S.sealedDone = done; const out = new Set(); for (let d = 0; d < 20; d++) { S.board = []; Q.refreshBoard(S, S.t + d * DAY, d * 13 + 1); for (const q of S.board) if (q.tier) out.add(q.tier); } return out; };
  const fresh = seen({});
  assert.ok(fresh.has('calamity') && !fresh.has('legend'), 'a new adamantite plate sees Calamity, not Legend: ' + [...fresh]);
  assert.ok(seen({ calamity: 2, cataclysm: 2 }).has('legend'), 'Legend, once two Cataclysms are done');
});

test('sealed tiers: only adamantite may take them, and each opens with two of the one below', () => {
  const g = makeGame();
  const S = g.S;
  const q = (tier) => ({ rank: 'adamantite', tier });
  S.rank = 'orichalcum';
  assert.equal(KT.canTake(S, q('calamity')).ok, false);
  assert.equal(KT.canTake(S, { rank: 'adamantite' }).ok, true, 'one rank above you is allowed');
  assert.equal(KT.canTake(S, { rank: 'adamantite' }).ok, true);
  S.rank = 'mithril';
  assert.equal(KT.canTake(S, { rank: 'adamantite' }).ok, false, 'two ranks above is not');
  S.rank = 'adamantite';
  assert.equal(KT.canTake(S, q('calamity')).ok, true);
  assert.match(KT.canTake(S, q('cataclysm')).why, /2 Calamity requests \(0 so far\)/);
  // doing two Calamity requests opens Cataclysm (game.js completeQuest counts them)
  levelTo(g, 50);
  for (const seed of [1, 2]) {
    const c = post(g, 's_twin_wyrms', seed);
    g.acceptQuest(c);
    c.progress = 1;
    g.completeQuest(c);
  }
  assert.equal(S.sealedDone.calamity, 2);
  assert.equal(KT.canTake(S, q('cataclysm')).ok, true);
  assert.equal(KT.canTake(S, q('legend')).ok, false);
  S.rank = 'none';
  assert.equal(KT.canTake(S, { rank: 'copper' }).ok, false, 'not registered');
});

test('a scaling contract is set to your party when you take it, and pays for it; a fixed one is what it says', () => {
  const g = makeGame();
  g.S.rank = 'gold';
  levelTo(g, 17);
  const q = post(g, 'c_graverobbers');
  assert.deepEqual(q.scale, { lo: 14, hi: 20 });
  const base = q.reward.coin;
  assert.match(KT.levelText(q, g.partyLevel()), /level 14 to 20 \(17 for you now\)/);
  const now = KT.payAt(q, 17);
  assert.ok(now.coin > base, 'a stronger party is paid more for stronger quarry');
  g.acceptQuest(q);
  assert.equal(q.lvl, 17);
  assert.equal(q.scaled, true);
  assert.equal(q.reward.coin, now.coin);
  assert.ok(q.reward.coin < KT.payAt({ ...q, scaled: false, reward: { ...q.reward, coin: base } }, 20).coin, 'the top of the band pays more still');
  assert.match(KT.levelText(q), /Level 17 \(set to your party when taken\)/);
  const leader = KT.packMembers(q, q.stages[2].groups[0])[0];
  assert.deepEqual(leader, ['cultist', 21, 'the cult\'s celebrant'], 'its people stand at the level it was set to');
  g.acceptQuest(q); // taking it again changes nothing
  assert.equal(q.reward.coin, now.coin);
  // a party far below or above the band: the band's edge
  const low = makeGame(); low.S.rank = 'gold';
  const ql = post(low, 'c_graverobbers'); low.acceptQuest(ql);
  assert.equal(ql.lvl, 14); assert.equal(ql.reward.coin, base);
  const high = makeGame(); high.S.rank = 'gold'; levelTo(high, 60);
  const qh = post(high, 'c_graverobbers'); high.acceptQuest(qh);
  assert.equal(qh.lvl, 20);
  // fixed: the same hounds for everyone
  const f = post(high, 'c_hell_hounds');
  const fixed = { ...f.reward };
  assert.equal(f.scale, null);
  assert.match(KT.levelText(f), /Level 15, fixed/);
  high.acceptQuest(f);
  assert.equal(f.lvl, 15);
  assert.deepEqual(f.reward, fixed);
});

test('a chain: find the place, beat the groups on the ground there, follow the trail, report it', () => {
  const g = makeGame();
  g.S.rank = 'gold';
  levelTo(g, 16);
  g.world = flat;
  const E = new Entities(g);
  g.entities = E;
  const q = post(g, 'c_graverobbers', 11);
  g.acceptQuest(q);
  delete q.race; // no rival team racing it (rpg/rivals.js): beating one to it pays 2 points more
  const go = (st) => { g.player.body.pos.x = st.site.x; g.player.body.pos.z = st.site.z; };
  const mine = () => E.packs.filter((p) => p.qid === q.id);
  assert.match(Q.questProgressText(q, g.questCtx()), /^Stage 1 of 3: Find the opened barrow, in /);
  // far off: nothing happens
  g.player.body.pos.x = q.stages[0].site.x + 40; g.player.body.pos.z = q.stages[0].site.z;
  E.syncContracts();
  assert.equal(q.stage, 0);
  // at the spot: what is there, and where it leads
  go(q.stages[0]);
  E.syncContracts();
  assert.equal(q.stage, 1);
  assert.ok(g.asked.at(-1)?.text.includes('The stone has been levered off'), 'you are told what you found');
  // the diggers: two groups on the ground at the next spot, once you are near it
  go(q.stages[1]);
  E.syncContracts();
  assert.equal(mine().length, 2, 'both groups are there');
  E.syncContracts();
  assert.equal(mine().length, 2, 'and not twice over');
  for (const p of mine()) assert.ok(p.members.every(([, l]) => l >= 1) && Math.hypot(p.home.x - q.stages[1].site.x, p.home.z - q.stages[1].site.z) < 16);
  const [a, b] = mine();
  E.removePack(a); g.contractGroupBeaten(a);
  assert.equal(q.stage, 1);
  assert.match(Q.questProgressText(q, g.questCtx()), /\(1 of 2 groups left\)/);
  E.syncContracts();
  assert.equal(mine().length, 1, 'a group beaten stays beaten');
  E.removePack(b); g.contractGroupBeaten(b);
  assert.equal(q.stage, 2);
  // the celebrant
  go(q.stages[2]);
  E.syncContracts();
  assert.equal(mine().length, 1);
  const boss = mine()[0];
  assert.equal(boss.members[0][2], 'the cult\'s celebrant');
  assert.equal(boss.ents[0].name, 'the cult\'s celebrant', 'the one on the ground carries the name');
  assert.equal(Q.questReady(q, g.questCtx()), false);
  E.removePack(boss); g.contractGroupBeaten(boss);
  assert.equal(q.progress, 1);
  assert.ok(Q.questReady(q, g.questCtx()), 'ready to report');
  E.syncContracts();
  assert.equal(mine().length, 0, 'nothing more is put on the ground for it');
  const coin = g.S.coin, pts = g.S.rankPts;
  g.completeQuest(q);
  assert.equal(g.S.coin - coin, q.reward.coin);
  assert.equal(g.S.rankPts - pts, q.reward.pts);
  assert.ok(g.S.questsDone.includes('c_graverobbers'));
});

test('a contract\'s groups leave the ground when you go away, or when it is given up', () => {
  const g = makeGame();
  g.S.rank = 'iron';
  g.world = flat;
  const E = new Entities(g);
  g.entities = E;
  const q = post(g, 'c_bandit_camp', 3);
  g.acceptQuest(q);
  g.player.body.pos.x = q.stages[0].site.x; g.player.body.pos.z = q.stages[0].site.z;
  E.syncContracts();
  assert.equal(E.packs.filter((p) => p.qid === q.id).length, 3);
  g.player.body.pos.x += 300;
  E.syncContracts();
  assert.equal(E.packs.filter((p) => p.qid === q.id).length, 0, 'gone when you are far off');
  g.player.body.pos.x -= 300;
  E.syncContracts();
  assert.equal(E.packs.filter((p) => p.qid === q.id).length, 3, 'back when you return');
  g.failQuest(q, 'The deadline passed.');
  E.syncContracts();
  assert.equal(E.packs.filter((p) => p.qid === q.id).length, 0, 'gone when the contract is');
});

test('a wanted felon: alive pays half as much again; an alive-only poster halves a corpse; a bribe ends it', async () => {
  const g = makeGame();
  g.S.rank = 'gold';
  levelTo(g, 15);
  g.world = flat;
  const E = new Entities(g);
  g.entities = E;
  const find = (alive) => { for (let s = 1; s < 200; s++) { const q = Q.makeQuestFromTemplate(TPL('w_felon_gold'), new RNG(s), g.S.t); if (q.bounty.alive === alive) { g.S.board.push(q); return q; } } };
  const any = find('any'), only = find('only');
  assert.match(any.desc, /^WANTED, DEAD OR ALIVE: /);
  assert.match(only.desc, /^WANTED ALIVE: .*halved/);
  const pay = (q, took) => KT.bountyPay({ ...q, bounty: { ...q.bounty, took } }).coin;
  assert.equal(pay(any, 'alive'), Math.round(any.reward.coin * 1.5));
  assert.equal(pay(any, 'dead'), any.reward.coin);
  assert.equal(pay(only, 'alive'), only.reward.coin);
  assert.equal(pay(only, 'dead'), Math.round(only.reward.coin * 0.5));
  // beaten on the ground: you are asked what to do with them
  g.acceptQuest(any);
  g.player.body.pos.x = any.stages[0].site.x; g.player.body.pos.z = any.stages[0].site.z;
  E.syncContracts();
  const p = E.packs.find((x) => x.qid === any.id);
  assert.equal(p.members[0][0], 'cultist');
  assert.equal(p.members[0][2], any.bounty.name);
  E.removePack(p); g.contractGroupBeaten(p);
  await new Promise((r) => setTimeout(r, 5));
  const ask = g.asked.at(-1);
  assert.ok(ask.text.includes(any.bounty.name) && ask.opts.length === 3, 'bring them in, finish them, or take the bribe');
  assert.match(ask.opts[0].label, /alive/);
  ask.opts[0].fn();
  assert.equal(any.bounty.took, 'alive');
  assert.match(Q.questProgressText(any, g.questCtx()), /taken alive\. Report to the guild/);
  const coin = g.S.coin, karma = g.S.player.karma;
  g.completeQuest(any);
  assert.equal(g.S.coin - coin, Math.round(any.reward.coin), 'paid as brought in');
  assert.ok(any.reward.coin > 2600, 'half as much again');
  assert.ok(g.S.player.karma > karma);
  // the bribe: money, and the contract is gone
  const other = find('any');
  g.acceptQuest(other);
  other.progress = 1;
  g.asked = [];
  g.bountyChoice(other);
  const k0 = g.S.player.karma, c0 = g.S.coin;
  g.asked[0].opts[2].fn();
  assert.equal(g.S.coin - c0, KT.bribe(other));
  assert.ok(g.S.player.karma < k0, 'letting a murderer go for money weighs on you');
  assert.equal(other.state, 'failed');
  assert.ok(!g.S.quests.includes(other));
  // a choice never made (the game was left while it was asked) is brought in alive
  const left = find('only');
  g.acceptQuest(left);
  left.progress = 1;
  assert.ok(Q.questReady(left, g.questCtx()));
  const c1 = g.S.coin;
  g.completeQuest(left);
  assert.equal(left.bounty.took, 'alive');
  assert.equal(g.S.coin - c1, left.reward.coin);
});

test('a wanted beast is hunted down and reported like any contract; no deliveries to the dead', () => {
  const g = makeGame();
  g.S.rank = 'gold';
  const q = post(g, 'w_beast_troll_gold', 4);
  assert.match(q.desc, /^WANTED: .*troll old enough to be grey/);
  assert.ok(q.bounty.beast);
  g.acceptQuest(q);
  KT.groupBeaten(q, 0);
  assert.equal(q.progress, 1);
  assert.match(Q.questProgressText(q, g.questCtx()), /^Done\. Report to the guild/);
  const coin = g.S.coin;
  g.completeQuest(q);
  assert.equal(g.S.coin - coin, q.reward.coin, 'a beast pays what the poster says');
  // the elder of Hollin dead: nobody posts a delivery to him
  g.S.rank = 'copper';
  g.S.npcs.hollin_elder.alive = false;
  for (let d = 0; d < 30; d++) { g.S.board = []; Q.refreshBoard(g.S, g.S.t + d * DAY, d * 7 + 3); assert.ok(!g.S.board.some((x) => x.tpl === 'c_letter_hollin')); }
});

const { questTargets } = await import('../js/ui/minimap.js');
for (const online of [false, true]) {
  test(`two trolls stand at the fixed marker in ${online ? 'co-op' : 'solo'} and stay defeated`, () => {
    const g = makeGame(), E = g.entities = new Entities(g);
    if (online) g.S.coop = { id: 'world' };
    const q = post(g, 'troll_hunt');
    q.target.n = 2;
    g.acceptQuest(q);
    const marker = () => questTargets(g).find(t => t.q === q);
    const t = marker();
    g.player.body.pos.x += 250;
    assert.equal(marker().x, t.x);
    assert.equal(marker().z, t.z);
    g.world.getChunk(t.x >> 5, t.z >> 5);
    Object.assign(g.player.body.pos, { x: t.x, z: t.z });
    E.syncQuarry(); E.syncQuarry();
    assert.equal(E.packs.length, 1);
    assert.deepEqual(E.packs[0].members.map(m => m[0]), ['troll', 'troll']);
    assert.equal(marker().x, E.packs[0].home.x);
    assert.equal(marker().z, E.packs[0].home.z);
    assert.ok(Math.hypot(t.x - marker().x, t.z - marker().z) <= 6);
    Q.onKillForQuests(g.S, 'troll'); Q.onKillForQuests(g.S, 'troll');
    E.syncQuarry();
    assert.equal(E.packs.length, 0);
    assert.match(marker().what, /Report/);
  });
}

test('Carne scouts in a hosted game stay beaten after a duplicate callback, tracker refresh and reload', () => {
  const g = makeGame(), E = g.entities = new Entities(g);
  g.world = flat; g.S.coop = { id: 'host' };
  const q = post(g, 'c_goblin_scouts');
  g.acceptQuest(q);
  Object.assign(g.player.body.pos, q.stages[0].site);
  E.syncContracts();
  assert.equal(E.packs.length, 2);
  for (const p of [...E.packs]) {
    const target = questTargets(g).find(t => t.q === q);
    assert.deepEqual([target.x, target.z], [p.home.x, p.home.z]);
    g.contractGroupBeaten(p); g.contractGroupBeaten(p);
    E.syncContracts();
  }
  assert.equal(q.progress, 1);
  assert.equal(E.packs.length, 0);
  const restored = JSON.parse(JSON.stringify(q));
  restored.progress = 0; // even with a stale completion flag
  g.S.quests = [restored];
  for (let i = 0; i < 20; i++) E.syncContracts();
  assert.equal(E.packs.length, 0);
  assert.ok(Q.questReady(restored, g.questCtx()));
  assert.match(Q.questProgressText(restored, g.questCtx()), /Report/);
  assert.match(questTargets(g)[0].what, /Report/);
});

test('a stale co-op board and old duplicate save cannot reset the scouting party', () => {
  const g = makeGame(), q = post(g, 'c_goblin_scouts');
  const stale = structuredClone(q);
  g.acceptQuest(q); KT.groupBeaten(q, 0);
  g.S.board = [stale]; g.acceptQuest(stale);
  assert.equal(g.S.quests.length, 1);
  assert.deepEqual(q.killed, [0]);
  stale.state = 'active';
  KT.groupBeaten(q, 1);
  const repaired = KT.reconcileHunts([stale, q]);
  assert.equal(repaired.length, 1);
  assert.ok(Q.questReady(repaired[0], g.questCtx()));
});

test('co-op helpers receive only the matching posting and stage, once', () => {
  const g = makeGame(), q = post(g, 'c_goblin_scouts');
  g.acceptQuest(q);
  g.creditSharedHunt('different:0:1|' + q.id + ':1:0');
  assert.deepEqual(q.killed, []);
  g.creditSharedHunt(q.id + ':0:0');
  g.creditSharedHunt(q.id + ':0:0');
  assert.deepEqual(q.killed, [0]);
  g.creditSharedHunt(q.id + ':0:1');
  assert.ok(Q.questReady(q, g.questCtx()));
});
test('simultaneous hunts use distinct markers for different quarry', () => {
  const g = makeGame();
  for (const k of ['wolf_cull', 'boar_meat', 'bandits']) g.acceptQuest(post(g, k));
  const targets = questTargets(g);
  assert.equal(new Set(targets.map(t => t.x + ',' + t.z)).size, 3);
});

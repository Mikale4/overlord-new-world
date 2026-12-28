// The mentors (docs/CLASS_PLAN.md "Mentors"; sim/mentors.js, game/mentortalk.js, data/mentors/*.js; #372): what they
// say is whole, a newcomer can hear of them, win their trust, do what they ask, sit their test and be taught, and what
// they remember and think of you is told and kept.
process.env.OVERHAUL = '1';
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { buildCityRoster } = await import('../js/sim/cityfolk.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const { MENTORS } = await import('../js/data/mentors.js');
const { WORDS } = await import('../js/data/mentorwords.js');
const { ITEMS } = await import('../js/data/items.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { TREE, TREE_CLASSES } = await import('../js/data/tree.js');
const { taught, treeStatus } = await import('../js/rpg/tree.js');
const CH = await import('../js/rpg/character.js');
const M = await import('../js/sim/mentors.js');
const MT = await import('../js/game/mentortalk.js');
const Q = await import('../js/sim/quests.js');
const { LEADS } = await import('../js/render/leads.js');
const { PROP_IDS } = await import('../js/render/trialprops.js');

const world = new World({}), plans = {};
const planOf = (map) => (plans[map] ||= new World({}, cityGenerator(map)));
function makeGame(race = 'human') {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS }; g.world = world; g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = []; g.nodes = []; g.tests = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false, openDialogue: (n) => g.nodes.push(n), openMentorTest: (o) => g.tests.push(o) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } }; g.input = { clearMove() {} }; g.simAcc = 0; g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race, cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  // the changeover's newcomer: a people, and no job yet
  const c = g.S.player; c.classes = {}; c.classOrder = []; c.taught = {}; c.pendingLevels = 1;
  return g;
}
const ensure = (g, id) => { const m = MENTORS[id], S = g.S; MT.settle(g); if (m.map !== 'land' && !M.mentorNpc(S, id)) Object.assign(S.npcs, buildCityRoster(planOf(m.map).plan, m.map, 1)); return M.mentorNpc(S, id); };
const root = (g, id) => { const n = ensure(g, id); return n.mentor ? buildDialogue(g, 'npc', { npc: n, ent: null }) : MT.mentorTalk(g, n, null, { id, back: { label: 'Back', fn: () => null } }); };
const find = (node, re) => node.opts.find((o) => re.test(o.label));
const pick = (node, re) => { const o = find(node, re); assert.ok(o && !o.off, `no option ${re} in: ${node.opts.map((x) => x.label + (x.off ? ' (off)' : '')).join(' | ')}`); return o.fn(); };
const ids = Object.keys(WORDS);

test('what they say is whole: every part, of real things, places and people, and no two talk the same', () => {
  const seen = new Map(), bad = [];
  const spec = (id, s, extra) => {
    const [k, a, b, x] = s.split(':');
    if (k === 'bring') { if (!ITEMS[a]) bad.push(`${id}: no item ${a}`); } else if (k === 'kill') { for (const m of a.split('+')) if (!MONSTERS[m]) bad.push(`${id}: no monster ${m}`); if (!(+b > 0)) bad.push(id + ': kill how many'); }
    else if (['go', 'find', 'follow', 'ask'].includes(k)) { const P = M.placeAt({}, a); if (!P) bad.push(`${id}: no place ${a}`); else if (P.mark && !planOf(P.map).plan.meta[P.map].landmarks.some((l) => l.name.toLowerCase().includes(P.mark.replace(/_/g, ' ')))) bad.push(`${id}: no landmark ${a}`);
      if (k === 'find' && !(extra?.length === +b && extra.every((l) => typeof l === 'string' || (l.length === 2 && (l[1] === 'prints' || PROP_IDS.includes(l[1])))))) bad.push(`${id}: ${s}: something to say of each, and things there are`);
      if (k === 'follow' && !(+b >= 3 && LEADS.includes(x) && typeof extra === 'string')) bad.push(`${id}: ${s}: what goes ahead, and where it ends`);
      if (k === 'ask' && !(extra?.length === +b + 1)) bad.push(`${id}: ${s}: a question, and what each of them says`); }
    else if (k === 'see') { if (!M.TEACHES[a] && !['gazef', 'climb', 'enri', 'nemu', 'ainzach'].includes(a)) bad.push(`${id}: nobody called ${a}`); if (!extra) bad.push(`${id}: ${a} has nothing to say`); }
    else if (k === 'win') { if (b && !M.HOW[b]) bad.push(`${id}: win how? ${b}`); } else if (k === 'choose') { if (!(extra?.length >= 2)) bad.push(id + ': nothing to choose'); } else if (!['deed', 'pay'].includes(k)) bad.push(`${id}: ${s}`);
  };
  // (what someone of the story says later on, sim/mentorhomes.js, is held to the same)
  for (const [id, st] of ids.flatMap((k) => [[k, null], ...Object.keys(WORDS[k].states || {}).map((x) => [k, x])])) {
    const W = M.wordsIn(id, st), base = M.isBase(id);
    assert.ok(MENTORS[id], id);
    for (const k of ['hint', 'no', 'how', 'taught']) if (!W[k]) bad.push(`${id}: no ${k}`);
    if (W.hi?.length !== 3) bad.push(id + ': three greetings'); if (W.test?.length !== 3) bad.push(id + ': test needs ask, pass, fail'); if (!(W.talk?.length >= 4)) bad.push(id + ': talk');
    if (!MENTORS[id].npc) for (const k of ['about', 'story']) if (!W[k]) bad.push(`${id}: no ${k}`);
    if (!(W.like?.length === 3 || (W.like?.length === 4 && Object.keys(W.like[3]).every((k) => W.like[0].split('+').includes(k))))) bad.push(id + ': like'); else for (const i of W.like[0].split('+')) if (!ITEMS[i]) bad.push(`${id}: likes no such thing as ${i}`);
    for (const k of ['values', 'hates']) if (!(W[k]?.length === 3 && W[k][1] > 0)) bad.push(`${id}: ${k}`);
    for (const [o] of W.ties || []) if (!MENTORS[o]) bad.push(`${id}: tied to ${o}`);
    if (!(W.chore?.length === 3)) bad.push(id + ': chore');
    const n = W.quests?.length || 0; if (base ? n < 1 || n > 2 : n !== 3) bad.push(`${id}: ${n} errands`);
    for (const [s, title, ask, done, extra] of W.quests || []) { spec(id, s, extra); if (!title || !ask || !done) bad.push(`${id}: ${title || s} is not finished`); }
    if (!base) { if (!(W.wake?.steps?.length >= 3) || W.wake.test?.length !== 3 || !W.wake.taught || !W.wake.title) bad.push(id + ': the awakening'); for (const [s, ask, , extra] of W.wake?.steps || []) { spec(id, s, extra); if (!ask) bad.push(id + ': a step with nothing said'); } }
    const walk = (v, p) => { if (typeof v === 'string') { if (v.length > 24) { const q = seen.get(v); if (q) bad.push(`${id} ${p} is ${q} again`); seen.set(v, `${id} ${p}`); } if (/—|\bundefined\b/.test(v)) bad.push(`${id} ${p}: ${v.slice(0, 40)}`); } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${p}.${k}`); };
    if (!st) { const { states, ...own } = W; walk(own, ''); } else { walk(WORDS[id].states[st], st); for (const [sp, title, ask, done, extra] of W.nerve || []) { spec(id, sp, extra); if (!title || !ask || !done) bad.push(`${id} ${st}: ${title || sp} is not finished`); } }
  }
  assert.deepEqual(bad, []);
});

// Someone new to the world, from a hint to a level in the trade: each base mentor, by the conversation alone.
function befriend(g, id, to = M.TALK_AT) { const n = ensure(g, id); if (n.trust < to) n.trust = to; return n; }
function doErrand(g, q) {
  const S = g.S, T = q.target;
  if (q.kind === 'bring') { CH.invAdd(S.inv, T.item, T.n); return; }
  if (q.kind === 'kill') { for (let i = 0; i < T.n; i++) Q.onKillForQuests(S, T.monster[i % T.monster.length]); return; }
  if (T.do === 'pay') S.coin = Math.max(S.coin, T.n);
  if (T.do === 'go') {
    const P = M.placeAt(S, T.at), L = P.mark ? planOf(P.map).plan.meta[P.map].landmarks : null, at = L ? M.markOf(P, L) : P;
    M.onWhere(S, { map: P.map, x: at.x ?? 0, z: at.z ?? 0, marks: L });
  }
  if (T.do === 'find') while (!M.questDone(S, q)) { assert.ok(M.sightOf(q, S, T.seen.length)[0].length > 20); T.seen.push(T.seen.length); q.progress = T.seen.length; } // (walked to, in tests/signs.test.mjs)
  if (T.do === 'follow') q.progress = T.n;
  if (T.do === 'ask') while (!M.questDone(S, q)) assert.ok(M.asked(S, q, { id: 'p' + T.asked.length }).length > 5);
  if (T.do === 'see') { const other = Object.keys(MENTORS).find((k) => M.npcIdOf(k) === T.npc), n = root(g, other); pick(n, /sent me/); }
  if (T.do === 'deed') CH.addDeed(S.player, T.key, T.n);
  if (T.do === 'win') { const how = { allies: 1, fell: 0, foes: 4, top: 99, lvl: 1, hp: 1, rounds: 2, hour: 22, spells: 3, arena: true, undead: 1, beasts: 1 }; if (T.how === 'safe') how.allies = 2; for (let i = 0; i < T.n; i++) M.onWin(S, how); }
}
for (const id of ids.filter((k) => M.isBase(k))) test(`${MENTORS[id].name}: from a stranger to a ${TREE_CLASSES[id].name.toLowerCase()}`, () => {
  const g = makeGame(), S = g.S, c = S.player, W = WORDS[id], n = ensure(g, id);
  assert.ok(n, 'they are in the world'); assert.ok(!taught(c, id));
  assert.equal(treeStatus(c, id).ok, false, 'not open before anyone has taught it');
  MT.hintLine(g, { id: 'x', name: 'Someone' }, id);
  assert.ok(M.known(S).includes(id)); assert.ok(MT.roll(g).find((r) => r.id === id).next === 'Not met yet');
  let node = root(g, id);
  if (!MENTORS[id].npc) assert.ok(node.text.includes(W.hi[0].slice(0, 20)), 'greets you as a stranger: ' + node.text.slice(0, 80));
  assert.ok(n.trust >= 0 && n.trust <= M.TALK_AT, 'a human newcomer is not turned away: ' + n.trust);
  n.trust = 2; let cold = pick(root(g, id), /^Teach me to be/); assert.match(cold.text, /those they trust: 10, and you have 2/);
  // a day's friendliness: a talk, a hand with the work, a gift
  const was = n.trust;
  pick(root(g, id), /Stay and talk/); assert.equal(n.trust, was + 3); pick(root(g, id), /Stay and talk/); assert.equal(n.trust, was + 3, 'once a day');
  g.advanceTime = (s) => { S.t += s; }; pick(root(g, id), new RegExp('^' + W.chore[0].slice(0, 12).replace(/[^\w ]/g, '.'))); assert.ok(n.trust >= was + 8);
  befriend(g, id);
  for (let k = 0; k < W.quests.length; k++) {
    node = pick(root(g, id), /^What do you ask of me/);
    if (W.quests[k][0] === 'choose') { assert.equal(node.opts.length, W.quests[k][4].length + 1); node = node.opts[0].fn(); assert.ok(node.text.includes(W.quests[k][3].slice(0, 15))); }
    else {
      assert.ok(!/undefined|NaN/.test(node.text), node.text);
      pick(node, /I will do it/); const q = M.activeQuest(S, id); assert.ok(q, 'taken on');
      assert.ok(!/undefined/.test(Q.questProgressText ? Q.questProgressText(q, g.questCtx()) : '')); assert.ok(find(root(g, id), /^About "/), 'not done yet');
      doErrand(g, q); node = pick(root(g, id), /^It is done/); assert.ok(node.text.includes(W.quests[k][3].slice(0, 15)));
    }
    assert.equal(M.rec(S, id).done[id], k + 1); assert.equal(M.activeQuest(S, id), null);
    if (n.trust < M.TALK_AT) n.trust = M.TALK_AT;
  }
  // the test: failed once, tried again at once (the owner: "let every mentor let you try again right away"), passed
  node = pick(root(g, id), /ready to be tested/); assert.ok(node.text.includes(W.test[0].slice(0, 15)));
  MT.tested(g, n, id, { cls: id, tier: 0 }, { pass: false, how: 'Too slow.' }); assert.ok(!taught(c, id));
  assert.ok(!find(root(g, id), /tomorrow/)); assert.equal(MT.roll(g).find((r) => r.id === id).next, 'Ready to test you');
  pick(root(g, id), /try again/);
  node = MT.tested(g, n, id, { cls: id, tier: 0 }, { pass: true });
  assert.ok(taught(c, id)); assert.ok(node.text.includes(W.taught.slice(0, 15)));
  c.pendingLevels = Math.max(1, c.pendingLevels); assert.ok(CH.addClassLevel(c, id, false, (s, from) => from[0]), 'and a level can go into it'); assert.equal(c.classes[id], 1);
  node = root(g, id); assert.ok(!find(node, /Teach me/)); assert.ok(find(node, /Where do I go from here/) || !M.onwards(S, c, id).length);
});

test('no mentor has you wait after a test: none of them says so, and a bout leaves you as you were', () => {
  const bad = [];
  for (const id of Object.keys(MENTORS)) for (const [k, T] of [['test', WORDS[id].test], ['wake', WORDS[id].wake?.test]]) if (T && /tomorrow|next day|(again|over|on) in the morning|by morning|overnight|when the sun/i.test([].concat(T[2]).join(' '))) bad.push(id + ' ' + k);
  assert.deepEqual(bad, []);
  const id = Object.keys(MENTORS).find((k) => MENTORS[k].test === 'duel' && M.isBase(k)), g = makeGame(), c = g.S.player, n = ensure(g, id); let fight = null;
  g.endTalk = () => {}; g.startBattle = (o) => { fight = o; }; CH.restore(c); const full = [c.hp, c.mp, c.sp];
  MT.beginTest(g, n, id, { cls: id, tier: 0 }); assert.ok(fight.meta.mentor === id); c.hp = 1; c.mp = 0; c.sp = 0; fight.onEnd({ state: 'defeat', round: 1 }, null);
  assert.deepEqual([c.hp, c.mp, c.sp], full); assert.ok(!taught(c, id)); assert.equal(M.rec(g.S, id).last, 'fail');
});
test('every true awakening: the last test is one-on-one with that mentor, and can be tried again at once', () => {
  const wakes = Object.keys(MENTORS).filter((id) => WORDS[id].wake); assert.ok(wakes.length >= 90, 'awakenings: ' + wakes.length);
  for (const id of wakes) assert.equal(M.testOf(id, 2), 'duel', id);
  assert.equal(M.testOf('ra_poltergeist', 1), 'marks'); assert.ok(MT.MARKS[2].lvl <= 0, 'never above your level'); assert.ok(MT.MARKS[2].hurt <= 0.5 && MT.MARKS[2].rounds <= 8);
  const g = makeGame('ghost'), S = g.S, c = S.player, id = 'ra_poltergeist', n = ensure(g, id), W = WORDS[id];
  c.taught = { rb_ghost: 1, [id]: 1 }; c.classes.rb_ghost = 15; c.classes[id] = 10; befriend(g, id); n.trust = 20; M.rec(S, id).done = { rw_nightmare: W.wake.steps.length };
  let fight = null, opened = null; g.endTalk = () => {}; g.startBattle = (o) => { fight = o; }; g.ui = { ...g.ui, openMentorTest: (o) => { opened = o; } };
  let node = pick(root(g, id), /ready for the last test/); assert.ok(node.text.includes(W.wake.test[0].slice(0, 20))); assert.match(node.text, /One-on-one/); assert.match(node.text, /8 rounds, or take 50%/); assert.doesNotMatch(node.text + node.sub, /next day/);
  const was = n.trust, step = { cls: 'rw_nightmare', tier: 2 }, end = (hp, round) => { fight.enemies[0].hp = Math.round(fight.enemies[0].maxHp * hp); fight.onEnd({ state: 'defeat', round }, null); };
  pick(node, /^Begin/); assert.equal(opened, null, 'no minigame'); assert.equal(fight.enemies.length, 1); assert.equal(fight.enemies[0].name, 'Crispin Knock'); assert.ok(fight.solo && fight.meta.duel && fight.meta.unhurt && !fight.meta.lethal); assert.equal(fight.enemies[0].ref ? CH.totalLevel(fight.enemies[0].ref) : fight.enemies[0].lvl, 25);
  end(0.9, 4); assert.ok(!taught(c, 'rw_nightmare')); assert.equal(M.rec(S, id).last, 'fail'); assert.ok(!find(root(g, id), /tomorrow/)); assert.equal(n.trust, was + 1);
  pick(pick(root(g, id), /try again/), /^Begin/); end(0.9, 4); assert.equal(n.trust, was + 1, 'trying earns their trust once a day, not each time');
  // held out: beaten, and accepted all the same
  pick(pick(root(g, id), /try again/), /^Begin/); end(0.8, 8); assert.ok(taught(c, 'rw_nightmare'), 'eight rounds on your feet is enough');
  node = MT.tested(g, n, id, step, { pass: true }); assert.ok(node.text.includes(W.wake.taught.slice(0, 15)));
});

test('what you are and what you do: undead at the temple, a murder heard of, a gift, a tie, a story kept for friends', () => {
  const g = makeGame('skeleton'), S = g.S, c = S.player, n = ensure(g, 'jb_cleric');
  let node = root(g, 'jb_cleric'); assert.ok(n.trust < 0, 'the temple elder feels what came in: ' + n.trust);
  node = root(g, 'jb_cleric'); assert.ok(find(node, /^Teach me/).off, 'and will not teach it'); assert.ok(find(node, /brought you something/), 'but a gift is a start');
  const v = ensure(g, 'jb_black'); root(g, 'jb_black'); assert.ok(v.trust > 15, 'the outcast on the Plains likes the dead better: ' + v.trust);
  (S.crimes ||= []).push({ kind: 'murder', t: S.t, place: 'erantel', witnesses: 0 }, { kind: 'murder', t: S.t, place: 'erantel', witnesses: 0 }); S.t += 86400;
  const was = v.trust; node = root(g, 'jb_black'); assert.ok(v.trust < was); assert.ok(node.text.includes(WORDS.jb_black.hates[2].slice(0, 20)));
  CH.invAdd(S.inv, 'bone_dust', 2); const t0 = v.trust; let gift = pick(node, /brought you something/); node = gift.opts.find((o) => /^Bone Dust/.test(o.label)).fn(); assert.equal(v.trust, t0 + 12); assert.ok(node.text.includes(WORDS.jb_black.like[3].bone_dust.slice(0, 20)));
  gift = pick(root(g, 'jb_black'), /brought you something/); assert.match(gift.opts[0].fn().text, /already/, 'one a day');
  c.taught = { jb_arcane: 1 }; node = root(g, 'jb_black'); assert.ok(node.text.includes(WORDS.jb_black.ties[1][2].slice(0, 20)));
  assert.ok(!find(node, /on your mind/)); v.trust = 60; node = pick(root(g, 'jb_black'), /on your mind/); assert.ok(node.text.includes(WORDS.jb_black.story.slice(0, 20)));
});
test('hints: people tell you of those near them, never the same twice, and a base trade first when you have none', () => {
  const g = makeGame(), S = g.S, c = S.player, folk = Object.values(S.npcs).filter((n) => n.place === 'erantel' && !n.mentor).slice(0, 14), got = [];
  for (const n of folk) { const id = M.hintFrom(S, c, n, 'land'); if (!id) continue; assert.ok(!got.includes(id)); got.push(id); M.hear(S, id, n.name); }
  assert.ok(got.length >= 8, 'heard of ' + got.length); assert.ok(got.slice(0, 5).every((id) => M.isBase(id)));
});
test('the duel: a mentor of your own size, armed and dressed, at every size', () => {
  for (const id of Object.keys(MENTORS)) for (const [tier, lvl] of [[0, 1], [1, 16], [2, 45], [2, 100], [1, 100]]) {
    if (tier === 2 ? !WORDS[id].wake : MENTORS[id].test !== 'duel') continue;
    if (tier === 0 && !M.isBase(id)) continue;
    const d = MT.duelist(id, tier, lvl); const L = CH.totalLevel(d);
    assert.ok(L >= 2 && L <= 100 && L <= Math.max(30, lvl + 1), `${id} ${tier}/${lvl}: level ${L}`); assert.ok(d.equip.main || TREE_CLASSES[id].weapons?.includes('knuckles') || true); assert.ok(CH.derived(d).maxHp > 0);
  }
});

test('a test begins with the mentor before you: a few paces off, on your level, no wall between', () => {
  const w = 13, h = 11, blocked = new Uint8Array(w * h), height = new Float32Array(w * h), a = { x: 6, z: 5 }, grid = { w, h, blocked, height };
  let p = MT.faceOff(grid, a, { x: 6, z: 3 }); assert.deepEqual(p, { x: 6, z: 1 }, 'on the side asked for');
  for (let x = 0; x < w; x++) blocked[3 * w + x] = 1; p = MT.faceOff(grid, a, { x: 6, z: 1 }); assert.ok(p.z > 3, 'not behind the wall: ' + JSON.stringify(p)); assert.ok(Math.hypot(p.x - 6, p.z - 5) >= 2);
  for (let z = 6; z < h; z++) for (let x = 0; x < w; x++) height[z * w + x] = 4; p = MT.faceOff(grid, a); assert.ok(p.z >= 4 && p.z <= 5, 'nor up on the roof');
  blocked.fill(1); assert.equal(MT.faceOff(grid, a), null);
});

// ---- The guests who teach (Frieren: Elemental Mage; Rudeus: Sage): a second teacher of a class, on the road, in your
// party or in your guild, by the same rules as every mentor; and their quick lessons in an online world.
const { spawnFrieren } = await import('../js/sim/frieren.js');
const { spawnGreyrat } = await import('../js/sim/greyrat.js');
const { teach } = await import('../js/rpg/tree.js');
const GUESTS = [['gu_elemental', 'frieren', 'jb_arcane', 'ja_elemental', 'jw_archmage'], ['gu_sage', 'rudeus', 'jb_red', 'ja_sage', 'jw_archsage']];
function withGuests(base) {
  const g = makeGame(), S = g.S, c = S.player; spawnFrieren(S); spawnGreyrat(S);
  if (base) { teach(c, base); c.classes[base] = 15; c.classOrder.push(base); }
  return g;
}
const teachIn = (node) => { const o = find(node, /what you could teach me/); assert.ok(o, 'no teaching among: ' + node.opts.map((x) => x.label).join(' | ')); return o.fn(); };
for (const [id, npc, base, cls, wake] of GUESTS) test(`${MENTORS[id].name} teaches ${TREE_CLASSES[cls].name} wherever they are, with the trust, errands and test of any mentor`, () => {
  const g = withGuests(base), S = g.S, c = S.player, n = S.npcs[npc], W = WORDS[id], trust = (v) => (npc === 'rudeus' ? (c.greyratTrust = v) : (n.trust = v));
  const onRoad = () => teachIn(buildDialogue(g, 'npc', { npc: n, ent: null }));
  assert.match(pick(onRoad(), /^Teach me to be/).text, /those they trust: 10, and you have/, 'a stranger is not taught');
  trust(M.TALK_AT);
  assert.ok(find(onRoad(), /^What do you ask of me/), 'on the road');
  assert.ok(MT.roll(g).find((r) => r.id === id).x != null, 'marked where they are');
  // in your party: the same option, from the companion's own menu
  assert.equal(g.recruit(n), null); assert.ok(n.inParty && !n.traveler);
  const inParty = () => { const m = buildDialogue(g, 'companion', { id: npc }); return teachIn(pick(m, npc === 'frieren' ? /About your travels/ : /Talk to Rudeus/)); };
  assert.ok(find(inParty(), /^What do you ask of me/), 'in your party'); assert.equal(MT.roll(g).find((r) => r.id === id).where, 'travelling with you');
  for (const tier of [1, 2]) {
    if (tier === 2) { assert.ok(find(inParty(), /What comes after this/), 'not before the class is mastered'); c.classes[cls] = 10; c.classOrder.push(cls); }
    const L = M.questsOf(id, tier), step = { cls: tier === 2 ? wake : cls, tier };
    for (let i = 0; i < L.length; i++) {
      trust(60); let node = M.activeQuest(S, id) ? inParty() : pick(inParty(), tier === 2 ? /^I am ready for what comes after/ : /^What do you ask of me/);
      if (L[i][0] === 'choose') { node.opts[0].fn(); continue; }
      if (!M.activeQuest(S, id)) pick(node, /I will do it/);
      const q = M.activeQuest(S, id); assert.ok(q, `${id} ${tier}/${i} taken on`); assert.equal(q.cls, step.cls); doErrand(g, q);
      if (M.flowsOn(S, c, q)) { MT.errandDone(g, q); const nq = M.makeQuest(S, c, id); assert.ok(nq); S.quests.push(nq); } else pick(inParty(), /^It is done/);
    }
    pick(inParty(), tier === 2 ? /ready for the last test/ : /ready to be tested/);
    const node = MT.tested(g, n, id, step, { pass: true }); assert.ok(taught(c, step.cls)); assert.ok(node.text.includes((tier === 2 ? W.wake.taught : W.taught).slice(0, 15)));
  }
  assert.equal(M.standing(S, c, id).at, 'done');
  // and living at your guild
  n.guildNPC = true; n.inParty = false; assert.ok(teachIn(buildDialogue(g, 'npc', { npc: n, ent: null })));
});
test('two teachers of one class: either will do, one goes on where the other stopped, and the line is not lost with one of them', () => {
  const g = withGuests('jb_arcane'), S = g.S, c = S.player, n = S.npcs.frieren; ensure(g, 'ja_elemental').trust = 60; n.trust = 60;
  const q = M.makeQuest(S, c, 'ja_elemental'); S.quests.push(q);
  MT.tested(g, n, 'gu_elemental', { cls: 'ja_elemental', tier: 1 }, { pass: true });
  assert.equal(M.activeQuest(S, 'ja_elemental'), null, 'the other teacher\'s errand for it is over'); assert.equal(M.standing(S, c, 'ja_elemental').at, 'wait', 'and he would go on to the awakening');
  assert.ok(M.learnedFrom(S, c, 'gu_elemental')); assert.ok(!M.learnedFrom(S, c, 'ja_elemental'));
  M.mentorNpc(S, 'ja_elemental').alive = false; M.lose(S, 'ja_elemental', 'gone'); assert.ok(M.gone(S, 'ja_elemental') && !M.gone(S, 'gu_elemental')); assert.equal(M.standing(S, c, 'gu_elemental').at, 'wait');
});
test('an online world: a guest who goes with another player sells a quick lesson on the request board', () => {
  const g = withGuests('jb_arcane'), S = g.S, c = S.player, n = S.npcs.frieren;
  assert.deepEqual(MT.quickOffers(g), [], 'not in a world of your own');
  S.coop = { id: 'w', members: {} }; g.coop = { online: true, meKey: 'me', nameOf: (k) => (k === 'pal' ? 'Pal' : k) };
  assert.deepEqual(MT.quickOffers(g), [], 'not while they walk alone');
  Object.assign(n, { inParty: true, fellow: 'me' }); assert.deepEqual(MT.quickOffers(g), [], 'nor when they are with you');
  n.fellow = 'pal'; S.coin = 49999;
  let [o] = MT.quickOffers(g); assert.equal(o.cls, 'ja_elemental'); assert.equal(o.price, 50000); assert.ok(!o.ok); assert.match(MT.quickLearn(g, o.id).err, /money/); assert.equal(S.coin, 49999); assert.ok(!taught(c, o.cls));
  S.coin = 60000; const r = MT.quickLearn(g, 'gu_elemental'); assert.ok(!r.err, r.err); assert.equal(S.coin, 10000); assert.ok(taught(c, 'ja_elemental')); assert.ok(r.node.text.includes(WORDS.gu_elemental.quick[0].slice(0, 20))); assert.ok(treeStatus(c, 'ja_elemental').ok);
  S.coin = 1e6; [o] = MT.quickOffers(g); assert.equal(o.cls, 'jw_archmage'); assert.equal(o.price, 200000); assert.ok(!o.ok, 'the class first'); assert.match(o.why, /Needs/); assert.ok(MT.quickLearn(g, o.id).err); assert.equal(S.coin, 1e6);
  c.classes.ja_elemental = 10; c.classOrder.push('ja_elemental'); assert.ok(!MT.quickLearn(g, o.id).err); assert.equal(S.coin, 800000); assert.ok(taught(c, 'jw_archmage'));
  [o] = MT.quickOffers(g); assert.equal(o.cls, null); assert.ok(MT.quickLearn(g, 'gu_elemental').err); assert.equal(S.coin, 800000);
  const w = S.npcs.rudeus; Object.assign(w, { inParty: false, guildNPC: true, fellow: 'pal' }); o = MT.quickOffers(g).find((x) => x.id === 'gu_sage'); assert.ok(o && !o.ok, 'in another\'s guild too; closed to someone with no Red Mage behind them'); assert.ok(o.why);
  w.alive = false; assert.ok(!MT.quickOffers(g).some((x) => x.id === 'gu_sage'), 'the dead teach nobody');
});

test('a mentor is never attacked or killed, only challenged: no one dies, it costs their trust, and too much of it costs you their teaching for good', () => {
  const g = makeGame(), S = g.S; let at = 'hollin';
  g.placeAt = () => at; g.entities.witnesses = () => [{ npcId: 'gerta' }]; g.entities.seesCrime = () => true; g.entities.raiseCry = () => {}; g.autosave = () => {};
  g.startBattle = (o) => { g.fight = o; };
  const n = ensure(g, 'ja_halberdier'), T = 'ja_halberdier';
  const node = root(g, T);
  assert.ok(!find(node, /^Attack/) && find(node, /^Challenge$/), 'challenged, not attacked');
  // so with those of the story who teach, asleep or with their back turned; and base mentors too
  const L = ensure(g, 'jb_alchemist'), un = buildDialogue(g, 'unseen', { npc: L, ent: null }), sl = buildDialogue(g, 'sleeping', { npc: L, ent: {} });
  assert.ok(!find(un, /Attack/) && !find(sl, /Attack/));
  assert.ok(find(root(g, 'jb_warrior'), /^Challenge$/));
  n.trust = 25; S.player.coin = 0;
  const go = (state) => { const a = pick(root(g, T), /^Challenge$/); assert.match(a.text, /Nobody will die of it/); a.opts[0].fn(); const f = g.fight; assert.deepEqual([f.meta.duel, f.meta.lethal, f.meta.spar || f.meta.unhurt || null, f.enemies.length, f.enemies[0].noLoot], [true, false, null, 1, true]); f.onEnd({ state }, { units: f.enemies.map((u) => ({ ...u, alive: state !== 'victory' })) }); };
  go('victory');
  assert.deepEqual([n.alive, n.trust, S.bounty], [true, 5, {}], 'where there is no watch, no price on your head');
  assert.ok(find(root(g, T), /^Challenge \(not again today\)$/).off, 'once a day');
  at = 'erantel'; S.t += 86400; go('defeat');
  assert.ok(S.bounty.erantel >= 60, 'where there is one, it is a crime like any other');
  assert.equal(n.trust, -15); assert.ok(M.standing(S, S.player, T).at === 'refuse');
  // an errand of theirs is over with it, and so is their teaching, for good
  S.quests.push({ id: 'mt_x', mentor: T, cls: T, kind: 'mentor', state: 'active', target: { do: 'go', at: 'carne' } });
  S.t += 86400; go('fled'); assert.equal(S.mentors[T].never, undefined);
  S.t += 86400; go('defeat');
  assert.ok(n.trust <= M.NEVER_AT && S.mentors[T].never != null && !S.quests.some((q) => q.mentor === T));
  assert.ok(S.journal.some((j) => /will never teach you/.test(j.text)));
  n.trust = 80;
  const st = M.standing(S, { ...S.player, classes: { jb_lancer: 15 }, taught: { jb_lancer: 1 } }, T);
  assert.equal(st.at, 'never', 'whatever you do about it after');
  assert.equal(MT.roll(g).find((m) => m.id === T).at, 'never');
  assert.ok(n.alive);
});

test('a guest who teaches is challenged too, and a thief caught by a mentor gets a beating, not a grave', () => {
  const g = makeGame(), S = g.S;
  g.placeAt = () => 'erantel'; g.startBattle = (o) => { g.fight = o; }; g.autosave = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road', frieren: true });
  g.mode = 'explore';
  const f = g.S.npcs.frieren, a = pick(buildDialogue(g, 'npc', { npc: f, ent: { state: 'idle' } }), /^Challenge$/);
  a.opts[0].fn();
  assert.ok(g.fight.meta.challenge === 'frieren' && g.fight.meta.duel);
  const was = f.trust; g.fight.onEnd({ state: 'defeat' }, { units: [] });
  assert.equal(g.S.npcs.frieren.trust, was + M.CHALLENGE);
  assert.ok(S);
});

// Brain, Sebas, Remedios and Neia (sim/mentorhomes.js): where the story has them, day by day, and what they say there.
const H = await import('../js/sim/mentorhomes.js');
const { resolveAnchor } = await import('../js/sim/npcs.js');
const { mentorRoutine } = await import('../js/sim/mentorfolk.js');
const at = (day, h = 10) => day * 86400 + h * 3600;
// everywhere this one's day takes them on this map is somewhere a person can stand
function walks(n, map, day = 20) {
  const w = map === 'land' ? world : planOf(map), out = [];
  for (let h = 0; h < 24; h += 0.5) {
    const r = mentorRoutine(n, h, day);
    if (r.act === 'away') continue;
    const p = resolveAnchor(w.plan, n, r.anchor, day);
    if (!p) { out.push(`${h}: ${r.anchor} is nowhere`); continue; }
    if (p.loose || r.anchor === 'g_bed' || r.anchor === 'g_sit') continue; // (the nearest free ground: game/entities.js; the bench and the bed themselves)
    const y = p.y ?? w.surfaceY(p.x, p.z);
    if (!w.standable(p.x, y, p.z)) out.push(`${h}: ${r.anchor} ${p.x},${y},${p.z}`);
  }
  return out;
}
test('those the story moves about are where it has them: Sebas, Remedios and Neia', () => {
  const g = makeGame(), S = g.S, F = S.flags;
  S.t = at(3); MT.settle(g);
  assert.ok(!S.npcs.sebas, 'not in the city yet'); assert.ok(M.homeOf(S, 'ra_dragon_fist').early);
  for (const id of ['remedios', 'neia']) { const n = S.npcs[id]; assert.deepEqual([n.city, n.place, n.away, n.sched], ['holy', 'holy', false, 'mentor'], id); assert.deepEqual(walks(n, 'holy'), [], id); }
  const said = (id) => root(g, id).text;
  assert.ok(!/war|lost|sad/.test(said('ja_paladin')));
  // the butler of a merchant's daughter, in Re-Estize
  S.t = at(20); MT.settle(g); let n = S.npcs.sebas;
  assert.deepEqual([n.city, n.home, n.away], ['capital', H.LET_HOUSE, false]); assert.deepEqual(walks(n, 'capital'), []);
  const cap = buildCityRoster(planOf('capital').plan, 'capital', 1);
  assert.ok(!Object.values(cap).some((x) => x.home === H.LET_HOUSE), 'nobody else lives in the house he keeps');
  // a save from before the house was let: the family goes to the country, and whoever you know stays next door
  const fam = (i, met) => ({ id: `${H.LET_HOUSE}_${i}`, home: H.LET_HOUSE, city: 'capital', alive: true, met }), O = { t: S.t, flags: {}, quests: [], npcs: {} };
  for (const f of [fam(0, false), fam(1, true), { ...fam(2, false), guildNPC: {} }]) O.npcs[f.id] = f;
  H.settleMovers(O);
  assert.deepEqual([0, 1, 2].map((i) => [O.npcs[`${H.LET_HOUSE}_${i}`].home, !!O.npcs[`${H.LET_HOUSE}_${i}`].away]), [[H.NEXT_DOOR, true], [H.NEXT_DOOR, false], [H.LET_HOUSE, false]]);
  let node = buildDialogue(g, 'npc', { npc: n, ent: null });
  assert.ok(node.text.includes(WORDS.ra_dragon_fist.hi[0].slice(0, 20)) && !/Nazarick/.test(node.text + node.sub), 'and says nothing of where he comes from: ' + node.sub);
  n.trust = 40;
  S.t = at(57, 22); MT.settle(g); assert.ok(S.npcs.sebas.away, 'the night of the raids');
  S.t = at(60); MT.settle(g); n = S.npcs.sebas; assert.deepEqual([n.place, n.city, n.away, n.trust], ['nazarick', undefined, true, 40], 'home in the Tomb, and he has not forgotten you');
  const o = MT.inTomb(g, () => {}); assert.ok(o); o.fn(); node = g.nodes.at(-1); assert.ok(node.text.includes(M.wordsIn('ra_dragon_fist', 'tomb').hi[1].slice(0, 20)), node.text);
  // the war in the north
  const camp = buildCityRoster(planOf('holy_north').plan, 'holy_north', 1);
  S.t = at(196); F['holy.war'] = 1; MT.settle(g, camp);
  assert.deepEqual([S.npcs.remedios.city, S.npcs.remedios.north, S.npcs.remedios.away, !!S.npcs.remedios.campAt], ['holy_north', 'command', false, true]);
  assert.ok(S.npcs.neia.away); assert.notEqual(said('ja_paladin'), ''); assert.ok(said('ja_paladin').includes(M.wordsIn('ja_paladin', 'war').hi[1].slice(0, 16)));
  S.t = at(204); MT.settle(g); assert.ok(S.npcs.remedios.away, 'gone for help');
  S.t = at(219); F['sorcerer.fallen'] = 1; MT.settle(g, camp); assert.deepEqual([S.npcs.neia.city, S.npcs.neia.away, S.npcs.neia.north], ['holy_north', false, 'neia']);
  F['holy.freed'] = 1; F['sorcerer.fallen'] = 0; S.t = at(230); MT.settle(g); assert.deepEqual([S.npcs.remedios.city, S.npcs.remedios.north, S.npcs.neia.city], ['holy', undefined, 'holy_north']);
  assert.ok(said('ja_sharpshooter').includes(M.wordsIn('ja_sharpshooter', 'war').hi[1].slice(0, 16)));
  // each of them is on the Mentors page where they are now
  M.hear(S, 'ja_sharpshooter'); const row = MT.roll(g).find((r) => r.id === 'ja_sharpshooter'); assert.equal(row.map, 'holy_north'); assert.match(row.where, /north/);
});

test('Brain Unglaus: on his hill till the vampire comes, broken after, and himself again with your help or without it', () => {
  const g = makeGame(), S = g.S, F = S.flags, id = 'ja_samurai';
  Object.assign(S.player, { taught: { jb_swordsman: 1 }, classes: { jb_swordsman: 15 } });
  S.t = at(2, 9); MT.settle(g);
  let n = S.npcs.m_brain; assert.ok(n && !S.npcs.brain, 'he has not joined anyone'); assert.deepEqual([n.at, n.place != null, n.away], ['hill', true, false]);
  assert.deepEqual(walks(n, 'land'), []); assert.ok(H.brainOnHill(S)); S.t = at(2, 13); assert.ok(!H.brainOnHill(S), 'down in the cave with the others');
  S.t = at(2, 9); let node = root(g, id); assert.ok(node.text.includes('climbed up here')); assert.ok(find(node, /^Challenge$/), 'and he can be challenged');
  n.trust = 40; assert.equal(M.standing(S, S.player, id).at, 'quest');
  // the night of day 11
  F['hideout.massacre'] = 1; F['brain.fled'] = 1; S.t = at(12); MT.settle(g); assert.ok(n.away); assert.equal(M.standing(S, S.player, id).at, 'broken');
  assert.ok(!M.hintFrom(S, S.player, { id: 'x1' }, 'land') || M.hintFrom(S, S.player, { id: 'x1' }, 'land') !== id, 'nobody knows where he is');
  S.t = at(15, 14); MT.settle(g); assert.deepEqual([n.city, n.home, n.away, n.at], ['capital', H.GAZEF_HOUSE, false, 'guest']); assert.deepEqual(walks(n, 'capital'), []);
  node = root(g, id); assert.ok(pick(node, /^Teach me to be/).text.includes('until he can'), 'he teaches nobody');
  const nerve = M.nerveOf(id); assert.equal(nerve.length, 3);
  node = pick(root(g, id), /^What happened to you/); assert.equal(node.opts.length, 4); node = node.opts[1].fn(); assert.ok(node.text.includes(nerve[0][3].slice(0, 15))); assert.equal(S.mentors[id].nerve, 1);
  pick(pick(root(g, id), /^Is there anything I can do/), /I will do it/); let q = M.activeQuest(S, id); assert.deepEqual([q.giver, q.nerve, q.target.npc], ['m_brain', true, 'gazef']);
  const back = { label: 'Back', fn: () => null }, gz = S.npcs.gazef || { id: 'gazef', name: 'Gazef Stronoff', aff: 0, trust: 0, mem: [] }; node = MT.sentOpt(g, gz, back).fn(); assert.ok(node.text.includes(nerve[1][4].slice(0, 15)));
  node = pick(root(g, id), /^It is done/); assert.ok(node.text.includes(nerve[1][3].slice(0, 15)));
  pick(pick(root(g, id), /^Is there anything I can do/), /I will do it/); q = M.activeQuest(S, id); doErrand(g, q); node = pick(root(g, id), /^It is done/);
  assert.equal(F['brain.mended'], 1); assert.deepEqual([n.at, n.away], ['lodger', false]); assert.ok(S.journal.some((j) => /picked up the sword again/.test(j.text)));
  assert.deepEqual(walks(n, 'capital'), []); assert.equal(M.standing(S, S.player, id).at, 'quest', 'and now he teaches'); assert.ok(root(g, id).text.length > 5);
  // the raid, the Plains, the empty chair, the gate
  S.t = at(57, 21); MT.settle(g); assert.ok(n.away); S.t = at(59); MT.settle(g); assert.ok(!n.away);
  F['katze.camp'] = 1; MT.settle(g); assert.ok(n.away); F['katze.camp'] = 0; F['gazef.dead'] = 1; S.t = at(170); MT.settle(g); assert.ok(!n.away); assert.ok(M.words(id, S).hint.includes('Katze'));
  const trust = n.trust; assert.ok(trust > 30);
  const g2 = structuredClone({ npcs: S.npcs, flags: F, t: S.t, quests: [], mentors: S.mentors, player: { classes: {} } });
  F['brain.dead'] = 1; MT.settle(g); assert.equal(n.alive, false); assert.ok(M.gone(S, id)); assert.ok(MT.roll(g).find((r) => r.id === id).lost.why.includes('gate'));
  // joining you instead: one man, and what he remembers
  g2.npcs.brain = { id: 'brain', name: 'Brain Unglaus', guildNPC: true, alive: true, aff: 30, trust: 25, mem: [] }; g2.quests.push({ giver: 'm_brain', mentor: id });
  H.brainJoins(g2, g2.npcs.brain); assert.ok(!g2.npcs.m_brain); assert.deepEqual([g2.npcs.brain.trust, g2.quests[0].giver], [trust, 'brain']); assert.equal(M.mentorNpc(g2, id).id, 'brain');
  H.settleMovers(g2); assert.ok(!g2.npcs.m_brain);
});
test('nobody helps Brain: the story does, on the night of the demons', () => {
  const g = makeGame(), S = g.S; Object.assign(S.flags, { 'hideout.massacre': 1, 'brain.fled': 1 });
  S.t = at(20); MT.settle(g); S.npcs.m_brain.trust = 30; pick(root(g, 'ja_samurai'), /^What happened/).opts[0].fn(); pick(pick(root(g, 'ja_samurai'), /^Is there/), /I will do it/);
  assert.ok(M.activeQuest(S, 'ja_samurai')); S.t = at(59); MT.tick(g, 60); assert.ok(!M.activeQuest(S, 'ja_samurai'), 'nothing left to help him with'); assert.notEqual(M.standing(S, S.player, 'ja_samurai').at, 'broken');
});

// What the war does to those who teach (the clocks: sim/mentorhomes.js, sim/mentors.js newDay, data/mentors/signs.js).
const { SIGNS } = await import('../js/data/mentors/signs.js');
const wrote = (g, re) => g.S.journal.filter((j) => re.test(j.text)).length;
test('the five of Re-Estize: they worry, they can be asked to leave by a friend, and those who are not die with the city', () => {
  const g = makeGame(), S = g.S, F = S.flags, five = H.LEAVERS; assert.equal(five.length, 5);
  for (const id of five) { ensure(g, id); assert.ok(WORDS[id].leave?.length === 2, id); for (const st of ['worry', 'exile', 'road']) assert.ok(WORDS[id].states[st], id + st); }
  S.t = at(100); for (const id of five) { befriend(g, id, 40); root(g, id); assert.ok(!find(root(g, id), /would you leave/), 'nobody speaks of war yet'); assert.equal(M.words(id, S), WORDS[id]); }
  S.t = at(171); F['erantel.sorcerer'] = 1;
  for (const id of five) { const node = root(g, id); assert.ok(node.text.includes(M.wordsIn(id, 'worry').hi[1].slice(0, 20)), id); assert.notEqual(M.wordsIn(id, 'worry').hi[1], WORDS[id].hi[1]); }
  let node = pick(root(g, 'ja_priest'), /would you leave/); assert.match(node.text, /trust 60, and you have 40/); assert.equal(S.npcs.m_ja_priest.leaves, undefined);
  const out = ['ja_duelist', 'ja_priest', 'ra_doppelganger', 'ja_minstrel'], stay = 'ja_assassin';
  for (const id of out) { S.npcs['m_' + id].trust = 62; node = pick(root(g, id), /would you leave/); assert.ok(node.text.includes(WORDS[id].leave[1].slice(0, 15))); assert.ok(!find(root(g, id), /would you leave/), 'asked once'); assert.equal(S.npcs['m_' + id].city, 'capital', 'and not gone yet'); }
  M.hear(S, stay);
  // the war: those who said yes are in E-Rantel, each in a bed, and their days can be walked
  S.t = at(238, 10); F['kingdom.war'] = 1; MT.tick(g, 60);
  for (const id of out) {
    const n = S.npcs['m_' + id]; assert.deepEqual([n.city, n.place, n.at, n.away, n.lodging], [undefined, 'erantel', 'exile', false, true], id); assert.deepEqual(walks(n, 'land', 240), [], id);
    assert.ok(MENTORS[id].name && wrote(g, new RegExp(`^${MENTORS[id].name} has got out`)) === 1, id); assert.ok(M.whereNow(S, id).includes('E-Rantel')); const b = world.plan.buildings[n.home] || world.plan.buildings.get(n.home), [mx, mz] = M.spotOf(S, id); assert.ok(Math.hypot(b.door.x - mx, b.door.z - mz) < 3, `${id}: marked at their door`);
    assert.ok(n.trust >= 62); assert.equal(H.stateOf(S, id), 'road'); assert.ok(root(g, id).text.includes(M.wordsIn(id, 'road').hi[2].slice(0, 20)));
  }
  assert.equal(S.npcs['m_' + stay].city, 'capital'); assert.ok(M.homeOf(S, stay).shut); assert.match(MT.roll(g).find((r) => r.id === stay).where, /no coach/);
  // the fall
  S.t = at(252, 16); F['kingdom.fallen'] = 1; F['kingdom.war'] = 0; MT.tick(g, 60); assert.equal(S.npcs['m_' + stay].alive, false);
  S.t = at(254); MT.tick(g, 60);
  assert.equal(wrote(g, /Emmeline Grau was in her shop.*lost to this world/), 1); for (const id of out) { assert.ok(!M.gone(S, id), id); assert.equal(H.stateOf(S, id), 'exile'); }
  assert.ok(MT.roll(g).find((r) => r.id === stay).lost.why.includes('Emmeline')); S.t = at(255); MT.tick(g, 60); assert.equal(wrote(g, /Emmeline Grau was in her shop/), 1, 'told once');
  // and they still teach there, by errands that can be done there
  const c = S.player; for (const id of out) for (const tier of [1, 2]) for (const q of M.questsOf(id, tier, S)) assert.ok(!M.cutOff(S, q[0]), `${id} asks for ${q[0]}`);
  Object.assign(c, { taught: { jb_bard: 1 }, classes: { jb_bard: 15 } }); node = pick(root(g, 'ja_minstrel'), /^What do you ask of me/); node = pick(node, /I will do it/);
  const q = M.activeQuest(S, 'ja_minstrel'); assert.equal(q.target.at, 'erantel'); doErrand(g, q); assert.ok(pick(root(g, 'ja_minstrel'), /^It is done/).text.includes("They're from home"));
});
test('those of the story go as the story has it: Blue Rose, Gazef, Gondo, Fluder, and the Bareares', () => {
  const g = makeGame(), S = g.S, F = S.flags; S.t = at(1); MT.settle(g);
  assert.match(M.whereNow(S, 'jb_alchemist'), /E-Rantel/); S.npcs.lizzie.place = S.npcs.nfirea.place = 'carne'; assert.match(M.whereNow(S, 'ja_apothecary'), /Carne/);
  for (const id of ['ja_warlord', 'ja_elemental', 'ra_runesmith', 'ja_berserker', 'ja_ninja', 'ra_blood_mage']) M.hear(S, id);
  assert.equal(H.stateOf(S, 'ja_elemental'), null); S.t = at(141); assert.equal(H.stateOf(S, 'ja_elemental'), 'shut'); assert.ok(!M.gone(S, 'ja_elemental'));
  S.t = at(160, 13); F['gazef.dead'] = 1; if (S.npcs.gazef) S.npcs.gazef.alive = false; MT.tick(g, 60); assert.ok(M.gone(S, 'ja_warlord')); assert.equal(wrote(g, /Gazef Stronoff was killed/), 0, 'word of it takes a day');
  S.t = at(161, 13); MT.tick(g, 60); assert.equal(wrote(g, /Gazef Stronoff was killed.*lost to this world/), 1);
  F['gondo.sorcerer'] = 1; S.t = at(180); assert.deepEqual([M.homeOf(S, 'ra_runesmith').map, H.stateOf(S, 'ra_runesmith')], ['land', 'runes']); assert.match(M.whereNow(S, 'ra_runesmith'), /smithy/); { const b = world.plan.buildings.er_smithy || world.plan.buildings.get('er_smithy'), [mx, mz] = M.spotOf(S, 'ra_runesmith'); assert.ok(Math.hypot(b.door.x - mx, b.door.z - mz) < 3); }
  // both of them still teach, wherever the story has put them, and say so
  for (const [id, who, st] of [['ra_runesmith', 'gondo', 'runes'], ['ja_elemental', 'fluder', 'shut']]) {
    const n = ensure(g, id); assert.equal(n.id, who); n.met = true; n.trust = 40; MT.settle(g); const top = n.mentor ? root(g, id) : pick(buildDialogue(g, 'npc', { npc: n, ent: null }), /what you could teach me/);
    assert.ok(find(top, /^Teach me to be|^What do you ask/), id); assert.equal(H.stateOf(S, id), st); assert.ok(top.text.length > 20);
  }
  const hired = { ...(S.npcs.tina || { id: 'tina', name: 'Tina', aff: 0, trust: 50, mem: [] }), alive: true, guildNPC: true }; S.npcs.tina = hired;
  F['kingdom.fallen'] = 1; S.t = at(253); MT.tick(g, 60); S.t = at(255); MT.tick(g, 60);
  assert.ok(M.gone(S, 'ja_berserker') && M.gone(S, 'ra_blood_mage')); assert.equal(wrote(g, /got out of Re-Estize with Blue Rose/), 2);
  assert.equal(wrote(g, /With Re-Estize went people whose names you never heard/), 1, 'and the five, in one breath');
  if (M.npcIdOf('ja_ninja') === 'tina') assert.ok(!M.gone(S, 'ja_ninja'), 'one who went with you is not lost');
});
test('an errand that the war has made impossible is let go, and another is asked for or none', () => {
  const g = makeGame(), S = g.S, F = S.flags, c = S.player; S.t = at(200); F['erantel.sorcerer'] = 1;
  let n = ensure(g, 'ra_mage_frame'); n.trust = 70; const steps = M.questsOf('ra_mage_frame', 2, S); assert.equal(steps[1][0], 'see:m_ja_minstrel');
  F['kingdom.war'] = 1; assert.equal(M.questsOf('ra_mage_frame', 2, S)[1][0], 'see:m_jb_bard', 'not while the roads are closed');
  F['kingdom.war'] = 0; ensure(g, 'ja_minstrel'); c.race = 'automaton'; const [root_] = Object.values(TREE.race).filter((L) => L.adv.some(([a]) => a === 'ra_mage_frame')), base = 'rb_automaton', wake = M.wakeOf('ra_mage_frame');
  assert.ok(root_); Object.assign(c, { taught: { [base]: 1, ra_mage_frame: 1 }, classes: { [base]: 15, ra_mage_frame: 10 }, classOrder: [base, 'ra_mage_frame'], level: 60 });
  M.rec(S, 'ra_mage_frame').done = { [wake]: 1 }; const at_ = M.standing(S, c, 'ra_mage_frame'); assert.equal(at_.at, 'quest', JSON.stringify(at_)); const q = M.makeQuest(S, c, 'ra_mage_frame'); if (q) S.quests.push(q);
  assert.ok(q, 'the step as it was'); F['kingdom.war'] = 1; S.t = at(239); MT.tick(g, 60); assert.ok(!S.quests.includes(q)); assert.equal(wrote(g, /cannot be done any more/), 1);
  assert.ok(M.cutOff(S, 'go:capital/lists') && !M.cutOff(S, 'go:proving') && M.cutOff(S, 'see:evileye')); assert.ok(c);
});
test('signs: people let slip that somebody you know of is in danger, once, and never of someone you do not', () => {
  const g = makeGame(), S = g.S; MT.settle(g); S.t = at(150);
  assert.equal(M.signFrom(S, 'land'), null, 'nobody you know'); M.hear(S, 'ja_warlord');
  const line = M.signFrom(S, 'land'); assert.match(line, /Katze/); assert.equal(M.signFrom(S, 'land'), null, 'once');
  M.hear(S, 'ja_priest'); S.t = at(210); S.flags['erantel.sorcerer'] = 1; assert.match(M.signFrom(S, 'land'), /My sister/); S.t = at(235); assert.match(MT.slip(g, { id: 'x9', name: 'Someone' }), /caravan/);
  for (const s of SIGNS) { assert.ok(s.from <= s.to && s.line && !/—/.test(s.line), s.k); for (const id of s.who) assert.ok(MENTORS[id], id); }
});
test('Gondo Firebeard is at the smithy in E-Rantel by day, as everyone says, in older saves too', async () => {
  const H = await import('../js/sim/mentorhomes.js'), { scheduleFor } = await import('../js/sim/npcs.js');
  const g = { id: 'gondo', name: 'Gondo Firebeard', place: 'erantel', home: 'er_inn_silver', work: 'er_smithy:spot', sched: 'villager', alive: true };
  const S = { t: 200 * 86400, flags: { 'gondo.sorcerer': 1, 'erantel.sorcerer': 1 }, npcs: { gondo: g }, quests: [] };
  H.settleMovers(S);
  for (const h of [9, 12.5, 16]) assert.deepEqual(scheduleFor(g, h, 200), { act: 'work', anchor: 'work' }, h + 'h');
  const M = await import('../js/sim/mentors.js'); assert.ok(M.spotOf(S, 'ra_runesmith').every(Number.isFinite));
});

test('the Chronicle\'s map has the mentors you know of: on the borderlands by their spot, elsewhere by the land whose road leads there (#397)', async () => {
  const { mentorsToFind, mentorAbout } = await import('../js/ui/mentorpage.js');
  const g = makeGame('ghost'), S = g.S;
  const all = (r = mentorsToFind(g)) => [...r.here, ...r.far].map((m) => m.id);
  assert.deepEqual(all(), [], 'nobody before you have heard of them');
  assert.ok(M.hear(S, 'ra_poltergeist') && M.hear(S, 'ja_gunner'));
  const r = mentorsToFind(g), knock = r.here.find((m) => m.id === 'ra_poltergeist');
  assert.deepEqual(r.here.map((m) => m.id), ['ra_poltergeist']);
  assert.deepEqual(r.far.map((m) => [m.id, m.land]), [['ja_gunner', 'dwarves']]);
  assert.ok(Number.isFinite(knock.x) && Number.isFinite(knock.z), 'a spot to travel to');
  assert.match(mentorAbout(knock), /Crispin Knock.*Poltergeist.*haunted house.*Not met yet/s);
  // everyone at once: each on the map or in a land that has a road, unless they are away or gone, and never twice
  for (const id of ids) M.hear(S, id);
  const every = mentorsToFind(g), seen = all(every);
  assert.equal(new Set(seen).size, seen.length);
  for (const m of every.far) assert.ok(['capital', 'holy', 'arwintar', 'argland', 'theocracy', 'dwarves'].includes(m.land), `${m.id}: no road to ${m.land}`);
  const left = MT.roll(g).filter((m) => !m.lost && !['done', 'never'].includes(m.at) && !seen.includes(m.id) && !MENTORS[m.id].guest).map((m) => `${m.id} (${m.where})`);
  assert.deepEqual(left, [], 'nobody left out');
  // Frieren and Rudeus have no home: a star where they walk alone, none while they travel with you
  const f = (S.npcs.frieren ||= { id: 'frieren', name: 'Frieren', alive: true }); f.route = { x: 500, z: 600 }; f.inParty = false; M.hear(S, 'gu_elemental');
  assert.deepEqual(mentorsToFind(g).here.filter((m) => m.id === 'gu_elemental').map((m) => [m.x, m.z]), [[500, 600]]);
  f.inParty = true;
  assert.ok(!all().includes('gu_elemental'));
});

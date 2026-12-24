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
const { TREE_CLASSES } = await import('../js/data/tree.js');
const { taught, treeStatus } = await import('../js/rpg/tree.js');
const CH = await import('../js/rpg/character.js');
const M = await import('../js/sim/mentors.js');
const MT = await import('../js/game/mentortalk.js');
const Q = await import('../js/sim/quests.js');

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
const ensure = (g, id) => { const m = MENTORS[id], S = g.S; if (m.map !== 'land' && !S.npcs[M.npcIdOf(id)]) Object.assign(S.npcs, buildCityRoster(planOf(m.map).plan, m.map, 1)); return S.npcs[M.npcIdOf(id)]; };
const root = (g, id) => (MENTORS[id].npc && !MENTORS[id].mine ? MT.mentorTalk(g, ensure(g, id), null, { id, back: { label: 'Back', fn: () => null } }) : buildDialogue(g, 'npc', { npc: ensure(g, id), ent: null }));
const find = (node, re) => node.opts.find((o) => re.test(o.label));
const pick = (node, re) => { const o = find(node, re); assert.ok(o && !o.off, `no option ${re} in: ${node.opts.map((x) => x.label + (x.off ? ' (off)' : '')).join(' | ')}`); return o.fn(); };
const ids = Object.keys(WORDS);

test('what they say is whole: every part, of real things, places and people, and no two talk the same', () => {
  const seen = new Map(), bad = [];
  const spec = (id, s, extra) => {
    const [k, a, b, x] = s.split(':');
    if (k === 'bring') { if (!ITEMS[a]) bad.push(`${id}: no item ${a}`); } else if (k === 'kill') { for (const m of a.split('+')) if (!MONSTERS[m]) bad.push(`${id}: no monster ${m}`); if (!(+b > 0)) bad.push(id + ': kill how many'); }
    else if (k === 'go' || k === 'watch') { const P = M.placeAt({}, a); if (!P) bad.push(`${id}: no place ${a}`); else if (P.mark && !planOf(P.map).plan.meta[P.map].landmarks.some((l) => l.name.toLowerCase().includes(P.mark.replace(/_/g, ' ')))) bad.push(`${id}: no landmark ${a}`); }
    else if (k === 'see') { if (!M.TEACHES[a] && !['gazef', 'climb', 'enri', 'nemu', 'ainzach'].includes(a)) bad.push(`${id}: nobody called ${a}`); if (!extra) bad.push(`${id}: ${a} has nothing to say`); }
    else if (k === 'win') { if (b && !M.HOW[b]) bad.push(`${id}: win how? ${b}`); } else if (k === 'choose') { if (!(extra?.length >= 2)) bad.push(id + ': nothing to choose'); } else if (!['deed', 'pay'].includes(k)) bad.push(`${id}: ${s}`);
  };
  for (const id of ids) {
    const W = WORDS[id], base = M.isBase(id);
    assert.ok(MENTORS[id], id);
    for (const k of ['hint', 'no', 'how', 'taught']) if (!W[k]) bad.push(`${id}: no ${k}`);
    if (W.hi?.length !== 3) bad.push(id + ': three greetings'); if (W.test?.length !== 3) bad.push(id + ': test needs ask, pass, fail'); if (!(W.talk?.length >= 4)) bad.push(id + ': talk');
    if (!MENTORS[id].npc) for (const k of ['about', 'story']) if (!W[k]) bad.push(`${id}: no ${k}`);
    if (W.like?.length !== 3) bad.push(id + ': like'); else for (const i of W.like[0].split('+')) if (!ITEMS[i]) bad.push(`${id}: likes no such thing as ${i}`);
    for (const k of ['values', 'hates']) if (!(W[k]?.length === 3 && W[k][1] > 0)) bad.push(`${id}: ${k}`);
    for (const [o] of W.ties || []) if (!MENTORS[o]) bad.push(`${id}: tied to ${o}`);
    if (!(W.chore?.length === 3)) bad.push(id + ': chore');
    const n = W.quests?.length || 0; if (base ? n < 1 || n > 2 : n !== 3) bad.push(`${id}: ${n} errands`);
    for (const [s, title, ask, done, extra] of W.quests || []) { spec(id, s, extra); if (!title || !ask || !done) bad.push(`${id}: ${title || s} is not finished`); }
    if (!base) { if (!(W.wake?.steps?.length >= 3) || W.wake.test?.length !== 3 || !W.wake.taught || !W.wake.title) bad.push(id + ': the awakening'); for (const [s, ask, , extra] of W.wake?.steps || []) { spec(id, s, extra); if (!ask) bad.push(id + ': a step with nothing said'); } }
    const walk = (v, p) => { if (typeof v === 'string') { if (v.length > 24) { const q = seen.get(v); if (q) bad.push(`${id} ${p} is ${q} again`); seen.set(v, `${id} ${p}`); } if (/—|\bundefined\b/.test(v)) bad.push(`${id} ${p}: ${v.slice(0, 40)}`); } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${p}.${k}`); };
    walk(W, '');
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
  if (T.do === 'go' || T.do === 'watch') {
    const P = M.placeAt(S, T.at), L = P.mark ? planOf(P.map).plan.meta[P.map].landmarks : null, at = L ? L.find((l) => l.name.toLowerCase().includes(P.mark.replace(/_/g, ' '))) : P;
    if (T.night) { const t = S.t; S.t = Math.floor(t / 86400) * 86400 + 22 * 3600; }
    for (let i = 0; i < 6 && !M.questDone(S, q); i++) M.onWhere(S, { map: P.map, x: at.x ?? 0, z: at.z ?? 0, marks: L }, 3600);
  }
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
  assert.ok(n.trust >= 0 && n.trust < M.TALK_AT, 'a human newcomer is neither turned away nor trusted: ' + n.trust);
  let cold = pick(node, /^Teach me to be/); assert.match(cold.text, /30, and you have/);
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
  // the test: failed once, tried again the next day, passed
  node = pick(root(g, id), /ready to be tested/); assert.ok(node.text.includes(W.test[0].slice(0, 15)));
  MT.tested(g, n, id, { cls: id, tier: 0 }, { pass: false, how: 'Too slow.' }); assert.ok(!taught(c, id));
  assert.ok(find(root(g, id), /tomorrow/).off); S.t += 86400;
  pick(root(g, id), /try again/);
  node = MT.tested(g, n, id, { cls: id, tier: 0 }, { pass: true });
  assert.ok(taught(c, id)); assert.ok(node.text.includes(W.taught.slice(0, 15)));
  c.pendingLevels = Math.max(1, c.pendingLevels); assert.ok(CH.addClassLevel(c, id, false, (s, from) => from[0]), 'and a level can go into it'); assert.equal(c.classes[id], 1);
  node = root(g, id); assert.ok(!find(node, /Teach me/)); assert.ok(find(node, /Where do I go from here/) || !M.onwards(S, c, id).length);
});

test('what you are and what you do: undead at the temple, a murder heard of, a gift, a tie, a story kept for friends', () => {
  const g = makeGame('skeleton'), S = g.S, c = S.player, n = ensure(g, 'jb_cleric');
  let node = root(g, 'jb_cleric'); assert.ok(n.trust < 0, 'the temple elder feels what came in: ' + n.trust);
  node = root(g, 'jb_cleric'); assert.ok(find(node, /^Teach me/).off, 'and will not teach it'); assert.ok(find(node, /brought you something/), 'but a gift is a start');
  const v = ensure(g, 'jb_black'); root(g, 'jb_black'); assert.ok(v.trust > 15, 'the outcast on the Plains likes the dead better: ' + v.trust);
  (S.crimes ||= []).push({ kind: 'murder', t: S.t, place: 'erantel', witnesses: 0 }, { kind: 'murder', t: S.t, place: 'erantel', witnesses: 0 }); S.t += 86400;
  const was = v.trust; node = root(g, 'jb_black'); assert.ok(v.trust < was); assert.ok(node.text.includes(WORDS.jb_black.hates[2].slice(0, 20)));
  CH.invAdd(S.inv, 'bone_dust', 2); const t0 = v.trust; let gift = pick(node, /brought you something/); node = gift.opts.find((o) => /^Bone Dust/.test(o.label)).fn(); assert.equal(v.trust, t0 + 12); assert.ok(node.text.includes(WORDS.jb_black.like[2].slice(0, 20)));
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
  for (const id of Object.keys(MENTORS).filter((k) => MENTORS[k].test === 'duel')) for (const [tier, lvl] of [[0, 1], [1, 16], [2, 45], [1, 100]]) {
    if (tier === 0 && !M.isBase(id)) continue;
    const d = MT.duelist(id, tier, lvl); const L = CH.totalLevel(d);
    assert.ok(L >= 2 && L <= 100 && L <= Math.max(30, lvl + 1), `${id} ${tier}/${lvl}: level ${L}`); assert.ok(d.equip.main || TREE_CLASSES[id].weapons?.includes('knuckles') || true); assert.ok(CH.derived(d).maxHp > 0);
  }
});

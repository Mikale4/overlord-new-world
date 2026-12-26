// Your own people know you (#423): the tenants of land you bought, those you made, your guild and your lair (sim/mine.js,
// data/ownlines.js), in what they say, what they make of what you are, and what they tell you of themselves.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const T = await import('../js/sim/talk.js');
const M = await import('../js/sim/mine.js');
const CH = await import('../js/rpg/character.js');
const EST = await import('../js/rpg/estate.js');
const TEN = await import('../js/rpg/tenants.js');
const LR = await import('../js/rpg/lair.js');
const { GREET, TALK, DONE } = await import('../js/data/lines.js');
const { OWN_GREET, OWN_TALK, OWN_DONE } = await import('../js/data/ownlines.js');

function makeGame(cfg = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'jb_ranger', attrs: { str: 10, dex: 14, con: 12, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road', ...cfg });
  return g;
}
const land = (g, all = true) => {
  const S = g.S;
  S.estate = EST.newEstate('forest', S.t);
  (all ? ['manor', 'cottage', 'cottage', 'cottage', 'cottage', 'farm', 'lumber', 'quarry', 'herbs', 'smithy', 'apothecary', 'bakery', 'market', 'chapel', 'stable', 'watchtower'] : ['manor', 'cottage', 'cottage', 'farm']).forEach((b, i) => { S.estate.lots[i] = { b, done: 1 }; });
  if (all) S.estate.works = { ...(S.estate.works || {}), palisade: { done: 1 } };
  S.coin = 1e6;
  TEN.syncFolk(S); TEN.assignWork(S);
};
let nMade = 0;
function person(g, id, o = {}) {
  const S = g.S, c = CH.newCharacter({ fixedKit: true, name: o.name || 'Vell', sex: 'f', race: o.race || 'human', cls: 'jb_warrior', attrs: { str: 14, dex: 10, con: 12, int: 10, wis: 10, cha: 10 } });
  c.id = id; Object.assign(c, { traits: o.traits || [], personality: o.wrote || '', ...(o.c || {}) });
  S.companions[id] = c;
  if (o.rec !== false) S.npcs[id] = { id, name: c.name, alive: true, race: c.race, sex: c.sex, role: 'guild_npc', title: 'Red Wings', look: {}, aff: 80, trust: 80, fear: 0, mem: [], place: 'erantel', home: 'er_guild', guildNPC: true, ...(o.n || {}) };
  return S.npcs[id] || M.recordOf(S, id);
}
const made = (g, method, o = {}) => { const id = `made_t${nMade++}`; person(g, id, { ...o, rec: ['guild', 'lair'].includes(method) }); (g.S.made ||= {})[id] = { method, job: 'job' in o ? o.job : 'guard', types: ['guard'], made: o.at ?? g.S.t, upkeep: 0 }; return g.S.npcs[id] || M.recordOf(g.S, id); };
const guild = (g, base = 'er_forsale_a') => { g.S.guild = { name: 'The Red Wings', base, founded: g.S.t, members: [], npcBudgetUsed: 0, rooms: {} }; };
const env = (o = {}) => ({ weather: { rain: 0, cloud: 0.2, fog: 0 }, acceptance: 'accepted', exposed: 0, ...o });
const arr = (v) => (Array.isArray(v) ? v : [v]);
const say = (g, n, pool, o) => T.candidates(pool, T.talkCtx(g.S, n, env(o))).map((x) => T.fill(x.l, T.talkCtx(g.S, n, env(o))));
const OWN = [...OWN_GREET, ...OWN_TALK, ...OWN_DONE];
const TAGS = new Set(['any', 'tenant', 'owner', 'heir', 'seat', 'made', 'heirmade', 'guild', 'lair', 'yield', 'joined', 'spouse', 'lost', 'l:second', 'l:lieutenant', 'l:member', 'l:thrall', ...['apprentice', 'undead', 'thrall', 'golem', 'homunculus', 'tame', 'pact', 'kin', 'brood', 'mimic', 'guild', 'lair'].map((m) => 'm:' + m)]);

test('the lines of your own people are written for someone who can be yours, with nothing left to fill in', () => {
  for (const e of OWN) {
    assert.ok(e.own, 'an own line says whose it is');
    for (const k of arr(e.own)) assert.ok(TAGS.has(k), `no such tag: ${k}`);
    for (const l of arr(e.l)) assert.ok(!/\{(?!name\}|lord\}|npc\}|tod\}|race\}|nrace\}|guild\}|lair\}|was\}|next\}|folk\}|days\}|mdays\}|madeN\})/.test(l), `unknown placeholder in ${l}`);
  }
  const every = OWN.flatMap((e) => arr(e.l));
  assert.equal(new Set(every).size, every.length, 'no line is written twice');
});

test('someone of your land greets you as the one who owns it, even when you are a monster', () => {
  const g = makeGame({ race: 'ghost' }), S = g.S;
  land(g);
  const folk = Object.values(S.npcs).filter((n) => n.role === 'tenant');
  assert.ok(folk.length > 6);
  g.acceptance = () => 'shunned'; g.exposed = () => 1;
  let owner = 0, n = 0;
  const strangers = new Set([...GREET, ...TALK, ...DONE].filter((e) => !e.own && e.r !== 'tenant').flatMap((e) => arr(e.l)));
  for (const f of folk) {
    assert.equal(M.bondOf(S, f).owner, 'you');
    assert.equal(g.monsterReaction(f, undefined, true).react, 'calm', 'they have long known what you are');
    const c = T.talkCtx(S, f, env({ acceptance: 'shunned', exposed: 1 }));
    assert.equal(c._lord, 'my lady');
    for (const pool of [GREET, TALK, DONE]) for (const x of T.candidates(pool, c)) assert.ok(!strangers.has(x.l), `a tenant said a stranger's line: ${x.l}`);
    for (const l of say(g, f, GREET, { acceptance: 'shunned', exposed: 1 })) { n++; if (/my lady|My lady|your|you |Mira/i.test(l)) owner++; }
    const node = buildDialogue(g, 'npc', { npc: f }), labels = node.opts.map((o) => o.label);
    assert.match(node.sub, /Your land/);
    assert.doesNotMatch(node.text, /Monster or not|they talk about/);
    assert.ok(!labels.some((l) => /pocket|people like me/.test(l)), labels.join(' | '));
    const about = node.opts.find((o) => /about yourself/.test(o.label)).fn().text;
    assert.match(about, /the land you bought on/);
  }
  assert.ok(owner / n > 0.95, `${owner} of ${n} greetings are for their landlord`);
  const st = folk.find((x) => x.title === 'Steward');
  assert.match(say(g, st, GREET).join('\n'), /I keep your books/);
});

test('someone you made knows you as their maker, whichever way you made them', () => {
  const g = makeGame({ race: 'skeleton' }), S = g.S;
  guild(g);
  const n = made(g, 'guild', { traits: ['devoted'], wrote: 'Kind to horses.' });
  S.guild.members.push(n.id);
  const B = M.bondOf(S, n);
  assert.equal(B.made, 'guild'); assert.equal(B.by, 'you');
  const G = say(g, n, GREET).join('\n'), K = say(g, n, TALK).join('\n');
  assert.match(G, /My maker/); assert.match(G, /forgets to say anything else/, 'the devoted have a line of their own');
  assert.match(K, /first thing I ever saw/); assert.match(K, /what you wrote about me/); assert.match(K, /The Red Wings is/);
  const node = buildDialogue(g, 'npc', { npc: n });
  assert.match(node.sub, /Made by you/);
  assert.match(node.opts.find((o) => /about yourself/.test(o.label)).fn().text, /You made them for your guild on .*they know you as their maker/);
  assert.match(node.opts.find((o) => o.label === 'Attack').fn().text, /one of yours/);
  // one with no record in the world (an apprentice, a homunculus): in your party, the same
  for (const how of ['apprentice', 'homunculus', 'golem']) {
    const x = made(g, how, {});
    S.party.push(x.id);
    const d = buildDialogue(g, 'companion', { id: x.id });
    assert.match(d.sub, /Made by you/);
    assert.ok(d.opts.some((o) => o.label === 'How are things?'));
    const a = d.opts.find((o) => o.label === 'How are things?').fn(), b = a.opts.find((o) => o.label === 'And?').fn();
    assert.notEqual(a.text, b.text, 'they do not say the same thing twice a day');
    S.party.length = 0;
  }
});

test('an heir is told who bought the land and who made them', () => {
  const g = makeGame(), S = g.S;
  land(g); guild(g);
  const n = made(g, 'guild'); S.guild.members.push(n.id);
  S.t += 30 * DAY;
  S.lineage = [{ name: 'Orla Venn', race: 'human', sex: 'f', lvl: 40, died: S.t, heir: 'Mira' }];
  S.t += 2 * DAY;
  const f = Object.values(S.npcs).find((x) => x.role === 'tenant');
  assert.match(say(g, f, TALK).join('\n'), /Orla bought this land, and you kept it/);
  assert.doesNotMatch(say(g, f, GREET).join('\n') + say(g, f, TALK).join('\n'), /your money built|You bought grass|\{/);
  assert.match(say(g, n, GREET).join('\n'), /Orla made me/);
  assert.doesNotMatch(say(g, n, GREET).join('\n'), /My maker/);
  const m = made(g, 'guild'); S.guild.members.push(m.id);
  assert.match(say(g, m, GREET).join('\n'), /My maker/, 'the ones the heir makes are the heir\'s own');
});

test('nobody else is taken for yours: other people, another player\'s people, someone who only travels with you', () => {
  const g = makeGame(), S = g.S;
  const guard = Object.values(S.npcs).find((x) => x.role === 'guard' && x.place === 'erantel');
  assert.equal(M.bondOf(S, guard), null);
  const other = person(g, 'made_other', { n: { mem: [{ text: 'Was created by you' }] } }); // (in a shared world: the record is there, S.made is theirs)
  assert.equal(M.bondOf(S, other), null);
  const friend = person(g, 'friend', { rec: false });
  assert.equal(M.bondOf(S, friend), null);
  const own = new Set(OWN.flatMap((e) => arr(e.l)));
  for (const pool of [GREET, TALK, DONE]) for (const x of T.candidates(pool, T.talkCtx(S, guard, env()))) assert.ok(!own.has(x.l), x.l);
});

test('every one of these lines can come up, and none is left half filled in', () => {
  const seen = new Set();
  const sweep = (g, people) => {
    const S = g.S;
    for (const h of [9, 23]) for (const [days, wet] of [[1, 0], [5, 0], [45, 0], [140, 1], [230, 0], [320, 0]]) for (const [race, o] of [['human', {}], ['orc', { acceptance: 'shunned', exposed: 1 }], ['skeleton', { acceptance: 'hostile', exposed: 1 }]]) {
      const t0 = S.t; S.t = Math.floor(S.t / DAY) * DAY + days * DAY + h * HOUR; S.player.race = race;
      for (const n of people) for (const [aff, fear] of [[90, 0], [20, 0], [5, 0], [-30, 0], [-80, 0], [0, 80]]) {
        const was = [n.aff, n.fear, S.player.hp]; n.aff = aff; n.fear = fear;
        for (const hp of [was[2], 1]) {
          S.player.hp = hp;
          const e = env({ weather: { rain: wet ? 0.8 : 0, cloud: wet, fog: 0 }, ...o }), c = T.talkCtx(S, n, e);
          for (const pool of [GREET, TALK, DONE]) for (const x of T.candidates(pool, c)) { seen.add(x.l); const l = T.fill(x.l, c); assert.ok(!/[{}]|undefined|NaN|null|\bthe The\b/.test(l), `${n.id}: ${l}`); }
        }
        [n.aff, n.fear, S.player.hp] = was;
      }
      S.t = t0;
    }
    S.player.race = 'human';
  };
  const TR = ['devoted', 'loyal', 'righteous', 'cruel', 'fearless', 'cautious', 'diligent', 'studious', 'hotheaded', 'vengeful', 'protective', 'greedy', 'glutton', 'nightowl', 'stoic', 'thrifty', 'charming', 'lazy', 'jealous', 'cowardly'];
  // a full land, with the guild's seat on it, a title, and a high level
  let g = makeGame(); land(g); guild(g, 'estate'); g.S.title = { id: 'baron', fiefs: [] };
  g.S.player.classes = { ...g.S.player.classes, jb_warrior: 60 };
  const seat = made(g, 'guild', { n: { place: 'estate' } }); g.S.guild.members.push(seat.id);
  const wife = Object.values(g.S.npcs).find((x) => x.role === 'barmaid'); g.S.spouse = wife.id; wife.place = 'estate';
  sweep(g, [...Object.values(g.S.npcs).filter((x) => x.role === 'tenant'), seat, wife]);
  // a small one with lots to spare, and few people
  g = makeGame(); land(g, false); sweep(g, Object.values(g.S.npcs).filter((x) => x.role === 'tenant'));
  // made ones: every way, every trait, every job
  g = makeGame(); guild(g);
  const m = [made(g, 'guild')]; sweep(g, m);
  for (const k of TR) m.push(made(g, 'guild', { traits: [k], race: 'orc', wrote: 'x' }));
  for (const job of ['smith', 'cook', 'farmer', 'alchemist', null]) m.push(made(g, 'guild', { job }));
  for (const how of ['apprentice', 'undead', 'thrall', 'golem', 'homunculus', 'pact', 'kin', 'brood', 'mimic', 'lair']) m.push(made(g, how, {}));
  const strong = made(g, 'guild'); g.S.companions[strong.id].classes = { jb_warrior: 70 }; m.push(strong);
  g.S.guild.members.push(...m.map((x) => x.id)); sweep(g, m);
  // heirs' own
  g.S.lineage = [{ name: 'Orla Venn', died: g.S.t + 1 }]; land(g); g.S.estate.bought = g.S.t - DAY; sweep(g, [m[0], ...Object.values(g.S.npcs).filter((x) => x.role === 'tenant').slice(0, 6)]);
  // the lair, held and lost, with the story's people
  g = makeGame();
  const lid = Object.keys(LR.LAIRS)[0]; LR.claim(g.S, lid, g.S.t);
  const L = [['l_a', 'follower', 'member'], ['l_b', 'follower', 'second'], ['l_c', 'follower', 'lieutenant'], ['l_d', 'thrall', 'thrall']].map(([id, kind, rank]) => { const n = person(g, id, { n: { role: 'lair_member', lairNPC: true } }); LR.addMember(g.S, id, { kind, rank }); return n; });
  const raised = made(g, 'lair'); LR.addMember(g.S, raised.id, { kind: 'made' }); L.push(raised);
  for (const id of ['brain', 'clementine', 'hamsuke', 'zenberu', 'zaryusu', 'hekkeran', 'imina', 'roberdyck', 'arche', 'peter', 'lukrut', 'ninya', 'dyne', 'gondo', 'khajit']) { const n = person(g, id, { n: { story: true } }); (g.S.made ||= {})[id] = { story: true, made: 0 }; LR.addMember(g.S, id, { kind: 'story', story: id }); L.push(n); assert.ok(M.bondOf(g.S, n).joined, id); assert.equal(M.bondOf(g.S, n).made, undefined); }
  sweep(g, L);
  g.S.lair.lost = { by: 'l_b' }; sweep(g, L);
  const every = OWN.flatMap((e) => arr(e.l)), never = every.filter((l) => !seen.has(l));
  assert.deepEqual(never, [], `${never.length} of ${every.length} never come up`);
});

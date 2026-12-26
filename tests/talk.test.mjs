// What ordinary people say (data/lines.js, sim/talk.js): every line can be said by someone who exists, every
// condition runs on every person in every state of the story, and what is said follows the story, the weather,
// the person's feelings and who you are.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { buildCityRoster } = await import('../js/sim/cityfolk.js');
const { ROLE_INFO } = await import('../js/sim/npcs.js');
const { PLACES } = await import('../js/world/geo.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const T = await import('../js/sim/talk.js');
const { GREET, TALK, DONE } = await import('../js/data/lines.js');
const { RACES, RACE_ORDER } = await import('../js/data/races.js');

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
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road', ...cfg });
  g.player.body.pos.x = 1000; g.player.body.pos.z = 20; // far from every event
  return g;
}
const cities = {};
for (const city of ['arwintar', 'capital']) cities[city] = buildCityRoster(new World({}, cityGenerator(city, {})).plan, city);
const addCities = (g) => { for (const r of Object.values(cities)) for (const [id, n] of Object.entries(r)) g.S.npcs[id] = structuredClone(n); };
// land with a manor, cottages and a building for every trade, and its people (rpg/tenants.js)
const EST = await import('../js/rpg/estate.js');
const TEN = await import('../js/rpg/tenants.js');
const addLand = (g) => {
  const S = g.S;
  S.estate = EST.newEstate('forest', S.t);
  ['manor', 'cottage', 'cottage', 'cottage', 'cottage', 'farm', 'lumber', 'quarry', 'herbs', 'smithy', 'apothecary', 'bakery', 'market'].forEach((b, i) => { S.estate.lots[i] = { b, done: 1 }; });
  S.coin = 1e6;
  TEN.syncFolk(S); TEN.assignWork(S);
};
const env = (o = {}) => ({ weather: { rain: 0, cloud: 0.2, fog: 0 }, acceptance: 'accepted', exposed: 0, ...o });
const all = [...GREET, ...TALK, ...DONE].filter((e) => !e.own); // (what your own people say to you: tests/ownfolk.test.mjs)
const arr = (v) => (Array.isArray(v) ? v : [v]);

test('every line names roles, titles, people, homes and places that exist, and someone can say it', () => {
  const g = makeGame(); addCities(g); addLand(g);
  const people = Object.values(g.S.npcs);
  const homes = new Set([...Object.keys(g.world.plan.buildings), ...people.map((n) => n.home).filter(Boolean)]);
  const places = new Set([...Object.keys(PLACES), 'arwintar', 'capital', 'estate']);
  const titles = new Set(people.map((n) => n.title));
  const ids = new Set(people.map((n) => n.id.replace(/_\d+$/, '')));
  for (const e of all) {
    const what = JSON.stringify(arr(e.l)[0]).slice(0, 60);
    for (const r of arr(e.r ?? [])) assert.ok(ROLE_INFO[r], `no such role ${r}: ${what}`);
    for (const t of arr(e.t ?? [])) assert.ok(titles.has(t), `nobody is titled ${t}: ${what}`);
    for (const i of arr(e.id ?? [])) assert.ok(ids.has(i), `nobody is ${i}: ${what}`);
    for (const h of arr(e.home ?? [])) assert.ok(homes.has(h), `no building ${h}: ${what}`);
    for (const p of arr(e.at ?? [])) assert.ok(places.has(p), `no place ${p}: ${what}`);
    // somebody who exists fits the entry's who and where (its `when` aside)
    const fits = people.some((n) => (!e.r || arr(e.r).includes(n.role)) && (!e.t || arr(e.t).includes(n.title)) && (!e.id || arr(e.id).includes(n.id.replace(/_\d+$/, '')))
      && (!e.home || arr(e.home).includes(n.home)) && (!e.at || arr(e.at).includes(n.place)) && !(n.city && e.r && !e.at && !e.id && !e.t && !e.att && !e.city));
    assert.ok(fits, `nobody can say ${what}`);
    for (const l of arr(e.l)) assert.ok(!/\{(?!name\}|lord\}|npc\}|tod\}|plate\}|Plate\}|race\}|place\})/.test(l), `unknown placeholder in ${l}`);
  }
});

test('every condition runs for everyone, all through the story, and every greeting is filled in', () => {
  const g = makeGame(); addCities(g); addLand(g);
  const S = g.S, seen = new Set();
  for (const days of [0, 3, 9, 20, 60, 140, 152, 161, 200]) {
    g.advanceTime(days * DAY - S.t + 13 * HOUR);
    // the land's ups and downs: wages unpaid, a raid that got in, one beaten off
    Object.assign(S.estate, { unpaid: days === 9, raids: days >= 20 ? 1 : 0, raidsBeaten: days >= 60 ? 2 : 0 });
    S.coin = 1e6; TEN.assignWork(S);
    for (const [race, o] of [['human', {}], ['goblin', { acceptance: 'shunned', exposed: 1 }], ['skeleton', { acceptance: 'hostile', exposed: 1 }], ['angel', { acceptance: 'awe', exposed: 1 }]]) {
      S.player.race = race;
      for (const n of Object.values(S.npcs)) {
        if (!n.alive) continue;
        for (const weather of [{ rain: 0, cloud: 0.1, fog: 0 }, { rain: 0.9, cloud: 1, fog: 0.3 }, { rain: 0, cloud: 0.4, fog: 0.8 }]) {
          const c = T.talkCtx(S, n, env({ weather, ...o }));
          for (const pool of [GREET, TALK, DONE]) for (const x of T.candidates(pool, c)) seen.add(x.l);
          const line = T.greetLine(S, n, env({ weather, ...o }));
          assert.ok(line && !/[{}]|undefined|NaN/.test(line), `${n.id} on day ${days}: ${line}`);
        }
      }
    }
  }
  // every other race, shown, to the townsfolk: the lines about what you are
  for (const race of RACE_ORDER) {
    S.player.race = race;
    for (const n of Object.values(S.npcs).filter((x) => x.alive && !x.canon).slice(0, 80)) {
      const c = T.talkCtx(S, n, env({ acceptance: RACES[race].acceptance, exposed: 1 }));
      for (const pool of [GREET, TALK, DONE]) for (const x of T.candidates(pool, c)) seen.add(x.l);
    }
  }
  S.player.race = 'human';
  // most lines come up somewhere in that sweep (the rest wait on a title, a bounty, wounds and the like)
  const total = all.reduce((a, e) => a + arr(e.l).length, 0);
  const known = new Set(all.flatMap((e) => arr(e.l)));
  for (const l of seen) if (!known.has(l)) seen.delete(l); // (only these)
  assert.ok(seen.size > total * 0.75, `${seen.size} of ${total} lines came up`);
});

test('the story moves what people talk about: Carne before and after the raid', () => {
  const g = makeGame();
  const n = Object.values(g.S.npcs).find((x) => x.role === 'farmer' && x.place === 'carne' && !x.canon);
  const say = (pool) => T.candidates(pool, T.talkCtx(g.S, n, env())).map((x) => x.l).join('\n');
  assert.match(say(GREET), /Welcome to Carne/);
  assert.doesNotMatch(say(GREET) + say(TALK), /Empire colours|root cellar|buried/);
  g.advanceTime(3 * DAY);
  assert.ok(g.S.flags['carne.raided']);
  assert.match(say(GREET), /Empire colours/);
  assert.match(say(TALK), /root cellar/);
  assert.match(say(TALK), /Emmot girl/, 'the Emmots died in the raid, as in the story');
  g.S.flags['carne.emmots'] = 1;
  assert.doesNotMatch(say(TALK), /Emmot girl/, 'not when you saved them');
  g.advanceTime(30 * DAY);
  assert.doesNotMatch(say(GREET), /Empire colours/, 'a month on, the raid is no longer the first thing they say');
  assert.match(say(TALK), /planted over the ash/);
});

test('feelings decide the greeting: a hostile person only says hostile things, a friend usually greets a friend', () => {
  const g = makeGame();
  const n = Object.values(g.S.npcs).find((x) => x.role === 'guard' && x.place === 'erantel');
  n.aff = -40;
  const c = T.talkCtx(g.S, n, env());
  assert.equal(c.att, 'hostile');
  const hostile = T.candidates(GREET, c);
  assert.ok(hostile.length > 0 && hostile.every((x) => GREET.find((e) => arr(e.l).includes(x.l)).att), 'only lines written for that attitude');
  assert.equal(T.willChat(n), false, 'and no small talk');
  n.aff = 70;
  const warm = T.candidates(GREET, T.talkCtx(g.S, n, env()));
  const share = warm.filter((x) => /Mira/.test(x.l.replace('{name}', 'Mira'))).reduce((a, x) => a + x.w, 0) / warm.reduce((a, x) => a + x.w, 0);
  assert.ok(share > 0.4, `a friend greets you by name most of the time (${share.toFixed(2)})`);
});

test('who you are shows: weather, your plate, your title, your bounty, your wounds, your race', () => {
  const g = makeGame(), S = g.S;
  const n = Object.values(S.npcs).find((x) => x.role === 'guard' && x.place === 'erantel');
  const say = (o) => T.candidates(GREET, T.talkCtx(S, n, env(o))).map((x) => T.fill(x.l, T.talkCtx(S, n, env(o)))).join('\n');
  assert.match(say({ weather: { rain: 0.5, cloud: 0.9, fog: 0 } }), /Rain down the back of my mail/);
  S.rank = 'gold';
  assert.match(say(), /A gold plate\. Good\./);
  S.title = { id: 'knight', fiefs: [] };
  assert.match(say(), /Dame Mira/);
  S.bounty.erantel = 300;
  assert.match(say(), /description/);
  S.bounty.erantel = 0;
  S.player.hp = 1;
  assert.match(say(), /bleeding on my street/);
  S.player.race = 'orc';
  assert.match(say({ acceptance: 'shunned', exposed: 1 }), /An orc, inside the walls/);
  assert.doesNotMatch(say({ acceptance: 'shunned', exposed: 0.1 }), /orc/, 'not when your disguise holds');
});

test('the foreign cities keep their own voices: no borderland role lines in Arwintar or the capital', () => {
  const g = makeGame(); addCities(g);
  for (const n of Object.values(g.S.npcs).filter((x) => x.city)) {
    const c = T.talkCtx(g.S, n, env());
    for (const pool of [GREET, TALK]) for (const x of T.candidates(pool, c)) {
      const e = pool.find((y) => arr(y.l).includes(x.l));
      assert.ok(!e.r || e.at || e.id || e.t || e.att || e.city, `${n.id} would say "${x.l}"`);
      assert.doesNotMatch(x.l, /cemetery|E-Rantel's three walls|Ane-san|Carne/, `${n.id}: ${x.l}`);
    }
  }
  const knight = Object.values(g.S.npcs).find((x) => x.id.startsWith('arw_knight') && x.title === 'Imperial Knight');
  assert.match(T.candidates(GREET, T.talkCtx(g.S, knight, env())).map((x) => x.l).join('\n'), /Emperor's peace/);
});

test('a greeting holds for a few hours; small talk gives three different lines a day, then they are done until tomorrow', () => {
  const g = makeGame(), S = g.S;
  const n = Object.values(S.npcs).find((x) => x.role === 'villager' && x.place === 'erantel' && !x.canon);
  g.advanceTime(9 * HOUR - (S.t % DAY) + DAY);
  const a = T.greetLine(S, n, env());
  S.t += 0.5 * HOUR;
  assert.equal(T.greetLine(S, n, env()), a, 'reopening the conversation does not reroll it');
  const aff = n.aff;
  // through the conversation itself
  const root = buildDialogue(g, 'npc', { npc: n });
  const ask = root.opts.find((o) => o.label === 'How are things?');
  assert.ok(ask);
  let node = ask.fn();
  const said = [node.text];
  for (let i = 0; i < 2; i++) { node = node.opts.find((o) => o.label === 'And?').fn(); said.push(node.text); }
  assert.equal(new Set(said).size, 3, said.join(' | '));
  assert.equal(n.aff, aff + 1, 'warmed once for the day');
  node = node.opts.find((o) => o.label === 'And?').fn();
  assert.ok(!node.opts.some((o) => o.label === 'And?'), 'done for the day');
  assert.ok(DONE.some((e) => arr(e.l).some((l) => T.fill(l, T.talkCtx(S, n, env())) === node.text)), node.text);
  node = buildDialogue(g, 'npc', { npc: n }).opts.find((o) => o.label === 'How are things?').fn();
  assert.ok(!node.opts.some((o) => o.label === 'And?'), 'still done, asked again the same day');
  assert.equal(n.aff, aff + 1);
  S.t += DAY;
  node = buildDialogue(g, 'npc', { npc: n }).opts.find((o) => o.label === 'How are things?').fn();
  assert.ok(node.opts.some((o) => o.label === 'And?'), 'a new day, new things to say');
  assert.equal(n.aff, aff + 2);
  n.aff = 40;
  S.t += DAY;
  buildDialogue(g, 'npc', { npc: n }).opts.find((o) => o.label === 'How are things?').fn();
  assert.equal(n.aff, 40, 'small talk alone never makes a friend');
  assert.ok(!buildDialogue(g, 'npc', { npc: S.npcs.enri }).opts.some((o) => o.label === 'How are things?'), 'the famous keep their own lines');
});

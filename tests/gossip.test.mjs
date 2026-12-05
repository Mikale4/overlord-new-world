// Gossip by name (sim/gossip.js): who people know and what they are to each other, that what they say is true,
// where someone is at this hour, and how much gossip a day.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as GS from '../js/sim/gossip.js';
import { World } from '../js/world/world.js';
import { buildRoster } from '../js/sim/npcs.js';
import { PERSONAL } from '../js/sim/quests.js';

const w = new World({});
const fresh = () => buildRoster(w.plan);
const state = (npcs) => ({ npcs, flags: {}, t: 3 * 86400 + 10 * 3600, player: { name: 'Ilse' }, quests: [], questsDone: [] });

test('people know their families, lodgers, workmates and neighbours, by name', () => {
  const N = fresh();
  assert.equal(GS.relation(N.lizzie, N.nfirea, w.plan).word, 'grandson');
  assert.equal(GS.relation(N.nfirea, N.lizzie, w.plan).word, 'grandmother');
  assert.equal(GS.relation(N.enri, N.nemu, w.plan).word, 'sister');
  // an ordinary house: a couple, and their children
  const home = Object.keys(N).find((k) => k.endsWith('_2') && N[k].role === 'child' && N[k.replace(/_2$/, '_0')] && N[k.replace(/_2$/, '_1')]);
  const [dad, mum, kid] = [0, 1, 2].map((i) => N[home.replace(/_2$/, '_' + i)]);
  assert.equal(GS.relation(dad, mum, w.plan).word, 'wife');
  assert.equal(GS.relation(mum, dad, w.plan).word, 'husband');
  assert.equal(GS.relation(mum, kid, w.plan).word, kid.sex === 'f' ? 'daughter' : 'son');
  assert.equal(GS.relation(kid, dad, w.plan).word, 'father');
  assert.equal(GS.refer(mum, GS.relation(dad, mum, w.plan)), `my wife ${mum.name.split(' ')[0]}`);
  // an inn's people are lodgers to its keeper
  assert.equal(GS.relation(N.innkeeper_copper, N.brita, w.plan).word, 'lodger');
  assert.match(GS.refer(N.brita, GS.relation(N.innkeeper_copper, N.brita, w.plan)), /^our lodger Brita/);
  // nobody talks about the dead guard of the Tomb or a stranger in another town
  const known = GS.acquaintances(N, w.plan, dad);
  assert.ok(known.length > 0 && known.length <= 8);
  assert.ok(known.every(({ m }) => m.place === dad.place || m.canon));
  assert.equal(known[0].rel.kind, 'family', 'family first');
});

test('what they say is true: the dead, the fled, who likes you and why, a trouble you could help with', () => {
  const N = fresh(), S = state(N);
  const home = Object.keys(N).find((k) => /^er_house_\d+_1$/.test(k) && N[k.replace(/_1$/, '_0')]);
  const a = N[home.replace(/_1$/, '_0')], b = N[home];
  const say = () => GS.facts(S, w.plan, a, [{ m: b, rel: GS.relation(a, b, w.plan) }]).map((f) => f.key.split(':')[1]);
  assert.deepEqual(say(), ['habit'], 'a quiet life: only what their days are like');
  b.aff = 60; b.mem.push({ day: 1, text: 'Brought me medicine' });
  assert.ok(say().includes('likes'));
  assert.match(GS.facts(S, w.plan, a, [{ m: b, rel: GS.relation(a, b, w.plan) }])[0].text, /Brought me medicine/);
  b.aff = -40; assert.ok(say().includes('dislikes') && !say().includes('likes'));
  b.alive = false; b.deathCause = 'Killed in the raid on Carne'; b.deathT = S.t - 5 * 86400;
  const dead = GS.facts(S, w.plan, a, [{ m: b, rel: GS.relation(a, b, w.plan) }]);
  assert.deepEqual(dead.map((f) => f.key.split(':')[1]), ['dead'], 'only that they are dead');
  assert.match(dead[0].text, /raid on Carne\. 5 days ago/);
  b.deathCause = 'Killed by Ilse';
  assert.match(GS.facts(S, w.plan, a, [{ m: b, rel: GS.relation(a, b, w.plan) }])[0].text, /Everyone knows/);
  // a personal request is gossiped about until you take it on
  const [pid, P] = Object.entries(PERSONAL).find(([, q]) => N[q.giver] && !q.when);
  const giver = N[P.giver], rel = { kind: 'known', word: '', d: 9 };
  const has = () => GS.facts(S, w.plan, a, [{ m: giver, rel }]).some((f) => f.key.endsWith(':trouble'));
  assert.ok(has());
  S.quests.push({ pid }); assert.ok(!has(), 'not once you have taken it');
});

test('where someone is at this hour follows their routine', () => {
  const N = fresh(), f = Object.values(N).find((n) => n.role === 'farmer' && !n.canon);
  assert.match(GS.whereabouts(f, 10, 3), /fields/);
  assert.match(GS.whereabouts(f, 23, 3), /asleep/);
  assert.match(GS.whereabouts({ ...f, inParty: true }, 10, 3), /with you/);
  assert.match(GS.habit(f), /fields from first light/);
  const g = Object.values(N).find((n) => n.role === 'guard' && n.shift === 1);
  if (g) assert.match(GS.habit(g), /all night/);
});

test('two pieces of gossip a day, about different people', () => {
  const N = fresh(), S = state(N), n = N.innkeeper_copper;
  const a = GS.nextGossip(S, w.plan, n, 3), b = GS.nextGossip(S, w.plan, n, 3), c = GS.nextGossip(S, w.plan, n, 3);
  assert.ok(a && b && !c);
  assert.notEqual(a.id, b.id);
  assert.ok(GS.nextGossip(S, w.plan, n, 4), 'more tomorrow');
});

test('a person is gossiped about by the most telling thing about them', () => {
  const N = fresh(), S = state(N);
  const home = Object.keys(N).find((k) => /^er_house_\d+_1$/.test(k) && N[k.replace(/_1$/, '_0')]);
  const a = N[home.replace(/_1$/, '_0')], b = N[home];
  b.aff = 60; b.mem.push({ day: 1, text: 'Carried my shopping home' });
  const f = GS.nextGossip(S, w.plan, a, 3, [{ m: b, rel: GS.relation(a, b, w.plan) }]);
  assert.match(f.text, /speaks well of you/);
});

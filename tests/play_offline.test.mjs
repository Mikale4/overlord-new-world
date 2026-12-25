// A world you made, played with no connection from this device's copy, and online again (docs/ONLINE.md "Play
// offline"): what you did goes up when nobody else has saved the world since; when someone has, you choose, and
// nothing is written over before you do. Against the save program's own SharedWorld (server/worker.js).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const kept = new Map();
globalThis.localStorage = { get length() { return kept.size; }, key: (i) => [...kept.keys()][i] ?? null, getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, String(v)); }, removeItem: (k) => { kept.delete(k); } };
globalThis.document ||= { addEventListener() {}, removeEventListener() {}, hidden: false };
const { SharedWorld } = await import('../server/worker.js');
const { checkpoint, claimWorld, standing } = await import('../js/game/worldsession.js');
const { Coop } = await import('../js/game/coop.js');
const { ownPart, record } = await import('../js/game/coopkeep.js');
const sqlite = await import('node:sqlite').catch(() => null);

const DEV = 'overlord_nw_coop_dev';
const members = ['a:ren', 'a:mira'].map((key) => ({ key, name: key.slice(2) }));
const world = (who, over = {}) => ({
  coop: { id: 'w1', name: 'Test World', code: 'ABCDE', founder: 'a:ren', members: structuredClone(members), persistent: true },
  player: { name: who, race: 'human', classes: { jb_ranger: 3 } }, coin: 100, t: 5 * 86400, flags: { 'arc.a': 1 }, npcs: {}, edits: [[17, 5]], ...over,
});
function server() {
  const db = new sqlite.DatabaseSync(':memory:');
  const w = new SharedWorld({ storage: { transactionSync: (f) => f(), sql: { exec(q, ...args) {
    const rows = db.prepare(q).all(...args.map((a) => (a instanceof ArrayBuffer ? new Uint8Array(a) : a)))
      .map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v instanceof Uint8Array ? v.slice().buffer : v])));
    return { toArray: () => rows };
  } } } });
  const srv = { now: 1e6, down: false, dev: 'phone' };
  // a player's game: `dev` is the browser it runs in
  srv.game = (name, dev) => ({
    coop: { me: () => ({ key: 'a:' + name, name }) },
    cloud: { account: { name }, backend: { kind: 'relay', req: async (m, path, cmd) => {
      if (srv.down) throw Object.assign(new Error('unreachable'), { code: 'unavailable' });
      const r = w.change('a:' + name, structuredClone(cmd), srv.now += 100), j = await r.json();
      if (r.status !== 200) throw Object.assign(new Error(j.error), { status: r.status });
      return j;
    } } },
    as() { kept.set(DEV, dev); return this; },
  });
  return srv;
}
const skip = !sqlite && 'SQLite requires Node 22+';
beforeEach(() => kept.clear());
const pause = () => new Promise((r) => setTimeout(r, 3));

// Ren makes the world on a phone, plays to Day 6 and closes it: what is left is the server's checkpoint and the phone's copy
async function made(srv) {
  const ren = srv.game('ren', 'phone'), S = world('Ren');
  S.coop.persistent = false;
  const s = await claimWorld(ren.as(), S);
  await s.finish(checkpoint(S));
  await pause();
  return { ren, S };
}

test('played offline, nobody else having saved it: the copy goes up, nothing is laid over it', { skip }, async () => {
  const srv = server(), { ren, S } = await made(srv);
  S.coop.off = { at: Date.now(), t: S.t, solo: 1 };
  Object.assign(S, { t: 7 * 86400, flags: { 'arc.a': 1, 'arc.b': 1 }, edits: [[17, 5], [18, 3]] });
  srv.down = true;
  await assert.rejects(claimWorld(ren.as(), S, undefined, { real: Date.now() }), /unreachable/);
  assert.equal(S.t, 7 * 86400);
  srv.down = false;
  const s = await claimWorld(ren.as(), S, undefined, { real: Date.now() });
  assert.equal(s.ours, true);
  assert.equal(S.t, 7 * 86400);
  assert.deepEqual(S.edits, [[17, 5], [18, 3]]);
  await s.finish(checkpoint(S));
  // Mira opens it next and has what Ren did
  const M = world('Mira', { t: 0, flags: {}, edits: [] }), t = await claimWorld(srv.game('mira', 'pc').as(), M);
  assert.equal(M.t, 7 * 86400);
  assert.equal(M.flags['arc.b'], 1);
  assert.deepEqual(M.edits, [[17, 5], [18, 3]]);
  await t.release();
});

test('someone else saved it meanwhile: its founder is asked, and nothing is held or changed until they answer', { skip }, async () => {
  const srv = server(), { ren, S } = await made(srv);
  S.coop.off = { at: Date.now(), t: S.t, solo: 1 };
  Object.assign(S, { t: 7 * 86400, flags: { 'arc.a': 1, 'arc.ren': 1 } });
  const mira = srv.game('mira', 'pc'), M = world('Mira', { t: 0, flags: {} });
  const ms = await claimWorld(mira.as(), M);
  Object.assign(M, { t: 6 * 86400, flags: { 'arc.a': 1, 'arc.mira': 1 } });
  M.coopKept = { 'a:mira': record(JSON.stringify(M)) };
  await ms.finish(checkpoint(M));

  const before = JSON.stringify(S);
  const ask = await claimWorld(ren.as(), S, undefined, { real: Date.now() });
  assert.equal(ask.ask, true);
  assert.equal(ask.time, 6 * 86400);
  assert.equal(ask.by.name, 'mira');
  assert.equal(JSON.stringify(S), before);
  // (nothing is held: Mira can open it again at once)
  await (await claimWorld(mira.as(), world('Mira'))).release();

  // theirs: the world is Mira's; Ren's character keeps what is their own
  const T = structuredClone(S);
  T.coin = 900;
  const st = await claimWorld(ren.as(), T, undefined, { real: Date.now(), choice: { rev: ask.rev, keep: false } });
  assert.equal(st.ours, false);
  assert.equal(T.t, 6 * 86400);
  assert.equal(T.flags['arc.mira'], 1);
  assert.equal(T.flags['arc.ren'], undefined);
  assert.equal(T.coin, 900);
  assert.equal(T.coop.off, undefined);
  await st.release();

  // mine: the copy as it is, with the character Mira left in the world
  const K = structuredClone(S);
  const sk = await claimWorld(ren.as(), K, undefined, { real: Date.now(), choice: { rev: ask.rev, keep: true } });
  assert.equal(sk.ours, true);
  assert.equal(K.t, 7 * 86400);
  assert.equal(K.flags['arc.ren'], 1);
  assert.equal(K.coopKept['a:mira'].name, 'Mira');
  await sk.finish(checkpoint(K));
  const M2 = world('Mira', { t: 0, flags: {} });
  await (await claimWorld(mira.as(), M2)).release();
  assert.equal(M2.flags['arc.ren'], 1);
});

test('an answer about a version that has moved on since is asked again', { skip }, async () => {
  const srv = server(), { ren, S } = await made(srv);
  S.coop.off = { at: Date.now(), t: S.t };
  const mira = srv.game('mira', 'pc'), M = world('Mira');
  const play = async (t) => { const s = await claimWorld(mira.as(), M); M.t = t; await s.finish(checkpoint(M)); };
  await play(6 * 86400);
  const ask = await claimWorld(ren.as(), S, undefined, { real: Date.now() });
  await play(8 * 86400);
  const again = await claimWorld(ren.as(), S, undefined, { real: Date.now(), choice: { rev: ask.rev, keep: true } });
  assert.equal(again.ask, true);
  assert.equal(again.time, 8 * 86400);
});

test('a copy with nothing of its own takes the server\'s, as ever', { skip }, async () => {
  const srv = server(), { ren, S } = await made(srv);
  const M = world('Mira'), s = await claimWorld(srv.game('mira', 'pc').as(), M);
  M.t = 9 * 86400;
  await s.finish(checkpoint(M));
  const r = await claimWorld(ren.as(), S, undefined, { real: Date.now() });
  assert.equal(r.ours, false);
  assert.equal(S.t, 9 * 86400);
});

test('the page closed while hosting without a connection: this device\'s newer copy goes up', { skip }, async () => {
  const srv = server(), { ren, S } = await made(srv);
  const s = await claimWorld(ren.as(), S, undefined, { real: 0 });
  await s.save(checkpoint(S));
  srv.down = true;
  S.t += 5000;
  await assert.rejects(s.save(checkpoint(S)));
  srv.down = false; srv.now += 60000; // (the page is gone; the hold runs out)
  await pause();
  const T = structuredClone(S), t = await claimWorld(ren.as(), T, undefined, { real: Date.now() });
  assert.equal(t.ours, true);
  assert.equal(T.t, S.t);
  // (a copy last saved here before the checkpoint was made is the older of the two)
  await t.release();
  const O = world('Ren'), o = await claimWorld(ren.as(), O, undefined, { real: 1 });
  assert.equal(o.ours, false);
});

test('whose version is whose, checkpoints from before they were marked included', () => {
  const me = { key: 'a:ren', dev: 'phone' }, S = world('Ren'), off = world('Ren');
  off.coop.off = { at: 1, t: 5 * 86400 };
  const by = (key, dev, real) => ({ time: 5 * 86400, real, by: { key, dev } });
  assert.equal(standing(S, by('a:ren', 'phone', 10), me, 20), 'ours');
  assert.equal(standing(S, by('a:ren', 'phone', 20), me, 10), 'theirs');
  assert.equal(standing(S, by('a:ren', 'pc', 10), me, 20), 'theirs');
  assert.equal(standing(off, by('a:ren', 'pc', 10), me, 20), 'ask');
  assert.equal(standing(off, by('a:mira', 'phone', 10), me, 20), 'ask'); // (another account in the same browser)
  assert.equal(standing(off, by('a:mira', 'pc', 10), { key: 'a:mira2', dev: 'x' }, 20), 'theirs'); // (only its founder is asked)
  assert.equal(standing(S, { time: 5 * 86400 }, me, 20), 'theirs');
  assert.equal(standing(off, { time: 5 * 86400 }, me, 20), 'ours');
  assert.equal(standing(off, { time: 6 * 86400 }, me, 20), 'ask');
});

// ---- the people of both versions (game/coopoff.js)
const person = (id, over = {}) => ({ id, name: id, alive: true, aff: 0, ...over });
test('whichever version is kept, whoever serves a player goes on serving them, and only them', { skip }, async () => {
  const srv = server(), { ren, S } = await made(srv), mira = srv.game('mira', 'pc');
  const npcs = () => ({ brain: person('brain', { inParty: true }), zenberu: person('zenberu', { story: 'zen' }), gondo: person('gondo'), nemu: person('nemu'), arche: person('arche', { inParty: true }) });
  // Ren has Brain and Arche with them when it is last online
  Object.assign(S, { npcs: npcs(), party: ['brain', 'arche'], companions: { brain: { name: 'Brain' }, arche: { name: 'Arche' } }, hires: {} });
  const s0 = await claimWorld(ren.as(), S, undefined, { live: true });
  await s0.finish(checkpoint(S));
  // offline: Zenberu and Gondo join Ren, Arche leaves
  S.coop.off = { at: Date.now(), t: S.t, solo: 1, mine: ['brain', 'arche'] };
  for (const id of ['zenberu', 'gondo']) { S.npcs[id].inParty = true; S.party.push(id); S.companions[id] = { name: id }; }
  S.flags['zen.joined'] = 9;
  S.npcs.arche.inParty = false; S.party = S.party.filter((x) => x !== 'arche');
  S.t += 86400;
  // meanwhile Mira takes on Gondo and Nemu
  const M = world('Mira', { npcs: {}, party: [], companions: {} }), ms = await claimWorld(mira.as(), M);
  for (const id of ['gondo', 'nemu']) { M.npcs[id].inParty = true; M.party.push(id); }
  await ms.finish(checkpoint(M));
  const ask = await claimWorld(ren.as(), S, undefined, { real: Date.now() });

  const T = structuredClone(S), t = await claimWorld(ren.as(), T, undefined, { real: Date.now(), choice: { rev: ask.rev, keep: false } });
  assert.deepEqual(T.party, ['brain', 'zenberu']);
  assert.deepEqual(['brain', 'zenberu', 'gondo', 'nemu', 'arche'].map((id) => !!T.npcs[id].inParty), [true, true, true, true, false]);
  assert.equal(T.companions.gondo, undefined);
  assert.equal(T.flags['zen.joined'], 9);
  assert.deepEqual(t.lost, ['gondo']);
  await t.release();

  const K = structuredClone(S), k = await claimWorld(ren.as(), K, undefined, { real: Date.now(), choice: { rev: ask.rev, keep: true } });
  assert.deepEqual(K.party, ['brain', 'zenberu', 'gondo']);
  assert.deepEqual(['brain', 'zenberu', 'gondo', 'nemu', 'arche'].map((id) => !!K.npcs[id].inParty), [true, true, true, true, false]);
  await k.release();
});

// ---- the game's side (game/coop.js)
function game(srv, name, dev) {
  const g = Object.assign(srv.game(name, dev), { S: null, mode: 'title', toasts: [], savePrefix: () => 'overlord_nw_', coopSlot: () => 'coop_' + g.S.coop.id });
  const C = Object.create(Coop.prototype);
  Object.assign(C, { g, role: null });
  g.coop = C;
  g.ui = { toast: (t) => g.toasts.push(t) };
  g.put = (S) => { const c = S.coop; kept.set('overlord_nw_coop_' + c.id, JSON.stringify(S)); kept.set('overlord_nw_coop_' + c.id + '_meta', JSON.stringify({ name: S.player.name, real: Date.now(), coop: { id: c.id, name: c.name, founder: c.founder, code: c.code, ...(c.off ? { off: 1 } : {}) } })); return true; };
  g.save = () => (g.S ? g.put(g.S) : false);
  g.loadState = (S) => { g.S = S; g.mode = 'explore'; };
  return g;
}

test('Play offline opens your copy, marked; not a world someone else made', { skip }, async () => {
  const srv = server(), g = game(srv, 'ren', 'phone'), C = g.coop;
  g.put(world('Ren'));
  assert.equal(C.offline, null);
  assert.equal(C.playOffline('w1'), true);
  assert.equal(C.offline.id, 'w1');
  assert.equal(JSON.parse(kept.get('overlord_nw_coop_w1')).coop.off.solo, 1);
  assert.equal(JSON.parse(kept.get('overlord_nw_coop_w1_meta')).coop.off, 1);
  kept.clear();
  const h = game(srv, 'mira', 'pc');
  h.put(world('Mira'));
  assert.equal(h.coop.playOffline('w1'), false);
  assert.equal(h.S, null);
});

test('back online at the title: the progress goes up by itself, unless someone else has saved the world', { skip }, async () => {
  const srv = server(), { S } = await made(srv), g = game(srv, 'ren', 'phone'), C = g.coop;
  S.coop.off = { at: Date.now(), t: S.t, solo: 1 };
  S.t = 7 * 86400;
  g.put(S);
  kept.set(DEV, 'phone');
  await C.sendOffline();
  assert.equal(JSON.parse(kept.get('overlord_nw_coop_w1')).coop.off, undefined);
  assert.match(g.toasts[0], /Test World/);
  assert.equal(C.sendOffline(), null);
  const M = world('Mira', { t: 0 }), s = await claimWorld(srv.game('mira', 'pc').as(), M);
  assert.equal(M.t, 7 * 86400);
  M.t = 8 * 86400;
  await s.finish(checkpoint(M));
  // offline again on the phone, while Mira's stands online
  S.coop.off = { at: Date.now(), t: S.t, solo: 1 };
  S.t = 9 * 86400;
  g.put(S);
  kept.set(DEV, 'phone');
  await C.sendOffline();
  assert.equal(JSON.parse(kept.get('overlord_nw_coop_w1')).coop.off.solo, 1);
  const M2 = world('Mira', { t: 0 });
  await (await claimWorld(srv.game('mira', 'pc').as(), M2)).release();
  assert.equal(M2.t, 8 * 86400);
});

test('the mark of offline play stays with this device\'s copy', () => {
  const S = world('Ren');
  S.coop.off = { at: 1, t: 2 };
  assert.equal(ownPart(JSON.stringify(S)).coop.off, undefined);
  assert.equal('off' in checkpoint(S), false);
});

// Play on a device that has never had a shared world (game/worldindex.js): the account's list of shared worlds, and
// resuming one from its checkpoint with the character the world kept. Runs the save program's real world store
// (server/worker.js SharedWorld) over an in-memory table.
import test from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k),
  get length() { return mem.size; }, key: (i) => [...mem.keys()][i] ?? null,
};
globalThis.window = { confirm: () => true };

const { SharedWorld } = await import('../server/worker.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { Coop } = await import('../js/game/coop.js');
const K = await import('../js/game/coopkeep.js');
const WI = await import('../js/game/worldindex.js');
const { claimWorld, checkpoint } = await import('../js/game/worldsession.js');

// The world store as the save program runs it: one SharedWorld per id, its table in memory.
function table() {
  const rows = new Map();
  return {
    exec(q, ...a) {
      let out = [];
      if (q.startsWith('CREATE')) { /* made */ }
      else if (q === 'SELECT value FROM parts WHERE id=0') out = rows.has(0) ? [{ value: rows.get(0) }] : [];
      else if (q === 'DELETE FROM parts WHERE id>0') { for (const k of [...rows.keys()]) if (k > 0) rows.delete(k); }
      else if (q === 'INSERT INTO parts VALUES (?,?)') rows.set(a[0], a[1]);
      else if (q === 'INSERT OR REPLACE INTO parts VALUES (0,?)') rows.set(0, a[0]);
      else if (q.startsWith('SELECT value FROM parts WHERE id>0')) out = [...rows].filter(([k]) => k > 0).sort((x, y) => x[0] - y[0]).map(([, value]) => ({ value }));
      else throw new Error('Unknown query: ' + q);
      return { toArray: () => out };
    },
  };
}
const store = new Map();
const backend = (actor) => ({
  kind: 'relay',
  async req(method, path, command) {
    const id = path.match(/^\/worlds\/([a-z0-9]{6,48})$/)?.[1];
    if (method !== 'POST' || !id) throw Object.assign(new Error('Nothing here.'), { status: 404 });
    if (!store.has(id)) store.set(id, new SharedWorld({ storage: { transactionSync: (f) => f(), sql: table() } }));
    const res = await store.get(id).fetch({ json: async () => JSON.parse(JSON.stringify({ actor, command })) });
    const body = await res.json();
    if (!res.ok) throw Object.assign(new Error(body.error), { status: res.status });
    return body;
  },
});

const world = new World({});
function makeGame(prefix, account) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {}, nearestTalkable: () => null };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.cloud = { account: { key: account.toLowerCase(), name: account }, backend: backend('a:' + account.toLowerCase()), prefix: () => prefix, saved() {}, rotated() {}, deleted() {}, slotMeta: () => null };
  g.savePrefix = () => prefix;
  g.newGame({ name: account, sex: 'f', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  g.coop = new Coop(g);
  return g;
}
let n = 0;
const W = () => ({ id: 'wx' + (++n) + 'abcdef', name: 'Wawa’s world', founder: 'a:wawa', members: [{ key: 'a:wawa', name: 'Wawa' }, { key: 'a:mihee', name: 'Mihee' }], code: 'QWERT' });

// The friend's shared world: hosted once, Mihee's character kept in it (from her PC), then closed.
async function sharedWorld(withMine = true) {
  const w = W();
  const host = makeGame('overlord_nw_r_wawa_', 'Wawa');
  host.S.coop = { ...w };
  host.S.flags['carne.raided'] = 1;
  const pc = makeGame('overlord_nw_r_mihee_pc_', 'Mihee');
  pc.S.coop = { ...w };
  pc.S.coin = 4242; pc.S.player.xp = 777; pc.S.flags['ainz.met'] = 1;
  if (withMine) assert.ok(K.putKept(host.S, 'a:mihee', K.record(pc.serialize())));
  const session = await claimWorld(host, host.S, host.S.edits || []);
  assert.ok(session && !session.active && host.S.coop.persistent);
  await session.finish(checkpoint(host.S, host.S.edits || []));
  return { w: host.S.coop, host, pc };
}

test('the account\'s list of shared worlds: added on one device, seen on another, private to the account', async () => {
  const { w, pc } = await sharedWorld();
  assert.deepEqual(await WI.syncIndex(makeGame('overlord_nw_r_mihee_x_', 'Mihee')), [], 'nothing on it yet');
  await WI.noteWorld(pc, w);
  assert.equal(WI.cached(pc)[0]?.id, w.id);
  assert.equal(await WI.noteWorld(pc, w), null, 'already on the list here: nothing sent');
  const phone = makeGame('overlord_nw_r_mihee_phone_', 'Mihee');
  mem.delete('overlord_nw_worlds_a:mihee'); // (the phone's own storage has never seen it)
  const list = await WI.syncIndex(phone);
  assert.equal(list.length, 1);
  assert.deepEqual(list[0], { id: w.id, name: w.name, code: w.code, founder: 'a:wawa' });
  assert.equal(WI.entry(phone, w.id)?.id, w.id, 'and kept to show at once next time');
  // another account sees its own list, not Mihee's
  const other = makeGame('overlord_nw_r_zed_', 'Zed');
  assert.deepEqual(await WI.syncIndex(other), []);
  // a shared world saved on a device goes on the list when Online opens there
  const w2 = { ...W(), persistent: true };
  const after = await WI.syncIndex(phone, [w2, { ...W(), persistent: false }]);
  assert.deepEqual(after.map((e) => e.id).sort(), [w.id, w2.id].sort(), 'local (unshared) worlds are not listed');
  assert.deepEqual((await WI.forgetWorld(phone, w2.id)).map((e) => e.id), [w.id]);
});

test('Play on a phone that never had the world: its last checkpoint with the character the world kept', async () => {
  const { w } = await sharedWorld();
  const phone = makeGame('overlord_nw_r_mihee_phone2_', 'Mihee');
  const r = await WI.resumeElsewhere(phone, WI.entryOf(w));
  assert.ok(r.S && r.session, 'yours to host');
  assert.equal(r.S.coin, 4242);
  assert.equal(r.S.player.xp, 777);
  assert.equal(r.S.player.name, 'Mihee');
  assert.equal(r.S.flags['ainz.met'], 1, 'your own flags');
  assert.equal(r.S.flags['carne.raided'], 1, 'the world as it was left');
  assert.equal(r.S.coop.persistent, true);
  assert.equal(r.S.coop.id, w.id);
  assert.equal(r.S.coop.members.length, 2);
  assert.ok(r.S.coopKept?.['a:mihee'], 'the kept characters come along, for the next checkpoint');
  // it plays: loaded, saved on the phone, and the store's session is the phone's until it lets go
  phone.loadState(r.S);
  assert.ok(phone.save(phone.coopSlot(), true));
  assert.ok(phone.coop.savedWorld(w.id), 'the phone has its own copy now');
  const busy = await claimWorld(makeGame('overlord_nw_r_wawa_2_', 'Wawa'), { coop: { ...w } });
  assert.equal(busy.active, true, 'the friend joins the phone instead of opening it twice');
  await r.session.finish(checkpoint(phone.S, phone.S.edits || []));
});

test('Play while someone is hosting it: their session, to join', async () => {
  const { w, host } = await sharedWorld();
  const open = await claimWorld(host, host.S, host.S.edits || []);
  assert.ok(!open.active);
  const r = await WI.resumeElsewhere(makeGame('overlord_nw_r_mihee_phone3_', 'Mihee'), WI.entryOf(w));
  assert.deepEqual(r, { active: w.code });
  await open.release();
});

test('Play with no character of yours kept: nothing claimed, the world to make one in', async () => {
  const { w } = await sharedWorld(false);
  const phone = makeGame('overlord_nw_r_mihee_phone4_', 'Mihee');
  const r = await WI.resumeElsewhere(phone, WI.entryOf(w));
  assert.ok(r.none?.share && r.none.founder === 'a:wawa', 'the checkpoint, to make a character in');
  const again = await claimWorld(makeGame('overlord_nw_r_wawa_4_', 'Wawa'), { coop: { ...w } });
  assert.ok(!again.active, 'the world was let go');
  await again.release();
  // a new character made in it is a member's save of the shared world
  phone.coopPending = { world: { ...w, persistent: true }, share: r.none.share, time: r.none.time };
  phone.newGame({ name: 'Mihee Two', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 10, con: 12, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'carne' });
  assert.equal(phone.S.coop.persistent, true);
  assert.equal(phone.S.flags['carne.raided'], 1);
  assert.ok(phone.save(phone.coopSlot(), true));
  assert.equal(phone.coop.savedWorld(w.id).player.name, 'Mihee Two');
});

test('not a member any more: the world refuses', async () => {
  const { w } = await sharedWorld();
  await assert.rejects(WI.resumeElsewhere(makeGame('overlord_nw_r_zed_2_', 'Zed'), WI.entryOf(w)), (e) => e.status === 403);
});

// Each world on the list names your characters it keeps, merged from every device, so each device's Online card
// lists them (Play as): the PC knew of Aisha and Mihe in the world, the phone only of Mihe.
test('the list carries your characters in each world, merged across devices', async () => {
  const K = await import('../js/game/coopkeep.js');
  const w = { ...W(), persistent: true };
  const save = (name, made, kept) => ({ coop: { ...w }, created: made, player: { name, classes: { cleric: name === 'Aisha' ? 75 : 22 } }, coopKept: kept });
  const mihe = { who: 'c2', name: 'Mihe', lvl: 22, day: 3, real: 2000, data: K.packKept('{}') };
  const aisha = { who: 'c1', name: 'Aisha', lvl: 75, day: 30, real: 1000, data: K.packKept('{}') };
  const pc = makeGame('overlord_nw_r_mihe_pc7_', 'Mihe'), phone = makeGame('overlord_nw_r_mihe_phone7_', 'Mihe');
  // (the PC plays Mihe; its save knows the world keeps both)
  let list = await WI.syncIndex(pc, [save('Mihe', 2, { [pc.coop.me().key]: { ...mihe, alts: [aisha] } })]);
  assert.deepEqual(list.find((e) => e.id === w.id).chars.map((c) => c.name), ['Mihe', 'Aisha']);
  // (the phone's save knows only Mihe: Aisha stays on the list)
  list = await WI.syncIndex(phone, [save('Mihe', 2, { [phone.coop.me().key]: mihe })]);
  const e = list.find((x) => x.id === w.id);
  assert.deepEqual(e.chars.map((c) => [c.name, c.lvl]), [['Mihe', 22], ['Aisha', 75]]);
  assert.deepEqual(WI.cached(phone).find((x) => x.id === w.id).chars.map((c) => c.who), ['c2', 'c1'], 'and in the copy shown at once next time');
  // (noteWorld with nothing new: nothing sent)
  assert.equal(await WI.noteWorld(phone, w, save('Mihe', 2, { [phone.coop.me().key]: mihe })), null);
  // (junk in the list is cleaned)
  assert.deepEqual(WI.mergeChars([], [{ who: 'a', name: 'A', lvl: 1, real: 5 }, { who: 'a', name: 'A2', lvl: 2, real: 9 }]).map((c) => c.name), ['A2']);
});

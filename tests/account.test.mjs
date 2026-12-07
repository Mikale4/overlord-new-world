// Accounts (js/game/account.js): unique names, passwords, and saves that follow you from one device to another.
// The page's online store is stood in for by FakeDB below: the same calls (doc, collection, get, set, delete,
// acquire, onSnapshot), one store shared by every "device", each device with its own browser storage.
import test from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
// No network here: the real save program (RELAY_URL) is never asked, so these tests use the page's store, as claude.ai
// does when the save program can't be reached. (The save program itself is tested in relay.test.mjs.)
globalThis.fetch = async () => { throw new TypeError('no network in these tests'); };

const A = await import('../js/game/account.js');
const { Cloud, keyFor, nameProblem, passwordProblem, acctPrefix, READ_ONLY, REMEMBER } = A;

class FakeDB {
  constructor() { this.docs = new Map(); this.leases = new Map(); this.subs = new Set(); this.readOnly = false; this.writes = 0; }
  deny() { if (this.readOnly) throw { code: 'invalid_argument', message: 'read only' }; this.writes++; }
  snap(path) { const d = this.docs.get(path); const id = path.split('/').pop(); return { id, exists: !!d, data: () => (d ? JSON.parse(JSON.stringify(d)) : undefined), metadata: { fromCache: false, hasPendingWrites: false } }; }
  changed() { for (const s of this.subs) queueMicrotask(() => s.fire()); }
  inCol(col) { return [...this.docs.keys()].filter((p) => p.slice(0, p.lastIndexOf('/')) === col).sort(); }
  doc(path) {
    if (path.split('/').length % 2) throw new TypeError('odd path ' + path);
    const db = this;
    return {
      id: path.split('/').pop(), path,
      async get() { return db.snap(path); },
      async set(data) { db.deny(); if (JSON.stringify(data).length > 256 * 1024) throw { code: 'invalid_argument', message: 'too big' }; db.docs.set(path, JSON.parse(JSON.stringify(data))); db.changed(); },
      async update(data) { db.deny(); if (!db.docs.has(path)) throw { code: 'invalid_argument' }; Object.assign(db.docs.get(path), data); db.changed(); },
      async delete() { db.deny(); db.docs.delete(path); db.changed(); },
      async acquire({ holder, ttlMs = 30000 }) {
        db.deny();
        const l = db.leases.get(path), now = Date.now();
        if (l && l.until > now && l.holder !== holder) return { acquired: false, expiresAt: new Date(l.until).toISOString() };
        db.leases.set(path, { holder, until: now + ttlMs });
        if (!db.docs.has(path)) db.docs.set(path, {});
        return { acquired: true, holder };
      },
      collection(sub) { return db.collection(path + '/' + sub); },
    };
  }
  collection(path) {
    const db = this;
    const query = () => { const docs = db.inCol(path).map((p) => db.snap(p)); return { docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: { fromCache: false, hasPendingWrites: false } }; };
    return {
      path,
      doc: (id) => db.doc(path + '/' + id),
      async get() { return query(); },
      onSnapshot(next) { const s = { fire: () => next(query()) }; db.subs.add(s); queueMicrotask(() => s.fire()); return () => db.subs.delete(s); },
    };
  }
}
// One device: its own browser storage, and the claude.ai page's capabilities (null: not on claude.ai).
function device(db, { canWrite = true } = {}) {
  const m = new Map();
  const local = {
    get: (k) => m.get(k) ?? null,
    json: (k) => { try { return JSON.parse(m.get(k) ?? 'null'); } catch { return null; } },
    set: (k, v) => m.set(k, String(v)),
    del: (k) => m.delete(k),
  };
  const claude = db ? { use: async (n) => (n === 'db' ? db : n === 'user' ? { can: async () => canWrite } : null) } : null;
  return { m, local, cloud: new Cloud(local), claude };
}
const settle = async (c) => { for (let i = 0; i < 40; i++) { await new Promise((r) => setTimeout(r, 5)); await c.flush(); if (!c.queue.length && !c.busy) return; } };
// put a save in a slot of the account on this device, as Game.save does, and tell the account
function saveOn(d, slot, data, real = Date.now()) {
  const p = d.cloud.prefix();
  d.local.set(p + slot, data);
  d.local.set(p + slot + '_meta', JSON.stringify({ name: 'Hero', lvl: 3, race: 'Human', date: 'd', time: 't', day: 1, real, place: '', ver: A.newVer() }));
  d.cloud.saved(slot);
}

test('names: one account per name, whatever its case or spacing; basic passwords', () => {
  assert.equal(keyFor('  Mira  The Bold '), 'mira_the_bold');
  assert.equal(keyFor('MIRA'), keyFor('mira'));
  assert.equal(nameProblem('Mira'), null);
  assert.ok(nameProblem('Mi'), 'too short');
  assert.ok(nameProblem('Mira/../x'), 'no path characters');
  assert.ok(nameProblem('x'.repeat(21)), 'too long');
  assert.equal(passwordProblem('1234'), null, 'four characters will do');
  assert.ok(passwordProblem('123'));
});

test('no store and no save program: no accounts, saves stay on the device', async () => {
  const d = device(null);
  await d.cloud.init(undefined, { relay: '' });
  assert.equal(d.cloud.status, 'off');
  assert.equal(d.cloud.account, null);
  assert.equal(d.cloud.prefix(), 'overlord_nw_save_');
});

test('the save program can\'t be reached and there is no store: signed out, told why, saves on the device', async () => {
  const d = device(null);
  await d.cloud.init(undefined);
  assert.equal(d.cloud.backend.kind, 'relay');
  assert.equal(d.cloud.status, 'out');
  assert.match(d.cloud.problem, /can't be reached/);
  assert.equal(d.cloud.prefix(), 'overlord_nw_save_');
  await assert.rejects(d.cloud.signIn('Mira', 'cat5'), /can't be reached/);
});

test('creating an account claims its name: nobody else can take it, and only a hash of the password is kept', async () => {
  const db = new FakeDB(), a = device(db), b = device(db);
  await a.cloud.init(a.claude); await b.cloud.init(b.claude);
  assert.equal(a.cloud.status, 'out');
  await a.cloud.create('Mira', 'cat5');
  assert.equal(a.cloud.account.name, 'Mira');
  const rec = db.docs.get('accounts/mira');
  assert.ok(rec.hash && rec.salt, 'hash and salt kept');
  assert.ok(!JSON.stringify(rec).includes('cat5'), 'the password itself is never stored');
  await assert.rejects(b.cloud.create('mira', 'other'), /taken/);
  await assert.rejects(b.cloud.create('  MIRA ', 'other'), /taken/);
  // two people claiming the same new name at once: one wins
  const r = await Promise.allSettled([a.cloud.create('Nox', 'pass1'), b.cloud.create('nox', 'pass2')]);
  assert.equal(r.filter((x) => x.status === 'fulfilled').length, 1, 'only one of them gets the name');
  assert.match(r.find((x) => x.status === 'rejected').reason.message, /taken/);
});

test('signing in needs the right password', async () => {
  const db = new FakeDB(), a = device(db), b = device(db);
  await a.cloud.init(a.claude); await b.cloud.init(b.claude);
  await a.cloud.create('Mira', 'cat5');
  await assert.rejects(b.cloud.signIn('Mira', 'dog6'), /Wrong password/);
  await assert.rejects(b.cloud.signIn('Nobody', 'cat5'), /no account/);
  assert.equal(b.cloud.account, null);
  await b.cloud.signIn('mira', 'cat5');
  assert.equal(b.cloud.account.name, 'Mira', 'the name as it was made');
  // the device remembers it: a new visit signs straight back in
  const again = new Cloud(b.local);
  await again.init(b.claude);
  assert.equal(again.account?.name, 'Mira');
  // until the password no longer matches
  db.docs.get('accounts/mira').hash = 'changed';
  const third = new Cloud(b.local);
  await third.init(b.claude);
  assert.equal(third.account, null);
  assert.match(third.problem, /signed out/);
  assert.equal(b.local.get(REMEMBER), null);
});

test('a save made on one device is there on another after signing in', async () => {
  const db = new FakeDB(), pc = device(db), phone = device(db);
  await pc.cloud.init(pc.claude); await phone.cloud.init(phone.claude);
  await pc.cloud.create('Mira', 'cat5');
  await settle(pc.cloud);
  saveOn(pc, '1', JSON.stringify({ hello: 'from the pc' }));
  await settle(pc.cloud);
  assert.equal(pc.cloud.status, 'synced');
  await phone.cloud.signIn('Mira', 'cat5');
  await settle(phone.cloud);
  assert.equal(phone.local.get(acctPrefix('mira') + '1'), JSON.stringify({ hello: 'from the pc' }), 'downloaded onto the phone');
  assert.equal(phone.cloud.slotMeta('1').meta.name, 'Hero');
  // a save on the phone shows up on the pc, live
  saveOn(phone, '2', JSON.stringify({ hello: 'from the phone' }), Date.now() + 10);
  await settle(phone.cloud); await settle(pc.cloud);
  assert.equal(pc.local.get(acctPrefix('mira') + '2'), JSON.stringify({ hello: 'from the phone' }));
  // and one account's saves are not another's
  const other = device(db); await other.cloud.init(other.claude); await other.cloud.create('Nox', 'pass1'); await settle(other.cloud);
  assert.equal(other.cloud.slotMeta('1'), null);
});

test('a new account takes in the saves already on the device', async () => {
  const db = new FakeDB(), d = device(db);
  d.local.set('overlord_nw_save_3', '{"old":1}');
  d.local.set('overlord_nw_save_3_meta', JSON.stringify({ name: 'Old', lvl: 9, real: 1000 }));
  await d.cloud.init(d.claude);
  const r = await d.cloud.create('Mira', 'cat5');
  assert.equal(r.moved, 1);
  await settle(d.cloud);
  assert.ok(db.docs.get('accounts/mira/slots/3'), 'uploaded');
  assert.equal(d.local.get('overlord_nw_save_3'), '{"old":1}', 'the device keeps its own copy');
});

test('big saves are split into parts; autosaves roll over by sharing parts, and parts nobody points at are cleared', async () => {
  const db = new FakeDB(), d = device(db), e = device(db);
  await d.cloud.init(d.claude); await d.cloud.create('Mira', 'cat5'); await settle(d.cloud);
  // a save that doesn't compress much: random text
  let big = ''; while (big.length < 700000) big += Math.random().toString(36).slice(2);
  const data = JSON.stringify({ big });
  saveOn(d, 'auto', data, 1000);
  await settle(d.cloud);
  const parts = () => [...db.docs.keys()].filter((k) => k.startsWith('accounts/mira/parts/'));
  assert.ok(db.docs.get('accounts/mira/slots/auto').n > 1, 'split');
  const first = parts().length, bigVer = db.docs.get('accounts/mira/slots/auto').ver;
  // another device reads it back whole
  await e.cloud.init(e.claude); await e.cloud.signIn('Mira', 'cat5'); await settle(e.cloud);
  assert.equal((await e.cloud.fetch('auto')).data, data);
  // roll over: auto -> auto2 points at the same parts, then a new auto
  d.cloud.rotated();
  saveOn(d, 'auto', '{"n":2}', 2000);
  await settle(d.cloud);
  assert.equal(db.docs.get('accounts/mira/slots/auto2').ver, bigVer, 'auto2 points at the big save');
  assert.equal(parts().length, first + 1, 'the big save is still there, as auto2');
  // roll again twice: the big save falls off the end and its parts go
  d.cloud.rotated(); saveOn(d, 'auto', '{"n":3}', 3000); await settle(d.cloud);
  d.cloud.rotated(); saveOn(d, 'auto', '{"n":4}', 4000); await settle(d.cloud);
  assert.equal(parts().length, 3, 'one part for each of the three small saves left');
  assert.deepEqual(JSON.parse((await e.cloud.fetch('auto3')).data), { n: 2 });
});

test('deleting a slot on one device deletes it on the others', async () => {
  const db = new FakeDB(), a = device(db), b = device(db);
  await a.cloud.init(a.claude); await a.cloud.create('Mira', 'cat5'); await settle(a.cloud);
  saveOn(a, '1', '{"x":1}', 1000); await settle(a.cloud);
  await b.cloud.init(b.claude); await b.cloud.signIn('Mira', 'cat5'); await settle(b.cloud);
  assert.ok(b.cloud.slotMeta('1'));
  a.local.del(acctPrefix('mira') + '1'); a.local.del(acctPrefix('mira') + '1_meta'); a.cloud.deleted('1');
  await settle(a.cloud); await settle(b.cloud);
  assert.equal(b.cloud.slotMeta('1'), null);
  assert.equal(b.local.get(acctPrefix('mira') + '1'), null);
  assert.equal([...db.docs.keys()].filter((k) => k.startsWith('accounts/mira/parts/')).length, 0, 'its parts are gone');
});

test('the newer copy of a slot wins; a device that played offline uploads when it can', async () => {
  const db = new FakeDB(), a = device(db);
  await a.cloud.init(a.claude); await a.cloud.create('Mira', 'cat5'); await settle(a.cloud);
  saveOn(a, '1', '{"v":"old"}', 1000); await settle(a.cloud);
  // the same account on a device with a newer save of its own, made while it couldn't reach the store
  const b = device(db);
  b.local.set(REMEMBER, JSON.stringify({ key: 'mira', name: 'Mira', hash: db.docs.get('accounts/mira').hash }));
  b.local.set(acctPrefix('mira') + '1', '{"v":"new"}');
  b.local.set(acctPrefix('mira') + '1_meta', JSON.stringify({ name: 'Hero', real: 5000, ver: 'offline1' }));
  await b.cloud.init(b.claude); await settle(b.cloud);
  assert.equal(db.docs.get('accounts/mira/slots/1').ver, 'offline1', 'the newer save went up');
  await settle(a.cloud);
  assert.equal(a.local.get(acctPrefix('mira') + '1'), '{"v":"new"}', 'and came down to the other device');
});

test('a viewer who may only read the page cannot make an account, and their saves stay on the device', async () => {
  const db = new FakeDB(), owner = device(db);
  await owner.cloud.init(owner.claude); await owner.cloud.create('Mira', 'cat5'); await settle(owner.cloud);
  const viewer = device(db, { canWrite: false });
  await viewer.cloud.init(viewer.claude);
  await assert.rejects(viewer.cloud.create('Guest', 'pass1'), (e) => e.message === READ_ONLY);
  db.readOnly = true;
  const v2 = device(db); // the page didn't say: the refused write tells
  await v2.cloud.init(v2.claude);
  await assert.rejects(v2.cloud.create('Guest', 'pass1'), (e) => e.message === READ_ONLY);
  // signing in only reads, so it works; saving up is refused, and the save is still on the device
  await v2.cloud.signIn('Mira', 'cat5'); await settle(v2.cloud);
  saveOn(v2, '2', '{"local":1}'); await settle(v2.cloud);
  assert.equal(v2.cloud.status, 'readonly');
  assert.equal(v2.local.get(acctPrefix('mira') + '2'), '{"local":1}');
});

test('the game saves into the account and loads a save made on another device', async () => {
  const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
  const { World } = await import('../js/world/world.js');
  const db = new FakeDB();
  const ls = { get: (k) => localStorage.getItem(k), json: (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, set: (k, v) => localStorage.setItem(k, v), del: (k) => localStorage.removeItem(k) };
  const make = (cloud) => {
    const g = Object.create(Game.prototype);
    g.settings = { ...DEFAULT_SETTINGS }; g.world = new World({}); g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
    g.player = { body: { pos: { x: 0, y: 30, z: 0 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
    g.toasts = [];
    g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
    g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {} };
    g.scenes = { start: () => false, active: null, clearActors() {} };
    g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
    g.input = { clearMove() {} }; g.simAcc = 0; g.refreshPlayerModel = () => {};
    g.cloud = cloud;
    return g;
  };
  const pcCloud = new Cloud(ls);
  await pcCloud.init({ use: async (n) => (n === 'db' ? db : null) });
  await pcCloud.create('Mira', 'cat5'); await settle(pcCloud);
  const pc = make(pcCloud);
  pc.newGame({ name: 'Aldo', sex: 'm', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  assert.ok(localStorage.getItem(acctPrefix('mira') + 'auto'), 'the start autosave is in the account\'s slots on this device');
  assert.equal(localStorage.getItem('overlord_nw_save_auto'), null, 'not in the device\'s own');
  pc.S.coin = 4321;
  assert.ok(pc.save('1'));
  await settle(pcCloud);
  assert.ok(db.docs.get('accounts/mira/slots/1'), 'uploaded');
  // the phone: its own browser storage, signed in to the same account
  const phone = device(db);
  phone.cloud.download = async () => null; // it doesn't bring saves down by itself here: loading must fetch it
  await phone.cloud.init(phone.claude);
  await phone.cloud.signIn('Mira', 'cat5');
  for (let i = 0; i < 40 && !phone.cloud.remote['1']; i++) await new Promise((r) => setTimeout(r, 5));
  const pg = make(phone.cloud);
  // the phone's game reads its slots through the module's own storage; give it the phone's copy of the account
  pg.savePrefix = () => acctPrefix('mira') + 'phone_';
  assert.equal(pg.slotMeta('1')?.remote, true, 'newer online than on the phone');
  const x = await pg.exportSave('1');
  assert.equal(JSON.parse(x.text).data.coin, 4321, 'exported straight from the account');
  assert.ok(pg.load('1'));
  for (let i = 0; i < 200 && !pg.S; i++) await new Promise((r) => setTimeout(r, 10));
  assert.equal(pg.S?.coin, 4321, 'loaded the pc\'s save on the phone');
  assert.equal(pg.S.player.name, 'Aldo');
  pcCloud.signOut();
  assert.equal(pc.savePrefix(), 'overlord_nw_save_', 'signed out: the device\'s own saves again');
});

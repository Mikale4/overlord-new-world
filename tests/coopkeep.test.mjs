// The world keeps each member's character (game/coopkeep.js): a player who joined a friend's world on one device
// and comes back on another gets their character back instead of having to make a new one.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k),
  get length() { return store.size; }, key: (i) => [...store.keys()][i] ?? null,
};
let answer = true, asked = 0;
globalThis.window = { confirm: () => { asked++; return answer; } };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { Coop } = await import('../js/game/coop.js');
const CS = await import('../js/game/coopsync.js');
const K = await import('../js/game/coopkeep.js');
const { checkpoint, restoreCheckpoint } = await import('../js/game/worldsession.js');

const world = new World({});
function makeGame(prefix, name = 'Mihee') {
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
  g.savePrefix = () => prefix; // (each device its own storage)
  g.newGame({ name, sex: 'f', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  return g;
}
const HOST = 'a:wawa', ME = 'a:mihee';
const W = () => ({ id: 'w1abcd', name: 'Our world', founder: HOST, members: [{ key: HOST, name: 'Wawa' }, { key: ME, name: 'Mihee' }], code: 'ABCDE' });

// A host game with its world open, and a member's game connected to it.
function hostGame() {
  const h = makeGame('overlord_nw_host_', 'Wawa');
  h.S.coop = W();
  h.S.flags['carne.raided'] = 1;
  const C = h.coop = new Coop(h);
  C.me = () => ({ key: HOST, name: 'Wawa' });
  C.role = 'host'; C.meKey = HOST; C.meName = 'Wawa'; C.ready = true; C.conns = new Map();
  return h;
}
function memberGame(h, prefix) {
  const g = makeGame(prefix);
  g.S.coop = W();
  const C = g.coop = new Coop(g);
  C.me = () => ({ key: ME, name: 'Mihee' });
  const P = { ok: true, key: ME, name: 'Mihee', conn: {} };
  C.role = 'guest'; C.meKey = ME; C.meName = 'Mihee'; C.ready = true;
  C.conn = { send: (m) => h.coop.hostGot(P, m) };
  return g;
}
// What the host sends a member coming in (Coop.welcome).
const welcome = (h, key = ME) => ({ t: 'welcome', world: W(), time: h.S.t, scale: 20, share: CS.whole(h.S, h.S.edits || []), hostName: 'Wawa', kept: h.coop.keep.forWelcome(key) });
// A member's game coming in on a device: what it plays (entered) or whether it is sent to make a character.
function join(g, m) {
  const C = g.coop, out = { entered: null, created: false };
  C.role = 'guest'; C.ready = false; C.meKey = ME;
  C.ui = { create: () => { out.created = true; } };
  C.enter = (S) => { out.entered = S; };
  C.welcomed(m);
  return out;
}

test('packing a character and back', () => {
  const text = JSON.stringify({ a: 'Mihée ✓', n: [1, 2, 3], s: 'x'.repeat(100000) });
  const p = K.packKept(text);
  assert.ok(p.length < text.length / 10);
  assert.equal(K.unpackKept(p), text);
});

test('what the world keeps is the character, not the shared world', () => {
  const g = makeGame('overlord_nw_t1_');
  g.S.coop = W();
  g.S.coin = 321;
  g.S.flags['carne.raided'] = 1; g.S.flags['ainz.met'] = 1;
  g.S.npcs.enri = { id: 'enri', name: 'Enri', place: 'carne', aff: 40, met: true };
  g.S.coopKept = { [HOST]: { who: 'x', real: 1, data: 'AAAA' } };
  const S = K.ownPart(g.serialize());
  assert.equal(S.coin, 321);
  assert.equal(S.player.name, 'Mihee');
  assert.equal(S.flags['ainz.met'], 1, 'your own flags');
  assert.equal(S.flags['carne.raided'], undefined, 'the world\'s come from the host');
  assert.deepEqual(S.npcs.enri, { id: 'enri', aff: 40, met: true }, 'how Enri regards you, not where she is');
  assert.equal(S.edits, undefined);
  assert.equal(S.coopKept, undefined, 'never the other members\' characters');
});

test('the host keeps a member\'s character from their saves, the newest only, members only', () => {
  const h = hostGame(), pc = memberGame(h, 'overlord_nw_pc_');
  pc.S.coin = 777;
  assert.ok(pc.save('auto'));
  const r = h.S.coopKept?.[ME];
  assert.ok(r, 'kept');
  assert.equal(r.name, 'Mihee');
  assert.equal(K.openKept(r, W()).coin, 777);
  // (an older copy does not replace it)
  assert.equal(K.putKept(h.S, ME, { ...r, real: r.real - 1000, data: K.packKept('{}') }), false);
  assert.equal(h.S.coopKept[ME], r);
  // (nor does someone who is not a member get a place in it, or one too big)
  assert.equal(K.putKept(h.S, 'a:stranger', { ...r, real: r.real + 1 }), false);
  assert.equal(K.putKept(h.S, ME, { ...r, real: r.real + 1, data: 'A'.repeat(K.KEEP_MAX + 1) }), false);
  assert.ok(!h.S.coopKept['a:stranger']);
  // (the host's own save keeps it; its own copy of the host's character leaves the others' out)
  assert.ok(h.save('auto'));
  assert.ok(h.S.coopKept[HOST]);
  assert.equal(K.openKept(h.S.coopKept[HOST], W()).coopKept, undefined);
});

test('saves while playing go to the world at most every half minute, a save you ask for at once', () => {
  const h = hostGame(), pc = memberGame(h, 'overlord_nw_pc2_');
  assert.ok(pc.save('auto', true));
  const first = h.S.coopKept[ME].real;
  pc.S.coin = 5;
  const realNow = Date.now;
  try {
    Date.now = () => first + 1000;
    assert.ok(pc.save('auto', true));
    assert.equal(h.S.coopKept[ME].real, first, 'a quiet save soon after is not sent');
    assert.ok(pc.save('auto'));
    assert.equal(h.S.coopKept[ME].real, first + 1000, 'a save you asked for is');
    assert.equal(K.openKept(h.S.coopKept[ME], W()).coin, 5);
  } finally { Date.now = realNow; }
});

test('on another device with no copy, joining brings the character back instead of making a new one', () => {
  const h = hostGame(), pc = memberGame(h, 'overlord_nw_pc3_');
  pc.S.coin = 888; pc.S.player.xp = 1234;
  assert.ok(pc.save('auto'));
  const phone = makeGame('overlord_nw_phone3_');
  phone.coop = new Coop(phone);
  phone.coop.me = () => ({ key: ME, name: 'Mihee' });
  const was = asked;
  const got = join(phone, welcome(h));
  assert.equal(got.created, false, 'not sent to make a character');
  assert.equal(got.entered?.coin, 888);
  assert.equal(got.entered.player.xp, 1234);
  assert.equal(asked, was, 'nothing to ask');
  // (nothing kept for you yet: you make a character, as before)
  const none = join(phone, { ...welcome(h), kept: null });
  assert.equal(none.created, true);
});

test('the real join lays the host\'s world over the kept character', () => {
  const h = hostGame(), pc = memberGame(h, 'overlord_nw_pc4_');
  pc.S.coin = 999; pc.S.flags['ainz.met'] = 1;
  assert.ok(pc.save('auto'));
  h.S.flags['hollin.saved'] = 1;
  const phone = makeGame('overlord_nw_phone4_');
  const C = phone.coop = new Coop(phone);
  C.me = () => ({ key: ME, name: 'Mihee' });
  C.role = 'guest'; C.meKey = ME; C.conn = { send() {} };
  C.welcomed(welcome(h));
  assert.equal(phone.S.coin, 999);
  assert.equal(phone.S.flags['ainz.met'], 1);
  assert.equal(phone.S.flags['hollin.saved'], 1, 'the world as the host has it');
  assert.equal(phone.S.t, h.S.t);
  assert.equal(C.ready, true);
  assert.ok(localStorage.getItem('overlord_nw_phone4_coop_' + W().id), 'and the phone has its own copy now');
});

test('a newer copy of the same character from another device wins over this device\'s older one', () => {
  const h = hostGame(), pc = memberGame(h, 'overlord_nw_pc5_');
  pc.S.coin = 10;
  assert.ok(pc.save('auto'));
  // (the phone plays the same character, saved later)
  const phone = makeGame('overlord_nw_phone5_');
  phone.S = JSON.parse(pc.serialize()); phone.coop = new Coop(phone); phone.coop.me = () => ({ key: ME, name: 'Mihee' });
  const realNow = Date.now;
  try {
    Date.now = () => realNow() + 60000;
    phone.S.coin = 20;
    phone.coop.role = 'guest'; phone.coop.ready = true; phone.coop.conn = { send: (m) => h.coop.hostGot({ ok: true, key: ME }, m) };
    assert.ok(phone.save('auto'));
  } finally { Date.now = realNow; }
  assert.equal(K.openKept(h.S.coopKept[ME], W()).coin, 20);
  // back on the PC, whose own copy is older
  const was = asked;
  const got = join(pc, welcome(h));
  assert.equal(got.entered?.coin, 20, 'the newer one');
  assert.equal(asked, was);
  // the PC's own copy newer: it stays
  const h2 = hostGame();
  h2.S.coopKept = { [ME]: { ...h.S.coopKept[ME], real: 1 } };
  assert.equal(join(pc, welcome(h2)).entered?.coin, 10);
});

test('a different character on this device: you choose which to play', () => {
  const h = hostGame(), pc = memberGame(h, 'overlord_nw_pc6_');
  pc.S.coin = 4321; pc.S.player.name = 'Real One';
  assert.ok(pc.save('auto'));
  // (the phone, before the fix, made a new character in the same world)
  const phone = memberGame(hostGame(), 'overlord_nw_phone6_');
  phone.S.created = pc.S.created + 5; phone.S.player.name = 'New One'; phone.S.coin = 1;
  assert.ok(phone.save('auto', true));
  // (the PC played it after this phone last saved the world)
  localStorage.setItem('overlord_nw_phone6_coop_' + W().id + '_meta', JSON.stringify({ real: h.S.coopKept[ME].real - 60000 }));
  let was = asked;
  answer = true;
  assert.equal(join(phone, welcome(h)).entered?.coin, 4321, 'OK: the kept one');
  assert.equal(asked, was + 1);
  answer = false;
  assert.equal(join(phone, welcome(h)).entered?.coin, 1, 'Cancel: this device\'s');
  answer = true;
});

test('a character chosen to bring when you already have one in the world: asked, and OK brings it', () => {
  const h = hostGame(), pc = memberGame(h, 'overlord_nw_pc9_');
  pc.S.coin = 777;
  assert.ok(pc.save('auto'));
  const phone = makeGame('overlord_nw_phone9_');
  phone.coop = new Coop(phone);
  phone.coop.me = () => ({ key: ME, name: 'Mihee' });
  const go = (bring) => {
    const C = phone.coop, out = { entered: null, created: false };
    C.role = 'guest'; C.ready = false; C.meKey = ME;
    C.ui = { visitor: { name: 'Aisha', lvl: 41 }, create: () => { out.created = true; } };
    if (!bring) delete C.ui.visitor;
    C.enter = (S) => { out.entered = S; };
    C.welcomed(welcome(h));
    return out;
  };
  let was = asked;
  answer = true;
  const brought = go(true);
  assert.equal(brought.created, true, 'OK: the chosen character comes in instead');
  assert.equal(brought.entered, null);
  assert.equal(asked, was + 1);
  answer = false;
  const kept = go(true);
  assert.equal(kept.entered?.coin, 777, 'Cancel: the one already in the world');
  assert.equal(kept.created, false);
  answer = true;
  // (nothing chosen to bring: back as before, nothing asked)
  was = asked;
  assert.equal(go(false).entered?.coin, 777);
  assert.equal(asked, was);
});

test('joining by code with "Make a new one" (or another character) chosen: an old copy here never stands in for the newer one the world keeps', () => {
  const h = hostGame(), pc = memberGame(h, 'overlord_nw_pc9b_');
  pc.S.coin = 111;
  assert.ok(pc.save('auto'));
  // (another device joins, and plays on after this one last saved)
  const other = { ...JSON.parse(pc.serialize()), coin: 9999 }, r = K.record(JSON.stringify(other));
  r.real = Date.now() + 60000;
  assert.ok(K.putKept(h.S, ME, r));
  const go = (ui) => {
    const C = pc.coop, out = { entered: null, created: false, sent: [] };
    C.role = 'guest'; C.ready = false; C.meKey = ME;
    C.ui = { ...ui, create: () => { out.created = true; } };
    C.conn = { send: (m) => { out.sent.push(m); return true; } };
    C.enter = (S) => { out.entered = S; };
    C.welcomed(welcome(h));
    return out;
  };
  for (const ui of [{ fresh: true }, { visitor: { name: 'Aisha', lvl: 41 } }]) {
    answer = false;
    assert.equal(go(ui).entered?.coin, 9999, 'Cancel: the one you have, as you last played it');
    answer = true;
    const made = go(ui);
    assert.equal(made.created, true, 'OK: the new one');
    for (const m of made.sent) if (m.t === 'keep') K.putKept(h.S, ME, m.r);
    const now = K.keptAll(h.S.coopKept[ME]).find((c) => c.who === K.whoOf(pc.S));
    assert.equal(K.openKept(now, W()).coin, 9999, 'and the world still keeps the newer one, not the old copy from here');
  }
});

test('a kept character of another world, or of a world of the same name by someone else, is not used', () => {
  const h = hostGame(), pc = memberGame(h, 'overlord_nw_pc7_');
  assert.ok(pc.save('auto'));
  const r = h.S.coopKept[ME];
  assert.equal(K.openKept(r, { ...W(), id: 'other1' }), null);
  assert.equal(K.openKept(r, { ...W(), founder: 'a:someone' }), null);
  assert.equal(K.openKept({ ...r, data: 'not packed' }, W()), null);
});

test('a shared world\'s checkpoints carry the kept characters to whoever hosts next', () => {
  const h = hostGame(), pc = memberGame(h, 'overlord_nw_pc8_');
  pc.S.coin = 555;
  assert.ok(pc.save('auto'));
  assert.ok(h.save('auto'));
  h.S.coopKept['a:gone'] = { ...h.S.coopKept[ME] }; // (someone no longer a member)
  const data = checkpoint(h.S);
  assert.ok(data.chars?.[ME] && data.chars[HOST]);
  assert.ok(!data.chars['a:gone']);
  // the PC claims the world next: it has the host's kept character, and its own
  const next = makeGame('overlord_nw_pc8b_');
  next.S.coop = W();
  restoreCheckpoint(next.S, JSON.parse(JSON.stringify(data)));
  assert.equal(K.openKept(next.S.coopKept[ME], W()).coin, 555);
  assert.ok(next.S.coopKept[HOST]);
  // (a world with nothing kept checkpoints as it did)
  const bare = hostGame();
  assert.equal('chars' in checkpoint(bare.S), false);
});

// Play on a device that has its own save of a shared world, with nobody hosting it: the world is resumed from its
// last checkpoint (ui/coopui.js resumeSharedWorld). Before, that always played this device's own character, so the
// owner's phone kept loading a level 1 "Mihe" made there in a friend's world, never the level 75 Aisha the world
// kept from the PC.
const { installCoopUI } = await import('../js/ui/coopui.js');
function resumeOn(device, snapshot, want = null) {
  class FakeUI {}
  installCoopUI(FakeUI);
  const ui = Object.create(FakeUI.prototype), out = { played: null, session: null, toasts: [], back: null };
  ui.g = device; ui.modal = null;
  ui.open = () => (ui.modal = { querySelector: () => null });
  ui.bind = () => {}; ui.close = () => { ui.modal = null; }; ui.setScreen = () => {};
  ui.toast = (t) => out.toasts.push(t);
  ui.openCoop = (why) => { out.back = why || ''; };
  ui.coopHost = (_, session) => { out.session = session; };
  device.loadState = (S) => { out.played = S; };
  const sent = [];
  device.cloud = { account: { name: 'Mihee' }, backend: { kind: 'relay', req: async (_m, _p, cmd) => { sent.push(cmd.op); return cmd.op === 'claim' ? { lease: 'L1', rev: 4, snapshot: JSON.parse(JSON.stringify(snapshot)) } : { rev: 5 }; } } };
  out.sent = sent;
  return ui.resumeSharedWorld(W().id, false, Date.now() + 65000, want).then(() => out);
}
function sharedDevice(prefix, name, coin, made) {
  const g = makeGame(prefix, name);
  g.S.coop = { ...W(), persistent: true };
  if (made) g.S.created = made;
  g.S.coin = coin;
  const C = g.coop = new Coop(g);
  C.me = () => ({ key: ME, name: 'Mihee' });
  assert.ok(g.save(g.coopSlot(), true));
  return g;
}

test('resuming a shared world from its checkpoint offers the character the world kept from your other device', async () => {
  // the PC played Aisha in the friend's world; its checkpoint keeps her
  const h = hostGame(), pc = memberGame(h, 'overlord_nw_pc9_');
  pc.S.player.name = 'Aisha'; pc.S.coin = 7500;
  assert.ok(pc.save('auto'));
  const data = checkpoint(h.S);
  assert.ok(data.chars?.[ME]);
  // the phone has its own save of the same world, with another character made there
  const phone = sharedDevice('overlord_nw_phone9_', 'Mihe', 3, pc.S.created + 99);
  const older = (prefix) => localStorage.setItem(prefix + 'coop_' + W().id + '_meta', JSON.stringify({ real: data.chars[ME].real - 60000 }));
  older('overlord_nw_phone9_');
  let was = asked;
  answer = true;
  let r = await resumeOn(phone, data);
  assert.equal(asked, was + 1, 'asked which to play');
  assert.equal(r.played?.player.name, 'Aisha', 'OK: the character the world kept');
  assert.equal(r.played.coin, 7500);
  assert.equal(r.played.flags['carne.raided'], 1, 'with the world as its checkpoint has it');
  assert.equal(r.played.coop.persistent, true);
  assert.ok(r.session, 'and hosted from here');
  assert.ok(r.toasts.some((t) => /Aisha is back/.test(t)));
  // Cancel: this device's own
  answer = false;
  const phone2 = sharedDevice('overlord_nw_phone9b_', 'Mihe', 3, pc.S.created + 99);
  older('overlord_nw_phone9b_');
  r = await resumeOn(phone2, data);
  assert.equal(r.played?.player.name, 'Mihe');
  answer = true;
});

test('resuming: the same character, newer in the world, is played without asking; older is not', async () => {
  const h = hostGame(), pc = memberGame(h, 'overlord_nw_pc10_');
  pc.S.player.name = 'Aisha'; pc.S.coin = 900;
  assert.ok(pc.save('auto'));
  const data = checkpoint(h.S);
  // a phone save of the same character from before (older than what the world kept)
  const phone = sharedDevice('overlord_nw_phone10_', 'Aisha', 100, pc.S.created);
  localStorage.setItem('overlord_nw_phone10_coop_' + W().id + '_meta', JSON.stringify({ real: data.chars[ME].real - 60000 }));
  const was = asked;
  let r = await resumeOn(phone, data);
  assert.equal(asked, was, 'not asked');
  assert.equal(r.played.coin, 900, 'the newer one, from the world');
  // the phone's own is the newer: kept as it is
  localStorage.setItem('overlord_nw_phone10_coop_' + W().id + '_meta', JSON.stringify({ real: data.chars[ME].real + 60000 }));
  r = await resumeOn(phone, data);
  assert.equal(r.played.coin, 100);
  // nothing kept for you: this device's own, as before
  const bare = checkpoint(hostGame().S);
  r = await resumeOn(sharedDevice('overlord_nw_phone10c_', 'Mihe', 5), bare);
  assert.equal(r.played.coin, 5);
});

// A world keeps every character of yours (up to four), not only the last one played: the owner's phone played Mihe
// in a friend's world after the PC played Aisha there, and the world kept only Mihe, so no other device could get
// Aisha back.
test('two characters of yours in one world: the world keeps both, whichever device played last', () => {
  const h = hostGame(), pc = memberGame(h, 'overlord_nw_pc11_');
  pc.S.player.name = 'Aisha'; pc.S.coin = 7500;
  assert.ok(pc.save('auto'));
  const phone = memberGame(h, 'overlord_nw_phone11_');
  phone.S.created = pc.S.created + 7; phone.S.player.name = 'Mihe';
  const realNow = Date.now;
  try { Date.now = () => realNow() + 60000; assert.ok(phone.save('auto')); } finally { Date.now = realNow; }
  const all = K.keptAll(h.S.coopKept[ME]);
  assert.deepEqual(all.map((c) => c.name), ['Mihe', 'Aisha'], 'both, the last played first');
  assert.equal(K.openKept(h.S.coopKept[ME], W()).player.name, 'Mihe');
  // (the PC saving Aisha again: she is the last played, Mihe still kept)
  try { Date.now = () => realNow() + 120000; pc.S.coin = 7600; assert.ok(pc.save('auto')); } finally { Date.now = realNow; }
  assert.deepEqual(K.keptAll(h.S.coopKept[ME]).map((c) => c.name), ['Aisha', 'Mihe']);
  // the checkpoint carries both, and a next host has both
  const data = checkpoint(h.S);
  const next = makeGame('overlord_nw_pc11b_'); next.S.coop = W();
  restoreCheckpoint(next.S, JSON.parse(JSON.stringify(data)));
  assert.deepEqual(K.keptAll(next.S.coopKept[ME]).map((c) => [c.name, c.real]), K.keptAll(h.S.coopKept[ME]).map((c) => [c.name, c.real]));
  // (a host whose save has only one of them, given the other: both, nothing dropped)
  const old = hostGame(); old.S.coopKept = { [ME]: K.keptAll(h.S.coopKept[ME])[1] };
  K.mergeKept(old.S, data.chars);
  assert.equal(K.keptAll(old.S.coopKept[ME]).length, 2);
});

test('at most four characters a player in one world; the oldest goes first', () => {
  const h = hostGame();
  const base = { real: 1000, lvl: 1, day: 1, data: K.packKept('{}') };
  for (let i = 0; i < 6; i++) K.putKept(h.S, ME, { ...base, who: 'c' + i, name: 'N' + i, real: 1000 + i });
  const all = K.keptAll(h.S.coopKept[ME]);
  assert.deepEqual(all.map((c) => c.name), ['N5', 'N4', 'N3', 'N2']);
  assert.equal(all.length, 1 + K.ALTS_MAX);
  // (nothing newer: nothing changes, the same object stays)
  const r = h.S.coopKept[ME];
  assert.equal(K.putKept(h.S, ME, { ...base, who: 'c2', name: 'N2', real: 999 }), false);
  assert.equal(h.S.coopKept[ME], r);
  // a record that came in with junk alts: cleaned
  const clean = K.cleanRecord({ ...base, who: 'a', name: 'A', alts: [null, { who: 'a', real: 5, data: 'x' }, { ...base, who: 'b', name: 'B' }, 'x'] });
  assert.deepEqual(clean.alts.map((c) => c.who), ['b']);
});

test('a checkpoint leaves out other characters before anyone\'s last-played one', () => {
  const h = hostGame();
  const big = 'A'.repeat(K.KEEP_MAX - 10), r = (who, name, real, data = big) => ({ who, name, real, lvl: 1, day: 1, data });
  K.putKept(h.S, HOST, r('h1', 'Wawa', 100)); // (the oldest of all, and still in)
  for (const [who, name, real] of [['m1', 'Aisha', 5000], ['m2', 'Big1', 4000], ['m3', 'Big2', 3000], ['m4', 'Big3', 2000]]) K.putKept(h.S, ME, r(who, name, real));
  const out = K.keptOf(h.S);
  assert.equal(out[HOST].name, 'Wawa');
  assert.equal(out[ME].name, 'Aisha');
  assert.deepEqual(out[ME].alts.map((c) => c.name), ['Big1', 'Big2'], 'the one that does not fit is left out');
  assert.ok(JSON.stringify(out).length < K.CHARS_MAX + 10000);
  // (a small one still fits)
  K.putKept(h.S, ME, r('m5', 'Mihe', 4500, 'B'.repeat(50)));
  assert.deepEqual(K.keptOf(h.S)[ME].alts.map((c) => c.name), ['Mihe', 'Big1', 'Big2']);
});

test('resuming: another character older than this device\'s last save, already seen here, is not asked about; Play as picks it, the world keeps both', async () => {
  const h = hostGame(), pc = memberGame(h, 'overlord_nw_pc12_');
  pc.S.player.name = 'Aisha'; pc.S.coin = 7500;
  assert.ok(pc.save('auto'));
  const data = checkpoint(h.S);
  const aisha = data.chars[ME].who;
  // the phone played Mihe after that, and its save knows the world keeps Aisha
  const phone = sharedDevice('overlord_nw_phone12_', 'Mihe', 3, pc.S.created + 99);
  K.putKept(phone.S, ME, data.chars[ME]); assert.ok(phone.save(phone.coopSlot(), true));
  localStorage.setItem('overlord_nw_phone12_coop_' + W().id + '_meta', JSON.stringify({ real: data.chars[ME].real + 60000 }));
  let was = asked;
  let r = await resumeOn(phone, data);
  assert.equal(asked, was, 'not asked: the phone has seen her and played since');
  assert.equal(r.played.player.name, 'Mihe');
  // the Online card shows her, from what this device saw of the world
  assert.deepEqual(K.othersKept(r.played, ME).map((c) => c.name), ['Aisha']);
  // Play as Aisha: no question, Aisha comes in, Mihe stays in the world
  was = asked;
  r = await resumeOn(phone, data, aisha);
  assert.equal(asked, was);
  assert.equal(r.played.player.name, 'Aisha');
  assert.equal(r.played.coin, 7500);
  assert.equal(r.played.flags['carne.raided'], 1);
  const names = K.keptAll(r.played.coopKept[ME]).map((c) => c.name).sort();
  assert.deepEqual(names, ['Aisha', 'Mihe'], 'the world keeps the phone\'s Mihe too');
  const mihe = K.keptAll(r.played.coopKept[ME]).find((c) => c.name === 'Mihe');
  assert.equal(K.openKept(mihe, W()).coin, 3, 'Mihe as the phone had her');
  assert.ok(mihe.real <= data.chars[ME].real + 60000, 'kept as of the phone\'s last save, not as new');
  assert.equal(K.keptOf(r.played)[ME].alts?.length, 1, 'and the next checkpoint carries both');
  // a Play as for a character the world no longer keeps: you are told, and choose as Play does (this phone never
  // saw Aisha: asked; Cancel: its own)
  answer = false;
  r = await resumeOn(sharedDevice('overlord_nw_phone12b_', 'Mihe', 4, pc.S.created + 99), data, 'c-gone');
  answer = true;
  assert.equal(r.played.player.name, 'Mihe');
  assert.ok(r.toasts.some((t) => /no longer kept/.test(t)));
});

test('joining a host with Play as: that character; the one this device had goes to the world', () => {
  const h = hostGame(), pc = memberGame(h, 'overlord_nw_pc13_');
  pc.S.player.name = 'Aisha'; pc.S.coin = 7500;
  assert.ok(pc.save('auto'));
  const aisha = h.S.coopKept[ME].who;
  const phone = memberGame(h, 'overlord_nw_phone13_');
  phone.S.created = pc.S.created + 3; phone.S.player.name = 'Mihe'; phone.S.coin = 9;
  const realNow = Date.now;
  try { Date.now = () => realNow() + 60000; assert.ok(phone.save('auto', true)); } finally { Date.now = realNow; }
  h.S.coopKept[ME] = K.keptAll(h.S.coopKept[ME]).find((c) => c.name === 'Aisha'); // (as if the host never got Mihe)
  const C = phone.coop, out = { entered: null };
  C.role = 'guest'; C.ready = false; C.meKey = ME;
  C.ui = { want: aisha, create: () => {} };
  C.enter = (S) => { out.entered = S; };
  const was = asked;
  C.welcomed(welcome(h));
  assert.equal(asked, was);
  assert.equal(out.entered?.player.name, 'Aisha');
  assert.equal(C.ui.want, null, 'used once');
  assert.deepEqual(K.keptAll(h.S.coopKept[ME]).map((c) => c.name).sort(), ['Aisha', 'Mihe'], 'the host keeps Mihe');
});

test('a device with no save of the world and several characters kept: you pick', async () => {
  const h = hostGame(), pc = memberGame(h, 'overlord_nw_pc14_');
  pc.S.player.name = 'Aisha'; pc.S.coin = 7500;
  assert.ok(pc.save('auto'));
  const phone = memberGame(h, 'overlord_nw_phone14_');
  phone.S.created = pc.S.created + 3; phone.S.player.name = 'Mihe';
  const realNow = Date.now;
  try { Date.now = () => realNow() + 60000; assert.ok(phone.save('auto')); } finally { Date.now = realNow; }
  const kept = h.S.coopKept[ME];
  let was = asked;
  answer = true;
  assert.equal(K.chooseKept(null, kept, W(), 0, (t) => window.confirm(t)).S.player.name, 'Mihe', 'OK: the last played');
  assert.equal(asked, was + 1);
  answer = false;
  assert.equal(K.chooseKept(null, kept, W(), 0, (t) => window.confirm(t)).S.player.name, 'Aisha', 'Cancel: the other');
  answer = true;
  // one kept: no question
  was = asked;
  assert.equal(K.chooseKept(null, K.keptAll(kept)[1], W(), 0, (t) => window.confirm(t)).S.player.name, 'Aisha');
  assert.equal(asked, was);
});

// The owner's report after the update: the PC chose Mihe and so left Aisha in the world, kept as of her last save
// there, older than the phone's last save. The phone was never offered her (not newer), and its card did not list
// her (its save had never seen her).
test('a character this device has never seen the world keep is asked about, however old', async () => {
  const h = hostGame(), pc = memberGame(h, 'overlord_nw_pc15_');
  pc.S.player.name = 'Aisha'; pc.S.coin = 7500;
  assert.ok(pc.save('auto'));
  const data = checkpoint(h.S);
  const phone = sharedDevice('overlord_nw_phone15_', 'Mihe', 3, pc.S.created + 99);
  localStorage.setItem('overlord_nw_phone15_coop_' + W().id + '_meta', JSON.stringify({ real: data.chars[ME].real + 600000 }));
  let was = asked;
  answer = false;
  let r = await resumeOn(phone, data);
  assert.equal(asked, was + 1, 'asked about Aisha');
  assert.equal(r.played.player.name, 'Mihe', 'Cancel: Mihe');
  // the phone's save now knows her: listed on its card, and not asked again
  assert.deepEqual(K.othersKept(r.played, ME).map((c) => c.name), ['Aisha']);
  phone.S = r.played; assert.ok(phone.save(phone.coopSlot(), true));
  was = asked;
  r = await resumeOn(phone, data);
  assert.equal(asked, was, 'asked once');
  answer = true;
  // OK on a phone that never saw her: Aisha
  const phone2 = sharedDevice('overlord_nw_phone15b_', 'Mihe', 3, pc.S.created + 99);
  localStorage.setItem('overlord_nw_phone15b_coop_' + W().id + '_meta', JSON.stringify({ real: data.chars[ME].real + 600000 }));
  r = await resumeOn(phone2, data);
  assert.equal(r.played.player.name, 'Aisha');
  assert.deepEqual(K.keptAll(r.played.coopKept[ME]).map((c) => c.name).sort(), ['Aisha', 'Mihe']);
});

test('joining a host: your characters it keeps go into your save of the world, so you are asked about one once', () => {
  const h = hostGame(), pc = memberGame(h, 'overlord_nw_pc16_');
  pc.S.player.name = 'Aisha';
  assert.ok(pc.save('auto'));
  const phone = memberGame(hostGame(), 'overlord_nw_phone16_');
  phone.S.created = pc.S.created + 5; phone.S.player.name = 'Mihe';
  assert.ok(phone.save('auto', true));
  localStorage.setItem('overlord_nw_phone16_coop_' + W().id + '_meta', JSON.stringify({ real: h.S.coopKept[ME].real + 600000 }));
  let was = asked;
  answer = false;
  const first = join(phone, welcome(h));
  assert.equal(asked, was + 1);
  assert.equal(first.entered.player.name, 'Mihe');
  assert.deepEqual(K.othersKept(first.entered, ME).map((c) => c.name), ['Aisha']);
  phone.S = first.entered; assert.ok(phone.save('auto', true));
  localStorage.setItem('overlord_nw_phone16_coop_' + W().id + '_meta', JSON.stringify({ real: h.S.coopKept[ME].real + 600000 }));
  was = asked;
  join(phone, welcome(h));
  assert.equal(asked, was, 'not again');
  answer = true;
});

// Online, Manage, Delete: a character deleted from a world is noted in it (coopGone), so an old copy of it on
// another device can't put it back; only a save of it newer than the deletion (played again) is kept again.
test('a deleted character stays deleted: old copies refused, a newer one kept, the note carried by checkpoints', () => {
  const h = hostGame();
  const a = makeGame('overlord_nw_gone_a_'); a.S.coop = W(); a.S.player.name = 'Aisha';
  const b = makeGame('overlord_nw_gone_b_'); b.S.coop = W(); b.S.created = a.S.created + 3; b.S.player.name = 'Mihe';
  const ra = K.record(a.serialize()), rb = K.record(b.serialize());
  rb.real = ra.real + 10;
  assert.ok(K.putKept(h.S, ME, ra)); assert.ok(K.putKept(h.S, ME, rb));
  assert.equal(K.keptAll(h.S.coopKept[ME]).length, 2);
  const at = ra.real + 20;
  assert.ok(K.mergeGone(h.S, { [ME]: { [ra.who]: at }, 'a:zed': { x: 5 }, [HOST]: { bad: 'x' } }));
  assert.deepEqual(K.keptAll(h.S.coopKept[ME]).map((c) => c.name), ['Mihe'], 'taken out of what the world keeps');
  assert.deepEqual(Object.keys(h.S.coopGone), [ME], 'members only, numbers only');
  assert.equal(K.putKept(h.S, ME, ra), false, 'an old copy is refused');
  assert.equal(K.putKept(h.S, ME, { ...ra, real: at }), false, 'saved as it was deleted: still refused');
  // carried by a checkpoint to the next host, which drops its own old copy
  const data = checkpoint(h.S, h.S.edits || []);
  assert.deepEqual(data.gone, { [ME]: { [ra.who]: at } });
  const next = makeGame('overlord_nw_gone_n_', 'Wawa');
  next.S.coop = W();
  K.putKept(next.S, ME, ra);
  restoreCheckpoint(next.S, data);
  assert.deepEqual(K.keptAll(next.S.coopKept[ME]).map((c) => c.name), ['Mihe']);
  assert.ok(!checkpoint(next.S, []).chars[ME].alts, 'and its checkpoint does not bring her back');
  // a later deletion note never moves back in time
  K.mergeGone(next.S, { [ME]: { [ra.who]: at - 100 } });
  assert.equal(next.S.coopGone[ME][ra.who], at);
  // played again after the deletion: kept again
  assert.ok(K.putKept(next.S, ME, { ...ra, real: at + 1 }));
  assert.equal(K.keptAll(next.S.coopKept[ME]).length, 2);
  // no deletions: nothing in the checkpoint
  assert.equal(checkpoint(hostGame().S, []).gone, undefined);
});

test('joining a host: characters deleted from the world come out of your save of it, and are not offered', () => {
  const h = hostGame(), pc = memberGame(h, 'overlord_nw_pc_g_');
  pc.S.player.name = 'Aisha';
  assert.ok(pc.save('auto'));
  const aisha = K.whoOf(pc.S);
  const phone = memberGame(hostGame(), 'overlord_nw_phone_g_');
  phone.S.created = pc.S.created + 5; phone.S.player.name = 'Mihe';
  K.putKept(phone.S, ME, h.S.coopKept[ME]); // (the phone saw the world keep her)
  assert.ok(phone.save('auto', true));
  K.mergeGone(h.S, { [ME]: { [aisha]: Date.now() } }); // (deleted on the PC)
  assert.ok(!h.S.coopKept?.[ME]);
  const was = asked;
  const r = join(phone, { ...welcome(h), gone: K.goneOf(h.S) });
  assert.equal(asked, was, 'not offered');
  assert.equal(r.entered.player.name, 'Mihe');
  assert.deepEqual(K.othersKept(r.entered, ME), [], 'and not listed');
  assert.ok(r.entered.coopGone[ME][aisha]);
});

// The Online screen's portraits (render/faces.js): a kept character carries what it looks like (face), so a device
// can draw it without opening its save; one kept before faces were is read out of its save.
test('a kept character carries its face; junk is cleaned; an old record\'s face is read from its save', () => {
  const g = makeGame('overlord_nw_face_');
  g.S.coop = W(); g.S.player.race = 'ghost'; g.S.player.sex = 'f'; g.S.player.look = { ...g.S.player.look, hair: 3 };
  const r = K.record(g.serialize());
  assert.equal(r.face.race, 'ghost');
  assert.equal(r.face.sex, 'f');
  assert.equal(r.face.look.hair, 3);
  assert.equal(r.face.id, g.S.player.id);
  assert.ok(r.face.eq.main, 'the weapon that shows');
  assert.ok(JSON.stringify(r.face).length < 2500, 'small');
  const h = hostGame();
  assert.ok(K.putKept(h.S, ME, r));
  assert.deepEqual(K.keptAll(checkpoint(h.S, []).chars[ME])[0].face, r.face, 'carried by checkpoints');
  assert.equal(K.cleanFace({ race: 'x'.repeat(50) }), null);
  assert.equal(K.cleanFace('nope'), null);
  assert.deepEqual(K.cleanFace({ race: 'elf', sex: 'q', look: { big: 'x'.repeat(3000) }, eq: { main: 5, body: 'robe' }, evil: 1 }), { race: 'elf', sex: 'm', eq: { body: 'robe' } });
  const { face, ...old } = r;
  assert.deepEqual(K.keptFace(old), face, 'from the save, for a record from before faces');
  assert.equal(K.keptFace({ who: 'x', real: 1, data: K.packKept('{}') }), null);
});

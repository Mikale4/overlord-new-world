// Co-op worlds (game/coopsync.js): what players share of a world, and how it is kept the same in every game.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CS from '../js/game/coopsync.js';

const P = (...a) => a.join(CS.SEP);
const world = () => ({
  t: 100000, player: { name: 'Mine' }, inv: [{ id: 'potion', n: 2 }], coin: 50,
  npcs: {
    enri: { id: 'enri', name: 'Enri', alive: true, place: 'carne', aff: 40, met: true, mem: [{ day: 1, text: 'Talked' }] },
    brain: { id: 'brain', name: 'Brain', alive: true, place: 'hideout', aff: -10, met: false, mem: [] },
  },
  flags: { 'carne.raided': 1, 'ainz.met': 1, 'shop.er_stall': 2, 'brain.spar_won': 1 },
  chests: { '1,2,3': { items: [{ id: 'gold', n: 1 }], coin: 5 } },
  board: [{ id: 'q1' }], rumors: [{ id: 'r1' }], arcsDone: { arrival: 1 },
  edits: [[123, 0], [456, 7], ['regrow', [{ t: 5, cells: [123, 4] }]]],
});

test('a player\'s own things are not part of what is shared', () => {
  const idx = CS.index(world());
  const keys = [...idx.keys()];
  assert.ok(keys.includes(P('npcs', 'enri', 'place')));
  assert.ok(!keys.some((k) => /(aff|met|mem)$/.test(k)), 'how a person regards you stays yours');
  assert.ok(keys.includes(P('flags', 'carne.raided')));
  for (const own of ['ainz.met', 'shop.er_stall', 'brain.spar_won']) assert.ok(!keys.includes(P('flags', own)), own);
  assert.ok(!keys.some((k) => /^(player|inv|coin)/.test(k)));
  assert.ok(keys.includes(P('edit', 123)) && keys.includes('regrow'));
});

test('only what changed travels, and it lands the same on the other side', () => {
  const host = world(), guest = world();
  guest.npcs.enri.aff = 90; // the guest's own standing with Enri
  const base = CS.index(host);
  host.npcs.brain.alive = false; host.npcs.brain.place = 'nowhere';
  host.flags['hollin.saved'] = 1; delete host.flags['carne.raided'];
  host.chests['1,2,3'].items = [];
  host.npcs.newman = { id: 'newman', name: 'New Man', alive: true, place: 'erantel', aff: 77 };
  host.edits = [[123, 0], [456, 9], [789, 2]];
  const d = CS.diff(base, CS.index(host));
  assert.ok(d && Object.keys(d.set).length < 15, 'a handful of pieces, not the world');
  const edits = new Map(guest.edits.filter((e) => e[0] !== 'regrow'));
  let regrow = 'untouched';
  const got = CS.apply(guest, d, { edit: (gi, b) => (b == null ? edits.delete(gi) : edits.set(gi, b)), regrow: (l) => { regrow = l; } });
  assert.equal(guest.npcs.brain.alive, false);
  assert.equal(guest.npcs.brain.place, 'nowhere');
  assert.equal(guest.flags['hollin.saved'], 1);
  assert.equal(guest.flags['carne.raided'], undefined);
  assert.deepEqual(guest.chests['1,2,3'].items, []);
  assert.equal(guest.npcs.newman.name, 'New Man');
  assert.equal(guest.npcs.newman.aff, 0, 'someone new to you has no opinion of you yet');
  assert.equal(guest.npcs.enri.aff, 90, 'your standing with Enri is yours');
  assert.equal(edits.get(456), 9); assert.equal(edits.get(789), 2);
  assert.deepEqual(regrow, [], 'the trees growing back went with it');
  assert.ok(got.npcs.has('brain') && got.flags);
  assert.equal(guest.coin, 50); assert.equal(guest.player.name, 'Mine');
});

test('a piece taken in is not sent back', () => {
  const host = world(), guest = world();
  const gbase = CS.index(guest), hbase = CS.index(host);
  host.flags['tob.scar'] = 1;
  const d = CS.diff(hbase, CS.index(host));
  CS.apply(guest, d, {});
  CS.patch(gbase, d);
  assert.equal(CS.diff(gbase, CS.index(guest)), null);
});

test('a whole world taken in place of another: what it lacks goes, what is yours stays', () => {
  const host = world(), guest = world();
  delete host.npcs.brain;
  host.npcs.enri.place = 'erantel';
  delete host.npcs.enri.place2;
  guest.npcs.enri.place2 = 'stale';
  guest.flags['old.story'] = 1;
  guest.chests['9,9,9'] = { items: [] };
  CS.applyWhole(guest, CS.whole(host, host.edits));
  assert.equal(guest.npcs.brain, undefined);
  assert.equal(guest.npcs.enri.place, 'erantel');
  assert.equal(guest.npcs.enri.place2, undefined);
  assert.equal(guest.npcs.enri.aff, 40, 'how Enri regards you stays');
  assert.equal(guest.flags['old.story'], undefined);
  assert.equal(guest.flags['ainz.met'], 1, 'your own flags stay');
  assert.equal(guest.chests['9,9,9'], undefined);
  assert.deepEqual(guest.edits, host.edits);
  assert.equal(CS.diff(CS.index(host), CS.index(guest)), null, 'the two worlds are the same');
});

test('the same with a real save (a long game)', async () => {
  const fs = await import('node:fs');
  const path = process.env.COOP_SAVE; // a save of your own to try it on (none is kept with the game)
  if (!path || !fs.existsSync(path)) return;
  const S = JSON.parse(fs.readFileSync(path, 'utf8'));
  const t0 = performance.now();
  const idx = CS.index(S);
  const ms = performance.now() - t0;
  assert.ok(idx.size > 1000);
  assert.ok(ms < 400, `indexing took ${ms} ms`);
  const copy = JSON.parse(JSON.stringify(S));
  for (const n of Object.values(copy.npcs)) n.aff = 0;
  copy.flags = {};
  CS.applyWhole(copy, CS.whole(S));
  assert.equal(CS.diff(idx, CS.index(copy)), null);
});

test('flags that are a player\'s own', () => {
  for (const f of ['shop.er_shop', 'guild.base', 'guild.room.vault', 'exposed.erantel', 'lair_hideout.held', 'ainz.met', 'gazef.friend', 'brain.spar_won', 'dragonhunt.seen', 'hamsuke.player'])
    assert.ok(CS.ownFlag(f), f);
  for (const f of ['carne.raided', 'brain.joined', 'shalltear.killed', 'dead.igvarge', 'hamsuke.joined', 'tob.scar', 'savior.found'])
    assert.ok(!CS.ownFlag(f), f);
  assert.ok(CS.BUILT_FLAG.test('shop.er_stall') && CS.BUILT_FLAG.test('lair_hideout.held') && !CS.BUILT_FLAG.test('lair_hideout.traps2'));
});

test('a link you leave closes once the last of it has gone out, not before', async () => {
  const { Conn } = await import('../js/net/link.js');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const make = () => { const raw = { sent: [], shut: false, dataChannel: { bufferedAmount: 90000 }, send(s) { this.sent.push(s); }, close() { this.shut = true; } }; const c = new Conn(raw, 'host'); c.opened(); return [raw, c]; };
  // the host closes it when it has read the goodbye, which comes after all the rest
  const [r1, c1] = make();
  c1.send({ t: 'keep', r: 1 }); c1.finish(); c1.finish();
  assert.deepEqual(r1.sent.map((s) => JSON.parse(s).t), ['keep', 'bye']);
  await wait(250); assert.equal(r1.shut, false, 'still going out');
  c1.closed(); await wait(150); assert.equal(r1.shut, true);
  // a host that does not know the word: when nothing is waiting any more
  const [r2, c2] = make();
  c2.finish(); await wait(700); assert.equal(r2.shut, false);
  r2.dataChannel.bufferedAmount = 0; await wait(700); assert.equal(r2.shut, true);
  // no link any more: at once
  const [r3, c3] = make(); c3.open = false; c3.finish(); assert.equal(r3.shut, true);
});

test('a long message goes in pieces and is put back together; broken pieces are dropped', async () => {
  const { Conn } = await import('../js/net/link.js');
  const wire = [];
  const a = new Conn({ send: (s) => wire.push(s) }, 'b'), b = new Conn({ send: () => {} }, 'a');
  a.opened(); b.opened();
  const got = []; b.onData = (m) => got.push(m);
  const big = { t: 'welcome', share: { npcs: Object.fromEntries(Array.from({ length: 900 }, (_, i) => ['n' + i, { place: 'somewhere far away ' + i, alive: true }])) } };
  assert.ok(a.send(big));
  assert.ok(wire.length > 1, 'sent in pieces');
  for (const s of wire.slice().reverse()) b.got(s); // (in any order)
  assert.equal(got.length, 1);
  assert.deepEqual(got[0], big);
  b.got(JSON.stringify({ _p: 'x', i: 5, n: 2, s: '{' })); // a piece out of range
  b.got('not json'); b.got('42');
  assert.equal(got.length, 1);
  a.send({ t: 'chat', text: 'hi' });
  b.got(wire.at(-1));
  assert.deepEqual(got[1], { t: 'chat', text: 'hi' });
});

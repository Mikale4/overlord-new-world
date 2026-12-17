// Hosting a shared world: a save to the save service that does not go through must not send the host out of the
// world (game/coop.js publishWorld). It is tried again; a hold on the world that ran out is taken again
// (game/worldsession.js renew); only a world someone else saved meanwhile, or one you can no longer save, closes.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.document ||= { addEventListener() {}, removeEventListener() {}, hidden: false };
const { Coop, badCheckpoint } = await import('../js/game/coop.js');

const fail = (status, message = 'no') => Object.assign(new Error(message), { status });
function host(script) {
  const out = { quit: 0, opened: [], toasts: [] };
  const C = Object.create(Coop.prototype);
  const S = { t: 3600, coop: { id: 'w1', founder: 'a:me', members: [{ key: 'a:me', name: 'Me' }], code: 'F66HC' }, npcs: {}, flags: {} };
  C.g = { S, coopQuit: () => { out.quit++; C.role = null; }, ui: { openCoop: (w) => out.opened.push(w), toast: (t) => out.toasts.push(t) } };
  C.edits = () => [];
  C.ready = true; C.role = 'host'; C.meKey = 'a:me';
  const calls = [];
  C.session = {
    save: async (cp) => { calls.push(['save', cp.time]); const r = script.save.shift(); if (r instanceof Error) throw r; },
    renew: async (landed) => { calls.push(['renew', landed ? [...landed] : []]); const r = script.renew.shift(); if (r instanceof Error) throw r; return r; },
  };
  return { C, S, out, calls };
}

test('a save the service did not answer is tried again, and the host stays in the world', async () => {
  const { C, S, out, calls } = host({ save: [fail(undefined, 'unreachable'), undefined], renew: [] });
  await C.publishWorld();
  assert.equal(out.quit, 0);
  assert.ok(C.session, 'still hosting');
  assert.deepEqual([...C.landed], [3600], 'the unanswered save may have landed');
  S.t = 3610;
  await C.publishWorld();
  assert.equal(out.quit, 0);
  assert.equal(C.landed, null);
  assert.deepEqual(calls, [['save', 3600], ['save', 3610]]);
});

test('a save turned down because the hold ran out takes the world back, then saves', async () => {
  const { C, S, out, calls } = host({ save: [fail(409, 'This session has expired. Rejoin the current world.'), undefined], renew: ['ok'] });
  await C.publishWorld();
  assert.equal(out.quit, 0);
  assert.equal(C.lapsed, true);
  S.t = 3620;
  await C.publishWorld();
  assert.equal(out.quit, 0);
  assert.equal(C.lapsed, false);
  assert.deepEqual(calls, [['save', 3600], ['renew', []], ['save', 3620]]);
});

test('a hold still running from before waits; it does not close the world', async () => {
  const { C, out, calls } = host({ save: [fail(409)], renew: ['busy', 'busy'] });
  await C.publishWorld();
  await C.publishWorld();
  await C.publishWorld();
  assert.equal(out.quit, 0);
  assert.deepEqual(calls.map((c) => c[0]), ['save', 'renew', 'renew']);
});

test('only a world someone else saved meanwhile, or one you may not save, closes', async () => {
  const a = host({ save: [fail(409)], renew: ['taken'] });
  await a.C.publishWorld(); await a.C.publishWorld();
  assert.equal(a.out.quit, 1);
  assert.match(a.out.opened[0], /Someone else saved this world/);
  assert.equal(a.C.session, null);
  const b = host({ save: [fail(403, 'Join by invitation first.')], renew: [] });
  await b.C.publishWorld();
  assert.equal(b.out.quit, 1);
  assert.match(b.out.opened[0], /Join by invitation first/);
});

test('saves failing for a while are said, with the reason, and saying stops once one goes through', async () => {
  const { C, out } = host({ save: [fail(400, 'Invalid world checkpoint.'), undefined], renew: [] });
  C.saveTrouble = { since: Date.now() - 60000, warned: 0 };
  C.g.S.coop.members = [{ key: 'a:me', name: 'Me' }, ...Array.from({ length: 10 }, (_, i) => ({ key: 'a:x' + i, name: 'x' }))];
  await C.publishWorld();
  assert.equal(out.quit, 0);
  assert.match(out.toasts[0], /more than 10 members/);
  await C.publishWorld();
  assert.match(out.toasts[1], /saving to the server again/);
});

test('the save service\'s checks on a checkpoint, in words', () => {
  const ok = { code: 'F66HC', founder: 'a:f', members: [{ key: 'a:f' }, { key: 'a:me' }] };
  assert.equal(badCheckpoint(ok, 'a:me'), '');
  assert.match(badCheckpoint({ ...ok, code: 'f6' }, 'a:me'), /code/);
  assert.match(badCheckpoint(ok, 'a:other'), /not on its list/);
  assert.match(badCheckpoint({ ...ok, members: [{ key: 'a:me' }] }, 'a:me'), /made it/);
});

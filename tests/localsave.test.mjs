// Saves in this browser's storage are kept packed (game/localsave.js), and when there is still no room, what can be
// had again gives way (Game.makeRoom). A friend's co-op world could not be saved: the browser's storage (about 5 MB)
// was full of the account's slots, kept as plain JSON ("exceeded the quota").
import test from 'node:test';
import assert from 'node:assert/strict';

// a browser's storage with a quota, counted in characters as browsers count it (keys and values)
function quotaStorage(limit) {
  const m = new Map();
  const used = () => [...m].reduce((s, [k, v]) => s + k.length + v.length, 0);
  return {
    m,
    get length() { return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem(k, v) {
      v = String(v);
      const was = m.has(k) ? k.length + m.get(k).length : 0;
      if (used() - was + k.length + v.length > limit) throw Object.assign(new Error(`Failed to execute 'setItem' on 'Storage': Setting the value of '${k}' exceeded the quota.`), { name: 'QuotaExceededError' });
      m.set(k, v);
    },
    removeItem: (k) => { m.delete(k); },
    clear: () => m.clear(),
  };
}
globalThis.localStorage = quotaStorage(5e6);
const LS = await import('../js/game/localsave.js');
const { Game } = await import('../js/game/game.js');

// something like a save: many people, each with the same fields, and the world's edits
function fakeSave(n, seed = 1) {
  const npcs = {};
  for (let i = 0; i < n; i++) npcs['npc' + i] = { name: 'Villager ' + i + ' Ünïcødé 名前', x: (i * 7919 * seed) % 900, z: (i * 104729) % 900, mood: ['calm', 'busy', 'afraid'][i % 3], hp: i % 37, inv: [{ id: 'bread', n: i % 5 }], said: { greet: i % 2 === 0 } };
  return JSON.stringify({ player: { name: 'Mihee', race: 'vampire' }, t: 4 * 86400 + seed, npcs, edits: Array.from({ length: n }, (_, i) => ((i * 7919) % 9973).toString(36)).join(',') });
}

test('a save is kept packed, reads back exactly, and small values stay as they are', () => {
  for (const n of [40, 500, 9000]) {
    const s = fakeSave(n), p = LS.pack(s);
    assert.equal(LS.unpack(p), s, 'reads back the same: ' + n);
    if (s.length >= 4096) { assert.ok(LS.packed(p) && p.length * 4 < s.length, `${n}: ${s.length} kept in ${p.length} characters`); }
    else assert.equal(p, s, 'a small value is left alone');
  }
  let top = 0;
  const p = LS.pack(fakeSave(3000));
  for (let i = LS.MARK.length; i < p.length; i++) top = Math.max(top, p.charCodeAt(i));
  assert.ok(top < 0xd800, 'never half of a surrogate pair, which some browsers would mangle');
  assert.equal(LS.unpack('{"plain":"json"}'), '{"plain":"json"}', 'a save written before packing reads as it was');
});

test('starting the game packs the saves already on the device, and leaves other sites\' keys alone', () => {
  localStorage.clear();
  const s = fakeSave(4000);
  localStorage.setItem('overlord_nw_save_auto', s);
  localStorage.setItem('overlord_nw_save_auto_meta', '{"name":"Mihee","ver":"a1"}');
  localStorage.setItem('someone_else', s);
  const freed = LS.packAll();
  assert.ok(freed > s.length * 0.7, 'most of the room is given back: ' + freed);
  assert.ok(LS.packed(localStorage.getItem('overlord_nw_save_auto')));
  assert.equal(LS.get('overlord_nw_save_auto'), s);
  assert.equal(localStorage.getItem('overlord_nw_save_auto_meta'), '{"name":"Mihee","ver":"a1"}', 'a summary stays readable');
  assert.equal(localStorage.getItem('someone_else'), s, 'not ours: untouched');
  assert.equal(LS.packAll(), 0, 'and only once');
});

test('big slots that filled the storage as JSON leave room for a co-op world once packed', () => {
  localStorage.clear();
  const big = fakeSave(8000);
  for (const slot of ['auto', 'auto2', '1', '2']) localStorage.setItem('overlord_nw_r_mihee_' + slot, big);
  assert.throws(() => localStorage.setItem('overlord_nw_r_mihee_coop_w1', big), /quota/, 'the save that failed');
  LS.packAll();
  LS.set('overlord_nw_r_mihee_coop_w1', big);
  assert.equal(LS.get('overlord_nw_r_mihee_coop_w1'), big);
});

test('still no room: what can be had again gives way, never a save that is nowhere else', () => {
  localStorage.clear();
  const AP = 'overlord_nw_r_mihee_', DP = 'overlord_nw_save_', S = (n, v) => LS.set(n, v);
  // the account's slots: auto and 1 are online as they are here; 2 was saved here since and is not up yet
  for (const [slot, ver] of [['auto', 'v1'], ['1', 'v2'], ['2', 'v3']]) { S(AP + slot, fakeSave(300, ver.length + slot.length)); S(AP + slot + '_meta', JSON.stringify({ ver })); }
  // the device's own save from before the account (copied into it, so the account has it too), and one it has not
  S(DP + '1', fakeSave(200)); S(DP + '1_meta', JSON.stringify({ ver: 'v2' }));
  S(DP + '3', fakeSave(200)); S(DP + '3_meta', JSON.stringify({ ver: 'only-here' }));
  // dawns kept for rewinding: another world's, and this one's (five of them)
  S(AP + 'coopsnap_other', fakeSave(300)); S(AP + 'coopsnap_w1', JSON.stringify({ latest: { day: 4 }, back: [1, 2, 3, 4, 5].map((d) => ({ day: d, diff: 'x'.repeat(50) })) }));
  S(AP + 'coop_w1', fakeSave(300)); S(AP + 'coop_w1_meta', '{"ver":"c1"}');
  const g = Object.create(Game.prototype);
  Object.defineProperty(g, 'cloud', { value: { account: { key: 'mihee' }, remote: { auto: { ver: 'v1' }, 1: { ver: 'v2' }, 2: { ver: 'old' } }, prefix: () => AP } });
  g.S = { coop: { id: 'w1' } };
  const freed = g.makeRoom();
  assert.ok(freed > 0);
  assert.equal(LS.get(AP + 'auto'), null, 'the account\'s autosave: online as it is here, so it can go');
  assert.equal(LS.get(AP + '1'), null);
  assert.ok(LS.get(AP + '2'), 'saved here since: stays');
  assert.equal(LS.get(DP + '1'), null, 'the device\'s save the account holds too: can go');
  assert.ok(LS.get(DP + '3'), 'one only this device has: stays');
  assert.equal(LS.get(AP + 'coopsnap_other'), null, 'another world\'s dawns go');
  assert.deepEqual(LS.json(AP + 'coopsnap_w1').back.map((b) => b.day), [4, 5], 'this world keeps its last dawns');
  assert.ok(LS.get(AP + 'coop_w1'), 'the co-op world\'s own save stays');
});

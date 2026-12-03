// Saves as files (game/saveio.js): a save exported from a slot or from the game in play comes back whole, from the
// file or from the pasted text; a damaged file, a file from something else, or a save from a newer version is
// refused with a reason, and never loaded.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as SIO from '../js/game/saveio.js';
import * as CH from '../js/rpg/character.js';
import { buildRoster } from '../js/sim/npcs.js';
import { buildPlan } from '../js/world/structures.js';
import { START_TIME } from '../js/sim/time.js';

const player = CH.newCharacter({ id: 'player', name: 'Mira Stone', race: 'elf', cls: 'ranger', attrs: { dex: 16 }, isPlayer: true });
const S = {
  v: 1, t: START_TIME + 86400 * 22 + 3600 * 15, player, companions: {}, party: [], inv: [{ id: 'potion_minor', n: 3 }], coin: 1234,
  flags: { 'carne.palisade': 0.4 }, npcs: buildRoster(buildPlan()), pos: { x: 470.5, y: 28, z: 440.5, yaw: 1 }, edits: [[123, 0]], journal: ['You wake.'],
};
const json = JSON.stringify(S);
const same = JSON.parse(json); // what a browser slot holds: JSON drops undefined fields

test('a save file comes back as the same game, with its summary', async () => {
  const meta = SIO.metaFor(S, 'Carne Village');
  assert.equal(meta.name, 'Mira Stone'); assert.equal(meta.day, 23); assert.match(meta.race, /Elf/); assert.ok(meta.lvl >= 1);
  const file = SIO.packSave(json, meta);
  assert.equal(JSON.parse(file).format, SIO.SAVE_FORMAT);
  const r = await SIO.readSave(file);
  assert.deepEqual(r.S, same, 'every part of the game survives the trip');
  assert.equal(r.meta.place, 'Carne Village');
  assert.equal(r.meta.day, 23);
  // the bare JSON a browser keeps in a slot is read too
  assert.deepEqual((await SIO.readSave(json)).S, same);
  // and a file saved by a text editor that added a byte-order mark and a trailing newline
  assert.deepEqual((await SIO.readSave('﻿' + file + '\n')).S, same);
});

test('the text form is a quarter of the size and survives being pasted with line breaks', async () => {
  const file = SIO.packSave(S, SIO.metaFor(S));
  const code = await SIO.encodeCode(file);
  assert.ok(code.startsWith(SIO.CODE_PREFIX));
  assert.ok(code.length < file.length / 3, `${code.length} of ${file.length}`);
  const mangled = code.replace(/(.{60})/g, '$1\n  ');
  assert.deepEqual((await SIO.readSave(mangled)).S, same);
  await assert.rejects(SIO.readSave(code.slice(0, code.length >> 1)), /damaged|cut short/);
});

test('damaged files, other files and newer saves are refused with a reason', async () => {
  await assert.rejects(SIO.readSave(''), /empty/);
  await assert.rejects(SIO.readSave('{"player":'), /not a save file/);
  await assert.rejects(SIO.readSave('{"format":"some-other-game","data":{}}'), /something else/);
  await assert.rejects(SIO.readSave(JSON.stringify({ ...S, player: { ...player, race: 'dragonkin_lord' } })), /race/);
  await assert.rejects(SIO.readSave(JSON.stringify({ ...S, t: 'noon' })), /date/);
  await assert.rejects(SIO.readSave(JSON.stringify({ ...S, npcs: null })), /npcs/);
  await assert.rejects(SIO.readSave(JSON.stringify({ ...S, v: 9 })), /newer version/);
  await assert.rejects(SIO.readSave('[1,2,3]'), /no game/);
});

test('file names are safe everywhere', () => {
  assert.equal(SIO.saveFileName({ name: 'Mira Stone', lvl: 7, day: 23 }), 'Overlord - Mira Stone - Lv 7 - day 23.json');
  assert.equal(SIO.saveFileName({ name: 'a/b\\c:d*e?"<>|', lvl: 1, day: 1 }), 'Overlord - abcde - Lv 1 - day 1.json');
  assert.equal(SIO.saveFileName({ name: '///', lvl: 1, day: 1 }), 'Overlord - save - Lv 1 - day 1.json');
  assert.equal(SIO.saveFileName({ name: 'Ainz Ooal Gown', lvl: 100, day: 1 }).length < 60, true);
});

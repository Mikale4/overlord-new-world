// Saves as files you can keep: export any save slot (or the game you are playing) to a .json file or a block of
// text, and bring one back into a slot on this or any other device. The file is the same JSON the browser keeps
// in localStorage, wrapped with a short header so it can be recognised and summarised before it is loaded. The
// text form is the same file gzipped and base64'd behind "ONW1." (about a quarter of the size, for pasting into a
// note or a message on a phone); plain JSON pasted as text works too.
import * as CH from '../rpg/character.js';
import { RACES } from '../data/races.js';
import { fmtDate, fmtClock, dayOf } from '../sim/time.js';

export const SAVE_FORMAT = 'overlord-new-world-save';
export const CODE_PREFIX = 'ONW1.';
const MAX_BYTES = 24 * 1024 * 1024;

// The summary a save slot shows: who, what level, when in the story, where.
export function metaFor(S, place = '') {
  return { name: S.player.name, lvl: CH.totalLevel(S.player), race: RACES[S.player.race]?.name || S.player.race, date: fmtDate(S.t), time: fmtClock(S.t), day: dayOf(S.t) + 1, real: Date.now(), place };
}

// A save file: the header, a summary, and the game state itself (an object, or the JSON text a slot holds).
export function packSave(state, meta) {
  const S = typeof state === 'string' ? JSON.parse(state) : state;
  return JSON.stringify({ format: SAVE_FORMAT, v: 1, exported: new Date().toISOString(), meta: { ...(meta || metaFor(S)) }, data: S });
}

// "Overlord - Mira - Lv 7 - day 23.json": safe on every file system
export function saveFileName(meta) {
  const name = String(meta?.name || 'save').replace(/[^\p{L}\p{N} _'-]+/gu, '').trim().slice(0, 32) || 'save';
  return `Overlord - ${name} - Lv ${meta?.lvl ?? '?'} - day ${meta?.day ?? '?'}.json`;
}

// What a save must hold for the game to load it. Anything else is not one of ours, or is damaged.
export function checkState(S) {
  const bad = (why) => { throw new Error(`This is not a save the game can load: ${why}.`); };
  if (!S || typeof S !== 'object' || Array.isArray(S)) bad('there is no game in it');
  if (!S.player || typeof S.player !== 'object') bad('it has no character');
  if (typeof S.player.name !== 'string' || !S.player.name) bad('the character has no name');
  if (!RACES[S.player.race]) bad(`the race "${String(S.player.race).slice(0, 30)}" is unknown`);
  if (!Number.isFinite(S.t)) bad('it has no date');
  for (const k of ['inv', 'party']) if (!Array.isArray(S[k])) bad(`"${k}" is missing`);
  for (const k of ['flags', 'npcs', 'companions']) if (!S[k] || typeof S[k] !== 'object') bad(`"${k}" is missing`);
  if (S.v != null && S.v > 1) bad('it was made by a newer version of the game');
  return S;
}

// Read a save from a file's text or pasted text. Returns { S, meta }; throws an Error that says what is wrong.
export async function readSave(text) {
  if (typeof text !== 'string') throw new Error('Nothing to read.');
  if (text.length > MAX_BYTES) throw new Error('That file is far too big to be a save.');
  let t = text.trim().replace(/^﻿/, '');
  if (!t) throw new Error('The file is empty.');
  if (t.startsWith(CODE_PREFIX)) t = await decodeCode(t);
  let o;
  try { o = JSON.parse(t); } catch { throw new Error('That is not a save file from this game (it is not JSON, or it was cut short).'); }
  let S, meta = null;
  if (o && o.format === SAVE_FORMAT) { S = typeof o.data === 'string' ? JSON.parse(o.data) : o.data; meta = o.meta || null; }
  else if (o && o.format) throw new Error('That file is from something else, not this game.');
  else S = o; // the bare JSON a browser keeps in a slot
  checkState(S);
  const m = metaFor(S, meta?.place || '');
  return { S, meta: { ...m, place: meta?.place || '' } };
}

// --- the text form ---------------------------------------------------------------------------------------------
const toB64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
const fromB64 = (b) => { const s = atob(b); const u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i); return u8; };
async function pipe(u8, stream) { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(stream)).arrayBuffer()); }

export const canCompress = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';

// The save file as text you can paste: compressed where the browser can, plain JSON where it can't.
export async function encodeCode(fileText) {
  if (!canCompress()) return fileText;
  return CODE_PREFIX + toB64(await pipe(new TextEncoder().encode(fileText), new CompressionStream('gzip')));
}
export async function decodeCode(code) {
  const b = code.slice(CODE_PREFIX.length).replace(/[^A-Za-z0-9+/=]/g, ''); // pasting can add spaces and line breaks
  if (!canCompress()) throw new Error('This browser cannot unpack save text. Use the file instead.');
  let u8;
  try { u8 = fromB64(b); } catch { throw new Error('The save text is damaged (it was not copied whole).'); }
  try { return new TextDecoder().decode(await pipe(u8, new DecompressionStream('gzip'))); } catch { throw new Error('The save text is damaged or cut short. Copy all of it, from ONW1. to the end.'); }
}

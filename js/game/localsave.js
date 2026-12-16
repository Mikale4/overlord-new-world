// What the game keeps in this browser's storage (localStorage), packed. A browser gives a site about 5 MB there, and
// saves were kept as plain JSON: a long campaign's six slots (and the account's copy of them, and every co-op world's
// save with its dawns) filled it, and then no save could be written at all ("exceeded the quota").
//
// Every value of 4 KB or more is now deflated (vendor/fflate) and written as text, 15 bits to a character, behind a
// short mark: about a tenth of the room. Smaller values (summaries, settings) stay as they were. Values written before
// this are read as they are, and packed the first time the game starts (packAll). Read every save through get/json
// here, never with localStorage.getItem.
import { deflateSync, inflateSync, strToU8, strFromU8 } from '../../vendor/fflate/fflate.js';

export const MARK = '\u0001ONWZ1:'; // then the packed length in bytes, ':', the characters
const MIN = 4096;
const BASE = 0x20; // characters 0x20..0x801f: printable, and never half of a surrogate pair

// The game's own keys: every save, summary and setting starts with this.
export const OWN = 'overlord_nw_';

function bytesToText(u8) {
  const codes = new Uint16Array(Math.ceil(u8.length * 8 / 15));
  let acc = 0, bits = 0, n = 0;
  for (let i = 0; i < u8.length; i++) {
    acc = (acc << 8) | u8[i]; bits += 8;
    if (bits >= 15) { bits -= 15; codes[n++] = BASE + ((acc >>> bits) & 0x7fff); acc &= (1 << bits) - 1; }
  }
  if (bits > 0) codes[n++] = BASE + ((acc << (15 - bits)) & 0x7fff);
  let s = '';
  for (let i = 0; i < n; i += 8192) s += String.fromCharCode.apply(null, codes.subarray(i, Math.min(n, i + 8192)));
  return s;
}
function textToBytes(s, from, len) {
  const out = new Uint8Array(len);
  let acc = 0, bits = 0, o = 0;
  for (let i = from; i < s.length && o < len; i++) {
    acc = (acc << 15) | (s.charCodeAt(i) - BASE); bits += 15;
    while (bits >= 8 && o < len) { bits -= 8; out[o++] = (acc >>> bits) & 0xff; }
    acc &= (1 << bits) - 1;
  }
  if (o < len) throw new Error('a packed save was cut short');
  return out;
}

export const packed = (v) => typeof v === 'string' && v.startsWith(MARK);
// A value as it is kept: packed when it is big enough to be worth it.
export function pack(text) {
  if (typeof text !== 'string' || text.length < MIN || packed(text)) return text;
  const z = deflateSync(strToU8(text), { level: 6 });
  return MARK + z.length + ':' + bytesToText(z);
}
// A kept value as it was written (one written before packing is returned as it is).
export function unpack(v) {
  if (!packed(v)) return v;
  const c = v.indexOf(':', MARK.length), len = +v.slice(MARK.length, c);
  return strFromU8(inflateSync(textToBytes(v, c + 1, len)));
}

// ---- this browser's storage, packed (storage missing or blocked: nothing is kept, and nothing breaks) ------------
const ls = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export function get(k) {
  let v;
  try { v = ls()?.getItem(k) ?? null; } catch { return null; }
  if (v == null) return null;
  try { return unpack(v); } catch (e) { console.error('Could not unpack ' + k, e); return null; }
}
export function json(k) { try { return JSON.parse(get(k) || 'null'); } catch { return null; } }
// Throws when there is no room (as localStorage.setItem does): the caller decides what gives way.
export function set(k, v) { ls().setItem(k, pack(String(v))); }
export function del(k) { try { ls()?.removeItem(k); } catch { /* nothing to remove */ } }
export function keys() {
  const s = ls(), out = [];
  try { for (let i = 0; i < (s?.length || 0); i++) { const k = s.key(i); if (k != null) out.push(k); } } catch { /* no storage */ }
  return out;
}
// How many characters a key and its value take (what the browser's quota counts).
export function size(k) { try { const v = ls()?.getItem(k); return v == null ? 0 : k.length + v.length; } catch { return 0; } }

// Pack every value the game wrote before packing existed (once; afterwards it only looks at the first characters).
// Returns how many characters that freed.
export function packAll() {
  const s = ls();
  if (!s) return 0;
  let freed = 0;
  for (const k of keys()) {
    if (!k.startsWith(OWN)) continue;
    let v;
    try { v = s.getItem(k); } catch { continue; }
    if (!v || v.length < MIN || packed(v)) continue;
    try { const p = pack(v); s.setItem(k, p); freed += v.length - p.length; } catch (e) { console.error('Could not pack ' + k, e); }
  }
  return freed;
}

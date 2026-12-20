import { deflateSync, inflateSync, strToU8, strFromU8 } from '../../vendor/fflate/fflate.js';
import { SHARED, NPC_OWN, ownFlag } from './coopsync.js';
import { member } from './worldresume.js';
// The world keeps each member's character (docs/ONLINE.md "Your character on another device").
//
// Every player's game saves its own copy of a co-op world (coop.js, Game.save: slot coop_<world id>), on that device
// only. A player who joined from one device and comes back from another has no copy there. So the world itself
// keeps every member's latest character: after a co-op save, a guest's game sends its own part of the save (what
// is not the shared world: the character, the party, the pack, their own flags and standings) to the host, whose
// game keeps it in its save (S.coopKept, by member). The host's welcome hands it back. A shared world
// (worldsession.js) carries the kept characters in its checkpoints, so they are there whoever hosts next.
//
// A kept character: { who, real, name, lvl, day, data }. who: the character's own mark (S.created, set when the
// character was made), to tell one character from another; real: when it was saved; data: its part of the save,
// packed (deflate, then base64).

export const KEEP_MAX = 600000; // characters of packed text one kept character may take
export const KEEP_EVERY = 30000; // ms between sends while playing (a save you asked for, and joining, send at once)
export const CHARS_MAX = 2500000; // characters a checkpoint's kept characters may take together (newest first)

export function packKept(text) {
  const b = deflateSync(strToU8(text), { level: 6 });
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s);
}
export function unpackKept(p) {
  const s = atob(p), b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return strFromU8(inflateSync(b));
}

// The character's own mark: when it was made; for a save from before that was kept, its name and race.
export const whoOf = (S) => (S?.created ? 'c' + S.created : 'n' + (S?.player?.name || '') + '|' + (S?.player?.race || ''));

// A player's own part of a save (its text): the shared world left out (it comes from the host when you join, as
// it does for any member), and the other members' kept characters.
export function ownPart(text) {
  const S = JSON.parse(text);
  for (const k of Object.keys(SHARED)) {
    if (k === 'flags') { for (const f of Object.keys(S.flags || {})) if (!ownFlag(f)) delete S.flags[f]; continue; }
    if (k === 'npcs') {
      for (const [id, n] of Object.entries(S.npcs || {})) {
        const o = { id };
        if (n && typeof n === 'object') for (const f of NPC_OWN) if (n[f] !== undefined) o[f] = n[f];
        S.npcs[id] = o;
      }
      continue;
    }
    delete S[k];
  }
  delete S.edits;
  delete S.coopKept;
  return S;
}

export function record(text) {
  const S = ownPart(text);
  const lvl = Object.values(S.player?.classes || {}).reduce((a, b) => a + (+b || 0), 0) || S.player?.lvl || 1;
  return { who: whoOf(S), real: Date.now(), name: String(S.player?.name || '?').slice(0, 30), lvl, day: Math.floor((S.t || 0) / 86400) + 1, data: packKept(JSON.stringify(S)) };
}

// (a kept character as it came over the link or out of a checkpoint) the same with nothing else in it, or null
export function cleanRecord(r) {
  if (!r || typeof r !== 'object' || typeof r.data !== 'string' || !r.data || r.data.length > KEEP_MAX) return null;
  if (!Number.isFinite(r.real) || typeof r.who !== 'string' || r.who.length > 120) return null;
  return { who: r.who, real: r.real, name: String(r.name ?? '?').slice(0, 30), lvl: Math.max(1, Math.floor(+r.lvl || 1)), day: Math.max(1, Math.floor(+r.day || 1)), data: r.data };
}

// Keep a member's character in a world's save: the newer of the two wins.
export function putKept(S, key, r) {
  r = cleanRecord(r);
  if (!r || !S?.coop || !member(S.coop, key)) return false;
  const was = S.coopKept?.[key];
  if (was && was.real >= r.real) return false;
  (S.coopKept ||= {})[key] = r;
  for (const k of Object.keys(S.coopKept)) if (!member(S.coop, k)) delete S.coopKept[k];
  return true;
}

// What a checkpoint of a shared world carries (worldsession.js): the members' kept characters, the newest first
// while they fit. null: none.
export function keptOf(S) {
  const out = {};
  let n = 0;
  const list = Object.entries(S?.coopKept || {}).filter(([k, r]) => member(S.coop, k) && cleanRecord(r)).sort((a, b) => b[1].real - a[1].real);
  for (const [k, r] of list) {
    if (n + r.data.length > CHARS_MAX) continue;
    n += r.data.length;
    out[k] = r;
  }
  return n ? out : null;
}
// A checkpoint's kept characters into a world's save (worldsession.js restoreCheckpoint): each the newer of the two.
export function mergeKept(S, chars) {
  if (!chars || typeof chars !== 'object') return;
  for (const [k, r] of Object.entries(chars)) putKept(S, k, r);
}

// A kept character, unpacked into a save of this world, or null when it is not one.
export function openKept(r, W) {
  r = cleanRecord(r);
  if (!r) return null;
  try {
    const S = JSON.parse(unpackKept(r.data));
    if (!S?.player || S.coop?.id !== W.id || S.coop?.founder !== W.founder) return null;
    return S;
  } catch { return null; }
}

// Which character to play in a world this device has a save of, when the world kept one for you (kept: a kept
// character, from a host's welcome or a shared world's checkpoint): the kept one when this device has none, or an
// older save of the same character (real: when this device last saved it); when it is another character, ask(text)
// says (OK: the kept one). Returns the kept character's save (its part only: the world is laid over it after), or
// null to play this device's own. Joining a host (coop.js mineOf) and resuming a shared world from its last
// checkpoint (ui/coopui.js resumeSharedWorld) both choose this way: before, resuming always played this device's
// own, so a level 1 character made on a phone stood in for the level 75 one played on the PC.
export function chooseKept(local, kept, W, real, ask) {
  const K = kept && openKept(kept, W);
  if (!K) return null;
  if (!local) return K;
  if (whoOf(local) === whoOf(K)) return kept.real > real ? K : null;
  return ask(keptQuestion(local, kept)) ? K : null;
}
export function keptQuestion(local, kept) {
  const lvl = (c) => Object.values(c?.classes || {}).reduce((a, b) => a + (+b || 0), 0) || 1;
  const here = `${local.player?.name || 'a character'} (level ${lvl(local.player)}, Day ${Math.floor((local.t || 0) / 86400) + 1})`;
  const there = `${kept.name} (level ${kept.lvl}, Day ${kept.day}, saved ${new Date(kept.real).toLocaleString()})`;
  return `The world kept a different character of yours: ${there}, from another device. This device has ${here}.\n\nOK: play as ${kept.name}. Cancel: play as ${local.player?.name || 'this device\'s'}.\nThe one you don't choose is replaced in this world.`;
}

export class CoopKeep {
  constructor(g, C) {
    this.g = g; this.C = C;
    this.at = 0;
    C.listen('reset', () => { this.at = 0; });
  }
  // After a save of a co-op world (Game.save; text: what was saved): your character, to be kept by the world. Not
  // more than once in KEEP_EVERY unless now (a save you asked for, coming into the world, leaving it).
  mine(text, now = false) {
    const g = this.g, S = g.S, C = this.C, key = C.me()?.key;
    if (!S?.coop || !key || !member(S.coop, key) || S.dead) return false;
    if (C.guest && !C.ready) return false; // (still making your character)
    const t = Date.now();
    if (!now && t - this.at < KEEP_EVERY) return false;
    let r;
    try { r = record(text ?? g.serialize()); } catch (e) { console.error(e); return false; }
    if (r.data.length > KEEP_MAX) return false;
    this.at = t;
    if (C.guest) { C.conn?.send({ t: 'keep', r }); return true; }
    return putKept(S, key, r);
  }
  // (the host) a member's character from their game
  got(P, r) {
    const S = this.g.S;
    if (!this.C.host || !P?.ok || !P.key || !S?.coop) return;
    putKept(S, P.key, r);
  }
  // (the host) what a member coming in gets back: their kept character, or null
  forWelcome(key) { return this.g.S?.coopKept?.[key] || null; }
}

import { deflateSync, inflateSync, strToU8, strFromU8 } from '../../vendor/fflate/fflate.js';
import { SHARED, NPC_OWN, ownFlag } from './coopsync.js';
import { member } from './worldresume.js';
import { evolvedBody } from '../rpg/bodies.js';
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
  delete S.coop?.off; // (the mark of a copy played offline is that copy's own: game/coop.js markOff)
  return S;
}

export function record(text) {
  const S = ownPart(text);
  const lvl = Object.values(S.player?.classes || {}).reduce((a, b) => a + (+b || 0), 0) || S.player?.lvl || 1;
  const face = faceOf(S.player);
  return { who: whoOf(S), real: Date.now(), name: String(S.player?.name || '?').slice(0, 30), lvl, day: Math.floor((S.t || 0) / 86400) + 1, ...(face ? { face } : {}), data: packKept(JSON.stringify(S)) };
}

// What a character looks like, to draw its portrait on the Online screen (ui/coopui.js, render/faces.js) without
// opening its whole save: its race, sex, look and the gear that shows. Kept records and your account's list of
// worlds carry it (face).
const FACE_GEAR = ['main', 'off', 'body', 'head', 'cloak'];
export function faceOf(P) {
  if (!P || typeof P !== 'object' || typeof P.race !== 'string') return null;
  const eq = {};
  for (const s of FACE_GEAR) if (typeof P.equip?.[s] === 'string') eq[s] = P.equip[s];
  return cleanFace({ id: P.id, race: P.race, sex: P.sex, look: P.look, eq, form: P.form, monster: P.monster, preset: P.preset, bodyAs: evolvedBody(P) || undefined });
}
// (a face as it came from a record or the list: only what draws a figure, small) or null
export function cleanFace(f) {
  if (!f || typeof f !== 'object' || typeof f.race !== 'string' || f.race.length > 40) return null;
  const str = (v, n = 60) => (typeof v === 'string' && v.length <= n ? v : undefined);
  const out = { race: f.race, sex: f.sex === 'f' ? 'f' : 'm' };
  if (str(f.id, 80)) out.id = f.id;
  if (f.look && typeof f.look === 'object' && !Array.isArray(f.look)) {
    try { if (JSON.stringify(f.look).length <= 2000) out.look = f.look; } catch { /* left out */ }
  }
  const eq = {};
  for (const s of FACE_GEAR) if (str(f.eq?.[s])) eq[s] = f.eq[s];
  if (Object.keys(eq).length) out.eq = eq;
  for (const k of ['form', 'monster', 'preset', 'bodyAs']) if (str(f[k])) out[k] = f[k];
  return out;
}
// A kept character's face: its own, or for a record from before faces were kept, read out of its save (once).
const faces = new Map();
export function keptFace(c) {
  if (!c) return null;
  if (c.face) return cleanFace(c.face);
  if (typeof c.data !== 'string') return null;
  const k = c.who + '|' + c.real;
  if (!faces.has(k)) {
    let f = null;
    try { f = faceOf(JSON.parse(unpackKept(c.data)).player); } catch { /* none */ }
    if (faces.size > 40) faces.clear();
    faces.set(k, f);
  }
  return faces.get(k);
}

// Other characters of yours a world keeps besides the one you played last: playing another character, or the
// same world on a device that has another character in it, never pushes one out (it is kept as one of these, the
// oldest dropped past ALTS_MAX). Before, a world kept one character a member: a phone that played a level 1
// character there after the PC's level 75 one had put her out of the world, so no other device could get her.
export const ALTS_MAX = 3;

// one kept character as it came over the link or out of a checkpoint, with nothing else in it, or null
function one(r) {
  if (!r || typeof r !== 'object' || typeof r.data !== 'string' || !r.data || r.data.length > KEEP_MAX) return null;
  if (!Number.isFinite(r.real) || typeof r.who !== 'string' || r.who.length > 120) return null;
  const face = cleanFace(r.face);
  return { who: r.who, real: r.real, name: String(r.name ?? '?').slice(0, 30), lvl: Math.max(1, Math.floor(+r.lvl || 1)), day: Math.max(1, Math.floor(+r.day || 1)), ...(face ? { face } : {}), data: r.data };
}
// (a member's kept record: their last-played character, and in `alts` their others) the same, cleaned, or null
export function cleanRecord(r) {
  const top = one(r);
  if (!top) return null;
  const alts = Array.isArray(r.alts) ? r.alts.map(one).filter((a) => a && a.who !== top.who).slice(0, ALTS_MAX) : [];
  return alts.length ? { ...top, alts } : top;
}
// Every character of a member's kept record, one each (its newest), the newest first.
export function keptAll(r) {
  r = cleanRecord(r);
  if (!r) return [];
  const { alts = [], ...top } = r;
  return joined([top, ...alts]);
}
function joined(list) {
  const by = new Map();
  for (const x of list) { const w = by.get(x.who); if (!w || x.real > w.real) by.set(x.who, x); }
  return [...by.values()].sort((a, b) => b.real - a.real).slice(0, 1 + ALTS_MAX);
}
const recordOf = (list) => (list.length > 1 ? { ...list[0], alts: list.slice(1) } : list[0] || null);

// Characters deleted from a world (Online, Delete: game/worldindex.js deleteChars), so no copy of one brings it
// back: S.coopGone (a checkpoint's `gone`) = { [member key]: { [who]: when deleted } }. A copy of a deleted character
// saved no later than that is dropped wherever it turns up (a save that still lists it, an older checkpoint, a
// host's welcome); played again after (a device that still has it as its own save), it is kept again.
export const GONE_MAX = 40; // deleted characters remembered per member
const goneAt = (gone, key, who) => { const at = gone?.[key]?.[who]; return Number.isFinite(at) ? at : -Infinity; };
export const isGone = (gone, key, c) => !!c && c.real <= goneAt(gone, key, c.who);
// (a `gone` as it came out of a checkpoint or a save: only members, numbers, the newest GONE_MAX each)
export function cleanGone(g, W) {
  const out = {};
  if (!g || typeof g !== 'object') return out;
  for (const [k, list] of Object.entries(g)) {
    if (W && !member(W, k)) continue;
    if (!list || typeof list !== 'object') continue;
    const e = Object.entries(list).filter(([who, at]) => typeof who === 'string' && who.length <= 120 && Number.isFinite(at))
      .sort((a, b) => b[1] - a[1]).slice(0, GONE_MAX);
    if (e.length) out[k] = Object.fromEntries(e);
  }
  return out;
}
// Add deletions to a world's save (each the later of the two), and drop what they delete from what it keeps.
export function mergeGone(S, g) {
  const add = cleanGone(g, S?.coop);
  if (!Object.keys(add).length) return false;
  const all = S.coopGone || {};
  for (const [k, list] of Object.entries(add)) for (const [who, at] of Object.entries(list)) all[k] = { ...(all[k] || {}), [who]: Math.max(at, goneAt(all, k, who)) };
  S.coopGone = cleanGone(all, S.coop);
  for (const k of Object.keys(S.coopKept || {})) {
    const left = keptAll(S.coopKept[k]).filter((c) => !isGone(S.coopGone, k, c));
    if (left.length) S.coopKept[k] = recordOf(left); else delete S.coopKept[k];
  }
  return true;
}

// Keep a member's characters in a world's save: each character the newer of the two.
export function putKept(S, key, r) {
  const add = keptAll(r).filter((c) => !isGone(S?.coopGone, key, c));
  if (!add.length || !S?.coop || !member(S.coop, key)) return false;
  const was = keptAll(S.coopKept?.[key]), now = joined([...was, ...add]);
  if (now.length === was.length && now.every((x, i) => x.who === was[i].who && x.real === was[i].real)) return false;
  (S.coopKept ||= {})[key] = recordOf(now);
  for (const k of Object.keys(S.coopKept)) if (!member(S.coop, k)) delete S.coopKept[k];
  return true;
}

// What a checkpoint of a shared world carries (worldsession.js): the members' kept characters, the newest first
// while they fit (a member's other characters left out before anyone's last-played one is). null: none.
export function keptOf(S) {
  const out = {};
  let n = 0;
  const list = Object.entries(S?.coopKept || {}).filter(([k]) => member(S.coop, k)).map(([k, r]) => [k, cleanRecord(r)]).filter(([, r]) => r).sort((a, b) => b[1].real - a[1].real);
  for (const [k, r] of list) {
    if (n + r.data.length > CHARS_MAX) continue;
    n += r.data.length;
    const { alts, ...top } = r;
    out[k] = top;
  }
  for (const [k, r] of list) {
    if (!out[k]) continue;
    for (const a of r.alts || []) {
      if (n + a.data.length > CHARS_MAX) continue;
      n += a.data.length;
      (out[k].alts ||= []).push(a);
    }
  }
  return n ? out : null;
}
// What a checkpoint carries of the deletions (worldsession.js): null when none.
export function goneOf(S) {
  const g = cleanGone(S?.coopGone, S?.coop);
  return Object.keys(g).length ? g : null;
}
// A checkpoint's kept characters into a world's save (worldsession.js restoreCheckpoint): each the newer of the two.
export function mergeKept(S, chars) {
  if (!chars || typeof chars !== 'object') return;
  for (const [k, r] of Object.entries(chars)) putKept(S, k, r);
}

// A kept character, unpacked into a save of this world, or null when it is not one. (A member's record opens as
// their last-played character.)
export function openKept(r, W) {
  r = one(r);
  if (!r) return null;
  try {
    const S = JSON.parse(unpackKept(r.data));
    if (!S?.player || S.coop?.id !== W.id || S.coop?.founder !== W.founder) return null;
    return S;
  } catch { return null; }
}

// Which character to play in a world this device has a save of, when the world keeps characters of yours (kept: your
// kept record, from a host's welcome or a shared world's checkpoint; real: when this device last saved the world).
//   - This device has none: your last-played one.
//   - The world has a newer save of this device's character: that.
//   - Another character of yours was played there since this device last saved it: ask(text) says whether to play
//     it (OK) instead, the newest first.
// Returns { S, left } (S: the chosen character's save, its part only, the world laid over it after; left: this
// device's own character as a kept character, to keep in the world when another is chosen), or null to play this
// device's own. Joining a host (coop.js mineOf) and resuming a shared world from its last checkpoint
// (ui/coopui.js resumeSharedWorld) both choose this way: before, resuming always played this device's own, so a
// level 1 character made on a phone stood in for the level 75 one played on the PC.
//   (seen: the characters of yours this device's save already knew the world keeps. One it never saw is asked
//   about too, however long ago it was played: the PC chose Mihe, leaving Aisha, whose last save was older than the
//   phone's, so the phone was never offered her.)
export function chooseKept(local, kept, W, real, ask, seen = null) {
  const all = keptAll(kept);
  if (!all.length) return null;
  if (!local) {
    // (a device with no save of this world: your last-played one, or, with several kept, the one you pick)
    const open = all.map((c) => [c, openKept(c, W)]).filter(([, S]) => S);
    for (let i = 0; i < open.length; i++) {
      if (i === open.length - 1 || ask(pickQuestion(open[i][0], open[i + 1][0], open.length, i + 2 === open.length))) return { S: open[i][1], left: null };
    }
    return null;
  }
  const mine = whoOf(local);
  for (const c of all) {
    if (c.who === mine || !(c.real > real || (seen && !seen.has(c.who)))) continue;
    const S = openKept(c, W);
    if (S && ask(keptQuestion(local, c))) return pickKept(local, kept, W, c.who, real);
  }
  return newerKept(local, kept, W, real);
}
// The world's newer save of this device's own character ({ S, left: null }), or null when this device's is the newest.
export function newerKept(local, kept, W, real) {
  const mine = whoOf(local), same = keptAll(kept).find((c) => c.who === mine && c.real > real), S = same && openKept(same, W);
  return S ? { S, left: null } : null;
}
// One character of yours the world keeps, by its mark (who), to play instead of this device's own (the Online card's
// "Play as"): { S, left } as chooseKept gives, or null when the world no longer keeps it.
export function pickKept(local, kept, W, who, real = 0) {
  const c = keptAll(kept).find((x) => x.who === who), S = c && openKept(c, W);
  if (!S) return null;
  if (!local || whoOf(local) === who) return { S, left: null };
  let left = null;
  try { left = record(JSON.stringify(local)); left.real = Math.min(left.real, real || left.real); } catch (e) { console.warn(e); }
  return { S, left };
}
// The marks of the characters of yours a save of a world knows the world keeps (chooseKept's seen).
export const seenKept = (S, key) => new Set(keptAll(S?.coopKept?.[key]).map((c) => c.who));
// Your other characters a world keeps, as this device last saw them (the Online card).
export function othersKept(S, key) {
  if (!S || !key) return [];
  const mine = whoOf(S);
  return keptAll(S.coopKept?.[key]).filter((c) => c.who !== mine);
}
const said = (c) => `${c.name} (level ${c.lvl}, Day ${c.day}, saved ${new Date(c.real).toLocaleString()})`;
function pickQuestion(c, next, n, last) {
  return `This world keeps ${n} characters of yours. The last one played: ${said(c)}.\n\nOK: play as ${c.name}. Cancel: ${last ? 'play as ' + said(next) : 'see the next one, ' + next.name}.\nThe world keeps them all: you can switch later (Online, Play as).`;
}
export function keptQuestion(local, kept) {
  const lvl = (c) => Object.values(c?.classes || {}).reduce((a, b) => a + (+b || 0), 0) || 1;
  const name = local.player?.name || 'this device\'s';
  const here = `${local.player?.name || 'a character'} (level ${lvl(local.player)}, Day ${Math.floor((local.t || 0) / 86400) + 1})`;
  return `This world also keeps another character of yours: ${said(kept)}, played on another device. This device has ${here}.\n\nOK: play as ${kept.name}. Cancel: play as ${name}.\nThe world keeps both: you can switch later (Online, Play as).`;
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

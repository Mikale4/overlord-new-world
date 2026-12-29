// The Ranked Ladder with the players of your party (docs/ONLINE.md, "A four of two players' characters"; owner: "why
// can't he make a ranked ladder team with us in it? for defense and offense? it's a way for us to fight in the arena
// together"). A four, for a defence or to fight with, can hold characters of the other players in your co-op party
// (game/coopparty.js): their own character and the companions in their party.
//
// - Who can be picked: each player's game says who is in their party (pg.ask, pg.team), as they look: that is all the
//   list needs. In a list of keys a friend's character is '@<their player's key>~player' or '@<key>~<companion's id>'.
// - Nobody's characters are used without their player's word: they are asked each time (call), and on a yes their game
//   sends copies as they are now (pg.yes). A copy knows whose it is (c.own).
// - A bout played by hand is shared between the games (game/coopbattle.js beginBout): each player commands their own.
//   Only the one who found it reports it, and it is their rating that moves; each player's own game pays its own player
//   (fought) and keeps what their own characters learned in it. "Just the result": pg.res says how it went.
import * as CH from '../rpg/character.js';
import * as ARN from '../rpg/arena.js';
import { withIds } from './pghouse.js';
// (nothing here may touch the page: pground.js is also read by the thread that fights bouts unseen, game/pgwork.js)
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const TEAM_FRESH = 20000; // who is in a friend's party is asked for again after this long
const ANSWER = 30000;     // how long a friend has to answer
const NEAR = 60;          // this close to the one who asks, nobody has to be brought to the arena

export const mateKey = (own, c) => `@${own}~${c.isPlayer ? 'player' : c.id}`;
// Whose a key is: a player's key, or null for one of yours.
export const ownerOf = (k) => (typeof k === 'string' && k[0] === '@' && k.includes('~') ? k.slice(1, k.lastIndexOf('~')) : null);
const idIn = (k) => k.slice(k.lastIndexOf('~') + 1);
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs[0] || '');

// Those of yours a friend can put in a four with theirs: you, and the companions in your party (those waiting somewhere
// too). Not one away with a caravan, nor one of the Tomb's people with you only for a piece of work.
export function partyRoster(g) {
  const S = g.S;
  return [S.player, ...(S.party || []).filter((id) => S.npcs?.[id]?.alive !== false).map((id) => S.companions[id])].filter((c) => c && !c.caravan && !c.mission);
}
// Copies of yours as they go to another player's game: fresh, and marked as yours.
export const lend = (chars, me) => chars.map((c) => ({ ...CH.freshen(JSON.parse(JSON.stringify(c))), own: me }));

export class LadderMates {
  constructor(P) {
    this.P = P; this.g = P.g; this.C = P.g.coop || null;
    this.teams = new Map(); // a friend's key -> { at, asked, chars: [as they look] }
    this.out = null;        // you asked, and wait: { id, S, need: Set, got: Map, ok }
    this.paid = new Set();  // the bouts of a friend's already paid here
    const C = this.C;
    if (!C?.on) return;
    C.on('pg.ask', (from) => { if (this.g.S && C.party.inParty(from)) C.send(from, { k: 'pg.team', chars: this.looks() }); });
    C.on('pg.team', (from, m) => { if (!C.party.inParty(from) || !Array.isArray(m.chars)) return; this.teams.set(from, { at: Date.now(), asked: Date.now(), chars: m.chars.filter((c) => c?.id && c.race) }); P.emit(); });
    C.on('pg.call', (from, m) => this.called(from, m));
    C.on('pg.yes', (from, m) => this.answered(from, m));
    C.on('pg.no', (from, m) => this.answered(from, m));
    C.on('pg.off', (from, m) => this.off(from, m));
    C.on('pg.res', (from, m) => { if (m.id && m.res) this.fought(from, m, m.res); });
    C.listen('left', (key) => { this.teams.delete(key); if (this.out?.need.has(key)) this.answered(key, { id: this.out.id, why: `${C.nameOf(key)} left the world.` }); });
    C.listen('reset', () => { this.teams.clear(); this.done(null); });
  }
  looks() { return partyRoster(this.g).map((c) => ({ ...this.C.sigOf(c), id: c.isPlayer ? 'player' : c.id, ...(c.isPlayer ? { isPlayer: true } : {}) })); }
  // The other players of your party: [{ key, name }]
  others() { return (this.C?.online && this.C.party?.others?.()) || []; }
  // A friend's character's name for a sentence: their player's, or the character's.
  nameOf(key) { return this.others().find((m) => m.key === key)?.name || this.C?.nameOf?.(key) || 'someone'; }
  // (while the ladder's tab is up) ask each friend's game who is with them, now and then
  look() {
    const now = Date.now(), here = new Set();
    for (const { key } of this.others()) {
      here.add(key);
      const T = this.teams.get(key);
      if (T && now - T.asked < TEAM_FRESH) continue;
      if (T) T.asked = now; else this.teams.set(key, { at: 0, asked: now, chars: null });
      this.C.send(key, { k: 'pg.ask' });
    }
    for (const k of [...this.teams.keys()]) if (!here.has(k)) this.teams.delete(k);
  }
  // What the picker shows: [{ key, name, chars: null while they are being asked, or [{ k, c }] }]
  groups() { return this.others().map(({ key, name }) => ({ key, name, chars: this.teams.get(key)?.chars?.map((c) => ({ k: mateKey(key, c), c })) || null })); }
  // A friend's character by key, as they look, or null.
  find(k) { const own = ownerOf(k); return own ? this.teams.get(own)?.chars?.find((c) => mateKey(own, c) === k) || null : null; }
  // Can this key still be picked? (yes while their player's game has not answered yet who is with them)
  live(k) { const own = ownerOf(k); return !!own && this.others().some((m) => m.key === own) && (!this.teams.get(own)?.chars || !!this.find(k)); }
  owners(keys) { return [...new Set((keys || []).map(ownerOf).filter(Boolean))]; }

  // ------------------------------------------------------------------ asking
  // Ask every friend whose characters are among keys. kind 'def' or 'fight'; o: { foe, play, arena, place }. Resolves
  // to { id, chars: Map key -> their copy, with: [ids], names: [...] }, or throws with why not.
  call(kind, keys, o = {}) {
    const C = this.C, g = this.g, owners = this.owners(keys), S = g.S;
    if (this.out) return Promise.reject(new Error('You are already waiting for an answer.'));
    const id = `${C.meKey}:${Date.now().toString(36)}`, p = g.player.body.pos;
    const at = { m: C.mapId(), x: p.x, y: p.y, z: p.z, r: g.player.yaw };
    const who = keys.map((k) => { const own = ownerOf(k); return { k, own, n: own ? this.find(k)?.name || '?' : this.P.charOf(k)?.name || '?' }; });
    return new Promise((ok, no) => {
      const out = this.out = { id, S, keys, need: new Set(owners), got: new Map(), ok, no };
      out.timer = setTimeout(() => this.done(`${list([...out.need].map((k) => this.nameOf(k)))} didn't answer.`), ANSWER + 3000);
      for (const key of owners) if (!C.send(key, { k: 'pg.call', id, kind, who, at, ...o })) { this.done(`${this.nameOf(key)} can't be reached.`); return; }
    });
  }
  answered(from, m) {
    const out = this.out;
    if (!out || out.id !== m.id || !out.need.has(from)) return;
    if (this.g.S !== out.S) { this.done('Another world was loaded.'); return; }
    if (!Array.isArray(m.chars)) { this.done(m.why ? String(m.why).slice(0, 160) : `${this.nameOf(from)} said no.`, from); return; }
    const mine = out.keys.filter((k) => ownerOf(k) === from), got = new Map(m.chars.filter((c) => c && typeof c === 'object').map((c) => [mateKey(from, c), { ...c, own: from }]));
    if (mine.some((k) => !got.has(k))) { this.teams.delete(from); this.done(`Someone you picked is no longer with ${this.nameOf(from)}. Pick again.`); return; }
    out.got.set(from, { got, with: Array.isArray(m.with) ? m.with.filter((x) => typeof x === 'string') : [] });
    out.need.delete(from);
    if (!out.need.size) this.done(null);
  }
  // Everyone has answered, or it came to nothing (why): those who said yes are told so.
  done(why, but = null) {
    const out = this.out;
    if (!out) return;
    this.out = null;
    clearTimeout(out.timer);
    if (why || out.need.size) {
      for (const k of this.owners(out.keys)) if (k !== but) this.C.send(k, { k: 'pg.off', id: out.id });
      out.no(new Error(why || 'It was called off.'));
      return;
    }
    const chars = new Map(), ids = new Set();
    for (const a of out.got.values()) { for (const [k, c] of a.got) chars.set(k, c); for (const x of a.with) ids.add(x); }
    out.ok({ id: out.id, chars, with: [...ids], keys: this.owners(out.keys) });
  }
  // (the one who asked) the bout could not begin after all: those who said yes are let go
  cancel(id, keys) { for (const k of keys) this.C.send(k, { k: 'pg.off', id }); }

  // ------------------------------------------------------------------ being asked
  called(from, m) {
    const g = this.g, C = this.C, B = C.battle, name = C.nameOf(from), fight = m.kind === 'fight', id = m.id;
    const no = (why) => C.send(from, { k: 'pg.no', id, why });
    const hands = fight && m.play; // (a bout played by hand takes you into it)
    const free = () => C.online && C.party.inParty(from) && g.S && !g.S.dead && !g.S.coopDown && g.mode !== 'battle' &&
      (!hands || (['explore', 'menu', 'dialogue'].includes(g.mode) && !g.scenes?.active && !g.aboard && !B.trip));
    if (!free() || this.asked || !g.ui.coopPrompt || !Array.isArray(m.who)) { no(`${C.meName} is busy right now.`); return; }
    const mine = m.who.filter((w) => w?.own === C.meKey), picked = () => { const R = partyRoster(g); return mine.map((w) => R.find((c) => (c.isPlayer ? 'player' : c.id) === idIn(w.k))).filter(Boolean); };
    if (!mine.length || picked().length !== mine.length) { no(`Someone picked is no longer with ${C.meName}.`); C.send(from, { k: 'pg.team', chars: this.looks() }); return; }
    const yours = list(mine.map((w) => (idIn(w.k) === 'player' ? 'you' : esc(w.n)))), rest = list(m.who.filter((w) => w?.own !== C.meKey).map((w) => esc(w.n)));
    const p = g.player.body.pos, at = m.at, near = at && at.m === C.mapId() && Number.isFinite(at.x) && Math.hypot(at.x - p.x, at.z - p.z) < NEAR;
    const remote = !near && !!(g.tomb || g.city?.road || g.city?.estate || !at || !(at.m === 'world' || String(at.m).startsWith('city:')));
    const go = !hands || near ? '' : remote ? ' You fight from where you are.' : ` You are taken to ${esc(m.place || 'the arena')} and stay there afterward.`;
    const text = fight
      ? `<b>${esc(name)}</b> asks for ${yours} on the Ranked Ladder, ${hands ? 'to fight side by side' : 'fought out on Auto'}${rest ? ` with ${rest}` : ''}, against <b>${esc(m.foe || 'their opponent')}</b>.${go}`
      : `<b>${esc(name)}</b> asks to put ${yours} up in a defence on the Ranked Ladder${rest ? ` with ${rest}` : ''}. Copies stand there as you are now, even while you are away. Nothing of yours can be lost.`;
    this.asked = id;
    this.unask = g.ui.coopPrompt(text, fight ? 'Fight' : 'Agree', 'Not now', (yes) => {
      if (this.asked !== id) return;
      this.asked = this.unask = null;
      const chars = picked();
      if (!yes) { no(`${C.meName} said not now.`); return; }
      if (!free() || chars.length !== mine.length) { no(`${C.meName} is busy right now.`); return; }
      if (hands) {
        g.ui.close?.(true);
        if (g.mode === 'dialogue') g.endTalk?.();
        g.mode = 'rally';
        g.input?.clearMove?.();
        const trip = B.trip = { from, id, at, remote: remote || near, bout: true };
        trip.timer = setTimeout(() => B.releaseTrip(), 26000);
        g.ui.toast('Waiting for the bout to start…', 2500);
      }
      if (!C.send(from, { k: 'pg.yes', id, chars: lend(chars, C.meKey), with: withIds(g.S) }) && hands) B.releaseTrip();
    }, ANSWER);
  }
  off(from, m) {
    if (this.asked === m.id) { this.unask?.(); this.asked = this.unask = null; }
    const B = this.C.battle;
    if (B.trip?.bout && B.trip.from === from && B.trip.id === m.id) { B.releaseTrip(); this.g.ui.toast('The bout was called off.', 3000); }
  }

  // ------------------------------------------------------------------ afterwards, on the friend's own game
  // A bout of another player's that yours fought in is over: your pay, and what your own learned. Once a bout. The fame
  // and marks are those of a ranked bout of your own, and it counts as one of the day's that pay (pground.js
  // rankedFame); once the day's are used up, a friend's pay nothing. m: { id, foe, arena }; res: { winner, rounds,
  // decision, tally }.
  fought(from, m, res) {
    const g = this.g, S = g.S;
    if (!S || !res?.winner || this.paid.has(m.id)) return;
    this.paid.add(m.id);
    const won = res.winner === 'a', at = ARN.ARENAS[m.arena] ? m.arena : this.P.home, A = ARN.ARENAS[at], name = this.C.nameOf(from), foe = m.foe || 'their opponent';
    const what = `${won ? `You and ${name} beat ${foe}` : `${foe} beat you and ${name}`} on the Ranked Ladder${res.decision ? ' on the judges\' decision' : ''}, after ${res.rounds} round${res.rounds === 1 ? '' : 's'}`;
    const F = this.P.payFor(won, true);
    if (!F) g.journal(`${what}. (Your fifteen ranked fights of the day have paid already, so this one paid nothing.)`, true);
    else if (won) { const got = ARN.won(S, at, { fame: F.fame, marks: F.marks, mode: 'ranked' }); g.journal(`${what}: at ${A.short} ${got.marks} marks${got.fame ? ` and +${got.fame} fame` : ''}.`, true); }
    else { ARN.lost(S, at, { mode: 'ranked', lostFame: F.fame }); g.journal(`${what}${F.fame ? `: +${F.fame} fame at ${A.short} for a fight well fought` : ''}.`, true); }
    this.P.learned(res.tally, partyRoster(g), won, (c) => mateKey(this.C.meKey, c));
    g.autosave?.('ranked ladder', true);
  }
  // (the friend) into the bout, as the battle comes (game/coopbattle.js gotStart): on the same sand, or on a level floor
  // where you are; back at the arena when it is over.
  enter(b, from, m) {
    const g = this.g, id = m.bout?.arena || null;
    b.meta.spectate = { note: 'a bout on the Ranked Ladder', ...m.bout, side: this.C.nameOf(from), bell: true, from: null, play: true };
    g.seatAtBout(b, id);
    const there = !!b.meta.arena;
    b.onEnd = (res) => { this.fought(from, { id: m.invite, foe: m.bout?.foe, arena: id }, res); if (there && !g.ui.modal && g.arenaReturn?.(id)) this.aside(); };
  }
  // Back at the arena both of you are put at the same spot: a pace and a half to one side of the other, on level ground.
  aside() {
    const g = this.g, p = g.player.body.pos, yaw = g.player.yaw;
    for (const s of [1.5, -1.5]) {
      const x = p.x + Math.cos(yaw) * s, z = p.z - Math.sin(yaw) * s, y = g.world?.surfaceY?.(Math.floor(x), Math.floor(z), Math.floor(p.y), 2, 2);
      if (y == null || Math.abs(y - p.y) > 0.6) continue;
      g.placePlayer({ x: x - 0.5, y, z: z - 0.5 }, yaw);
      return;
    }
  }
}

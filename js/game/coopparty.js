// Parties between players in a co-op world (docs/ONLINE.md, "Parties between players").
//
// A party has a leader and the players with them. Every member's game keeps the party as the leader's game last told
// it; the leader's game decides who is in it and how much room each has. A player takes one place in the party, as an
// NPC does, under the leader's normal capacity (Game.maxParty: you plus 3, plus one with a guild or lair, plus the
// barracks); the companions a player brings come only while there is room, and the rest wait (at their home if they
// have one, otherwise where they stand) until their player leaves the party. The characters a member hired (players
// away: game/coophire.js) count among what they bring. Movement is independent.
// Nearby members may follow a teleport or trip abroad by accepting a prompt. Anyone can
// leave at any time; if the leader goes (leaves, or drops out of the world), the next member leads.
import { CITY_MAPS } from '../rpg/travel.js';

const FOLLOW_NEAR = 40; // members within this many metres of the leader when the leader went may follow
const ASK_FOR = 60000; // an invitation not answered in a minute lapses

export class CoopParty {
  constructor(g, C) {
    this.g = g; this.C = C;
    this.p = null; // { id, leader, members: [{ key, name, comps }], free, cap }: comps, how many companions each may
    // bring (the leader's own: how many are with them); free, places left; cap, how many the party can be in all
    this.asked = new Map(); // key -> when you invited them or asked to join them (the answer is only taken then)
    C.on('p.invite', (from, m) => this.gotInvite(from, m, 'invite'));
    C.on('p.ask', (from, m) => this.gotInvite(from, m, 'ask'));
    C.on('p.yes', (from, m) => this.gotYes(from, m));
    C.on('p.no', (from, m) => this.gotNo(from, m));
    C.on('p.state', (from, m) => this.gotState(from, m));
    C.on('p.leave', (from) => this.gotLeave(from));
    C.on('p.go', (from, m) => this.gotGo(from, m));
    C.on('p.comps', (from, m) => this.gotComps(from, m));
    C.on('p.bring', (from, m) => this.gotBring(from, m));
    C.listen('left', (key) => this.gone(key));
    C.listen('reset', () => this.clear());
  }
  get me() { return this.C.meKey; }
  get leader() { return !!this.p && this.p.leader === this.me; }
  inParty(key) { return !!this.p?.members.some((m) => m.key === key); }
  // the other players in your party
  others() { return (this.p?.members || []).filter((m) => m.key !== this.me); }
  // ------------------------------------------------------------------ room
  // The leader's places taken by the players with them and what they bring (Game.maxParty counts these off the
  // leader's own room); a member's own room is what the leader gave them.
  taken() { return this.leader ? this.others().reduce((s, m) => s + 1 + (m.comps || 0), 0) : 0; }
  myComps() { return this.p && !this.leader ? this.p.members.find((m) => m.key === this.me)?.comps ?? 0 : null; }
  // (a member) the places the leader has still free: a companion you take on now can have one (gotComps)
  free() { return this.p && !this.leader ? this.p.free || 0 : 0; }
  // the places the characters you hired take (game/coophire.js): they count among what you bring
  hired() { return this.C.hire?.placesTaken?.() || 0; }
  // companions with you now (not waiting somewhere, not away with a caravan)
  activeComps() { const S = this.g.S; return S.party.filter((id) => { const c = S.companions[id]; return c && !c.waitAt && !c.caravan; }); }
  // Room in your party for another player: free places under your full capacity (one for them, the rest for theirs).
  room() {
    const g = this.g, cap = g.maxParty() + this.taken(); // (maxParty already counts the players off: added back)
    return cap - this.activeComps().length - this.taken();
  }

  // How many are in the party, and how many it can hold: { n, cap } (everyone counted, players and companions).
  size() {
    const cap = this.leader ? this.cap() : this.p?.cap || 0, free = this.leader ? Math.max(0, this.room()) : this.free();
    return { n: Math.max(0, cap - free), cap };
  }
  cap() { return this.g.maxParty() + this.taken() + 1; }
  // The party as its other members' games are told it.
  told() { return { ...this.p, members: this.p.members.map((m) => (m.key === this.me ? { ...m, comps: this.activeComps().length } : m)), free: Math.max(0, this.room()), cap: this.cap() }; }
  // The others in your party, as the HUD and the Party page show them: each player, then the companions with them.
  // [{ key, name, leader, chars: [{ id, c: how they look (or null), name, lvl, hp, max }] }]
  mates() {
    return this.others().map((m) => {
      const R = this.C.person(m.key), look = (id) => (id === 'player' ? R?.char : R?.vc?.[id]) || null;
      const chars = (R?.vit || [['player', R?.char?.lvl || 0, 1, 1]]).map(([id, lvl, hp, max]) => ({ id, c: look(id), name: look(id)?.name || (id === 'player' ? m.name : 'A companion'), lvl, hp, max }));
      return { key: m.key, name: m.name, leader: this.p.leader === m.key, mode: R?.av?.mode || '', chars };
    });
  }

  // ------------------------------------------------------------------ asking
  // Invite a player into your party (you lead it, or you are on your own).
  invite(key) {
    if (this.p && !this.leader) return 'Only the leader of your party can invite others.';
    if (this.inParty(key)) return `${this.C.nameOf(key)} is in your party already.`;
    if (this.room() < 1) return `Your party is full. Send a companion to wait (Party menu), or let a player go, to make room.`;
    this.asked.set(key, Date.now());
    this.C.send(key, { k: 'p.invite' });
    return null;
  }
  // Ask to join a player's party (theirs, or the one they are in: the ask goes to its leader).
  ask(key) {
    if (this.p) return 'Leave your party first.';
    const lead = this.C.person(key)?.av?.pl || key;
    this.asked.set(lead, Date.now());
    this.C.send(lead, { k: 'p.ask', comps: this.activeComps().length });
    return null;
  }
  gotInvite(from, m, kind) {
    const name = this.C.nameOf(from), g = this.g;
    if (kind === 'invite' && this.p) { this.C.send(from, { k: 'p.no', why: `${this.C.meName} is in a party already.` }); return; }
    if (kind === 'ask' && this.p && !this.leader) { this.C.send(from, { k: 'p.no', why: `${this.C.meName} doesn't lead their party.` }); return; }
    const text = kind === 'invite' ? `<b>${esc(name)}</b> invites you to their party.` : `<b>${esc(name)}</b> asks to join your party${m.comps ? ` (with ${m.comps} companion${m.comps > 1 ? 's' : ''})` : ''}.`;
    g.ui.coopPrompt?.(text, kind === 'invite' ? 'Join' : 'Let in', 'No', (yes) => {
      if (!this.C.online) return;
      if (!yes) { this.C.send(from, { k: 'p.no', why: kind === 'invite' ? `${this.C.meName} said no.` : `${this.C.meName} didn't take you into their party.` }); return; }
      if (kind === 'invite') { if (this.p) { g.ui.toast('Leave your party first.'); return; } this.asked.set(from, Date.now()); this.C.send(from, { k: 'p.yes', comps: this.activeComps().length }); }
      else this.add(from, m.comps || 0);
    }, ASK_FOR);
  }
  // A player you hired who is here joins your party: yours, or through its leader when you are a member of one
  // (their place is one of the leader's free places; game/coophire.js).
  bring(key, comps) {
    if (!this.p || this.leader) { this.add(key, comps); return; }
    this.C.send(this.p.leader, { k: 'p.bring', key, comps: comps | 0 });
  }
  // (the leader) a member brings in a player they hired (who agreed to this party: gotState takes it only if they did)
  gotBring(from, m) {
    if (!this.leader || !this.inParty(from)) return;
    const key = String(m.key || '');
    if (!key || this.inParty(key)) return;
    if (this.room() < 1) { this.C.send(from, { k: 'p.no', why: `${this.C.meName}'s party has no free place for ${this.C.nameOf(key)}.` }); }
    this.add(key, m.comps | 0);
  }
  // they said yes to your invitation
  gotYes(from, m) {
    const t = this.asked.get(from);
    if (!t || Date.now() - t > ASK_FOR * 1.5) return;
    this.asked.delete(from);
    this.add(from, m.comps || 0);
  }
  gotNo(from, m) { this.asked.delete(from); this.g.ui.toast(m.why || `${this.C.nameOf(from)} said no.`, 4000); }
  // (the leader) a player into the party: one place for them, and as many of their companions as there is room for
  add(key, comps) {
    if (this.p && !this.leader) { this.C.send(key, { k: 'p.no', why: 'The party has a new leader: ask them.' }); return; }
    if (!this.C.person(key)) return;
    const room = this.room();
    if (room < 1) { this.C.send(key, { k: 'p.no', why: `${this.C.meName}'s party is full.` }); this.g.ui.toast('Your party is full: they could not join.'); return; }
    if (!this.p) this.p = { id: this.me + ':' + Date.now().toString(36), leader: this.me, members: [{ key: this.me, name: this.C.meName, comps: 0 }] };
    if (this.inParty(key)) return;
    const n = Math.max(0, Math.min(comps | 0, room - 1));
    this.p.members.push({ key, name: this.C.nameOf(key), comps: n });
    this.g.journal(`${this.C.nameOf(key)} joins your party${comps > n ? `, with ${n ? `${n} of their ${comps} companions` : 'none of their companions'} (no more room)` : ''}.`, true);
    this.tell();
  }
  // (the leader) everyone in the party is told how it stands now
  tell() {
    if (!this.leader) return;
    if (this.p.members.length < 2) { this.p = null; this.changed(); return; }
    this.toldRoom = this.room();
    for (const m of this.others()) this.C.send(m.key, { k: 'p.state', p: this.told() });
    this.changed();
  }
  // (the leader) a member's companions with them changed (they hired someone, sent one away): room for as many as
  // the party still has places for
  gotComps(from, m) {
    if (!this.leader) return;
    const mem = this.p.members.find((x) => x.key === from);
    if (!mem) return;
    const n = Math.max(0, Math.min(m.n | 0, mem.comps + Math.max(0, this.room())));
    if (n === mem.comps) { if ((m.n | 0) > n) this.C.send(from, { k: 'p.state', p: this.told() }); return; }
    mem.comps = n;
    this.tell();
  }
  // How the party stands, from its leader. Taken only from the one who leads it, or from the one who led it and
  // hands it on (handOver); a new party only if you asked to be in it or said yes to it.
  gotState(from, m) {
    const p = m.p, cur = this.p;
    if (!p?.id || !Array.isArray(p.members)) return;
    const handing = !!cur && cur.leader === from && cur.id === p.id;
    if (p.leader !== from && !handing) return;
    const out = () => { if (cur && cur.leader === from) { this.p = null; this.changed(); this.g.ui.toast(`You are no longer in ${this.C.nameOf(from)}'s party.`, 4000); } };
    if (p.members.length < 2 || !p.members.some((x) => x.key === this.me)) { out(); return; }
    const fresh = !cur || cur.id !== p.id;
    if (fresh) {
      const t = this.asked.get(from);
      if (!t || Date.now() - t > ASK_FOR * 1.5) return;
      this.asked.delete(from);
    }
    this.p = { id: String(p.id), leader: String(p.leader), free: Math.max(0, p.free | 0), cap: Math.max(0, p.cap | 0), members: p.members.map((x) => ({ key: String(x.key), name: String(x.name || '').slice(0, 20), comps: Math.max(0, x.comps | 0) })) };
    if (fresh) this.g.journal(`You join ${this.C.nameOf(from)}'s party.`, true);
    else if (handing && this.p.leader === this.me && p.leader !== from) this.g.journal(`${this.C.nameOf(from)} left the party: you lead it now.`, true);
    this.changed();
  }
  // ------------------------------------------------------------------ leaving
  leave() {
    if (!this.p) return;
    const lead = this.p.leader;
    if (this.leader) this.handOver(this.me);
    else this.C.send(lead, { k: 'p.leave' });
    this.p = null;
    this.g.journal('You leave the party.', true);
    this.changed();
  }
  // (the leader) let a player go
  letGo(key) {
    if (!this.leader || !this.inParty(key) || key === this.me) return;
    this.p.members = this.p.members.filter((m) => m.key !== key);
    this.C.send(key, { k: 'p.state', p: { ...this.p, members: this.p.members } });
    this.g.journal(`${this.C.nameOf(key)} leaves your party.`);
    this.tell();
  }
  gotLeave(from) {
    if (!this.leader || !this.inParty(from)) return;
    this.p.members = this.p.members.filter((m) => m.key !== from);
    this.g.journal(`${this.C.nameOf(from)} leaves your party.`, true);
    this.tell();
  }
  // (the leader going) the next member leads what is left: everyone left is told so by the one who led it
  handOver(goingKey) {
    const rest = this.p.members.filter((m) => m.key !== goingKey);
    const np = rest.length < 2 ? { id: this.p.id, leader: this.me, members: [] } : { id: this.p.id, leader: rest[0].key, members: rest };
    for (const m of rest) if (m.key !== this.me) this.C.send(m.key, { k: 'p.state', p: np });
  }
  // a player dropped out of the world: out of the party; if they led it, the next member leads
  gone(key) {
    if (!this.p || !this.inParty(key)) return;
    const member = this.p.members.find(m => m.key === key);
    this.g.ui.toast?.(`${member.name} disconnected and left the party.`, 5000);
    const wasLeader = this.p.leader === key;
    this.p.members = this.p.members.filter((m) => m.key !== key);
    if (wasLeader) {
      this.p.leader = this.p.members[0]?.key;
      if (this.p.members.length < 2) this.p = null;
      else if (this.p.leader === this.me) { this.g.journal(`${this.C.nameOf(key)} is gone: you lead the party now.`, true); this.tell(); return; }
    } else if (this.p.members.length < 2) this.p = null;
    if (this.leader) this.tell(); else this.changed();
  }
  clear() { this.last = this.pending = null; if (this.p) { this.p = null; this.changed(); } this.asked.clear(); }
  // After any change: companions over the room you have wait; those set aside come back when there is room again.
  changed() {
    const g = this.g, S = g.S;
    if (S) {
      const room = this.myComps(); // null: you lead, or you are on your own
      // (the leader's free places: theirs to take, gotComps; less the places your stand-ins take, game/coophire.js)
      const allow = room == null ? null : Math.max(0, room + this.free() - this.hired());
      const active = this.activeComps();
      if (allow != null && active.length > allow) {
        const home = !!(S.house || g.landManor?.());
        for (const id of active.slice(allow)) { g.companionWait(id, home ? 'home' : null); S.companions[id].coopAside = true; }
        g.entities.syncCompanions?.();
      } else {
        let free = g.maxParty() - active.length;
        for (const id of S.party) {
          const c = S.companions[id];
          if (!c?.coopAside || free <= 0) continue;
          c.coopAside = false; c.waitAt = null; free--;
          g.journal(`${c.name} is back with you.`);
        }
        g.entities.syncCompanions?.();
      }
    }
    g.ui.coopChanged?.();
    g.ui.partyChanged?.();
  }

  // ------------------------------------------------------------------ where the leader goes
  // (the leader, every frame) a jump (teleport) or another map: offer nearby members a chance to follow
  watch() {
    if (!this.leader || !this.g.S) return;
    const g = this.g, p = g.player.body.pos, m = this.C.mapId();
    const L = this.last;
    this.last = { m, x: p.x, y: p.y, z: p.z };
    if (!L || g.mode === 'battle') return;
    if (L.m === m && Math.hypot(p.x - L.x, p.z - L.z) < 30) return;
    this.C.send('*', { k: 'p.go', pid: this.p.id, m, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), r: +g.player.yaw.toFixed(2), from: L, place: g.placeName() });
  }
  gotGo(from, m) {
    if (!this.p || this.p.leader !== from || m.pid !== this.p.id) return;
    const g = this.g, p = g.player.body.pos, here = this.C.mapId();
    const name = this.C.nameOf(from);
    // (there already: back from a Ranked bout fought together, both of you stand at the arena again)
    if (here === m.m && Math.hypot(p.x - m.x, p.z - m.z) < 30) return;
    // only those who were with the leader: on the map they left, near where they stood
    if (here !== m.from?.m || Math.hypot(p.x - m.from.x, p.z - m.from.z) > FOLLOW_NEAR) { g.ui.toast(`${name} (your party's leader) went to ${m.place}.`, 4000); return; }
    if (g.mode !== 'explore' || g.ui.modalOpen?.()) return;
    g.ui.coopPrompt?.(`Travel with ${esc(name)} to ${esc(m.place)}?`, 'Follow', 'Stay', yes => {
      if (!yes || this.p?.id !== m.pid || this.p.leader !== from || g.mode !== 'explore') return;
      this.pending = { m, from, until: performance.now() + 5000 };
      this.tryGo();
    }, 15000);
  }
  // (each frame while one is waiting) go, once you are free to: not in a fight, a conversation or a scene
  tryGo() {
    const P = this.pending, g = this.g;
    if (!P) return;
    if (performance.now() > P.until) { this.pending = null; return; }
    if (g.mode !== 'explore' || g.ui.modalOpen?.()) return;
    this.pending = null;
    const why = this.follow(P.m);
    const name = this.C.nameOf(P.from);
    if (why) g.ui.toast(`${name} went to ${P.m.place}. ${why}`, 5000);
    else g.journal(`You go with ${name}, your party's leader, to ${P.m.place}.`, true);
  }
  // Take your character to where the leader is now: on the borderlands' map, or a foreign city's streets.
  follow(m) {
    const g = this.g, S = g.S, at = { x: m.x - 0.5 + 1.2, y: m.y, z: m.z - 0.5 + 0.6 };
    if (g.tomb) return 'You cannot follow from inside the Tomb.';
    if (g.city?.road || g.city?.estate) return 'You cannot follow from where you are.';
    if (m.m === 'world') {
      if (g.city) { S.abroad = null; g.leaveCity(); }
      g.placePlayer(at, m.r);
      g.r.updateChunks(g.world, g.player.body.pos.x, g.player.body.pos.z, 400);
      return null;
    }
    if (m.m.startsWith('city:')) {
      const region = m.m.slice(5);
      if (!CITY_MAPS[region]) return 'You cannot follow there.';
      if (!g.city) { const p = g.player.body.pos; S.pos = { x: p.x, y: p.y, z: p.z, yaw: g.player.yaw }; S.edits = g.world.serializeEdits(); }
      else (S.cityEdits ||= {})[g.city.region] = g.world.serializeEdits();
      S.abroad = { region, since: S.t, mode: 'party', court: false };
      S.discovered['abroad_' + region] ||= S.t;
      g.enterCity(region, { x: at.x + 0.5, y: m.y, z: at.z + 0.5, yaw: m.r });
      return null;
    }
    if (m.m === 'tomb') return 'Nobody follows anyone into the Tomb.';
    if (m.m.startsWith('estate:')) return 'Their land is theirs: you cannot follow them there.';
    if (m.m.startsWith('road:')) return 'They took the long road: you cannot follow them onto it.';
    return 'You cannot follow there.';
  }
  update() {
    this.watch();
    if (this.pending) this.tryGo();
    if (!this.p || !this.g.S) { this.sentComps = null; return; }
    // a member whose companions with them changed tells the leader (room for them: gotComps); a leader whose free
    // places changed (a companion of theirs hired or sent away) tells everyone
    if (!this.leader) { const n = this.activeComps().length + this.hired(); if (n !== this.sentComps) { this.sentComps = n; this.C.send(this.p.leader, { k: 'p.comps', n }); } }
    else if (this.room() !== this.toldRoom) this.tell();
  }
  // what your avatar tells the others about your party (the leader's key: whom to ask to join it)
  tag(a) { if (this.p) { a.pl = this.p.leader; a.pid = this.p.id; } }
}
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }

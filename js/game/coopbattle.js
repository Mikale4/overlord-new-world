// Battles together in a co-op world (docs/ONLINE.md, "Battles").
//
// A fight belongs to the player who started it: their game (the battle's owner) builds it as in solo, with the other
// players of their party who accept (each with their own character and the companions with them), and sends the
// whole battle to their games. From then on every game plays the same fight: the engine (rpg/combat.js) is
// deterministic, its dice a seeded RNG, so the enemies' turns are worked out alike on every game; what the players do
// on their turns (battleview.js order) goes to the owner, who numbers everyone's orders into one sequence and sends
// each to every game in the fight, which plays them in that order. After every order each game checks the battle
// against the owner's; one that has drifted is sent the owner's battle as it stands and goes on from there.
//
// When the turns next in line belong to different players (one each, on one side, units they command themselves),
// the engine opens them together (combat.js openTogether, Battle.open): each player chooses for their own at the same
// time, and their orders are still numbered by the owner and played in that one order everywhere. An order for an
// open turn that was made before another player's order was played is still taken (together() below): the checks
// after each order catch any game that played it differently.
//
// Each player commands their own character and companions (a unit's owner is its player's key) and uses their own
// bag. A player who does nothing for 2 minutes on their turn (each open turn timed on its own) has it played by Auto,
// which goes on playing for them until they touch the controls again; one who drops out of the world is played by Auto to the end. Another player
// nearby can join a fight already on (they arrive at its edge) or watch it. A player who breaks away goes alone; the
// fight goes on for the rest. Afterwards each game pays its own player: full XP for every kill (no split), the coin
// split evenly between the players, the items dealt out in turn.
import { invRemove, freshen } from '../rpg/character.js';
import { deploy, tellInside } from '../rpg/frames.js';
import { Battle, unitFromChar, makeNeutral } from '../rpg/combat.js';
import { esc } from '../ui/dom.js';
import { ITEMS } from '../data/items.js';
import { packBattle, unpackBattle, packUnit, unpackUnit } from '../rpg/battlepack.js';
export { packUnit, unpackUnit };
import * as TU from '../sim/teamup.js';
import * as CM from '../sim/commission.js';

const IDLE_AUTO = 120000, AUTO_SOON = 1500;
// fights that are someone's own business: a duel, a bout in the arena, the war, the story's set pieces
const PRIVATE = ['solo', 'duel', 'arena', 'spectate', 'spar', 'war', 'cine', 'tomb', 'riot', 'raid', 'workers', 'deep', 'berkana', 'nazarick', 'lethal', 'coopPvp', 'coopAway'];

export class CoopBattle {
  constructor(g, C) {
    this.g = g; this.C = C;
    this.q = []; // orders come in, waiting to be played: { n, c }
    this.hashes = new Map(); this.ownerHashes = new Map();
    C.on('b.partyWatch', (from, m) => {
      const free = () => C.online && C.party.inParty(from) && g.mode === 'explore' &&
        !g.scenes?.active && g.S && !g.S.dead && !g.S.coopDown;
      if (!free() || !m.bid || !m.owner || this.offer) return;
      g.ui.coopPrompt(`Watch ${esc(C.nameOf(from))} fight another player?`, 'Watch', 'Decline', yes => {
        if (yes && free()) C.send(m.owner, {k:'b.join', bid:m.bid, watch:true});
      }, 20000);
    });
    C.on('b.invite', (from, m) => this.invite(from, m));
    C.on('b.answer', (from, m) => this.answer(from, m));
    C.on('b.cancel', (from, m) => { if (this.trip?.from === from && this.trip.id === m.id) this.releaseTrip(); });
    C.listen('left', key => {
      if (this.trip?.from === key) this.releaseTrip();
      if (this.offer?.from === key) this.offer = null;
      if (this.call) {
        this.call.waiting.delete(key);
        this.call.accepted = this.call.accepted.filter(j => j.key !== key);
        if (!this.call.waiting.size) this.finishCall();
      }
    });
    C.listen('reset', () => {
      this.offer = null;
      this.releaseTrip();
      if (this.call) { this.call.accepted = []; this.finishCall(); }
    });
    C.on('b.final', (from,m) => this.gotFinal(from,m));
    C.on('b.start', (from, m) => this.gotStart(from, m));
    C.on('b.req', (from, m) => this.gotReq(from, m));
    C.on('b.o', (from, m) => this.gotOrder(from, m));
    C.on('b.turn', (from, m) => this.gotTurn(from, m));
    C.on('b.h', (from, m) => this.gotHash(from, m));
    C.on('b.need', (from, m) => this.gotNeed(from, m));
    C.on('b.join', (from, m) => this.gotJoin(from, m));
    C.on('b.bye', (from, m) => this.gotBye(from, m));
    C.on('b.owner', (from, m) => this.gotOwner(from, m));
    C.on('b.no', (from, m) => this.g.ui.toast(m.why || 'You could not join that fight.', 4000));
    C.on('b.back', (from, m) => { const cb = this.g.battle?.coop; if (cb && cb.owner === this.me && m.bid === cb.bid) cb.auto.delete(from); });
    C.listen('left', (key) => this.gone(key));
    (C.ticks ||= []).push(() => this.tick());
    // the player menu (ui/coopui.js openPlayerMenu): into another player's fight, or watching it
    (C.menu ||= []).push((key, R) => {
      if (R.av?.mode !== 'battle' || this.g.mode === 'battle') return [];
      const name = R.name, go = (watch) => { const why = this.askJoin(key, watch); this.g.ui.toast(why || (watch ? `Asking to watch ${name}'s fight…` : `Asking to join ${name}'s fight…`), 3000); };
      return [{ label: `Join ${name}'s fight`, fn: () => go(false) }, { label: `Watch ${name}'s fight`, fn: () => go(true) }];
    });
    (C.tags ||= []).push((a) => {
      const g = this.g, b = g.battle;
      if (b && g.mode === 'battle') {
        a.bt = b.coop?.bid || 'solo'; a.bo = b.coop?.owner || this.C.meKey;
        // what they are fighting, for the Ranked Ladder's page (ui/pgui.js); br: a Ranked bout, which can be watched from any arena
        if (b.title && !b.coop?.watch) a.bn = String(b.title).slice(0, 80);
        if (b.meta?.spectate) { if (b.meta.spectate.practice) delete a.br; else if (b.meta.spectate.play) a.br = 1; else delete a.bn; } // (a practice among your own is no Ranked bout)
      }
    });
  }
  get me() { return this.C.meKey; }
  get view() { return this.g.battleView; }

  // ------------------------------------------------------------------ kits
  // What another game needs to put you and yours into a fight it starts: your character and the companions with you,
  // as they are, and the things in your bag a fight can use. Sent when you agree to join.
  kit() {
    const g = this.g, S = g.S;
    const bag = (S.inv || []).filter((s) => ITEMS[s.id]?.use?.battle && s.n > 0).map((s) => ({ id: s.id, n: s.n }));
    // and who else fights beside you on their own judgement (Game.battleAllies): a team out on a job with you, the
    // adventurers you commissioned (with how far they will go: CM.joins)
    const helper = (n, hired) => {
      const u = TU.unitFor(S, n, 'ally'), C = hired ? CM.contract(S, n.id) : null;
      return { id: n.id, ref: JSON.parse(JSON.stringify(u.ref)), hired: hired ? 1 : 0, caution: C?.caution || 0, lvl: n.lvl || 1 };
    };
    const helpers = g.tomb ? [] : [...TU.withYou(S).map((n) => helper(n, false)), ...CM.hiredIds(S).map((id) => S.npcs[id]).filter((n) => n && n.alive !== false).map((n) => helper(n, true))];
    // and the characters of players away you hired (game/coophire.js): named by their contracts, which the game whose
    // fight it is reads for itself
    const stands = g.tomb ? [] : (this.C.hire?.standIns?.() || []).map((j) => j.id);
    return { chars: g.partyChars().map((c) => JSON.parse(JSON.stringify(c))), bag, helpers, stands };
  }
  // A stopped owner cannot send the usual decision checkpoints. Only restart
  // presentation when there is no animation left and nobody can give input.
  recoverOwner(b,now) {
    // (turns taken together: the open turn this game shows, whichever the battle has as current)
    const v=this.view, u=b.open?.length && v.cur && b.isOpen(v.cur) ? v.cur : b.cur;
    const waiting=b.clash ? v.clashOpen : v.cur===u && u?.controlled && u.alive && !v.busy && !v.playing &&
      (v.mine(u) ? !v.auto : v.waitingOrder);
    if (v.over || v.waits?.length || v.tweens?.length || waiting || b.coop.watch) {
      this.stall=null;
      return false;
    }
    const key=[b.turn,this.applied,b.state,u?.uid].join('/');
    if (this.stall?.key!==key) this.stall={key,since:now};
    if (now-this.stall.since<5000) return false;
    this.stall=null;
    this.arriving=null;
    // The engine already applied the last order. Resume its current cursor
    // without replaying that order or consuming another turn for a dead unit.
    if (u && !u.alive) b.cur=null;
    v.end();
    v.start(b,{resume:true,quiet:true});
    for (const k of b.coop.players) if (k!==this.me) this.gotNeed(k,{bid:b.coop.bid});
    return true;
  }
  tick() {
    const g = this.g, now = performance.now();
    if (!g.S) return;
    // (the owner) a turn of another player's that has waited too long: Auto plays it
    const B = g.battle, cb = B?.coop;
    if (cb && this.view.b === B && !this.view.over) {
      if (cb.owner===this.me && this.recoverOwner(B,now)) return;
      if (this.final && now >= this.final.deadline) {
        this.applyFinal(B);
        return;
      }
      if (this.awaitingFinal && now >= this.awaitingFinal) {
        this.awaitingFinal = now + 4000;
        if (cb.owner === this.me) this.view.finish();
        else this.C.send(cb.owner,{k:'b.need',bid:cb.bid});
        return;
      }
    }
    if (cb && cb.owner === this.me && this.view.b === B && B.state === 'active' &&
        !this.view.over && this.decider(B)?.controlled && !this.view.playing && (!this.view.busy || this.view.clashOpen) && !this.q.length) {
      const now1 = this.decider(B);
      // Clients animate at different speeds. Sequence a request only once we
      // have reached the same decision, never behind an unrelated actor.
      for (const [from, m] of this.requests) {
        this.requests.delete(from);
        if (!cb.players.includes(from)) continue;
        // Turns taken together (rpg/combat.js openTogether): an order for any of the turns open now, made before
        // another player's order was played here; it is played after that one, on every game alike.
        const tog = this.together(B, m.c.uid, from);
        if (m.t !== B.turn || (tog ? !(m.n < this.applied || m.h === battleHash(B)) : m.c.uid !== now1.uid || (m.c.op === 'clash') !== !!B.clash || m.n !== this.applied || m.h !== battleHash(B))) {
          this.gotNeed(from, m);
          continue;
        }
        cb.auto.delete(from);
        this.issue(B, {...m.c, from});
        return;
      }
      // AI turns and automatic turn endings happen after the command hash.
      if (now >= this.nextTurnCheck) {
        this.nextTurnCheck = now + 1500;
        const msg = {k:'b.turn', bid:cb.bid, n:this.applied, t:B.turn, uid:now1.uid, h:battleHash(B)};
        for (const key of cb.players) if (key !== this.me) this.C.send(key, msg);
      }
    }
    if (cb && cb.owner === this.me && B.state === 'active' && this.view.b === B) {
      const v = this.view;
      // the turns of others it waits on: the one now; with turns taken together, each of theirs that is open
      const on = B.clash ? (v.clashOpen && !v.playing && !this.q.length ? [this.decider(B)].filter((u) => u?.controlled && u.owner !== this.me) : []) : B.open?.length ? (!v.playing && !this.q.length && (v.waitingOrder || !v.busy) ? B.openUnits().filter((u) => u.controlled && u.owner !== this.me) : [])
        : v.mode === 'wait' && v.waitingOrder && B.cur?.controlled ? [B.cur] : [];
      const waits = cb.waits ||= new Map();
      for (const u of on) {
        const who = u.owner, key = u.uid + ':' + B.turn + (B.clash ? ':clash' : '');
        if (!waits.has(key)) waits.set(key, now);
        const since = waits.get(key), auto = cb.auto.has(who) || !cb.players.includes(who);
        if (who !== this.me && (now - since > IDLE_AUTO || (auto && now - since > AUTO_SOON))) {
          if (!B.clash) cb.taken.add(B.turn + ':' + u.uid);
          if (!auto) { cb.auto.add(who); this.C.send(who, { k: 'b.no', why: 'You did nothing for 2 minutes: Auto is playing your turns. Press Take over to play them again.' }); }
          this.issue(B, { op: B.clash ? 'clash' : 'ai', uid: u.uid, auto: true });
          break;
        }
      }
    }
  }

  // ------------------------------------------------------------------ a fight starts
  // Is this fight one others can be in? (Game.startBattle)
  shareable(o) {
    const g = this.g;
    if (!this.C.online || g.tomb || g.city?.estate || o.war || o.solo) return false;
    return !PRIVATE.some((k) => o.meta?.[k]);
  }
  // Keep the initiating encounter on hold. A reply sends a fresh kit, never a stale
  // cached avatar. Travel only happens on receipt of the matching battle snapshot.
  rally(o, resume) {
    const g = this.g, C = this.C;
    // Public drop-in restrictions don't apply to invited party members.
    // Live PvP has its own two-sided handshake and spectator invitations.
    // A mentor's duel test is taken alone: nobody is asked into it.
    if (!C.online || o.meta?.spectate || o.meta?.coopPvp || (o.solo && o.meta?.mentor)) return false;
    const keys = C.party.others().map(m => m.key);
    if (!keys.length) return false;
    this.sequence = (this.sequence || 0) + 1;
    const id = this.me + ':' + Date.now() + ':' + this.sequence, p = g.player.body.pos;
    const at = { m:C.mapId(), x:p.x, y:p.y, z:p.z, r:g.player.yaw };
    const call = this.call = { id, at, waiting:new Set(keys), accepted:[], resume, S:g.S };
    g.mode = 'rally';
    g.input.clearMove();
    call.sent = true;
    call.timer = setTimeout(() => this.finishCall(), 22000);
    g.ui.toast('Party invited. Waiting up to 20 seconds…', 3000);
    for (const key of keys) {
      if (!call.waiting.has(key)) continue;
      if (!C.send(key, {k:'b.invite', id, at, place:g.placeName()})) call.waiting.delete(key);
    }
    if (!call.waiting.size) this.finishCall();

    return true;
  }
  answer(from, m) {
    const call = this.call;
    if (!call?.sent || call.id !== m.id || !call.waiting.delete(from)) return;
    if (Array.isArray(m.kit?.chars) && m.kit.chars[0]?.isPlayer && Array.isArray(m.kit.bag) && this.C.party.inParty(from)) {
      call.accepted.push({key:from, name:this.C.nameOf(from), kit:m.kit, av:call.at, invite:call.id});
    }
    if (!call.waiting.size) this.finishCall();
  }
  finishCall() {
    const call = this.call, g = this.g;
    if (!call) return;
    clearTimeout(call.timer);
    this.call = null;
    if (g.S !== call.S || g.mode !== 'rally') return;
    g.mode = 'explore';
    const active = call.accepted.filter(j => this.C.party.inParty(j.key));
    if (!call.resume(active)) for (const j of active) this.C.send(j.key, {k:'b.cancel', id:call.id});
  }
  invite(from, m) {
    const g = this.g, C = this.C, at = m.at;
    const free = () => C.online && C.party.inParty(from) && ['explore','menu','dialogue'].includes(g.mode) &&
      !g.scenes?.active && g.S && !g.S.dead && !g.S.coopDown && !g.aboard;
    const decline = () => C.send(from, {k:'b.answer', id:m.id});
    if (!free() || this.offer || !g.ui.coopPrompt || !at || typeof at.m !== 'string' ||
        ![at.x,at.y,at.z,at.r].every(Number.isFinite)) return decline();
    const remote = g.tomb || g.city?.road || g.city?.estate || !(at.m === 'world' || at.m.startsWith('city:'));
    const offer = this.offer = {from, id:m.id, at, remote};
    g.ui.coopPrompt(`Join ${esc(C.nameOf(from))} in battle? ${remote ? 'Join remotely and return here afterward.' : 'Teleport to ' + esc(m.place) + ' and stay there afterward.'}`, 'Join', 'Decline', yes => {
      if (this.offer !== offer) return;
      this.offer = null;
      if (!yes || !free()) return decline();
      g.ui.close?.(true);
      if (g.mode === 'dialogue') g.endTalk?.();
      g.mode = 'rally';
      g.input.clearMove();
      this.trip = offer;
      offer.timer = setTimeout(() => this.releaseTrip(), 26000);
      g.ui.toast('Waiting for battle to start…', 2500);
      if (!C.send(from, {k:'b.answer', id:m.id, kit:this.kit()})) this.releaseTrip();
    }, 20000);
  }
  releaseTrip() {
    if (!this.trip) return;
    clearTimeout(this.trip.timer);
    this.trip = null;
    if (this.g.mode === 'rally') this.g.mode = 'explore';
  }
  // Units for a player's kit: their character and companions, as their own game would make them (Game.battleAllies).
  // side: 'enemy' for a fight between players (game/cooppvp.js), where they are the other side.
  unitsFor(J, ctx, hintAt, side = 'ally', enemies = null) {
    const out = [];
    for (const c of J.kit.chars) {
      const u = c.monster ? this.g.monsterAlly(c) : unitFromChar(c, side, { controlled: c.isPlayer || c.tactic !== 'auto', ctx });
      if (c.monster && side !== 'ally') { u.side = side; u.fz = -1; }
      u.uid = `${J.key}~${c.isPlayer ? 'player' : c.id}`;
      u.owner = J.key;
      if (c.monster) u.ref = c;
      const f = c.isPlayer ? J.av : (J.av.f || []).find((x) => x.id === c.id) || J.av;
      if (hintAt && f) u.hint = hintAt(f.x, f.z);
      out.push(u);
    }
    // the team out with them and those they commissioned, on their own judgement (not in a fight between players)
    const top = (enemies || []).reduce((m, u) => Math.max(m, u.lvl || 0), 0);
    if (side === 'ally') for (const h of J.kit.helpers || []) {
      if (!h?.ref || (h.caution && top >= h.lvl + h.caution)) continue; // (not for any money: CM.joins)
      const u = unitFromChar(h.ref, 'ally', { uid: `${J.key}~${h.id}`, controlled: false });
      u.npcRec = this.g.S?.npcs?.[h.id] || { id: h.id, name: u.name, race: h.ref.race || 'human', look: h.ref.look || {} };
      if (h.hired) u.hired = true;
      u.owner = J.key;
      const f = (J.av.f || []).find((x) => x.id === h.id) || J.av;
      if (hintAt && f) u.hint = hintAt(f.x, f.z);
      out.push(u);
    }
    // and the characters of players away they hired, on Auto (not in the Tomb, not in a fight between players)
    if (side === 'ally' && !this.g.tomb && this.C.hire?.memberStands) for (const u of this.C.hire.memberStands(J.key, J.kit.stands, ctx)) {
      if (hintAt && J.av && Number.isFinite(J.av.x)) u.hint = hintAt(J.av.x, J.av.z);
      out.push(u);
    }
    return out;
  }
  // (the owner, Game.startBattle) the fight is built: it becomes everyone's.
  begin(b, joined) {
    const players = [this.me, ...joined.map((J) => J.key)];
    b.shared = true;
    b.invs = { [this.me]: this.g.S.inv };
    for (const J of joined) b.invs[J.key] = J.kit.bag.map((s) => ({ ...s }));
    for (const u of b.units) if (u.side === 'ally' && !u.owner) u.owner = this.me;
    // more of you, tougher foes: a quarter as much again for each player after the first
    const k = 1 + 0.25 * (players.length - 1);
    for (const u of [...b.units, ...b.coming]) if (u.side === 'enemy') { u.maxHp = Math.round(u.maxHp * k); u.hp = Math.round(u.hp * k); }
    b.coop = { bid: this.me + ':' + Date.now().toString(36), owner: this.me, players, n: 0, taken: new Set(), auto: new Set(), watchers: [] };
    this.reset(b);
    const snap = this.pack(b);
    for (const J of joined) this.C.send(J.key, { k: 'b.start', bid: b.coop.bid, n: 0, snap, players, owner: this.me, why: 'party', invite: J.invite });
    this.g.journal(`${joined.map((J) => J.name).join(' and ')} ${joined.length > 1 ? 'fight' : 'fights'} beside you.`);
  }
  // (the attacker, game/cooppvp.js) a fight between players: shared with the one attacked, nobody else in it
  beginPvp(b, J) {
    const players = [this.me, J.key];
    b.shared = true;
    b.invs = { [this.me]: this.g.S.inv, [J.key]: J.kit.bag.map((s) => ({ ...s })) };
    for (const u of b.units) if (u.side === 'ally' && !u.owner) u.owner = this.me;
    b.coop = { bid: this.me + ':' + Date.now().toString(36), owner: this.me, players, n: 0, taken: new Set(), auto: new Set(), watchers: [] };
    this.reset(b);
    this.C.send(J.key, { k: 'b.start', bid: b.coop.bid, n: 0, snap: this.pack(b), players, owner: this.me, why: 'pvp' });
    this.inviteWatchers(b.coop);
  }
  // (the one who found it, Game.spectateBout) a bout of the Ranked Ladder fought by a four of several players'
  // characters (game/pgmates.js): shared with the friends who said yes, each commanding their own. o: { id: the call
  // they answered, keys: theirs, foe }. The bell and the judges are the same on every game; nobody has a potion in it.
  beginBout(b, o) {
    const players = [this.me, ...o.keys], W = b.meta.spectate;
    b.shared = true;
    b.invs = Object.fromEntries(players.map((k) => [k, k === this.me ? b.inv : []]));
    for (const u of b.units) if (u.side === 'ally' && !players.includes(u.owner)) u.owner = this.me;
    b.coop = { bid: this.me + ':' + Date.now().toString(36), owner: this.me, players, n: 0, taken: new Set(), auto: new Set(), watchers: [] };
    W.side = o.keys.map((k) => this.C.nameOf(k)).join(' and ');
    this.reset(b);
    const snap = this.pack(b), bout = { nameA: W.nameA, nameB: W.nameB, note: W.note, arena: b.meta.arena || null, foe: o.foe };
    for (const key of o.keys) this.C.send(key, { k: 'b.start', bid: b.coop.bid, n: 0, snap, players, owner: this.me, why: 'bout', invite: o.id, bout });
  }
  inviteWatchers({players, owner, bid}) {
    for (const {key} of this.C.party.others()) {
      if (!players.includes(key)) this.C.send(key, {k:'b.partyWatch', owner, bid});
    }
  }
  reset(b) { this.stall=this.arriving=null; this.blockedTurn = null; this.final = this.awaitingFinal = null; this.retryEnd = null; this.requests = new Map(); this.nextTurnCheck = this.asking = 0; this.q = []; this.joinWait = []; this.hashes.clear(); this.ownerHashes.clear(); this.applied = 0; this.bid = b?.coop?.bid || null; }
  // (a player whose party's fight it is, or who joined or came to watch one) in, from the owner's battle as it stands
  gotStart(from, m) {
    const g = this.g;
    if (!m.snap || from !== m.owner) return;
    if (m.why === 'sync') {
      if (!this.final) this.resync(from, m);
      return;
    }
    let trip;
    if (m.why === 'party' || m.why === 'bout') { // (bout: a Ranked bout you said yes to, game/pgmates.js)
      trip = this.trip;
      if (!trip || trip.from !== from || trip.id !== m.invite || !!trip.bout !== (m.why === 'bout') || g.mode !== 'rally' || !this.C.party.inParty(from)) {
        this.C.send(from, {k:'b.bye', bid:m.bid}); return;
      }
      this.releaseTrip();
    }
    if (!g.S || !['explore', 'menu', 'dialogue'].includes(g.mode) || g.scenes?.active || g.S.dead) { this.C.send(from, { k: 'b.bye', bid: m.bid }); return; }
    let b;
    try { b = this.unpack(m.snap); } catch (e) { console.error(e); this.C.send(from, { k: 'b.bye', bid: m.bid }); return; }
    if (trip && !trip.remote) {
      const party = this.C.party;
      const why = party.follow(trip.at);
      if (why) { g.ui.toast(why); this.C.send(from, {k:'b.bye', bid:m.bid}); return; }
      party.last = party.pending = null;
    }
    b.coop = { bid: m.bid, owner: m.owner, players: m.players || [], watch: !!m.watch };
    b.meta = { ...(m.snap.meta || {}), coop: true };
    // a player's Ranked bout, watched: the same bell and the same judges, from a seat where you are
    if (m.watch && m.bout) { b.meta.spectate = { note: 'a bout on the Ranked Ladder', ...m.bout, bell: true, from: null, play: false }; g.seatAtBout(b, this.watchFrom); }
    // (any other fight, watched from the Ranked Ladder's page: back to the page when it ends or you leave)
    else if (m.watch && this.watchFrom) { const id = this.watchFrom; b.onEnd = () => { if (g.mode === 'explore' && !g.ui.modal) g.ui.openArena(id, null, 'ranked'); }; }
    else if (m.why === 'bout') g.pg.mates.enter(b, from, m);
    this.watchFrom = null;
    this.reset(b);
    this.applied = m.n || 0;
    for (const o of m.queued || []) this.q.push(o);
    if (m.why === 'party') g.journal(`You are in ${this.C.nameOf(from)}'s fight.`, true);
    if (m.why === 'pvp' && !b.meta.coopPvp) return;
    g.coopEnterBattle(b);
    if (m.why === 'pvp') this.inviteWatchers(b.coop);
  }

  // (a game whose battle drifted from the owner's) the owner's battle as it stands takes its place, and play goes on
  // from there. What you started with is kept, to settle afterwards against what you have left.
  resync(from, m) {
    const g = this.g, old = g.battle;
    if (this.final || !old?.coop || from !== old.coop.owner || m.n < this.applied || old.coop.bid !== m.bid || g.mode !== 'battle' || this.view.over) return;
    let b;
    try { b = this.unpack(m.snap); } catch (e) { console.error(e); return; }
    b.coop = { ...old.coop, owner: m.owner, players: m.players || old.coop.players };
    b.meta = old.meta;
    b.log = old.log;
    b.startBag = old.startBag;
    b.onEnd = old.onEnd; // (what a Ranked bout does when it is over: game/pgmates.js enter)
    for (const u of b.units) { const o = old.units.find((v) => v.uid === u.uid); if (o?.startRef) u.startRef = o.startRef; }
    this.reset(b);
    this.applied = m.n || 0;
    for (const o of m.queued || []) this.q.push(o);
    const auto = this.view.auto;
    this.view.end();
    g.battle = b;
    this.view.start(b, { resume: true, quiet: true });
    this.view.auto = auto;
  }

  // ------------------------------------------------------------------ orders
  // (battleview.js order) what you do on your turn: to the owner, who sends it on to everyone in order
  order(b, cmd) {
    const cb = b.coop;
    if (!cb) return;
    this.view.waitingOrder = true;
    if (cb.owner === this.me) { this.flushJoins(b); this.issue(b, cmd); return; }
    this.sentAt = performance.now();
    const req = { k:'b.req', bid:cb.bid, t:b.turn, n:this.applied, h:battleHash(b), c:cmd };
    this.retryEnd = cmd.op === 'end' ? req : null;
    this.C.send(cb.owner, req);
    this.pump();
  }
  // Whose decision the fight waits on: whoever's turn it is, or the one asked whether to join a domain clash (rpg/clash.js)
  decider(b) { return b.clash ? b.clashAsked()[0] || null : b.cur; }
  // Where every game in the fight stands still alike: a turn that waits on a player (theirs to send, or yours to
  // choose). A player coming into the fight comes in at such a point (the turn it is for, c.at), so the fight is the
  // same on every game.
  atWait(b) {
    const v = this.view;
    if (b.clash) return false; // (nobody comes in between a domain and its answer)
    return !!(b.cur || v.cur)?.controlled && !v.playing && (v.waitingOrder || (!v.busy && v.mode === 'idle' && v.mine(v.cur) && b.isOpen(v.cur)));
  }
  // (turns taken together, rpg/combat.js openTogether) an order for one of the turns open now, from the player whose it is
  together(b, uid, from) { return !b.clash && !!b.open?.length && b.open.includes(uid) && b.units.some((u) => u.uid === uid && u.alive && (from == null || u.owner === from)); }
  // (the owner) players waiting to come in: in now, at this turn
  flushJoins(b) {
    // (only with every order given so far played here: the turn this is, is then the same on every game when it comes)
    if (!this.joinWait?.length || b.coop?.owner !== this.me || this.q.length || !this.atWait(b)) return;
    for (const c of this.joinWait.splice(0)) this.issue(b, { ...c, at: b.turn });
  }
  // (the owner) the next order in the sequence, to every game in the fight and to your own
  issue(b, cmd) {
    const cb = b.coop;
    const n = ++cb.n;
    cb.waits?.delete(cmd.uid + ':' + b.turn + (cmd.op === 'clash' ? ':clash' : '')); // (the next wait for that turn is timed afresh)
    for (const k of [...cb.players, ...cb.watchers]) if (k !== this.me) this.C.send(k, { k: 'b.o', bid: cb.bid, n, c: cmd });
    this.q.push({ n, c: cmd });
    this.pump();
  }
  gotReq(from, m) {
    const b = this.g.battle, cb = b?.coop;
    if (!cb || cb.owner !== this.me || m.bid !== cb.bid || !cb.players.includes(from) || !m.c?.op) return;
    if (m.c.op === 'join' || !b.units.some(u => u.uid === m.c.uid && u.owner === from)) return;
    if (m.t < b.turn || (m.n < this.applied && !this.together(b, m.c.uid, from)) || cb.taken.has(m.t + ':' + m.c.uid)) {
      this.gotNeed(from, m);
      return;
    }
    this.requests.set(from, m);
  }
  gotTurn(from, m) {
    const b = this.g.battle, cb = b?.coop, v = this.view;
    if (!cb || cb.owner !== from || cb.bid !== m.bid || this.applied > m.n ||
        v.b !== b || v.over || this.final) return;
    // Give normal animations time to finish. If the same owner checkpoint
    // keeps arriving and neither side progresses, recover even without a cursor.
    const due = this.decider(b);
    const progress = [m.n,m.t,m.uid,this.applied,b.turn,due?.uid].join('/');
    if (this.blockedTurn?.progress !== progress) {
      this.blockedTurn = {progress,since:performance.now()};
    }
    if (v.playing || !due?.controlled || (v.busy && !v.waitingOrder && !v.clashOpen)) {
      if (performance.now()-this.blockedTurn.since > 12000) this.drifted(b,m.n);
      return;
    }
    this.blockedTurn=null;
    // A sent request may have gone unanswered. Restore controls from the
    // owner's snapshot instead of making the player wait for Auto.
    const stalled = v.waitingOrder && (v.inFlight != null || v.mine(due)) && performance.now() - this.sentAt > 4500;
    if (v.busy && !stalled && !v.clashOpen) return;
    const same = this.applied === m.n && b.turn === m.t && due.uid === m.uid && battleHash(b) === m.h;
    const r = this.retryEnd;
    if (stalled && same && r && r.n === m.n && r.t === m.t && r.c.uid === m.uid && r.h === m.h) {
      this.retryEnd = null;
      this.sentAt = performance.now();
      this.C.send(from, r);
      return;
    }
    if (stalled || !same) this.drifted(b, m.n);
  }
  gotOrder(from, m) {
    const b = this.g.battle, cb = b?.coop;
    if (!cb || m.bid !== cb.bid || from !== cb.owner || !(m.n > this.applied)) return;
    if (!this.q.some((o) => o.n === m.n)) this.q.push({ n: m.n, c: m.c });
    this.pump();
  }
  // Play the next order once this game has come to the turn it is for.
  pump() {
    const v = this.view, b = v.b;
    if (this.arriving || !b?.shared || v.over || b !== this.g.battle) return;
    this.q.sort((a, z) => a.n - z.n);
    while (this.q.length && this.q[0].n <= this.applied) this.q.shift();
    if (b.coop.owner === this.me && this.joinWait?.length && !this.q.length && this.atWait(b)) { this.flushJoins(b); return; }
    const o = this.q[0];
    if (!o || o.n !== this.applied + 1) return;
    const c = o.c;
    if (c.op === 'join') {
      if (b.turn !== c.at || !this.atWait(b)) return;
      this.q.shift(); this.applied = o.n;
      this.applyJoin(b, c);
      this.check(b, o.n);
      return;
    }
    // a domain waiting for its answer (rpg/clash.js): the answer, once this game has come to the question. Anything else
    // that was on its way, and an answer to a question already settled, is let go by on every game alike
    if (b.clash || c.op === 'clash') {
      if (b.clash ? !v.clashOpen : v.playing || (v.busy && !v.waitingOrder)) return;
      if (!b.clash || c.op !== 'clash') { this.q.shift(); this.applied = o.n; if (v.inFlight === c.uid) v.inFlight = null; this.check(b, o.n); this.pump(); return; }
    }
    // turns taken together (rpg/combat.js openTogether): an order for any of the turns open now, once this game is at
    // rest (waiting, or you choosing for your own); otherwise only the current turn's, once it waits for it (an order
    // Auto gave for a turn of yours that you left too long is played even while you are still choosing)
    else if (this.together(b, c.uid)) { if (!(v.waitingOrder || (!v.busy && !v.playing && v.cur && b.isOpen(v.cur)))) return; }
    else if (!(v.waitingOrder || (c.auto && !v.busy)) || !b.cur || b.cur.uid !== c.uid) return;
    this.q.shift(); this.applied = o.n;
    v.waitingOrder = false;
    if (v.inFlight === c.uid) v.inFlight = null;
    const mine = b.units.find((u) => u.uid === c.uid)?.owner === this.me;
    if (c.auto && mine && !v.ownerAuto) { v.ownerAuto = true; this.g.ui.toast('Auto is playing your turns. Press Take over to play them again.', 3500); }
    v.applyOrder(c, mine && !c.auto); // (the engine's part of it is done before its first pause: the battle can be checked now)
    this.check(b, o.n);
  }
  // ------------------------------------------------------------------ is every game playing the same fight?
  check(b, n) {
    const h = battleHash(b), cb = b.coop;
    this.hashes.set(n, h);
    if (cb.owner === this.me) { for (const k of cb.players) if (k !== this.me) this.C.send(k, { k: 'b.h', bid: cb.bid, n, h }); return; }
    const want = this.ownerHashes.get(n);
    if (want != null && want !== h) this.drifted(b, n);
  }
  gotHash(from, m) {
    const b = this.g.battle, cb = b?.coop;
    if (!cb || m.bid !== cb.bid || from !== cb.owner) return;
    this.ownerHashes.set(m.n, m.h);
    const mine = this.hashes.get(m.n);
    if (mine != null && mine !== m.h) this.drifted(b, m.n);
  }
  drifted(b, n) {
    if (this.asking > performance.now()) return;
    this.asking = performance.now() + 4000;
    console.warn('co-op battle drifted at order', n);
    this.C.send(b.coop.owner, { k: 'b.need', bid: b.coop.bid });
  }
  // (the owner) someone's battle has drifted: the battle as it stands here, and the orders still to be played
  gotNeed(from, m) {
    const last=this.lastFinal;
    if (last && last.msg.bid===m.bid && last.players.includes(from) && performance.now()<last.until) {
      this.C.send(from,last.msg);
      return;
    }
    const b = this.g.battle, cb = b?.coop;
    if (!cb || cb.owner !== this.me || m.bid !== cb.bid || !cb.players.includes(from)) return;
    this.C.send(from, { k: 'b.start', bid: cb.bid, n: this.applied, snap: this.pack(b), players: cb.players, owner: this.me, queued: this.q.slice(), why: 'sync' });
  }

  // ------------------------------------------------------------------ joining or watching a fight that is on
  // Ask the owner of the fight a player is in to let you into it (or only watch it).
  askJoin(key, watch = false) {
    const R = this.C.person(key), owner = R?.av?.bo;
    if (!R || R.av?.mode !== 'battle' || !owner) return 'They are not in a fight.';
    if (this.g.mode !== 'explore') return 'Not now.';
    const p = this.g.player.body.pos;
    this.watchFrom = null; // (set again by the page you watch from: ui/pgui.js)
    this.C.send(owner, { k: 'b.join', watch, kit: watch ? null : this.kit(), at: { x: p.x, z: p.z } });
    return null;
  }
  gotJoin(from, m) {
    const g = this.g, b = g.battle;
    if (!b || g.mode !== 'battle' || b.state !== 'active' || (b.coop && b.coop.owner !== this.me)) { this.C.send(from, { k: 'b.no', why: 'That fight is over.' }); return; }
    if (m.bid && m.bid !== b.coop?.bid) return;
    const ranked = m.watch && b.meta?.spectate?.play; // (a Ranked bout or a practice is nobody else's to join, but anyone's to watch)
    if (!b.meta?.coopPvp && !ranked && !this.shareable({ meta: b.meta, war: b.war })) { this.C.send(from, { k: 'b.no', why: 'That is not a fight anyone else can come into.' }); return; }
    if (!b.coop) this.share(b);
    const cb = b.coop;
    if (cb.players.includes(from) || cb.watchers.includes(from)) return;
    if (b.meta?.coopPvp && !m.watch) { this.C.send(from, { k: 'b.no', why: 'A fight between players: you can only watch it.' }); return; }
    if (m.watch) {
      cb.watchers.push(from);
      this.C.send(from, { k: 'b.start', bid: cb.bid, n: this.applied, snap: this.pack(b), players: cb.players, owner: this.me, queued: this.q.slice(), watch: true, why: 'watch', ...(ranked ? { bout: { nameA: b.meta.spectate.practice ? b.meta.spectate.nameA : `${this.C.meName}'s four`, nameB: b.meta.spectate.nameB, n: this.view.watchN, ...(b.meta.spectate.practice ? { practice: true, note: 'a practice fight' } : {}) } } : {}) });
      this.C.sys(`${this.C.nameOf(from)} is watching your fight.`);
      return;
    }
    if (!m.kit?.chars?.length) return;
    if (b.meta?.arena) m.kit.chars.forEach((c) => freshen(c)); // onto an arena's sand fresh, like everyone (Game.startBattle)
    const G = b.grid, hint = m.at ? { x: Math.floor(m.at.x) - G.ox, z: Math.floor(m.at.z) - G.oz } : null;
    const J = { key: from, kit: m.kit, av: { x: m.at?.x, z: m.at?.z } };
    const units = this.unitsFor(J, g.battleCtx(), null, 'ally', b.units.filter((u) => u.side === 'enemy' && u.alive)).map((u) => { u.hint = hint; return u; });
    if ((this.joinWait ||= []).some((c) => c.key === from)) return;
    this.joinWait.push({ op: 'join', key: from, units: units.map(packUnit), chars: Object.fromEntries(units.map((u) => [u.uid, u.ref ? JSON.parse(JSON.stringify(u.ref)) : null])), bag: m.kit.bag });
    this.pump();
  }
  // (the owner) a fight of yours becomes one others can be in
  share(b) {
    b.shared = true;
    b.invs = { [this.me]: b.meta?.spectate ? b.inv : this.g.S.inv }; // (no potions in a Ranked bout, watched or not)
    for (const u of b.units) if (u.side === 'ally' && !u.owner) u.owner = this.me;
    b.coop = { bid: this.me + ':' + Date.now().toString(36), owner: this.me, players: [this.me], n: 0, taken: new Set(), auto: new Set(), watchers: [] };
    this.reset(b);
    this.view.renderUI();
  }
  // (every game in the fight) a player comes into it: their people step onto the field at the edge nearest them
  applyJoin(b, c) {
    const units = c.units.map((p) => unpackUnit(p, c.chars, this.g));
    b.invs[c.key] = (c.bag || []).map((s) => ({ ...s }));
    if (!b.coop.players.includes(c.key)) b.coop.players.push(c.key);
    const G = b.grid;
    for (const u of units) {
      u.owner = c.key;
      const h = u.hint || { x: G.w / 2, z: G.h };
      let best = null, bd = 1e9;
      for (let z = 0; z < G.h; z++) for (let x = 0; x < G.w; x++) {
        if (!b.free(x, z) || (G.water[b.idx(x, z)] && !u.flying)) continue;
        const d = Math.hypot(x - h.x, z - h.z);
        if (d < bd) { bd = d; best = [x, z]; }
      }
      if (!best) continue;
      u.x = best[0]; u.z = best[1]; u.ct = 0;
      b.add(u);
      const frame=deploy(b,u,makeNeutral);
      if(frame&&!frame.occupied) b.emit({type:'arrive',uid:frame.uid,unit:frame,from:{x:frame.x,z:frame.z}});
      b.emit({ type: 'arrive', uid: u.uid, unit: u, from: { x: h.x, z: h.z }, text: `${u.name} joins the fight!` });
      if (frame?.occupied) tellInside(b, u); // Rudeus, already in his armor (rpg/frames.js)
      b.catArrives(u); b.generalStands(u); // whoever fights beside them comes too (her cat, his dragon, Mahoraga), as in combat.js
    }
    const v = this.view, wasBusy = v.busy;
    // Do not start the next command while the arriving units are animating.
    // In particular, a companion's order can flush a pending join while busy.
    const arrival=this.arriving={};
    v.busy = true;
    v.play(b.events.splice(0)).catch(err=>{
      console.error('Join animation interrupted',err);
      if (v.b===b && this.arriving===arrival) v.snapModels();
    }).finally(() => {
      if (v.b !== b || this.arriving!==arrival) return;
      this.arriving=null;
      v.busy = wasBusy;
      if (!wasBusy && v.mode === 'idle' && v.cur && v.mine(v.cur) && b.isOpen(v.cur)) v.showIdle(); // (the field has changed under your turn)
      v.renderUI();
      this.pump();
      if (!v.busy && !v.playing && v.auto && v.mine(v.cur) && b.isOpen(v.cur)) v.autoTurn();
    });
    if (b.coop.owner === this.me) this.C.send(c.key, { k: 'b.start', bid: b.coop.bid, n: this.applied, snap: this.pack(b), players: b.coop.players, owner: this.me, queued: this.q.slice(), why: 'join' });
  }

  // You play your own turns again after Auto had them (battleview.js takeBack).
  takeBack(b) { const cb = b?.coop; if (cb && cb.owner !== this.me) this.C.send(cb.owner, { k: 'b.back', bid: cb.bid }); }

  // ------------------------------------------------------------------ leaving
  // You are out of the fight before it ends (you broke away, or stopped watching): the others are told.
  // The owner who leaves hands the sequence to the next player still in it.
  bye(b) {
    const cb = b?.coop;
    if (!cb) return;
    if (cb.owner !== this.me) { this.C.send(cb.owner, { k: 'b.bye', bid: cb.bid }); return; }
    // (a bout that ended at the bell: the players in it have its result already, confirmEnd; only those watching are told)
    const over = this.lastFinal?.msg.bid === cb.bid;
    const next = over ? null : cb.players.find((k) => k !== this.me && !b.gone?.includes(k) && this.C.person(k));
    for (const k of over ? cb.watchers : [...cb.players, ...cb.watchers]) if (k !== this.me) this.C.send(k, { k: 'b.owner', bid: cb.bid, next, watchers: cb.watchers });
  }
  // (everyone else in it) the owner has left the fight: the one they named takes the sequence on, or, with nobody
  // named, the fight is over for everyone still watching it
  gotOwner(from, m) {
    const b = this.g.battle, cb = b?.coop;
    if (!cb || m.bid !== cb.bid || cb.owner !== from) return;
    if (!m.next) { if (cb.watch) this.view.leaveShared('watch'); return; }
    this.gone(from, m.next, m.watchers);
  }
  gotBye(from, m) {
    const b = this.g.battle, cb = b?.coop;
    if (!cb || m.bid !== cb.bid || cb.owner !== this.me) return;
    cb.watchers = cb.watchers.filter((k) => k !== from);
    if (cb.players.includes(from) && !b.units.some((u) => u.alive && u.owner === from)) cb.players = cb.players.filter((k) => k !== from);
    else if (cb.players.includes(from)) cb.auto.add(from); // still on the field: Auto fights for them
    this.pump();
  }
  // A player gone from the world: Auto plays for them to the end; if it was the owner's fight, the next player in it
  // takes the sequence on (every game has had every order the old owner sent: they came through the host).
  gone(key, next = null, watchers = null) {
    const b = this.g.battle, cb = b?.coop;
    if (!cb) return;
    cb.watchers = cb.watchers?.filter((k) => k !== key) || [];
    if (cb.owner === key) {
      cb.players = cb.players.filter((k) => k !== key);
      cb.owner = next || cb.players[0];
      if (!cb.owner) { if (cb.watch) this.view.leaveShared('watch'); return; }
      if (cb.owner === this.me) {
        cb.n = Math.max(this.applied, ...this.q.map((o) => o.n));
        cb.taken = new Set(); cb.auto = new Set([key]); cb.watchers = (watchers || []).filter((k) => k !== this.me && this.C.person(k));
        this.g.journal(`${this.C.nameOf(key)} has left the fight: it is yours to see through.`, true);
        const v = this.view, sent = v.inFlight != null ? b.units.find((u) => u.uid === v.inFlight) : v.mine(b.cur) ? b.cur : null;
        if (v.waitingOrder && sent?.alive && b.isOpen(sent) && !this.q.length) {
          v.waitingOrder = v.busy = false; v.inFlight = null;
          v.beginPlayerTurn(sent);
        }
        this.view.renderUI();
        this.pump();
      }
      return;
    }
    if (cb.owner === this.me && cb.players.includes(key)) cb.auto.add(key);
    cb.players = cb.players.filter((k) => k !== key || b.units.some((u) => u.alive && u.owner === k));
  }

  // The owner seals the result before any local rewards, quests or inventory
  // settlement. A slow peer may still be animating the final enemy turn.
  confirmEnd(b) {
    const cb = b.coop;
    if (!cb || cb.watch || b.meta?.coopPvp || b.gone?.includes(this.me)) return true;
    if (cb.owner === this.me) {
      const msg = {k:'b.final',bid:cb.bid,n:this.applied,snap:this.pack(b)};
      this.lastFinal = {msg,players:cb.players.slice(),until:performance.now()+60000};
      for (const key of cb.players) if (key!==this.me && !b.gone?.includes(key)) this.C.send(key,msg);
      return true;
    }
    if (this.final) return this.final.result===b || this.applyFinal(b);
    this.awaitingFinal ||= performance.now()+2500;
    this.view.busy = true;
    return false;
  }
  gotFinal(from,m) {
    const b=this.g.battle;
    if (!b?.coop || b.coop.owner!==from || b.coop.bid!==m.bid || b.coop.watch ||
        b.meta?.coopPvp || this.view.over || this.final || this.view.b!==b ||
        // (a bout can end at the bell with both sides on their feet: then the battle itself is not over)
        !['victory','defeat','fled',...(b.meta?.spectate ? ['active'] : [])].includes(m.snap?.f?.state)) return;
    this.final={m,deadline:performance.now()+6000};
    if (this.awaitingFinal) this.view.finish();
  }
  applyFinal(b) {
    const m=this.final.m;
    const result=this.unpack(m.snap);
    result.coop=b.coop;
    result.meta=b.meta;
    result.log=b.log;
    result.startBag=b.startBag;
    result.onEnd=b.onEnd;
    const starts=new Map(b.units.map(u=>[u.uid,u.startRef]));
    for (const u of result.units) if (starts.has(u.uid)) u.startRef=starts.get(u.uid);
    this.awaitingFinal=null;
    this.final.deadline=Infinity;
    if (b.state!==result.state || battleHash(b)!==battleHash(result)) {
      // Rebuild the view only if it was wrong or never reached the finish.
      this.view.end();
      this.final.result=result;
      this.g.battle=result;
      this.view.start(result,{resume:true,quiet:true});
      return false;
    }
    // Even matching vitals can hide differences in loot or consumable counts.
    result.coopOf=b;
    this.final.result=result;
    return true;
  }
  settlement(b) {
    const result=this.final?.result;
    this.final=null;
    return result?.coopOf===b ? result : b;
  }

  // ------------------------------------------------------------------ afterwards (Game.endBattle)
  // Your characters' real records take what the fight did to the copies the battle played with (experience spent on a
  // spell, charges used, gear used up), and your bag loses what you used.
  settle(b) {
    const S = this.g.S, me = this.me;
    if (!b.unpacked) return; // (the battle built here, by its owner, played with the real ones)
    for (const u of b.units) {
      if (u.owner !== me || u.kind !== 'char' || !u.ref || u.standIn) continue; // (a character hired while its player is away: game/coophire.js)
      const id = u.isPlayer ? 'player' : u.uid.slice(me.length+1), real = id === 'player' ? S.player : S.companions[id];
      if (!real) continue;
      const was = u.startRef || {};
      if (!b.meta?.arena && typeof u.ref.xp === 'number' && typeof was.xp === 'number') real.xp = Math.max(0, (real.xp || 0) - Math.max(0, was.xp - u.ref.xp));
      for (const [k, v] of Object.entries(u.ref.equip || {})) if (was.equip?.[k] !== v) real.equip[k] = v;
      if (u.ref.charges) real.charges = { ...(real.charges || {}), ...u.ref.charges };
      if (u.ref.saviorBlows != null) real.saviorBlows = u.ref.saviorBlows;
      u.ref = real;
    }
    const used = new Map();
    for (const s of b.startBag || []) used.set(s.id, (used.get(s.id) || 0) + s.n);
    for (const s of b.invs?.[me] || []) used.set(s.id, (used.get(s.id) || 0) - s.n);
    for (const [id, n] of used) if (n > 0) invRemove(S.inv,id,n);
  }
  // Your share of what the fight was worth: the coin split evenly, the items dealt out in turn.
  share2(b, res) {
    // (who brought anyone into the fight and did not break away from it: the same on every game, from the battle itself)
    const ps = [...new Set(b.units.filter((u) => u.side === 'ally' && u.owner).map((u) => u.owner))].filter((k) => !b.gone?.includes(k)).sort();
    const n = Math.max(1, ps.length), i = Math.max(0, ps.indexOf(this.me));
    const coin = Math.floor(res.coin / n) + (i === 0 ? res.coin % n : 0);
    const items = res.items.filter((_, j) => j % n === i);
    return { ...res, coin, items };
  }

  // ------------------------------------------------------------------ the battle, packed for another game
  pack(b) { return packBattle(b); }
  unpack(P) {
    const b = unpackBattle(P, this.g);
    b.shared = true; b.unpacked = true;
    b.startBag = (b.invs[this.me] || []).map((s) => ({ ...s }));
    for (const u of b.units) if (u.ref) u.startRef = JSON.parse(JSON.stringify(u.ref));
    return b;
  }
}

// A short fingerprint of where a battle stands: everyone's health, place, charge and state, the dice, the turn.
export function battleHash(b) {
  let h = 2166136261 >>> 0;
  const mix = (n) => { h ^= (n | 0) & 0xffff; h = Math.imul(h, 16777619) >>> 0; h ^= ((n | 0) >>> 16) & 0xffff; h = Math.imul(h, 16777619) >>> 0; };
  mix(b.rng.s); mix(b.turn); mix(b.clock || 0); mix(b.units.length);
  // (what a status or a cooldown holds counts, not the order it was put there in: a battle that has been packed and
  // unpacked keeps the same things, sometimes in another order)
  const sorted = (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((x) => [x, v[x]])) : v);
  const fields = values => {
    const str = JSON.stringify(values, sorted);
    for (let i=0;i<str.length;i++) mix(str.charCodeAt(i));
  };
  if (b.clash) fields([b.clash]); // a domain waiting for its answer (rpg/clash.js)
  fields(b.open?.length ? [b.state,b.cur?.uid,b.open] : [b.state,b.cur?.uid]); // (turns taken together: which are open)
  for (const u of b.units) {
    fields([u.uid,u.hp,u.mp,u.sp,u.x,u.z,u.alive,u.ct,u.acted,u.moved,u.statuses,u.cd,u.ward]);
    if(u.frameId || u.pilot) fields([u.frameId,u.insideFrame,u.pilot,u.occupied,u.model,u.owner,u.hits,u.drain,u.plating,u.maxHp,u.weaponKind,u.oldWeapon,u.cds.frame_fire,u.abilities]);
    if (u.cds.frame_gun != null) fields([u.cds.frame_gun]); // a Powered Suit's gun (rpg/frames.js SUITS)
    if (u.casting || u.hurry) fields([u.casting,!!u.hurry]); // a super-tier spell being cast, an hourglass turned (rpg/supercast.js)
    if (u.worship) fields([u.worship]); // a Spiritualist's prayer or chant gathering (rpg/worship.js)
  }
  for (const key of Object.keys(b.invs || {}).sort()) {
    const items=b.invs[key].filter(s=>s.n>0).map(s=>[s.id,s.n]);
    if(items.length) fields([key,items]);
  }
  return h >>> 0;
}

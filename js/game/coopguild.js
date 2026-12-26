// Players' guilds and lairs in a co-op world (docs/ONLINE.md, Inside the world: Guilds and lairs).
//
// A player who leads a guild (founded at the Adventurers' Guild: Game.foundGuild) or holds a lair (rpg/lair.js) can
// take other players into it. Registering at the Adventurers' Guild is not a guild. A player is in one at a time: a
// member of anyone's guild is in nobody's lair, and the reverse; whoever leads a guild or holds a lair joins nobody's;
// and while in one, a player cannot found a guild or take a lair (rpg/lair.js canHold, Game.guildRequirements).
// What being in one gives a member:
//   a guild: the beds and chests of its base (the house it was founded in) are theirs as they are the leader's: a full
//     rest there, and no trespass or theft (Game.useBed, Game.openChest);
//   a lair: a full rest at the lair, as its lord has (ui.openRestCoop); and while they are away their character can
//     guard it (game/coopaway.js ACTS.guard): it stands in the lair in its waking hours and fights on Auto beside the
//     lord's people against the raids that come while the lord is here (Game.lairRaidUnseen, scenes.lairRaid), for
//     half what the fight teaches; beaten, it rests KO_HOURS;
//   either: the party room of one who has a guild or a lair (Game.maxParty).
// The host's game keeps who is in whose (S.coopBands, shared, never turned back by a rewind): an entry for each member,
// { lead, kind, name, since }. What each player leads (its kind and name, and the guild's base or the lair) is in their
// entry, written by their own game (game/coopaway.js write: band). A member leaves, or the leader puts them out,
// whenever either likes; it ends by itself when the leader no longer leads that guild or holds that lair, or when
// either of them is removed from the world. Each game keeps a copy of its own (S.coopMember) for the rules above.
// Messages ('g.'): q (ask to join, or invite) to the host, which checks it, passes it on as ask, and keeps it a minute;
// a (the answer) to the host; in, no and out from it; leave (to leave, or to put a member out) to the host; guard (a
// raid the guards of a lair fought) from the lord to the host.
import { STORY_RECRUITS } from '../data/story_recruits.js';
import { MONSTERS } from '../data/monsters.js';
import * as LR from '../rpg/lair.js';
import { clamp } from '../core/math.js';
import { HOUR } from '../sim/time.js';
import { esc } from '../ui/dom.js';
import { kitUnits, fightGains, fightGainsBy, xpByOf, xpEachOf, when, awake, KO_HOURS } from './coopaway.js';

export const ASK_FOR = 60000; // ms: a question stands this long
const CHECK_EVERY = 5000; // ms: the host looks over the memberships this often
export const KIND_NAME = { guild: 'guild', lair: 'lair' };

// ------------------------------------------------------------------ the rules (pure)
// What a player leads, from their own state: { kind, name, base } for a guild (base: the house it was founded in, if
// they still own it), { kind, name, lid } for a lair they hold, or null.
export function bandOf(S) {
  if (S?.guild) return { kind: 'guild', name: S.guild.name || 'A guild', base: S.house && S.guild.base === S.house ? S.house : null };
  if (LR.holds(S || {})) return { kind: 'lair', name: LR.LAIRS[S.lair.id]?.name || 'A lair', lid: S.lair.id };
  return null;
}
// Why the player `key` cannot be taken into what `lead` leads, or null. bands: S.coopBands; leads(k): what player k
// leads (bandOf, or their entry's band); names(k): a name.
export function joinProblem(bands, leads, key, lead, names = (k) => k) {
  if (!key || !lead || key === lead) return 'Not with yourself.';
  const b = leads(lead);
  if (!b) return `${names(lead)} leads no guild and holds no lair.`;
  const own = leads(key);
  if (own) return own.kind === 'guild' ? `${names(key)} leads a guild of their own: a player is in one guild at a time.` : `${names(key)} holds a lair of their own: nobody holds a lair and serves in another's.`;
  const cur = bands?.[key];
  if (cur) return cur.lead === lead ? `${names(key)} is in ${cur.name} already.` : `${names(key)} is in ${cur.name}: a player is in one guild or lair at a time, never both.`;
  return null;
}
// The memberships after the host's look over them: those whose leader no longer leads that guild or lair, whose
// member now leads one, or whose either is no longer of the world, are gone (with why); a renamed one is renamed.
// { bands, gone: [{ key, lead, name, kind, why }] }
export function prune(bands, leads, isMember) {
  const out = {}, gone = [];
  for (const [key, m] of Object.entries(bands || {})) {
    const b = leads(m.lead);
    const why = !isMember(key) ? 'member_left' : !isMember(m.lead) ? 'lead_left' : !b || b.kind !== m.kind || (m.kind === 'lair' && m.lid && b.lid !== m.lid) ? 'dissolved' : leads(key) ? 'own' : null;
    if (why) { gone.push({ key, lead: m.lead, name: m.name, kind: m.kind, why }); continue; }
    out[key] = b.name !== m.name ? { ...m, name: b.name } : m;
  }
  return { bands: out, gone };
}
const WHY = {
  left: 'left it', out: 'was put out of it', member_left: 'is no longer of this world', lead_left: 'is gone: its leader is no longer of this world',
  dissolved: 'is gone: its leader no longer leads it', own: 'was left: they lead one of their own now',
};

// ------------------------------------------------------------------ the game's side
export class CoopGuild {
  constructor(g, C) {
    this.g = g; this.C = C;
    this.q = new Map(); // (the host) `${from}>${to}` -> { from, to, how, lead, key, t }: questions waiting for their answer
    this.sent = new Map(); // to -> ms: questions you sent, so you do not send the same twice
    this.checkAt = 0;
    this.recruiting = new Map();
    C.on('g.recruit', (from, m) => this.recruitRequest(from, m));
    C.on('g.answer', (from, m) => {
      const req = this.recruiting.get(m.token);
      if (!req || req.lead !== from) return;
      this.recruiting.delete(m.token);
      this.g.journal(m.ok ? `${req.name} joined the lair.` : `The lair did not take in ${req.name}.`, true);
      if (!m.ok) req.refuse?.();
    });
    C.listen('reset', () => this.recruiting.clear());
    C.on('g.q', (from, m) => this.gotQ(from, m));
    C.on('g.ask', (from, m) => this.gotAsk(from, m));
    C.on('g.a', (from, m) => this.gotA(from, m));
    C.on('g.in', (from, m) => this.gotIn(from, m));
    C.on('g.no', (from, m) => this.gotNo(from, m));
    C.on('g.leave', (from, m) => this.gotLeave(from, m));
    C.on('g.out', (from, m) => this.gotOut(from, m));
    C.on('g.guard', (from, m) => this.gotGuard(from, m));
    C.listen('reset', () => { this.q.clear(); this.sent.clear(); });
    (C.ticks ||= []).push(() => this.tick());
    (C.menu ||= []).push((key) => this.menu(key));
  }
  get S() { return this.g.S; }
  bands() { return this.S?.coopBands || {}; }
  // what player `key` leads: yours from your own state, another's from their entry
  leads(key) { return key === this.C.meKey ? bandOf(this.S) : this.C.away.entry(key)?.band || null; }
  // the one you are in, as the world has it: { lead, kind, name, since } or null
  mine() { return this.bands()[this.C.meKey] || null; }
  // the players in what you lead: [{ key, name, since }]
  members(lead = this.C.meKey) { return Object.entries(this.bands()).filter(([, m]) => m.lead === lead).map(([key, m]) => ({ key, name: this.C.nameOf(key), since: m.since })); }
  // (Game.useBed, Game.openChest) the house that is the base of the guild you are in, or null
  base() { const m = this.S?.coopMember; return m?.kind === 'guild' ? this.C.away.entry(m.lead)?.band?.base || null : null; }
  // (ui.openRestCoop, Game.restAtLair) the lair of the lord you serve, or null
  lair() { const m = this.S?.coopMember; return m?.kind === 'lair' ? this.C.away.entry(m.lead)?.band?.lid || null : null; }
  problem(key, lead) { return joinProblem(this.bands(), (k) => this.leads(k), key, lead, (k) => (k === this.C.meKey ? 'You' : this.C.nameOf(k))); }

  propose(id, wild = false, refuse = null) {
    const m = this.mine(), C = this.C;
    if (m?.kind !== 'lair' || !C.person(m.lead)) { refuse?.(); return 'Your lair leader must be online.'; }
    const token = crypto.randomUUID(), name = id==='rimuru'?'Rimuru Tempest':(wild ? MONSTERS : STORY_RECRUITS)[id].name;
    const req = { lead: m.lead, name, refuse };
    this.recruiting.set(token, req);
    if (!C.send(m.lead, { k: 'g.recruit', token, id, wild, lid: m.lid || this.lair() })) {
      this.recruiting.delete(token); refuse?.(); return 'Could not reach your leader.';
    }
    setTimeout(() => {
      if (!this.recruiting.delete(token)) return;
      if (!this.S?.flags?.[id + '.joined']) { refuse?.(); this.g.ui.toast('Recruitment request expired.'); }
    }, ASK_FOR + 5000);
    return `Asked ${C.nameOf(m.lead)} to accept ${name} into ${m.name}.`;
  }
  recruitRequest(from, { token, id, wild, lid }) {
    const C = this.C, S = this.S;
    const valid = () => {
      const b = this.bands()[from];
      if (!S?.coop || S !== this.S || !C.person(from) || b?.kind !== 'lair' || b.lead !== C.meKey ||
          !LR.holds(S) || S.lair.id !== lid || (b.lid && b.lid !== lid) || LR.bedsUsed(S) >= LR.beds(S)) return false;
      if (wild) return Object.hasOwn(MONSTERS, id) && LR.submits(S, [id], () => 0) === id;
      if(id==='rimuru') return !!S.npcs[id]?.traveler && S.npcs[id].alive && !S.npcs[id].inParty && S.npcs[id].sponsor===from;
      return ['brain', 'zenberu', 'zaryusu', 'hamsuke', 'clementine'].includes(id) && !S.flags[id + '.joined'] &&
        !S.flags[id + '.dead'] && !S.npcs[id]?.guildNPC && !(['zenberu', 'zaryusu'].includes(id) && S.flags['lizardmen.subjugated']);
    };
    const reply = ok => C.send(from, { k: 'g.answer', token, ok });
    if (!valid()) return reply(false);
    const name = id==='rimuru'?'Rimuru Tempest':(wild ? MONSTERS : STORY_RECRUITS)[id].name;
    this.g.ui.coopPrompt(`${esc(C.nameOf(from))} proposes <b>${esc(name)}</b> for your lair. Accept this recruit?`, 'Approve', 'Decline', yes => {
      if (!yes || !valid()) return reply(false);
      const ok = !!(wild ? this.g.makeLairMember(id) : this.g.joinStory(id));
      if (ok) { C.syncSoon(); this.g.autosave('recruit', true); }
      reply(ok);
    }, ASK_FOR);
  }

  // ------------------------------------------------------------------ the player menu
  menu(key) {
    const C = this.C, me = C.meKey, bands = this.bands(), name = C.nameOf(key), out = [];
    const mine = this.leads(me), theirs = this.leads(key);
    if (bands[key]?.lead === me) out.push({ label: `Put ${name} out of ${bands[key].name}`, fn: () => this.putOut(key) });
    else if (bands[me]?.lead === key) out.push({ label: `Leave ${bands[me].name}`, fn: () => this.leave() });
    else {
      if (mine && !this.problem(key, me)) out.push({ label: `Invite ${name} into ${mine.name} (your ${KIND_NAME[mine.kind]})`, fn: () => this.ask(key, 'inv') });
      if (theirs && !this.problem(me, key)) out.push({ label: `Ask to join ${theirs.name} (${name}'s ${KIND_NAME[theirs.kind]})`, fn: () => this.ask(key, 'ask') });
    }
    return out;
  }
  // Ask to join what `key` leads (how 'ask'), or invite `key` into yours ('inv'). The host passes it on.
  ask(key, how) {
    const C = this.C, me = C.meKey, lead = how === 'ask' ? key : me, member = how === 'ask' ? me : key;
    const why = this.problem(member, lead) || (!C.person(key) ? `${C.nameOf(key)} is not here.` : (this.sent.get(key) || 0) > Date.now() - ASK_FOR ? 'You asked them already. Wait for their answer.' : null);
    if (why) { this.g.ui.toast?.(why, 4000); return why; }
    this.sent.set(key, Date.now());
    if (!C.send(C.hostKey(), { k: 'g.q', to: key, how })) { this.g.ui.toast?.('The host cannot be reached.', 3000); return 'unreachable'; }
    this.g.ui.toast?.(how === 'ask' ? `You asked to join ${this.leads(key)?.name}. Waiting for ${C.nameOf(key)}'s answer…` : `You asked ${C.nameOf(key)} into ${this.leads(me)?.name}. Waiting for their answer…`, 4000);
    return null;
  }
  leave() { const m = this.mine(); if (m) this.C.send(this.C.hostKey(), { k: 'g.leave', key: this.C.meKey }); }
  putOut(key) { if (this.bands()[key]?.lead === this.C.meKey) this.C.send(this.C.hostKey(), { k: 'g.leave', key }); }

  // ------------------------------------------------------------------ the host: questions, answers, the list
  // ('g.q') someone asks to join, or invites: checked, and passed on to the one it is for.
  gotQ(from, m) {
    const C = this.C;
    if (!C.host || !this.S?.coop) return;
    const to = String(m?.to || ''), how = m?.how === 'inv' ? 'inv' : 'ask';
    const lead = how === 'ask' ? to : from, key = how === 'ask' ? from : to;
    const here = to === C.meKey || !!C.connOf(to);
    const why = !here ? `${C.nameOf(to)} is not here.` : joinProblem(this.bands(), (k) => this.leads(k), key, lead, (k) => C.nameOf(k));
    if (why) { C.send(from, { k: 'g.no', why }); return; }
    const b = this.leads(lead);
    this.q.set(`${from}>${to}`, { from, to, how, lead, key, t: Date.now() });
    C.send(to, { k: 'g.ask', from, how, kind: b.kind, name: b.name });
  }
  // ('g.ask', from the host) a question for you: a bar at the top, answered to the host.
  gotAsk(from, m) {
    const C = this.C, g = this.g;
    if (from !== C.hostKey() || !this.S?.coop) return;
    const who = String(m.from || ''), name = esc(C.nameOf(who)), band = esc(String(m.name || '').slice(0, 60)), kind = KIND_NAME[m.kind] || 'guild';
    const text = m.how === 'inv'
      ? `<b>${name}</b> asks you into ${band}, their ${kind}.${kind === 'lair' ? ' You would serve in it: a full rest there, and your character can guard it while you are away.' : ' Its base\'s beds and chests would be yours to use.'} You can be in one guild or lair at a time.`
      : `<b>${name}</b> asks to join ${band}, your ${kind}.`;
    g.ui.coopPrompt?.(text, m.how === 'inv' ? 'Join' : 'Let them in', 'No', (yes) => C.send(C.hostKey(), { k: 'g.a', from: who, yes: !!yes }), ASK_FOR);
  }
  // ('g.a') the answer: in the list, or not.
  gotA(from, m) {
    const C = this.C, S = this.S;
    if (!C.host || !S?.coop) return;
    const id = `${String(m?.from || '')}>${from}`, q = this.q.get(id);
    if (!q || Date.now() - q.t > ASK_FOR + 15000) return;
    this.q.delete(id);
    if (!m.yes) { C.send(q.from, { k: 'g.no', why: `${C.nameOf(from)} said no.` }); return; }
    const why = joinProblem(this.bands(), (k) => this.leads(k), q.key, q.lead, (k) => C.nameOf(k));
    if (why) { C.send(q.from, { k: 'g.no', why }); C.send(q.to, { k: 'g.no', why }); return; }
    const b = this.leads(q.lead);
    (S.coopBands ||= {})[q.key] = { lead: q.lead, kind: b.kind, name: b.name, since: S.t, ...(b.lid ? { lid: b.lid } : {}) };
    C.syncSoon();
    this.g.save?.(this.g.coopSlot?.(), true);
    const msg = { k: 'g.in', key: q.key, lead: q.lead, kind: b.kind, name: b.name };
    C.send(q.key, msg); C.send(q.lead, msg);
  }
  // ('g.leave') a member leaves, or their leader puts them out.
  gotLeave(from, m) {
    const C = this.C, S = this.S, key = String(m?.key || ''), b = S?.coopBands?.[key];
    if (!C.host || !b || (from !== key && from !== b.lead)) return;
    delete S.coopBands[key];
    C.syncSoon();
    this.g.save?.(this.g.coopSlot?.(), true);
    const msg = { k: 'g.out', key, lead: b.lead, kind: b.kind, name: b.name, why: from === key ? 'left' : 'out' };
    C.send(key, msg); C.send(b.lead, msg);
  }
  // (each frame, the host) memberships that have lost their reason, gone; questions left unanswered, dropped.
  check() {
    const C = this.C, S = this.S, now = Date.now();
    if (!C.host || !S?.coop || now < this.checkAt) return;
    this.checkAt = now + CHECK_EVERY;
    for (const [id, q] of this.q) if (now - q.t > ASK_FOR + 15000) this.q.delete(id);
    if (!S.coopBands || !Object.keys(S.coopBands).length) return;
    const isMember = (k) => (C.world?.members || []).some((x) => x.key === k);
    // A missing away record is not evidence that the leader dissolved their band.
    const r = prune(S.coopBands, k => {
      if (k === C.meKey || C.away.entry(k)?.band !== undefined) return this.leads(k);
      const prior = Object.values(S.coopBands).find(m => m.lead === k);
      return prior && { kind: prior.kind, lid: prior.lid, name: prior.name };
    }, isMember);
    if (!r.gone.length && Object.keys(r.bands).every((k) => r.bands[k] === S.coopBands[k])) return;
    S.coopBands = r.bands;
    C.syncSoon();
    for (const x of r.gone) { const msg = { k: 'g.out', key: x.key, lead: x.lead, kind: x.kind, name: x.name, why: x.why }; C.send(x.key, msg); C.send(x.lead, msg); }
  }

  // ------------------------------------------------------------------ what you hear
  gotIn(from, m) {
    const C = this.C;
    if (from !== C.hostKey()) return;
    if (m.lead === C.meKey) { this.g.journal(`${C.nameOf(m.key)} is in ${m.name} now: ${m.kind === 'lair' ? 'they serve in your lair' : 'a member of your guild'}.`, true); this.g.sfx?.('quest'); }
    this.sent.delete(m.key === C.meKey ? m.lead : m.key);
  }
  gotNo(from, m) {
    if (from !== this.C.hostKey()) return;
    this.g.ui.toast?.(String(m?.why || 'No.').slice(0, 160), 4500);
  }
  gotOut(from, m) {
    const C = this.C;
    if (from !== C.hostKey() || m.lead !== C.meKey) return; // (the member hears it from the list: tick)
    this.g.journal(`${C.nameOf(m.key)} ${m.why === 'out' ? 'is out of' : m.why === 'left' ? 'left' : 'is no longer in'} ${m.name}.`, true);
  }

  // ------------------------------------------------------------------ every frame
  tick() {
    const C = this.C, S = this.S;
    if (!S?.coop || (C.guest && !C.ready)) return;
    this.check();
    // your own: the copy the rules read (rpg/lair.js canHold, Game.guildRequirements, Game.maxParty), and the news
    const cur = this.mine(), was = S.coopMember || null;
    if ((cur?.lead || null) !== (was?.lead || null) || (cur?.kind || null) !== (was?.kind || null)) {
      if (was && (!cur || cur.lead !== was.lead)) this.g.journal(`You are no longer in ${was.name}, ${C.nameOf(was.lead)}'s ${KIND_NAME[was.kind]}.`, true);
      if (cur) { this.g.journal(`You are in ${cur.name}, ${C.nameOf(cur.lead)}'s ${KIND_NAME[cur.kind]}, now.`, true); this.g.sfx?.('quest'); }
    }
    if (cur) S.coopMember = { lead: cur.lead, kind: cur.kind, name: cur.name, since: cur.since };
    else if (was) delete S.coopMember;
    // guarding a lair you no longer serve in: your character stays out of the world instead
    if (C.away.act() === 'guard' && !this.canGuard()) { C.away.setAct('away'); this.g.ui.toast?.('You serve in no lair now: while you are away, your character is away too.', 4000); }
  }
  canGuard() { return !!this.lair(); }

  // ------------------------------------------------------------------ guarding a lair (the lord's game)
  // The characters of your lair's players who are away and guarding it now, as units on Auto: awake, not hired, not
  // getting over a beating. { units, keys }
  guards(ctx) {
    const C = this.C, S = this.S, me = C.meKey, units = [], keys = [];
    if (!S?.coop || !C.online || !LR.holds(S)) return { units, keys };
    for (const [key, b] of Object.entries(this.bands())) {
      const e = C.away.entry(key);
      if (b.lead !== me || b.kind !== 'lair' || !C.away.absent(key) || e?.act !== 'guard' || !e.kit?.chars?.length) continue;
      if (!awake(S.t) || (e.ko && S.t < e.ko) || C.hire?.busy(key)) continue;
      const us = kitUnits(this.g, JSON.parse(JSON.stringify(e.kit)), key, 'ally', ctx);
      for (const u of us) { u.guard = key; u.owner = undefined; u.name = `${u.name} [guard]`; }
      units.push(...us); keys.push(key);
    }
    return { units, keys };
  }
  // A raid they fought in is over: what each of them learned (half, of a raid won) and whether they were beaten, to
  // the host, which keeps their entries. foes: [mid, lvl] of the raiders killed.
  guarded(keys, won, foes, raidName) {
    const C = this.C, D = LR.lairDef(this.S);
    for (const key of keys || []) {
      const kit = C.away.entry(key)?.kit, xp = won && foes.length ? fightGains(kit, foes).xp : 0;
      const xpBy = won && foes.length ? fightGainsBy(kit?.chars, foes) : null; // each by their own level (xp: what an older host reads)
      C.send(C.hostKey(), { k: 'g.guard', key, won: !!won, xp, xpBy, raid: String(raidName || 'Raiders').slice(0, 80), lair: D?.name || 'the lair' });
    }
  }
  // ('g.guard', the host) into the entry of a guard: the line in their log, the experience, and a beating's rest.
  gotGuard(from, m) {
    const C = this.C, S = this.S;
    if (!C.host || !S?.coopAway) return;
    const key = String(m?.key || ''), e = S.coopAway[key], b = this.bands()[key];
    if (!e || !b || b.lead !== from || b.kind !== 'lair' || !C.away.absent(key)) return;
    const xp = clamp(Math.floor(+m.xp || 0), 0, 1e7), won = !!m.won, by = xpByOf(m.xpBy, 1e7);
    const n = { ...e, got: { xp: { ...(e.got?.xp || {}) }, coin: e.got?.coin || 0 }, log: [...(e.log || [])], hrs: { ...(e.hrs || {}) } };
    const each = {};
    if (xp || by) for (const c of e.kit?.chars || []) { const id = c.isPlayer ? 'player' : c.id; each[id] = by ? by[id] || 0 : xp; n.got.xp[id] = (n.got.xp[id] || 0) + each[id]; }
    n.hrs.guard = (n.hrs.guard || 0) + 1;
    if (won) n.hrs.guardWon = (n.hrs.guardWon || 0) + 1;
    else n.ko = S.t + KO_HOURS * HOUR;
    n.log.push(`${when(S.t)}: ${String(m.raid).slice(0, 80)} came for ${String(m.lair).slice(0, 60)}, and you stood with ${C.nameOf(from)}'s people: ${won ? `the lair held${xp || by ? `, ${xpEachOf(e.kit?.chars, each)}` : ''}` : 'they broke through; you were beaten and rested after'}.`);
    while (n.log.length > 40) n.log.shift();
    S.coopAway[key] = n;
    C.syncSoon();
  }
}

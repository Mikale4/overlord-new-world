// Commissions between players in a co-op world (docs/ONLINE.md, Inside the world: Hiring a player).
//
// A player is never recruited, only commissioned: at the price they set, paid up front. Each member sets their terms
// in the co-op panel (a price for each battle or each day, and how many), and whether they are for hire while they
// are here. While they are away their character is for hire if its activity is "Available for hire"
// (game/coopaway.js). Both show on the Adventurers' Guild request board, and in the menu you get by walking up to them.
//   - Hiring a player who is here asks them. If they take it, the hirer pays the whole price, they join the hirer's
//     party and play their own character in the hirer's fights (game/coopbattle.js), as any party member does.
//   - Hiring a character whose player is away: it comes with you, a pace behind, with the companions there is room
//     for, and they fight on Auto in your fights, and in the fights of the party you are in (a member's stand-ins come
//     with them into the fights the others start: game/coopbattle.js unitsFor). It is rested for each fight (as it
//     always is while its player is away), and learns half what the fight teaches.
//   - A member of a party hires too: what they hire takes one of the leader's free places (game/coopparty.js), and a
//     player they hire who is here joins the party through its leader (CoopParty.bring).
// The Guild holds the money: the host's game keeps the contract (S.coopJobs, shared) and pays the one hired as the
// job is done, their price for each battle fought together (one they were in to its end, won or lost) or for each
// day. It ends when it is done, after MAX_DAYS, when either of them leaves the party or the world, when the hirer
// lets them go, when the player of a character hired while they were away comes back, or when that character falls
// in a fight. The part not earned goes back to the hirer (when they are next in the world, if they are not now).
//
// Messages ('h.'): ask/yes/no between the two; open/fought/end to the host; opened/paid/ended from it.
import * as CH from '../rpg/character.js';
import { clamp, fmtCoins } from '../core/math.js';
import { DAY } from '../sim/time.js';
import { esc } from '../ui/dom.js';
import { kitUnits, fightGains, fightGainsBy, xpByOf, xpEachOf, when } from './coopaway.js';

export const MAX_DAYS = 10; // a commission runs out after this long (as an adventurer's: sim/commission.js)
export const MAX_N = { battle: 20, day: 10 };
export const MAX_PER = 100000; // copper: 1000 gold
export const ASK_FOR = 60000; // ms: an offer stands this long
const OPEN_WAIT = 15000; // ms: the host's answer to a contract

// ------------------------------------------------------------------ the rules (pure)
export function cleanTerms(t) {
  if (!t || typeof t !== 'object') return null;
  const unit = t.unit === 'day' ? 'day' : 'battle';
  return { per: clamp(Math.floor(+t.per || 0), 1, MAX_PER), n: clamp(Math.floor(+t.n || 0), 1, MAX_N[unit]), unit };
}
export const sameTerms = (a, b) => !!a && !!b && a.per === b.per && a.n === b.n && a.unit === b.unit;
export const priceOf = (t) => t.per * t.n;
export const termsText = (t) => `${t.n} ${t.unit}${t.n > 1 ? 's' : ''} at ${fmtCoins(t.per)} each (${fmtCoins(priceOf(t))})`;

// A new contract: the whole price held by the Guild.
export function openJob(id, o, t) {
  const tm = cleanTerms(o), price = priceOf(tm);
  return {
    id, by: o.by, byName: o.byName, to: o.to, toName: o.toName, ...tm, stand: !!o.stand, comps: Math.max(0, o.comps | 0),
    t0: t, until: t + (tm.unit === 'day' ? Math.min(tm.n, MAX_DAYS) * DAY + 60 : MAX_DAYS * DAY), nextPay: tm.unit === 'day' ? t + DAY : null,
    done: 0, held: price, paid: price, unpaid: 0, owe: 0, state: 'on', why: null, bids: [], toldBy: false, toldTo: false,
  };
}
// One battle (bid: the fight's id, counted once) or one day done: its pay, out of what the Guild holds, owed to the
// one hired (unpaid) until it reaches them.
export function payOne(job, bid = null) {
  if (job?.state !== 'on' || (bid && job.bids.includes(bid))) return { job, coin: 0 };
  const coin = Math.min(job.per, job.held);
  const n = { ...job, done: job.done + 1, held: job.held - coin, unpaid: (job.unpaid || 0) + coin, bids: bid ? [...job.bids, bid].slice(-12) : job.bids };
  if (n.unit === 'day') n.nextPay = (job.nextPay || job.t0) + DAY;
  if (n.done >= n.n) { n.state = 'over'; n.why = 'done'; n.owe = (n.owe || 0) + n.held; n.held = 0; }
  return { job: n, coin };
}
// Ended early: what the Guild still holds is owed back to the hirer.
export function endJob(job, why) {
  if (job?.state !== 'on') return job;
  return { ...job, state: 'over', why, owe: (job.owe || 0) + job.held, held: 0 };
}
const WHY = {
  done: 'The job is done.', ran_out: `It ran its ${MAX_DAYS} days.`, quit: 'The one hired left the party.', let_go: 'The hirer let them go.',
  left: 'The one hired left the world.', hirer_left: 'The hirer left the world.', back: 'Their player came back.', fell: 'They fell in a fight.', void: 'It never began.',
};
export const whyText = (w) => WHY[w] || 'It is over.';

// ------------------------------------------------------------------ the game's side
export class CoopHire {
  constructor(g, C) {
    this.g = g; this.C = C;
    this.asked = new Map(); // key -> { t, terms } : offers you made, waiting on their answer
    this.opening = new Map(); // key -> { t, terms, paid, stand, comps } : contracts you paid for, waiting on the host
    this.seen = new Set(); // ids of contracts whose two were seen in one party (here)
    this.sentEnd = new Set();
    this.checkAt = 0;
    C.on('h.ask', (from, m) => this.gotAsk(from, m));
    C.on('h.yes', (from, m) => this.gotYes(from, m));
    C.on('h.no', (from, m) => this.gotNo(from, m));
    C.on('h.open', (from, m) => this.gotOpen(from, m));
    C.on('h.opened', (from, m) => this.gotOpened(from, m));
    C.on('h.fought', (from, m) => this.gotFought(from, m));
    C.on('h.end', (from, m) => this.gotEnd(from, m));
    C.on('h.paid', (from, m) => this.gotPaid(from, m));
    C.on('h.ended', (from, m) => this.gotEnded(from, m));
    C.listen('left', (key) => this.gone(key));
    C.listen('reset', () => { this.asked.clear(); this.refundOpening(); this.seen.clear(); this.sentEnd.clear(); });
    (C.ticks ||= []).push(() => this.tick());
    (C.menu ||= []).push((key) => this.menu(key));
  }
  // (the player menu) hire them, if they are for hire
  menu(key) {
    const o = this.offerOf(key);
    return o && !this.jobOf(key) ? [{ label: `Hire ${o.name}: ${termsText(o.terms)}`, fn: () => this.g.ui.hireAsk?.(key) }] : [];
  }
  get S() { return this.g.S; }
  jobs() { return Object.values(this.S?.coopJobs || {}); }
  on() { return this.jobs().filter((j) => j.state === 'on'); }
  // the contract the one hired is under now, if any
  jobOf(key) { return this.on().find((j) => j.to === key) || null; }
  // stand-ins you hired, now with you
  standIns() { const me = this.C.meKey; return this.on().filter((j) => j.stand && j.by === me); }
  // a character away who is working for someone (game/coopaway.js: placed with them, not at its work)
  busy(key) { return this.on().find((j) => j.stand && j.to === key) || null; }
  // places in your party your stand-ins take (Game.maxParty)
  placesTaken() { return this.standIns().reduce((s, j) => s + 1 + (j.comps || 0), 0); }

  // ------------------------------------------------------------------ your terms
  terms() { return cleanTerms(this.S?.coopTerms) || { per: 50, n: 3, unit: 'battle' }; }
  forHire() { return !!this.S?.coopForHire; }
  setTerms(t, forHire = this.forHire()) {
    const S = this.S;
    if (!S?.coop) return;
    S.coopTerms = cleanTerms(t);
    S.coopForHire = !!forHire;
    this.C.away.write(true);
  }
  // What another member offers, as their entry says: { terms, here, stand } or null if they are not for hire now.
  offerOf(key) {
    const e = this.C.away.entry(key), t = cleanTerms(e?.terms);
    if (!t || key === this.C.meKey) return null;
    if (this.C.away.absent(key)) return e.act === 'hire' && e.kit?.chars?.length ? { terms: t, here: false, stand: true, name: e.name } : null;
    return e.forHire && this.C.person(key) ? { terms: t, here: true, stand: false, name: e.name || this.C.nameOf(key) } : null;
  }
  // Everyone you could hire now (the Guild's board): [{ key, name, terms, here, lvl, busy }]
  forHireList() {
    const out = [];
    for (const m of this.C.world?.members || []) {
      const o = this.offerOf(m.key);
      if (!o) continue;
      const e = this.C.away.entry(m.key), pc = e?.kit?.chars?.find((c) => c.isPlayer);
      out.push({ key: m.key, name: o.name || m.name, terms: o.terms, here: o.here, lvl: pc ? CH.totalLevel(pc) : null, busy: !!this.jobOf(m.key) });
    }
    return out;
  }

  // ------------------------------------------------------------------ hiring
  // Why you cannot hire them now, or null.
  problem(key) {
    const g = this.g, S = this.S, o = this.offerOf(key), me = this.C.meKey;
    if (!o) return 'They are not for hire.';
    if (this.jobOf(key)) return 'They are working for someone already.';
    if (this.jobOf(me)) return 'You are working for someone yourself.';
    if (this.on().some((j) => j.by === me && j.to === key)) return 'You have hired them already.';
    if ((S.coin || 0) < priceOf(o.terms)) return `You cannot pay ${fmtCoins(priceOf(o.terms))} up front.`;
    const P = this.C.party;
    if (!(P.p && P.inParty(key)) && P.room() < 1) return P.p && !P.leader ? 'Your party has no free place for them: its leader has none to give.' : 'Your party is full. Send a companion to wait (Party menu) to make room.';
    if (S.coopDown || g.mode === 'battle') return 'Not now.';
    return null;
  }
  // Hire them at their terms: a player here is asked; a character away is hired at once (when the host says so).
  hire(key) {
    const why = this.problem(key);
    if (why) return why;
    const o = this.offerOf(key), C = this.C;
    if (o.here) {
      this.asked.set(key, { t: Date.now(), terms: o.terms });
      const lead = C.party.p && !C.party.leader ? C.party.p.leader : undefined; // (a member hiring: the one whose party they join)
      if (!C.send(key, { k: 'h.ask', terms: o.terms, lead })) { this.asked.delete(key); return 'They cannot be reached.'; }
      return null;
    }
    const e = C.away.entry(key), comps = Math.max(0, Math.min((e.kit.chars.length || 1) - 1, C.party.room() - 1));
    return this.pay(key, o.terms, true, comps);
  }
  // You pay the whole price (the Guild holds it from now) and ask the host to write the contract.
  pay(key, terms, stand, comps) {
    const S = this.S, C = this.C, price = priceOf(terms);
    if ((S.coin || 0) < price) return `You cannot pay ${fmtCoins(price)} up front.`;
    S.coin -= price;
    this.opening.set(key, { t: Date.now(), terms, paid: price, stand, comps });
    if (!C.send(C.hostKey(), { k: 'h.open', to: key, terms, stand, comps })) { this.refund(key); return 'The host cannot be reached.'; }
    return null;
  }
  refund(key) {
    const o = this.opening.get(key);
    if (!o) return;
    this.opening.delete(key);
    if (this.S) this.S.coin += o.paid;
  }
  refundOpening() { for (const key of [...this.opening.keys()]) this.refund(key); }
  // (the one asked) someone wants to hire you
  gotAsk(from, m) {
    const C = this.C, t = cleanTerms(m.terms), mine = this.terms(), P = C.party;
    const no = (why) => C.send(from, { k: 'h.no', why });
    if (!this.S?.coop || !this.forHire()) return no(`${C.meName} is not for hire.`);
    if (!sameTerms(t, mine)) return no(`${C.meName}'s terms have changed: ${termsText(mine)}.`);
    if (this.jobOf(C.meKey)) return no(`${C.meName} is working for someone already.`);
    if (P.p && !P.inParty(from)) return no(`${C.meName} is in another party.`);
    this.g.ui.coopPrompt?.(`<b>${esc(C.nameOf(from))}</b> wants to hire you: ${esc(termsText(t))}, paid up front to the Guild, which pays you as the job is done. You would join their party.`, 'Take the job', 'No', (yes) => {
      if (!C.online) return;
      if (!yes) { no(`${C.meName} turned the job down.`); return; }
      if (P.p && !P.inParty(from)) { this.g.ui.toast?.('Leave your party first.'); no(`${C.meName} is in another party.`); return; }
      P.asked.set(from, Date.now()); // (their party's word, when it comes, is taken)
      if (m.lead && C.party.p == null) P.asked.set(String(m.lead).slice(0, 80), Date.now()); // (from its leader, when a member of it hires you)
      C.send(from, { k: 'h.yes', terms: t, comps: P.activeComps().length });
    }, ASK_FOR);
  }
  // (the hirer) they took it
  gotYes(from, m) {
    const a = this.asked.get(from);
    if (!a || Date.now() - a.t > ASK_FOR * 1.5 || !sameTerms(cleanTerms(m.terms), a.terms)) return;
    this.asked.delete(from);
    const why = this.pay(from, a.terms, false, m.comps | 0);
    if (why) { this.g.ui.toast?.(why, 4000); this.C.send(from, { k: 'h.no', why: `${this.C.meName} could not pay.` }); }
  }
  gotNo(from, m) { this.asked.delete(from); this.g.ui.toast?.(String(m.why || `${this.C.nameOf(from)} said no.`).slice(0, 160), 4000); }

  // ------------------------------------------------------------------ the host: the contracts
  // (the host) write a contract the hirer has paid for, or turn it down (they get their money back)
  gotOpen(from, m) {
    const C = this.C, S = this.S;
    if (!C.host || !S?.coop) return;
    const to = String(m.to || ''), terms = cleanTerms(m.terms), stand = !!m.stand, away = C.away;
    let why = null;
    if (!away.member(from) || !away.member(to) || from === to || !terms) why = 'They are not a member of this world.';
    else if (this.jobOf(to)) why = `${C.nameOf(to)} is working for someone already.`;
    else if (this.jobOf(from)) why = 'You are working for someone yourself.';
    else if (stand) {
      const e = away.entry(to);
      if (!away.absent(to) || e?.act !== 'hire' || !sameTerms(cleanTerms(e.terms), terms)) why = `${C.nameOf(to)}'s character is not for hire at those terms now.`;
    } else if (away.absent(to)) why = `${C.nameOf(to)} is gone.`;
    if (why) { C.send(from, { k: 'h.opened', to, ok: false, why }); return; }
    const id = `${from}>${to}:${Date.now().toString(36)}`;
    const e = away.entry(to);
    S.coopJobs ||= {};
    S.coopJobs[id] = openJob(id, { ...terms, by: from, byName: C.nameOf(from), to, toName: e?.name || C.nameOf(to), stand, comps: stand ? m.comps | 0 : 0 }, S.t);
    C.syncSoon();
    C.send(from, { k: 'h.opened', to, ok: true, id });
    if (!stand) C.send(to, { k: 'h.opened', to, ok: true, id, by: from });
  }
  gotOpened(from, m) {
    const C = this.C, g = this.g;
    if (from !== C.hostKey()) return;
    if (m.by) { g.journal(`You are hired by ${C.nameOf(m.by)}. The Guild pays you as the job is done.`, true); return; } // (the one hired)
    const o = this.opening.get(m.to);
    if (!o) { if (m.ok && m.id) C.send(C.hostKey(), { k: 'h.end', id: m.id, why: 'void' }); return; } // (too late: given back here already)
    if (!m.ok) { this.refund(m.to); g.ui.toast?.(String(m.why || 'The Guild would not take it.').slice(0, 160), 4000); return; }
    this.opening.delete(m.to);
    const name = C.away.entry(m.to)?.name || C.nameOf(m.to);
    g.journal(`You hire ${name}: ${termsText(o.terms)}, paid up front. The Guild pays them as the job is done, and gives back what they do not earn.`, true);
    g.sfx?.('coin');
    if (!o.stand && !C.party.inParty(m.to)) C.party.bring(m.to, o.comps);
    if (o.stand) { g.entities?.syncCompanions?.(); g.ui.partyChanged?.(); }
  }
  // (the host) one battle fought, reported by the one hired (here) or by the hirer (a character away)
  gotFought(from, m) {
    const C = this.C, S = this.S, j = S?.coopJobs?.[m.id];
    if (!C.host || j?.state !== 'on' || from !== (j.stand ? j.by : j.to) || j.unit !== 'battle') return;
    const r = payOne(j, String(m.bid || '').slice(0, 60) || null);
    if (!r.coin && r.job === j) return;
    let job = r.job;
    if (j.stand) {
      job = this.payStand(job, clamp(Math.floor(+m.xp || 0), 0, 1e6), `fought for ${j.byName}`, xpByOf(m.xpBy, 1e6));
      if (m.fell && job.state === 'on') job = endJob(job, 'fell');
    }
    S.coopJobs[j.id] = job;
    C.syncSoon();
  }
  // (the host) what a character away earns goes into its entry, for its player's return (game/coopaway.js)
  payStand(job, xp, what, by = null) {
    const A = this.S.coopAway, e = A?.[job.to];
    if (!e) return job;
    const coin = job.unpaid || 0, got = { xp: { ...(e.got?.xp || {}) }, coin: (e.got?.coin || 0) + coin };
    // each by their own level when the fighter's game said so (by: { id: n }), else the same for all (an older game)
    const who = (e.kit?.chars || []).slice(0, 1 + (job.comps || 0)), each = {};
    if (xp > 0 || by) for (const c of who) { const id = c.isPlayer ? 'player' : c.id; each[id] = by ? by[id] || 0 : xp; got.xp[id] = (got.xp[id] || 0) + each[id]; }
    const log = [...(e.log || []), `${when(this.S.t)}: ${what} (${job.done} of ${job.n}): ${fmtCoins(coin)}${xp > 0 || by ? `, ${xpEachOf(who, each)}` : ''}.`].slice(-40);
    const k = job.unit === 'day' ? 'hiredDays' : 'hired';
    A[job.to] = { ...e, got, log, hrs: { ...(e.hrs || {}), [k]: ((e.hrs?.[k]) || 0) + 1 } };
    return { ...job, unpaid: 0 };
  }
  gotEnd(from, m) {
    const C = this.C, S = this.S, j = S?.coopJobs?.[m.id];
    if (!C.host || !j || (from !== j.by && from !== j.to)) return;
    if (m.why === 'void' && from === j.by) { S.coopJobs[j.id] = { ...endJob(j, 'void'), owe: 0 }; C.syncSoon(); return; }
    if (j.state !== 'on') return;
    const why = ['quit', 'let_go', 'fell'].includes(m.why) ? m.why : from === j.to ? 'quit' : 'let_go';
    S.coopJobs[j.id] = endJob(j, why);
    C.syncSoon();
  }
  // (the host) a member left the world: what they were in ends
  gone(key) {
    const C = this.C, S = this.S;
    if (!C.host || !S?.coopJobs) return;
    let any = false;
    for (const j of this.on()) {
      if (j.by === key) { S.coopJobs[j.id] = endJob(j, 'hirer_left'); any = true; } else if (j.to === key && !j.stand) { S.coopJobs[j.id] = endJob(j, 'left'); any = true; }
    }
    if (any) C.syncSoon();
  }
  // (the host, each game hour) days paid, contracts run out
  hourly() {
    const C = this.C, S = this.S;
    if (!C.host || !S?.coopJobs) return;
    let any = false;
    for (const j of this.on()) {
      let job = j;
      while (job.state === 'on' && job.unit === 'day' && S.t >= job.nextPay) { job = payOne(job).job; if (job.stand) job = this.payStand(job, 0, `a day's work for ${job.byName}`); }
      if (job.state === 'on' && S.t >= job.until) job = endJob(job, 'ran_out');
      if (job !== j) { S.coopJobs[j.id] = job; any = true; }
    }
    // contracts over, told to both and a day old, are put away
    for (const j of this.jobs()) if (j.state === 'over' && j.toldBy && j.toldTo && S.t - j.t0 > DAY) { delete S.coopJobs[j.id]; any = true; }
    if (any) C.syncSoon();
  }
  // (the host, every frame) what is owed reaches whoever is here; a character away whose player is back is let go
  flush() {
    const C = this.C, S = this.S;
    if (!C.host || !S?.coopJobs) return;
    const here = (k) => k === C.meKey || !!C.connOf(k);
    let any = false;
    for (const j of this.jobs()) {
      let job = j;
      if (job.state === 'on' && job.stand && here(job.to)) job = endJob(job, 'back');
      if (job.unpaid > 0 && !job.stand && here(job.to) && C.send(job.to, { k: 'h.paid', id: job.id, coin: job.unpaid, done: job.done, n: job.n, unit: job.unit, by: job.by })) job = { ...job, unpaid: 0 };
      if (job.state === 'over') {
        if (!job.toldBy && here(job.by) && C.send(job.by, { k: 'h.ended', id: job.id, refund: job.owe || 0, why: job.why, name: job.toName, role: 'by', done: job.done, n: job.n })) job = { ...job, toldBy: true, owe: 0 };
        if (!job.toldTo) {
          if (job.stand) { const e = S.coopAway?.[job.to]; if (e) S.coopAway[job.to] = { ...e, log: [...(e.log || []), `${when(S.t)}: the job for ${job.byName} is over. ${whyText(job.why)}`].slice(-40) }; job = { ...job, toldTo: true }; } else if (here(job.to) && C.send(job.to, { k: 'h.ended', id: job.id, why: job.why, name: job.byName, role: 'to', done: job.done, n: job.n })) job = { ...job, toldTo: true };
        }
      }
      if (job !== j) { S.coopJobs[j.id] = job; any = true; }
    }
    if (any) C.syncSoon();
  }
  gotPaid(from, m) {
    const S = this.S, C = this.C;
    if (!S || from !== C.hostKey()) return;
    const coin = clamp(Math.floor(+m.coin || 0), 0, MAX_PER * MAX_N.battle);
    S.coin += coin;
    this.g.sfx?.('coin');
    this.g.journal(`The Guild pays you ${fmtCoins(coin)} for ${C.nameOf(m.by)}'s job (${m.done} of ${m.n} ${m.unit}s).`, true);
  }
  gotEnded(from, m) {
    const S = this.S, C = this.C, g = this.g;
    if (!S || from !== C.hostKey()) return;
    this.seen.delete(m.id); this.sentEnd.delete(m.id);
    const refund = clamp(Math.floor(+m.refund || 0), 0, MAX_PER * MAX_N.battle);
    if (m.role === 'by') {
      S.coin += refund;
      g.journal(`Your commission of ${m.name} is over (${m.done} of ${m.n}). ${whyText(m.why)}${refund ? ` The Guild gives you back ${fmtCoins(refund)} they did not earn.` : ''}`, true);
      g.entities?.syncCompanions?.(); g.ui.partyChanged?.();
    } else g.journal(`Your job for ${m.name} is over (${m.done} of ${m.n}). ${whyText(m.why)}`, true);
  }

  // ------------------------------------------------------------------ every frame
  tick() {
    const C = this.C, S = this.S;
    if (!S?.coop || !C.online || (C.guest && !C.ready)) return;
    // an answer from the host that never came: your money back
    for (const [key, o] of this.opening) if (Date.now() - o.t > OPEN_WAIT) { this.refund(key); this.g.ui.toast?.('The Guild did not answer: your money is back.', 4000); }
    this.flush();
    const now = performance.now();
    if (now - this.checkAt < 1000) return;
    this.checkAt = now;
    // a contract between two players here lasts while they are in one party
    const me = C.meKey, P = C.party;
    for (const j of this.on()) {
      if (j.stand || (j.by !== me && j.to !== me) || this.sentEnd.has(j.id)) continue;
      const other = j.by === me ? j.to : j.by;
      if (P.p && P.inParty(other)) { this.seen.add(j.id); continue; }
      if (!this.seen.has(j.id)) continue;
      this.sentEnd.add(j.id);
      C.send(C.hostKey(), { k: 'h.end', id: j.id, why: j.to === me ? 'quit' : 'let_go' });
    }
  }

  // ------------------------------------------------------------------ in battle (game/game.js)
  // The units of your stand-ins, for a fight of yours: each fresh and rested, on Auto.
  standUnits(ctx) { return this.standIns().flatMap((j) => this.unitsOf(j, ctx)); }
  // one contract's: the character and the companions hired with it, from its player's entry
  unitsOf(j, ctx) {
    const e = this.C.away.entry(j.to);
    if (!e?.kit?.chars?.length) return [];
    const kit = { chars: JSON.parse(JSON.stringify(e.kit.chars.slice(0, 1 + (j.comps || 0)))) };
    return kitUnits(this.g, kit, j.to, 'ally', ctx).map((u) => { u.standIn = j.id; u.owner = undefined; return u; });
  }
  // (the one whose fight it is) the stand-ins a party member brings: the contracts their kit names, as this game
  // knows them (theirs, on, for a character away), under the member's command (on Auto)
  memberStands(key, ids, ctx) {
    if (!Array.isArray(ids) || !ids.length) return [];
    return this.on().filter((j) => j.stand && j.by === key && ids.includes(j.id)).flatMap((j) => this.unitsOf(j, ctx).map((u) => { u.owner = key; return u; }));
  }
  // A fight of yours is over: each contract it counts for is reported to the host.
  ended(battle) {
    const C = this.C, me = C.meKey;
    if (!C.online || !battle || !['victory', 'defeat'].includes(battle.state) || battle.meta?.spectate || battle.coop?.watch) return;
    const bid = battle.coop?.bid || `${me}:${battle.seed ?? ''}:${Math.floor(this.S.t)}`;
    // yours, hired for a battle and in it with you to the end
    for (const j of this.standIns()) {
      const us = battle.units.filter((u) => u.standIn === j.id);
      if (!us.length) continue;
      const foes = battle.state === 'victory' ? battle.units.filter((u) => u.side === 'enemy' && !u.alive && !u.left && u.mid).map((u) => [u.mid, u.lvl]) : [];
      const chars = C.away.entry(j.to)?.kit?.chars?.slice(0, 1 + (j.comps || 0)) || [];
      const xp = foes.length ? fightGains({ chars }, foes).xp : 0, xpBy = foes.length ? fightGainsBy(chars, foes) : null; // each by their own level
      const fell = !battle.meta?.arena && !us.find((u) => u.uid.endsWith('~player'))?.alive; // (nobody falls for good on an arena's sand)
      if (j.unit === 'battle') C.send(C.hostKey(), { k: 'h.fought', id: j.id, bid, xp, xpBy, fell });
      else if (fell) C.send(C.hostKey(), { k: 'h.end', id: j.id, why: 'fell' });
    }
    // you, hired by one who fought it with you
    const j = this.jobOf(me);
    if (j && !j.stand && j.unit === 'battle' && battle.shared && battle.coop?.players?.includes(j.by) && battle.coop.players.includes(me) && !battle.gone?.includes(me)) C.send(C.hostKey(), { k: 'h.fought', id: j.id, bid });
  }
  // let a stand-in go (the hirer)
  letGo(id) {
    const j = this.S?.coopJobs?.[id];
    if (j?.state === 'on' && j.by === this.C.meKey) this.C.send(this.C.hostKey(), { k: 'h.end', id, why: 'let_go' });
  }
}

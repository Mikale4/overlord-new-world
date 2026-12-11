// The Proving Ground across worlds (docs/ONLINE.md, step 4): the ladder and the trading post at E-Rantel's Proving
// Ground, shared by every account on the save program (server/worker.js, provingGround), whatever world each plays in.
//
// - The ladder. Enter your party as it is now (you at full health, and the companions in your party); you can enter it
//   again whenever you like, and withdraw it. Find a bout: the save program picks another account's entered party near
//   your rating and level, and the seed of the fight; the two parties fight it out on Auto on the sand (rpg/arena.js
//   boutUnseen, or watched from the stands, turn for turn the same fight), and your game reports who won. Ratings move
//   as in chess (the Elo reckoning): beating a party rated above you gains more. A win also earns a mark at the Proving
//   Ground's quartermaster. Ten bouts a day; a bout found and never fought counts as a loss.
// - The trading post. Put up something from your pack at a price; anyone on any world can buy it. What you buy, what
//   you sold and what you took back waits for you at the post, and is handed over the next time you look in (any of
//   your saves), so nothing is lost if the connection drops halfway.
//
// Honest about its limits: the save program decides who fights whom, the seed, the ratings and who gets what at the
// post, and a listing can be bought only once. It doesn't fight the bouts itself (a Worker on Cloudflare's free plan
// gets far less computing per request than a fight takes), so the result is the one the challenger's game reports;
// and parties and things for sale come from saves kept in players' own browsers. Someone who changes the game's code
// or their save could lie about either.
import { ITEMS } from '../data/items.js';
import { CLASSES } from '../data/classes.js';
import * as CH from '../rpg/character.js';
import * as ARN from '../rpg/arena.js';
import { kitUnits } from './coopaway.js';
import { fmtCoins } from '../core/math.js';

export const PG_ARENA = 'erantel';
export const PG_GAME = 'onw-pg-1';
export const PG_MID = { x: 0.5, y: 20, z: 0.5 }; // where a bout fought unseen is fought (one falls out the same anywhere on a level floor)
export const OLD = 'The save program hasn\'t been updated for this yet. Whoever runs it has to deploy the latest server/worker.js once.';
const PEND_WAIT = 60000; // a sale or purchase that never got an answer is settled after this long
const SEEN_KEEP = 300;

// Can this be sold at the trading post? Not a quest's papers, and not a World Item (each world has its own).
export const tradeable = (id) => { const it = ITEMS[id]; return !!it && it.type !== 'quest' && it.rarity !== 'world' && !it.worldItem; };
const tag = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const fail = (code, message) => Object.assign(new Error(message), { code });

// A party as it goes onto the ladder: deep copies, everyone at full health.
export function partyKit(chars) {
  return { chars: chars.map((c) => { const x = JSON.parse(JSON.stringify(c)); CH.restore(x); return x; }) };
}
export function partySum(chars) {
  return chars.map((c) => ({ n: c.name, c: c.monster ? 'Monster' : Object.keys(c.classes || {}).filter((k) => !CLASSES[k]?.racial).map((k) => CLASSES[k]?.name || k).slice(0, 2).join('/') || 'Adventurer', l: CH.totalLevel(c) }));
}
// The two sides of a bout as battle units: yours as allies, theirs as foes, everyone on Auto. Throws if a party holds
// something this version of the game doesn't know.
export function boutUnits(g, mine, theirs) {
  const ctx = { sun: false, forest: false, night: false };
  return { a: kitUnits(g, mine.kit, 'pga', 'ally', ctx), b: kitUnits(g, theirs.kit, 'pgb', 'enemy', ctx) };
}
// What a party holds that this game doesn't know (a newer version entered it), or null.
export function unknownIn(kit) {
  for (const c of kit?.chars || []) {
    for (const k of Object.keys(c.classes || {})) if (!CLASSES[k]) return `a class (${k})`;
    for (const id of Object.values(c.equip || {})) if (id && !ITEMS[id]) return `a piece of gear (${id})`;
  }
  return null;
}

export class ProvingWorlds {
  constructor(g) {
    this.g = g;
    this.st = null;      // the ladder and your place on it (GET /pg)
    this.trade = null;   // the trading post (GET /pg/trade)
    this.bout = null;    // a bout found: { bout, mine, theirs }
    this.err = '';
    this.busy = '';
    this.old = false;
    this.at = 0;
    this.listeners = new Set();
  }
  emit() { for (const f of this.listeners) { try { f(); } catch (e) { console.error(e); } } }
  relay() { const c = this.g.cloud; return c?.account && c.backend?.kind === 'relay' ? c.backend : null; }
  // Why the ladder can't be used here, or null.
  why() {
    const c = this.g.cloud;
    if (this.old) return OLD;
    if (!c?.backend) return 'This needs the game\'s accounts, and they can\'t be reached from here.';
    if (c.backend.kind !== 'relay') return 'This needs an account on the game\'s save program; accounts kept on this page can\'t use it.';
    if (!c.account) return 'Sign in to an account to take part (Menu, then Account, or on the title screen). Your party and your sales are kept with your account.';
    return null;
  }
  async req(method, path, body) {
    const b = this.relay();
    if (!b) throw fail('off', this.why() || 'Not signed in.');
    try { return await b.req(method, path, body); } catch (e) {
      if (e.status === 404 && path.startsWith('/pg')) { this.old = true; this.emit(); throw fail('old', OLD); }
      throw e;
    }
  }
  // one thing at a time: what is going on shows on the tab, and the tab is drawn again when it is done
  async run(what, fn) {
    if (this.busy) return null;
    this.busy = what; this.err = ''; this.emit();
    try { return await fn(); } catch (e) { this.err = e.message || String(e); return null; } finally { this.busy = ''; this.emit(); }
  }
  refresh() {
    return this.run('Asking the Proving Ground…', async () => {
      const [st, tr] = await Promise.all([this.req('GET', '/pg'), this.req('GET', '/pg/trade')]);
      this.st = st; this.trade = tr; this.at = Date.now();
      await this.settle();
    });
  }
  stale() { return !this.busy && !this.why() && Date.now() - this.at > 60000; }
  oops(msg) { this.err = msg; this.emit(); return Promise.resolve(null); }

  // ---------------------------------------------------------------------------------------------------- the ladder
  enter() {
    const g = this.g, S = g.S, chars = g.partyChars();
    return this.run('Entering your party…', async () => {
      const r = await this.req('POST', '/pg/enter', { name: S.player.name, lvl: CH.totalLevel(S.player), kit: partyKit(chars), sum: partySum(chars), game: PG_GAME });
      g.journal(`You entered your party on the Proving Ground's ladder: ${chars.map((c) => c.name).join(', ')}. Players from every world can now be matched against it.`);
      this.st = await this.req('GET', '/pg');
      return r;
    });
  }
  leave() {
    return this.run('Withdrawing your party…', async () => {
      await this.req('POST', '/pg/leave', {});
      this.g.journal('You withdrew your party from the Proving Ground\'s ladder. Your rating is kept for when you come back.');
      this.st = await this.req('GET', '/pg');
    });
  }
  // A bout: who and the seed come from the save program. A party this game can't build is called off.
  find() {
    return this.run('Finding you a bout…', async () => {
      const r = await this.req('POST', '/pg/bout', {});
      const odd = unknownIn(r.theirs?.kit) || unknownIn(r.mine?.kit);
      if (odd) {
        await this.req('POST', '/pg/result', { id: r.bout.id, void: true, why: `holds ${odd} this version doesn't know` });
        this.st = await this.req('GET', '/pg');
        throw fail('odd', `${r.bout.oppName}'s party holds ${odd} that this version of the game doesn't know. The bout was called off (it still counts toward today's). Reload the page to get the latest version.`);
      }
      this.bout = r;
      if (r.bout.walked != null) this.g.journal(`You never fought your last bout on the ladder: it counted as a loss (${r.bout.walked} rating).`);
      return r;
    });
  }
  // Fight the bout found: watched from the stands (Game.spectateBout), or only the result.
  fight(watch) {
    const g = this.g, B = this.bout;
    if (!B || this.busy) return;
    let units;
    try { units = boutUnits(g, B.mine, B.theirs); } catch (e) { this.err = 'That bout could not be set up: ' + (e.message || e); this.emit(); return; }
    const title = `The ladder: ${B.mine.name} against ${B.theirs.name}`;
    if (watch) {
      // on the sand at E-Rantel, with the crowd, when you are there; where you stand otherwise (a bout falls out the
      // same wherever it is fought on a level floor)
      const here = g.world?.plan?.meta?.arena?.id === PG_ARENA;
      g.spectateBout(here ? PG_ARENA : null, null, null, { units, flat: true, seed: B.bout.seed, title, nameA: `${B.mine.name}'s party (yours)`, nameB: `${B.theirs.name}'s party`, note: 'a bout on the ladder, fought on Auto', onDone: (r) => this.report(r) });
      return;
    }
    this.report(ARN.boutUnseen(PG_MID, units.a, units.b, { seed: B.bout.seed }));
  }
  report(res) {
    const g = this.g, B = this.bout;
    if (!B) return null;
    const won = res.winner === 'a';
    return this.run('Sending the result…', async () => {
      const r = await this.req('POST', '/pg/result', { id: B.bout.id, won, rounds: res.rounds, decision: !!res.decision, game: PG_GAME });
      this.bout = null;
      const how = res.decision ? ' on the judges\' decision' : '';
      if (won) {
        const rec = ARN.rec(g.S, PG_ARENA);
        rec.marks = (rec.marks || 0) + 1;
        g.journal(`Your party beat ${B.theirs.name}'s on the Proving Ground's ladder${how}, after ${res.rounds} round${res.rounds === 1 ? '' : 's'}: +${r.d} rating (now ${r.me.r}), and a mark at the quartermaster.`, true);
      } else g.journal(`${B.theirs.name}'s party beat yours on the Proving Ground's ladder${how}, after ${res.rounds} round${res.rounds === 1 ? '' : 's'}: ${r.d} rating (now ${r.me.r}).`, true);
      this.st = await this.req('GET', '/pg');
      return r;
    }).then((r) => {
      // back to the Proving Ground's screen after watching it
      if (res.watched && g.mode === 'explore' && !g.ui?.modal) g.ui?.openArena?.(PG_ARENA, null, 'worlds');
      return r;
    });
  }

  // ------------------------------------------------------------------------------------------- the trading post
  pend() { const S = this.g.S; S.pgPend ||= { sell: {}, buy: {} }; return S.pgPend; }
  // Put something up for sale: it leaves your pack now, and comes back if the post refuses it.
  sell(entry, n, price) {
    const g = this.g, S = g.S, it = ITEMS[entry?.id];
    if (!it || !tradeable(entry.id)) return this.oops('That can\'t be sold at the trading post.');
    n = Math.max(1, Math.min(it.stack ? CH.invCount(S.inv, entry.id) : 1, Math.floor(n) || 1));
    price = Math.floor(price);
    if (!(price >= 1)) return this.oops('Set a price of at least 1 copper.');
    return this.run('Putting it up for sale…', async () => {
      let item;
      if (it.stack) { if (!CH.invRemove(S.inv, entry.id, n)) throw fail('gone', 'You don\'t have that many.'); item = { id: entry.id, n }; } else {
        const s = CH.invTake(S.inv, entry.id, entry);
        if (!s) throw fail('gone', 'That is not in your pack any more.');
        item = s.col ? { id: s.id, n: 1, col: s.col } : { id: s.id, n: 1 };
      }
      const t = tag(), P = this.pend();
      P.sell[t] = { item, t: Date.now() };
      g.autosave('trading post', true);
      try {
        await this.req('POST', '/pg/trade/sell', { item, price, name: S.player.name, what: it.name, tag: t });
      } catch (e) {
        if (e.code !== 'unavailable') { delete P.sell[t]; CH.invAdd(S.inv, item.id, item.n, item.col || null); }
        throw e;
      }
      delete P.sell[t];
      g.journal(`You put ${item.n > 1 ? item.n + ' × ' : ''}${it.name} up for sale at the Proving Ground's trading post for ${fmtCoins(price)}.`);
      this.trade = await this.req('GET', '/pg/trade');
      await this.settle();
    });
  }
  // Buy something: paid now, handed over at once (or refunded if someone was quicker).
  buy(x) {
    const g = this.g, S = g.S;
    if (!x || !tradeable(x.item?.id)) return this.oops('This version of the game doesn\'t know that, or it can\'t be traded. Reload the page to get the latest version.');
    if (S.coin < x.price) return this.oops('You can\'t pay for that.');
    return this.run('Buying…', async () => {
      const P = this.pend();
      S.coin -= x.price;
      P.buy[x.id] = { price: x.price, t: Date.now(), what: x.what };
      g.autosave('trading post', true);
      try {
        await this.req('POST', '/pg/trade/buy', { id: x.id, price: x.price, name: S.player.name });
      } catch (e) {
        if (e.code !== 'unavailable') { delete P.buy[x.id]; S.coin += x.price; }
        throw e;
      }
      this.trade = await this.req('GET', '/pg/trade');
      await this.settle();
    });
  }
  takeBack(x) {
    return this.run('Taking it back…', async () => {
      await this.req('POST', '/pg/trade/back', { id: x.id });
      this.trade = await this.req('GET', '/pg/trade');
      await this.settle();
    });
  }
  // What waits for you at the post goes into this save; the post forgets it only once the save is written. A sale or
  // purchase that never got an answer is put right: a purchase that didn't go through is refunded, and something put
  // up for sale that never arrived comes back to your pack.
  async settle() {
    const g = this.g, S = g.S, T = this.trade;
    if (!S || !T) return;
    const P = this.pend(), seen = (S.pgSeen ||= []), seenSet = new Set(seen), done = [];
    for (const o of T.owed || []) {
      if (seenSet.has(o.oid)) { done.push(o.oid); continue; }
      const nm = ITEMS[o.item?.id]?.name || o.what || 'something', n = o.item?.n > 1 ? `${o.item.n} × ` : '';
      if (o.kind === 'got') {
        CH.invAdd(S.inv, o.item.id, o.item.n, o.item.col || null);
        delete P.buy[o.lid];
        g.journal(`You bought ${n}${nm} from ${o.who} at the Proving Ground's trading post for ${fmtCoins(o.paid)}.`, true);
      } else if (o.kind === 'sold') {
        S.coin += o.coin;
        delete P.sell[o.tag];
        g.journal(`${o.who} bought your ${n}${nm} at the Proving Ground's trading post: ${fmtCoins(o.coin)} is yours.`, true);
      } else if (o.kind === 'back') {
        CH.invAdd(S.inv, o.item.id, o.item.n, o.item.col || null);
        delete P.sell[o.tag];
        g.journal(`You took your ${n}${nm} back from the trading post.`);
      }
      seen.push(o.oid); done.push(o.oid);
    }
    const now = Date.now(), listed = new Set((T.rows || []).filter((x) => x.by === this.g.cloud?.account?.key).map((x) => x.tag));
    for (const [lid, b] of Object.entries(P.buy)) if (now - b.t > PEND_WAIT) { S.coin += b.price; delete P.buy[lid]; g.journal(`Your purchase of ${b.what || 'something'} at the trading post didn't go through: ${fmtCoins(b.price)} back to you.`); }
    for (const [t, s] of Object.entries(P.sell)) {
      if (listed.has(t)) { delete P.sell[t]; continue; }
      if (now - s.t > PEND_WAIT) { CH.invAdd(S.inv, s.item.id, s.item.n, s.item.col || null); delete P.sell[t]; g.journal(`Your ${ITEMS[s.item.id]?.name || 'sale'} never reached the trading post: it is back in your pack.`); }
    }
    if (seen.length > SEEN_KEEP) seen.splice(0, seen.length - SEEN_KEEP);
    if (!done.length) return;
    g.autosave('trading post', true);
    await this.req('POST', '/pg/trade/done', { oids: done });
    T.owed = (T.owed || []).filter((o) => !done.includes(o.oid));
  }
}

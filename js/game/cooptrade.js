// A player offers a stack or copper for another stack, copper, or nothing.
// Only plain backpack items move. Never trust inventory data from the other player.
import { ITEMS } from '../data/items.js';
import { invAdd } from '../rpg/character.js';
import { fmtCoins } from '../core/math.js';
import { esc } from '../ui/dom.js';

export const tradable = id => typeof id === 'string' && Object.hasOwn(ITEMS, id) && ITEMS[id].type !== 'quest' && !ITEMS[id].bound;
const valid = a => a && (a.id === '$' || tradable(a.id)) && Number.isSafeInteger(a.n) && a.n > 0 && a.n <= (a.id === '$' ? 100000000 : 999);
const label = a => a.id === '$' ? fmtCoins(a.n) : a.n + ' × ' + ITEMS[a.id].name;
const plain = s => Object.keys(s).every(k => k === 'id' || k === 'n');
export function stock(S, id) {
  return id === '$' ? S.coin : S.inv.reduce((sum, s) => sum + (s.id === id && plain(s) ? s.n : 0), 0);
}
function move(S, give, receive) {
  if (give) {
    if (give.id === '$') S.coin -= give.n;
    else {
      let left = give.n;
      for (let i = S.inv.length - 1; left && i >= 0; i--) {
        const s = S.inv[i];
        if (s.id !== give.id || !plain(s)) continue;
        const n = Math.min(left, s.n);
        s.n -= n; left -= n;
        if (!s.n) S.inv.splice(i, 1);
      }
    }
  }
  if (receive?.id === '$') S.coin += receive.n;
  else if (receive) invAdd(S.inv, receive.id, receive.n);
}

export class CoopTrade {
  constructor(g, C) {
    this.g = g; this.C = C;
    this.offers = new Map();
    C.listen('reset', () => this.offers.clear());
    C.on('trade.offer', (from, m) => this.prompt(from, m));
    C.on('trade.answer', (from, m) => this.answer(from, m));
    C.on('trade.result', (from, m) => this.result(from, m));
    C.on('trade.ack', (from, m) => {
      const S = g.S;
      if (S?.tradeReceipts?.[m.token]?.to === from) delete S.tradeReceipts[m.token];
    });
    (C.menu ||= []).push(key => [{ label: 'Trade or send a gift', fn: () => g.ui.openTrade(key) }]);
    (C.ticks ||= []).push(() => {
      if (!g.S?.coop || performance.now() < this.next) return;
      this.next = performance.now() + 2500;
      for (const [token, o] of this.offers) if (o.until < Date.now()) this.offers.delete(token);
      const p = g.S.tradePending;
      if (p && C.person(p.from)) C.send(p.from, { k: 'trade.answer', token: p.token, yes: true });
    });
  }
  available(key) {
    return this.g.S?.coop && this.C.person(key) && ['menu', 'explore'].includes(this.g.mode) && !this.g.tomb && !this.g.stage && !this.g.court;
  }
  offer(to, give, want) {
    if (!this.available(to)) return 'Both players must be online. Leave battle or the current scene first.';
    if (!valid(give) || (want && (!valid(want) || give.id === want.id))) return 'Choose different goods and valid amounts.';
    if (stock(this.g.S, give.id) < give.n) return 'You do not have enough to offer.';
    const token = crypto.randomUUID();
    this.offers.set(token, { to, give, want, until: Date.now() + 60000 });
    if (!this.C.send(to, { k: 'trade.offer', token, give, want })) { this.offers.delete(token); return 'Player left.'; }
    return null;
  }
  // Save escrow/receipt and inventory together before notifying the peer.
  commit(give, receive, patch) {
    const S = this.g.S, before = { inv: S.inv.map(s => ({ ...s })), coin: S.coin, tradePending: S.tradePending, tradeReceipts: S.tradeReceipts };
    move(S, give, receive);
    Object.assign(S, patch);
    if (!this.g.save('auto', true)) { Object.assign(S, before); this.g.ui.toast('Unable to save the exchange.'); return false; }
    this.g.ui.updateHUD?.();
    return true;
  }
  prompt(from, { token, give, want }) {
    const S = this.g.S, C = this.C;
    if (typeof token !== 'string' || !/^[a-f0-9-]{36}$/.test(token) || !valid(give) || (want && !valid(want))) return;
    const decline = () => C.send(from, { k: 'trade.answer', token, yes: false });
    if (!this.available(from) || S.tradePending) return decline();
    const text = esc(C.nameOf(from)) + ' offers ' + esc(label(give)) + (want ? ' for your ' + esc(label(want)) : ' as a gift') + '.';
    this.g.ui.coopPrompt(text, want ? 'Trade' : 'Accept gift', 'Decline', yes => {
      if (!yes || S !== this.g.S || S.tradePending || !this.available(from)) return decline();
      if (want && stock(S, want.id) < want.n) { this.g.ui.toast('You do not have the requested payment.'); return decline(); }
      if (!this.commit(want, null, { tradePending: { token, from, give, want } })) return decline();
      C.send(from, { k: 'trade.answer', token, yes: true });
    }, 45000);
  }
  answer(from, { token, yes }) {
    const S = this.g.S, o = this.offers.get(token);
    if (!S?.coop || typeof token !== 'string' || !/^[a-f0-9-]{36}$/.test(token)) return;
    const receipt = S.tradeReceipts?.[token];
    const reply = ok => this.C.send(from, { k: 'trade.result', token, ok });
    if (receipt?.to === from) return reply(receipt.ok);
    if (!o || o.to !== from) return reply(false);
    this.offers.delete(token);
    const ok = yes === true && this.available(from) && Date.now() <= o.until && stock(S, o.give.id) >= o.give.n &&
      this.commit(o.give, o.want, { tradeReceipts: { ...S.tradeReceipts, [token]: { to: from, ok: true } } });
    reply(!!ok);
    this.g.ui.toast(ok ? 'Sent ' + label(o.give) + '.' : 'Offer declined or unavailable.');
  }
  result(from, { token, ok }) {
    const p = this.g.S?.tradePending;
    if (!p || p.from !== from || p.token !== token || !this.available(from)) return;
    if (!this.commit(null, ok === true ? p.give : p.want, { tradePending: null })) return;
    this.C.send(from, { k: 'trade.ack', token });
    this.g.ui.toast(ok === true ? 'Received ' + label(p.give) + '.' : 'Exchange cancelled. Any payment was returned.');
  }
}

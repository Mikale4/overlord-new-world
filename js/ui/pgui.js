// The Proving Ground across worlds, on the arena's screen at E-Rantel (ui.js openArena, the "Other worlds" tab): the
// ladder of players' parties and the trading post between worlds (game/pground.js).
import { esc } from './dom.js';
import { ITEMS, RARITY_COLOR } from '../data/items.js';
import { fmtCoins } from '../core/math.js';
import { PG_ARENA, tradeable } from '../game/pground.js';
import { invCount } from '../rpg/character.js';

const ago = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
const sumList = (sum) => (sum || []).map((s) => `${esc(s.n)} <span class="muted">${esc(s.c)}, lv ${s.l}</span>`).join(' · ');
const signed = (d) => (d > 0 ? '+' + d : String(d));
const itemName = (it) => { const I = ITEMS[it?.id]; return I ? `<b style="color:${RARITY_COLOR[I.rarity || 'common']}">${esc(I.name)}</b>` : `<b>${esc(it?.id || '?')}</b> <small class="warn">(not in this version)</small>`; };

function histLine(h) {
  const vs = esc(h.vsName || h.vs);
  if (h.walked) return `<li class="warn">You found a bout against ${vs}'s party and never fought it: a loss (${signed(h.d)}). <small>${ago(h.t)}</small></li>`;
  if (h.void != null) return `<li>Your bout against ${vs}'s party was called off${h.void ? `: ${esc(h.void)}` : ''}. <small>${ago(h.t)}</small></li>`;
  const how = `${h.rounds ? `${h.rounds} round${h.rounds === 1 ? '' : 's'}` : ''}${h.decision ? ', the judges\' decision' : ''}`;
  const what = h.att ? (h.won ? `You beat ${vs}'s party` : `${vs}'s party beat yours`) : (h.won ? `${vs} challenged your party, and lost` : `${vs} challenged your party, and won`);
  return `<li class="${h.won ? 'ok' : ''}">${what} (${signed(h.d)}). <small>${how ? how + ' · ' : ''}${ago(h.t)}</small></li>`;
}

export function worldsHTML(ui) {
  const g = ui.g, S = g.S, P = g.pg, why = P.why();
  const intro = '<p class="muted">Players from every world bring their parties here: yours goes on a ladder, and fights theirs on Auto, one bout at a time. Behind the stands is a trading post where anyone, from any world, can buy what you put up. Both are kept with your account by the game\'s save program.</p>';
  if (why) return `${intro}<p class="warn">${esc(why)}</p>`;
  if (P.stale()) setTimeout(() => P.refresh(), 0);
  const state = `${P.busy ? `<p class="muted">${esc(P.busy)}</p>` : ''}${P.err ? `<p class="warn">${esc(P.err)}</p>` : ''}`;
  if (!P.st) return `${intro}${state || '<p class="muted">Asking the Proving Ground…</p>'}<div class="row"><button class="btn" data-pgre ${P.busy ? 'disabled' : ''}>Ask again</button></div>`;
  const st = P.st, me = st.me, on = me && !me.out, dis = P.busy ? 'disabled' : '';
  const chars = g.partyChars();
  // ---- the ladder
  let lad = '<h3>The ladder</h3>';
  if (!on) {
    lad += `<p>${me ? `Your party is withdrawn (rated ${me.r}, ${me.w} won, ${me.l} lost). Enter it again to fight.` : 'Your party is not on the ladder.'} Entering puts it up as it is now: ${chars.map((c) => esc(c.name)).join(', ')}, at full health. Others can be matched against it while you are away, and you can enter it again whenever your party changes.</p>
      <div class="row"><button class="btn primary" data-pgenter ${dis}>Enter your party</button></div>`;
  } else {
    lad += `<p>Your party: ${sumList(me.sum)} <small class="muted">entered ${ago(me.at)}</small></p>
      <p>Rated <b>${me.r}</b>${st.rank ? ` · <b>#${st.rank}</b> of ${st.count}` : ''} · ${me.w} won, ${me.l} lost · bouts today: <b>${me.n} of ${st.bouts}</b></p>`;
    const B = P.bout;
    if (B) {
      lad += `<div class="qcard"><b>Your bout: ${esc(B.theirs.name)}'s party</b><small>rated ${esc(String(st.top.find((r) => r.key === B.bout.opp)?.r ?? '?'))} · from another account</small>
        <ul class="reqs">${(B.theirs.kit?.chars || []).map((c) => `<li>${esc(c.name)} <span class="muted">lv ${c.classes ? Object.values(c.classes).reduce((a, b) => a + b, 0) : '?'}</span></li>`).join('')}</ul>
        <p class="muted">Both parties fight on Auto, as entered (yours: ${(B.mine.kit?.chars || []).map((c) => esc(c.name)).join(', ')}). Now it is found, it must be fought: a bout not fought within 15 minutes counts as a loss.</p>
        <div class="row"><button class="btn primary" data-pgfight="1" ${dis}>Watch from the stands</button><button class="btn" data-pgfight="0" ${dis}>Just the result</button></div></div>`;
    } else if (me.open) {
      lad += `<div class="qcard"><b>A bout waits: ${esc(me.open.oppName)}'s party</b><small>found ${ago(me.open.at)}</small><div class="row"><button class="btn primary" data-pgfind ${dis}>Go out to it</button></div></div>`;
    } else {
      const left = st.bouts - me.n;
      lad += `<div class="row"><button class="btn primary" data-pgfind ${dis || (left <= 0 ? 'disabled' : '')}>${left <= 0 ? 'No more bouts today' : 'Find a bout'}</button><button class="btn" data-pgenter ${dis}>Enter your party as it is now</button><button class="btn" data-pgleave ${dis}>Withdraw</button></div>`;
    }
    if (me.hist?.length) lad += `<ul class="reqs">${me.hist.map(histLine).join('')}</ul>`;
  }
  lad += st.top.length ? `<table class="tbl pgtop"><tr><th>#</th><th>Player</th><th>Lv</th><th>Rating</th><th>W–L</th></tr>${st.top.map((r, i) => `<tr class="${r.key === me?.key ? 'ok' : ''}"><td>${i + 1}</td><td>${esc(r.name)}</td><td>${r.lvl}</td><td>${r.r}</td><td>${r.w}–${r.l}</td></tr>`).join('')}</table>` : '<p class="muted">No one is on the ladder yet.</p>';
  lad += `<p class="muted small">The save program picks who you fight (someone near your rating and level) and how the fight falls out (its seed). Your game fights it and reports who won, and each win earns a mark at the quartermaster. ${st.bouts} bouts a day.</p>`;

  // ---- the trading post
  const T = P.trade || { rows: [], owed: [] }, mine = g.cloud?.account?.key, q = (ui.pgQ || '').toLowerCase();
  const rows = T.rows.filter((x) => !q || (ITEMS[x.item.id]?.name || x.what || '').toLowerCase().includes(q) || (x.byName || '').toLowerCase().includes(q));
  let tp = `<h3>The trading post</h3><p class="muted">Put something up at a price; anyone on any world can buy it. What you bought, sold or took back is handed over here, into whichever of your saves you have loaded. Not quest papers, and not World Items: each world has its own.</p>
    <div class="row"><input class="pgq" data-pgq placeholder="Look for…" value="${esc(ui.pgQ || '')}"><button class="btn mini" data-pgre ${dis}>Look again</button></div>`;
  tp += rows.length ? `<div class="col">${rows.slice(0, 60).map((x) => `<div class="item"><span>${x.item.n > 1 ? `${x.item.n} × ` : ''}${itemName(x.item)} <small class="muted">from ${esc(x.byName)} · ${ago(x.t)}</small>${ui.shelfHTML?.(x.item.id) || ''}</span>
      ${x.by === mine ? `<button class="btn mini" data-pgback="${esc(x.id)}" ${dis}>Take back (${fmtCoins(x.price)})</button>` : `<button class="btn mini primary" data-pgbuy="${esc(x.id)}" ${dis || (S.coin < x.price || !tradeable(x.item.id) ? 'disabled' : '')}>Buy for ${fmtCoins(x.price)}</button>`}</div>`).join('')}</div>` : `<p class="muted">${q ? 'Nothing like that for sale.' : 'Nothing is for sale yet.'}</p>`;
  // putting something up
  const seen = new Map();
  for (const s of S.inv) if (tradeable(s.id) && !seen.has(s.id + (s.col ? '#c' : ''))) seen.set(s.id + (s.col ? '#c' : ''), s);
  const sel = ui.pgSel && S.inv.includes(ui.pgSel) ? ui.pgSel : null, I = sel && ITEMS[sel.id];
  tp += '<h3>Sell</h3>';
  if (sel) {
    const most = I.stack ? invCount(S.inv, sel.id) : 1;
    tp += `<div class="qcard"><b>${itemName(sel)}</b><small>its worth in a shop: ${fmtCoins(I.value || 0)} each${most > 1 ? ` · you have ${most}` : ''}</small>
      <div class="row wrap">${most > 1 ? `<label>How many <input type="number" data-pgn min="1" max="${most}" value="${Math.min(most, ui.pgN || most)}"></label>` : ''}<label>Price, in copper <input type="number" data-pgp min="1" value="${ui.pgP || Math.max(1, (I.value || 1) * (most > 1 ? Math.min(most, ui.pgN || most) : 1))}"></label></div>
      <p class="muted small" data-pgpv>${fmtCoins(ui.pgP || Math.max(1, (I.value || 1) * (most > 1 ? Math.min(most, ui.pgN || most) : 1)))} for all of it</p>
      <div class="row"><button class="btn primary" data-pgsell ${dis}>Put it up</button><button class="btn" data-pgsel="" ${dis}>Not this</button></div></div>`;
  } else tp += seen.size ? `<div class="row wrap">${[...seen.values()].slice(0, 80).map((s, i) => `<button class="btn mini" data-pgsel="${i}">${itemName(s)}${ITEMS[s.id].stack ? ` ×${invCount(S.inv, s.id)}` : ''}</button>`).join('')}</div>` : '<p class="muted">Nothing in your pack can be sold here.</p>';
  ui.pgPick = [...seen.values()];
  return `${intro}${state}${lad}${tp}`;
}

export function bindWorlds(ui, root) {
  const g = ui.g, P = g.pg;
  // drawn again when anything changes, while the tab is open
  if (!ui.pgHooked) {
    ui.pgHooked = true;
    P.listeners.add(() => {
      const body = ui.modal?.classList.contains('arena') && ui.arId === PG_ARENA && ui.arTab === 'worlds' && ui.modal.querySelector('.abroad-body');
      if (!body || g.mode === 'battle') return;
      const y = body.scrollTop;
      body.innerHTML = worldsHTML(ui);
      bindWorlds(ui, body);
      body.scrollTop = y;
    });
  }
  ui.bind(root, '[data-pgre]', () => P.refresh());
  ui.bind(root, '[data-pgenter]', () => P.enter());
  ui.bind(root, '[data-pgleave]', () => P.leave());
  ui.bind(root, '[data-pgfind]', () => P.find());
  ui.bind(root, '[data-pgfight]', (x) => { if (x.pgfight === '1') ui.close(true); P.fight(x.pgfight === '1'); });
  const find = (id) => P.trade?.rows.find((x) => x.id === id);
  // equipment: compared with what is worn and asked first (ui.js shopBuy); it is handed over later, so not put on here
  ui.bind(root, '[data-pgbuy]', (x) => {
    const r = find(x.pgbuy);
    if (!r) return;
    ui.shopBuy(r.item.id, r.price, () => { P.buy(r); return null; }, () => ui.openArena(PG_ARENA), { later: 'It comes through the trading post: once the sale goes through it is handed over here, into your bag, and you can put it on from there.' });
  });
  ui.bind(root, '[data-pgback]', (x) => P.takeBack(find(x.pgback)));
  ui.bind(root, '[data-pgsel]', (x) => { ui.pgSel = x.pgsel === '' ? null : ui.pgPick?.[+x.pgsel] || null; ui.pgN = 0; ui.pgP = 0; P.emit(); });
  const n = root.querySelector('[data-pgn]'), p = root.querySelector('[data-pgp]'), pv = root.querySelector('[data-pgpv]');
  const show = () => { if (pv && p) pv.textContent = `${fmtCoins(Math.max(1, Math.floor(+p.value) || 1))} for all of it`; };
  n?.addEventListener('change', () => { ui.pgN = Math.floor(+n.value) || 1; ui.pgP = 0; P.emit(); });
  p?.addEventListener('input', () => { ui.pgP = Math.floor(+p.value) || 0; show(); });
  ui.bind(root, '[data-pgsell]', () => {
    const sel = ui.pgSel;
    P.sell(sel, n ? +n.value : 1, Math.floor(+p?.value) || 0).then(() => { if (!P.err) { ui.pgSel = null; ui.pgP = 0; ui.pgN = 0; P.emit(); } });
  });
  const qi = root.querySelector('[data-pgq]');
  qi?.addEventListener('change', () => { ui.pgQ = qi.value.trim(); P.emit(); });
}

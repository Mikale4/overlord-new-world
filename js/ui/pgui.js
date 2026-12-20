// Across worlds, on the arena's screen (ui.js openArena; game/pground.js): the Ranked Ladder, on its own tab in every
// arena, and the trading post between worlds (E-Rantel's "Other worlds" tab).
import { esc } from './dom.js';
import { ITEMS, RARITY_COLOR } from '../data/items.js';
import { CLASSES } from '../data/classes.js';
import { RACES } from '../data/races.js';
import { fmtCoins } from '../core/math.js';
import { PG_ARENA, PG_TEAM, RANKED_WIN, RANKED_FAME_BOUTS, RANKED_LOSS_FAME, fameLeft, tradeable, rosterOf, keyOf, pickChars, fourOf } from '../game/pground.js';
import { houseTeam, houseFaces, growText } from '../game/pghouse.js';
import { invCount, totalLevel, buildLabel } from '../rpg/character.js';
import { addFace } from '../render/faces.js';
import { modelForChar } from '../game/entities.js';

const ago = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
const sumList = (sum) => (sum || []).map((s) => `${esc(s.n)} <span class="muted">${esc(s.c)}, lv ${s.l}</span>`).join(' · ');
const signed = (d) => (d > 0 ? '+' + d : String(d));
const itemName = (it) => { const I = ITEMS[it?.id]; return I ? `<b style="color:${RARITY_COLOR[I.rarity || 'common']}">${esc(I.name)}</b>` : `<b>${esc(it?.id || '?')}</b> <small class="warn">(not in this version)</small>`; };

function histLine(h) {
  const vs = esc(h.vsName || h.vs);
  if (h.walked) return `<li class="warn">You found a bout against ${vs} and never fought it: a loss (${signed(h.d)}). <small>${ago(h.t)}</small></li>`;
  if (h.void != null) return `<li>Your bout against ${vs} was called off${h.void ? `: ${esc(h.void)}` : ''}. <small>${ago(h.t)}</small></li>`;
  const how = `${h.rounds ? `${h.rounds} round${h.rounds === 1 ? '' : 's'}` : ''}${h.decision ? ', the judges\' decision' : ''}`;
  const what = h.att ? (h.won ? `You beat ${vs}` : `${vs} beat your four`) : (h.won ? `${vs} challenged your defence, and lost` : `${vs} challenged your defence, and won`);
  return `<li class="${h.won ? 'ok' : ''}">${what} (${signed(h.d)}). <small>${how ? how + ' · ' : ''}${ago(h.t)}</small></li>`;
}

// ------------------------------------------------------------------------------------------- the Ranked Ladder
// One of yours as a pick: a portrait (drawn live once the tab is up), name, level and what they are.
const what = (c) => (c.monster ? 'Monster' : buildLabel ? buildLabel(c) : RACES[c.race]?.name || '');
let faces = [];
const face = (c, big = false) => `<span class="pg-av${big ? ' big' : ''}" data-pgface="${faces.push(c) - 1}">${esc((String(c.name || '?').trim()[0] || '?').toUpperCase())}</span>`;
function picker(ui, kind, keys, roster) {
  const on = new Set(keys), full = on.size >= PG_TEAM;
  return `<div class="pg-pick">${roster.map((c) => { const k = keyOf(ui.g, c), sel = on.has(k); return `<button class="pg-who ${sel ? 'on' : ''}" data-pg${kind}="${esc(k)}" ${!sel && full ? 'disabled' : ''}>${face(c)}<b>${esc(c === ui.g.S.player ? `${c.name} (you)` : c.name)}</b><small>lv ${totalLevel(c)} · ${esc(what(c))}</small></button>`; }).join('')}</div>`;
}
const four = (chars, big = false) => `<div class="pg-four">${chars.map((c) => `<div class="pg-card">${face(c, big)}<b>${esc(c.name)}</b><small>lv ${c.lvl ?? totalLevel(c)}${c.classes ? ` · ${esc(what(c))}` : ''}</small></div>`).join('')}</div>`;

// The tab. id: the arena whose screen it is on (a win there earns that arena's fame and marks).
export function rankedHTML(ui, id) {
  const g = ui.g, S = g.S, P = g.pg, why = P.why();
  faces = [];
  const intro = `<p class="muted">The Ranked Ladder: players of every world, and the house's own teams, fight here four against four, on Auto. Put up a defence of four for others to challenge while you are away. Then find an opponent: see who they are, pick the four you fight them with, and fight. A win moves your rating up and earns ${RANKED_WIN.marks} marks here; a loss costs a little rating. Your first ${RANKED_FAME_BOUTS} ranked fights of each day pay fame here too: +${RANKED_WIN.fame} for a win, +${RANKED_LOSS_FAME} for a loss. Nothing can be stolen, and whatever a bout does to anyone's gear is undone after it; what your people learn in it, they keep. No potions, and no running.</p>`;
  if (why) return `${intro}<p class="warn">${esc(why)}</p>`;
  if (P.stale()) setTimeout(() => P.refresh(), 0);
  const state = `${P.busy ? `<p class="muted">${esc(P.busy)}</p>` : ''}${P.err ? `<p class="warn">${esc(P.err)}</p>` : ''}`;
  if (!P.st) return `${intro}${state || '<p class="muted">Asking the ladder…</p>'}<div class="row"><button class="btn" data-pgre ${P.busy ? 'disabled' : ''}>Ask again</button></div>`;
  const st = P.st, me = st.me, on = me && !me.out, dis = P.busy ? 'disabled' : '', roster = rosterOf(g);
  let out = intro + state;
  // a new season (server/worker.js pgSeason): said for a week after it began
  if (st.season?.at && Date.now() - st.season.at < 7 * 86400000) out += `<p class="muted small">Season ${st.season.n} began ${ago(st.season.at)}: the ladder started again, with everyone back at 1,000 in Copper and every record cleared. Defences stayed up, and the house teams kept the strength they had grown.</p>`;
  const tierName = st.tiers?.[st.tier]?.name;
  if (on) out += `<p>${tierName ? `<b>${esc(tierName)}</b> tier · ` : ''}Rated <b>${me.r}</b>${st.rank ? ` · <b>#${st.rank}</b> of ${st.count}${tierName ? ` in ${esc(tierName)}` : ''}` : ''} · ${me.w} won, ${me.l} lost · bouts today: <b>${me.n} of ${st.bouts}</b> · fights still to pay fame today: <b>${fameLeft(S)}</b></p>`;
  // ---- your defence: the four you put up (picked here, kept in the save, S.pgDef)
  const def = ui.pgDef || (S.pgDef?.length ? pickChars(g, S.pgDef).map((c) => keyOf(g, c)) : []);
  ui.pgDef = def;
  out += `<h3>Your defence</h3>`;
  if (on) out += `<p class="muted small">On the ladder now: ${sumList(me.sum)} <small>put up ${ago(me.at)}</small></p>`;
  else out += `<p>${me ? `Your defence is down (rated ${me.r}, ${me.w} won, ${me.l} lost). Put one up again to fight.` : 'You have no defence on the ladder yet.'} Pick ${PG_TEAM}: from your party, your guild and your lair; they need not be with you.</p>`;
  if (ui.pgDefOpen || !on) out += `${picker(ui, 'def', def, roster)}<div class="row"><button class="btn primary" data-pgenter ${dis || (def.length !== PG_TEAM ? 'disabled' : '')}>${def.length === PG_TEAM ? (on ? 'Put up these four instead' : 'Put up this defence') : `Pick ${PG_TEAM - def.length} more`}</button>${on ? '<button class="btn" data-pgdefx>Keep it as it is</button>' : ''}</div>`;
  else out += `<div class="row"><button class="btn" data-pgdefo ${dis}>Change your defence</button><button class="btn" data-pgleave ${dis}>Take it down</button></div>`;
  if (!on) return out + topHTML(ui, st, me);
  // ---- an opponent
  out += '<h3>Find opponent</h3>';
  const B = P.bout;
  if (B) {
    const T = B.theirs, H = T.house ? houseTeam(T.house, S, T.g || 0) : null, grew = T.house ? growText(T.g) : '';
    const theirs = H ? houseFaces(H) : fourOf(T.kit?.chars);
    const r = st.top.find((x) => x.key === B.bout.opp)?.r;
    out += `<div class="qcard pg-opp"><b>${esc(T.house ? T.name : `${T.name}'s defence`)}</b><small>${r != null ? `rated ${r} · ` : ''}${T.house ? `one of the house's teams${H?.about ? `: ${esc(H.about)}` : ''}` : 'from another world'}${H?.left?.length ? ` · without ${esc(H.left.join(' and '))}, who is with you in your world` : ''}</small>${grew ? `<small>${esc(grew)}</small>` : ''}
      ${four(theirs, true)}</div>`;
    const last = S.pgAtk?.length ? pickChars(g, S.pgAtk).map((c) => keyOf(g, c)) : null;
    const atk = ui.pgAtk || last || def.slice();
    ui.pgAtk = atk;
    out += `<p><b>Your four</b> <small class="muted">${atk.length !== PG_TEAM ? `pick ${PG_TEAM - atk.length} more` : last && atk.join() === last.join() ? 'the four you fought with last time; change them if you like' : last ? 'change them if you like' : 'your defence, to begin with; change them if you like'}</small></p>
      ${four(pickChars(g, atk), true)}${picker(ui, 'atk', atk, roster)}
      <p class="muted small">Now it is found, it must be fought: a bout not fought within 15 minutes counts as a loss.</p>
      <div class="row"><button class="btn primary" data-pgfight="1" ${dis || (atk.length !== PG_TEAM ? 'disabled' : '')}>Watch from the stands</button><button class="btn" data-pgfight="0" ${dis || (atk.length !== PG_TEAM ? 'disabled' : '')}>Just the result</button></div>`;
  } else if (me.open) {
    out += `<div class="qcard"><b>An opponent waits: ${esc(me.open.oppName)}</b><small>found ${ago(me.open.at)}</small><div class="row"><button class="btn primary" data-pgfind ${dis}>See them</button></div></div>`;
  } else {
    const left = st.bouts - me.n;
    out += `<div class="row"><button class="btn primary" data-pgfind ${dis || (left <= 0 ? 'disabled' : '')}>${left <= 0 ? 'No more bouts today' : 'Find opponent'}</button></div>`;
  }
  if (me.hist?.length) out += `<h3>Your last bouts</h3><ul class="reqs">${me.hist.map(histLine).join('')}</ul>`;
  return out + topHTML(ui, st, me);
}
function topHTML(ui, st, me) {
  const row = (r, i) => `<tr class="${r.key === me?.key ? 'ok' : ''}"><td>${i + 1}</td><td>${esc(r.name)}${r.house ? ` <small class="muted">house${r.ph ? `, ${r.ph}× an hour` : ''}${r.g ? `, beaten ${r.g}×` : ''}</small>` : ''}</td><td>${r.lvl}</td><td>${r.r}</td><td>${r.w}–${r.l}</td></tr>`;
  // the tiers (server/worker.js PG_TIERS, by rating): yours to begin with, any of them to look at
  const T = st.tiers, sel = T ? Math.max(0, Math.min(T.length - 1, ui.pgTier ?? st.tier ?? 0)) : 0, top = T ? T[sel].top : st.top;
  const yours = me && !me.out && (!T || sel === (st.tier ?? 0));
  const span = (x) => (x.lo <= 0 ? `under ${(x.hi + 1).toLocaleString()}` : x.hi == null ? `${x.lo.toLocaleString()}+` : `${x.lo.toLocaleString()}–${x.hi.toLocaleString()}`);
  // you, below them, when you are not among them
  const you = yours && st.rank && !top.some((r) => r.key === me.key) ? `<tr><td colspan="5" class="muted">…</td></tr>${row({ ...me, key: me.key }, st.rank - 1)}` : '';
  const tabs = T ? `<div class="row wrap pgtiers">${T.map((x, i) => `<button class="btn small${i === sel ? ' primary' : ''}" data-pgtier="${i}">${esc(x.name)} <small>${x.count}</small></button>`).join('')}</div>` : '';
  const next = st.round?.next ? Math.max(1, Math.round((st.round.next - Date.now()) / 60000)) : null;
  return `<h3>${T ? `${esc(T[sel].name)} <small class="muted">rated ${span(T[sel])}${yours ? ' · your tier' : ''}</small>` : 'The top thirty'}</h3>${tabs}${top.length ? `<table class="tbl pgtop"><tr><th>#</th><th>Team</th><th>Lv</th><th>Rating</th><th>W–L</th></tr>${top.map(row).join('')}${you}</table>` : '<p class="muted">No one is in this tier yet.</p>'}
    <p class="muted small">${T ? 'The ladder is in tiers by rating, named for the adventurers\' plates. Everyone starts at 1,000, in Copper, and earns the tiers above by winning; you are matched only with teams of your own tier. ' : ''}The save program picks who you fight (someone near your rating and level) and how the fight falls out (its seed); your game fights it and reports who won. ${st.bouts} bouts a day (days in UTC). The house's teams play on their own${st.round ? `: each challenges someone of its tier one to three times an hour, as keen as it is${next ? ` (the next round is settled in about ${next} minute${next === 1 ? '' : 's'})` : ''}` : ''}. Every time one loses, to you or to another house team, it comes back stronger.</p>`;
}
// Draw the portraits the tab asked for (render/faces.js), alive; the initials stay where they can't be.
function drawFaces(root) {
  for (const av of root.querySelectorAll('.pg-av[data-pgface]')) {
    const c = faces[+av.dataset.pgface];
    if (!c || av.querySelector('canvas')) continue;
    const cv = document.createElement('canvas');
    cv.className = 'coop-face';
    av.appendChild(cv);
    if (!addFace(cv, () => modelForChar({ ...c, classes: c.classes || {}, equip: c.equip || {}, look: c.look || {} }), c.id || c.name)) { cv.remove(); break; }
  }
}
// Drawn again when anything changes, while one of the two tabs is open.
function hook(ui) {
  if (ui.pgHooked) return;
  ui.pgHooked = true;
  ui.g.pg.listeners.add(() => {
    const body = ui.modal?.classList.contains('arena') && (ui.arTab === 'ranked' || (ui.arTab === 'worlds' && ui.arId === PG_ARENA)) && ui.modal.querySelector('.abroad-body');
    if (!body || ui.g.mode === 'battle') return;
    const y = body.scrollTop;
    if (ui.arTab === 'ranked') { body.innerHTML = rankedHTML(ui, ui.arId); bindRanked(ui, body); } else { body.innerHTML = worldsHTML(ui); bindWorlds(ui, body); }
    body.scrollTop = y;
  });
}
export function bindRanked(ui, root) {
  const g = ui.g, P = g.pg;
  hook(ui);
  drawFaces(root);
  ui.bind(root, '[data-pgtier]', (x) => { ui.pgTier = +x.pgtier; P.emit(); });
  const toggle = (list, k) => { const i = list.indexOf(k); if (i >= 0) list.splice(i, 1); else if (list.length < PG_TEAM) list.push(k); P.emit(); };
  ui.bind(root, '[data-pgre]', () => P.refresh());
  ui.bind(root, '[data-pgdef]', (x) => toggle(ui.pgDef ||= [], x.pgdef));
  ui.bind(root, '[data-pgatk]', (x) => toggle(ui.pgAtk ||= [], x.pgatk));
  ui.bind(root, '[data-pgdefo]', () => { ui.pgDefOpen = true; P.emit(); });
  ui.bind(root, '[data-pgdefx]', () => { ui.pgDefOpen = false; ui.pgDef = null; P.emit(); });
  ui.bind(root, '[data-pgenter]', () => P.enter(ui.pgDef).then(() => { if (!P.err) { ui.pgDefOpen = false; P.emit(); } }));
  ui.bind(root, '[data-pgleave]', () => P.leave());
  ui.bind(root, '[data-pgfind]', () => P.find());
  ui.bind(root, '[data-pgfight]', (x) => { const id = ui.arId; if (x.pgfight === '1') ui.close(true); P.fight(x.pgfight === '1', ui.pgAtk, id); if (!P.bout) ui.pgAtk = null; });
}

export function worldsHTML(ui) {
  const g = ui.g, S = g.S, P = g.pg, why = P.why();
  const intro = '<p class="muted">Behind the stands is a trading post where anyone, from any world, can buy what you put up. It is kept with your account by the game\'s save program. (The ladder is on the Ranked Ladder tab, in every arena.)</p>';
  if (why) return `${intro}<p class="warn">${esc(why)}</p>`;
  if (P.stale()) setTimeout(() => P.refresh(), 0);
  const state = `${P.busy ? `<p class="muted">${esc(P.busy)}</p>` : ''}${P.err ? `<p class="warn">${esc(P.err)}</p>` : ''}`;
  if (!P.st) return `${intro}${state || '<p class="muted">Asking the trading post…</p>'}<div class="row"><button class="btn" data-pgre ${P.busy ? 'disabled' : ''}>Ask again</button></div>`;
  const dis = P.busy ? 'disabled' : '';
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
  return `${intro}${state}${tp}`;
}

export function bindWorlds(ui, root) {
  const g = ui.g, P = g.pg;
  hook(ui);
  ui.bind(root, '[data-pgre]', () => P.refresh());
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

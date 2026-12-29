// Across worlds, on the arena's screen (ui.js openArena; game/pground.js): the Ranked Ladder, on its own tab in every
// arena. (The trading post between worlds, E-Rantel's "Other worlds" tab, was taken out at the owner's word: players
// trade with each other in their own world.)
import { esc } from './dom.js';
import { CLASSES } from '../data/classes.js';
import { RACES } from '../data/races.js';
import { PG_TEAM, RANKED_WIN, RANKED_FAME_BOUTS, RANKED_LOSS_FAME, fameLeft, rosterOf, keyOf, liveKeys, charsOf, fourOf, houseOf } from '../game/pground.js';
import { houseTeam, houseFaces, growText, whyEmpty, withIds } from '../game/pghouse.js';
import { partyRoster, ownerOf } from '../game/pgmates.js';
import { totalLevel, buildLabel } from '../rpg/character.js';
import { LIVE_LEAD } from '../game/pglive.js';
import { addFace } from '../render/faces.js';
import { modelForChar } from '../game/entities.js';

const ago = (t) => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
const sumList = (sum) => (sum || []).map((s) => `${esc(s.n)} <span class="muted">${esc(s.c)}, lv ${s.l}</span>`).join(' · ');
const signed = (d) => (d > 0 ? '+' + d : String(d));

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
const lvlOf = (c) => c.lvl ?? totalLevel(c);
let faces = [];
const initial = (name) => esc((String(name || '?').trim()[0] || '?').toUpperCase());
const face = (c, big = false, still = null) => `<span class="pg-av${big ? ' big' : ''}" data-pgface="${faces.push({ c, still }) - 1}">${initial(c.name)}</span>`;
function picker(ui, kind, keys, roster) {
  const on = new Set(keys), full = on.size >= PG_TEAM;
  const g = ui.g, one = (c, k, name) => { const sel = on.has(k); return `<button class="pg-who ${sel ? 'on' : ''}" data-pg${kind}="${esc(k)}" ${!sel && full ? 'disabled' : ''}>${face(c)}<b>${esc(name)}</b><small>lv ${lvlOf(c)} · ${esc(what(c))}</small></button>`; };
  const own = `<div class="pg-pick">${roster.map((c) => one(c, keyOf(g, c), c === g.S.player ? `${c.name} (you)` : c.name)).join('')}</div>`;
  // the players of your party and those with them (game/pgmates.js): their player is asked before they stand or fight
  const G = g.pg.mates.groups();
  if (!G.length) return own;
  const all = partyKeys(ui);
  return `${all.length === PG_TEAM && all.some((k) => !on.has(k)) ? `<div class="row"><button class="btn small" data-pgall="${kind}">Pick your whole party</button></div>` : ''}<p class="pg-whose">Yours</p>${own}${G.map((m) => `<p class="pg-whose">With ${esc(m.name)}, in your party <small class="muted">asked before they are used</small></p>${m.chars ? `<div class="pg-pick mates">${m.chars.map(({ k, c }) => one(c, k, c.isPlayer && c.name !== m.name ? `${c.name} (${m.name})` : c.name)).join('')}</div>` : `<p class="muted small">Asking who is with ${esc(m.name)}…</p>`}`).join('')}`;
}
// Everyone in your party of players: you and the companions with you, then each of the others and theirs.
function partyKeys(ui) {
  const g = ui.g;
  return [...partyRoster(g).filter((c) => !c.waitAt).map((c) => keyOf(g, c)), ...g.pg.mates.groups().flatMap((m) => (m.chars || []).map((x) => x.k))];
}
const four = (chars, big = false) => `<div class="pg-four">${chars.map((c) => `<div class="pg-card">${face(c, big)}<b>${esc(c.name)}</b><small>lv ${lvlOf(c)}${c.classes ? ` · ${esc(what(c))}` : ''}</small></div>`).join('')}</div>`;

// Who of a house team's people is not in it in your world (pghouse.js curatedTeam: left with you, fell dead, never
// theirs, lent to another team), and who
// takes their places.
function awayText(H) {
  const who = (xs, what) => `without ${xs.join(' and ')}, who ${xs.length > 1 ? 'are' : 'is'} ${what} in your world`;
  const bits = [];
  if (H?.left?.length) bits.push(who(H.left, 'with you'));
  if (H?.taken?.length) bits.push(who(H.taken, 'with another player'));
  if (H?.fell?.length) bits.push(who(H.fell, 'dead'));
  if (H?.never?.length) bits.push(who(H.never, 'not theirs'));
  if (H?.lent?.length) bits.push(who(H.lent, 'on another team'));
  if (bits.length && H.stood?.length) bits.push(`${H.stood.join(' and ')} ${H.stood.length > 1 ? 'take their places' : 'takes the place'}`);
  return bits.length ? ` · ${esc(bits.join('; '))}` : '';
}
// The tab. id: the arena whose screen it is on (a win there earns that arena's fame and marks).
export function rankedHTML(ui, id) {
  const g = ui.g, S = g.S, P = g.pg, why = P.why();
  faces = []; housesNow(ui.g.S);
  const intro = `<p class="muted">The Ranked Ladder${S.coop ? ' of this world: its players' : ' of this world: you'} and the house's own teams${S.coop ? '' : ' of this world'} fight here four against four (every world has a ladder of its own, from its first day). Put up a defence of four for ${S.coop ? 'the others' : 'the house teams'} to challenge while you are away. Then find an opponent: see who they are, pick the four you fight them with, and fight: by hand or on Auto, as in any fight of yours (your defence always fights on Auto), or take just the result, both sides on Auto. A win moves your rating up and earns ${RANKED_WIN.marks} marks here; a loss costs a little rating. All ${RANKED_FAME_BOUTS} of a day's ranked fights pay fame here too: +${RANKED_WIN.fame} for a win, +${RANKED_LOSS_FAME} for a loss. Nothing can be stolen, and whatever a bout does to anyone's gear is undone after it; what your people learn in it, they keep. No potions, and no running.</p>`;
  if (why) return `${intro}<p class="warn">${esc(why)}</p>`;
  P.live.open = Date.now();
  P.mates.look(); // (who is with the other players of your party: they can stand in your fours)
  if (P.stale()) setTimeout(() => (P.st ? P.look().catch((e) => console.warn('ladder', e)) : P.refresh()), 0);
  const state = `${P.busy ? `<p class="muted">${esc(P.busy)}</p>` : ''}${P.err ? `<p class="warn">${esc(P.err)}</p>` : ''}`;
  if (!P.st) return `${intro}${state || '<p class="muted">Asking the ladder…</p>'}<div class="row"><button class="btn" data-pgre ${P.busy ? 'disabled' : ''}>Ask again</button></div>`;
  if (ui.pgSub === 'live') return subTabs(ui) + state + liveHTML(ui);
  const st = P.st, me = st.me, on = me && !me.out, dis = P.busy ? 'disabled' : '', roster = rosterOf(g);
  let out = subTabs(ui) + intro + state;
  // a new season (server/worker.js pgSeason): said for a week after it began
  if (st.season?.at && Date.now() - st.season.at < 7 * 86400000) out += `<p class="muted small">Season ${st.season.n} began ${ago(st.season.at)}: the ladder started again, with everyone back at 1,000 in Copper and every record cleared. Defences stayed up, and the house teams kept the strength they had grown.</p>`;
  if (st.season?.houseAt && Date.now() - st.season.houseAt < 7 * 86400000) out += '<p class="muted small">The house teams have started again from 1,000. Their old records came from odds, not fights; now every bout of theirs is really fought. Yours stands as it was.</p>';
  const tierName = st.tiers?.[st.tier]?.name;
  if (on) out += `<p>${tierName ? `<b>${esc(tierName)}</b> tier · ` : ''}Rated <b>${me.r}</b>${st.rank ? ` · <b>#${st.rank}</b> of ${st.count}${tierName ? ` in ${esc(tierName)}` : ''}` : ''} · ${me.w} won, ${me.l} lost · bouts today: <b>${me.n} of ${st.bouts}</b> · fights still to pay fame today: <b>${fameLeft(S)}</b></p>`;
  // ---- your defence: the four you put up (picked here, kept in the save, S.pgDef)
  const def = ui.pgDef = liveKeys(g, ui.pgDef || S.pgDef || []), mates = P.mates.others().map((m) => m.name);
  const friends = mates.length ? ` ${mates.length > 1 ? `${mates.slice(0, -1).join(', ')} and ${mates.at(-1)}` : mates[0]} and those in ${mates.length > 1 ? 'their parties' : 'their party'} can stand in it too, if they agree.` : '';
  out += `<h3>Your defence</h3>`;
  if (on) out += `<p class="muted small">On the ladder now: ${sumList(me.sum)} <small>put up ${ago(me.at)}</small></p>`;
  else out += `<p>${me ? `Your defence is down (rated ${me.r}, ${me.w} won, ${me.l} lost). Put one up again to fight.` : 'You have no defence on the ladder yet.'} Pick ${PG_TEAM}: from your party, your guild and your lair; they need not be with you.${esc(friends)}</p>`;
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
    out += `<div class="qcard pg-opp"><b>${esc(T.house ? T.name : `${T.name}'s defence`)}</b><small>${r != null ? `rated ${r} · ` : ''}${T.house ? `one of the house's teams${H?.about ? `: ${esc(H.about)}` : ''}` : 'another player of this world'}${awayText(H)}</small>${grew ? `<small>${esc(grew)}</small>` : ''}
      ${four(theirs, true)}</div>`;
    const last = S.pgAtk?.length ? liveKeys(g, S.pgAtk) : null;
    const atk = ui.pgAtk = liveKeys(g, ui.pgAtk || last || def.slice()), side = P.friendsIn(atk);
    out += `<p><b>Your four</b> <small class="muted">${atk.length !== PG_TEAM ? `pick ${PG_TEAM - atk.length} more` : last && atk.join() === last.join() ? 'the four you fought with last time; change them if you like' : last ? 'change them if you like' : 'your defence, to begin with; change them if you like'}</small></p>
      ${four(charsOf(g, atk), true)}${picker(ui, 'atk', atk, roster)}
      ${side ? `<p class="pg-side">${esc(side)} will be asked, and has half a minute to answer. You fight side by side: each of you moves your own, and turns that come back to back are taken together. The rating is yours; ${esc(side)} earn${P.mates.owners(atk).length > 1 ? '' : 's'} the same fame and arena marks as you.</p>` : ''}
      <p class="muted small">Now it is found, it must be fought: a bout not fought within 15 minutes counts as a loss.</p>
      <div class="row"><button class="btn primary" data-pgfight="1" ${dis || (atk.length !== PG_TEAM ? 'disabled' : '')}>Fight</button><button class="btn" data-pgfight="0" ${dis || (atk.length !== PG_TEAM ? 'disabled' : '')}>Just the result (on Auto)</button></div>`;
  } else if (me.open) {
    out += `<div class="qcard"><b>An opponent waits: ${esc(me.open.oppName)}</b><small>found ${ago(me.open.at)}</small><div class="row"><button class="btn primary" data-pgfind ${dis}>See them</button></div></div>`;
  } else {
    const left = st.bouts - me.n;
    out += `<div class="row"><button class="btn primary" data-pgfind ${dis || (left <= 0 ? 'disabled' : '')}>${left <= 0 ? 'No more bouts today' : 'Find opponent'}</button></div>${left <= 0 ? `<p class="muted small">You have had today's ${st.bouts}. ${st.bouts} more when the next day begins, at midnight.</p>` : ''}`;
  }
  if (me.hist?.length) out += `<h3>Your last bouts</h3><ul class="reqs">${me.hist.map(histLine).join('')}</ul>`;
  return out + topHTML(ui, st, me);
}
// ---------------------------------------------------------------------------------- live matches, to watch
// (owner's request, after Pokemon Showdown) What is being fought on this world's ladder at this moment (game/pglive.js):
// the house's teams against each other and against players' defences, and, in an online world, the players in a fight.
// One tap and you are in the stands, at the turn the match stands at.
function subTabs(ui) {
  const n = ui.g.pg.st?.live ? ui.g.pg.live.list().length + fighters(ui).length : 0, sub = ui.pgSub === 'live' ? 'live' : 'ladder';
  return `<div class="row wrap pgsub"><button class="btn small${sub === 'ladder' ? ' primary' : ''}" data-pgsub="ladder">The ladder</button><button class="btn small${sub === 'live' ? ' primary' : ''}" data-pgsub="live"><i class="pgl-dot"></i>Live matches${n ? ` <b class="pgl-n">${n}</b>` : ''}</button></div>`;
}
const tierOf = (st, r) => (r == null || !st?.tiers ? null : st.tiers.filter((T) => r >= T.lo).at(-1)?.name || null);
// the players of this world who are in a fight now: { key, name, title, ranked, near }
const NEAR = 90;
function fighters(ui) {
  const g = ui.g, C = g.coop;
  if (!C?.online) return [];
  const p = g.player.body.pos, here = C.mapId();
  return [...C.players.values()].filter((R) => R.key && R.key !== C.meKey && R.av?.mode === 'battle' && R.av.bn)
    .map((R) => ({ key: R.key, name: R.name, title: R.av.bn, ranked: !!R.av.br, near: R.av.m === here && Math.hypot((R.av.x || 0) - p.x, (R.av.z || 0) - p.z) < NEAR }));
}
const roundText = (L, m) => (L.now() < m.at ? `starts in ${Math.ceil((m.at - L.now()) / 1000)} s` : L.now() - m.at < LIVE_LEAD ? 'walking out' : `round ${L.roundOf(m)}`);
// (a house team as it was sent out: without those of the story's people who are not in it in this world)
function sentOut(ui, r, w) {
  const k = `live:${r.key}:${r.g || 0}:${w.join()}`;
  if (!HOUSE_FACES.has(k)) { let H = null; try { H = houseOf(ui.g, { house: r.key.slice(2), with: w, g: r.g || 0 }); } catch (e) { console.warn('house team', r.key, e); } HOUSE_FACES.set(k, H ? houseFaces(H).slice(0, PG_TEAM) : null); }
  const list = HOUSE_FACES.get(k);
  return list?.length ? { list, tag: `h:${k}` } : null;
}
function side(ui, r, me, w) {
  const T = r.house && w ? sentOut(ui, r, w) : teamFaces(ui, r, me), names = T ? T.list.map((c) => c.name) : (r.sum || []).map((x) => x.n), st = ui.g.pg.st, tier = tierOf(st, r.r);
  const avs = T ? T.list.map((c, i) => face(c, false, `lb:${T.tag}:${i}:${c.id || c.name}`)).join('') : names.map((n) => `<span class="pg-av">${initial(n)}</span>`).join('');
  return `<div class="pgl-side" title="${esc(names.join(', '))}"><b>${esc(r.house ? r.name : `${r.name}'s defence`)}</b><small>${tier ? `${esc(tier)} · ${r.r.toLocaleString()} · ` : ''}lv ${r.lvl}</small><span class="pglb-four">${avs}</span></div>`;
}
function liveHTML(ui) {
  const P = ui.g.pg, L = P.live, st = P.st, me = st.me, S = ui.g.S;
  if (!st.live) return '<p class="muted">The save program hasn\'t been updated for live matches yet.</p>';
  const list = L.list(), pl = fighters(ui), sit = L.sitting;
  let out = `<p class="muted small">Every match here is being fought right now, turn by turn. Watch any of them from the stands: you come in at the turn it has reached, and you can leave whenever you like. The result goes to the ladder when the match ends.</p>`;
  if (S.coop) out += `<h3>Players fighting now</h3>${pl.length ? `<div class="pgl">${pl.map((x) => `<div class="pgl-card one"><div class="pgl-side"><b>${esc(x.name)}</b><small>${esc(x.title)}</small></div><div class="pgl-foot">${x.ranked || x.near ? `<button class="btn small primary" data-pgwatchp="${esc(x.key)}">Watch</button>` : '<small class="muted">too far away to see from here</small>'}</div></div>`).join('')}</div>` : '<p class="muted small">No other player is in a fight at the moment.</p>'}`;
  out += `<h3>Matches on now <small class="muted">${list.length || ''}</small></h3>`;
  out += list.length ? `<div class="pgl">${list.map((m) => { const mine = me && m.B.key === me.key; return `<div class="pgl-card${mine ? ' me' : ''}">${side(ui, m.A, me, m.a?.with || (m.B.house && m.w))}<span class="pgl-vs">vs</span>${side(ui, m.B, me, m.w)}<div class="pgl-foot"><span class="pgl-live"><i class="pgl-dot"></i><span data-pglround="${esc(m.id)}">${roundText(L, m)}</span></span>${mine ? '<small class="pgl-mine">your defence</small>' : ''}<button class="btn small primary" data-pgwatch="${esc(m.id)}" ${sit ? 'disabled' : ''}>${sit === m.id ? 'Taking your seat…' : 'Watch'}</button></div></div>`; }).join('')}</div>`
    : `<p class="muted">${st.house ? 'No match is on at this moment. The house\'s teams fight one to three matches an hour each, so the next ones start within a few minutes.' : 'No match is on yet: the house\'s teams are being put on this ladder.'}</p>`;
  if (L.done.length) out += `<h3>Just finished</h3><ul class="reqs">${L.done.map((d) => { const n = (r) => esc(r.house ? r.name : `${r.name}'s defence`); return `<li>${n(d.won ? d.A : d.B)} beat ${n(d.won ? d.B : d.A)} <small>${d.rounds} round${d.rounds === 1 ? '' : 's'}${d.decision ? ', the judges\' decision' : ''} · ${ago(d.t)}</small></li>`; }).join('')}</ul>`;
  return out;
}
// ---- the board: every tier's top thirty as cards, twelve to a page, each with its four's faces (stills, drawn once;
// render/faces.js), its rating and record. Tap one for its four by name.
const PAGE = 12;
const FACES = new Map(); // a player's key → { at, f: [their four] } as they put it up (server /pg/faces), or { at, f: null }
let asking = false;
const want = new Set();
const HOUSE_FACES = new Map();
// (drawn anew when another world is loaded, and when someone of the story joins you or leaves you)
function housesNow(S) { const w = S ? withIds(S).join() : ''; if (HOUSE_FACES.S !== S || HOUSE_FACES.w !== w) { HOUSE_FACES.clear(); HOUSE_FACES.S = S; HOUSE_FACES.w = w; } }
// (your own four as they look now: a new look or new gear is a new picture)
const mark = (list) => { let h = 0; for (const ch of JSON.stringify(list.map((c) => [c.look, c.equip?.main, c.equip?.off, c.equip?.body, c.equip?.head, c.equip?.cloak]))) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0; return (h >>> 0).toString(36); };
function teamFaces(ui, r, me) {
  const g = ui.g, S = g.S;
  // (one with friends' characters in it is drawn as it was put up, like any other player's)
  if (me && r.key === me.key && !S.pgDef?.some(ownerOf)) { const mine = charsOf(g, liveKeys(g, S.pgDef)); if (mine.length) return { list: mine, tag: `me:${me.at}:${mark(mine)}` }; }
  if (r.house) {
    const id = r.key.slice(2), k = `${id}:${r.g || 0}`;
    if (!HOUSE_FACES.has(k)) { let H = null; try { H = houseTeam(id, whyEmpty(S, id) ? null : S, r.g || 0); } catch (e) { console.warn('house team', id, e); } HOUSE_FACES.set(k, H ? houseFaces(H).slice(0, PG_TEAM) : null); }
    const list = HOUSE_FACES.get(k);
    return list ? { list, tag: `h:${k}` } : null;
  }
  const F = FACES.get(r.key);
  if (F && F.at === (r.at || 0)) return F.f ? { list: F.f, tag: `p:${r.key}:${F.at}` } : null;
  want.add(r.key);
  return null;
}
// the faces still to be had, asked for together; the board is drawn again when they come
function askFaces(ui) {
  if (asking || !want.size) return;
  const keys = [...want].slice(0, PAGE), P = ui.g.pg, at = new Map((P.st?.tiers || [{ top: P.st?.top || [] }]).flatMap((T) => T.top).map((r) => [r.key, r.at || 0]));
  for (const k of keys) want.delete(k);
  asking = true;
  P.faces(keys).then((got) => {
    for (const k of keys) FACES.set(k, { at: at.get(k) ?? 0, f: got?.[k]?.f?.length ? got[k].f : null }); // (by the row's own time: asked again only once it is put up anew)
    asking = false;
    if (got && Object.keys(got).length) P.emit(); else askFaces(ui);
  });
}
function card(ui, r, rank, me) {
  const T = teamFaces(ui, r, me), mine = me && r.key === me.key, open = ui.pgOpen === r.key, live = ui.g.pg.live.of(r.key), off = r.house ? whyEmpty(ui.g.S, r.key.slice(2)) : '';
  const names = (r.sum || []).map((x) => x.n);
  const avs = T ? T.list.map((c, i) => face(c, false, `lb:${T.tag}:${i}:${c.id || c.name}`)).join('') : names.map((n) => `<span class="pg-av">${initial(n)}</span>`).join('');
  const about = off ? off[0].toUpperCase() + off.slice(1) : r.house ? `one of the house's teams${r.ph ? `, plays ${r.ph}× an hour` : ''}${r.g ? `, beaten ${r.g}× and grown for it` : ''}` : mine ? 'your defence' : 'a player of this world';
  // opened: the four bigger, each with their name, what they are and their level (the row's list, as put up)
  const who = (r.sum || []).map((x, i) => `<span class="pg-card">${T?.list[i] ? face(T.list[i], false, `lb:${T.tag}:${i}:${T.list[i].id || T.list[i].name}`) : `<span class="pg-av">${initial(x.n)}</span>`}<b>${esc(x.n)}</b><small>${esc(x.c)} · lv ${x.l}</small></span>`).join('');
  return `<button class="pglb-card${mine ? ' me' : ''}${open ? ' open' : ''}${rank <= 3 ? ' top' : ''}${off ? ' off' : ''}" data-pglb="${esc(r.key)}" title="${esc(`${r.name}: ${names.join(', ')}`)}">
    <span class="pglb-top"><span class="pglb-n">${rank}</span><b>${esc(r.name)}</b>${r.house ? '<i class="pglb-h" title="a house team">H</i>' : ''}</span>
    <span class="pglb-four">${avs}</span>
    <small class="pglb-rec"><b>${r.r.toLocaleString()}</b> · ${r.w}–${r.l} · lv ${r.lvl}${live ? '<i class="pglb-live" title="in a match now">live</i>' : ''}</small>${off && !open ? `
    <small class="pglb-off">${esc(off)}</small>` : ''}
    ${open ? `<span class="pglb-more"><small class="muted">${esc(about)}</small><span class="pg-four">${who}</span>${live ? '<span class="pgl-go" data-pgsub="live">In a match now: see the live matches</span>' : ''}</span>` : ''}</button>`;
}
function topHTML(ui, st, me) {
  // the tiers (server/worker.js PG_TIERS, by rating): yours to begin with, any of them to look at
  const T = st.tiers, sel = T ? Math.max(0, Math.min(T.length - 1, ui.pgTier ?? st.tier ?? 0)) : 0, top = T ? T[sel].top : st.top;
  const yours = me && !me.out && (!T || sel === (st.tier ?? 0));
  const span = (x) => (x.lo <= 0 ? `under ${(x.hi + 1).toLocaleString()}` : x.hi == null ? `${x.lo.toLocaleString()}+` : `${x.lo.toLocaleString()}–${x.hi.toLocaleString()}`);
  const tabs = T ? `<div class="row wrap pgtiers">${T.map((x, i) => `<button class="btn small${i === sel ? ' primary' : ''}" data-pgtier="${i}">${esc(x.name)} <small>${x.count}</small></button>`).join('')}</div>` : '';
  // the page: the one you are on, to begin with
  const pages = Math.max(1, Math.ceil(top.length / PAGE)), at = yours ? top.findIndex((r) => r.key === me.key) : -1;
  const pg = Math.max(0, Math.min(pages - 1, ui.pgPage ?? (at >= 0 ? Math.floor(at / PAGE) : 0)));
  const list = top.slice(pg * PAGE, pg * PAGE + PAGE).map((r, i) => card(ui, r, pg * PAGE + i + 1, me)).join('');
  // you, after them, when you are not among the thirty
  const you = yours && st.rank && at < 0 ? `<p class="muted small pglb-you">Your place: #${st.rank} of ${st.count}</p><div class="pglb">${card(ui, { ...me, key: me.key }, st.rank, me)}</div>` : '';
  const nav = pages > 1 ? `<div class="row pglb-pages">${Array.from({ length: pages }, (_, i) => `<button class="btn small${i === pg ? ' primary' : ''}" data-pgpage="${i}">${i * PAGE + 1}–${Math.min(top.length, i * PAGE + PAGE)}</button>`).join('')}</div>` : '';
  const due = st.round?.due;
  return `<h3>${T ? `${esc(T[sel].name)} <small class="muted">rated ${span(T[sel])}${yours ? ' · your tier' : ''}</small>` : 'The top thirty'}</h3>${tabs}${top.length ? `<div class="pglb">${list}</div>${nav}${you}` : '<p class="muted">No one is in this tier yet.</p>'}
    <details class="pg-how"><summary>How the ladder works</summary><p class="muted small">${T ? 'The ladder is in tiers by rating, named for the adventurers\' plates. Everyone starts at 1,000, in Copper, and earns the tiers above by winning; you are matched only with teams of your own tier. ' : ''}The save program picks who you fight (someone near your rating and level) and how the fight falls out (its seed); your game fights it and reports who won. ${st.bouts} bouts a day, by this world's own days. The house's teams play on their own${st.round ? `: each challenges someone of its tier one to three times an hour, as keen as it is. Every one of those bouts is a real battle, with everyone's own skills, spells and gear, fought to its end unseen by your game while you play${due ? ` (${due} waiting to be fought)` : ''}. While nobody plays they wait, three hours' worth at most` : ''}. Every time one loses, to you or to another house team, it comes back stronger.</p></details>`;
}
// Draw the portraits the tab asked for (render/faces.js), alive; the initials stay where they can't be.
function drawFaces(root) {
  for (const av of root.querySelectorAll('.pg-av[data-pgface]')) {
    const e = faces[+av.dataset.pgface], c = e?.c;
    if (!c || av.querySelector('canvas')) continue;
    const cv = document.createElement('canvas');
    cv.className = 'coop-face';
    av.appendChild(cv);
    if (!addFace(cv, () => modelForChar({ ...c, classes: c.classes || {}, equip: c.equip || {}, look: c.look || {} }), c.id || c.name, e.still ? { still: e.still } : undefined)) { cv.remove(); break; }
  }
}
// Drawn again when anything changes, while one of the two tabs is open.
function hook(ui) {
  if (ui.pgHooked) return;
  ui.pgHooked = true;
  // while it is on your screen: the live matches' rounds as they go, the list when one begins or ends, and the ladder
  // asked again now and then, so the board moves as matches end
  setInterval(() => {
    const body = ui.modal?.classList.contains('arena') && ui.arTab === 'ranked' && ui.modal.querySelector('.abroad-body'), P = ui.g.pg, L = P.live;
    if (!body || ui.g.mode === 'battle' || !P.st || P.why()) return;
    L.open = Date.now();
    if (P.stale()) P.look().catch((e) => { P.asked = Date.now(); console.warn('ladder', e); });
    const list = L.list(), sig = list.map((m) => m.id).join() + '|' + fighters(ui).map((x) => x.key + x.near).join() + '|' + L.done.length;
    if (sig !== ui.pgSig) { ui.pgSig = sig; P.emit(); return; }
    for (const m of list) { const el = body.querySelector(`[data-pglround="${CSS.escape(m.id)}"]`), t = roundText(L, m); if (el && el.textContent !== t) el.textContent = t; }
  }, 1500);
  ui.g.pg.listeners.add(() => {
    const body = ui.modal?.classList.contains('arena') && ui.arTab === 'ranked' && ui.modal.querySelector('.abroad-body');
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
  ui.bind(root, '[data-pgsub]', (x) => { ui.pgSub = x.pgsub; const b = ui.modal?.querySelector('.abroad-body'); P.emit(); if (b) b.scrollTop = 0; });
  ui.bind(root, '[data-pgwatch]', (x) => P.live.watch(x.pgwatch, ui.arId));
  ui.bind(root, '[data-pgwatchp]', (x) => {
    const id = ui.arId, nm = g.coop?.nameOf(x.pgwatchp);
    ui.close(true); if (g.mode === 'dialogue') g.mode = 'explore';
    const why = g.coop?.battle.askJoin(x.pgwatchp, true);
    if (!why) g.coop.battle.watchFrom = id;
    ui.toast(why || `Asking to watch ${nm}'s fight…`, 3000);
  });
  ui.bind(root, '[data-pgtier]', (x) => { ui.pgTier = +x.pgtier; ui.pgPage = null; ui.pgOpen = null; P.emit(); });
  ui.bind(root, '[data-pgpage]', (x) => { ui.pgPage = +x.pgpage; ui.pgOpen = null; P.emit(); });
  ui.bind(root, '[data-pglb]', (x) => { ui.pgOpen = ui.pgOpen === x.pglb ? null : x.pglb; P.emit(); });
  askFaces(ui);
  const toggle = (list, k) => { const i = list.indexOf(k); if (i >= 0) list.splice(i, 1); else if (list.length < PG_TEAM) list.push(k); P.emit(); };
  ui.bind(root, '[data-pgre]', () => P.refresh());
  ui.bind(root, '[data-pgdef]', (x) => toggle(ui.pgDef ||= [], x.pgdef));
  ui.bind(root, '[data-pgatk]', (x) => toggle(ui.pgAtk ||= [], x.pgatk));
  ui.bind(root, '[data-pgall]', (x) => { if (x.pgall === 'def') ui.pgDef = partyKeys(ui); else ui.pgAtk = partyKeys(ui); P.emit(); });
  ui.bind(root, '[data-pgdefo]', () => { ui.pgDefOpen = true; P.emit(); });
  ui.bind(root, '[data-pgdefx]', () => { ui.pgDefOpen = false; ui.pgDef = null; P.emit(); });
  ui.bind(root, '[data-pgenter]', () => P.enter(ui.pgDef).then(() => { if (!P.err) { ui.pgDefOpen = false; P.emit(); } }));
  ui.bind(root, '[data-pgleave]', () => P.leave());
  ui.bind(root, '[data-pgfind]', () => P.find());
  ui.bind(root, '[data-pgfight]', (x) => { const id = ui.arId; if (x.pgfight === '1' && !P.mates.owners(ui.pgAtk).length) ui.close(true); P.fight(x.pgfight === '1', ui.pgAtk, id); if (!P.bout) ui.pgAtk = null; });
}


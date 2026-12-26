// Work with the Great Tomb of Nazarick's own people (data/tomb_missions.js). They are never recruited for good. One who
// trusts you, while the Tomb thinks well of you, takes you along on a piece of work: they stand in your party as
// themselves (rpg/mind.js asIs) until it is done, and then go home through a Gate.
//
// Zenberu Gugu of the Dragon Tusk goes out with you in the same way (FRIENDS): for his trust alone, and home on foot.
//
// c.mission = { q: the quest's id, id: theirs in the Tomb } marks them in your party; S.flags['mission.<id>'] holds the
// time until which they are off their floor (rpg/nazarick.js onMission).
import * as NZ from '../rpg/nazarick.js';
import * as CV from './convo.js';
import * as TR from '../rpg/travel.js';
import { bodyOf } from './mindcontrol.js';
import { unitFromMonster } from '../rpg/combat.js';
import { MISSIONS, FRIENDS, BOUT, SPOTS, POOLS } from '../data/tomb_missions.js';
import { orderFor } from '../data/named_days.js';
import { MONSTERS } from '../data/monsters.js';
import { remember } from '../sim/npcs.js';
import { heightAt } from '../world/geo.js';
import { fmtCoins } from '../core/math.js';
import { DAY, HOUR, dayOf } from '../sim/time.js';

export const DAYS = 2;             // how long there is for it
export const HOUR_TRUST = 4;       // for an hour in their company, once a day
export const DONE_TRUST = 8, HURT_TRUST = 3, FAIL_TRUST = -5;
export const ORDER_TRUST = 4;      // Lupusregina's, for an order of the Tomb's carried out (game.js completeQuest)

const first = (M) => M.name.split(' ')[0].replace(/^Pandora's$/, 'Pandora\'s Actor').replace(/^CZ2128$/, 'CZ');
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const him = (M) => (M.p === 'she' ? 'her' : 'him'), his = (M) => (M.p === 'she' ? 'her' : 'his');
const about = (id) => MISSIONS[id] || FRIENDS[id];
export const ofTomb = (id) => !!MISSIONS[id];
const log = (S) => (NZ.naz(S).missions ||= {}); // { <id>: { n: how many done, day: the last day one was begun, hour: the last day of an hour with them } }
const rec = (S, id, W) => CV.talkRec(S, W?.n?.id || id, about(id).name);
export const trustIn = (S, id, W) => rec(S, id, W).trust || 0;

// Who of your party is out on such work with you, if anyone: { cid (their id in the party), c, q }.
export function out(S) {
  for (const cid of S.party || []) { const c = S.companions?.[cid]; if (c?.mission) return { cid, c, q: S.quests.find((x) => x.id === c.mission.q) || null }; }
  return null;
}

// How strong the foes are: between your party's level and theirs, nearer yours when they are the stronger, nearer
// theirs when you are.
export const foeLevel = (yours, theirs) => Math.max(4, Math.min(95, Math.round(theirs >= yours ? yours + (theirs - yours) * 0.25 : theirs + (yours - theirs) * 0.35)));
export function foesOf(kind, lvl, n) {
  const [, lead, rest] = POOLS[kind].find(([top]) => lvl <= top);
  return [[lead, Math.min(97, lvl + 2)], ...Array.from({ length: n - 1 }, (_, i) => [rest[i % rest.length], Math.max(3, lvl - (i % 3))])];
}

// Is the story (data/named_days.js) sending them somewhere in the days it would take? The first day they are free, or 0.
export function busyUntil(S, id, day = dayOf(S.t)) {
  if (id === 'lupusregina') return 0; // (her orders are to look after Carne, which is where she asks you)
  const F = FRIENDS[id];
  const taken = F ? (d) => F.free.some(([ev, on]) => on === d && S.arcsDone?.[ev] == null) : (d) => { const o = orderFor(id, d, S.arcsDone); return !!o && !!(o.task.whole || o.task.canon); };
  const clear = (d) => { for (let k = 0; k <= DAYS; k++) if (taken(d + k)) return false; return true; };
  if (clear(day)) return 0;
  for (let d = day + 1; d < day + 30; d++) if (clear(d)) return d;
  return day + 30;
}

// ---- what their menu offers
// W: { id (theirs in the Tomb), name, n (their record in the world), who (game/tomb.js personOf) }. o.back: their
// menu again; o.ent: their figure; o.busy: asleep or at a meeting. Nodes are { who, text, opts }, as everywhere.
export function options(g, W, o = {}) {
  const S = g.S, M = about(W.id);
  if (FRIENDS[W.id]) return [{ label: M.ask0, fn: () => work(g, W, o) }];
  if (!M || !NZ.friendly(S) || g.tomb?.hostile || NZ.isMinded(S, W.id)) return [];
  const L = log(S)[W.id] || {}, day = dayOf(S.t), had = L.hour === day;
  return [
    { label: `Spend an hour with ${him(M)}${had ? ' (not again today)' : o.busy ? ' (busy just now)' : ''}`, off: had || !!o.busy, fn: () => (had || o.busy ? o.back?.() ?? null : hour(g, W, o)) },
    { label: 'Is there any work we could do together?', fn: () => work(g, W, o) },
  ];
}
function hour(g, W, o) {
  const S = g.S, M = MISSIONS[W.id], L = (log(S)[W.id] ||= {});
  if (!S.coop) { // (a shared world's clock is nobody's to move)
    g.advanceTime(HOUR);
    for (const f of [g.tomb?.floor, g.tomb?.ninth, g.tomb?.sixth]) f?.refresh?.(true);
    g.tomb?.floor?.things?.();
  }
  L.hour = dayOf(S.t);
  const n = rec(S, W.id, W);
  remember(n, dayOf(S.t), 'Spent an hour in my company', { aff: 2, trust: HOUR_TRUST });
  return { who: M.name, text: `${M.hour}\n\n(+${HOUR_TRUST} trust: ${first(M)} trusts you ${n.trust || 0}.)`, opts: [back(o), { label: 'Take your leave', fn: () => null }] };
}
const back = (o, label = 'Back') => ({ label, fn: () => o.back?.() ?? null });

// Why not now: null, or words for it.
export function whyNot(g, W) {
  const S = g.S, M = about(W.id), N = NZ.naz(S), id = W.id, F = FRIENDS[id], t = trustIn(S, id, W), L = log(S)[id] || {}, day = dayOf(S.t), other = out(S);
  if (F && S.flags?.['lizardmen.subjugated'] && ['enemy', 'hunted'].includes(N.stance)) return `He looks at you for a long moment, and for once he is not grinning. "The great one of the Tomb calls you his enemy. My tribe is his now. I will not walk out of here beside you."\n\n(Not while you are the Tomb's enemy.)`;
  if (F && t < M.trust) return `"Ha! You and me?" ${first(M)} scratches his chin. "I would want to know you better. Fight me some more!"\n\n(For him to go out looking for a fight with you takes his trust at ${M.trust}. It is ${t}: a bout with him, once a day, adds ${BOUT.win} if you win and ${BOUT.loss} if you lose.)`;
  if (F && S.npcs?.[id]?.hurtUntil > S.t) return `"Tomorrow!" He is still holding his side. "Today I sit."\n\n(${first(M)} is hurt, and will be on his feet again tomorrow.)`;
  if (!F && (N.favor < M.favor || t < M.trust)) {
    const needs = [];
    if (N.favor < M.favor) needs.push(`${M.favor} favour with the Tomb (you have ${Math.floor(N.favor)})`);
    if (t < M.trust) needs.push(`${his(M)} trust at ${M.trust} (it is ${t}: an hour in ${his(M)} company each day adds ${HOUR_TRUST}, and talking helps${id === 'lupusregina' ? ', and so does every order of the Tomb\'s you carry out' : ''})`);
    return `${first(M)} looks at you, and thinks about it, and does not say yes.\n\n(For ${him(M)} to take you along on a piece of work takes ${needs.join(', and ')}.)`;
  }
  if (other) return `"One thing at a time."\n\n(You are out on a piece of work with ${other.c.name} already.)`;
  if (L.day != null && day < (L.next ?? L.day + 1)) return `"Not again so soon."\n\n(${first(M)} can take you along again ${L.next > day + 1 ? `in ${L.next - day} days` : 'tomorrow'}.)`;
  const free = busyUntil(S, id, day);
  if (free && F) return `"Not now. The dead are coming to the lake, and a chief stays where his tribe is." For once he does not laugh.\n\n(${first(M)} keeps to the lake for now, and is free for it in ${free - day} day${free - day > 1 ? 's' : ''}.)`;
  if (free) return `"I am wanted elsewhere. After that, gladly."\n\n(${cap(M.p)} has orders from the master, and is free for it in ${free - day} day${free - day > 1 ? 's' : ''}.)`;
  if (S.party.length >= g.maxParty()) return `"There is no room for me."\n\n(${first(M)} would take one of your party's places until the work is done. Your party is full: leave someone behind first.)`;
  return null;
}
// The next piece of work, as it would be today.
export function next(g, W) {
  const S = g.S, id = W.id, M = about(id), L = log(S)[id] || {}, day = dayOf(S.t), k = (L.n || 0) % M.jobs.length, J = M.jobs[k];
  const at = J.at[(day + (L.n || 0)) % J.at.length], P = SPOTS[at], lvl = MONSTERS[id].lvl;
  const mine = Math.round(g.partyLevel()), f = foeLevel(mine, lvl), members = foesOf(J.foes, f, J.n);
  return { id, k, J, at, P, f, members, coin: 100 + 15 * mine, favor: FRIENDS[id] ? 0 : M.favor >= 400 ? 20 : 15 };
}
function work(g, W, o) {
  const S = g.S, M = about(W.id), why = whyNot(g, W);
  if (why) return { who: M.name, text: why, opts: [back(o)] };
  const m = next(g, W), them = bodyOf(g, { id: W.id, name: M.name, n: W.n, tomb: W.id, who: W.who }).make();
  const th = g.threat?.(m.members.map(([mid, lvl]) => unitFromMonster(mid, 'enemy', { lvl })), [g.monsterAlly(them)]); // (with them at your side)
  return {
    who: M.name, text: `${m.J.ask}\n\n(${m.members.length} of them, about level ${m.f}, in ${m.P.name}, within ${DAYS} days. ${first(M)} joins your party until it is done, fights as ${M.p === 'she' ? 'herself' : 'himself'} at your orders, and then goes home. For it: ${m.favor ? `${m.favor} favour with the Tomb, ` : ''}${fmtCoins(m.coin)}${M.rep ? ', a better name among the lizardmen' : ''} and more of ${his(M)} trust.)`,
    opts: [{ label: `Yes. Let's go, ${first(M)}`, fight: true, threat: th, fn: () => begin(g, W, m, o) }, back(o, 'Not today')],
  };
}
export function begin(g, W, m, o = {}) {
  const S = g.S, id = W.id, M = about(id), foot = !ofTomb(id), n = W.n, cid = n?.id || id, day = dayOf(S.t);
  if (whyNot(g, W)) return { who: M.name, text: whyNot(g, W), opts: [back(o)] };
  const c = bodyOf(g, { id: cid, name: n?.name || M.name, n, tomb: id, who: W.who }).make();
  const q = {
    id: `mission_${id}_${day}`, kind: 'mission', tpl: 'tomb_mission', with: id, title: m.J.title, giver: foot ? id : 'tomb', giverName: M.name, desc: m.J.log, job: m.k,
    target: { n: m.members.length, who: M.name }, spawn: { x: m.P.x, z: m.P.z, members: m.members }, place: m.P.name,
    deadline: S.t + DAYS * DAY, reward: { ...(m.favor ? { favor: m.favor } : {}), coin: m.coin, ...(M.rep ? { rep: { [M.rep]: 5 } } : {}) }, progress: 0, state: 'offered',
  };
  c.mission = { q: q.id, id };
  S.companions[cid] = c;
  if (n) { const err = g.recruit(n); if (err) { delete S.companions[cid]; return { who: M.name, text: err, opts: [back(o)] }; } } else { S.party.push(cid); g.journal(`${M.name} joins your party, for a piece of work.`); }
  Object.assign(log(S)[id] ||= {}, { day, next: day + 1 });
  g.setFlag('mission.' + id, q.deadline);
  if (o.ent) g.entities.remove(o.ent);
  if (W.who?.e && g.tomb) { g.entities.remove(W.who.e); g.tomb.ents = g.tomb.ents.filter((e) => e !== W.who.e); }
  g.acceptQuest(q);
  g.entities.syncCompanions?.(); g.entities.syncT = 0;
  g.ui?.updateHUD?.();
  const far = !foot && !S.abroad && Math.hypot(g.player.body.pos.x - m.P.x, g.player.body.pos.z - m.P.z) > 90 || (!!g.tomb && !S.abroad);
  return {
    who: M.name, text: `${m.J.go}\n\n(${cap(m.P.name)} is marked on your map.${g.tomb ? ` ${first(M)} will be beside you as soon as you are out of the Tomb.` : ''})`,
    opts: [...(far ? [{ label: 'Go there now, through a Gate', fn: () => { gate(g, q); return null; } }] : []), { label: far ? 'We will make our own way' : 'Lead on', fn: () => null }],
  };
}
// Through a Gate to a little way short of the place.
export function gate(g, q) {
  const S = g.S, X = q.spawn;
  const go = () => {
    if (g.tomb) g.leaveTomb('back');
    const at = [[34, 18], [-34, 18], [18, -34], [-18, -34], [0, 40]].map(([dx, dz]) => TR.landingSpot(g.world, X.x + dx, X.z + dz, heightAt, null, 10)).find(Boolean) || TR.landingSpot(g.world, X.x, X.z, heightAt, null);
    if (!at) return;
    g.r?.updateChunks?.(g.world, at.x, at.z, 400);
    g.placePlayer(at, Math.atan2(X.x - at.x, X.z - at.z));
    g.intKey = null; g.lastRegion = null;
    g.advanceTime(60);
    g.journal(`A Gate opens for you and ${q.giverName}, and you come out in ${q.place}.`);
  };
  if (S.abroad || (g.city && !g.tomb)) return g.ui?.toast?.('No Gate from here: go back to the borderlands first.');
  g.warp('gate', go);
}

// ---- while it lasts
// Their place was fought clear, by your side (game.js engagePack).
export function packBeaten(g, id) { const q = g.S.quests.find((x) => x.id === id && x.kind === 'mission'); if (q) q.progress = q.target.n; return q; }
// After every fight, and as the hours go by: is it done, or are they out of it? b: the fight that just ended, if one
// did and it counts; mine(u): was it one of yours?
export function settle(g, b = null, mine = null) {
  const S = g.S, M = out(S);
  if (!M) return null;
  if (!M.q) { home(g, M.cid); return 'gone'; } // (the quest was given up or ran out: failQuest saw to the rest)
  const u = b && mine && b.units.find((x) => mine(x) && x.ref === M.c && !x.standIn), down = !!u && !u.alive && !u.left;
  if (M.q.progress >= M.q.target.n && b?.state !== 'defeat') { finish(g, M, down); return down ? 'hurt' : 'done'; }
  if (!down && b?.state !== 'defeat') return null;
  g.failQuest(M.q, ofTomb(M.c.mission.id) ? (down ? `${M.c.name} went down, and is gone through a Gate.` : `Your side was beaten, and ${M.c.name} is gone through a Gate.`)
    : `${down ? `${M.c.name} went down` : 'Your side was beaten'}, and ${M.c.name} has gone home to mend.`);
  return 'failed';
}
function finish(g, M, down) {
  const S = g.S, id = M.c.mission.id, D = about(id), tomb = ofTomb(id), q = M.q, J = D.jobs[q.job] || D.jobs[0], L = (log(S)[id] ||= {});
  const n = rec(S, id, { n: S.npcs?.[M.cid] }), gain = down ? HURT_TRUST : DONE_TRUST;
  g.completeQuest(q);
  L.n = (L.n || 0) + 1;
  if (down) { L.next = dayOf(S.t) + 2; if (!tomb) n.hurtUntil = S.t + DAY; }
  home(g, M.cid);
  remember(n, dayOf(S.t), `Saw "${q.title}" through with me`, { aff: down ? 3 : 5, trust: gain });
  const text = `${down ? J.hurt : J.done}\n\n${tomb ? `The air folds into a black oval, and ${first(D)} goes home through it.` : `${first(D)} goes home to ${D.home}${down ? '' : ', singing'}.`}\n\n(+${gain} trust: ${first(D)} trusts you ${n.trust || 0}.${q.reward.favor ? ` +${q.reward.favor} favour with the Tomb.` : ''})`;
  const show = () => { if (g.S !== S) return; if (g.mode !== 'explore' || g.ui.modalOpen?.()) return tries++ < 20 ? void setTimeout(show, 600) : undefined; g.ui.openDialogue({ who: D.name, text, opts: [{ label: 'Until next time', fn: () => null }] }); };
  let tries = 0;
  if (typeof document !== 'undefined') setTimeout(show, 500);
  g.lastMission = { id, text, down };
}
// The quest failed: beaten, out of time, given up, or they were sent home (game.js failQuest).
export function failed(g, q) {
  const S = g.S, M = out(S), id = q.with, D = about(id);
  if (!D) return;
  const n = rec(S, id, { n: S.npcs?.[M?.cid] });
  if (M?.c.mission.q === q.id) home(g, M.cid);
  remember(n, dayOf(S.t), `Did not see "${q.title}" through with me`, { trust: FAIL_TRUST });
  (log(S)[id] ||= {}).next = dayOf(S.t) + 2;
  g.ui?.toast?.(`${D.name} goes home${ofTomb(id) ? ' through a Gate' : ` to ${D.home}`}. (${FAIL_TRUST} trust)`, 5000);
}
// They go home: out of your party, and nothing of them kept with you.
function home(g, cid) {
  const S = g.S, c = S.companions[cid], n = S.npcs?.[cid], id = c?.mission?.id, e = g.entities.comp?.get?.(cid);
  if (e?.body && !g.tomb && ofTomb(id)) g.warpLight?.(true, e.model?.position?.clone?.() || e.body.pos, c && e.model?.userData?.height || 1.8, 'gate');
  S.party = S.party.filter((x) => x !== cid);
  delete S.companions[cid];
  if (n) n.inParty = false;
  if (id) g.setFlag('mission.' + id, 0);
  g.entities.respawnNPC?.(cid); g.entities.syncCompanions?.(); g.entities.syncT = 0;
  g.ui?.updateHUD?.();
}
// Sent home by you, before it was done.
export function giveUp(g, cid) {
  const S = g.S, c = S.companions[cid], q = S.quests.find((x) => x.id === c?.mission?.q);
  if (q) g.failQuest(q, `You sent ${c.name} home.`); else if (c?.mission) home(g, cid);
}

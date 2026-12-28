// The mentors (docs/CLASS_PLAN.md "Mentors"): how you hear of them, what they think of you, what they ask before they
// teach, and what they remember. No game or screen in here: game/mentortalk.js has the conversation, ui/tests the tests.
//   trust: the number under their name (n.trust), as everyone's. Below 0 they turn you away; from 0 they talk; at 10
//   they set you what they ask of everyone, then their own test, and passing it is how you are taught; at 60 a friend.
//   A base job: one or two short errands, then the test made easy. An advancement: about three, then the test in full.
//   A mentor is never attacked or killed by a player, only challenged (the owner's rule), and each challenge costs their
//   trust: at -50 they are done with you for good, and will never teach you.
//   Its true awakening: back to the same mentor, one long errand of their own, then the last test: one-on-one with them.
import { MENTORS, classOf, mentorsOf, groundAt } from '../data/mentors.js';
import { WORDS } from '../data/mentorwords.js';
import { TREE, TREE_CLASSES } from '../data/tree.js';
import { ITEMS } from '../data/items.js';
import { MONSTERS } from '../data/monsters.js';
import { PLACES, lakeDist } from '../world/geo.js';
import { REGIONS } from '../data/regions.js';
import { treeStatus, taught, classNameFor, ownSet } from '../rpg/tree.js';
import { npcIdOf, teaches, TEACHES } from './mentorfolk.js';
import { BRAIN, LEAVERS, capitalShut, homeOf, stateOf, spotOf } from './mentorhomes.js';
import { SIGNS } from '../data/mentors/signs.js';
import { trustOf } from './npcs.js';
import { dayOf } from './time.js';
import { hashStr, clamp } from '../core/math.js';

export { npcIdOf, teaches, TEACHES, classOf, mentorsOf, homeOf, spotOf };
export const TALK_AT = 10, FRIEND_AT = 60, NEVER_AT = -50, CHALLENGE = -20;
// What they say. S: as the story has them now (sim/mentorhomes.js stateOf): `states` in data/mentors/*.js holds only what
// they say otherwise then, laid over the rest: { hi: { 1: '...' } } changes one greeting, a whole list replaces a list.
// `on`: a state that goes on from another.
const over = (a, b) => {
  if (b === null || typeof b !== 'object' || Array.isArray(b) || a === null || typeof a !== 'object') return b;
  const out = Array.isArray(a) ? [...a] : { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = over(out[k], v);
  return out;
};
const laid = {};
export function wordsIn(id, state) {
  const W = WORDS[id] || {}, st = W.states?.[state];
  if (!st) return W;
  const { on, ...own } = st;
  return (laid[id + state] ||= over(on ? wordsIn(id, on) : W, own));
}
export const words = (id, S = null) => (S ? wordsIn(id, stateOf(S, id)) : WORDS[id] || {});
const yours = (n) => n && n.alive !== false && (n.inParty || n.guildNPC || n.lairNPC);
export const rec = (S, id) => ((S.mentors ||= {})[id] ||= {});
export const peek = (S, id) => S.mentors?.[id] || null;
export const mentorNpc = (S, id) => (id === 'ja_ninja' && S.npcs?.tia && homeOf(S, id).joined && !yours(S.npcs.tina) ? S.npcs.tia : S.npcs?.[npcIdOf(id)]) || (id === 'ja_samurai' && S.npcs?.[BRAIN]) || null; // (Brain before he joins anyone: sim/mentorhomes.js)
export const whereNow = (S, id) => homeOf(S, id)?.where || MENTORS[id].where;
// How far they trust you, wherever that is kept (sim/npcs.js trustOf: Rudeus's is on you).
export const trustIn = (S, n) => trustOf(S, n) || 0;
export const nameOf = (id, c = null) => { const T = TREE_CLASSES[classOf(id)]; return T ? classNameFor(T, c || {}) : id; };
const treeOf = (id) => TREE_CLASSES[classOf(id)].tree;

// ---------------- What each teaches ----------------
export const WAKE_OF = {};
for (const side of Object.values(TREE)) for (const L of Object.values(side)) for (const [a, w] of L.adv) WAKE_OF[a] = w;
export const isBase = (id) => TREE_CLASSES[classOf(id)]?.tree.step === 'base';
export const wakeOf = (id) => WAKE_OF[classOf(id)] || null;
// The step of their line you are at: the class itself, then its awakening once it is mastered. null: nothing left.
export function stepOf(c, id, ctx = {}) {
  const cls = classOf(id);
  if (!taught(c, cls, ctx)) return { cls, tier: isBase(id) ? 0 : 1 };
  const w = WAKE_OF[cls];
  return w && !taught(c, w, ctx) ? { cls: w, tier: 2 } : null;
}

// ---------------- Hearing of them ----------------
export function hear(S, id, how = null) { const r = rec(S, id); if (r.heard != null || r.met != null) return false; r.heard = dayOf(S.t); if (how) r.from = how; return true; }
export const known = (S) => Object.keys(S.mentors || {}).filter((id) => MENTORS[id] && (S.mentors[id].heard != null || S.mentors[id].met != null));
export const gone = (S, id) => { const n = mentorNpc(S, id); return !!((n && n.alive === false) || homeOf(S, id)?.lost); };
// Nobody could tell you where to look for them: not come yet, gone from where they were, or down in the Tomb.
const unheard = (S, id) => { const H = homeOf(S, id); return !H.map || H.map === 'nazarick' || !!H.joined || !!H.shut; };
// Could this mentor's teaching ever be of use to c as they stand (another people's line never is).
export function forYou(c, id) {
  const T = treeOf(id);
  if (T.side === 'race') return TREE.race[T.root].race === c.race && !raceTaken(c, id);
  return true;
}
// Another mentor of your people has taught you already: a people's line is walked once.
export function raceTaken(c, id) {
  const T = treeOf(id);
  if (T.side !== 'race') return null;
  return TREE.race[T.root].adv.map(([a]) => a).find((a) => a !== id && (c.taught?.[a] || c.classes?.[a])) || null;
}
// Who a person could tell you of: those of their own map first and most, each person knowing their own few, the ones
// that are of use to you now before the rest.
export function hintFrom(S, c, n, map, salt = 0) {
  if (ownSet(c)) return null; // (one of the guests, played: nobody has anything to teach them, sim/asguest.js)
  const jobs = Object.keys(c.classes || {}).filter((k) => TREE_CLASSES[k]?.tree.side === 'job'), roots = new Set(jobs.map((k) => TREE_CLASSES[k].tree.root)), own = teaches(n) || [];
  const list = [];
  for (const [id, m] of Object.entries(MENTORS)) {
    if (!WORDS[id]?.hint || !stepOf(c, id) || own.includes(id) || S.mentors?.[id]?.never != null || S.mentors?.[id]?.heard != null || S.mentors?.[id]?.met != null || gone(S, id) || unheard(S, id) || (m.guest && !mentorNpc(S, id))) continue;
    const T = treeOf(id), here = homeOf(S, id).map === map;
    let w = here ? 4 : 0.6;
    if (T.side === 'race') w *= forYou(c, id) ? 2.5 : 0.08;
    else if (T.step === 'base') w *= jobs.length ? 1 : 4;
    else w *= roots.has(T.root) ? 3 : 0.35;
    if ((hashStr(n.id + id) >>> 3) % 100 < 55) w *= 0.12; // not everyone knows everyone
    list.push([id, w * (0.6 + 0.4 * ((hashStr(id + n.id + salt) >>> 4) % 100) / 100)]);
  }
  list.sort((a, b) => b[1] - a[1]);
  return list.length ? list[0][0] : null;
}
// The other mentors one of them sends you to: the three advancements of the job they taught you.
export function onwards(S, c, id) {
  const T = treeOf(id);
  if (T.step !== 'base') return [];
  return TREE.job[id].adv.map(([a]) => a).filter((a) => !taught(c, a)).map((a) => mentorsOf(a).find((m) => !gone(S, m) && !unheard(S, m) && S.mentors?.[m]?.never == null && (!MENTORS[m].guest || mentorNpc(S, m)))).filter(Boolean);
}

// ---------------- What they think of you ----------------
const KIN = { undead: ['vampire', 'skeleton', 'zombie', 'ghost'], monster: ['goblin', 'werewolf', 'slime', 'dragonoid', 'vampire', 'skeleton', 'zombie', 'ghost'], folk: ['human', 'elf', 'dark_elf', 'dwarf'], holy: ['angel'] };
const isKind = (race, k) => k === race || !!KIN[k]?.includes(race);
// The first meeting: what your race, your name and your deeds are worth to them before you have said a word.
// seen: they can tell what you are (a monster in disguise is taken for what they look like).
export function firstView(id, c, seen = true) {
  const W = words(id), out = [];
  let v = isBase(id) ? 10 : 0;
  const own = treeOf(id).side === 'race' && TREE.race[treeOf(id).root].race === c.race;
  if (own) v += 10;
  if (seen && !own) for (const [k, d] of Object.entries(W.race || {})) if (isKind(c.race, k)) { v += d; out.push(k); break; }
  if (W.karma) v += clamp(Math.round((c.karma || 0) * W.karma / 12), -15, 15);
  return { trust: v, why: out };
}
// What you have done since they last saw you (c.deeds), told by what they care for and what they cannot stand:
// W.values and W.hates, each [deed, how many to a point of trust, what they say of it].
export function newsOfYou(S, c, id) {
  const r = rec(S, id), W = words(id, S), seen = r.seen || {}, now = { ...(c.deeds || {}), murders: (S.crimes || []).filter((x) => x.kind === 'murder').length }, out = { trust: 0, lines: [] };
  if (r.seen) {
    for (const [key, sign, cap] of [['values', 1, 8], ['hates', -1, 12]]) {
      const [k, per, line] = W[key] || [];
      const n = k ? Math.floor(((now[k] || 0) - (seen[k] || 0)) / per) : 0;
      if (n > 0) { out.trust += sign * Math.min(cap, n); out.lines.push(line); }
    }
  }
  r.seen = {}; for (const k of [W.values?.[0], W.hates?.[0]]) if (k) r.seen[k] = now[k] || 0;
  return out;
}
// How much a gift is worth to them: what they love most the first time, a little after; anything else a small thing.
export function giftWorth(S, id, item) {
  const W = words(id, S), r = rec(S, id), day = dayOf(S.t);
  if (r.giftDay === day) return { trust: 0, line: null, again: true };
  r.giftDay = day;
  if (W.like?.[0].split('+').includes(item)) { r.liked = (r.liked || 0) + 1; return { trust: r.liked === 1 ? 12 : 5, line: W.like[3]?.[item] || W.like[2], liked: true }; }
  return { trust: 2, line: null };
}
// Did this very mentor teach you? Where two teach one class, only the one who did.
// (nobody did, of the job a character was made with, c.begun, game.js newGame, or had from before the tree, c.kept.)
export const learnedFrom = (S, c, id) => (!ownSet(c) || S.mentors?.[id]?.gave != null) && ((c.begun !== classOf(id) && !c.kept?.[classOf(id)]) || S.mentors?.[id]?.gave != null) && taught(c, classOf(id)) && (mentorsOf(classOf(id)).length < 2 || S.mentors?.[id]?.gave != null || (!MENTORS[id].guest && !mentorsOf(classOf(id)).some((m) => S.mentors?.[m]?.gave != null)));
// One mentor's word about another: how you stand with one for having learned from the other (told once).
export function ties(S, c, id) {
  const W = words(id, S), r = rec(S, id), out = { trust: 0, lines: [] };
  for (const [o, d, line] of W.ties || []) if (learnedFrom(S, c, o) && !r.tied?.includes(o)) { (r.tied ||= []).push(o); out.trust += d; out.lines.push(line); }
  return out;
}

// ---------------- Where you stand with them ----------------
// { at, step, ... }: never · refuse · broken (will not teach until you have helped them: Brain, sim/mentorhomes.js) · barred (why) · lack (what must be mastered first) · cold · quest (i, of, spec, q) · test ·
// wait (taught; the advancement to be mastered before its awakening) · done
export function standing(S, c, id, ctx = {}) {
  const n = mentorNpc(S, id), r = rec(S, id), trust = trustIn(S, n), st = stepOf(c, id, ctx);
  if (r.never != null && st) return { at: 'never', step: st };
  if (trust < 0) return { at: 'refuse', step: st };
  if (stateOf(S, id) === 'broken') { const list = nerveOf(id), i = r.nerve || 0; if (i < list.length) return { at: 'broken', step: st, i, of: list.length, quest: list[i], q: activeQuest(S, id) }; }
  if (!st) return { at: 'done' };
  const other = raceTaken(c, id);
  if (other) return { at: 'barred', step: st, why: `${nameOf(other, c)} is the line you were taught`, kin: true };
  const T = treeOf(id);
  if (T.side === 'race' && TREE.race[T.root].race !== c.race) return { at: 'barred', step: st, why: 'another race\'s teaching', kin: true };
  if (ownSet(c)) return { at: 'barred', step: st, why: `${c.name} has classes of their own`, own: true }; // (sim/asguest.js)
  const s = treeStatus(c, st.cls, { ...ctx, taught: { ...(ctx.taught || {}), [st.cls]: 1 } });
  if (s.barred) return { at: 'barred', step: st, why: s.why };
  const lack = s.reqs.find((q) => !q.ok);
  if (lack) return { at: st.tier === 2 ? 'wait' : 'lack', step: st, why: lack.text, have: lack.have || 0 };
  if (trust < TALK_AT) return { at: 'cold', step: st, trust };
  const list = questsOf(id, st.tier, S);
  let i = r.done?.[st.cls] || 0;
  while (i < list.length && cutOff(S, list[i][0])) i++; // (nobody is left who could do it, and they do not ask it)
  if (i < list.length) return { at: 'quest', step: st, i, of: list.length, quest: list[i], q: activeQuest(S, id) };
  return { at: 'test', step: st }; // (as often as you like, the same day too: #399)
}

// ---------------- What they ask ----------------
// Each: [spec, title, what they say, what they say when it is done]. A spec is words with colons (data/mentorwords.js):
//   bring:item:n · kill:monster+monster:n · go:place · see:person · deed:key:n · win:n[:how] · pay:coin ·
//   choose (its answers in the fifth place) ·
//   find:place:n (n things to look at there; fifth place: what you saw at each, in the order you come to them, a line or
//   [line, the thing itself: render/trialprops.js or 'prints']) ·
//   follow:place:n:what (something that goes on ahead, n spots: render/leads.js; fifth: where it ends) ·
//   ask:place:n (n people there; fifth: what you say to them, then what each says)
// Never one that has you wait about for hours (the owner's rule): there was such a kind, `watch`; see renew below.
export function questsOf(id, tier, S = null) {
  const W = words(id, S);
  if (tier < 2) return W.quests || [];
  return (W.wake?.steps || []).map((st, i) => (S && W.wake.instead?.[i] && cutOff(S, st[0]) ? W.wake.instead[i] : st)).map(([spec, ask, done, extra], i) => [spec, W.wake.title, ask, done || null, extra, i]);
}
// Something the story has put out of reach: a city nobody can go to any more, or somebody who is not to be found.
export function cutOff(S, spec) {
  const [k, a] = parse(spec);
  if (THERE.has(k)) return a.split('/')[0] === 'capital' && capitalShut(S);
  if (k !== 'see') return false;
  const id = TEACHES[a]?.[0], H = id && homeOf(S, id);
  return !!(H && (H.lost || H.shut)) || S.npcs?.[a]?.alive === false;
}
export const questCut = (S, q) => q.kind === 'mentor' && !questDone(S, q) && ((q.target.at && cutOff(S, `go:${q.target.at}`)) || (q.target.npc && cutOff(S, `see:${q.target.npc}`)));
// What it takes to help someone the story has broken find their nerve again (Brain, after the cave).
export const nerveOf = (id) => WORDS[id]?.states?.broken?.nerve || [];
const THERE = new Set(['go', 'find', 'follow', 'ask']); // (what is done at a place)
export const activeQuest = (S, id) => (S.quests || []).find((q) => q.mentor === id && q.state === 'active') || null;
const parse = (spec) => spec.split(':');
const DEED_WORDS = { battles_won: 'fights won', healed: 'health healed', spells: 'spells cast', protected: 'people protected', crafted: 'things made', thefts: 'things stolen', ore: 'ore dug', herbs: 'herbs gathered', quests: 'jobs done' };
export const HOW = {
  alone: ['alone', (b) => b.allies === 1], strong: ['against someone your own level or higher', (b) => b.top >= b.lvl], crowd: ['against four or more at once', (b) => b.foes >= 4],
  whole: ['with most of your health left', (b) => b.hp >= 0.75], quick: ['within four rounds', (b) => b.rounds <= 4], night: ['by night', (b) => b.hour >= 20 || b.hour < 5], safe: ['with nobody of yours falling', (b) => b.fell === 0 && b.allies > 1],
  spell: ['casting three spells or more', (b) => b.spells >= 3], arena: ['in an arena', (b) => !!b.arena], undead: ['against the undead', (b) => b.undead > 0], beast: ['against beasts', (b) => b.beasts > 0],
};
const titled = (k) => 'the ' + k.split('_').map((w) => (['of', 'the', 'and'].includes(w) ? w : w[0].toUpperCase() + w.slice(1))).join(' ');
const NORTH = 'the north of the Holy Kingdom'; // (a map of its own, up the coast from Elmsport)
export function placeAt(S, key) {
  if (key[0] === '@') { const id = key.slice(1), m = MENTORS[id], p = groundAt(id); return p ? { map: m.map, x: p[0], z: p[1], r: 9, name: `${m.name.split(' ').slice(-1)[0]}'s ground` } : { map: m.map, r: 0, name: m.where }; }
  const [region, mark] = key.split('/');
  if (REGIONS[region] || region === 'holy_north') return { map: region, mark: mark || null, name: mark ? titled(mark) : region === 'holy_north' ? NORTH : REGIONS[region]?.full || REGIONS[region]?.name || region };
  const P = PLACES[region];
  return P ? { map: 'land', x: P.x, z: P.z, r: P.r || 34, name: P.name } : null;
}
function specTarget(spec, c = null) {
  const [kind, a, b, x] = parse(spec);
  const T = { do: kind };
  if (kind === 'go') Object.assign(T, { at: a, n: 1 });
  if (kind === 'find') Object.assign(T, { at: a, n: +b || 3, seen: [] });
  if (kind === 'follow') Object.assign(T, { at: a, n: +b || 5, what: x || 'ghost' });
  if (kind === 'ask') Object.assign(T, { at: a, n: +b || 3, asked: [] });
  if (kind === 'see') Object.assign(T, { npc: a, n: 1 });
  if (kind === 'deed') Object.assign(T, { key: a, n: +b || 1, from: c?.deeds?.[a] || 0 });
  if (kind === 'win') Object.assign(T, { n: +a || 1, how: b || null });
  if (kind === 'pay') Object.assign(T, { n: +a || 1 });
  return T;
}
// The quest itself, as the journal and the map know it (S.quests).
export function makeQuest(S, c, id) {
  const st = standing(S, c, id);
  if (!['quest', 'broken'].includes(st.at) || st.q) return null;
  const nerve = st.at === 'broken';
  const [spec, title, ask] = st.quest, [kind, a, b, x] = parse(spec), n = mentorNpc(S, id);
  const q = { id: `mt_${id}_${nerve ? 'n' : st.step.tier}_${st.i}`, mentor: id, cls: nerve ? classOf(id) : st.step.cls, ...(nerve ? { nerve: true } : {}), giver: n?.id || npcIdOf(id), title: st.of > 1 && !nerve && st.step.tier === 2 ? `${title} (${st.i + 1} of ${st.of})` : title, desc: ask, place: n?.place || 'erantel', state: 'active', progress: 0, accepted: S.t, posted: S.t, reward: {} };
  if (kind === 'bring') return { ...q, kind: 'bring', target: { item: a, n: +b || 1 } };
  if (kind === 'kill') return { ...q, kind: 'kill', target: { monster: a.split('+'), n: +b || 1 } };
  return { ...q, kind: 'mentor', target: specTarget(st.quest[0], c) };
}
// How far along, in words for the journal, and whether it can be handed in.
export function questText(S, q) {
  const T = q.target, p = Math.min(T.n || 1, Math.floor(progressOf(S, q)));
  if (T.do === 'go') { const P = placeAt(S, T.at); return p ? `Been there: go back to ${MENTORS[q.mentor].name}` : `Go to ${P?.name || T.at}${P && P.map !== 'land' ? ` (${REGIONS[P.map]?.name || NORTH})` : ''}`; }
  const where = () => { const P = placeAt(S, T.at); return P ? `${P.name}${P.map !== 'land' && P.mark ? ` (${REGIONS[P.map]?.name || NORTH})` : ''}` : T.at; };
  if (T.do === 'find') return `${p}/${T.n} things found and looked at: ${where()}`;
  if (T.do === 'follow') return p ? `${p}/${T.n} of the way behind it: ${where()}` : `Go after what you find at this place: ${where()}`;
  if (T.do === 'ask') return `${p}/${T.n} people asked: ${where()}`;
  if (T.do === 'see') return p ? `Spoken with: go back to ${MENTORS[q.mentor].name}` : `Speak with ${S.npcs[T.npc]?.name || personName(T.npc)}`;
  if (T.do === 'deed') return `${p}/${T.n} ${DEED_WORDS[T.key] || T.key}`;
  if (T.do === 'win') return `${p}/${T.n} fights won${T.how ? ` ${HOW[T.how][0]}` : ''}`;
  if (T.do === 'pay') return `Pay ${T.n} copper`;
  return '';
}
const personName = (npc) => { for (const [k, ids] of Object.entries(TEACHES)) if (k === npc) return MENTORS[ids[0]].name; return 'them'; };
export function progressOf(S, q) { return q.target.do === 'deed' ? (S.player.deeds?.[q.target.key] || 0) - q.target.from : q.progress || 0; }
export function questDone(S, q) { return q.target.do === 'pay' ? S.coin >= q.target.n : progressOf(S, q) >= (q.target.n || 1); }
const mine = (S, kind) => (S.quests || []).filter((q) => q.mentor && q.state === 'active' && q.kind === 'mentor' && q.target.do === kind);
// A fight won, told as HOW reads it. Returns the quests it moved on.
export function onWin(S, b) {
  const out = [];
  for (const q of mine(S, 'win')) if (q.progress < q.target.n && (!q.target.how || HOW[q.target.how][1](b))) { q.progress++; out.push(q); }
  return out;
}
// Whether you are at a place (at: { map, x, z, marks }: game/mentortalk.js whereOf).
export function isHere(S, key, at) {
  const P = placeAt(S, key);
  if (!P || P.map !== at.map) return false;
  if (P.mark) { const L = markOf(P, at.marks); return !!L && Math.hypot(L.x - at.x, L.z - at.z) < 16; }
  if (key === 'lake') return lakeDist(at.x, at.z) <= 92; // (its shore, some eighty paces from the middle: nobody has to swim out)
  return P.x == null || Math.hypot(P.x - at.x, P.z - at.z) <= P.r + 6;
}
export const markOf = (P, marks) => marks?.find((l) => l.name.toLowerCase().includes(P.mark.replace(/_/g, ' ').toLowerCase())) || null;
// Where you are, now and then (game.js, once a second): places reached.
export function onWhere(S, at) {
  const out = [];
  for (const q of mine(S, 'go')) if (!q.progress && isHere(S, q.target.at, at)) { q.progress = 1; out.push(q); }
  return out;
}
// What you are out looking for, or going after (game/signs.js), and what you saw: [the words, the thing or nothing].
export const sentOut = (S, kind) => mine(S, kind).filter((q) => (q.progress || 0) < q.target.n);
export const sightOf = (q, S, nth) => { const L = replyOf(q, S)?.[nth]; return Array.isArray(L) ? L : L ? [L, null] : null; };
// Somebody at a place you were to ask people at: the quest, if they are there and have not been asked. at: where you are.
export function toAsk(S, n, at) {
  return sentOut(S, 'ask').find((q) => { const P = placeAt(S, q.target.at); return P && !n.mentor && !q.target.asked.includes(n.id) && P.map === at.map && (P.map !== 'land' || n.place === q.target.at || Math.hypot(P.x - at.x, P.z - at.z) <= P.r + 12); }) || null;
}
export function asked(S, q, n) { const L = replyOf(q, S) || [], T = q.target; T.asked.push(n.id); q.progress = T.asked.length; return L[1 + (q.progress - 1) % Math.max(1, L.length - 1)] || ''; }
// A small place may not have so many left to ask.
function fewer(S, q) {
  const T = q.target; if (!PLACES[T.at] || !Object.keys(S.npcs || {}).length) return;
  const left = Object.values(S.npcs || {}).filter((n) => n.alive !== false && n.place === T.at && !n.mentor && !n.monster && !T.asked.includes(n.id)).length;
  T.n = Math.max(1, Math.min(T.n, T.asked.length + left)); if (!left && !T.asked.length) q.progress = T.n;
}
// Quests given before now: one that had you wait about for hours is the new one in its place (or done, if it was); and a
// place with fewer people left than you were to ask. Returns the ones that are new.
export function renew(S) {
  const out = [];
  for (const q of mine(S, 'watch')) {
    const T = q.target;
    if ((q.progress || 0) >= T.n) { q.target = { do: 'go', at: T.at, n: 1 }; q.progress = 1; continue; }
    const st = (q.nerve ? nerveOf(q.mentor) : questsOf(q.mentor, TREE_CLASSES[q.cls]?.tree.step === 'wake' ? 2 : 1, S))[+q.id.split('_').pop()];
    q.target = (st && specTarget(st[0])) || { do: 'go', at: T.at, n: 1 }; q.progress = 0;
    if (st) { const tail = / \(\d+ of \d+\)$/.exec(q.title)?.[0] || ''; q.title = st[1] + tail; q.desc = st[2]; }
    out.push(q);
  }
  for (const q of mine(S, 'ask')) if (q.progress < q.target.n) fewer(S, q);
  return out;
}
// Someone you were sent to: the quest, if they are the one.
export const sentTo = (S, npcId) => mine(S, 'see').find((q) => !q.progress && (q.target.npc === npcId || (q.target.npc === 'tina' && npcId === 'tia'))) || null;
export function replyOf(q, S = null) { const st = q.nerve ? nerveOf(q.mentor) : questsOf(q.mentor, TREE_CLASSES[q.cls].tree.step === 'wake' ? 2 : 1, S); const i = +q.id.split('_').pop(); return st[i]?.[4] || null; }
// An errand handed in (its things already given up): counted, and the next one, if the long errand goes straight on.
export function questOver(S, q) {
  const r = rec(S, q.mentor);
  if (q.nerve) { r.nerve = (r.nerve || 0) + 1; S.quests = S.quests.filter((x) => x !== q); return r.nerve >= nerveOf(q.mentor).length; } // true: themselves again
  (r.done ||= {})[q.cls] = Math.max(r.done[q.cls] || 0, +q.id.split('_').pop()) + 1; // (past any that were let go)
  S.quests = S.quests.filter((x) => x !== q);
}
// A long errand's next step follows by itself, unless the last ended, or the next one starts, at the mentor's side.
export function flowsOn(S, c, q) {
  if (TREE_CLASSES[q.cls].tree.step !== 'wake') return false;
  const L = questsOf(q.mentor, 2, S), i = +q.id.split('_').pop();
  return i < L.length - 1 && q.kind === 'mentor' && !['pay', 'choose'].includes(q.target.do) && !['choose', 'pay'].includes(parse(L[i + 1][0])[0]);
}

// ---------------- The test ----------------
// (tier 2, a true awakening's: always one-on-one with the mentor, whoever it is. The owner: "All true awakening last
// tests are... a one-on-one with the mentor.")
export const testOf = (id, tier = 0) => (tier === 2 ? 'duel' : MENTORS[id].test);
export function sat(S, id, passed, how = '') {
  const r = rec(S, id);
  r.tried = dayOf(S.t); r.last = passed ? 'pass' : 'fail';
  if (passed) { r.won = (r.won || 0) + 1; r.gave ??= dayOf(S.t); delete r.tried; } else r.lost = (r.lost || 0) + 1;
  if (how) r.how = how;
  return r;
}
// XP for an errand done and for a test passed: a share of the level you are on.
export const errandXP = (need, tier) => Math.round(need * [0.35, 0.3, 0.4][tier]);

// A class learned, by whichever road: nobody's errands for it are of any use now, the other teacher's of it neither.
export function learned(S, cls) { S.quests = (S.quests || []).filter((q) => !(q.mentor && q.cls === cls)); }

// ---------------- Quick lessons (an online world) ----------------
// A guest who teaches (Frieren, Rudeus) goes with one player at a time: into their party, their guild or their lair. The
// other players of that world cannot sit down with them, so the request board sells their lesson: the class at once,
// with no trust, errand or test, for a great deal of money (the owner's rule). What a class stands on must still be
// there: the job under it mastered, no other road taken. In copper (1 platinum = 10,000): the class, its awakening.
export const QUICK = { 1: 50000, 2: 200000 };
// The key of the player a guest is with, if it is another than you (me: your key in this world).
export function heldBy(S, id, me) { const n = mentorNpc(S, id); return MENTORS[id].guest && me && n && n.alive !== false && (n.inParty || n.guildNPC) && n.fellow && n.fellow !== me ? n.fellow : null; }
// What the board offers: [{ id, by, cls, tier, price, ok, why }]; cls null once you have learned all they teach.
export function quickOffers(S, c, me) {
  if (ownSet(c)) return []; // (sim/asguest.js: nobody teaches one of the guests)
  const out = [];
  for (const id of Object.keys(MENTORS)) {
    const by = heldBy(S, id, me);
    if (!by) continue;
    const st = stepOf(c, id);
    if (!st) { out.push({ id, by, cls: null, ok: false, why: 'You have learned all that they teach.' }); continue; }
    const s = treeStatus(c, st.cls, { taught: { [st.cls]: 1 } }), lack = s.reqs?.find((q) => !q.ok), price = QUICK[st.tier], never = S.mentors?.[id]?.never != null;
    out.push({ id, by, ...st, price, ok: !never && !s.barred && !lack && S.coin >= price, why: never ? 'They will never teach you, for any money.' : s.barred ? s.why : lack ? `Needs ${lack.text}: you have ${lack.have || 0}.` : S.coin < price ? 'You do not have the money.' : null });
  }
  return out;
}

// ---------------- Pushed too far ----------------
// Whether a mentor has had enough of you: once their trust is down to NEVER_AT they never teach you, whatever you do
// about it after. Asked when you have challenged, robbed or wronged them. Returns the ids of those lost this time.
export function sour(S, n) {
  const out = [];
  for (const id of teaches(n) || []) {
    const r = rec(S, id);
    if (r.never != null || Math.min(trustIn(S, n), trustIn(S, mentorNpc(S, id) || n)) > NEVER_AT) continue;
    r.never = dayOf(S.t);
    S.quests = (S.quests || []).filter((q) => q.mentor !== id);
    out.push(id);
  }
  return out;
}
// One challenge a day from you is all that any of them will take.
export const challengedToday = (S, n) => (teaches(n) || []).some((id) => S.mentors?.[id]?.fought === dayOf(S.t));

// ---------------- The dead and the gone ----------------
// A mentor lost for good: what they had not taught is lost to this world with them.
export function lose(S, id, why) {
  const r = rec(S, id);
  if (r.gone) return false;
  r.gone = { day: dayOf(S.t), why };
  S.quests = (S.quests || []).filter((q) => q.mentor !== id);
  return true;
}
export const lostWhy = (S, id) => S.mentors?.[id]?.gone || null;
// What people say when somebody you know of is about to be taken away by the story: told once.
export function signFrom(S, map) {
  const day = dayOf(S.t), F = S.flags || {}, said = S.mentorSigns || {};
  const s = SIGNS.find((x) => !said[x.k] && day >= x.from && day <= x.to && (!x.map || x.map === map) && (!x.if || F[x.if]) && (!x.not || !F[x.not]) && x.who.some((id) => { const r = S.mentors?.[id]; return (r?.met != null || r?.heard != null) && !gone(S, id) && !homeOf(S, id).joined; }));
  if (!s) return null;
  (S.mentorSigns ||= {})[s.k] = day;
  return s.line;
}
// Whether they can be asked to get out of Re-Estize: while there is a Sorcerer King next door, and no war yet.
export const canAskToLeave = (S, id) => LEAVERS.includes(id) && !!S.flags?.['erantel.sorcerer'] && !capitalShut(S) && mentorNpc(S, id)?.leaves == null;
// A new day, for those who teach: who has been lost since the last one (word of it takes a day or so to reach you; three,
// for somebody who may yet be raised), and what they had asked of you that cannot be done any more. Returns
// { lost: [{ id, why, known, only }], cut: [quest], came: [id] }.
export function newDay(S) {
  const day = dayOf(S.t), out = { lost: [], cut: [], came: [] };
  for (const id of Object.keys(MENTORS)) {
    const r = S.mentors?.[id], known = r?.met != null || r?.heard != null;
    if (!gone(S, id)) {
      if (r) { delete r.gone; delete r.missed; }
      if (known && !r.came && homeOf(S, id).key === 'exile') { r.came = day; out.came.push(id); }
      continue;
    }
    if (r?.gone) continue;
    const why = homeOf(S, id)?.lost, w = rec(S, id);
    w.missed ??= day;
    if (day - w.missed < (why ? 1 : 3)) continue;
    lose(S, id, why || `${MENTORS[id].name} is dead`);
    out.lost.push({ id, why: w.gone.why, known, only: !mentorsOf(classOf(id)).some((m) => m !== id && !gone(S, m) && (!MENTORS[m].guest || mentorNpc(S, m))) });
  }
  for (const q of [...(S.quests || [])]) if (q.mentor && q.state === 'active' && questCut(S, q)) { S.quests = S.quests.filter((x) => x !== q); out.cut.push(q); }
  return out;
}

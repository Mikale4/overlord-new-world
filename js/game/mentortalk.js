// Talking with a mentor (sim/mentors.js has the rules, data/mentorwords.js what each of them says), the errands they
// set, and their test: a practice duel here, one against one, or one of the others (ui/mentortests.js).
// A node is { who, sub, text, opts } as in game/dialogue.js.
import * as M from '../sim/mentors.js';
import { hoursHome, teaches } from '../sim/mentorfolk.js';
import { settleMovers, broken, BRAIN } from '../sim/mentorhomes.js';
import { lawful } from '../rpg/law.js';
import * as LR from '../rpg/lair.js';
import { MENTORS } from '../data/mentors.js';
import { TREE, TREE_CLASSES, raceBase } from '../data/tree.js';
import { teach, taught, growthOf, treeArmor } from '../rpg/tree.js';
import * as CH from '../rpg/character.js';
import { unitFromChar } from '../rpg/combat.js';
import { ITEMS } from '../data/items.js';
import { MONSTERS } from '../data/monsters.js';
import { remember, withTrust, workOf } from '../sim/npcs.js';
import { dayOf, hourOf, HOUR } from '../sim/time.js';
import { fmtCoins, hashStr } from '../core/math.js';
import { OVERHAUL } from '../data/overhaul.js';
import { PLACES } from '../world/geo.js';

// What they say: a line of theirs is speech unless it has its own quotes in it.
const say = (t) => (!t ? '' : t.includes('"') ? t : `"${t}"`);
const lines = (...l) => l.filter(Boolean).map(say).join('\n\n');
const first = (name) => name.replace(/^(Captain|Elder|Mother|Father|Sister|Brother|Magister|Sir|Dame|Marshal|Baron|High Priestess|The) /, '').split(' ')[0];
const A = (w) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
const pc = (g) => g.S.player;
// (Rudeus's trust is kept on you, not on him: game/dialogue.js greyratTalk)
const trustUp = (g, n, v, why, aff = 0) => {
  if (n.id === 'rudeus') { pc(g).greyratTrust = Math.max(-100, Math.min(100, (pc(g).greyratTrust || 0) + v)); v = 0; }
  remember(n, dayOf(g.S.t), why, { trust: v, aff });
};
const tr = (g, n) => M.trustIn(g.S, n);

// ---------------- Hearing of someone ----------------
// A hint dropped: written down, and on the map from now on.
export function hintLine(g, n, id) {
  const S = g.S, m = MENTORS[id];
  M.hear(S, id, n?.name);
  g.journal(`Heard of ${m.name}, who teaches ${A(M.nameOf(id, pc(g)))}'s ways: ${M.whereNow(S, id)}.${M.spotOf(S, id) || livesAt(g, id) ? ' Marked on your map.' : ''}`, true);
  return say(M.words(id, S).hint);
}
// Asked for one mentor by name of what they teach: the hint, or where they are now when you have heard of them already.
export function askFor(g, n, id) {
  const S = g.S, m = MENTORS[id];
  if (M.gone(S, id)) return `"There was somebody who taught it. ${m.name}." ${n.sex === 'f' ? 'She' : 'He'} looks at the lamps for a while. "There is nobody now."`;
  if (S.mentors?.[id]?.heard != null || S.mentors?.[id]?.met != null) return `"${m.name}. You know the name already."\n\n(${M.whereNow(S, id)}.)`;
  return hintLine(g, n, id);
}
const mapOf = (g) => g.city?.region || 'land';
// "Who could teach me something?", asked of anyone: one name a day from each
export function askTeachers(g, n, back) {
  const S = g.S, day = dayOf(S.t);
  if (n.toldMentor === day) return { who: n.name, text: '"That\'s the only name I have for you today. Ask someone else, or ask me tomorrow."', opts: [back] };
  const id = M.hintFrom(S, pc(g), n, mapOf(g), day);
  if (!id) return { who: n.name, text: '"You know everyone I know already."', opts: [back] };
  n.toldMentor = day;
  return { who: n.name, text: hintLine(g, n, id), opts: [back] };
}
// A name let slip while talking of something else, now and then (dialogue.js news and gossip).
export function slip(g, n) {
  if (!OVERHAUL) return '';
  const day = dayOf(g.S.t);
  if (n.toldMentor === day) return '';
  const sign = M.signFrom(g.S, mapOf(g));
  if (sign) { n.toldMentor = day; return '\n\n' + say(sign); }
  if ((hashStr(n.id + 'slip') + day) % 3) return '';
  const id = M.hintFrom(g.S, pc(g), n, mapOf(g), day);
  if (!id) return '';
  n.toldMentor = day;
  return '\n\n' + hintLine(g, n, id);
}
// The first errands a guild or a town sends a newcomer to: nobody starts with a job, so nobody starts lost.
export function firstHints(g, ids) { let k = 0; for (const id of ids) if (M.hear(g.S, id)) k++; return k; }

// ---------------- The conversation ----------------
// id: the class they teach. back: where "Back" goes (someone of the story has a conversation of their own; this is a
// part of it), or null for a mentor of this game's own, whose whole conversation this is. attack: the option to.
export function mentorTalk(g, n, ent, o = {}) {
  const S = g.S, c = pc(g), id = o.id || n.mentor, W = M.words(id, S), r = M.rec(S, id), day = dayOf(S.t), out = [];
  const who = n.name, sub = () => withTrust(S, n, n.title || `Teaches ${A(M.nameOf(id, c))}'s ways`);
  const seen = g.exposed?.() ?? true;
  if (r.met == null) {
    r.met = day;
    if (r.heard == null) r.heard = day;
    const v = M.firstView(id, c, seen);
    if (v.trust) trustUp(g, n, v.trust, v.trust > 0 ? 'Liked the look of you' : 'Did not like the look of you');
    M.newsOfYou(S, c, id); // from here on, they keep an ear out for what you do
    g.journal(`Met ${who}, who teaches ${A(M.nameOf(id, c))}'s ways: ${M.whereNow(S, id)}.`, true);
    if (!o.back) out.push(W.hi?.[0]);
  } else if (r.day !== day) {
    const nw = M.newsOfYou(S, c, id);
    if (nw.trust) trustUp(g, n, nw.trust, nw.trust > 0 ? 'Heard good things of you' : 'Heard bad things of you');
    out.push(...nw.lines);
  }
  const t = M.ties(S, c, id);
  if (t.trust) { trustUp(g, n, t.trust, 'You learned from someone they know'); }
  out.push(...t.lines);
  const st = M.standing(S, c, id), firstToday = r.day !== day;
  r.day = day;
  if (!out.length && !o.back) out.push(st.at === 'refuse' ? W.no : tr(g, n) >= M.FRIEND_AT ? W.hi?.[2] : W.hi?.[1]);
  else if (!out.length) out.push(W.hi?.[1] || W.how);
  const again = () => mentorTalk(g, n, ent, o), backTo = { label: 'Back', fn: again };
  const reply = (text, opts = [backTo]) => ({ who, sub: sub(), text, opts });
  const opts = [];
  // someone you were sent to by another mentor
  const sent = o.back ? null : M.sentTo(S, n.id);
  if (sent) opts.push({ label: sentLabel(S, sent), fn: () => sentReply(g, n, sent, backTo) });
  opts.push(...teachOpts(g, n, ent, id, st, reply, backTo, again));
  if (n.id === BRAIN && !o.back) opts.push({ label: 'Would you come and fight for me?', fn: () => askBrain(g, n, W, o.foe, reply, backTo) });
  if (W.how) opts.push({ label: `What is ${A(M.nameOf(id, c))}?`, fn: () => reply(lines(W.how)) });
  if (!o.back && W.about) opts.push({ label: 'Tell me about yourself.', fn: () => reply(lines(W.about) + `\n\n${who} is usually to be found here ${hoursHome(n)}.`) });
  if (st.at !== 'refuse') opts.push({ label: 'Stay and talk a while.', fn: () => chat(g, n, id, reply, backTo) });
  if (W.story && tr(g, n) >= M.FRIEND_AT) opts.push({ label: r.told ? 'Tell me that story again.' : 'Something is on your mind.', fn: () => { if (!r.told) { r.told = day; trustUp(g, n, 5, 'Listened'); } return reply(lines(W.story)); } });
  if (W.chore && r.chore !== day) opts.push({ label: `${W.chore[0]} (${W.chore[1]} hour${W.chore[1] > 1 ? 's' : ''})`, fn: () => {
    r.chore = day; trustUp(g, n, 5, 'Gave me a hand', 2);
    g.advanceTime(W.chore[1] * HOUR, { sleeping: false });
    return reply(`${W.chore[2].includes('"') ? W.chore[2] : W.chore[2]}`);
  } });
  if (M.canAskToLeave(S, id) && st.at !== 'refuse') opts.push({ label: 'If there is a war, would you leave Re-Estize?', fn: () => {
    if (tr(g, n) < M.FRIEND_AT) return reply(`${lines(W.leave[0])}\n\n(They would do it for a friend: trust ${M.FRIEND_AT}, and you have ${Math.max(0, tr(g, n))}.)`);
    n.leaves = day; trustUp(g, n, 3, 'Asked me to get out while I could', 5);
    g.journal(`${who} will come to E-Rantel if it comes to war.`, true);
    return reply(lines(W.leave[1]));
  } });
  const on = M.onwards(S, c, id).filter((a) => M.peek(S, a)?.heard == null);
  if (on.length && taught(c, M.classOf(id)) && tr(g, n) >= M.TALK_AT) opts.push({ label: 'Where do I go from here?', fn: () => {
    const next = on[0], lv = c.classes?.[id] || 0;
    return reply(`${lv >= 15 ? '"I have nothing left to teach you. ' : '"Finish what I gave you first. After that, '}there are three ways on from here, and I know who walks them."\n\n${hintLine(g, n, next)}`, [...(on.length > 1 ? [{ label: 'And the others?', fn: again }] : []), backTo]);
  } });
  if (!o.back || MENTORS[id].guest) {
    if (S.inv.some((s) => ITEMS[s.id] && ITEMS[s.id].type !== 'quest' && ITEMS[s.id].value > 0)) opts.push({ label: 'I brought you something.', fn: () => gift(g, n, id, reply, backTo) });
  }
  if (!o.back) {
    if (o.attack) opts.push(o.attack); // (a challenge: nobody can attack a mentor)
    opts.push({ label: 'Goodbye', fn: () => null });
  } else opts.push(o.back);
  if (firstToday && out.length === 0) out.push(W.hi?.[1]);
  return { who, sub: sub(), text: lines(...out), opts };
}

// What they teach, and what stands between you and it.
function teachOpts(g, n, ent, id, st, reply, backTo, again) {
  const S = g.S, c = pc(g), W = M.words(id, S), cls = st.step?.cls, name = cls ? M.nameOf(cls, c) : '';
  const T = cls ? TREE_CLASSES[cls].tree : null, test = st.step?.tier === 2 ? W.wake?.test : W.test;
  const wake = st.step?.tier === 2;
  const ask = wake ? `I am ready for what comes after ${M.nameOf(id, c)}.` : `Teach me to be ${A(name)}.`;
  switch (st.at) {
    case 'done': return [];
    case 'refuse': return [{ label: ask, off: true, fn: again }];
    case 'never': return [{ label: ask, fn: () => reply(`${lines(W.no)}\n\n(You pushed ${first(n.name)} too far. They will never teach you.)`) }];
    case 'barred': return [{ label: ask, fn: () => reply(st.kin
      ? (T.side === 'race' && TREE.race[T.root].race !== c.race ? `"No. This is for my own race, and you are not of it. It would not take in you if I tried."` : `"You already walk another way of ours. A race's line is walked once. I would not turn you off it if I could."`)
      : st.own ? `"No. You have a way of your own already, and nobody ever had to show it to you. Mine would only get under its feet."\n\n(You play as ${c.name}: only their own classes are open to you, and none of them needs a mentor.)` : `"No. ${st.why}. Nobody can walk two roads to the end."`) }];
    case 'lack': return [{ label: ask, fn: () => reply(`"Not yet. You have to know the class before it first, all the way through."\n\n(Needs ${st.why}: you have ${st.have || 0}.)`) }];
    case 'wait': return [{ label: 'What comes after this?', fn: () => reply(`"More than you think. But not until what I gave you is part of you. Come back to me then, and we will talk about it."\n\n(Needs ${st.why}: you have ${st.have || 0}.)`) }];
    case 'cold': return [{ label: ask, fn: () => reply(`${lines(W.cold || 'I teach people I know. I do not know you.')}\n\n(${first(n.name)} teaches those they trust: ${M.TALK_AT}, and you have ${Math.max(0, tr(g, n))}. Talk with them, help them, bring them something they like, and let them hear good things of you.)`) }];
    case 'broken': case 'quest': {
      const [spec, title, text, done, extra] = st.quest, q = st.q, nerve = st.at === 'broken';
      const opener = nerve ? (st.i ? 'Is there anything I can do?' : 'What happened to you?') : wake ? ask : `What do you ask of me?${st.of > 1 ? ` (${st.i + 1} of ${st.of})` : ''}`;
      // (someone broken teaches nobody: they say so, and what it would take is theirs to be asked)
      const cannot = nerve && cls ? [{ label: ask, fn: () => reply(`${lines(W.cold)}\n\n(${first(n.name)} will not teach anyone until ${{ f: 'she', m: 'he' }[n.sex] || 'they'} can pick up a sword again. Perhaps you can help.)`) }] : [];
      if (spec === 'choose') return [...cannot, { label: opener, fn: () => reply(lines(text), [...extra.map(([label, ans, tr, karma]) => ({ label, fn: () => {
        if (karma) CH.addKarma(c, karma);
        if (tr) trustUp(g, n, tr, tr > 0 ? 'Gave an answer they liked' : 'Gave an answer they did not like');
        const e = { mentor: id, cls: nerve ? M.classOf(id) : cls, ...(nerve ? { nerve } : {}), id: `mt_${id}_${nerve ? 'n' : st.step.tier}_${st.i}`, kind: 'mentor', target: { do: 'choose' }, title };
        errandDone(g, e, true);
        return reply(lines(ans, done));
      } })), { label: 'Let me think about it.', fn: again }]) }];
      if (!q) return [...cannot, { label: opener, fn: () => reply(lines(text) + `\n\n(${title}: ${specWords(S, spec)})`, [
        { label: 'I will do it.', fn: () => { const nq = M.makeQuest(S, c, id); if (nq) { S.quests.push(nq); g.journal(`${n.name} asks something of you: ${nq.title}.`, true); g.sfx?.('quest'); M.onWhere(S, whereOf(g), 0); } return null; } },
        { label: 'Not now.', fn: again }]) }];
      if (ready(g, q)) return [...cannot, { label: `It is done: ${q.title}`, fn: () => { errandDone(g, q, true); return reply(lines(done || 'Good.'), [{ label: 'Go on', fn: again }]); } }];
      return [...cannot, { label: `About "${q.title}"…`, fn: () => reply(`${lines(text)}\n\n(${progressWords(g, q)})`, [backTo, { label: 'I cannot do this now. (Give the errand up)', fn: () => { S.quests = S.quests.filter((x) => x !== q); g.journal(`Gave up "${q.title}" for now. ${n.name} will ask again.`); return again(); } }]) }];
    }
    case 'test': return [{ label: S.mentors[id].last === 'fail' ? 'I want to try again.' : wake ? 'I am ready for the last test.' : 'I am ready to be tested.', fn: () => reply(lines(test?.[0]) + `\n\n(${testWords(id, st.step.tier)})`, [
      { label: 'Begin.', fn: () => { beginTest(g, n, id, st.step); return null; } }, { label: 'Not yet.', fn: again }]) }];
  }
  return [];
}
const testWords = (id, tier) => ({
  duel: `One-on-one: you against them, alone. Nobody dies in it and nobody is hurt after it. You need not win: hold out ${MARKS[tier].rounds} rounds, or take ${Math.round(MARKS[tier].hurt * 100)}% of their health.`,
  hold: 'Hold the line: let nothing past you until the time is up.', stealth: 'Get there unseen, take what you came for, and get out.', heal: 'Keep them alive until help comes.',
  riddle: 'A riddle of magic. Take your time, or not: some of them move.', rhythm: 'Keep time with them.', marks: 'Shoot what they send up. You hit what you tap, at once.',
  calm: 'Win a wild thing over without hurting it.', read: 'Find out who is lying.', tempt: 'Hard choices. There is no right answer, and they will not tell you what they think of yours until the end.',
  make: 'Make it right, from what you are told and what you see.', command: 'Win a battle without fighting in it.', trade: 'One day, one small purse. Make it a big one.',
}[M.testOf(id, tier)] + (tier === 0 ? ' They go easy on beginners.' : tier === 2 ? ' They hold nothing back this time.' : '') + ' If you fall short you may try again as often as you like.');

// ---- a gift, a while's talk, someone you were sent to
function gift(g, n, id, reply, backTo) {
  const S = g.S, items = S.inv.filter((s) => { const it = ITEMS[s.id]; return it && it.type !== 'quest' && it.value > 0; }).sort((a, b) => ITEMS[a.id].value - ITEMS[b.id].value).slice(0, 14);
  return reply('What will you give?', [...items.map((s) => ({ label: `${ITEMS[s.id].name} (${fmtCoins(ITEMS[s.id].value)})`, fn: () => {
    const w = M.giftWorth(S, id, s.id);
    if (w.again) return reply('"You gave me something today already. I can\'t keep taking. Tomorrow."');
    CH.invRemove(S.inv, s.id, 1);
    trustUp(g, n, w.trust, `Gave me ${ITEMS[s.id].name}`, w.liked ? 6 : 2);
    return reply(`${w.line ? lines(w.line) : '"Thank you. You did not have to."'}\n\n(Trust +${w.trust})`);
  } })), backTo]);
}
function chat(g, n, id, reply, backTo) {
  const S = g.S, r = M.rec(S, id), W = M.words(id, S), L = [W.like?.[1], ...(W.talk || [])].filter(Boolean), k = (r.topic || 0) % L.length, fresh = r.talked !== dayOf(S.t);
  r.topic = k + 1;
  if (fresh) { r.talked = dayOf(S.t); trustUp(g, n, 3, 'Sat and talked'); }
  return reply(`${lines(L[k])}${fresh ? '\n\n(Trust +3)' : ''}`, [...(L.length > 1 ? [{ label: 'Go on.', fn: () => chat(g, n, id, reply, backTo) }] : []), backTo]);
}
const sentLabel = (S, q) => `${MENTORS[q.mentor].name} sent me.`;
export function sentReply(g, n, q, back) {
  q.progress = 1; g.syncQuests?.();
  const text = lines(M.replyOf(q, g.S) || 'So they did. Tell them I said they might have come themselves.');
  moved(g, q);
  return { who: n.name, sub: withTrust(g.S, n, n.title || ''), text, opts: [back] };
}
export const sentOpt = (g, n, back) => { const q = OVERHAUL && M.sentTo(g.S, n.id); return q ? { label: sentLabel(g.S, q), quest: true, fn: () => sentReply(g, n, q, back) } : null; };

// ---------------- Errands ----------------
const count = (g, item) => CH.invCount(g.S.inv, item);
const ready = (g, q) => (q.kind === 'bring' ? count(g, q.target.item) >= q.target.n : q.kind === 'kill' ? q.progress >= q.target.n : M.questDone(g.S, q));
const progressWords = (g, q) => (q.kind === 'bring' ? `${Math.min(count(g, q.target.item), q.target.n)}/${q.target.n} ${ITEMS[q.target.item]?.name}` : q.kind === 'kill' ? `${Math.min(q.progress, q.target.n)}/${q.target.n} slain: ${[...new Set(q.target.monster.map((m) => MONSTERS[m]?.name))].join(', ')}` : M.questText(g.S, q));
function specWords(S, spec) {
  const [k, a, b] = spec.split(':');
  if (k === 'bring') return `bring ${b || 1} ${ITEMS[a]?.name}`;
  if (k === 'kill') return `kill ${b} of these: ${[...new Set(a.split('+').map((m) => MONSTERS[m]?.name))].join(', ')}`;
  return M.questText(S, { mentor: Object.keys(MENTORS)[0], progress: 0, target: ['find', 'follow', 'ask'].includes(k) ? { do: k, at: a, n: +b } : k === 'win' ? { do: k, n: +a, how: b } : k === 'deed' ? { do: k, key: a, n: +b, from: S.player.deeds?.[a] || 0 } : k === 'see' ? { do: k, npc: a, n: 1 } : k === 'pay' ? { do: k, n: +a } : { do: k, at: a, n: 1 } }).toLowerCase().replace(/^0\//, '');
}
export function errandDone(g, q, atSide = false) {
  const S = g.S, c = pc(g), n = M.mentorNpc(S, q.mentor), tier = TREE_CLASSES[q.cls].tree.step === 'wake' ? 2 : TREE_CLASSES[q.cls].tree.step === 'base' ? 0 : 1;
  if (q.kind === 'bring') CH.invRemove(S.inv, q.target.item, q.target.n);
  if (q.target?.do === 'pay') S.coin -= q.target.n;
  const xp = M.errandXP(CH.xpToNext(CH.totalLevel(c) + (c.pendingLevels || 0)), tier);
  const mended = M.questOver(S, q);
  CH.gainXP(c, xp); CH.addDeed(c, 'quests', 1); S.stats.quests = (S.stats.quests || 0) + 1;
  if (n) trustUp(g, n, 6, `Did what I asked: ${q.title}`, 3);
  g.sfx?.('quest');
  g.journal(`Done for ${MENTORS[q.mentor].name}: ${q.title}. +${xp} XP.`, true);
  if (mended) { // (Brain Unglaus: sim/mentorhomes.js)
    g.setFlag?.('brain.mended', 1);
    trustUp(g, n, 15, 'Was there when I could not pick up a sword', 15);
    g.journal(`${n.name} has picked up the sword again. He will teach you now, if you ask him.`, true);
    settle(g);
  }
}
// An errand moved on out in the world: told, and a long errand's next step begun at once.
export function moved(g, q) {
  const S = g.S;
  if (!M.questDone(S, q)) return;
  if (M.flowsOn(S, pc(g), q)) {
    const i = +q.id.split('_').pop(), done = M.questsOf(q.mentor, 2, S)[i][3];
    errandDone(g, q);
    const nq = M.makeQuest(S, pc(g), q.mentor);
    if (nq) { S.quests.push(nq); g.journal(`${done ? done + ' ' : ''}${nq.title}: ${nq.desc}`, true); }
  } else g.journal(`"${q.title}" is done: go back to ${MENTORS[q.mentor].name}.`, true);
}
export const whereOf = (g) => { const p = g.player.body.pos, R = g.city?.region; return { map: R || 'land', x: p.x, z: p.z, marks: R ? g.world.plan.meta[R]?.landmarks : null }; };
// Now and then (Game.update, about once a second): places reached, deeds done.
// Somebody at a place where a mentor wants people asked something: the question, and what this one says to it.
export function askReply(g, n, q, back, before = '') {
  const p = q.progress + 1, text = M.asked(g.S, q, n);
  g.sfx?.('pickup'); moved(g, q);
  return { who: n.name, sub: `${q.title} · ${Math.min(p, q.target.n)} of ${q.target.n}`, text: before + text, opts: [back] };
}
export function askOpt(g, n, back) { const q = OVERHAUL && M.toAsk(g.S, n, whereOf(g)); return q ? { label: M.replyOf(q, g.S)[0], quest: true, fn: () => askReply(g, n, q, back) } : null; }
// Someone who runs from the sight of you (sim/monsterview.js) can be asked all the same.
export function askScared(g, n) {
  const q = OVERHAUL && n && M.toAsk(g.S, n, whereOf(g)); if (!q) return false;
  g.ui.openDialogue(askReply(g, n, q, { label: 'Let them go', fn: () => null }, `${n.name} has nowhere to run to. You only ask, and stand a long way off.\n\n`));
  return true;
}
export function tick(g, dt) {
  const S = g.S;
  if (!OVERHAUL) return;
  settle(g);
  if (S.mentorDay !== dayOf(S.t)) { S.mentorDay = dayOf(S.t); newDay(g); }
  if (!S.mentors || g.tomb) return;
  if (!broken(S) && S.quests?.some((q) => q.nerve)) S.quests = S.quests.filter((q) => !q.nerve); // (he is over it, with you or without)
  for (const q of M.renew(S)) g.journal(`${MENTORS[q.mentor].name} asks something else of you now. ${q.title}: ${q.desc}`, true);
  for (const q of M.onWhere(S, whereOf(g))) moved(g, q);
  for (const q of S.quests || []) if (q.mentor && q.kind === 'mentor' && q.target.do === 'deed' && !q.said && M.questDone(S, q)) { q.said = 1; moved(g, q); }
}
// What a new day brings of those who teach: who is lost, and what the world has lost with them; who got out in time; and
// what cannot be done for them any more.
export function newDay(g) {
  const S = g.S, c = pc(g), N = M.newDay(S), ways = (id) => `${A(M.nameOf(id, c))}'s ways`;
  for (const id of N.came) { const m = MENTORS[id]; g.journal(`${m.name} has got out of Re-Estize before the roads closed, and is in E-Rantel: ${M.whereNow(S, id)}.`, true); }
  const heard = (x) => x.known || !!MENTORS[x.id].npc; // (everyone has heard of the ones the story is about)
  for (const { id, why, only } of N.lost.filter(heard)) {
    const had = taught(c, M.classOf(id));
    g.journal(`${why}. ${!only ? `There is still somebody else who teaches ${ways(id)}.` : had ? `What they taught you of ${ways(id)} is yours to keep, and nobody else in this world can learn it now.` : `Nobody is left who can teach ${ways(id)}: they are lost to this world.`}`, true);
  }
  // those you never heard of: what went with them, all in one breath
  const rest = N.lost.filter((x) => !heard(x) && x.only && !taught(c, M.classOf(x.id))).map((x) => M.nameOf(x.id, c));
  if (rest.length) g.journal(`With Re-Estize went people whose names you never heard, and what they could have taught you: the ways of the ${rest.join(', the ')}.`, true);
  for (const q of N.cut) g.journal(`"${q.title}" cannot be done any more. Go back to ${MENTORS[q.mentor].name}.`, true);
  if (N.lost.length || N.cut.length || N.came.length) g.syncQuests?.();
}
// Brain, Sebas, Remedios and Neia, where the story has them today (sim/mentorhomes.js). roster: as a city was entered.
export function settle(g, roster = null) {
  if (!OVERHAUL || !g.S?.npcs) return;
  if (settleMovers(g.S, roster).length && g.entities) g.entities.syncT = 0;
}
// "About what you could teach me", asked of Sebas on the Ninth Floor (game/ninth.js), where people are not S.npcs.
export function inTomb(g, again) {
  const S = g.S, id = 'ra_dragon_fist';
  if (!OVERHAUL) return null;
  settle(g);
  const n = S.npcs.sebas;
  if (!n || M.homeOf(S, id).key !== 'tomb') return null;
  const back = { label: 'Back', fn: () => { setTimeout(again, 0); return null; } };
  return { label: 'About what you could teach me…', fn: () => g.ui.openDialogue(mentorTalk(g, n, null, { id, back })) };
}
// After a fight you won (Game.endBattle).
export function won(g, battle) {
  const S = g.S;
  if (!OVERHAUL || !S.quests?.some((q) => q.mentor)) return;
  const me = battle.units.find((u) => u.kind === 'char' && u.ref?.isPlayer), foes = battle.units.filter((u) => u.side === 'enemy'), ours = battle.units.filter((u) => u.side === 'ally' && !u.summoned);
  if (!me) return;
  const tag = (t) => foes.filter((u) => MONSTERS[u.mid]?.tags?.includes(t)).length;
  const b = { allies: ours.length, fell: ours.filter((u) => !u.alive).length, foes: foes.length, top: Math.max(...foes.map((u) => u.lvl || 1)), lvl: CH.totalLevel(pc(g)), hp: Math.max(0, me.hp) / me.maxHp, rounds: battle.round || 1, hour: hourOf(S.t), spells: me.deeds?.spells || 0, arena: battle.meta?.arena, undead: tag('undead'), beasts: tag('beast') };
  for (const q of M.onWin(S, b)) { if (M.questDone(S, q)) moved(g, q); else g.journal(`${q.title}: ${M.questText(S, q)}.`); }
}

// ---------------- The test ----------------
export function beginTest(g, n, id, step) {
  g.ui.close?.(true); g.endTalk(); if (g.mode === 'dialogue') g.mode = 'explore';
  const test = M.testOf(id, step.tier);
  if (test === 'duel') return duel(g, n, id, step);
  return g.ui.openMentorTest({ id, test, tier: step.tier, cls: step.cls, npc: n, words: M.words(id, g.S), rec: M.rec(g.S, id), done: (res) => tested(g, n, id, step, res) });
}
// How it went, said by them. res: { pass, how } (how: a few words on the score)
export function tested(g, n, id, step, res) {
  const S = g.S, c = pc(g), W = M.words(id, S), T = step.tier === 2 ? W.wake?.test : W.test, day = dayOf(S.t);
  const first = M.rec(S, id).tried !== day; // (trying pays trust once a day)
  const R = M.sat(S, id, res.pass, res.how); if (res.asked?.length) R.asked = [...new Set([...(R.asked || []), ...res.asked])].slice(-24); // (not the same riddles twice running)
  const node = { who: n.name, sub: '', text: '', opts: [] };
  if (res.pass) {
    teach(c, step.cls); M.learned(S, step.cls);
    const xp = M.errandXP(CH.xpToNext(CH.totalLevel(c) + (c.pendingLevels || 0)), step.tier);
    CH.gainXP(c, xp);
    trustUp(g, n, 10, step.tier === 2 ? 'Passed the last test' : 'Passed my test', 6);
    const nm = M.nameOf(step.cls, c);
    g.sfx?.('levelup');
    g.journal(`${n.name} has taught you: ${nm}. You can put levels into it now. +${xp} XP.`, true);
    node.text = `${lines(T?.[1], step.tier === 2 ? W.wake?.taught : W.taught)}\n\n(You can now take levels as ${A(nm)}.)`;
    if (c.pendingLevels > 0) node.opts.push({ label: `Take a level now (${c.pendingLevels} to choose)`, fn: () => { g.ui.openMenu('char'); return null; } });
    node.opts.push({ label: 'Thank you.', fn: () => null });
    g.refreshPlayerModel?.();
  } else {
    if (first) trustUp(g, n, 1, 'Tried my test');
    node.text = `${lines(T?.[2])}\n\n(${res.how ? res.how + ' ' : ''}You can try again now, or whenever you like.)`;
    node.opts.push({ label: 'Again, please.', fn: () => { beginTest(g, n, id, step); return null; } });
    node.opts.push({ label: 'I will be back.', fn: () => null });
  }
  node.sub = withTrust(S, n, n.title || '');
  g.autosave?.('mentor', true);
  setTimeout(() => { if (g.mode === 'explore' || g.mode === 'dialogue' || g.mode === 'menu') g.ui.openDialogue(node); }, 0);
  return node;
}
// ---- the duel: the mentor at your level, with the class's own skills
// (win, or do one of the two: take this much of their health, or be on your feet for this many rounds. The last test's
// mentor has their awakening and you have not yet: that is what makes it the hardest, so they are two levels below you and the marks are near. On Auto,
// with plain gear, about nine in ten get through.)
export const MARKS = [{ hurt: 0.3, rounds: 5, lvl: -2 }, { hurt: 0.55, rounds: 8, lvl: 0 }, { hurt: 0.5, rounds: 8, lvl: -2 }];
// n: the person themselves, where the story has them (their sex).
export function duelist(id, tier, lvl, n = null) {
  const m = MENTORS[id], n0 = m.npc, T = TREE_CLASSES[M.classOf(id)].tree, race = m.race || (n0 === 'zenberu' ? 'human' : T.side === 'race' ? TREE.race[T.root].race : 'human'), sex = m.sex || n?.sex || (n0 === 'gagaran' || n0 === 'remedios' ? 'f' : 'm');
  const c = CH.newCharacter({ id: 'mentor_' + id, name: m.name, race, sex, look: { seed: 'm_' + id, ...(m.look || {}), ...(m.look ? { own: true } : {}) }, attrs: { str: 13, dex: 13, con: 13, int: 13, wis: 13, cha: 13 }, rollSeed: CH.seedOf(id) });
  const own = T.side === 'race' ? [T.root, M.classOf(id)] : T.step === 'base' ? [id] : [T.root, M.classOf(id)], rb = raceBase(race);
  const order = [...own, ...(tier === 2 && M.wakeOf(id) ? [M.wakeOf(id)] : []), ...(T.side === 'race' ? ['jb_warrior'] : rb ? [rb] : []), 'jb_warrior', 'jb_knight', 'jb_swordsman', 'jb_lancer', 'jb_martial'];
  const want = Math.max([2, 16, 25][tier], lvl + MARKS[tier].lvl);
  let left = Math.min(CH.MAX_LEVEL, want), k = 0;
  for (const cls of order) { if (!TREE_CLASSES[cls]) continue; teach(c, cls); for (let i = c.classes[cls] || 0; i < TREE_CLASSES[cls].max && left > 0; i++, left--) { c.pendingLevels++; if (!CH.addClassLevel(c, cls, false, (s, from) => from[(k++ + hashStr(id)) % from.length])) { c.pendingLevels--; break; } } }
  const g = growthOf(TREE_CLASSES[M.classOf(id)], c), top = Object.entries(g).sort((a, b) => b[1] - a[1]).map(([a]) => a);
  for (let i = 0; i < 400 && (c.attrPoints || 0) > 0; i++) CH.spendAttr(c, top[i % 3 === 2 ? 1 : 0]);
  dress(c, id, CH.totalLevel(c));
  CH.restore(c);
  c.tactic = 'balanced';
  return c;
}
// Gear of their level: the best plain weapon of a kind the class fights with, and armour it is trained in.
function dress(c, id, lvl) {
  const T = TREE_CLASSES[M.classOf(id)], kinds = (T.weapons?.length ? T.weapons : TREE_CLASSES[T.tree.root]?.weapons) || [];
  const plain = (it) => !it.legendary && !it.world && !it.unique && !it.canon && !it.only && !it.guild && !it.id.includes('+') && !['legend', 'divine', 'world'].includes(it.rarity) && (it.lvl || 1) <= lvl;
  const best = (f) => Object.values(ITEMS).filter((it) => plain(it) && f(it)).sort((a, b) => (b.lvl || 1) - (a.lvl || 1) || b.value - a.value)[0]?.id;
  // (the kind they are always seen with, if the class fights with it; a second one, if they carry two and know how)
  const L = MENTORS[id].look || {}, arm = (k, vis) => (k === 'shield' ? null : best((it) => it.type === 'weapon' && it.kind === k && (!vis || it.vis?.weapon === vis)));
  const kind = kinds.find((k) => L.weapon && arm(k, L.weapon)) || kinds.find((k) => arm(k));
  if (kind) c.equip.main = (L.weapon && arm(kind, L.weapon)) || arm(kind);
  const second = L.offWeapon && kinds.map((k) => arm(k, L.offWeapon)).find((w) => w && !CH.offHandProblem(c, w));
  if (second) c.equip.off = second;
  const wc = { heavy: ['heavy', 'medium'], medium: ['medium', 'light'], light: ['light'], cloth: ['cloth', 'light'] }[treeArmor(c)] || ['light'];
  for (const w of wc) { const b = best((it) => it.type === 'armor' && it.slot === 'body' && it.wc === w && !it.dress); if (b) { c.equip.body = b; break; } }
  if (T.tree.root === 'jb_knight' && kind && !ITEMS[c.equip.main].weapon?.two) c.equip.off = lvl >= 6 ? 'kite_shield' : 'buckler';
  if (c.equip.off && !ITEMS[c.equip.off]) c.equip.off = null;
}
// The roof over a mentor's own ground (world/grounds.js: a workshop, a stage, an observatory) is lifted off for a fight
// there, from over head height, as a house's is, so that both of you are seen. null: you are somewhere else.
export function roofOver(g, id) {
  const G = g.world?.plan?.meta?.grounds?.[id], p = g.player?.body?.pos; if (!G || !p || g.tomb) return null;
  const r = G.h + 1; if (Math.abs(p.x - G.x) > r + 4 || Math.abs(p.z - G.z) > r + 4) return null;
  return { open: true, box: { x0: G.x - r, z0: G.z - r, x1: G.x + r + 1, z1: G.z + r + 1 }, y: Math.floor(p.y) + 2.9 };
}
// Where a mentor stands as your test begins: four paces off if there is room, on about your level, with nothing between
// you, and on the far side of you from the camera (at), so that nothing on the screen covers them. null if you are
// hemmed in: the battle finds them a place.
export function faceOff(grid, a, at = null) {
  const { w, h, blocked, height } = grid, H = (x, z) => height?.[z * w + x] || 0, y = H(a.x, a.z), dir = at && Math.hypot(at.x - a.x, at.z - a.z) > 0.5 ? Math.atan2(at.x - a.x, at.z - a.z) : null;
  let best = null, bs = Infinity;
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    const d = Math.hypot(x - a.x, z - a.z); if (d < 2 || d > 5.5 || blocked[z * w + x] || Math.abs(H(x, z) - y) > 1) continue;
    let ok = true; const N = Math.ceil(d * 3); for (let k = 1; k < N && ok; k++) { const i = Math.round(a.z + (z - a.z) * k / N) * w + Math.round(a.x + (x - a.x) * k / N); if (blocked[i]) ok = false; }
    if (!ok) continue;
    const turn = dir == null ? 0 : Math.abs(Math.atan2(Math.sin(Math.atan2(x - a.x, z - a.z) - dir), Math.cos(Math.atan2(x - a.x, z - a.z) - dir))), s = Math.abs(d - 4) + turn * 0.8;
    if (s < bs) { bs = s; best = { x, z }; }
  }
  return best;
}
function duel(g, n, id, step) {
  const S = g.S, me = pc(g), c = duelist(id, step.tier, CH.totalLevel(me), n), mark = MARKS[step.tier], was = { hp: me.hp, mp: me.mp, sp: me.sp };
  if (n.preset) c.preset = n.preset;
  const foe = unitFromChar(c, 'enemy', { uid: 'mentor' });
  foe.name = n.name;
  g.startBattle({ enemies: [foe], title: step.tier === 2 ? `${n.name}: the last test` : `${n.name}'s test`, solo: true, canFlee: false, roof: roofOver(g, id),
    facing: (grid, a) => { const y = g.camera?.yaw || 0; return faceOff(grid, a, { x: a.x - Math.sin(y) * 4, z: a.z - Math.cos(y) * 4 }); },
    meta: { duel: true, spar: true, solo: true, lethal: false, mentor: id, unhurt: true, yieldText: `${n.name} stops short of the blow that would have ended it, and steps back.` },
    onEnd: (res, b) => {
      for (const k of ['hp', 'mp', 'sp']) me[k] = Math.max(me[k], was[k]); // (they see to you: you are as you were before it, and can go again)
      const f = b?.units?.find((u) => u.uid === 'mentor') || foe, hurt = 1 - Math.max(0, f.hp) / f.maxHp, rounds = b?.round || res?.round || 0;
      const pass = res?.state === 'victory' || hurt >= mark.hurt || rounds >= mark.rounds;
      tested(g, n, id, step, { pass, how: res?.state === 'victory' ? 'You won the bout.' : `You held out ${rounds} round${rounds === 1 ? '' : 's'} and took ${Math.round(hurt * 100)}% of their health; the mark is ${mark.rounds} rounds, or ${Math.round(mark.hurt * 100)}%.` });
    } });
}

// ---------------- A challenge (the owner: "mentors cant be attacked and killed, but they can be challenged") ----------------
// Like attacking anyone, but nobody dies of it: a fight in earnest, your companions with you, at their own level. Lose,
// and you are carried off hurt; win or lose, it costs their trust, and enough of it lost costs you their teaching for
// good (sim/mentors.js sour). In a place with a watch it is a crime like any other (rpg/law.js).
// A mentor of this game's own fights with the class they teach; someone of the story, as they always do (npcEnemy).
export function standIn(n) {
  const u = unitFromChar(duelist(n.mentor, 1, n.lvl || 30, n), 'enemy', { uid: 'mentor' });
  u.name = n.name; u.npcRec = n; u.npcId = n.id;
  return u;
}
export const challengeWords = (g, n) => {
  if (n.id === BRAIN) return `Challenge ${n.name} to a fight? Nobody will die of it, but if you lose you will be badly hurt. He has been waiting for somebody who can beat him: it costs you none of his trust, and if you win he will ask to follow you.`;
  const S = g.S, left = (teaches(n) || []).filter((id) => M.stepOf(pc(g), id) && M.peek(S, id)?.never == null);
  return `Challenge ${n.name} to a fight? Nobody will die of it, but if you lose you will be badly hurt.${left.length ? ` They did not ask for this: it will cost you their trust (${M.CHALLENGE}, and you have ${tr(g, n)}). At ${M.NEVER_AT} they will never teach you.` : ''}`;
};
// o.theirs: they came at you (a thief caught, a monster stood up to): no crime of yours, and no trust lost by it.
export function challenge(g, n, foe, o = {}) {
  const S = g.S, at = g.city ? g.city.region : g.placeAt?.();
  g.endTalk();
  for (const id of teaches(n) || []) M.rec(S, id).fought = dayOf(S.t);
  if (!o.theirs && n.id !== BRAIN && lawful(at)) g.crime('brawl', at, null, `started a fight with ${n.name}`, 60, { loud: true, except: n.id });
  foe.noLoot = true;
  g.startBattle({ enemies: [foe], title: `${n.name}, challenged`, canFlee: true, roof: (teaches(n) || []).map((id) => roofOver(g, id)).find(Boolean),
    meta: { duel: true, lethal: false, challenge: n.id, yieldText: `You go down, and stay down. ${n.name} lowers ${{ f: 'her', m: 'his' }[n.sex] || 'their'} hands and leaves you there to be found. You are badly hurt.` },
    onEnd: (res) => (o.theirs ? null : challenged(g, n, res)) });
}
const AFTER = {
  victory: ['gets up slowly, and does not take the hand you hold out.', '"You are strong. I knew that before you started. What was it for?"'],
  defeat: ['looks down at you for a while.', '"I hope that was what you came for. Do not do it again."'],
  fled: ['watches you go.', '"And do not come back until you know what you want!"'],
};
export function challenged(g, n, res) {
  const S = g.S, how = res?.state === 'victory' ? 'victory' : res?.state === 'fled' ? 'fled' : 'defeat', [does, says] = AFTER[how];
  if (n.id === BRAIN) return brainFought(g, n, how);
  trustUp(g, n, M.CHALLENGE, 'Picked a fight with me', -10);
  for (const id of teaches(n) || []) { const o = M.mentorNpc(S, id); if (o && o !== n) trustUp(g, o, M.CHALLENGE, `Picked a fight with ${n.name}`, -10); }
  const never = soured(g, [n]);
  const node = { who: n.name, sub: withTrust(S, n, n.title || ''), text: `${n.name} ${does}\n\n${never ? lines(M.words(never, S).no) + `\n\n(${first(n.name)} will never teach you now.)` : says + `\n\n(Trust ${M.CHALLENGE})`}`, opts: [{ label: 'Go', fn: () => null }] };
  g.autosave?.('mentor', true);
  setTimeout(() => { if (g.mode === 'explore') g.ui.openDialogue(node); }, 0);
  return node;
}
// ---------------- Brain Unglaus, who can be won over ----------------
// He teaches, and he is one of the story's recruits (data/story_recruits.js) as well: whoever beats him, down in the
// cave or here where he teaches, he asks to follow (game/scenes.js yield_brain). A fight is what he wants, so it costs
// none of his trust and is no crime. Once beaten, or helped to pick up his sword again, he comes whenever you ask.
export const brainWilling = (S) => !broken(S) && !!(S.flags?.['brain.beaten'] || S.flags?.['brain.mended']);
// Whom he can join: a guild or a lair of your own, or (through its leader) the lair you serve in.
export const canTakeIn = (S) => !!S.guild || LR.holds(S) || S.coopMember?.kind === 'lair';
export const NEED_HOME = '(He can only join a guild or a lair of your own, and you have neither yet. Found a guild on the Guild page of the menu, or take a lair, and then ask him.)';
// (foe: () => him as he fights, game/dialogue.js npcEnemy)
function askBrain(g, n, W, foe, reply, backTo) {
  const S = g.S, home = canTakeIn(S);
  if (broken(S)) return reply(`${lines(W.join[0])}\n\n(He will not leave this house until he can draw his sword again. You can help him with that: ask him what happened to him, and whether there is anything you can do.)`);
  if (brainWilling(S)) {
    if (!home) return reply(`${lines(W.join[1])}\n\n${NEED_HOME}`);
    g.scenes.yielded(['brain'], null, { asked: true });
    return null;
  }
  const u = foe(), th = g.threat([u]), sore = M.challengedToday(S, n);
  return reply(`${lines(W.join[0])}\n\n(Beat him and he will join you. ${sore ? 'You have fought him today already: come back tomorrow. ' : ''}Nobody dies of it, and it costs you none of his trust, but if you lose you will be badly hurt.)${home ? '' : `\n\n${NEED_HOME.replace('and then ask him', 'and then ask him: once you have beaten him, he will remember it')}`}`, [
    { label: sore ? 'Fight him (not again today)' : 'Then draw. Let us find out.', attack: true, threat: th, off: sore, fn: () => { challenge(g, n, u); return null; } }, backTo]);
}
function brainFought(g, n, how) {
  const S = g.S, W = M.words('ja_samurai', S);
  if (how === 'victory') g.setFlag('brain.beaten', S.t);
  g.autosave?.('mentor', true);
  if (how === 'victory') { g.scenes.yielded(['brain'], null, { bout: true }); return null; }
  const node = { who: n.name, sub: withTrust(S, n, n.title || ''), text: how === 'fled' ? `${n.name} watches you go, and does not come after you.\n\n${lines(W.join[3])}` : `${n.name} sheathes the sword, and squats down beside you until you can sit up.\n\n${lines(W.join[3])}`, opts: [{ label: 'Go', fn: () => null }] };
  setTimeout(() => { if (g.mode === 'explore') g.ui.openDialogue(node); }, 0);
  return node;
}
// Those you have wronged (Game.crime, a challenge): any who teach, and have had enough of you, say so for good.
export function soured(g, folk) {
  if (!OVERHAUL) return null;
  let first1 = null;
  for (const n of new Set(folk.filter(Boolean))) for (const id of M.sour(g.S, n)) {
    first1 ||= id;
    g.journal(`${n.name} has had enough of you, and will never teach you ${A(M.nameOf(id, pc(g)))}'s ways.`, true);
    g.syncQuests?.();
  }
  return first1;
}

// ---------------- Quick lessons, off the request board (an online world: sim/mentors.js quickOffers) ----------------
const meIn = (g) => (g.S.coop && g.coop?.online ? g.coop.meKey : null);
export const quickOffers = (g) => (OVERHAUL && meIn(g) ? M.quickOffers(g.S, pc(g), meIn(g)) : []);
// Bought: taught at once. Returns why not, or what to show.
export function quickLearn(g, id) {
  const S = g.S, c = pc(g), o = quickOffers(g).find((x) => x.id === id);
  if (!o) return { err: 'That lesson is not on offer any more.' };
  if (!o.ok) return { err: o.why };
  S.coin -= o.price;
  teach(c, o.cls); M.learned(S, o.cls);
  const r = M.rec(S, id), nm = M.nameOf(o.cls, c), n = M.mentorNpc(S, id), day = dayOf(S.t);
  r.heard ??= day; r.gave ??= day; (r.quick ||= []).push(o.cls);
  g.sfx?.('levelup');
  g.journal(`A quick lesson from ${n.name}, for ${fmtCoins(o.price)}: ${nm}. You can put levels into it now.`, true);
  g.refreshPlayerModel?.(); g.syncQuests?.(); g.autosave?.('mentor', true);
  const opts = [];
  if (c.pendingLevels > 0) opts.push({ label: `Take a level now (${c.pendingLevels} to choose)`, fn: () => { g.ui.openMenu('char'); return null; } });
  opts.push({ label: 'Thank you.', fn: () => null });
  return { node: { who: n.name, sub: n.title || '', text: `${lines(M.words(id).quick?.[o.tier - 1])}\n\n(You can now take levels as ${A(nm)}.)`, opts } };
}

// ---------------- The list of everyone you have heard of (the journal) ----------------
// Someone of the story who teaches where they live and work, with no ground of their own: the door to look behind, or
// the village, on the map you are on.
function livesAt(g, id) {
  const S = g.S, m = MENTORS[id], n = m.guest ? null : M.mentorNpc(S, id), here = g.city?.region || 'land';
  if (!n || n.away || n.inParty || n.guildNPC || (n.city || 'land') !== here || (M.homeOf(S, id).map || m.map) !== here) return null;
  if (n.workAt) return [n.workAt.x, n.workAt.z];
  const B = g.world?.plan?.buildings || {}, b = B[workOf(n).split(':')[0]] || B[n.home], P = here === 'land' && PLACES[n.place];
  return b?.center ? [b.center.x, b.center.z] : P ? [P.x, P.z] : null;
}
export function roll(g) {
  const S = g.S, c = pc(g);
  return M.known(S).map((id) => {
    const by = M.heldBy(S, id, meIn(g));
    const m = MENTORS[id], n = M.mentorNpc(S, id), r = M.peek(S, id), st = r.met != null ? M.standing(S, c, id) : null;
    // (a guest: where they are now, while they walk the roads alone)
    const p = m.guest ? (n?.route && !n.inParty && !n.guildNPC ? [n.route.x, n.route.z] : null) : M.spotOf(S, id) || livesAt(g, id);
    const H = M.homeOf(S, id), where = !m.guest ? H.where : by ? `with ${g.coop.nameOf(by)}` : n?.inParty ? 'travelling with you' : n?.guildNPC ? `living at your ${n.lairNPC ? 'lair' : 'guild'}` : m.where;
    const next = M.gone(S, id) ? 'lost' : by && st?.at !== 'done' ? 'Sells a quick lesson on the Adventurers\' Guild\'s request board in E-Rantel' : !st ? 'Not met yet' : {
      never: 'Will never teach you: you pushed them too far', refuse: 'Will not have you near them', barred: st.why, lack: `Needs ${st.why} (you have ${st.have})`, wait: `Teaches the awakening once you have ${st.why} (you have ${st.have})`, cold: `Wants to trust you first: ${Math.max(0, tr(g, n))} of ${M.TALK_AT}`,
      quest: st.q ? `${st.q.title}: ${progressWords(g, st.q)}` : `Has something to ask of you (${st.i + 1} of ${st.of})`, broken: st.q ? `${st.q.title}: ${progressWords(g, st.q)}` : 'Is in no state to teach anyone', test: 'Ready to test you', done: M.learnedFrom(S, c, id) ? 'Has taught you everything' : 'You know what they teach',
    }[st.at];
    return { id, name: m.name, cls: M.nameOf(id, c), where, map: H.map || m.map, npc: n, hours: n?.sched === 'mentor' && !n.away ? hoursHome(n) : null, trust: st ? tr(g, n) : null, next, taught: taught(c, M.classOf(id)), wake: M.wakeOf(id) ? taught(c, M.wakeOf(id)) : null, at: st?.at || 'heard', x: p?.[0], z: p?.[1], lost: M.lostWhy(S, id) || (M.gone(S, id) && H.lost ? { why: H.lost } : null) };
  });
}

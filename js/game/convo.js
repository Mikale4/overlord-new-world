// Longer conversations with the story's people (data/convos.js). Each character has topics; a topic opens a small tree
// of back-and-forth, several exchanges deep, where what you say changes how they feel about you, opens other topics,
// and is remembered: what they told you once, they do not need to tell you again, and what you said to them stays said.
//
// Kept per person on their record (n.talk), so it survives a save and goes with them into your guild:
//   seen:   nodes of theirs you have heard
//   said:   options you chose whose effects have been applied (each applies once, ever)
//   open:   topics opened by something said earlier (a topic with `locked` needs this)
//   checks: the outcome of each persuasion or insight check you tried: tried once, it stays as it fell
// An option with `scene` opens something done together there and then (game/scenes.js talkWhy / startTalk).
import { CONVOS } from '../data/convos.js';
import { remember, attitude, withTrust } from '../sim/npcs.js';
import { dayOf } from '../sim/time.js';
import { RACES } from '../data/races.js';
import { CLASSES } from '../data/classes.js';
import * as CH from '../rpg/character.js';
import * as NZ from '../rpg/nazarick.js';
import { clamp } from '../core/math.js';

export const memo = (n) => {
  const t = (n.talk ||= {});
  t.seen ||= []; t.said ||= []; t.open ||= []; t.checks ||= {};
  return t;
};

// What a condition can look at: c.f('flag'), c.arc('arc id'), c.aff, c.party, c.guild, c.monster, c.servant ...
export function ctxOf(g, n) {
  const S = g.S, flags = S.flags || {}, done = S.arcsDone || {}, race = RACES[S.player.race] || {}, t = memo(n);
  const npc = (id) => S.npcs?.[id];
  return {
    S, n, g, flags,
    f: (k) => !!flags[k],
    arc: (id) => done[id] != null,
    aff: n.aff || 0, att: attitude(n),
    party: !!n.inParty, guild: !!n.guildNPC || !!S.companions?.[n.id],
    myGuild: !!S.guild,
    monster: CH.acceptanceOf(S.player) === 'hostile', undead: !!race.undead, race: S.player.race, raceName: race.name || 'person',
    servant: NZ.naz(S).stance === 'servant', enemyOfTomb: ['enemy', 'hunted'].includes(NZ.naz(S).stance),
    name: S.player.name, sex: S.player.sex,
    lvl: CH.totalLevel(S.player),
    caster: Object.keys(S.player.classes || {}).some((k) => CLASSES[k]?.caster),
    rank: S.rank || 'copper',
    day: dayOf(S.t || 0),
    city: n.city || null,
    alive: (id) => !!npc(id)?.alive,
    joined: (id) => !!S.companions?.[id] || !!npc(id)?.guildNPC,
    heard: (key) => t.seen.includes(key),
    said: (key) => t.said.includes(key),
    other: (id) => memo(npc(id) || {}),
  };
}

const textOf = (x, c) => (typeof x === 'function' ? x(c) : x);
const showOk = (o, c) => !o.when || o.when(c);

// A topic is open: its condition holds, and anything it needs has been said or reached.
function topicState(T, c, t) {
  if (T.guild && !c.guild) return null; // the story's people who are only to be talked with once they are yours
  if (T.when && !T.when(c)) return null;
  if (T.locked && !t.open.includes(T.id)) return null;
  if (T.need) {
    const why = T.need(c); // a reason it is not yet open, shown greyed out
    if (why) return { off: true, why };
  }
  return { off: false, fresh: !t.seen.includes(T.to) };
}

export function topicsFor(g, n) {
  const C = CONVOS[n.id];
  if (!C || !n.alive) return [];
  const c = ctxOf(g, n), t = memo(n);
  const out = [];
  for (const T of C.topics) {
    const st = topicState(T, c, t);
    if (st) out.push({ ...T, ...st });
  }
  return out;
}
export const hasTalk = (g, n) => topicsFor(g, n).some((T) => !T.off);
export const freshCount = (g, n) => topicsFor(g, n).filter((T) => !T.off && T.fresh).length;

// Someone of the story with no record among the world's people (the Tomb's Guardians and its butler, the princess at
// court): a small record of their own, kept in the save, so what was said stays said and how they feel about you
// stays as it is. With a record among the world's people (Ainz has one), that is the one used.
export function talkRec(S, id, name, title) {
  if (S.npcs?.[id]?.alive) return S.npcs[id];
  const R = (S.talkRecs ||= {}), n = (R[id] ||= { id, name, alive: true, aff: 0, trust: 0, fear: 0, mem: [] });
  n.name = name;
  if (title) n.title = title;
  return n;
}
// A conversation shown through a say(title, text, opts) window (inside the Tomb, at court, in Feo Berkana) instead of
// the dialogue screen: each option's answer is shown next, and an option that answers nothing has shown its own.
export function sayConvo(say, node) {
  if (!node) return;
  say(node.who, node.text, (node.opts || []).map((o) => ({ label: o.label, off: o.off, ...(o.fight ? { fight: true, threat: o.threat } : {}), fn: () => sayConvo(say, o.fn()) })));
}
// "Let's talk." for such a window, or null while they have nothing to talk about. back: how to leave the topics.
export function talkOption(g, n, say, back) {
  if (!hasTalk(g, n)) return null;
  const fresh = freshCount(g, n);
  return { label: `"Let's talk."${fresh ? ` (${fresh} new)` : ''}`, fn: () => sayConvo(say, topicMenu(g, n, back)) };
}

// The topic list. back: the option that leaves the conversation (to the person's menu).
export function topicMenu(g, n, back, line) {
  const C = CONVOS[n.id], list = topicsFor(g, n);
  const opts = list.map((T) => ({
    label: `${T.label}${T.off ? ` (${T.why})` : T.fresh ? ' (new)' : ''}`,
    off: T.off,
    fn: () => (T.off ? topicMenu(g, n, back, T.why) : nodeOf(g, n, T.to, back)),
  }));
  opts.push(back);
  const c = ctxOf(g, n);
  return { who: n.name, sub: withTrust(g.S, n, C.sub ? textOf(C.sub, c) : (n.title || '')), text: line || textOf(C.open || '"What is it?"', c), opts };
}

// A check: tried once and remembered. The chance follows the attribute and skill as the rest of the game's talk does.
const skillOf = (k) => (k.skill === undefined ? 'persuasion' : k.skill); // null: a check of the attribute alone
export function checkChance(g, n, k) {
  const P = g.S.player, A = CH.effAttrs(P);
  const sk = skillOf(k);
  return clamp((k.base ?? 0.4) + ((A[k.attr || 'cha'] || 10) - 10) * 0.035 + (sk ? (P.skills?.[sk] || 0) / 220 : 0) + (n.aff || 0) / 300, 0.05, 0.95);
}

function apply(g, n, o, key, c) {
  const t = memo(n), S = g.S;
  if (t.said.includes(key)) return;
  t.said.push(key);
  if (o.aff || o.trust || o.fear || o.mem) remember(n, dayOf(S.t || 0), o.mem || (o.aff > 0 ? 'Talked with me, and I liked what they said' : o.aff < 0 ? 'Said something I did not like' : 'We talked'), { aff: o.aff || 0, trust: o.trust || 0, fear: o.fear || 0 });
  if (o.karma) CH.addKarma(S.player, o.karma);
  if (o.flag) g.setFlag ? g.setFlag(o.flag, 1) : (S.flags[o.flag] = 1);
  for (const id of [].concat(o.open || [])) {
    const [who, topic] = id.includes(':') ? id.split(':') : [n.id, id];
    const m = who === n.id ? t : memo(S.npcs[who] || {});
    if (!m.open.includes(topic)) m.open.push(topic);
  }
  if (o.journal) g.journal?.(textOf(o.journal, c));
  if (o.skill) CH.raiseSkill(S.player, o.skill, 1);
  o.do?.(c);
}

export function nodeOf(g, n, id, back) {
  const C = CONVOS[n.id], N = C?.nodes[id];
  if (!N) return topicMenu(g, n, back);
  const t = memo(n), c = ctxOf(g, n);
  if (!t.seen.includes(id)) t.seen.push(id);
  if (N.on && !t.said.includes(id + '!')) { t.said.push(id + '!'); N.on(c); }
  const opts = [];
  (N.opts || []).forEach((o, i) => {
    if (!showOk(o, c)) return;
    const key = `${id}#${i}`;
    if (o.check) {
      const k = o.check, tried = t.checks[key];
      const p = checkChance(g, n, k);
      opts.push({
        label: `${o.label} (${k.name || 'Persuade'} ${tried == null ? Math.round(p * 100) + '%' : tried ? 'done' : 'failed'})`,
        fn: () => {
          if (tried == null) { t.checks[key] = Math.random() < p; if (skillOf(k)) CH.raiseSkill(g.S.player, skillOf(k), 1.5); }
          const ok = t.checks[key];
          apply(g, n, ok ? (k.win || {}) : (k.lose || {}), key + (ok ? '+' : '-'), ctxOf(g, n));
          return nodeOf(g, n, ok ? k.pass : k.fail, back);
        },
      });
      return;
    }
    // something done together, there and then (game/scenes.js s_<scene>): the talk closes and the scene plays out
    if (o.scene) {
      if (!g.scenes?.talkWhy) return;
      const why = g.scenes.talkWhy(o.scene, n);
      opts.push({ label: `${o.label}${why ? ` (${why})` : ''}`, off: !!why, fn: () => {
        const err = g.talkScene(o.scene, n);
        if (err) return topicMenu(g, n, back, err);
        apply(g, n, o, key, c);
        return null;
      } });
      return;
    }
    opts.push({ label: o.label, fn: () => { apply(g, n, o, key, c); return o.to ? nodeOf(g, n, o.to, back) : topicMenu(g, n, back, o.reply ? textOf(o.reply, ctxOf(g, n)) : null); } });
  });
  opts.push({ label: '(Talk about something else)', fn: () => topicMenu(g, n, back) });
  return { who: n.name, sub: N.sub ? textOf(N.sub, c) : (n.title || ''), text: textOf(N.text, c), opts };
}

// Depth of a topic's tree: the longest chain of exchanges (each line of theirs, a reply included), for the tests
export function depthOf(id, start, seen = new Set()) {
  const C = CONVOS[id], N = C?.nodes[start];
  if (!N || seen.has(start)) return 0;
  seen.add(start);
  let best = 0;
  for (const o of N.opts || []) {
    const nexts = o.check ? [o.check.pass, o.check.fail] : [o.to];
    for (const x of nexts) if (x) best = Math.max(best, depthOf(id, x, new Set(seen)));
    if (o.reply) best = Math.max(best, 1); // their answer to what you said is one more exchange
  }
  return 1 + best;
}

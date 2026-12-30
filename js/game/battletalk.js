// Who speaks up in a fight, and when (#369). The owner: "this doesn't have to be every time they take damage, but over the
// course of the battle, they can spatter some lines... I think that can help the characters feel more alive in battle."
// The lines are data/battlelines.js. This hears each event as the battle view shows it (battleview.js playOne) and now
// and then has someone say something: over their head, and in the battle log.
//
// Only for show: no event is made and no roll of the battle's own is used, so a fight goes exactly the same with it off
// (and the same on every screen of a shared one). The moments that matter are nearly always heard (someone at death's
// door, a friend cut down, someone brought back, the last one standing); an ordinary wound or kill only sometimes, never
// within two turns of the last such line, and nobody says the same thing twice in a fight.
import { ABILITIES } from '../data/abilities.js';
import { COMMON, TRAIT_LINES, OWN, KIND, NOISE, SILENT, VOICE } from '../data/battlelines.js';
import { ALLIED, AGAINST, duets, counted } from '../data/banter.js';
import { bigSkill, notable } from './battlecine.js';
import { hashStr } from '../core/math.js';

export const TALK_MODES = ['Everyone', 'Not my own character', 'Off'];
const MUTE = new Set(['sleep', 'stun', 'frozen', 'silence', 'charm', 'possessed', 'engulfed', 'shutdown', 'petrify']);
// how often each is heard: [chance, matters (heard whatever was said lately)]
const HOW = {
  out: [0.8, 1], mate: [0.7, 1], start: [0.8, 1], hurt: [0.14], hard: [0.5], low: [0.8, 1], close: [1, 1], dodge: [0.12], block: [0.14], crit: [0.25], kill: [0.28], bigkill: [1, 1], dying: [0.7, 1],
  domwon: [1, 1], domlost: [1, 1], fallen: [0.9, 1], worry: [0.6, 1], back: [1, 1], raise: [0.7, 1], thanks: [0.4], last: [1, 1], big: [0.55, 1], win: [1, 1],
};

// A fight nobody dies of: the arena, a match watched or played, a sparring match, a duel to the first to yield.
export const isBout = (m) => !!m && !!(m.arena || m.spar || m.unhurt || m.spectate || m.sport || (m.duel && !m.felon));

// Whose words someone has: { own } (a person of the story, or a guest), { kind }, { noise }, or people's own with their
// personality's; null for someone who says nothing.
export function voiceOf(u) {
  if (!u || u.prop || u.summoner || u.rule || u.stowed) return null;
  const c = u.ref || u.npcRec || null;
  for (const id of [c?.id, c?.preset, u.npcRec?.id, u.mid]) { if (!id) continue; if (SILENT.has(id)) return null; if (Object.hasOwn(OWN, id)) return { own: OWN[id] }; }
  const mid = u.mid || c?.monster, V = mid && VOICE[mid];
  if (V) return NOISE[V] ? { noise: NOISE[V] } : { kind: KIND[V] };
  if (mid) { const t = u.tags || []; return t.includes('human') || t.includes('demihuman') || t.includes('elf') ? { traits: [] } : null; }
  if (c?.beast) return { noise: NOISE.beast };
  if (u.kind !== 'char' && !u.npcRec) return null; // a townsman caught in it, a thing
  let traits = [...(c?.traits || [])].filter((t) => TRAIT_LINES[t]);
  if (!traits.length && !u.isPlayer && c?.karma <= -200) traits = ['cruel'];
  else if (!traits.length && !u.isPlayer && c?.karma >= 200) traits = ['righteous'];
  return { traits };
}

// The lines someone could say at a moment.
export function linesFor(u, moment) {
  const v = voiceOf(u);
  if (!v) return [];
  if (v.noise) return v.noise[moment] || [];
  if (v.own) return v.own[moment] || [];
  if (v.kind) return v.kind[moment] || (moment === 'dying' || moment === 'out' || moment === 'mate' || moment === 'raise' || moment === 'thanks' || moment === 'back' ? COMMON[moment] : []);
  const mine = v.traits.flatMap((t) => TRAIT_LINES[t][moment] || []);
  return mine.length ? [...mine, ...mine, ...COMMON[moment]] : COMMON[moment] || []; // their own way of it twice as likely
}

const called = (u) => !!(u.summoner || u.tags?.includes('summon')); // a summoned thing: nobody cries its name

// What the others call someone.
export function callName(u) {
  const known = pairId(u); if (known) return known === 'gojo' ? 'Gojo' : 'Sukuna'; // (nobody calls either of them anything else)
  const n = String(u?.name || '').replace(/\s+(\d+|[A-Z])$/, '').split(',')[0].trim();
  if (u?.kind !== 'char' && !u?.npcRec) return n;
  const first = n.split(' ')[0];
  return first.length < 3 || first === 'Trap' || /^(the|old|young|sir|lady|lord)$/i.test(first) ? n : first;
}

// ---- Gojo and Sukuna in one battle (#455): most of what they say then, they say to each other (data/banter.js), and it is
// about what has just happened: whose kill that was, who got hit, whose world this is, how many each has had.
const PAIRED = /^(?:hc_)?(gojo|sukuna)$/;
export function pairId(u) {
  if (!u || u.summoner) return null;
  const c = u.ref || u.npcRec || {};
  for (const id of [c.id, u.npcRec?.id, String(c.preset || '').split('_')[0]]) { const m = PAIRED.exec(id || ''); if (m) return m[1]; }
  return null;
}
// how often each moment sets them off: [chance, matters (however lately they spoke)]
const DUET = {
  start: [1, 1], kill: [0.5], steal: [0.85, 1], hurt: [0.5], low: [0.9, 1], stop: [0.3], fall: [0.6], back: [0.4], dom: [1, 1], clash: [1, 1], wheel: [1, 1], big: [0.7, 1], oops: [0.9, 1], down: [1, 1], out: [1, 1], clashin: [1, 1],
};
const PURPLE = /^k_(hollow|unrestricted)_purple$/, SEVER = /^k_(world_cutting_slash|sever_space)$/;

export class BattleTalk {
  // o: { units(), mode(), mine(u), seed, bout: nobody dies of this fight, mood(): how often Gojo and Sukuna are easy with
  // each other, 0 to 1 }
  constructor(o) { this.o = o; this.n = 0; this.k = 0; this.lastN = -9; this.lastBy = new Map(); this.used = new Set(); this.did = new Set(); this.act = null; this.actLines = 0; }
  roll(tag) { return (hashStr(`${this.o.seed ?? 1}:${this.n}:${this.k++}:${tag}`) >>> 0) % 10007 / 10007; }
  unit(uid) { return this.o.units().find((u) => u.uid === uid); }
  can(u, snap, dead = false) {
    if (!u || !voiceOf(u)) return false;
    if (this.o.mode() === 'Not my own character' && u.isPlayer && this.o.mine(u)) return false;
    const s = snap?.[u.uid];
    if (!dead && !(s ? s.alive : u.alive)) return false;
    return !(s?.statuses || u.statuses || []).some((x) => MUTE.has(x.id));
  }
  // u says something for this moment, if the moment, the time since the last line and their voice allow it
  say(u, moment, o = {}) {
    const [chance, matters] = HOW[moment], big = matters && o.major !== false;
    if (!this.can(u, o.snap, o.dead) || this.actLines >= 2) return null;
    if (!big && (this.n - this.lastN < 2 || this.n - (this.lastBy.get(u.uid) ?? -9) < 4)) return null;
    if (big && this.lastBy.get(u.uid) === this.n && !o.dead) return null;
    if (this.roll(moment + u.uid) >= chance * (o.k ?? 1)) return null;
    const you = this.o.units().filter((x) => x.isPlayer && x.side === u.side && (moment === 'dying' || (o.snap?.[x.uid] || x).alive)), leader = you.length === 1 && you[0] !== u && u.side === 'ally' ? callName(you[0]) : null, who = o.who && o.who !== u ? callName(o.who) : null;
    const L = linesFor(u, moment).filter((l) => (who || !l.includes('{who}')) && (leader || !l.includes('{you}')));
    if (!L.length) return null;
    const fresh = L.filter((l) => !this.used.has(u.uid + l) && !this.used.has('*' + l)), from = fresh.length ? fresh : big ? L.filter((l) => !this.used.has(u.uid + l)) : [];
    if (!from.length) return null; // better quiet than the same again
    const line = from[Math.min(from.length - 1, Math.floor(this.roll('line') * from.length))];
    this.used.add(u.uid + line); this.used.add('*' + line); this.lastBy.set(u.uid, this.n); this.lastN = this.n; this.actLines++;
    return { uid: u.uid, moment, line: line.replaceAll('{who}', who || '').replaceAll('{you}', leader || ''), delay: o.delay || 0 };
  }
  // In a clash of domains (data/clashlines.js), for the page it is fought on (game/clashview.js show): a line of u's for a
  // moment of it, or null. It is a scene of its own, so how lately anybody spoke in the fight does not matter.
  clashLine(u, moment, who = null, lines = null) { // (lines: out of these: data/clashlines.js TRICK_LINES)
    if (this.o.mode() === 'Off' || !this.can(u, null, true)) return null;
    const L = (lines || linesFor(u, moment)).filter((l) => who || !l.includes('{who}')), fresh = L.filter((l) => !this.used.has(u.uid + l)), from = fresh.length ? fresh : L;
    if (!from.length) return null;
    const line = from[Math.min(from.length - 1, Math.floor(this.roll('clash' + moment) * from.length))];
    this.used.add(u.uid + line);
    return { uid: u.uid, line: line.replaceAll('{who}', who ? callName(who) : '') };
  }
  // what is said as the worlds are about to meet: Gojo and Sukuna to each other, anyone else one after another
  clashOpening(L) {
    const D = this.duo();
    if (this.o.mode() !== 'Off' && D?.foes && L.includes(D.gojo) && L.includes(D.sukuna)) { const x = this.exchange('clashin', '', { delay: 0 }); if (x) return x; }
    const a = L[0], b = L.find((u) => u.side !== a.side);
    return [this.clashLine(a, 'clashin', b), b && this.clashLine(b, 'clashin', a)].filter(Boolean);
  }
  // someone of a side who could speak, nearest first; a named companion before a hired hand, the player last
  friends(u, snap) {
    const near = (x) => Math.hypot(x.x - u.x, x.z - u.z) + (x.isPlayer ? 3 : 0) + (x.kind === 'char' ? 0 : 2);
    return this.o.units().filter((x) => x !== u && x.side === u.side && this.can(x, snap)).sort((a, b) => near(a) - near(b));
  }
  // Both of the pair, if both are in this battle: { gojo, sukuna, foes }, or null
  duo() {
    if (this.pair === undefined || (this.pair && !this.o.units().includes(this.pair.gojo))) {
      const D = {}; for (const u of this.o.units()) { const id = pairId(u); if (id) D[id] ||= u; }
      this.pair = D.gojo && D.sukuna ? { ...D, foes: D.gojo.side !== D.sukuna.side } : null;
      this.tally ||= { gojo: 0, sukuna: 0 };
    }
    return this.pair;
  }
  // An exchange between them for a moment (key: whose moment it is, G or S; '' for both), or null.
  // o: { snap, delay, over: one of them cannot answer (cut down) }
  exchange(moment, key = '', o = {}) {
    const D = this.duo(), [chance, matters] = DUET[moment];
    if (!D || (!matters && this.n - (this.duetN ?? -9) < 3) || (matters && this.duetN === this.n && moment !== 'out' && moment !== 'down')) return null;
    if (chance < 1 && this.roll('duet' + moment) >= chance) return null;
    const mood = this.roll('mood') < (this.o.mood?.() ?? 0) ? 'easy' : 'sharp', tag = moment + key, L = duets(D.foes ? AGAINST : ALLIED, tag, mood).filter((x) => !this.used.has(x));
    const can = (id) => (id === o.over ? this.o.bout : this.can(D[id], o.snap));
    const fit = L.filter((x) => can(x.lines[0][0]));
    if (!fit.length) return null;
    const x = fit[Math.min(fit.length - 1, Math.floor(this.roll('which') * fit.length))], out = [];
    this.used.add(x); this.did.add(moment); this.duetN = this.lastN = this.n; this.actLines = 2;
    let t = o.delay ?? 0.4;
    for (const [id, line] of x.lines) {
      if (!can(id)) break;
      const said = counted(line, this.tally.gojo, this.tally.sukuna);
      out.push({ uid: D[id].uid, moment: 'duet', line: said, delay: t });
      this.lastBy.set(D[id].uid, this.n); t += 0.95 + said.length * 0.038;
    }
    return out;
  }
  // What an event is to the two of them; null when it is nothing to them, and everybody else may speak.
  duet(e) {
    const D = this.duo();
    if (!D) return null;
    const snap = e.snap || null, id = e.uid === D.gojo.uid ? 'gojo' : e.uid === D.sukuna.uid ? 'sukuna' : null, K = id === 'gojo' ? 'G' : 'S', X = (m, k, o) => this.exchange(m, k, { snap, ...o });
    if (e.type === 'damage' && e.src) { // (a thing one of them called up does it for him)
      const s = this.unit(e.src), by = pairId(s) || pairId(s?.summoner && this.unit(s.summoner)), B = by === 'gojo' ? 'G' : 'S';
      const u = this.unit(e.uid), foe = u && s && u.side !== s.side;
      if (e.kill && by && foe && !id && !u.summoner) {
        this.tally[by]++;
        if (D.foes) return null;
        const other = this.lastHit?.get(e.uid);
        return (other && other !== by && X('steal', B, { delay: 0.7 })) || X('kill', B, { delay: 0.7 });
      }
      if (by && foe && !id) (this.lastHit ||= new Map()).set(e.uid, by);
      if (id && !e.kill && e.amount > 0) {
        const max = snap?.[e.uid]?.maxHp || u.maxHp, now = snap?.[e.uid]?.hp ?? u.hp, was = Math.min(max, now + e.amount);
        if (by && by !== id && !D.foes) return X('oops', B);
        if (!D.foes && now / max <= 0.33 && was / max > 0.33) return X('low', K);
        if (e.amount >= max * (D.foes ? 0.15 : 0.12) && (!D.foes || by)) return X('hurt', K);
      }
      if (id && e.kill) return X(this.o.bout ? 'out' : 'down', K, { delay: this.o.bout ? 1.3 : 1.1, over: id });
      return null;
    }
    if (e.type === 'clash') { const a = e.who.find((x) => x.uid === D.gojo.uid), b = e.who.find((x) => x.uid === D.sukuna.uid); return a && b && a.side !== b.side && [a.uid, b.uid].includes(e.win) ? X('clash', e.win === a.uid ? 'G' : 'S', { delay: 0.6 }) : null; }
    if (!id) return null;
    if (e.type === 'infinity') {
      if (e.slide || e.hurl || e.far || e.sting) return null;
      if (e.fall) return X('fall');
      if (e.back) return X('back');
      return D.foes && e.src !== D.sukuna.uid ? null : X('stop');
    }
    if (e.type === 'phase' && e.dom === 'open') return this.clashed ? null : X('dom', K, { delay: 0.6 }); // (won from another's: that was the word on it)
    if (e.type === 'act') {
      if (e.ability === 'k_mahoraga') return X('wheel', '', { delay: 1.6 });
      if (!this.did.has('wheel')) { const m = this.unit(e.uid); if (m?.mid === 'jj_general' && m.summoner === D.sukuna.uid) return X('wheel'); } // (he was there from the start: a word about him at the first thing he does)
      if ((PURPLE.test(e.ability) || SEVER.test(e.ability)) && (e.gather || !this.did.has('big' + K))) { this.did.add('big' + K); return X('big', K, { delay: 0.3 }); }
    }
    return null;
  }
  // One event of the battle, as it is shown. Returns what is said ([] mostly): { uid, line, moment, delay (seconds) }.
  hear(e) {
    if (this.o.mode() === 'Off' || !e || (e.type === 'clash' && e.more)) return []; // (a clash that has broken off for a question: not over yet)
    if (e.type === 'clash') this.clashed = e.stood === e.win ? 0 : 2; else if (e.type === 'act' && this.clashed) this.clashed--; // (the domain that won, the next thing done, needs no line of its own)
    if (this.duo()) {
      if (e.type === 'act') { this.n++; this.act = e; this.actLines = 0; }
      const said = !this.did.has('start') && (e.type === 'act' || e.type === 'move') ? (this.did.add('start'), this.exchange('start', '', { snap: e.snap || null })) : this.duet(e);
      if (said) return said;
      if (e.type === 'act') this.n--; // (counted again below)
    }
    const out = [], put = (x) => { if (x) out.push(x); return !!x; }, snap = e.snap || null, u = e.uid ? this.unit(e.uid) : null, S = u && snap?.[u.uid], max = S?.maxHp || u?.maxHp || 1;
    if (e.type === 'act') { this.n++; this.act = e; this.actLines = 0; }
    if (!this.did.has('start') && (e.type === 'act' || e.type === 'move')) { // the first to stir: one of yours, then one of theirs
      this.did.add('start'); const all = this.o.units().filter((x) => this.can(x, snap)), pick = (side) => { const L = all.filter((x) => x.side === side), P = L.filter((x) => !x.isPlayer); return (P.length ? P : L)[Math.floor(this.roll(side) * (P.length || L.length))]; };
      put(this.say(pick('ally'), 'start', { snap })); put(this.say(pick('enemy'), 'start', { snap, delay: 1.5 }));
      return out;
    }
    if (!u && e.type !== 'end') return out;
    switch (e.type) {
      case 'clash': { // domains against domains (rpg/clash.js): the one who has the field, then the foe who came nearest to it
        const won = this.unit(e.win), at = e.who.find((x) => x.uid === e.win), last = (i) => e.beats.filter((q) => q.hp[i] > 0).length, lost = this.unit(e.who.map((x, i) => [x, i]).filter(([x]) => x.side !== at.side).sort((a, b) => last(b[1]) - last(a[1]))[0][0].uid);
        put(this.say(won, 'domwon', { snap, who: lost, delay: 0.5 })); put(this.say(lost, 'domlost', { snap, who: won, delay: out.length ? 2.6 : 0.5 }));
        break;
      }
      case 'act': if (!this.clashed && e.ability !== 'attack' && !e.gather && bigSkill(ABILITIES[e.ability])) put(this.say(u, 'big', { snap })); break;
      case 'damage': {
        const src = e.src && e.src !== e.uid ? this.unit(e.src) : null, foe = src && src.side !== u.side, now = S?.hp ?? u.hp, was = Math.min(max, now + (e.amount || 0));
        if (e.kill) {
          const some = notable(u);
          put(this.say(u, this.o.bout ? 'out' : 'dying', { snap, dead: true, major: some, k: some ? 1 : 0.35 }));
          if (foe) { if (u.boss && some) put(this.say(src, 'bigkill', { snap, who: u, delay: 1.1 })); else if (!out.length) put(this.say(src, 'kill', { snap, who: u, delay: 0.5 })); }
          break;
        }
        if (!(e.amount > 0) || !S?.alive) break;
        const f = now / max, b = was / max;
        if (f <= 0.12 && b > 0.12) { if (!put(this.say(u, 'close', { snap })) && !called(u)) put(this.say(this.friends(u, snap)[0], 'worry', { snap, who: u })); }
        else if (f <= 0.33 && b > 0.33) { const w = this.roll('worry') < 0.35 && !called(u) && this.say(this.friends(u, snap)[0], 'worry', { snap, who: u }); if (w) out.push(w); else put(this.say(u, 'low', { snap })); }
        else if (e.amount >= max * 0.2) { if (!put(this.say(u, 'hard', { snap })) && e.crit && foe) put(this.say(src, 'crit', { snap })); }
        else if (!put(this.say(u, 'hurt', { snap })) && e.crit && foe) put(this.say(src, 'crit', { snap }));
        break;
      }
      case 'miss': case 'deflect': put(this.say(u, 'dodge', { snap, k: S && S.hp <= max * 0.25 ? 5 : 1 })); break;
      case 'block': put(this.say(u, 'block', { snap })); break;
      case 'heal': { const h = this.act && this.act.uid !== e.uid ? this.unit(this.act.uid) : null; if (h && h.side === u.side && S && e.amount >= max * 0.15 && S.hp - e.amount < max * 0.6) put(this.say(u, 'thanks', { snap, who: h, delay: 0.3 })); break; }
      case 'death': {
        if (called(u) || u.prop) break;
        const left = this.o.units().filter((x) => x.side === u.side && x !== u && !x.summoner && !x.prop && (snap ? snap[x.uid]?.alive : x.alive));
        if (left.length === 1 && !this.did.has('last' + u.side) && this.o.units().filter((x) => x.side === u.side && !x.summoner && !x.prop).length > 2) { this.did.add('last' + u.side); if (put(this.say(left[0], 'last', { snap, delay: 0.9 }))) break; }
        const some = notable(u), F = this.friends(u, snap); // (this.friends leaves out whoever cannot talk)
        put(this.say(F[0], this.o.bout ? 'mate' : 'fallen', { snap, who: u, delay: 0.9, major: some, k: some ? 1 : 0.4 }));
        break;
      }
      case 'revive': { put(this.say(u, 'back', { snap, delay: 0.4 })); const h = e.src && e.src !== e.uid ? this.unit(e.src) : null; if (h) put(this.say(h, 'raise', { snap, who: u, delay: 1.6 })); break; }
      default: break;
    }
    return out;
  }
  // the fight is over, and side won: one of them has the last word
  won(side) {
    if (this.o.mode() === 'Off' || this.did.has('win')) return null;
    this.did.add('win'); this.n++; this.actLines = 0;
    if (this.duo()?.foes && this.did.has('out')) return null; // (they have said it already; how many each of them had on one side, they settle on the road afterwards: rivals.js)
    const L = this.o.units().filter((x) => x.side === side && this.can(x)), P = L.filter((x) => !x.isPlayer), T = P.length ? P : L;
    return T.length ? this.say(T[Math.floor(this.roll('win') * T.length)], 'win') : null;
  }
}

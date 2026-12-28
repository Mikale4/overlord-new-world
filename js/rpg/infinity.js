// Gojo's Infinity in battle (the owner's rule, #467; its words and what goes through it: data/infinity.js). A mixin on
// Battle (rpg/combat.js). It is a buff, the status `infinity`, on in every round; `infdown` stands in its place while it is
// off. u.inf = { burnt, held, kept }: the last round it is off for, once something has dispelled it or his own domain has
// closed; whether it has held on once (Always On); how many attacks it has stopped (Squeezes the Gap Shut).
// Only whoever has the passive has u.inf, and nothing else hands the status out: a buff copied, lent or stolen is always
// one of KEEPS (rpg/knacks.js), which it is not in, and doubles and borrowed shapes (combat.js asDouble, racial.js
// wearShape) take no passives along.
import { INF, INF_GIVES, INF_STATUS_NAMES } from '../data/infinity.js';
import { readKnack } from '../data/knacks.js';
import { WORTH } from '../data/kitlang.js';
import { ITEMS } from '../data/items.js';
import { ABILITIES } from '../data/abilities.js';

const GIVES = Object.fromEntries(Object.entries(INF_GIVES).map(([id, w]) => [id, readKnack(w, true, WORTH)]));
const STORED = 6; // (Squeezes the Gap Shut: stopped attacks that count)
const near = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z));

// What a unit made from a character starts with (combat.js unitFromChar)
export function infinityOf(c, u) {
  if (!u.passives?.includes('k_infinity')) return;
  u.inf = { burnt: 0 };
  u.statuses.push({ id: 'infinity', turns: 99, value: 0 });
}

export const Infinite = {
  // Back on once the rounds it is off for are over (combat.js countRound, before every turn)
  infSync(t, text, torn) {
    if (!t.inf || !t.alive) return;
    const on = (this.round || 1) > (t.inf.burnt || 0), is = this.has(t, 'infinity');
    if (on === is && (on || this.has(t, 'infdown'))) return;
    t.statuses = t.statuses.filter((s) => s.id !== 'infinity' && s.id !== 'infdown');
    t.statuses.push({ id: on ? 'infinity' : 'infdown', turns: 99, value: 0 });
    this.emit({ type: 'infinity', uid: t.uid, [on ? 'back' : 'fall']: true, ...(on ? {} : { torn: !!torn }), text: text || (on ? `${t.name}'s Infinity is back on: nothing reaches him.` : `${t.name}'s Infinity is off.`) });
  },
  // Something has taken it off him, as it would any buff (combat.js resolveOn: a dispel; knacks.js: strip and rob). True if
  // it was on. Off for the rest of this round and all of the next, the same as after his own domain.
  infTorn(t, by) {
    if (!t?.inf || !t.alive || !this.has(t, 'infinity')) return false;
    if (this.infHolds(t)) { t.inf.held = true; this.emit({ type: 'callout', uid: t.uid, label: 'Always On', text: `${by && by !== t ? `${by.name} would have taken ${t.name}'s Infinity off him` : `Something would have taken ${t.name}'s Infinity off him`}. It stays on. (Always On, once a battle)` }); return true; }
    const soon = this.art(t, 'infSoon');
    t.inf.burnt = (this.round || 1) + (soon ? 0 : 1);
    this.infSync(t, `${by && by !== t ? `${by.name} takes ${t.name}'s Infinity off him.` : `${t.name}'s Infinity is taken off him.`} (${soon ? 'Limitless Inheritance: off only for the rest of this round' : 'Off for the rest of this round and all of the next'})`, true);
    this.infWhen(t, 'infoff', by); if (by && by !== t) this.infWhen(t, 'torn', by);
    return true;
  },
  // Whether the next thing that would take it off him will not (Always On), and whether what takes one buff finds another first (Between One and Zero)
  infHolds(t) { return !!t.inf && !t.inf.held && this.art(t, 'infHold') > 0; },
  infLast(t) { return this.art(t, 'infOthers') > 0 && !!this.knBuff(t); },
  // Something about it has happened: what the passives of his class do then, and what it does besides for a while. In the
  // middle of an attack it waits until the attack is over (combat.js withCounters), so nobody is thrown about halfway through.
  infWhen(t, on, foe) {
    if (this.ctrQ) { const L = (this.ctrQ.inf ||= []); if (!L.some((x) => x[0] === t && x[1] === on && x[2] === foe)) L.push([t, on, foe]); return; }
    this.infDoes(t, on, foe);
  },
  infDoes(t, on, foe) {
    if (!t.alive || t.stowed || this.knBusy || this.state !== 'active') return;
    const at = foe?.alive ? foe : null;
    if (on === 'stopped') t.inf.kept = (t.inf.kept || 0) + 1;
    if (at || on === 'infoff') this.knack(t, on, { foe: at });
    if (!at || !this.has(t, 'infinity')) return;
    for (const s of [...t.statuses]) { const K = GIVES[s.id]; if (K?.on === on && at.alive && this.knDo(t, K, { foe: at })) this.emit({ type: 'callout', uid: t.uid, label: INF_STATUS_NAMES[s.id], text: `${t.name}: ${INF_STATUS_NAMES[s.id]}.` }); }
  },
  // Back sooner (Runs Out of Road: n rounds) or at once (Turns Up the Collar of It). True if that came to anything.
  infBack(t, n = 99) {
    if (!t?.inf || !t.alive || this.has(t, 'infinity')) return false;
    t.inf.burnt = Math.max((this.round || 1) - 1, (t.inf.burnt || 0) - n);
    this.infSync(t);
    return true;
  },
  // How much of a debuff's chance is left against it (arts.js arOdds): less with Sorts the Pebbles, none with Infinite Distance
  infShuts(src, t, ab) { return !!t.inf && this.has(t, 'infall') && this.infKeeps(src, t, ab); },
  infStored(u, ab) { return ab.gathers && u.inf?.kept ? ab.gathers * Math.min(STORED, u.inf.kept) : 0; },
  // His own domain has closed (combat.js jjEnd): without it for the rest of this round and all of the next
  infBurn(t) {
    if (!t?.inf || !t.alive) return;
    const soon = this.art(t, 'infDomain');
    t.inf.burnt = Math.max(t.inf.burnt || 0, (this.round || 1) + (soon ? 0 : 1));
    const text = `${t.name}'s technique is burnt out. (No Infinity for the rest of this round${soon ? ': Leaves It Running Overnight' : ' and all of the next'})`;
    if (this.has(t, 'infinity')) { this.infSync(t, text); this.infWhen(t, 'infoff', null); } else this.emit({ type: 'text', text });
  },
  // Whether t stands in a domain that a foe of his has opened
  infDomain(t) {
    const foe = (D) => { const v = D && this.units.find((x) => x.uid === D.uid); return !!v && v.alive && v !== t && this.hostile(v, t); };
    return foe(this.jjDom) || (foe(this.tkDom) && this.tkDomLive()) || (foe(this.hsDom) && this.hsDomLive());
  },
  // What lets src past t's Infinity, in a word or two, or null (o: { sever } a blow that cuts space; ab: the ability)
  infPast(src, t, ab, o) {
    if (o?.sever || ab?.sever) return 'cuts space itself';
    if (ab?.superTier) return 'super-tier';
    if (ab?.through) return ab.name;
    if (ab?.worldPower || ab?.painting || (ab?.item && ITEMS[ab.item]?.worldItem)) return 'a World Item';
    if (this.infDomain(t)) return "inside a foe's domain";
    if (src && src !== t) {
      if (this.has(src, 'amplify') && near(src, t) <= 1) return 'Domain Amplification';
      if ((src.wheel || 0) >= INF.wheel) return `${src.name} has got used to it`;
      if (ab?.slay && this.has(src, 'eclipse')) return 'The Goal of All Life Is Death';
    }
    return null;
  },
  // Whether t's Infinity is on and stands between him and what src does
  infKeeps(src, t, ab, o) { return !!t.inf && t !== src && t.alive && !t.stowed && this.has(t, 'infinity') && !this.infPast(src, t, ab, o); },
  // The harm of an attack, stopped (combat.js damage); true if it was. quiet: what a weapon adds to a blow (its fire, say)
  // stops with the blow, and nobody is told twice.
  infStop(src, t, ab, o) {
    if (!this.infKeeps(src, t, ab, o)) return false;
    if (src && !o?.ab && !o?.env) return true;
    this.emit({ type: 'infinity', uid: t.uid, src: src?.uid || null, text: `It stops in front of ${t.name}. (Infinity)` });
    if (src && !this.knBusy && this.hostile(src, t)) this.infWhen(t, 'stopped', src);
    if (src?.s?.art?.adaptMost && this.hostile(src, t) && (src.wheel || 0) < INF.wheel) {
      src.wheel = (src.wheel || 0) + 1;
      if (src.wheel === INF.wheel) this.emit({ type: 'callout', uid: src.uid, label: 'The wheel turns', text: `The wheel turns over ${src.name}. Infinity does not stop him any more.` });
    }
    return true;
  },
  // For everybody's estimates (battleai.js expectedHit): the share of a's harm that gets to t: all of it or none, and about
  // half for Mahoraga, who gets used to it
  infWall(a, t) { return this.hostile(a, t) && this.infKeeps(a, t) ? (a.s?.art?.adaptMost ? 0.5 : 0) : 1; },
  // For Auto: what an attack on t is worth, v so far (battleai.js actionValue). One that takes it off him: that as well. One
  // that it will stop: only its debuffs, less what the attack would do if it were kept until somebody on u's side has it
  // off him. While it is off: more than usual, since it does not last.
  infPlan(u, t, ab, id, v, exp, C) {
    if (!this.has(t, 'infinity')) return exp > 0 ? v + Math.min(exp, t.hp) * 0.25 : v;
    if (ab.dispel) return v + this.infWorth(t, C);
    if (!ab.power || !(ab.cd > 1 || ab.uses) || !this.infKeeps(u, t, ab) || this.knBared(u, t, ab, () => !this.infKeeps(u, t, ab))) return v;
    return this.infCan(C) ? v - this.infBare(u, t, id) * (ab.uses ? 0.5 : Math.min(0.4, ab.cd * 0.06)) : v;
  },
  // Whether anybody on that side has a way to open it up
  infCan(C) { return (C.infOpen ??= (C.friends || []).some((f) => f.alive && this.infOpener(f))); },
  // Poison, fire and wounds are past it: worth half as much again to those who have nothing else that is
  infWear(src, t, C) { return this.hostile(src, t) && this.infKeeps(src, t) && !this.infCan(C) ? 1.5 : 1; },
  // For Auto: the most a would do to t in a turn if Infinity were off, with everything it has ready or nearly ready
  infBare(a, t, only) {
    const k = this.turnKey, key = t.uid + (only || '');
    if (a._infB?.k !== k) a._infB = { k };
    if (a._infB[key] != null) return a._infB[key];
    const was = t.statuses, foe = this.hostile(a, t);
    let v = 0;
    t.statuses = was.filter((s) => s.id !== 'infinity');
    try {
      for (const id of !foe ? [] : only ? [only] : new Set(['attack', ...(a.abilities || [])])) {
        const ab = ABILITIES[id];
        if (!ab?.power || ab.superTier || ab.kind === 'heal' || ab.kind === 'summon' || ab.target === 'ally' || (ab.mp || 0) > a.mp || (ab.sp || 0) > a.sp || a.cds?.[id] > 1 || (ab.uses && (a.uses?.[id] || 0) >= ab.uses)) continue;
        v = Math.max(v, this.expectedDamage(a, t, ab, id, false));
      }
    } finally { t.statuses = was; }
    return (a._infB[key] = v);
  },
  // ... and (rpg/battleai.js, knacks.js knValue) what it is worth to take t's Infinity off: about a round and a half of
  // everybody's best on him, less while there are others to spend it on, and less if it will hold this once (Always On).
  // (Nearly all of it: until it is off, whatever else they throw at him is lost. Weighed at 60% of it, Sukuna called his
  // dogs and shot lightning at it instead, and lost to Gojo four fights in twelve that he otherwise wins.)
  infWorth(t, C) {
    if (!t.inf || !this.has(t, 'infinity') || this.infDomain(t)) return 0;
    const all = (C?.friends || []).reduce((s, f) => s + (f.alive && !this.disabled(f) ? this.infBare(f, t) : 0), 0);
    return Math.min(t.hp, all * 1.5) * ((C?.foes || []).some((f) => f !== t && f.alive && !f.inf) ? 0.5 : 1) * (this.infHolds(t) ? 0.7 : 1);
  },
  // ... and where to stand for it (battleai.js posValue): each foe behind Infinity that u could open next turn, with how
  // far from him u may stand now, and what each cell further costs
  infPaths(u, C) {
    if (C.infAt) return C.infAt;
    const out = [], mv = this.moveRange(u);
    for (const t of C.foes) {
      if (!t.inf || !t.alive || !this.has(t, 'infinity') || this.infDomain(t)) continue;
      const far = this.infReach(u);
      if (far) out.push({ t, r: far + mv, k: Math.max(1, Math.min(8, this.infWorth(t, C) * 0.012)) });
    }
    return (C.infAt = out);
  },
  // How far off u could take somebody's Infinity off with what it has ready by next turn (0: not at all)
  infReach(u) {
    let far = this.has(u, 'amplify') ? 1 : 0; // (past it from beside him)
    for (const id of u.abilities || []) {
      const ab = ABILITIES[id];
      if (!ab || (ab.mp || 0) > u.mp || (ab.sp || 0) > u.sp || u.cds?.[id] > 1 || (ab.uses && (u.uses?.[id] || 0) >= ab.uses)) continue;
      if (ab.amplify) far = Math.max(far, 1);
      else if (ab.target !== 'self' && (ab.dispel || ab.kn?.some((K) => (K.ch || 1) >= 0.4 && K.do.some((D) => D.e === 'strip' || D.e === 'rob')))) far = Math.max(far, ab.range || 1);
    }
    return far;
  },
  // ... and what his class's own are worth to t: getting it back n rounds sooner, and what it does besides for a while
  infWorthBack(t, n) { return t.inf && !this.has(t, 'infinity') ? this.threatTo(t) * 0.9 * Math.min(n, Math.max(1, (t.inf.burnt || 0) - (this.round || 1) + 1)) : 0; },
  infWorthOf(t, id, turns, C) {
    if (!t.inf || !this.has(t, 'infinity')) return 0;
    const foes = (C?.foes || this.foesOf(t)).filter((f) => f.alive), d = foes.reduce((s, f) => s + this.dps(f), 0), n = Math.min(4, foes.length * turns);
    if (id === 'infturn') return this.knPower(t, 50) * n * 0.5;
    if (id === 'infdry') return t.statuses.reduce((s, x) => s + (x.id === 'poison' || x.id === 'burn' || x.id === 'bleed' ? (x.value || 4) * Math.min(turns, x.turns) * 1.5 : 0), 0);
    if (id === 'infall') return d * 0.35 * turns;
    return d * (id === 'infslow' ? 0.15 : 0.12) * turns;
  },
  // For the danger rating (rpg/threat.js): whether u has a way to open Infinity up: something that takes buffs off, a
  // domain, or Domain Amplification
  infOpener(u) {
    const takes = (L) => (L || []).some((K) => K.do?.some((D) => D.e === 'strip' || D.e === 'rob'));
    return takes(u.s?.art?.knacks) || (u.abilities || []).some((id) => { const ab = ABILITIES[id]; return ab && (ab.dispel || ab.domain || takes(ab.kn) || ab.amplify); });
  },
  // For Auto (rpg/battleai.js): what Domain Amplification is worth to u now: a foe with Infinity on within a walk of him
  infOpens(u) {
    if (this.has(u, 'amplify')) return 0;
    const t = this.units.find((v) => v.inf && v.alive && this.hostile(u, v) && this.has(v, 'infinity') && !this.infDomain(v) && near(u, v) <= 1 + (u.moved ? 0 : u.s.move || 4));
    return t ? this.infBare(u, t) * 1.2 : 0;
  },
};

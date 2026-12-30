// Gojo's Infinity in battle (the owner's rule, #467; its words and what goes through it: data/infinity.js). A mixin on
// Battle (rpg/combat.js). It is a buff, the status `infinity`, on in every round; `infdown` stands in its place while it is
// off. u.inf = { burnt, held, kept, saved, sift, hung, pin }: the last round it is off for, once something has dispelled it
// or his own domain has closed; whether it has held on once (Always On); how many attacks it has stopped (Squeezes the Gap
// Shut); and what his class can do with it (#469): whether it has saved him (Once Was Enough), the round it last kept a
// debuff off (Sorts the Pebbles), the damage hanging in the air by whose it was (Holds It at Arm's Length), and the attack
// that is going into somebody pinned (Pinned to the Air).
// Only whoever has the passive has u.inf, and nothing else hands the status out: a buff copied, lent or stolen is always
// one of KEEPS (rpg/knacks.js), which it is not in, and doubles and borrowed shapes (combat.js asDouble, racial.js
// wearShape) take no passives along.
import { INF } from '../data/infinity.js';
import { ITEMS } from '../data/items.js';
import { ABILITIES } from '../data/abilities.js';
import { domainOf } from './clash.js';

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
    const all = this.stat(t, 'infall'); if (all) { if (this.round >= all.over) this.infAllOver(t); else all.turns = all.over - this.round; }
    const on = (this.round || 1) > (t.inf.burnt || 0), is = this.has(t, 'infinity');
    if (on === is && (on || this.has(t, 'infdown'))) return;
    t.statuses = t.statuses.filter((s) => s.id !== 'infinity' && s.id !== 'infdown');
    t.statuses.push({ id: on ? 'infinity' : 'infdown', turns: 99, value: 0 });
    if (!on) this.infAllOver(t); // (Infinite Distance goes with it)
    this.emit({ type: 'infinity', uid: t.uid, [on ? 'back' : 'fall']: true, ...(on ? {} : { torn: !!torn }), text: text || (on ? `${t.name}'s Infinity is back on: nothing reaches him.` : `${t.name}'s Infinity is off.`) });
  },
  // Infinite Distance is over: two rounds of it are up, or Infinity has gone from under it. Its wait begins now, by the
  // battle's rounds, and nothing touches that (ab.hard: rpg/arts.js arPay, knacks.js cool and ready)
  infAllOver(t) {
    if (!this.has(t, 'infall')) return;
    this.unstat(t, 'infall');
    for (const id of new Set([...(t.abilities || []), ...Object.keys(t.cds)])) if (ABILITIES[id]?.hard) { t.cds[id] = ABILITIES[id].cd; (t.cdFrom ||= {})[id] = this.round || 1; this.emit({ type: 'text', uid: t.uid, text: `${t.name}'s ${ABILITIES[id].name} is over. (Ready again in ${ABILITIES[id].cd} rounds)` }); }
  },
  // ... and whoever took Infinity off him while it was up has all of that room to pay for: heavy damage, and he is healed by as much
  infSting(t, by) {
    this.emit({ type: 'infinity', uid: t.uid, to: [by.uid], sting: true, text: `All the room that was between them comes down on ${by.name}, and ${t.name} is healed by as much. (Infinite Distance)` });
    const n = this.infHurts(t, by, this.knPower(t, INF.sting));
    if (n > 0 && t.alive) this.heal(t, n, null);
  },
  // Something has taken it off him, as it would any buff (combat.js resolveOn: a dispel; knacks.js: strip and rob). True if
  // it was on. Off for the rest of this round and all of the next, the same as after his own domain.
  infTorn(t, by) {
    if (!t?.inf || !t.alive || !this.has(t, 'infinity')) return false;
    if (this.infLocked(t)) { this.emit({ type: 'callout', uid: t.uid, label: 'It stays on', text: `Nothing can take ${t.name}'s Infinity off him now. (Turns Up the Collar of It)` }); return true; }
    if (this.infHolds(t)) { t.inf.held = true; this.emit({ type: 'callout', uid: t.uid, label: 'Always On', text: `${by && by !== t ? `${by.name} would have taken ${t.name}'s Infinity off him` : `Something would have taken ${t.name}'s Infinity off him`}. It stays on. (Always On, once a battle)` }); return true; }
    const soon = this.art(t, 'infSoon'), far = this.has(t, 'infall');
    t.inf.burnt = (this.round || 1) + (soon ? 0 : 1);
    this.infSync(t, `${by && by !== t ? `${by.name} takes ${t.name}'s Infinity off him.` : `${t.name}'s Infinity is taken off him.`} (${soon ? 'Limitless Inheritance: off only for the rest of this round' : 'Off for the rest of this round and all of the next'})`, true);
    if (far && by?.alive && by !== t && this.hostile(by, t)) this.infSting(t, by);
    this.infWhen(t, 'infoff', by); if (by && by !== t) this.infWhen(t, 'torn', by);
    return true;
  },
  // Whether the next thing that would take it off him will not (Always On), and whether what takes one buff finds another first (Between One and Zero)
  infHolds(t) { return !!t.inf && (this.infLocked(t) || (!t.inf.held && this.art(t, 'infHold') > 0)); },
  infLocked(t) { return !!t.inf && this.has(t, 'infinity') && this.has(t, 'inflock'); },
  infLast(t) { return this.art(t, 'infOthers') > 0 && !!this.knBuff(t); },
  // Something about it has happened: what the passives of his class do then. In the middle of an attack it waits until the
  // attack is over (combat.js withCounters), so nobody is thrown about halfway through. n: the damage of a 'slide' (below)
  infWhen(t, on, foe, n) {
    if (this.ctrQ) {
      const L = (this.ctrQ.inf ||= []), had = L.find((x) => x[0] === t && x[1] === on && x[2] === foe);
      if (!had) L.push([t, on, foe, n]); else if (n) had[3] = { ...n, n: had[3].n + n.n }; // (all the hits of one attack together)
      return;
    }
    this.infDoes(t, on, foe, n);
  },
  infDoes(t, on, foe, n) {
    if (on === 'slide') return this.infSlide(t, foe, n);
    if (!t.alive || t.stowed || this.knBusy || this.state !== 'active') return;
    const at = foe?.alive ? foe : null;
    if (on === 'stopped') t.inf.kept = (t.inf.kept || 0) + 1;
    if (at || on === 'infoff') this.knack(t, on, { foe: at });
  },
  // ---------------- what his class can do with it (#469) ----------------
  // An attack of src's, n strong, has stopped in front of t (infStop). It slides off on to somebody else (Asks You to Try
  // Again) or hangs there until t's next turn (Holds It at Arm's Length); and a skill or spell of src's takes longer to come
  // back (Half, and Half Again)
  infCaught(src, t, ab, o, n, dtype) {
    if (this.knBusy) return;
    this.infWhen(t, 'stopped', src);
    if (n > 0 && this.has(t, 'infturn')) this.infWhen(t, 'slide', src, { n, dtype });
    else if (n > 0 && this.has(t, 'infhang')) { const H = (t.inf.hung ||= {}); H[src.uid] = Math.round((H[src.uid] || 0) + n); }
    const id = o?.ab, more = this.art(t, 'infStuck'), key = `${this.turnKey}|${id}`;
    if (!more || !ab || id === 'attack' || !src.abilities?.includes(id) || src.infLate === key) return;
    src.infLate = key; // (once for each use of it, however often it struck)
    if (ab.cdRounds) { (src.cdFrom ||= {})[id] = (src.cdFrom[id] ?? this.round) + more; src.cds[id] = (src.cds[id] || 0) + more; } else src.cds[id] = Math.max(1, src.cds[id] || 0) + more;
    this.emit({ type: 'callout', uid: src.uid, label: 'Half, and Half Again', text: `${src.name} will not have ${ab.name} back until ${more} turns later. (Half, and Half Again)` });
  },
  infSlide(t, src, { n, dtype }) {
    if (!t.alive || this.state !== 'active') return;
    const L = this.units.filter((v) => v.alive && v !== src && v !== t && !v.stowed && !v.prop && v.spare !== t.side && this.hostile(t, v) && near(v, t) <= INF.slide).sort((a, b) => near(a, t) - near(b, t) || near(a, src) - near(b, src));
    const v = L[0] || (src?.alive && src.spare !== t.side ? src : null);
    if (!v) return;
    this.emit({ type: 'infinity', uid: t.uid, src: src.uid, to: [v.uid], slide: true, text: v === src ? `It slides off ${t.name}, round, and back to ${src.name}. (Asks You to Try Again)` : `It slides off ${t.name} and goes on to ${v.name}. (Asks You to Try Again)` });
    this.infHurts(t, v, n, dtype);
    this.checkEnd();
  },
  // damage that Infinity gives back: no blow of his own, so nothing answers it and none of his passives are asked about it
  infHurts(t, v, n, dtype) {
    this.knBusy = (this.knBusy || 0) + 1;
    try { return this.damage(v, Math.max(1, Math.round(n)), dtype || 'arcane', t, { spell: true, env: true, grown: true }); } finally { this.knBusy--; }
  },
  // The start of his turn (combat.js startTurn): what hung in the air flies back, and whoever stands too near is thrown
  infTurn(t) {
    const H = t.inf.hung;
    this.unstat(t, 'infhang');
    if (H) {
      delete t.inf.hung;
      const L = this.units.filter((v) => v.alive && !v.stowed && H[v.uid] > 0);
      if (L.length) this.emit({ type: 'infinity', uid: t.uid, to: L.map((v) => v.uid), hurl: true, text: `Everything that hung in the air in front of ${t.name} goes back where it came from. (Holds It at Arm's Length)` });
      for (const v of L) if (this.state === 'active' && v.alive) this.infHurts(t, v, H[v.uid] * INF.hurl);
    }
    const press = this.has(t, 'infinity') ? this.art(t, 'infPress') : 0;
    if (press && this.state === 'active') {
      const L = this.units.filter((v) => v.alive && !v.stowed && !v.prop && v.spare !== t.side && this.hostile(t, v) && near(v, t) <= 1);
      if (L.length) this.emit({ type: 'callout', uid: t.uid, label: 'Personal Space', text: `That is as near to ${t.name} as anybody gets. (Personal Space)` });
      for (const v of L) { this.infHurts(t, v, this.knPower(t, press * 100)); if (v.alive) this.push(t, v, INF.throw); }
    }
    if (H || press) this.checkEnd();
  },
  // Strolls Right Up: through foes, and past whoever would strike at him for it (combat.js reachable, walkOn, pathThreats)
  infGhost(u) { return !!u.inf && this.has(u, 'infghost') && this.has(u, 'infinity'); },
  infWalked(u, v) { v.ct -= INF.behind; this.emit({ type: 'text', uid: v.uid, text: `${u.name} walks straight through ${v.name}. (Strolls Right Up)` }); },
  // Interval: those whom u cannot walk up to, and whether a step from one cell to another would be nearer than that
  infWides(u) { return this.units.filter((v) => v.inf && v.alive && this.hostile(u, v) && this.has(v, 'infwide') && this.infKeeps(u, v)); },
  infBarred(L, x, z, px, pz) { return L.some((v) => { const d = Math.max(Math.abs(x - v.x), Math.abs(z - v.z)); return d < INF.near && d < Math.max(Math.abs(px - v.x), Math.abs(pz - v.z)); }); },
  // Slower and Slower: whether one of the two is where nothing of src's gets to t (this.infOut: somebody has been put there)
  infFar(src, t, ab, o) { return !!this.infOut && !!src?.statuses && !!t?.statuses && src !== t && (this.has(src, 'infaway') || this.has(t, 'infaway')) && this.hostile(src, t) && !this.infPast(src, t, ab, o); },
  // Lends You the Gap: whoever an attack aimed only at t goes to instead (combat.js resolveOn), if his Infinity is on
  infLender(u, t) { const s = this.stat(t, 'inflent'), v = s && this.units.find((x) => x.uid === s.src); return v && v !== t && v.alive && v.inf && !v.stowed && this.has(v, 'infinity') && this.hostile(u, v) ? v : null; },
  // Pinned to the Air: whom an attack that has come straight through goes into instead of him, every hit of it
  infPinOf(t, ab) {
    const key = `${this.turnKey}|${ab ? ab.name : ''}`;
    if (t.inf.pin?.key === key) { const v = this.units.find((x) => x.uid === t.inf.pin.uid); return v?.alive ? v : null; }
    const v = this.units.find((x) => x.alive && !x.stowed && this.hostile(t, x) && x.statuses.some((s) => s.id === 'infpin' && s.src === t.uid));
    if (!v) return null;
    this.unstat(v, 'infpin'); t.inf.pin = { key, uid: v.uid };
    this.emit({ type: 'infinity', uid: t.uid, to: [v.uid], slide: true, text: `It would have gone straight through. It goes into ${v.name} instead. (Pinned to the Air)` });
    return v;
  },
  // Once Was Enough: whether the attack that would kill him brings Infinity back on, and stops at it
  infSaves(src, t, ab, o) {
    if (!t.inf || t.inf.saved || !t.alive || src === t || this.has(t, 'infinity') || !this.art(t, 'infSave') || this.infPast(src, t, ab, o)) return false;
    t.inf.saved = true;
    this.emit({ type: 'callout', uid: t.uid, label: 'Once Was Enough', text: `That would have killed ${t.name}. It stops, just short of him. (Once Was Enough, once a battle)` });
    return this.infBack(t);
  },
  // Gives You All of It: thrown, all of it, and off for as long as if it had been taken off him
  infSpend(t) {
    if (!t.inf || !this.has(t, 'infinity')) return false;
    t.inf.burnt = (this.round || 1) + (this.art(t, 'infSoon') ? 0 : 1);
    this.infSync(t, `${t.name} has thrown all of Infinity. It is off for the rest of this round${this.art(t, 'infSoon') ? '' : ' and all of the next'}. (Gives You All of It)`);
    this.infWhen(t, 'infoff', null);
    return true;
  },
  // Back sooner (Runs Out of Road: n rounds) or at once (Turns Up the Collar of It). True if that came to anything.
  infBack(t, n = 99) {
    if (!t?.inf || !t.alive || this.has(t, 'infinity')) return false;
    t.inf.burnt = Math.max((this.round || 1) - 1, (t.inf.burnt || 0) - n);
    this.infSync(t);
    return true;
  },
  // What becomes of a debuff of src's (combat.js applyStatus): 'gone' (Infinite Distance), 'back' to whoever threw it
  // (Umbrella, Unnecessary), or nothing of the kind; and the first of each round that would have landed (Sorts the Pebbles)
  infShuts(src, t, ab) { return !t.inf || !(this.has(t, 'infall') || this.has(t, 'infdry')) || !this.infKeeps(src, t, ab) ? null : this.has(t, 'infall') ? 'gone' : 'back'; },
  infSifts(src, t, ab) {
    if (!this.art(t, 'infSift') || t.inf.sift === (this.round || 1) || !this.infKeeps(src, t, ab)) return false;
    t.inf.sift = this.round || 1;
    return true;
  },
  infStored(u, ab) { return ab.gathers && u.inf?.kept ? ab.gathers * Math.min(STORED, u.inf.kept) : 0; },
  // His own domain has closed (combat.js jjEnd): without it for the rest of this round and all of the next
  infBurn(t) {
    if (!t?.inf || !t.alive || this.infLocked(t)) return;
    if (this.art(t, 'infDomain')) { if (this.has(t, 'infinity')) this.emit({ type: 'text', text: `${t.name}'s Infinity is still on. (Leaves It Running Overnight)` }); return; }
    t.inf.burnt = Math.max(t.inf.burnt || 0, (this.round || 1) + 1);
    const text = `${t.name}'s technique is burnt out. (No Infinity for the rest of this round and all of the next)`;
    if (this.has(t, 'infinity')) { this.infSync(t, text); this.infWhen(t, 'infoff', null); } else this.emit({ type: 'text', text });
  },
  // Whether t stands in a domain that a foe of his has opened
  infDomain(t) {
    const foe = (D) => { const v = D && this.units.find((x) => x.uid === D.uid); return !!v && v.alive && v !== t && this.hostile(v, t); };
    return foe(this.jjDom) || (foe(this.tkDom) && this.tkDomLive()) || (foe(this.hsDom) && this.hsDomLive());
  },
  // What lets src past t's Infinity, in a word or two, or null (o: { sever } a blow that cuts space; ab: the ability)
  infPast(src, t, ab, o) {
    if (t.inf && this.has(t, 'infall') && this.has(t, 'infinity')) return null; // Infinite Distance: nothing at all
    if (o?.sever || ab?.sever) return 'cuts space itself';
    if (ab?.superTier) return 'super-tier';
    if (ab?.through) return ab.name;
    if (ab?.worldPower || ab?.painting || (ab?.item && ITEMS[ab.item]?.worldItem)) return 'a World Item';
    if (this.infDomain(t)) return "inside a foe's domain";
    if (src && src !== t) {
      if (this.has(src, 'amplify') && near(src, t) <= 1) return 'Domain Amplification';
      if ((src.wheel || 0) >= this.infLearns(src)) return `${src.name} has got used to it`;
      if (ab?.slay && this.has(src, 'eclipse')) return 'The Goal of All Life Is Death';
    }
    return null;
  },
  // Whether t's Infinity is on and stands between him and what src does
  infKeeps(src, t, ab, o) { return !!t.inf && t !== src && t.alive && !t.stowed && this.has(t, 'infinity') && !this.infPast(src, t, ab, o); },
  // How many of his attacks it stops before Mahoraga is used to it (two fewer with Finds a Gap: data/general.js)
  infLearns(src) { return INF.wheel - (src?.s?.art?.genGap || 0); },
  // The harm of an attack, stopped (combat.js damage); true if it was. quiet: what a weapon adds to a blow (its fire, say)
  // stops with the blow, and nobody is told twice.
  infStop(src, t, ab, o, n = 0, dtype = null) {
    if (!this.infKeeps(src, t, ab, o)) return false;
    if (src && !o?.ab && !o?.env) return true;
    this.emit({ type: 'infinity', uid: t.uid, src: src?.uid || null, text: `It stops in front of ${t.name}. (Infinity)` });
    if (src && this.hostile(src, t)) this.infCaught(src, t, ab, o, n, dtype);
    if (src?.s?.art?.adaptMost && this.hostile(src, t) && (src.wheel || 0) < this.infLearns(src)) {
      src.wheel = (src.wheel || 0) + 1;
      if (src.wheel === this.infLearns(src)) this.emit({ type: 'callout', uid: src.uid, label: 'The wheel turns', text: `The wheel turns over ${src.name}. Infinity does not stop him any more.` });
    }
    return true;
  },
  // For everybody's estimates (battleai.js expectedHit): the share of a's harm that gets to t: all of it or none, and about
  // half for Mahoraga, who gets used to it
  infWall(a, t) { return !this.hostile(a, t) ? 1 : this.infFar(a, t) ? 0 : this.infKeeps(a, t) ? (a.s?.art?.adaptMost ? 0.5 : 0) : 1; },
  // For Auto: what an attack on t is worth, v so far (battleai.js actionValue). One that takes it off him: that as well. One
  // that it will stop: only its debuffs, less what the attack would do if it were kept until somebody on u's side has it
  // off him. While it is off: more than usual, since it does not last.
  infPlan(u, t, ab, id, v, exp, C) {
    if (!this.has(t, 'infinity')) return exp > 0 ? v + Math.min(exp, t.hp) * 0.25 : v;
    if (ab.dispel) return v + this.infWorth(t, C, u);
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
  // While Infinite Distance is up no domain opens it (u: who would dispel it; none given, it is a domain), and whoever
  // dispels it pays for it: that comes off, and nobody kills themselves with it.
  infWorth(t, C, u) {
    if (!t.inf || !this.has(t, 'infinity') || this.infLocked(t)) return 0;
    const far = this.has(t, 'infall');
    if (far ? !u : this.infDomain(t)) return 0;
    const all = (C?.friends || []).reduce((s, f) => s + (f.alive && !this.disabled(f) ? this.infBare(f, t) : 0), 0);
    const v = Math.min(t.hp, all * 1.5) * ((C?.foes || []).some((f) => f !== t && f.alive && !f.inf) ? 0.5 : 1) * (this.infHolds(t) ? 0.7 : 1);
    if (!far || this.infHolds(t)) return v;
    const pay = this.knPower(t, INF.sting);
    if (pay >= u.hp) return -u.hp * 3 - 200; // (nobody kills himself with it, whoever stands beside him)
    return v - pay * 0.8 - Math.min(pay * 0.8, t.maxHp - t.hp) * 0.8;
  },
  // ... and where to stand for it (battleai.js posValue): each foe behind Infinity that u could open next turn, with how
  // far from him u may stand now, and what each cell further costs
  infPaths(u, C) {
    if (C.infAt) return C.infAt;
    const out = [], mv = this.moveRange(u);
    for (const t of C.foes) {
      if (!t.inf || !t.alive || !this.has(t, 'infinity') || this.infDomain(t)) continue;
      const far = this.infReach(u);
      if (far && !(this.has(t, 'infall') && this.infWorth(t, C, u) <= 0)) out.push({ t, r: far + mv, k: Math.max(1, Math.min(8, this.infWorth(t, C, u) * 0.012)) });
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
      else if (ab.target !== 'self' && (ab.dispel || ab.kn?.some((K) => (K.ch || 1) >= 0.4 && K.do.some((D) => D.e === 'strip' || D.e === 'rob')))) far = Math.max(far, this.abilityRange(u, ab)[1] || 1);
    }
    return far;
  },
  // ... and what his class's own are worth to t: getting it back n rounds sooner, and what it does besides for a while
  infWorthBack(t, n) { return t.inf && !this.has(t, 'infinity') ? this.threatTo(t) * 0.9 * Math.min(n, Math.max(1, (t.inf.burnt || 0) - (this.round || 1) + 1)) : 0; },
  infWorthOf(src, t, id, ch, turns, C, ab) {
    const foes = (C?.foes || this.foesOf(src)).filter((f) => f.alive);
    if (this.hostile(src, t)) {
      const p = this.landChance(src, t, ch, id, ab), hurts = (C?.friends || [src]).reduce((m, f) => (f.alive ? Math.max(m, this.expectedHit(t, f)) : m), 0);
      if (id === 'infroad') return p * hurts * turns * (t.s.ranged || (t.abilities || []).some((k) => ABILITIES[k]?.stat && ABILITIES[k].power) ? 0.25 : 0.06);
      if (id === 'infpin') return p * (foes.some((f) => this.infPierces(f)) ? src.maxHp * 0.12 : 1);
      // out of reach: one foe fewer for as long as it lasts, if there are others to turn on; alone, only when he is the one in danger
      const lost = Math.min(t.hp, C?.partyDps || this.dps(src)) * turns;
      return foes.length > 1 ? p * Math.max(0, hurts * turns * 0.9 - (this.bearing(t, foes) ? lost * 0.4 : 0)) : p * Math.max(0, (hurts * turns - lost) * (src.hp < src.maxHp * 0.5 ? 1 : 0.4));
    }
    if (id === 'inflent') { // (like Guard, from anywhere, and nothing comes of it)
      if (t === src || !src.inf || !this.has(src, 'infinity')) return 0;
      return this.harmOn(t, C).reduce((s, h) => { const a = this.expectedHit(h.f, t); return !h.single || !this.infKeeps(h.f, src) ? s : s + h.single * h.e / Math.max(1e-9, a) * (Math.min(a, t.hp) + (a >= t.hp ? 12 + this.dps(t) * 0.5 : 0)); }, 0) * Math.min(turns, 2) * 0.8;
    }
    if (!t.inf || !this.has(t, 'infinity')) return 0;
    const bare = foes.map((f) => this.infBare(f, t)), all = bare.reduce((s, x) => s + x, 0);
    if (id === 'infturn') return all * 0.4 * Math.min(turns, 2); // (they have to come at him: Taunt)
    if (id === 'infhang') return all * INF.hurl * (foes.some((f) => this.stat(f, 'taunt')?.src === t.uid) ? 0.6 : 0.12);
    // (what burns him already does nothing for as long as they last, and nobody lays a debuff on him)
    const dry = t.statuses.reduce((s, x) => s + (x.id === 'poison' || x.id === 'burn' || x.id === 'bleed' ? (x.value || 4) * Math.min(turns, x.turns) * 1.5 : 0), 0) + foes.length * turns * 2;
    if (id === 'infdry') return dry;
    if (id === 'infall') return Math.min(t.hp, this.infDomain(t) ? all : foes.reduce((s, f) => s + this.infComing(f, t), 0)) * 0.9 * Math.min(turns, 2) + dry; // (what would get to him now: it is a long wait for the next, so not before it is needed)
    if (id === 'inflock') return Math.min(t.hp, all) * (foes.some((f) => this.infOpener(f)) ? 0.4 : 0.02) * turns;
    if (id === 'infwide') return (C?.friends || []).reduce((s, f) => s + (f !== t && f.alive && near(f, t) <= 2 ? this.dps(f) * 0.1 : 0), 0) * turns + all * 0.03;
    return all * 0.03;
  },
  // The most f could do to t on its next turn in spite of Infinity: with what goes straight through it or takes it off him
  // first, if that is ready and reaches him, or with the super-tier magic it is casting
  infComing(f, t) {
    let v = 0;
    for (const id of f.casting ? [f.casting.id] : f.abilities || []) {
      const ab = ABILITIES[id];
      if (!ab?.power || ab.kind === 'heal' || (!f.casting && (ab.superTier || (ab.mp || 0) > f.mp || (ab.sp || 0) > f.sp || f.cds?.[id] > 1 || (ab.uses && (f.uses?.[id] || 0) >= ab.uses) || near(f, t) > (ab.range || 1) + (ab.aoe || 0) + (f.s.move || 4)))) continue;
      if (f.s.art?.adaptMost && this.infKeeps(f, t, ab)) continue; // (Mahoraga's blows are worth something to him before they get past, for the wheel: battleai.js expectedHit; but they do not hurt t)
      v = Math.max(v, this.expectedDamage(f, t, ab, id, false));
    }
    return v;
  },
  // Whether f has anything that would go straight through it, or take it off him
  infPierces(f) { return (f.wheel || 0) >= this.infLearns(f) || this.infOpener(f) || (f.abilities || []).some((k) => { const x = ABILITIES[k]; return x && (x.superTier || x.through || x.sever || x.worldPower || domainOf(x)) && (x.mp || 0) <= f.mp && !(f.cds?.[k] > 1); }); },
  // Whether t is the one his side is about to fell
  bearing(t, foes) { return t.hp < t.maxHp * 0.45 || foes.every((f) => f === t || f.hp >= t.hp); },
  // For the danger rating (rpg/threat.js): whether u has a way to open Infinity up: something that takes buffs off, a
  // domain, or Domain Amplification
  infOpener(u) {
    const takes = (L) => (L || []).some((K) => K.do?.some((D) => D.e === 'strip' || D.e === 'rob'));
    return takes(u.s?.art?.knacks) || !!u.s?.art?.genBanish || (u.abilities || []).some((id) => { const ab = ABILITIES[id]; return ab && (ab.dispel || ab.domain || takes(ab.kn) || ab.amplify); });
  },
  // For Auto (rpg/battleai.js): what Domain Amplification is worth to u now: a foe with Infinity on within a walk of him
  infOpens(u) {
    if (this.has(u, 'amplify')) return 0;
    const t = this.units.find((v) => v.inf && v.alive && this.hostile(u, v) && this.has(v, 'infinity') && !this.infDomain(v) && near(u, v) <= 1 + (u.moved ? 0 : u.s.move || 4));
    return t ? this.infBare(u, t) * 1.2 : 0;
  },
};

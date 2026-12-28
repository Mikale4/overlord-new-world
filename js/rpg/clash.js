// Domains against domains (#459, the owner: "The faster one wins the domain"). Four can lay a world of their own over the
// whole field: Gojo and Sukuna (rpg/combat.js jjOpen), Trap Trick (Wonderland, rpg/trickery.js) and Hellsing (Purgatory,
// rpg/revenant.js). There is one field and two sides to a fight, so it comes down to two of them:
//   - someone opens a domain. A foe who has one ready may answer with it there and then, out of turn. A person choosing
//     for that foe is asked (game/battleview.js askClash); Auto and everyone else answer when they are the faster.
//   - both were opened: the faster by the Speed stat (speedOf: haste and slow count) has the field, with all that domain
//     does. The slower one's fails: paid for, and nothing comes of it. As fast as each other: whoever opened first.
//   - a domain that stands is held the same way. A foe opens another over it only by being the faster (canUse says so).
// While a person is being asked, the battle waits with b.clash set: { uid, id, x, z, charge, ask: [uid], no: [owner], ai }.
// It is plain data, like the rest of a battle, so a fight between two players waits for the same answer on both games
// (game/coopbattle.js) and a fight taken up in the middle asks again.
import { ABILITIES } from '../data/abilities.js';

// the world an ability lays over the field: 'void', 'shrine', 'wonder', 'purgatory', or null
export const domainOf = (ab) => (!ab ? null : ab.domain || (ab.tk === 'wonder' ? 'wonder' : ab.hs === 'purgatory' ? 'purgatory' : null));
export const DOMAIN_NAMES = { void: 'Unlimited Void', shrine: 'Malevolent Shrine', wonder: 'Wonderland', purgatory: 'Purgatory' };
const num = (v) => Math.round(v * 10) / 10;

export const Clash = {
  // the domain that stands, whosever it is: { u, world, name }, or null
  domainUp() {
    const D = this.jjDom || this.hsDom || this.tkDom, u = D && this.units.find((v) => v.uid === D.uid);
    if (!u) return null;
    const world = this.jjDom ? D.world : this.hsDom ? 'purgatory' : 'wonder';
    return { u, world, name: D.name || DOMAIN_NAMES[world] };
  },
  // why u cannot open one now: a faster foe's stands (canUse)
  clashWhy(u) {
    const D = this.domainUp();
    return D && D.u.alive && D.u !== u && this.hostile(u, D.u) && this.speedOf(D.u) >= this.speedOf(u) ? `${D.name} holds: ${D.u.name} is faster` : null;
  },
  // the domain u could open this moment, out of turn: the greatest it has ready, or null
  clashReady(u) {
    if (!u.alive || u.stowed || u.prop || u.casting || this.disabled(u) || (!u.controlled && this.has(u, 'fear') && !this.has(u, 'rage'))) return null;
    const mine = u.abilities.filter((id) => domainOf(ABILITIES[id]));
    if (!mine.length) return null;
    const { acted, moved } = u;
    u.acted = u.moved = false; // (its last turn is over: what it did then is no matter now)
    try { return mine.filter((id) => !this.canUse(u, id)).sort((a, b) => (ABILITIES[b].mp || 0) - (ABILITIES[a].mp || 0))[0] || null; } finally { u.acted = acted; u.moved = moved; }
  },
  // the foes who could answer u's domain, the fastest first
  clashFoes(u) { return this.units.filter((v) => v !== u && this.hostile(u, v) && this.clashReady(v)).sort((a, b) => this.speedOf(b) - this.speedOf(a) || (a.uid < b.uid ? -1 : 1)); },
  clashFaster(v, u) { return this.speedOf(v) > this.speedOf(u); },
  // would it be thrown away? (the battle AI, which knows as well as anyone who is faster: battleai.js bestPlan)
  clashLoses(u) { return this.clashFoes(u).some((v) => this.clashFaster(v, u)); },
  // and a domain of your own side's that stands is left standing
  clashWaits(u) { const D = this.domainUp(); return !!D && !this.hostile(u, D.u); },
  // what to know before opening it: { bad, text }, or null (the battle view shows it with the skill and asks first)
  clashNote(u, id) {
    const ab = ABILITIES[id];
    if (!domainOf(ab)) return null;
    const v = this.clashFoes(u)[0], D = this.domainUp();
    if (v) {
      const theirs = ABILITIES[this.clashReady(v)].name, sp = `speed ${num(this.speedOf(v))} against ${num(this.speedOf(u))}`;
      return this.clashFaster(v, u) ? { bad: true, uid: v.uid, text: `${v.name} can answer with ${theirs} and is faster (${sp}): ${ab.name} would fail, and ${theirs} would take the field.` }
        : { uid: v.uid, text: `${v.name} can answer with ${theirs} but is not faster (${sp}): ${ab.name} would hold the field.` };
    }
    return D && D.u !== u && this.hostile(u, D.u) ? { text: `${u.name} is faster than ${D.u.name}: ${ab.name} takes the field from ${D.name}.` } : null;
  },

  // A domain is being opened (combat.js act). Nobody to answer: undefined, and it opens as it always did. Otherwise true:
  // it has been settled, or the battle waits for a person's answer (b.clash).
  clashAt(u, id, x, z, opts) {
    if (this.canUse(u, id) || !this.targetCells(u, id).some(([a, b]) => a === x && b === z)) return undefined;
    const ask = this.clashFoes(u).map((v) => v.uid);
    if (!ask.length) return undefined;
    this.clash = { uid: u.uid, id, x, z, charge: opts.charge || 0, ask, ai: false };
    return this.clashGoOn();
  },
  // whom a person chooses for (in a fight between players both games must see it alike, so there it is everyone's own)
  clashHand(v) { return !!v.controlled && !this.charmed(v) && !!(this.shared || this.manual?.()); },
  // who is being asked now: the first of those still to be asked, with the others the same player chooses for
  clashAsked() {
    const K = this.clash, all = K ? K.ask.map((uid) => this.units.find((v) => v.uid === uid)).filter((v) => v?.alive) : [];
    return all.length ? all.filter((v) => v.controlled === all[0].controlled && (!this.shared || v.owner === all[0].owner)) : [];
  },
  // the next to be asked: a person is waited for, anyone else answers now if it is the faster
  clashGoOn() {
    const K = this.clash;
    for (;;) {
      const L = this.clashAsked();
      if (!L.length) return this.clashSettle(null);
      if (this.clashHand(L[0])) return true; // (the view asks: game/battleview.js)
      if (this.clashFaster(L[0], this.units.find((v) => v.uid === K.uid))) return this.clashSettle(L[0]);
      K.ask = K.ask.filter((uid) => !L.some((v) => v.uid === uid));
    }
  },
  // The answer of whoever was asked: the uid of the one who opens theirs, '' to let it open, or null to be judged for
  // them as Auto would. Then the turn it broke into goes on, if nobody is choosing for that one.
  clashAnswer(by) {
    const K = this.clash, u = K && this.units.find((v) => v.uid === K.uid);
    if (!K) return false;
    const L = this.clashAsked(), v = by == null ? (L[0] && this.clashFaster(L[0], u) ? L[0] : null) : L.find((w) => w.uid === by);
    if (v) this.clashSettle(v); else { K.ask = K.ask.filter((uid) => !L.some((w) => w.uid === uid)); this.clashGoOn(); }
    if (K.ai && !this.clash) this.aiAfterClash(u);
    return true;
  },
  // v answers u's (null: nobody does)
  clashSettle(v) {
    const K = this.clash, u = this.units.find((w) => w.uid === K.uid), ab = ABILITIES[K.id];
    this.clash = null;
    if (!u?.alive || this.state !== 'active') return true;
    const open = () => this.act(u, K.id, K.x, K.z, { clash: true, ...(K.charge ? { charge: K.charge } : {}) });
    const id = v && this.clashReady(v);
    if (!id) return open();
    const A = ABILITIES[id], a = this.speedOf(u), b = this.speedOf(v), won = b > a ? v : u, lost = won === v ? u : v, failed = won === v ? ab.name : A.name;
    this.emit({ type: 'clash', uid: u.uid, by: v.uid, win: won.uid, a: { name: ab.name, world: domainOf(ab), speed: num(a) }, b: { name: A.name, world: domainOf(A), speed: num(b) },
      text: `${v.name} answers ${ab.name} with ${A.name}: domain against domain. ${a === b ? `They are as fast as each other (speed ${num(a)}), and ${u.name} was first` : `${won.name} is faster (speed ${num(Math.max(a, b))} against ${num(Math.min(a, b))})`}: ${failed} fails, and the field is ${won.name}'s.` });
    this.payFor(lost === u ? u : v, lost === u ? K.id : id, lost === u ? ab : A); // spent all the same
    if (won === u) return open();
    u.acted = true;
    const { acted } = v;
    this.payFor(v, id, A); // his own turn, when it comes, is still his to take
    this.act(v, id, v.x, v.z, { free: true, clash: true });
    v.acted = acted;
    if (this.state === 'active' && this.cur === u && u.alive && this.disabled(u)) this.endTurn(u); // (caught in it, there is no more to this turn)
    return true;
  },
  // the rest of a turn the battle AI was taking when it had to wait for an answer (battleai.js runAI)
  aiAfterClash(u) {
    if (this.state !== 'active' || this.cur !== u || !u.alive) return;
    this.runAI(u); // (it has acted: what is left is where to stand)
  },
};

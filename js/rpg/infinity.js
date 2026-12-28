// Gojo's Infinity in battle (the owner's rule, #457/#458; its words and what goes through it: data/infinity.js). A mixin on
// Battle (rpg/combat.js). It is on in every other round: the status `infinity`, or `infdown` in the rounds between.
// u.inf = { burnt }: the last round it is burnt out for, once his own domain has closed.
import { INF, infinityOn } from '../data/infinity.js';
import { ITEMS } from '../data/items.js';

const near = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z));

// What a unit made from a character starts with (combat.js unitFromChar)
export function infinityOf(c, u) {
  if (!u.passives?.includes('k_infinity')) return;
  u.inf = { burnt: 0 };
  u.statuses.push({ id: 'infinity', turns: 99, value: 0 });
}

export const Infinite = {
  // On or off, as the round has it (combat.js countRound, before every turn)
  infSync(t, text) {
    if (!t.inf || !t.alive) return;
    const on = infinityOn(this.round) && (this.round || 1) > (t.inf.burnt || 0), is = this.has(t, 'infinity');
    if (on === is && (on || this.has(t, 'infdown'))) return;
    t.statuses = t.statuses.filter((s) => s.id !== 'infinity' && s.id !== 'infdown');
    t.statuses.push({ id: on ? 'infinity' : 'infdown', turns: 99, value: 0 });
    this.emit({ type: 'infinity', uid: t.uid, [on ? 'back' : 'fall']: true, burnt: !!text, text: text || (on ? `${t.name}'s Infinity is on: nothing reaches him this round.` : `${t.name}'s Infinity is off this round.`) });
  },
  // His own domain has closed (combat.js jjEnd): without it for the rest of this round and all of the next
  infBurn(t) {
    if (!t?.inf || !t.alive) return;
    t.inf.burnt = (this.round || 1) + 1;
    const text = `${t.name}'s technique is burnt out. (No Infinity for the rest of this round and all of the next)`;
    if (this.has(t, 'infinity')) this.infSync(t, text); else this.emit({ type: 'text', text });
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
    if (src?.s?.art?.adaptMost && this.hostile(src, t) && (src.wheel || 0) < INF.wheel) {
      src.wheel = (src.wheel || 0) + 1;
      if (src.wheel === INF.wheel) this.emit({ type: 'callout', uid: src.uid, label: 'The wheel turns', text: `The wheel turns over ${src.name}. Infinity does not stop him any more.` });
    }
    return true;
  },
  // For Auto (rpg/battleai.js): what Domain Amplification is worth to u now: a foe with Infinity on within a walk of him
  infOpens(u) {
    if (this.has(u, 'amplify')) return 0;
    const t = this.units.find((v) => v.inf && v.alive && this.hostile(u, v) && this.has(v, 'infinity') && !this.infDomain(v) && near(u, v) <= 1 + (u.moved ? 0 : u.s.move || 4));
    return t ? this.dps(u) * 1.2 : 0;
  },
};

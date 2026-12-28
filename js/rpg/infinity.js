// Gojo's Infinity in battle (the owner's rule, #457; its numbers and its words: data/infinity.js). A mixin on Battle
// (rpg/combat.js). u.inf = { cap, down }: how much it holds (a share of full HP) and for how many turns it is gone once it
// has overloaded. It is the status `infinity` (value: the share it can still hold), or `infdown` while it is away.
import { INF, infHolds } from '../data/infinity.js';
import { ITEMS } from '../data/items.js';

const near = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z));

// What a unit made from a character starts with (combat.js unitFromChar)
export function infinityOf(c, u) {
  if (!u.passives?.includes('k_infinity')) return;
  u.inf = { cap: infHolds(c.classes?.gb_infinity, u.passives.includes('k_always_on')), down: u.passives.includes('k_leaves_it_running_overnight') ? INF.rest : INF.down };
  u.statuses.push({ id: 'infinity', turns: 99, value: u.inf.cap });
}

export const Infinite = {
  // Whether t stands in a domain that a foe of his has opened
  infDomain(t) {
    const foe = (D) => { const v = D && this.units.find((x) => x.uid === D.uid); return !!v && v.alive && v !== t && this.hostile(v, t); };
    return foe(this.jjDom) || (foe(this.tkDom) && this.tkDomLive()) || (foe(this.hsDom) && this.hsDomLive());
  },
  // What lets src past t's Infinity, in a word or two, or null (o: { sever } a blow that cuts space; ab: the ability)
  infPast(src, t, ab, o) {
    if (o?.sever || ab?.sever) return 'cuts space itself';
    if (ab?.worldPower || ab?.painting || (ab?.item && ITEMS[ab.item]?.worldItem)) return 'a World Item';
    if (this.infDomain(t)) return "inside a foe's domain";
    if (src && src !== t) {
      if (this.has(src, 'amplify') && near(src, t) <= 1) return 'Domain Amplification';
      if ((src.wheel || 0) >= INF.wheel) return `${src.name} has got used to it`;
      if (ab?.slay && this.has(src, 'eclipse')) return 'The Goal of All Life Is Death';
    }
    return null;
  },
  // Whether t's Infinity is up and stands between him and what src does
  infKeeps(src, t, ab, o) { return !!t.inf && t !== src && t.alive && !t.stowed && this.has(t, 'infinity') && !this.infPast(src, t, ab, o); },
  // An attack stopped. n: what it would have done (0 for one that does no harm); true if it was. What an ally sends his way
  // by mistake is stopped too, and takes nothing out of it.
  infStop(src, t, n, ab, o) {
    if (!this.infKeeps(src, t, ab, o)) return false;
    const s = this.stat(t, 'infinity'), foe = !src || this.hostile(src, t);
    const took = foe ? Math.max(INF.least, n / Math.max(1, t.maxHp)) : 0;
    s.value = Math.max(0, (s.value || 0) - took);
    const left = s.value > 0.0005 ? s.value / t.inf.cap : 0;
    this.emit({ type: 'infinity', uid: t.uid, src: src?.uid || null, took: Math.round(took / t.inf.cap * 100), left: Math.round(left * 100), text: `It stops in front of ${t.name}. (Infinity: ${Math.round(left * 100)}% left)` });
    if (foe && src?.s?.art?.adaptMost && (src.wheel || 0) < INF.wheel) {
      src.wheel = (src.wheel || 0) + 1;
      if (src.wheel === INF.wheel) this.emit({ type: 'callout', uid: src.uid, label: 'The wheel turns', text: `The wheel turns over ${src.name}. Infinity does not stop him any more.` });
    }
    if (left <= 0) this.infFall(t, t.inf.down, `${t.name}'s Infinity overloads! (It is down for ${t.inf.down} of his turns)`);
    return true;
  },
  // For Auto (rpg/battleai.js). What a blow worth e in harm is worth against Infinity while it is up: what it wears off it,
  // which is worth something, but less than the same harm done to him or to anybody else; never a kill.
  infWears(src, t, ab, e, hits) {
    if (this.infPast(src, t, ab) || !this.has(t, 'infinity')) return e;
    const left = this.stat(t, 'infinity').value * t.maxHp, n = Math.max(e, INF.least * t.maxHp * Math.min(hits, 4));
    return Math.min(Math.min(n, left) * 0.6 + (n >= left ? 8 : 0), t.hp * 0.9);
  },
  // ...and what Domain Amplification is worth to u now: a foe with Infinity up within a walk of him
  infOpens(u) {
    if (this.has(u, 'amplify')) return 0;
    const t = this.units.find((v) => v.inf && v.alive && this.hostile(u, v) && this.has(v, 'infinity') && !this.infDomain(v) && near(u, v) <= 1 + (u.moved ? 0 : u.s.move || 4));
    return t ? this.dps(u) * 1.2 : 0;
  },
  infFall(t, turns, text) {
    if (!t.inf) return;
    const was = this.stat(t, 'infdown');
    t.statuses = t.statuses.filter((s) => s.id !== 'infinity' && s.id !== 'infdown');
    t.statuses.push({ id: 'infdown', turns: Math.max(turns, was?.turns || 0), value: 0 });
    this.emit({ type: 'infinity', uid: t.uid, fall: true, text });
  },
  // After a turn of his (combat.js endTurn): back as soon as the time is up
  infBack(t) {
    if (!t.inf || !t.alive || this.has(t, 'infinity') || this.has(t, 'infdown')) return;
    t.statuses.push({ id: 'infinity', turns: 99, value: t.inf.cap });
    this.emit({ type: 'infinity', uid: t.uid, back: true, text: `${t.name}'s Infinity is back.` });
  },
};

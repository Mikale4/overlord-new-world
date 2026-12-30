// Mahoraga's own passives at work (data/general.js says what they are): what his class has taught him, worked into his body
// as he is called up, and what he does about what happens to him. Mixed into Battle (rpg/combat.js) like the rest. All of
// it is kept on him as plain numbers, for a battle played by two (rpg/battlepack.js).
import { ABILITIES, STATUS_NAMES } from '../data/abilities.js';
import { GENERAL } from '../data/general.js';
import { ADAPT_MOST } from '../data/linegifts.js';
import { artsOf } from './arts.js';

const near = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z));

// What u's class has taught z, whom u calls up: his numbers, and the marks the rest of this file goes by
export function generalTaught(u, z) {
  if (z.mid !== GENERAL.id) return z;
  const ids = (u.passives || []).filter((id) => ABILITIES[id]?.pet?.mods), on = ids.map((id) => ABILITIES[id].pet.mods);
  if (!on.length) return z;
  for (const m of on) if (m.hpPct) z.hp = z.maxHp = Math.max(1, Math.round(z.maxHp * (1 + m.hpPct)));
  const A = z.s.art = { ...z.s.art, ...artsOf(on) };
  if (A.genQuick) { A.adapt = A.genQuick; A.adaptMost = Math.round(GENERAL.quick / A.genQuick); }
  if (A.genPierce) { z.s.ignoreDef = (z.s.ignoreDef || 0) + A.genPierce; A.ignoreMdef = A.genPierce; }
  if (A.genMend) z.s.regen = A.genMend;
  if (A.genFirm) z.look = { ...z.look, scale: 1.12 };
  z.passives = [...(z.passives || []), ...ids];
  return z;
}

// The kinds of damage u's blows and spells do
const KINDS = new WeakMap(); // (by the list of what it can do)
function kindsOf(u) {
  const had = KINDS.get(u.abilities);
  if (had?.n === u.abilities.length && had.d === u.s.dtype) return had.k;
  const k = [...new Set([u.s.dtype, ...u.abilities.map((id) => ABILITIES[id]).filter((ab) => ab?.power).map((ab) => ab.dtype || u.s.dtype)])].filter((d) => d && d !== 'true');
  KINDS.set(u.abilities, { n: u.abilities.length, d: u.s.dtype, k });
  return k;
}

export const General = {
  // How many times over t is used to this kind of damage, and what share of it that takes off
  genSteps(t, dtype) { const A = t.s?.art; return A?.adapt ? Math.min(A.adaptMost || ADAPT_MOST, t.learnt?.[dtype] ?? (A.genAhead || 0)) : 0; },
  genUsed(t, dtype) { return (t.s?.art?.adapt || 0) * this.genSteps(t, dtype); },
  // ... all he is used to by now, for whoever looks him over (game/battleview.js): [[kind of damage, share]]
  genKnows(t) { return Object.keys(t.learnt || {}).map((k) => [k, this.genUsed(t, k)]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]); },
  // Shares the Answer: what the Mahoraga who stands for t knows of it, by the share of it he passes on
  genShared(t, dtype) {
    const g = this.units.find((v) => v.summoner === t.uid && v.alive && !v.stowed && v.side === t.side && v.s.art?.genShare);
    return g ? g.s.art.genShare * this.genUsed(g, dtype) : 0;
  },
  // For the AI (battleai.js expectedAs): how this kind of damage does on t beside the best u has for it. It settles which
  // blow to strike with, no more: weighed by the whole share he shrugs off, no blow seemed worth its while, and Gojo stood
  // there making himself ready turn after turn, when hitting him is still what wears him down
  genFresh(t, u, dtype) {
    if (dtype === 'true' || !(t.learnt || t.s?.art?.genAhead || this.anyShare)) return 1;
    const left = (d) => (1 - this.genUsed(t, d)) * (1 - (this.anyShare ? this.genShared(t, d) : 0));
    const mine = left(dtype);
    return 1 - GENERAL.heed * (1 - mine / Math.max(mine, ...kindsOf(u).map(left)));
  },
  // The wheel has turned (rpg/arts.js arHurt: a kind of damage he was not fully used to)
  genTurned(t) {
    const A = t.s?.art;
    if (!A || !t.alive || !(A.genHeal || A.genFury || A.genAgain)) return;
    t.turnedWheel = (t.turnedWheel || 0) + 1;
    if (A.genHeal) this.heal(t, Math.max(1, Math.round(t.maxHp * A.genHeal)), null);
    if (A.genAgain && t.turnedWheel % A.genAgain === 0 && (t.wheelAgain || 0) < GENERAL.agains && !this.disabled(t)) {
      t.wheelAgain = (t.wheelAgain || 0) + 1;
      t.ct = Math.max(0, t.ct) + 100; t.ocNow = true;
      this.emit({ type: 'callout', uid: t.uid, label: 'Skips Three Handles', text: `The wheel turns over ${t.name}, and he does not wait for his turn. (Skips Three Handles)` });
    }
  },
  // src has hurt t (combat.js damage)
  genHurt(t, src, amount, dtype, o) {
    if (!src || src === t || o.dot || !(amount > 0) || !this.hostile(src, t)) return;
    const A = src.s?.art;
    if (A?.genWhet) { const W = (src.whets ||= {}); W[t.uid] = Math.min(GENERAL.whets, (W[t.uid] || 0) + 1); }
    if (t.s?.art?.genChase && t.alive && near(src, t) > 1) t.farHurt = src.uid;
    if (A?.genSweep && !o.swept && this.state === 'active') for (const v of [...this.units]) {
      if (v === t || !v.alive || v.stowed || v.prop || v.spare === src.side || near(v, t) > 1 || !this.hostile(src, v)) continue;
      this.damage(v, Math.max(1, Math.round(amount * A.genSweep)), dtype, src, { swept: true, spell: o.spell });
    }
  },
  // What it adds to his blows (rpg/arts.js arMult)
  genMult(u, t, A, add) {
    if (A.genWhet) add(A.genWhet * (u.whets?.[t.uid] || 0), 'Cuts You to Measure');
    if (A.genFury) add(A.genFury * Math.min(GENERAL.furies, u.turnedWheel || 0), 'Every Lesson Is Paid Back');
    if (A.genBanish && (t.tags?.includes('undead') || t.tags?.includes('demon'))) add(A.genBanish, 'Made for Unmaking Devils');
  },
  // A blow of his has landed (combat.js resolveOn): the first in each of his turns takes a buff with it
  genTear(u, t) {
    if (!u.s.art?.genBanish || u !== this.cur || u.tore === (u.turnsTaken || 0) || !t.alive || !this.hostile(u, t)) return;
    const what = this.knOne(u, { e: 'strip', w: '!' }, { foe: t });
    if (!what) return;
    u.tore = u.turnsTaken || 0;
    this.emit({ type: 'callout', uid: u.uid, label: 'Made for Unmaking Devils', text: `${u.name}: Made for Unmaking Devils${what === true ? '' : ` (${what})`}.` });
  },
  // Never Catches the Same Cold: whether he has had this debuff already (combat.js applyStatus), and that he has it now
  genHad(t, id) { return !!t.s?.art?.genOnce && !!t.hadOnce?.[id]; },
  genHas(t, id) { if (t.s?.art?.genOnce && this.isBad(id)) (t.hadOnce ||= {})[id] = 1; },
  genShrug(t, id, ab) { if (!ab?.quiet) this.emit({ type: 'resist', uid: t.uid, text: `${t.name} has had that before: ${STATUS_NAMES[id] || id} does not land on him again. (Never Catches the Same Cold)` }); return false; },
  // Dies Badly (combat.js holdsOn). ev: the blow that would have done it
  genSave(t, ev) {
    const k = t.s?.art?.genLast;
    if (!k || t.diedBadly || t.stowed) return false;
    t.diedBadly = true;
    t.hp = Math.max(1, Math.round(t.maxHp * k));
    const d = ev?.dtype;
    if (d && d !== 'true') (t.learnt ||= {})[d] = t.s.art.adaptMost || ADAPT_MOST;
    this.emit({ type: 'callout', uid: t.uid, label: 'Dies Badly', text: `${t.name} should be dead. The wheel turns all the way round, and he is standing there with ${t.hp} HP. (Dies Badly)` });
    return true;
  },
  // Distance Is No Help: u's action is over, and it hurt t from further off than one cell (combat.js withCounters)
  genChase(u, t) {
    const far = t.farHurt === u.uid;
    if (t.farHurt) t.farHurt = null;
    if (!far || !t.alive || !u.alive || u.stowed || this.state !== 'active' || t.chased === (this.round || 1) || this.disabled(t) || this.has(t, 'dimlock') || !this.hostile(t, u)) return;
    if (near(u, t) > 1) {
      const c = this.knCell(u.x, u.z, 1);
      if (!c) return;
      t.x = c[0]; t.z = c[1];
      this.emit({ type: 'teleport', uid: t.uid, x: t.x, z: t.z, fx: 'shadow', text: `${t.name} is beside ${u.name}. (Distance Is No Help)` });
    }
    t.chased = this.round || 1;
    t.fx = Math.sign(u.x - t.x); t.fz = Math.sign(u.z - t.z);
    this.emit({ type: 'act', uid: t.uid, ability: 'attack', tx: u.x, tz: u.z, tuid: u.uid, anim: 'attack', react: 'counter', text: `${t.name} hits back!` });
    if (this.strike(t, u, ABILITIES.attack, 'attack', { physical: true }) != null && t.alive && u.alive) this.weaponRiders(t, u);
  },
};

// What the class tree's skills and passives do that the older ones never did (data/kitlang.js writes them): a skill
// that leaps from foe to foe, gives a friend another turn, drinks MP, grows with each ill on its target or trusts to
// luck; and passives that work while the battle goes on (ART_KEYS). Mixed into Battle (rpg/combat.js), like the race
// powers and the rest; everything here is asked by the ability's own fields (ab.kit) or by u.s.art.
import { ART_KEYS } from '../data/kitlang.js';
import { ABILITIES } from '../data/abilities.js';
import { clamp } from '../core/math.js';
import { purse } from './character.js';
import { ADAPT_MOST } from '../data/linegifts.js';
import { GENERAL } from '../data/general.js';

const near = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z));
const HOLD = new Set(['stun', 'sleep', 'charm', 'fear', 'frozen']); // never made to last longer
const BUFFS = new Set(['atk_up', 'def_up', 'mdef_up', 'eva_up', 'acc_up', 'haste', 'regen', 'empower', 'shield', 'bless', 'mindward', 'flameblade', 'rage', 'fortress', 'guard', 'hidden', 'masked']);
const DOTS = ['poison', 'burn', 'bleed'];
const ILLS = ['frozen', 'stun', 'sleep', 'charm', 'fear', 'root', 'slow', 'poison', 'burn', 'bleed', 'fester', 'blind', 'atk_down', 'def_down', 'mdef_down', 'mark', 'silence', 'wet'];
// The most one of these can come to, however many passives and copies add up
const CAP = { dmgRed: 0.35, cover: 0.3, hardy: 0.5, thrift: 0.5, fresh: 0.5, echo: 0.6, tenacity: 0.75, thorns: 0.6, inspire: 0.3, ailTurns: 2, first: 1, study: 0.3, swing: 0.3, reap: 0.3 };
const HARM = { slash: 'blades', pierce: 'points', blunt: 'blunt blows', cold: 'the cold', negative: 'negative energy', arcane: 'bare magic', sonic: 'loud noises', holy: 'holy light' };
// a vampire, or a werewolf: a person of that race, or one of the story's (data/monsters.js)
const KINDRED = { vampire: ['vampire_bride', 'shalltear'], werewolf: ['lupusregina'] };
const kindred = (t, k) => t.race === k || KINDRED[k]?.includes(t.mid);
export const PURSE = { from: 100, most: 10 }; // a philosopher's gild: from this much copper, a step each doubling, at most this many

// {passive: strength} of the battle passives switched on (character.js derived: the mods in force)
export function artsOf(on) {
  let out = null;
  for (const m of on) for (const k of ART_KEYS) if (m[k]) { out ||= {}; out[k] = (out[k] || 0) + m[k]; }
  for (const m of on) {
    if (m.ignoreMdef) { out ||= {}; out.ignoreMdef = Math.min(0.6, (out.ignoreMdef || 0) + m.ignoreMdef); }
    if (m.feud) { out ||= {}; out.feud ||= {}; for (const [k, v] of Object.entries(m.feud)) out.feud[k] = Math.max(out.feud[k] || 0, v); }
    if (m.spellBane) { out ||= {}; out.spellBane ||= {}; for (const [k, v] of Object.entries(m.spellBane)) out.spellBane[k] = (out.spellBane[k] || 0) + v; }
  }
  for (const m of on) if (m.knacks) { out ||= {}; out.knacks = [...(out.knacks || []), ...m.knacks]; } // (rpg/knacks.js)
  if (out) for (const k of Object.keys(out)) if (CAP[k]) out[k] = Math.min(out[k], CAP[k]);
  return out;
}

export const Arts = {
  art(u, k) { return u?.s?.art?.[k] || 0; },
  arIlls(t) { return ILLS.reduce((n, id) => n + (this.has(t, id) ? 1 : 0), 0); },
  // the best of what a body has: a race's or a craftsman's own power is worked with whatever they are best at (ab.best)
  arBest(u) { const s = u.s; return Math.max(s.matk || 0, s.natk || 0, s.heal || 0, s.pres || 0, s.patk || 0); },
  // the friends whose passives reach u
  arFriends(u, k, r) { let best = 0; for (const v of this.units) if (v !== u && v.alive && v.side === u.side && v.s.art?.[k] && near(u, v) <= r) best = Math.max(best, v.s.art[k]); return best; },
  arGild(u) {
    const n = u.side === 'ally' ? purse() : (u.lvl || 1) ** 2 * 4; // (a foe's or a stranger's: what one of their level carries)
    return clamp(Math.floor(Math.log2(Math.max(1, n) / PURSE.from)) + 1, 0, PURSE.most);
  },
  // What is added to a blow's multiplier (attackCalc), with the reasons the forecast shows: {m, notes}
  arMult(u, t, ab) {
    const A = u.s.art, notes = [];
    let m = 0;
    const add = (v, why) => { if (v) { m += v; notes.push(`${why} +${Math.round(v * 100)}%`); } };
    if (A) {
      const hp = u.hp / u.maxHp, th = t.hp / t.maxHp;
      if (A.lastStand) add(A.lastStand * (1 - hp), 'Wounded');
      if (A.opener && th >= 1) add(A.opener, 'Unhurt foe');
      if (A.finisher && th < 0.3) add(A.finisher, 'Finisher');
      if (A.exploit && this.arIlls(t)) add(A.exploit, 'Ailing foe');
      if (A.momentum) add(A.momentum * Math.min(5, Math.max(0, (u.turnsTaken || 1) - 1)), 'Momentum');
      if (A.packDmg) add(A.packDmg * Math.min(3, this.units.filter((v) => v.alive && v !== u && v.side === u.side && near(v, t) <= 1).length), 'Friends beside it');
      if (A.lone && !this.units.some((v) => v.alive && v !== u && v.side === u.side && near(v, u) <= 3)) add(A.lone, 'Alone');
      if (A.farDmg) add(A.farDmg * clamp(near(u, t) - 3, 0, 5), 'Distance');
      if (A.runDmg) add(A.runDmg * Math.min(5, u.ran || 0), 'Run-up');
      if (A.skillPct && ab !== ABILITIES.attack) add(A.skillPct, 'Skill');
      if (A.areaPct && (ab.aoe || ab.line || ab.cone)) add(A.areaPct, 'Area');
      if (A.bigDmg && t.hp > u.hp) add(A.bigDmg, 'Bigger foe');
      if (A.gild) add(A.gild * this.arGild(u), 'Purse');
      if (A.study && u.arFoe === t.uid) add(A.study * Math.min(5, u.arSame || 0), 'Studied foe');
      if (A.swing && u.arFoe && u.arFoe !== t.uid) add(A.swing * Math.min(5, (u.arSwing || 0) + 1), 'Another foe');
      if (A.spellBane && ab.stat) for (const [k, v] of Object.entries(A.spellBane)) if (t.tags?.includes(k)) add(v, `Bane of the ${k}`);
      if (A.feud) for (const [k, v] of Object.entries(A.feud)) if (kindred(t, k)) add(v, `Feud: ${k}s`);
      if (A.night && this.ctx.night) add(A.night, 'After dark');
      if (A.crowd) add(A.crowd * Math.min(4, this.units.filter((v) => v.alive && this.hostile(u, v) && near(v, u) <= 1).length), 'Surrounded');
      if (A.mana && u.maxMp > 0) add(A.mana * (u.mp / u.maxMp), 'Full of mana');
      if (A.spent && u.maxMp > 0) add(A.spent * (1 - u.mp / u.maxMp), 'Mana spent');
      if (A.dressed) add(A.dressed * Math.min(5, u.statuses.filter((s) => BUFFS.has(s.id)).length), 'Well buffed');
      if (A.proud && hp >= 0.9) add(A.proud, 'Unhurt');
      if (A.duel && !this.units.some((v) => v !== t && v.alive && v.side === t.side && near(v, t) <= 1)) add(A.duel, 'On its own');
      if (A.rooted && !u.moved && !(u.ran > 0)) add(A.rooted, 'Standing still');
      if (A.few) add(A.few * clamp(this.foesOf(u).length - this.units.filter((v) => v.alive && v.side === u.side).length, 0, 5), 'Outnumbered');
      if (A.small && t.hp < u.hp) add(A.small, 'Smaller foe');
      if (A.wade && (this.has(t, 'wet') || this.grid.water[this.idx(u.x, u.z)])) add(A.wade, 'In the wet');
      if (A.grave) add(A.grave * Math.min(5, this.corpses.length), 'The fallen');
      if (A.company) add(A.company * Math.min(4, this.units.filter((v) => v.alive && v.summoner === u.uid).length), 'Your summons');
      if (A.wall) add(Math.min(A.wall, A.wall * (u.s.def || 0) / (60 + (u.lvl || 1))), 'Weight of armour');
      if (A.reap) add(A.reap * Math.min(5, u.arFelled || 0), 'Harvest');
    }
    add(this.arFriends(u, 'inspire', 3), 'Inspired');
    if (ab.perIll) add(ab.perIll * this.arIlls(t), 'Debuffs');
    if (ab.gathers) add(this.infStored(u, ab), 'What Infinity has stopped'); // (rpg/infinity.js)
    if (A && u.mid === GENERAL.id) this.genMult(u, t, A, add); // (rpg/general.js)
    if (u.knNext || ab.kn) this.knMult(u, t, ab, add); // (rpg/knacks.js)
    return { m, notes };
  },
  // The share of a blow that is felt (damage)
  arTaken(t, src, o, dtype = null) {
    let k = 1;
    const A = t.s?.art;
    if (A?.dmgRed) k *= 1 - A.dmgRed;
    if (A?.adapt && dtype) k *= 1 - this.genUsed(t, dtype); // (rpg/general.js)
    if (this.anyShare && dtype) k *= 1 - this.genShared(t, dtype); // (what his Mahoraga is used to)
    if (A?.hardy) k *= 1 - A.hardy * (1 - t.hp / t.maxHp);
    if (!o.dot && !o.env) k *= 1 - this.arFriends(t, 'cover', 2);
    return k;
  },
  // Hurt (damage): a Survivor learns the kind of harm it was; an old enemy's wound will not close (data/linegifts.js)
  arHurt(t, src, dtype, o) {
    if (t.s?.art?.adapt && t.alive && dtype !== 'true') {
      const L = (t.learnt ||= {}), had = t.s.art.genAhead || 0, n = L[dtype] ?? had, most = t.s.art.adaptMost || ADAPT_MOST;
      if (n < most) { L[dtype] = n + 1; this.genTurned(t); if (n === had || n + 1 === most) this.emit({ type: 'text', uid: t.uid, text: `${t.name} is getting used to ${HARM[dtype] || dtype}: ${Math.round(t.s.art.adapt * (n + 1) * 100)}% less of it from now on.` }); }
    }
    const F = src?.s?.art?.feud;
    if (F && t.alive && !o.dot && !o.env && Object.keys(F).some((k) => kindred(t, k))) {
      const s = this.stat(t, 'feudwound');
      if (this.tkTurned(src, t, 'feudwound', 2)) return; // (Trap Trick, in her Wonderland)
      if (s) s.turns = Math.max(s.turns, 2); else { t.statuses.push({ id: 'feudwound', turns: 2, src: src.uid, fresh: this.isOpen(t) }); this.emit({ type: 'status', uid: t.uid, status: 'feudwound', text: `${t.name}'s wound will not close.` }); }
    }
  },
  // What a skill costs beyond MP and SP (canUse): null, or why it cannot be paid
  arWhy(u, ab) {
    if (ab.hpCost && u.hp <= Math.ceil(u.maxHp * ab.hpCost) + 1) return 'Not enough health';
    return null;
  },
  arPay(u, id, ab) {
    if (ab.hpCost) { const n = Math.min(u.hp - 1, Math.max(1, Math.round(u.maxHp * ab.hpCost))); u.hp -= n; this.emit({ type: 'text', uid: u.uid, text: `${u.name} pays ${n} health for it.` }); }
    if (id === 'attack') return;
    if (ab.draw && u.tk) this.tkDraw(u, ab.draw); // (Trap Trick's own: cards into her hand)
    const A = u.s.art;
    if (A?.thrift && ((ab.mp || 0) || (ab.sp || 0)) && this.rng.chance(A.thrift)) { u.mp = Math.min(u.maxMp, u.mp + (ab.mp || 0)); u.sp = Math.min(u.maxSp, u.sp + (ab.sp || 0)); this.emit({ type: 'callout', uid: u.uid, label: 'Free', text: `${u.name} does it for nothing.` }); }
    if (A?.fresh && u.cds[id] > 0 && !ab.uses && !ab.hard && this.rng.chance(A.fresh)) { u.cds[id] = 0; this.emit({ type: 'callout', uid: u.uid, label: 'Ready again', text: `${u.name} is ready to do that again.` }); }
  },
  // Who was struck last, and how many times, or how many different ones, in a row (study, swing)
  arStruck(u, t) {
    if (!this.hostile(u, t)) return;
    if (u.arFoe === t.uid) { u.arSame = (u.arSame || 0) + 1; u.arSwing = 0; } else { u.arSame = 1; u.arSwing = u.arFoe ? (u.arSwing || 0) + 1 : 0; }
    u.arFoe = t.uid;
  },
  // A blow has landed on t (resolveOn, once for all its hits): what the kit's own fields do after it. dealt: the harm done
  arAfterHit(u, t, ab, id, dealt) {
    if (ab.mpSteal && dealt > 0 && t.maxMp > 0) {
      const n = Math.min(t.mp || 0, Math.round(dealt * ab.mpSteal));
      if (n > 0) { t.mp -= n; u.mp = Math.min(u.maxMp, u.mp + n); this.emit({ type: 'text', uid: t.uid, text: `${u.name} drinks ${n} MP out of ${t.name}.` }); }
    }
    if (ab.burst && t.alive) {
      const on = t.statuses.filter((s) => DOTS.includes(s.id));
      const n = on.reduce((k, s) => k + Math.round(s.value || 3) * Math.max(1, s.turns), 0);
      if (n) { t.statuses = t.statuses.filter((s) => !DOTS.includes(s.id)); this.damage(t, n, 'true', u, { spell: true }); }
    }
    if (ab.pull && t.alive && this.hostile(u, t)) this.arPull(u, t, ab.pull);
    if (ab.delay && t.alive && this.hostile(u, t)) { t.ct = Math.max(0, t.ct - Math.round(100 * ab.delay * (t.boss ? 0.5 : 1))); this.emit({ type: 'text', uid: t.uid, text: `${t.name} loses time.` }); }
    if (ab.bounce && !this.bouncing) {
      this.bouncing = true;
      try {
        const hit = new Set([t.uid]);
        let from = t;
        for (let i = 0; i < ab.bounce && u.alive; i++) {
          const v = this.units.filter((w) => w.alive && !hit.has(w.uid) && this.hostile(u, w) && near(from, w) <= 3).sort((a, b) => near(from, a) - near(from, b))[0];
          if (!v) break;
          hit.add(v.uid);
          this.emit({ type: 'arc', uid: v.uid, from: from.uid, text: `It leaps to ${v.name}!` });
          this.resolveOn(u, v, ab, id, false);
          from = v;
        }
      } finally { this.bouncing = false; }
    }
  },
  // ---- what Auto makes of them (rpg/battleai.js actionValue), in points of health as everything there is ----
  // on a foe: exp, what the blow itself is expected to do
  arWorth(u, t, ab, exp, C) {
    let v = 0;
    if (ab.domain && t.inf && this.has(t, 'infinity')) v += this.infWorth(t, C) * 1.3; // (while it stands, everything goes straight through Infinity: rpg/infinity.js)
    const alive = exp < t.hp;
    if (ab.mpSteal && exp > 0 && t.maxMp > 0) v += Math.min(t.mp || 0, exp * ab.mpSteal, u.maxMp - u.mp + 10) * 0.6;
    if (ab.burst && alive) v += Math.min(t.hp - exp, t.statuses.filter((s) => DOTS.includes(s.id)).reduce((k, s) => k + (s.value || 3) * Math.max(1, s.turns), 0)) * 0.6; // (some of it would have come anyway)
    if (ab.delay && alive) v += this.dps(t) * ab.delay * (t.boss ? 0.5 : 1);
    if (ab.pull && alive && !t.boss && near(u, t) > 1) v += u.style === 'archer' || u.style === 'caster' ? 1 : 2 + ab.pull * 1.5;
    if (ab.kn) v += this.knValue(u, t, ab, exp, C); // (rpg/knacks.js)
    if (ab.bounce && exp > 0) { // the nearest others it can leap to
      const next = C.foes.filter((f) => f !== t && f.alive && near(f, t) <= 3).slice(0, ab.bounce);
      for (const f of next) v += Math.min(exp, f.hp) * 0.85;
    }
    return v;
  },
  // on a friend (or u): ills lifted, a turn given at once
  arBuffWorth(u, t, ab) {
    let v = 0;
    if (ab.amplify && t === u) v += this.infOpens(u); // Domain Amplification (rpg/infinity.js)
    if (ab.cleanse) for (const st of t.statuses) if (ab.cleanse.includes(st.id)) v += HOLD.has(st.id) ? this.dps(t) * Math.max(1, st.turns) : (st.value || 4) * Math.max(1, st.turns) * 0.8 + 2;
    if (ab.again && t !== u && !this.disabled(t)) v += this.dps(t) * 0.95;
    if (ab.draw && t === u && u.tk) v += Math.min(ab.draw, this.tkMax(u) - u.tk.hand.length) * this.dps(u) * 0.12;
    return v;
  },
  // what paying in blood costs u: more the more it is hurt already
  arPrice(u, ab) { const n = u.maxHp * ab.hpCost, f = u.hp / u.maxHp; return n * (f > 0.7 ? 0.35 : f > 0.4 ? 0.8 : 1.6); },
  // The skill or spell strikes a second time by itself, at half strength (its ills and its price come once)
  arEcho(u, t, ab, id, physical) {
    if (!t.alive || !u.alive || !this.hostile(u, t) || !this.rng.chance(this.art(u, 'echo'))) return;
    this.emit({ type: 'callout', uid: u.uid, label: 'Echo', text: `${ab.name} echoes!` });
    this.strike(u, t, ab, id, { physical, scale: 0.5 * (typeof ab.hits === 'number' ? ab.hits : 1) });
  },
  // Dragged toward u, cell by cell, as far as the ground allows (a boss stays where it is)
  arPull(u, t, n) {
    if (this.infKeeps(u, t)) return; // (rpg/infinity.js)
    if (t.boss || t.prop || t.s?.art?.genFirm || this.uqHas(t, 'dwarf')) { this.emit({ type: 'text', text: `${t.name} does not move.` }); return; }
    const path = [[t.x, t.z]];
    let x = t.x, z = t.z;
    for (let i = 0; i < n; i++) {
      if (Math.max(Math.abs(u.x - x), Math.abs(u.z - z)) <= 1) break;
      const nx = x + Math.sign(u.x - x), nz = z + Math.sign(u.z - z);
      if (!this.free(nx, nz) || (Math.abs(this.h(nx, nz) - this.h(x, z)) > 1 && !t.flying)) break;
      x = nx; z = nz; path.push([x, z]);
    }
    if (path.length < 2) return;
    t.x = x; t.z = z;
    this.emit({ type: 'push', uid: t.uid, path, text: `${t.name} is dragged in!` });
    const g = this.groundAt(x, z);
    if (g && (g.type === 'fire' || g.type === 'brambles')) this.hazard(t, g, true);
  },
  // A buff has been cast (actNow, once): ills lifted, another turn given
  arBlessed(u, ab, targets) {
    for (const t of targets) {
      if (!t.alive || this.hostile(u, t)) continue;
      if (ab.cleanse) t.statuses = t.statuses.filter((s) => !ab.cleanse.includes(s.id));
      if (ab.again && t !== u) { t.ct = Math.max(0, t.ct) + 100; t.ocNow = true; this.emit({ type: 'callout', uid: t.uid, label: 'Again!', text: `${t.name} takes another turn at once.` }); }
    }
  },
  // ---- A circle drawn now that goes off later (ab.later: Frieren's Spell Architect): it lies where it was drawn, and
  // goes off at the start of the caster's own turn, that many turns on, at whoever hostile stands in it then. It goes
  // with its caster if they fall first.
  arDraw(u, id, ab, tx, tz) {
    (this.circles ||= []).push({ uid: u.uid, id, x: ab.target === 'self' ? u.x : tx, z: ab.target === 'self' ? u.z : tz, r: ab.aoe || 0, in: ab.later });
    this.emit({ type: 'text', uid: u.uid, text: `${u.name} draws a circle and leaves it there. (${ab.name})` });
    this.emit({ type: 'ground' });
  },
  arCircles(u) {
    if (!this.circles?.length) return;
    const due = [];
    for (const c of this.circles) if (c.uid === u.uid && --c.in <= 0) due.push(c);
    if (!due.length) return;
    this.circles = this.circles.filter((c) => !due.includes(c));
    this.emit({ type: 'ground' });
    for (const c of due) {
      if (!u.alive || this.state !== 'active') return;
      const ab = { ...ABILITIES[c.id], later: 0 }, hit = this.units.filter((t) => t.alive && !t.stowed && this.hostile(u, t) && Math.max(Math.abs(t.x - c.x), Math.abs(t.z - c.z)) <= c.r);
      this.emit({ type: 'act', uid: u.uid, ability: c.id, tx: c.x, tz: c.z, tuid: hit[0]?.uid, anim: 'cast', text: `${u.name}'s circle goes off! (${ab.name})` });
      for (const t of hit) if (u.alive) this.resolveOn(u, t, ab, c.id, false);
      if (ab.ground) { const cells = []; for (let x = c.x - c.r; x <= c.x + c.r; x++) for (let z = c.z - c.r; z <= c.z + c.r; z++) cells.push([x, z]); this.addGround(cells, ab.ground[0], ab.ground[1], u); }
      this.checkEnd();
    }
  },
  arMarks() { const out = []; for (const c of this.circles || []) if (this.units.some((u) => u.uid === c.uid && u.alive)) for (let x = c.x - c.r; x <= c.x + c.r; x++) for (let z = c.z - c.r; z <= c.z + c.r; z++) if (this.inside(x, z)) out.push([x, z]); return out; },
  // a critical blow, a kill, a blow taken up close
  arCrit(u) { const n = this.art(u, 'critSp'); if (n) u.sp = Math.min(u.maxSp, u.sp + n); },
  arKill(u) { u.arFelled = (u.arFelled || 0) + 1; const k = this.art(u, 'killSp'); if (k) { u.sp = Math.min(u.maxSp, u.sp + Math.round(u.maxSp * k)); u.mp = Math.min(u.maxMp, u.mp + Math.round(u.maxMp * k)); } },
  arThorns(t, src, amount, o) {
    const k = this.art(t, 'thorns');
    if (!k || !src || src === t || !src.alive || o.dot || o.env || o.thorns || o.spell || near(src, t) > 1 || !this.hostile(src, t)) return;
    this.damage(src, Math.max(1, Math.round(amount * k)), 'pierce', t, { env: true, thorns: true, text: `${src.name} is hurt on ${t.name}'s thorns.` });
  },
  // An ill laid by src on t: how much likelier, how much longer, how much worse; how much less likely by t's tenacity
  arOdds(src, t, id) { return (1 + this.art(src, 'ailPct')) * (HOLD.has(id) || id === 'root' ? 1 - this.art(t, 'tenacity') : 1); },
  arTurns(src, id) { return HOLD.has(id) || id === 'root' ? 0 : this.art(src, 'ailTurns'); },
  arDot(src, id) { return DOTS.includes(id) ? 1 + this.art(src, 'dotPct') : 1; },
  // A battle begins (or someone joins it): who is quick off the mark; what a summoner's creatures are
  arJoin(u) { this.knJoin(u); if (u.s?.art?.cover) this.anyCover = true; if (this.art(u, 'first') && !u.arFirst) { u.arFirst = true; u.ct = Math.max(u.ct, 95); } },
  arSummoned(u, z) { const k = this.art(u, 'summonPct'); if (k) { z.maxHp = Math.round(z.maxHp * (1 + k)); z.hp = z.maxHp; z.s.dmg = z.s.dmg.map((v) => v * (1 + k)); z.s.matk = Math.round(z.s.matk * (1 + k)); } },
};

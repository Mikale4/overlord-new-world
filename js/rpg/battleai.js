// Battle AI: how every computer-run unit fights — enemies, companions left to "act alone", and the
// whole party in Auto mode. Each turn it weighs every (where to stand, what to do, at whom) option in
// one currency, HP: damage it expects to deal, damage it expects to prevent, healing it gives, minus
// the danger of where it ends up and the MP/SP/items it spends. Danger comes from a map of every cell
// each foe could hit next turn and how hard.
//
// Roles come from the unit's class (traits.js charAI) or monster temperament:
//   skirmish  — bows and wands: shoot from range, back off from melee, take high ground, set Overwatch
//   caster    — spellcasters: keep distance, cast without moving (Spell Focus), area spells away from allies
//   support   — healers: heal by urgency, bless and protect, smite from the back row
//   defender  — fighters/knights: stand between the foe and the soft back line, taunt, guard, shove
//   brute     — warriors: charge in, cleave crowds, rage
//   flanker   — thieves/monks: strike from behind, chain combos, slip away after hitting
// Party members (side 'ally', characters) also use the party's items: potions when hurt, mana and
// stamina when dry, antidotes on poison, thrown flasks on crowds, scrolls, and a smoke pellet when the
// fight is lost.
import { PURGATORY } from '../data/hellsing.js';
import { ABILITIES, isSpellAb } from '../data/abilities.js';
import { ITEMS, flaskHurts, flaskDamage } from '../data/items.js';
import { CLOCK } from '../data/tombkits.js';
import { TURNED } from '../data/trick.js';
import { ELEMENTS, FORM, formHit } from '../data/wyrm.js';
import { saviorMul, saviorLastMul } from '../data/canon_items.js';
import { traitN, stackChance, encoreCut } from './traits.js';
import { BREAKS } from '../data/spiritualist.js';
import { domainOf } from './clash.js';
import { INF_SAY } from '../data/infinity.js';
import { fartherBy } from '../data/reach.js';

const cheb = (ax, az, bx, bz) => Math.max(Math.abs(ax - bx), Math.abs(az - bz));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DISABLING = new Set(['stun', 'sleep', 'charm', 'frozen']);
// damage buffs a unit puts on itself: weighed by its look at its next turns (lookahead), not by statusValue
const LOOK = new Set(['atk_up', 'rage', 'bless', 'acc_up', 'flameblade']);
const LOOK_TURNS = 3, LOOK_KEEP = 0.88; // how many of its next turns, and how much each turn further off counts
export const isWeaponShot = (u, ab, id, t) => ab.kind === 'ranged' || (((ab.range === 'weapon' && u.s.ranged) || (id === 'attack' && u.s.ranged)) && !(u.s.both && t && cheb(u.x, u.z, t.x, t.z) <= 1)); // (a hand axe or a staff up close is no shot)

// keep: how far from the nearest foe it likes to end a turn; fear: how much it weighs danger; after:
// whether it moves after acting (shoot, then back off).
const ROLES = {
  skirmish: { keep: 3, fear: 1.2, after: true, ranged: true },
  caster: { keep: 3, fear: 1.3, after: true, ranged: true },
  support: { keep: 3, fear: 1.3, after: true, ranged: true },
  flanker: { keep: 0, fear: 0.55, after: true },
  defender: { keep: 0, fear: 0.25, after: false, contact: 3 },
  brute: { keep: 0, fear: 0.15, after: false, contact: 3 },
  pack: { keep: 0, fear: 0.3, after: false, contact: 2 },
  coward: { keep: 2, fear: 1, after: true },
  relentless: { keep: 0, fear: 0, after: false, contact: 2 },
  balanced: { keep: 0, fear: 0.45, after: false, contact: 1 },
};

export const BattleAI = {
  role(u) {
    const r = ROLES[u.style] || ROLES.balanced;
    if (u.s.ranged && !r.ranged) return ROLES.skirmish;
    // a caster, healer or singer whose MP has run dry, with no bow or gun, has only its blade left: it closes in
    if (r.ranged && !u.s.ranged && u.kind === 'char' && !(u.abilities || []).some((id) => { const ab = ABILITIES[id]; return id !== 'attack' && ab && ab.kind !== 'passive' && ((ab.mp || 0) <= u.mp) && ((ab.sp || 0) <= u.sp) && ((ab.mp || 0) > 0 || ab.range > 1); })) return ROLES.balanced;
    return r;
  },
  // Party characters plan with full care; most monsters with a little less (they are not all tacticians).
  // On Easy (rpg/difficulty.js) every foe plans as the plainer monsters do, the story's and the bosses too.
  smart(u) { return !u.easyAI && (u.side === 'ally' || u.boss || u.traits.has('focus') || u.kind === 'char'); },

  // ------------------------------------------------------------ estimates
  // Expected damage of one plain Attack by a on t: what a counter-attack deals (combat.js resolveOn answers with a plain
  // blow, main hand only).
  plainHit(a, t) {
    const [lo, hi] = a.s.dmg;
    const phys = ((lo + hi) / 2 + (a.s.atkFlat || 0)) * (1 + (a.s.atkPct || 0)) * (1 + (a.s.train?.hit || 0)) * 20 / (20 + Math.max(0, t.s.def)) * Math.max(0, t.resist?.[a.s.dtype] ?? 1);
    const hit = clamp(a.s.acc - t.s.eva, 5, 98) / 100;
    const v = phys * hit * (1 + (a.s.crit || 0) / 100 * ((a.s.critMult || 1.5) - 1));
    return (t.s.nullify && a.lvl < t.s.nullify ? v * 0.1 : v) * (a.foeK || 1) * this.ramp * (t.inf || this.infOut ? this.infWall(a, t) : 1); // a foe the world's difficulty made harder (or softer)
  },
  // Expected damage of one plain attack (or its best ready damaging skill) by a on t. The skills count every blow they
  // strike: Sixfold Slash is six cuts at 55%, not one (a fighter whose damage is all in its weapon arts was rated by its
  // plain swing, so a buff on it, or a stun on it, was worth a third of what it is).
  expectedHit(a, t, out = null) {
    // what t takes from a kind of harm: nothing from what it drinks in (a wraith's touch on a lich)
    const takes = (dtype) => Math.max(0, t.resist?.[dtype] ?? 1);
    const k = (a.foeK || 1) * this.ramp;
    const wall = t.inf || this.infOut ? this.infWall(a, t) : 1; // Gojo's Infinity: how much of what does not go past it gets through (rpg/infinity.js)
    let best = this.plainHit(a, t) / k * (a.s.shot?.burst ? a.s.shot.burst * a.s.shot.burstK : 1) * (1 + (a.s.heft?.flurry || 0));
    if (out) { out.spell = false; out.id = 'attack'; }
    const [lo, hi] = a.s.dmg;
    const crit = (bonus) => 1 + ((a.s.crit || 0) + bonus) / 100 * ((a.s.critMult || 1.5) - 1);
    for (const id of a.abilities || []) {
      const ab = ABILITIES[id];
      if (!ab?.power || (ab.mp || 0) > a.mp || ab.kind === 'heal' || ab.kind === 'summon') continue;
      const hits = ab.hits === 'missiles' ? clamp(1 + Math.floor(((a.castL ?? a.lvl) - 1) / 4), 1, 5) : ab.hits || 1;
      let v;
      let spell = false;
      if (ab.stat) { v = ((ab.base || 0) + ab.power * (a.s[ab.stat] || 0)) * 22 / (22 + t.s.mdef) * 0.9 * hits * (1 + this.trainOf(a, ab)) * takes(!ab.dtype || ab.dtype === 'weapon' ? a.s.dtype : ab.dtype); spell = ab.sure ? 'sure' : true; }
      else if (ab.kind === 'melee' || ab.kind === 'ranged') {
        // a weapon art: only one it could use now (SP, cooldown, a once-a-battle art not yet spent, the right weapon)
        if ((ab.sp || 0) > a.sp || a.cds?.[id] > 0 || (ab.uses && (a.uses?.[id] || 0) >= ab.uses) || ab.superTier) continue;
        if (a.kind === 'char' && this.gearNeeds?.(a, ab.requires)) continue;
        const def = Math.max(0, t.s.def) * (1 - Math.min(1, (ab.ignoreDef || 0) + (a.s.ignoreDef || 0)));
        const hit = ab.sure ? 1 : clamp(a.s.acc + (ab.acc || 0) - t.s.eva, 5, 98) / 100;
        v = ((lo + hi) / 2 + (a.s.atkFlat || 0)) * ab.power * (1 + (a.s.atkPct || 0)) * (1 + (a.s.train?.hit || 0)) * 20 / (20 + def) * hit * crit(ab.critBonus || 0) * hits * (1 + (ab.aoe || ab.line ? 0 : a.s.heft?.flurry || 0)) * takes(!ab.dtype || ab.dtype === 'weapon' ? a.s.dtype : ab.dtype);
        if (t.s.nullify && a.lvl < t.s.nullify) v *= 0.1;
      } else continue;
      if (this.infOut && this.infFar(a, t, ab)) v = 0;
      else if (wall < 1 && this.infKeeps(a, t, ab) && this.knBared(a, t, ab, () => this.infKeeps(a, t, ab))) v *= wall;
      if (v > best) { best = v; if (out) { out.spell = spell; out.id = id; } }
    }
    return best * k;
  },
  // Of the harm coming at t before its next turn, the share that is blows (a weapon's, or an art's) rather than spells,
  // and of the spells, the share that can miss at all: dodging and armour are worth that much (Evasion against an elder
  // lich's Magic Arrows, which never miss, is a turn thrown away).
  harmSplit(t) {
    let all = 0, blows = 0, sure = 0;
    for (const f of this.units) {
      if (!f.alive || !this.hostile(f, t) || this.disabled(f)) continue;
      const reach = (f.s.ranged ? f.s.range : 1) + this.moveRange(f);
      if (cheb(f.x, f.z, t.x, t.z) > reach) continue;
      const o = { spell: false }, e = this.expectedHit(f, t, o);
      all += e;
      if (!o.spell) blows += e; else if (o.spell === 'sure') sure += e;
    }
    return all > 0 ? { blows: blows / all, sure: sure / all } : { blows: 1, sure: 0 };
  },
  // The chance t answers an attack on it with a counter-attack (combat.js counterBlow), if its weapon reaches the
  // attacker: its own (a sword master's domain, a trait) plus On Guard's, once for each attack, landed or dodged.
  counterChance(t) {
    if (this.disabled(t)) return 0;
    const g = this.stat(t, 'guard');
    return clamp((t.s.counter || 0) + (g ? g.value || 0.5 : 0), 0, 1);
  },
  // How many blows f's attack on t is likely to land: a plain Attack and its off-hand follow-up, or a many-cut art it
  // has ready (it might well use it). With `swings`, every blow struck, landed or not (what a counter answers).
  blowsAt(f, t, swings = false) {
    const hit = clamp(f.s.acc - t.s.eva - (this.stat(t, 'eva_up')?.value || 0), 5, 98) / 100;
    let n = 1 + (f.s.offhand ? 0.8 : 0);
    for (const id of f.abilities || []) {
      const ab = ABILITIES[id];
      if (ab?.kind === 'melee' && typeof ab.hits === 'number' && ab.hits > 1 && (ab.sp || 0) <= f.sp && !(f.cds?.[id] > 0)) n = Math.max(n, ab.hits * 0.6);
    }
    return swings ? n : n * hit;
  },
  // How far off f attacks from: its weapon's reach, or its longest spell or shot that harms (a mage with a staff casts
  // from afar; a charge, like any blow, lands from beside you). [least, most]
  attackReach(f) {
    let mx = f.s.range || 1;
    for (const id of f.abilities || []) { const ab = ABILITIES[id]; if (ab?.power && typeof ab.range === 'number' && ab.target !== 'self' && ab.kind !== 'melee' && !ab.charge) mx = Math.max(mx, this.abilityRange(f, ab)[1]); }
    return [f.s.ranged ? f.s.minRange || 0 : 0, mx];
  },
  // Whether t could answer f's next attack on it (combat.js answers): f strikes from beside t if it fights up close,
  // otherwise from where it stands or the edge of its reach; t answers if its own weapon reaches that far.
  answersNext(t, f) {
    const [mn, mx] = this.attackReach(f), dd = clamp(cheb(f.x, f.z, t.x, t.z), Math.max(1, mn), mx);
    return dd >= (t.s.minRange || 0) && dd <= (t.s.range || 1);
  },
  // What being On Guard (or more so: Mind's Eye, Instant Counter) is worth to t until its next turn: each attack on it,
  // landed or dodged, can be answered once if t's weapon reaches the attacker, so it is worth the counters it can expect
  // from the foes that will come at it: surely the ones it has taunted, otherwise a share of each one in reach. A flat
  // 2 HP before, so a sword master never closed his eyes to wait for the blows.
  guardValue(t, gv, turns, C) {
    const g = this.stat(t, 'guard'), had = g ? g.value || 0.5 : 0, base = t.s.counter || 0;
    const gain = clamp(base + Math.max(had, gv || 0.5), 0, 1) - clamp(base + had, 0, 1);
    if (gain <= 0) return 0;
    let s = 0;
    for (const f of C.foes) {
      if (!f.alive || this.disabled(f) || this.feeds(t, f) || !this.answersNext(t, f)) continue;
      const reach = this.moveRange(f) + this.attackReach(f)[1], d = cheb(f.x, f.z, t.x, t.z);
      if (d > reach) continue;
      const tn = this.stat(f, 'taunt');
      let p;
      if (tn) p = tn.src === t.uid ? 0.95 : 0.05;
      else {
        let n = 0;
        for (const v of C.friends) if (v.alive && cheb(f.x, f.z, v.x, v.z) <= reach) n++;
        p = Math.min(1, (d <= 1 ? 1.3 : 1) / Math.max(1, n));
      }
      s += p * gain * this.plainHit(t, f);
    }
    return s * Math.min(turns || 1, 2) * 0.9;
  },
  // The most On Guard t could have on its next turn: a guard art ready by then that it could still pay for after spending
  // `spent` SP now (Taunt now, Mind's Eye next turn).
  plannedGuard(t, spent = 0) {
    let best = 0;
    const sp = t.sp - spent + Math.max(1, Math.round((t.maxSp || 0) * 0.06));
    for (const id of t.abilities || []) {
      const ab = ABILITIES[id];
      if (!ab || ab.target !== 'self' || (t.cds?.[id] || 0) > 1 || (ab.sp || 0) > sp || (ab.mp || 0) > t.mp) continue;
      for (const [sid, , , val] of ab.selfStatus || []) if (sid === 'guard') best = Math.max(best, val || 0.5);
    }
    return best;
  },
  // Rough damage a unit deals in a turn against a typical target.
  dps(a) {
    if (!a._dps || a._dpsTurn !== this.turnKey) {
      const dummy = { s: { def: 6, mdef: 5, eva: 12, nullify: 0 } };
      a._dps = this.expectedHit(a, dummy); a._dpsTurn = this.turnKey;
    }
    return a._dps;
  },
  // What a can do in a turn to the foes actually in this fight, at best (what a buff on it is worth): not against a
  // soft practice target, since a ghost cleric's negative energy mends the walking dead it is aimed at.
  dpsVs(a, foes) {
    if (!foes?.length) return this.dps(a);
    if (a._dpsV == null || a._dpsVTurn !== this.turnKey) {
      let m = 0;
      for (const f of foes) if (f.alive) m = Math.max(m, this.expectedHit(a, f));
      a._dpsV = m; a._dpsVTurn = this.turnKey;
    }
    return a._dpsV;
  },
  // How many more rounds the foes are likely to last against everyone on this side: a damage buff pays only while there
  // is something left to hit (a haste cast on the last half-dead zombie wins nothing).
  fightLeft(C) {
    if (C.left == null) {
      if (!C.foes?.length || !C.friends?.length) return (C.left = 9);
      const pool = C.foes.reduce((s, f) => s + Math.max(0, f.hp), 0);
      const dmg = C.friends.reduce((s, f) => s + (this.disabled(f) ? 0 : this.dpsVs(f, C.foes)), 0);
      C.left = dmg > 0 ? pool / dmg : 9;
    }
    return C.left;
  },
  // Damage foes could do to t next turn if it stays near where it is (for heals and buffs on allies).
  threatTo(t) {
    let s = 0;
    for (const f of this.units) {
      if (!f.alive || !this.hostile(f, t) || this.disabled(f)) continue;
      const reach = (f.s.ranged ? f.s.range : 1) + this.moveRange(f);
      if (cheb(f.x, f.z, t.x, t.z) <= reach) s += this.expectedHit(f, t);
    }
    return s;
  },
  // How much foe f wants to strike each of C.friends it could reach before its next turn, as its own turn weighs them
  // (actionValue): what it can do to them and how much it wants them down (threat). Nobody it cannot hurt is wanted at
  // all (a lich's negative energy on a ghost); one it would have to walk up to (hidden, or in smoke, from a caster or a
  // bow) is wanted much less; a taunted foe still goes for others, at a third of the want (actionValue).
  aimWants(f, C) {
    C.wants ||= new Map();
    let w = C.wants.get(f);
    if (w) return w;
    w = [];
    C.wants.set(f, w);
    if (!f.alive || this.disabled(f)) return w;
    let R = f.s.ranged ? f.s.range : f.s.range || 1, far = !!f.s.ranged;
    for (const id of f.abilities || []) { const ab = ABILITIES[id]; if (ab?.power && typeof ab.range === 'number' && (ab.mp || 0) <= f.mp) { R = Math.max(R, this.abilityRange(f, ab)[1]); if (ab.range > 1) far = true; } }
    const reach = R + (this.has(f, 'root') ? 0 : this.moveRange(f));
    const tn = this.stat(f, 'taunt'), taunter = tn && this.units.find((v) => v.uid === tn.src && v.alive);
    for (const v of C.friends || this.units) {
      if (!v.alive || !this.hostile(f, v)) continue;
      const d = cheb(f.x, f.z, v.x, v.z);
      if (d > reach) continue;
      const e = this.expectedHit(f, v);
      if (e <= 0) continue;
      let x = (Math.min(e, v.hp) + (e >= v.hp ? 12 + this.dps(v) : 0)) * clamp(1 + this.threat(f, v) / 80, 0.5, 2);
      if (far && d > 1 && (this.has(v, 'hidden') || this.groundAt(v.x, v.z)?.type === 'smoke')) x *= 0.3;
      if (taunter && v !== taunter) x *= 0.3;
      w.push([v, x]);
    }
    return w;
  },
  // Who foe f is likely to strike on its next turn, and how likely: one of them a turn, not all of them. (Every buff and
  // ward on a friend was weighed against every foe's blow on them at once, as if the whole enemy line struck each of
  // them every turn, so against foes that hit hard and could hardly be hurt, Auto spent turn after turn on Guard,
  // Fortress, Smoke Bomb and songs instead of fighting.) A foe with a spell or art that strikes many at once is likelier
  // to catch any one of them.
  aimOf(f, C) {
    C.aim ||= new Map();
    let m = C.aim.get(f);
    if (m) return m;
    m = new Map();
    C.aim.set(f, m);
    const w = this.aimWants(f, C), tot = w.reduce((s, [, x]) => s + x, 0);
    if (!tot) return m;
    const splash = (f.abilities || []).some((id) => { const ab = ABILITIES[id]; return ab?.power && (ab.aoe || ab.line) && (ab.mp || 0) <= f.mp && (ab.sp || 0) <= f.sp && !(f.cds?.[id] > 0); });
    for (const [v, x] of w) m.set(v, Math.min(1, x / tot * (splash && w.length > 1 ? 1.3 : 1)));
    return m;
  },
  // What the foes are likely to land on t before its next turn, foe by foe: { f, e: that foe's share of its blow on t,
  // spell: whether the blow is a spell (and 'sure' if it cannot miss), single: whether it is aimed at t alone (Guard
  // takes it), far: aimed at t alone from further than the next cell (smoke and Hidden stop it; a burst of negative
  // energy round a lich that has walked up to you, they do not) }.
  harmOn(t, C) {
    const out = [];
    for (const f of C.foes) {
      const p = this.aimOf(f, C).get(t) || 0;
      if (!p) continue;
      const o = { spell: false }, e = this.expectedHit(f, t, o);
      if (e <= 0) continue;
      const ab = ABILITIES[o.id], single = o.id === 'attack' || !(ab?.aoe || ab?.line);
      let far = single && (o.id === 'attack' ? !!f.s.ranged : ab?.target !== 'self' && (typeof ab?.range === 'number' ? ab.range > 1 : !!f.s.ranged)) ? 1 : 0;
      // its best is a burst it must walk up for, on a cooldown: on the turns between, it shoots or casts from where it is
      if (!far && (f.s.ranged || (f.abilities || []).some((id) => { const x = ABILITIES[id]; return x?.power && x.target === 'enemy' && !x.aoe && typeof x.range === 'number' && x.range > 1 && (x.mp || 0) <= f.mp; }))) far = 0.5;
      out.push({ f, e: e * p, spell: o.spell, single: single ? 1 : far, far });
    }
    return out;
  },
  incoming(t, C) { return this.harmOn(t, C).reduce((s, h) => s + h.e, 0); },
  // What foe f is likely to do to this side on its next turn: what a stun, a sleep, a root or a fear on it saves. (It
  // was what f would do to a practice dummy with almost no armour, so a level-78 lich's spells were weighed as if they
  // struck a peasant, and every Entangle, song and taunt aimed at it looked worth ten blows.)
  foeOutput(f, C) {
    const m = this.aimOf(f, C);
    let s = 0;
    for (const [v, p] of m) s += p * this.expectedHit(f, v);
    if (m.size) return s;
    // nobody in its reach this turn: what it will do once it gets there
    let best = 0;
    for (const v of C.friends || this.units) if (v.alive && this.hostile(f, v)) best = Math.max(best, this.expectedHit(f, v));
    return best * 0.5;
  },
  // For every cell: how much damage the foes could put into u there before its next turn. A foe strikes one of those
  // it can reach, so u's share of its blow is how much it wants u against how much it wants the others in its reach
  // (aimWants); one fighting hand to hand goes for the nearest, so those standing between it and the cell share more.
  // (Each foe's whole blow, shared only with those standing closer to it, had every cell next to a foe looking twice
  // as deadly as it was: Clementine on Auto buffed herself at the back rather than step up and strike.)
  dangerMap(u, foes, C = null) {
    const g = this.grid, map = new Float32Array(g.w * g.h);
    for (const f of foes) {
      if (!f.alive || this.disabled(f)) continue; // stunned, asleep or charmed: no threat next turn
      const est = this.expectedHit(f, u);
      if (est <= 0) continue;
      let wu = 1, near = [];
      if (C) {
        const tn = this.stat(f, 'taunt');
        wu = (Math.min(est, u.hp) + (est >= u.hp ? 12 + this.dps(u) : 0)) * clamp(1 + this.threat(f, u) / 80, 0.5, 2) * (tn && tn.src !== u.uid && this.units.some((v) => v.uid === tn.src && v.alive) ? 0.3 : 1);
        near = this.aimWants(f, C).filter(([v]) => v !== u).map(([v, x]) => [cheb(v.x, v.z, f.x, f.z), x]);
      }
      const sm = f.moved, se = f.extraMove;
      f.moved = false; f.extraMove = 0;
      const reach = this.has(f, 'root') ? [{ x: f.x, z: f.z }] : [...this.reachable(f).values()];
      f.moved = sm; f.extraMove = se;
      let R = f.s.ranged ? f.s.range : (f.s.range || 1);
      for (const id of f.abilities || []) { const ab = ABILITIES[id]; if (ab?.power && typeof ab.range === 'number' && (ab.mp || 0) <= f.mp) R = Math.max(R, this.abilityRange(f, ab)[1]); }
      const hit = new Uint8Array(g.w * g.h);
      for (const n of reach) {
        for (let z = Math.max(0, n.z - R); z <= Math.min(g.h - 1, n.z + R); z++) for (let x = Math.max(0, n.x - R); x <= Math.min(g.w - 1, n.x + R); x++) hit[z * g.w + x] = 1;
      }
      // a foe goes for whoever is nearest: friends standing between it and a cell share the blows
      const fd = C ? null : this.units.filter((v) => v.alive && v !== u && v.side === u.side && !v.summoner).map((v) => cheb(v.x, v.z, f.x, f.z));
      const melee = !f.s.ranged && !(f.abilities || []).some((id) => { const x = ABILITIES[id]; return x?.power && typeof x.range === 'number' && x.range > 1 && (x.mp || 0) <= f.mp; });
      for (let i = 0; i < hit.length; i++) if (hit[i]) {
        const d = cheb(i % g.w, (i / g.w) | 0, f.x, f.z);
        if (C) {
          let others = 0;
          for (const [e, x] of near) others += melee && e > d ? x * 0.5 : x;
          map[i] += est * wu / (wu + others);
          continue;
        }
        let closer = 0; for (const e of fd) if (e < d) closer++;
        map[i] += est / (1 + closer * 0.6);
      }
    }
    return map;
  },
  // Chance a status lands, as applyStatus works it out.
  landChance(src, t, ch, sid, ab) {
    if (ab?.below && t.lvl >= ab.below && this.hostile(src, t)) return 0; // Command Mantra: too strong to be ordered
    if (this.has(t, 'wideawake') && (sid === 'stun' || sid === 'sleep' || sid === 'frozen')) return 0;
    if (this.genHad(t, sid)) return 0; // (rpg/general.js)
    if ((this.infOut && this.infFar(src, t, ab)) || (t.inf && this.hostile(src, t) && this.infShuts(src, t, ab))) return 0; // (it would never get there, or come straight back: rpg/infinity.js)
    return clamp(this.landOdds(src, t, ch, sid, ab), 0, 1) * (this.tkDom && TURNED[sid] && this.hostile(src, t) && this.tkDomOwn(t) ? 0.35 : 1); // (Trap Trick in her Wonderland: half of them turn to her good, which costs something besides)
  },
  // What putting status sid on t is worth, in HP.
  statusValue(src, t, sid, ch, turns, val, C, ab) {
    if (sid === 'taunt' && !this.hostile(src, t)) return t === src ? this.calledOut(src).reduce((s, f) => s + this.statusValue(src, f, 'taunt', ch, turns, val, C, ab), 0) : 0; // (a call to all of them: combat.js applyStatus)
    if (t.immune?.includes(sid) || (sid === 'fear' && (t.traits.has('relentless') || this.has(t, 'rage') || this.has(t, 'dragon')))) return 0;
    // a status already on them: only the turns put on top of what is left count. One on yourself, not put on this turn,
    // loses a turn when this one ends.
    const had = this.stat(t, sid);
    if (had) {
      const left = Math.max(0, had.turns - (t === src && !had.fresh ? 1 : 0));
      if (left >= turns) return 0;
      turns -= left;
    }
    turns = Math.min(turns, 3);
    if (INF_SAY[sid]) return this.infWorthOf(src, t, sid, ch, turns, C, ab); // (Gojo's: rpg/infinity.js)
    if (this.hostile(src, t)) {
      const p = this.landChance(src, t, ch, sid, ab), d = this.foeOutput(t, C);
      let v = 0;
      if (sid === 'stun' || sid === 'frozen') v = d * 1.2;
      // (a blow ends a charm or a sleep early, so only two turns count, and not in full; a succubus's hold through blows,
      // combat.js applyStatus: every turn of it)
      else if (sid === 'sleep') v = src.beguile ? d * turns : d * Math.min(turns, 2) * 0.7;
      else if (sid === 'charm') v = (d + this.turnedBlow(t) * 0.8) * (src.beguile ? turns : Math.min(turns, 2) * 0.7); // and it strikes its own side
      else if (sid === 'fear') v = d * 0.55 * turns;
      else if (sid === 'root') v = t.s.ranged ? d * 0.1 : d * 0.75 * Math.min(turns, 2) * (C.friends.some((f) => cheb(f.x, f.z, t.x, t.z) <= 1) ? 0.4 : 1);
      else if (sid === 'slow') v = d * 0.35 * turns;
      else if (sid === 'hatted') v = d * 0.3 + (src.tk ? Math.min(t.hp, this.dps(src) * 0.3 * turns) : 0); // it fumbles, and her cards find it
      else if (sid === 'blind') v = t.s.ranged || !t.s.dmg ? d * 0.25 * turns : d * 0.3 * turns;
      else if (sid === 'atk_down') v = d * (val || 0.2) * turns;
      else if (sid === 'mark') v = C.partyDps * 0.2 * Math.min(turns, 2) * 0.8;
      // worn-down guard against magic: more from those of your side whose best blow is a spell
      else if (sid === 'mdef_down') v = C.friends.reduce((s, f) => { const o = {}, e = this.expectedHit(f, t, o); return s + (o.spell ? e : 0); }, 0) * 0.6 * (val || 0.25) * Math.min(turns, 2);
      else if (sid === 'dimlock') v = t.abilities.some((id) => ABILITIES[id]?.blink || ABILITIES[id]?.teleportBehind) ? d * 0.15 * turns : 0;
      else if (sid === 'def_down') v = C.partyDps * (val || 0.3) * 0.5 * Math.min(turns, 2);
      else if (sid === 'poison' || sid === 'burn' || sid === 'bleed') v = ((val || 3) + src.lvl * 0.4) * turns * (t.inf ? this.infWear(src, t, C) : 1);
      // Festering: worth the regeneration it stops (passive or the status) and half of what its friends could heal on it
      else if (sid === 'fester') {
        const regen = (t.s.regen || 0) * t.maxHp + (t.statuses.some((x) => x.id === 'regen') ? t.maxHp * 0.05 : 0);
        const healers = C.foes.some((f) => f.abilities?.some((id) => ABILITIES[id]?.kind === 'heal')) ? 1 : 0;
        v = (regen + healers * (4 + t.maxHp * 0.04)) * turns * (t.hp < t.maxHp ? 1 : 0.5);
      }
      else if (sid === 'silence') v = t.abilities.some((id) => isSpellAb(ABILITIES[id])) ? d * 0.6 * Math.min(turns, 2) : 0;
      // a Spiritualist's prayer or chant gathering: what it would do is lost if this breaks it (rpg/worship.js)
      if (t.worship && BREAKS.has(sid) && !(sid === 'silence' && t.worship.kind === 'chant' && t.wor?.unshaken) && !((sid === 'fear' || sid === 'charm') && t.wor?.untroubled)) v += this.worshipStake(t) * (t.wor?.unbroken && !t.unbrokenUsed ? 0.3 : 1);
      else if (sid === 'taunt') {
        // A taunted foe goes for you first: worth what its blows would have done to whoever it was going for, less what
        // they will do to you (a ghost that a lich's negative energy cannot touch draws it off for nothing; a swordsman who
        // takes the same blows as the friend beside him gains nothing by it, and taunting what hurts you most is a loss).
        // It was weighed by what the foe does to a practice dummy, so taunting level-78 liches looked worth ten blows.
        const w = this.aimWants(t, C), hurt = (v) => { const e = this.expectedHit(t, v); return Math.min(e, v.hp) + (e >= v.hp ? 12 + this.dps(v) * 0.5 : 0); };
        let tot = 0, tot2 = 0, before = 0, after = 0;
        for (const [f, x] of w) { const y = f === src ? x : x * 0.3, h = hurt(f); tot += x; tot2 += y; before += x * h; after += y * h; }
        v = tot > 0 && tot2 > 0 ? Math.max(0, before / tot - after / tot2) * Math.min(turns, 2) : 0;
        // a taunted foe has to come at you: one who answers blows walks it into its counters, this turn's at what it has
        // now and next turn's at the On Guard it can raise then (Taunt, then Mind's Eye)
        if (this.answersNext(src, t) && !this.disabled(t) && src.hp / src.maxHp > 0.4 && !this.feeds(src, t)) {
          const now = this.counterChance(src), g = this.stat(src, 'guard');
          const next = clamp((src.s.counter || 0) + Math.max(g && g.turns > 1 ? g.value || 0.5 : 0, this.plannedGuard(src, ab?.sp || 0)), 0, 1);
          if (now || next) v += this.plainHit(src, t) * (now + (turns >= 2 ? next : 0)) * 0.7;
        }
      }
      return v * p;
    }
    // on a friend
    // Damage buffs u puts on itself are weighed by the look at its next turns (bestPlan, lookahead): what they add to the
    // blows it will strike, its big arts among them, and not twice. Rage's cost in defence is still counted here.
    if (C.look && t === src && LOOK.has(sid) && ab?.selfStatus?.some(([x]) => x === sid)) return sid === 'rage' ? -(C.danger ? C.danger[this.idx(t.x, t.z)] : this.threatTo(t)) * 0.25 * turns : 0;
    // what the foes are likely to land on t before its next turn: each foe's blow on t by how likely t is the one it
    // goes for (harmOn), not every foe's at once
    const harm = this.harmOn(t, C), inc = harm.reduce((s, h) => s + h.e, 0);
    // and how much t needs sparing it: blows turned aside from one who would still stand at three quarters after them
    // are worth half (healing what they did later is a heal that waits for need, healValue); from one they would bring
    // near falling, all of it
    const keep = (n) => { const a = (t.hp - inc * n) / t.maxHp; return a < 0.3 ? 1 : a < 0.5 ? 0.8 : a < 0.7 ? 0.7 : 0.5; };
    const busy = C.foes.some((f) => cheb(f.x, f.z, t.x, t.z) <= 6) ? 1 : 0.3;
    if (sid === 'guard') return this.guardValue(t, val, turns, C);
    // what t can do to these foes in a turn, for the turns they are likely to last
    const d = this.dpsVs(t, C.foes), dt = d * Math.min(turns, this.fightLeft(C));
    if (sid === 'atk_up') return dt * (val || 0.2) * busy;
    if (sid === 'bless') return dt * 0.18 * busy;
    if (sid === 'acc_up') return dt * (val || 10) / 100 * busy;
    // Haste is half again the speed: over its turns it gives a third of a turn each (two hasted turns pass in the time
    // of one and a third), so casting it on yourself spends a whole turn to win back two thirds of one (a ghost cleric
    // on Auto once hasted herself and her wraith turn after turn and never struck the skeletons).
    if (sid === 'haste') return dt / 3 * busy;
    // Armour turns blows, a ward turns spells, and dodging turns blows (and a little of the spells that can miss): each by
    // what it really takes off them, as combat.js attackCalc works it out. (A flat guess had +30 evasion turning a third
    // of every blow, but a level-78 lich or knight hits a level-60 swordsman 98 times in 100 whatever he does: its
    // accuracy is that far past his evasion, and +30 of it still leaves the blow landing nine times in ten.)
    if (sid === 'def_up' || sid === 'mdef_up' || sid === 'eva_up') {
      const v0 = val || (sid === 'eva_up' ? 20 : 0.3);
      let s = 0;
      for (const h of harm) {
        if (sid === 'def_up' && !h.spell) { const D = Math.max(0, t.s.def); s += h.e * (1 - (20 + D) / (20 + D * (1 + v0))); }
        else if (sid === 'mdef_up' && h.spell) { const M = Math.max(0, t.s.mdef); s += h.e * (1 - (22 + M) / (22 + M * (1 + v0))); }
        else if (sid === 'eva_up' && h.spell !== 'sure') {
          const E = t.s.eva, f = h.f;
          const ch = (e) => (h.spell ? clamp(92 - e * 0.25 + ((f.s.matk || 0) - t.s.mdef) * 0.3, 55, 99) : clamp(f.s.acc - e, 5, 98));
          const a = ch(E), b = ch(E + v0);
          s += h.e * (a - b) / a;
        }
      }
      return s * turns * keep(turns);
    }
    // halved blows that would still fell it twice over save little: what it is spared counts up to half again its HP
    if (sid === 'fortress') return Math.min(inc, t.hp * 1.5) * 0.5 * keep(1);
    if (sid === 'masked' || sid === 'decoy') { // Trap Trick's (rpg/trickery.js tkDecoy): the first blows at t alone strike something else
      if (this.has(t, sid)) return 0;
      const hits = C.foes.filter((f) => f.alive && !this.disabled(f)).map((f) => this.expectedHit(f, t)).sort((a, b) => b - a);
      return Math.min(inc, hits.slice(0, val || 1).reduce((n, h) => n + h, 0)) * (sid === 'decoy' ? 0.7 : 0.6);
    }
    if (sid === 'mist') return Math.min(harm.reduce((s, h) => s + h.e * (h.spell ? 0.4 : 0.75), 0) * turns, t.hp * 1.2) * keep(turns); // Shalltear's Mist Form
    if (sid === 'eclipse') return 0; // called with the death it is for (rpg/tombarts.js taQuick)
    if (sid === 'shield') return Math.min(this.statusAmount(src, val) || 0, inc * turns) * 0.9 * keep(turns) + (t.hp / t.maxHp < 0.5 ? 4 : 0);
    // Mending over the turns ahead: what it will have lost by then, up to what the mending gives, and worth that only
    // as much as it will need it (a song that tops up four friends who will still be at three quarters after the foes'
    // next blows is not worth four turns of blows)
    if (sid === 'regen') {
      // Festering stops it while it lasts (combat.js startTurn): only the turns after it are worth anything
      const fest = t.statuses.find((x) => x.id === 'fester')?.turns || 0;
      turns = Math.max(0, turns - fest);
      if (!turns) return 0;
      const gets = Math.min(t.maxHp - t.hp + inc * turns, t.maxHp * (val || 0.05) * turns);
      const after = (t.hp - inc * turns) / t.maxHp;
      return gets * (after < 0.3 ? 0.9 : after < 0.5 ? 0.6 : after < 0.7 ? 0.35 : 0.15);
    }
    // Hidden: the next blow is a sneak attack (+15 accuracy, +25% damage, +10% critical chance), and nobody can single
    // it out from further than the next cell until it strikes: the casters' and archers' share of what is coming at it
    if (sid === 'hidden') return d * 0.3 + harm.reduce((s, h) => s + h.e * h.far, 0) * 0.6 * keep(1);
    if (sid === 'rage') return dt * 0.5 * busy - inc * 0.25 * turns;
    if (sid === 'dragon') return this.has(t, 'dragon') ? 0 : (dt * FORM.atk + (t.s.ranged ? 0 : formHit(t.lvl) * Math.min(turns, this.fightLeft(C)) * 0.8 * this.blowsAt(t, { s: { eva: 12 }, statuses: [] }))) * busy + inc * 0.2 * Math.min(turns, 6);
    // Flame Blade burns with every blow that lands, so a six-cut art carries six of them
    if (sid === 'flameblade') return t.s.ranged ? 0 : (4 + t.lvl * 0.6) * Math.min(turns, this.fightLeft(C)) * 0.8 * busy * this.blowsAt(t, { s: { eva: 12 }, statuses: [] }) * (C.foes.some((f) => f.alive && !(f.inf && this.infKeeps(t, f))) ? 1 : 0); // (nothing burns behind Infinity)
    if (sid === 'empower') return t.abilities?.some((id) => ABILITIES[id]?.stat && ABILITIES[id].power) ? dt * (val || 0.2) * busy : 0;
    // Guard: what is aimed at t alone strikes src instead while src stays beside it. Worth what it would have done to t
    // less what it will do to src (with Guard's +30% defence): a ghost that the liches' negative energy cannot touch
    // standing over the swordsman they are casting at saves all of it; one who takes the same blows saves nothing.
    if (sid === 'guarded') {
      if (t === src) return 0;
      let s = 0;
      for (const h of harm) {
        if (!h.single) continue; // a burst or a line strikes them both anyway
        const p = h.e / Math.max(1e-9, this.expectedHit(h.f, t)), a = this.expectedHit(h.f, t), b = this.expectedHit(h.f, src) * (h.spell ? 1 : 0.85);
        s += h.single * p * (Math.min(a, t.hp) + (a >= t.hp ? 12 + this.dps(t) * 0.5 : 0) - Math.min(b, src.hp) - (b >= src.hp ? 30 : 0));
      }
      return Math.max(0, s) * 0.9 * keep(1);
    }
    // the story's magic (data/canon_magic.js): wards, a guarded mind, metamagic, and the silence a Perfect Warrior keeps
    if (sid.startsWith('ward_')) return inc * 0.2 * turns * keep(turns);
    // Trap Trick's umbrella (rpg/trickery.js tkMult): 40% off what is shot, thrown or cast at her
    if (sid === 'brolly') return harm.reduce((s, h) => s + h.e * (h.spell ? 1 : h.far) * 0.4, 0) * Math.min(turns, 2) * keep(turns) + (C.foes.some((f) => f.abilities?.some((id) => ABILITIES[id]?.push)) ? 1 : 0);
    if (sid === 'mindward') return C.foes.some((f) => f.abilities.some((id) => (ABILITIES[id]?.status || []).some(([x]) => x === 'charm' || x === 'fear' || x === 'sleep'))) ? 3 + d * 0.3 : 0.5;
    const nuke = t.abilities?.some((id) => ABILITIES[id]?.kind === 'spell' && ABILITIES[id].power && !ABILITIES[id].superTier && !this.canUse(t, id)); // metamagic never touches super-tier magic
    if (sid === 'twin' || sid === 'triplet' || sid === 'widen') return nuke ? d * (sid === 'triplet' ? 1.6 : sid === 'twin' ? 0.8 : 0.35) : 0;
    if (sid === 'penetrate') return nuke && C.foes.some((f) => f.s.spellImmune) ? d * 0.6 : 0;
    if (sid === 'silentcast') return this.has(t, 'hidden') && nuke ? d * 0.3 : 0;
    if (sid === 'silence') return t.abilities?.some((id) => isSpellAb(ABILITIES[id]) && ABILITIES[id].power) ? -d * 0.8 * turns : 0;
    return 2;
  },
  // What healing amt on t is worth.
  healValue(src, t, amt, C) {
    if (!t.alive || t.ecl) return 0; // (nothing but blood heals Hellsing in Eclipse Form)
    if (this.hsDom) amt *= PURGATORY.heal; // (and every heal does half in Purgatory)
    const missing = t.maxHp - t.hp, f = t.hp / t.maxHp;
    if (missing <= 0 && !src.traits?.has('overheal')) return 0;
    const inc = this.threatTo(t);
    let urgency = 1 + 2 * Math.max(0, 0.5 - f) + Math.min(1.5, inc / Math.max(1, t.hp));
    if (inc >= t.hp) urgency += 1.5; // would die without it
    // Healing waits for need: below half health, or where the foes could leave them under a third before their next
    // turn. Above about two thirds, with the foes unable to bring them low, a turn spent mending is a turn not spent
    // fighting (a ghost cleric on Auto mended itself at 70-80% every turn against a lich and never struck a blow).
    // Above 85% nobody is topped up at all, unless the foes could knock them under a quarter.
    const after = (t.hp - inc) / t.maxHp;
    const need = f >= 0.85 ? (after < 0.25 ? 0.45 : 0) : f < 0.5 || after < 0.3 ? 1 : f < 0.65 || after < 0.45 ? 0.45 : 0.12;
    let v = Math.min(missing, amt) * urgency * need;
    // Divine Ward: half of what spills past full health becomes a ward, 30% of max HP at most all told (combat.js
    // heal). A ward already full grows no more, and one is worth little while nothing can reach whoever wears it:
    // valued without either, a cleric on Auto stood topping up a full ward every turn while the foes kept away.
    if (src.traits?.has('overheal') && amt > missing) {
      const room = Math.max(0, Math.round(t.maxHp * 0.3) - (this.stat(t, 'shield')?.value || 0));
      v += Math.min((amt - missing) * 0.5, room) * 0.5 * (inc > 0 ? 1 : 0.25) * Math.max(0.3, need);
    }
    if (t.isPlayer) v *= 1.15;
    // A healer (a cleric, priest, bard or shaman: the support style) is the party's mender before it is anything else:
    // once a friend is under half, mending them comes first, ahead of a blow of a little more. (A ghost cleric's faint
    // life heals are half her dark ones; weighed HP for HP against Dark Cure on a foe, they never won, and she
    // watched Clementine sink to a third.) Wounds carry out of the fight, and from wave to wave of a gauntlet. Under a
    // third, a friend is a bad turn from falling: no wraith conjured then while they wait.
    if (src.style === 'support' && f < 0.5) v *= f < 0.35 ? 2.6 : 2.1;
    // a summoned thing that fades in a turn or two is not worth a party member's turn to mend (the cleric on Auto
    // spent its MP on wraiths with three turns left)
    if (t.summoner && t.summonTurns && t.summonTurns < 90) v *= clamp((t.summonTurns - 1) / 5, 0, 1) * 0.6;
    return v;
  },

  // ------------------------------------------------------------ valuing a move
  // How much u likes ending its turn on cell n.
  posValue(u, n, C) {
    const R = C.role, i = this.idx(n.x, n.z);
    const near = C.foes.length ? Math.min(...C.foes.map((f) => cheb(n.x, n.z, f.x, f.z))) : 9;
    let p = 0;
    // Danger matters little to a healthy unit (someone has to take the blows) and a great deal to a
    // hurt one; ending a turn where the foes could kill it is avoided by everyone with any sense.
    const dz = C.danger[i];
    const fear = R.fear * (this.smart(u) ? 1 : 0.5);
    const hpK = C.hpF > 0.7 ? 0.3 : C.hpF > 0.45 ? 0.6 : 1.2;
    // One who has kept out of the fight for a while (u.aiHold, runAI) comes back into it: each more turn of it halves
    // what the danger weighs. Without this an assassin who had been cut down to a sliver stood ten cells away for
    // twenty turns, hiding and steeling themselves, mended to three quarters, while their friend died; and a cleric
    // with nothing to throw topped up scratches all fight sooner than step up with the mace. The badly hurt wait
    // longer first, and never quite forget it.
    const kept = this.keptOut(u, C), ease = kept > 0 ? Math.max(C.hpF < 0.3 ? 0.35 : 0.05, 0.5 ** kept) : 1;
    p -= dz * fear * hpK * 0.8 * ease;
    if (dz >= u.hp) p -= 25 * fear + (R.fear ? 6 : 0);
    else if (dz >= u.hp * 0.6) p -= 8 * fear * ease;
    if (R.keep) {
      p -= Math.max(0, R.keep - near) * 3 * (this.smart(u) ? 1 : 0.6) * ease;
      p += Math.min(near, R.keep + 3) * 0.3; // a little more room is a little better
    }
    if (u.s.ranged && near < (u.s.minRange || 0)) p -= 5; // too close to shoot next turn without stepping away
    if (this.smart(u)) for (const q of this.infPaths(u, C)) p -= Math.max(0, cheb(n.x, n.z, q.t.x, q.t.z) - q.r) * q.k; // near enough to take Gojo's Infinity off him next turn (rpg/infinity.js)
    if (R.contact && C.hpF > 0.3) p += (near <= 1 ? R.contact : 0) - Math.max(0, near - 2) * 0.3;
    // the mark of a foe's prayer: out of it before it lands (rpg/worship.js); on your side's sanctuary, a little safer
    for (const m of C.marks || []) if (cheb(n.x, n.z, m.x, m.z) <= m.r) p -= m.hurt * (this.smart(u) ? 1 : 0.6) + 2;
    const g = this.groundAt(n.x, n.z);
    if (g?.type === 'sanctuary' && g.side === u.side) p += Math.min(6, dz * (g.dr || 0.3) * 0.5);
    // the ground: what it costs to get there (fire and thorns walked through, the last cell's included: reachable
    // keeps the way that hurts least) and to stand there when its next turn begins, if it is still there then (fire,
    // thorns, holy ground for the undead, defiled ground for the living); or the good of it (holy ground or a spirit
    // circle of its own side). Weighed as the HP it really is, more the more hurt u is, and never walked into if it
    // would kill. (Once a flat 18 off for ending on fire and nothing for the way there: units walked a line of burning
    // cells to reach a foe and lost half their HP on the way.)
    const moved = n.x !== u.x || n.z !== u.z;
    const toward = n.harm ?? (moved && g ? Math.max(0, this.groundHarm(u, g, true)) : 0);
    const stay = this.groundLasts(g) ? this.groundHarm(u, g, false) : 0;
    const harm = toward + Math.max(0, stay);
    if (harm > 0) {
      p -= harm * (C.hpF > 0.7 ? 1 : C.hpF > 0.4 ? 1.5 : 2.2) * (this.smart(u) ? 1 : 0.7) + 3;
      if (harm >= u.hp) p -= 60;
    }
    if (stay < 0) p += Math.min(-stay, Math.max(0, u.maxHp - u.hp) + (g.type === 'spirit' ? -stay : 0)) * 0.6; // mended (or cleansed) there
    // a level-90 guardian's own ground (rpg/bossrules.js): where its star will fall, outside the eye of its storm, beside
    // its kegs; or the good of a seed to tread on, or its peak
    const bh = this.bq ? this.bqAiCell(u, n.x, n.z) : 0;
    if (bh > 0) { p -= bh * (C.hpF > 0.7 ? 1 : C.hpF > 0.4 ? 1.5 : 2.2) * (this.smart(u) ? 1 : 0.7) + 2; if (bh >= u.hp) p -= 60; } else if (bh < 0) p -= bh * 0.5;
    if (g?.type === 'smoke' && R.ranged) p += 3;
    if (R.ranged && C.foes.length) p += clamp(this.h(n.x, n.z) - Math.max(...C.foes.map((f) => this.h(f.x, f.z))), 0, 4) * (u.traits.has('highground') ? 1.6 : 0.6);
    // walking out of a foe's zone of control costs a free strike: one plain blow at 75% (combat.js freeStrike), not the
    // best it can do. (Weighed as its best, a caster with a fighter beside them never stepped away to cast: Frieren stood
    // by Gojo for thirty rounds putting up one shield after another.)
    if (!u.traits.has('slippery') && !this.has(u, 'hidden') && (n.x !== u.x || n.z !== u.z)) for (const f of C.foes) if ((f.reacted || 0) < traitN(f, 'zoc') && (!f.s.ranged || f.s.both) && cheb(f.x, f.z, u.x, u.z) <= 1 && cheb(f.x, f.z, n.x, n.z) > 1 && !this.disabled(f)) p -= this.plainHit(f, u) * (this.has(f, 'guard') ? 1 : 0.75) + 2;
    // defenders stand between the foe and the soft back line
    if (u.style === 'defender') {
      const soft = C.friends.filter((f) => f !== u && (f.s.ranged || f.s.heal > 6 || f.style === 'caster' || f.style === 'support' || f.hp / f.maxHp < 0.5));
      if (soft.length) {
        p -= Math.min(...soft.map((f) => cheb(n.x, n.z, f.x, f.z))) * 0.6;
        for (const f of C.foes) if (cheb(f.x, f.z, n.x, n.z) <= 1 && soft.some((s) => cheb(s.x, s.z, f.x, f.z) <= 3)) p += 2.5;
      }
    }
    // Healers stay within reach of whoever will need them: the worst hurt of the friends their own heals mend, at
    // those heals' reach, and closer the worse they are. (Counting everyone, a ghost cleric kept by her own wraith,
    // which her life-energy heals cannot touch, while Clementine bled at the far end; a summons about to fade is not
    // worth the walk either.)
    if (u.style === 'support') {
      const heals = u.abilities.map((id) => ABILITIES[id]).filter((ab) => ab?.kind === 'heal' && !ab.revive && !ab.allies && (ab.base || ab.power));
      const mine = C.friends.filter((f) => f !== u && f.alive && !(f.summoner && f.summonTurns && f.summonTurns < 90) && heals.some((ab) => this.healEffect(ab, f) === 'heal'));
      const hurt = mine.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (hurt) {
        const F = hurt.hp / hurt.maxHp, range = Math.max(...heals.filter((ab) => this.healEffect(ab, hurt) === 'heal').map((ab) => ab.range || 1));
        p -= Math.max(0, cheb(n.x, n.z, hurt.x, hurt.z) - range) * (F < 0.5 ? 3 : F < 0.75 ? 1.5 : 0.75);
      }
    }
    // one standing over a friend (Guard) stays beside them: the blows aimed at them only strike it while it does
    for (const f of C.friends) { const g = f !== u && this.stat(f, 'guarded'); if (g && g.src === u.uid && cheb(n.x, n.z, f.x, f.z) > 1) p -= 20; }
    // badly hurt units without a way to heal drift toward whoever can heal them
    if (C.hpF < 0.35) {
      const medic = C.friends.find((f) => f !== u && f.abilities.some((id) => ABILITIES[id]?.kind === 'heal' && !ABILITIES[id].revive && this.healEffect(ABILITIES[id], u) === 'heal'));
      if (medic) p -= Math.max(0, cheb(n.x, n.z, medic.x, medic.z) - 3) * 0.8;
    }
    return p;
  },

  // ------------------------------------------------------------ valuing an action
  // Expected value (HP) of using ability id from cell `from` aimed at (tx,tz). The unit is moved there
  // for the estimate and put back.
  actionValue(u, id, ab, from, tx, tz, C) {
    const ox = u.x, oz = u.z, om = u.moved;
    u.x = from.x; u.z = from.z;
    if (from.x !== ox || from.z !== oz) u.moved = true;
    try {
      if (ab.uqAct) return this.uqValue(u, id, ab, from, tx, tz, C) - this.resourceCost(u, ab); // a race power (rpg/racial.js)
      if (ab.hs) return this.hsValue(u, id, ab, from, tx, tz, C); // Hellsing's own, its cost counted (rpg/revenant.js)
      if (ab.tk) return this.tkValue(u, id, ab, from, tx, tz, C); // a card play, its cost counted (rpg/trickery.js)
      if (ab.kind === 'summon') {
        const mine = this.units.filter((v) => v.alive && v.summoner === u.uid).length;
        if (mine >= 3 || (ab.target === 'corpse' && !this.corpses.length)) return 0;
        // a fallen friend's body is for raising, not for Animate Dead to make a zombie of
        if (ab.summon?.fromCorpse) { const c = this.corpses.findLast((k) => k.x === tx && k.z === tz); if (!c || (c.uid && c.side === u.side)) return 0; }
        return this.summonWorth(u, ab, C, tx, tz) * (mine ? 0.6 : 1) * (C.foes.length >= 2 ? 1.2 : 0.8) - this.resourceCost(u, ab);
      }
      if (ab.kind === 'heal') {
        // Raise Dead, Resurrection: a fallen friend back on their feet is worth what they will do in what is left of the
        // fight, and the blows their body draws away from the rest; less if they would only be cut down again where they
        // lie, and nothing once the fight is as good as won
        if (ab.revive) {
          const v = this.fallenAt(u, tx, tz);
          if (!v) return 0;
          const hp = this.reviveHp(v, ab), left = C.foes.reduce((s, f) => s + f.hp, 0);
          if (!left) return 0;
          // one raised stays for the rest of the fight, where a summons is gone in a few turns
          const turns = clamp(left / Math.max(1, C.partyDps), 1, 6);
          const pressure = C.foes.reduce((s, f) => s + this.dps(f), 0);
          // what they will do to these foes (not to a practice dummy), and the blows their body draws off the rest
          let w = 12 + Math.max(this.dps(v), this.dpsVs(v, C.foes)) * turns * 0.7 + Math.min(hp, pressure * 2) * 0.3 + (v.isPlayer ? 25 : 0);
          // back on their feet with a share of their health: worth much less if one foe's blow would fell them again at
          // once, a little less if all the foes round them together could; not nothing, since they draw those blows
          const blow = Math.max(0, ...C.foes.filter((f) => !this.disabled(f)).map((f) => this.expectedHit(f, v)));
          if (blow >= hp) w *= 0.35; else if (this.threatTo(v) >= hp) w *= 0.75;
          return w - this.resourceCost(u, ab);
        }
        const amt = (ab.base || 0) + (ab.power || 0) * u.s.heal;
        const area = ab.allies ? this.healArea(u, ab) : [this.unitAt(tx, tz)].filter(Boolean);
        let s = 0;
        for (const f of area) {
          const fx = this.healEffect(ab, f, u), foe = this.hostile(u, f);
          if (fx === 'harm') { // positive energy on the undead, or negative energy on the living
            if (!foe) { s -= 12 + amt; continue; }
            const dmg = amt * (1 + this.trainOf(u, ab)) * Math.max(0, f.resist?.[ab.energy === 'negative' ? 'negative' : 'holy'] ?? 1);
            s += Math.min(dmg, f.hp) + (dmg >= f.hp ? 12 + this.dps(f) * 2 : 0);
            for (const [sid, ch, turns, val] of ab.harmStatus || []) s += this.statusValue(u, f, sid, ch, turns, val, C, ab);
            continue;
          }
          if (foe) continue;
          if (fx === 'heal') s += this.healValue(u, f, amt, C);
          if (ab.cleanse) for (const st of f.statuses) if (ab.cleanse.includes(st.id)) s += (st.value || 4) * st.turns + (st.id === 'blind' ? this.dps(f) * 0.3 : 0);
          if (fx === 'heal') for (const [sid, ch, turns, val] of ab.status || []) s += this.statusValue(u, f, sid, ch, turns, val, C, ab);
        }
        return s - this.resourceCost(u, ab);
      }
      if (ab.ground && ab.kind === 'buff' && ab.target === 'cell') { // consecrated ground
        let s = 0;
        for (const [x, z] of this.area(u, id, tx, tz)) {
          const t = this.unitAt(x, z);
          if (!t) continue;
          const dark = t.tags.includes('undead') || t.tags.includes('demon'), mend = Math.min(t.maxHp - t.hp, 3 + t.maxHp * 0.06) * 1.6;
          if (ab.ground[0] === 'spirit') { // a spirit circle: cleanses friends and gives them back MP
            if (!this.hostile(u, t)) s += t.statuses.filter((st) => ['poison', 'fester', 'burn', 'bleed', 'fear', 'charm', 'slow', 'blind'].includes(st.id)).reduce((a, st) => a + 4 + (st.value || 3) * st.turns, 0) + (t.maxMp ? Math.min(t.maxMp - t.mp, 3 + t.maxMp * 0.05) * 0.8 : 0);
            continue;
          }
          if (ab.ground[0] === 'unholy') { // defiled ground: mends the dark on your side, withers living foes
            if (dark && !this.hostile(u, t)) s += mend;
            else if (!dark && this.hostile(u, t) && !t.tags.includes('construct')) s += 6 + u.lvl * 0.7;
          } else if (dark) s += this.hostile(u, t) ? 6 + u.lvl * 0.7 : -10;
          else if (!this.hostile(u, t)) s += mend;
        }
        return s - this.resourceCost(u, ab);
      }
      if (ab.kind === 'buff' || (ab.kind === 'debuff' && ab.target !== 'enemy' && !ab.aoe && !ab.selfStatus)) {
        const sts = ab.selfStatus || ab.status || [];
        if (!sts.length && !(ab.kit && (ab.again || ab.cleanse || ab.kn))) return 0;
        const tgts = ab.selfStatus ? (ab.allies ? C.friends.filter((f) => this.within(u, f, ab)) : [u]) : [this.unitAt(tx, tz)].filter(Boolean);
        let s = 0;
        for (const t of tgts) {
          if (this.hostile(u, t) || (ab.onlyTag && !t.tags.includes(ab.onlyTag))) continue;
          for (const [sid, ch, turns, val] of sts) s += this.statusValue(u, t, sid, ch, turns, val, C, ab);
          if (ab.kit) s += this.arBuffWorth(u, t, ab); // ills lifted, another turn given (rpg/arts.js)
        }
        if (ab.status && ab.selfStatus) { const t = this.unitAt(tx, tz); if (t && !this.hostile(u, t)) for (const [sid, ch, turns, val] of ab.status) s += this.statusValue(u, t, sid, ch, turns, val, C, ab); }
        // smoke: for its turns nobody in it can be singled out from further than the next cell, so the casters' and
        // archers' share of what is coming at the friends in it (yours counted already, for the first turn, as Hidden);
        // a foe can still walk up, or strike someone else
        if (ab.ground?.[0] === 'smoke') for (const f of C.friends) if (cheb(f.x, f.z, u.x, u.z) <= (ab.aoe || 1)) s += this.harmOn(f, C).reduce((a, h) => a + h.e * h.far, 0) * (f === u ? 0.4 : 0.75);
        if (ab.kn) s += this.knValue(u, tgts[0] || u, ab, 0, C); // (rpg/knacks.js)
        if (ab.teleportBehind) s += 2;
        if (ab.hpCost) s -= this.arPrice(u, ab);
        return s - this.resourceCost(u, ab);
      }
      // offensive
      const area = ab.aoe || ab.line || ab.cone ? this.area(u, id, tx, tz) : [[tx, tz]];
      const sneak = this.has(u, 'hidden');
      let s = 0;
      for (const [x, z] of area) {
        const t = this.unitAt(x, z);
        if (!t || (t === u && !(ab.target === 'cell' && ab.power))) continue;
        if (ab.onlyTag && !t.tags.includes(ab.onlyTag)) continue;
        if (ab.skipTags && ab.skipTags.some((g) => t.tags.includes(g))) continue;
        const foe = this.hostile(u, t);
        if (!foe && !(ab.target === 'cell' && ab.power && (ab.aoe || ab.line))) continue;
        // one your side would have alive (t.spare: game/treasury.js, Pandora's Actor with the Treasury in him): Auto does
        // not strike him while the others stand, and above all never with what could kill him
        if (foe && t.spare === u.side) { if (ab.power) { const e = this.expectedDamage(u, t, ab, id, sneak, {}); s -= e >= t.hp * 0.6 ? 400 : 15 + e * 0.3; } continue; }
        let exp = 0;
        const out = {};
        if (ab.power) exp = this.expectedDamage(u, t, ab, id, sneak, out);
        if (ab.power && foe && this.bq) exp = this.bqAiBlow(u, t, ab, id, exp); // a level-90 guardian's own rule (rpg/bossrules.js)
        if (!foe && ab.later) continue; // (a circle that goes off later spares its own: rpg/arts.js)
        if (!foe) { s -= exp * (t === u ? 2 : 1.6) + 6 + (ab.ground && (ab.ground[0] === 'fire' || ab.ground[0] === 'brambles') ? 4 : 0); continue; } // friendly fire (and flames or thorns left under them)
        // a blow the foe drinks in (negative energy on the undead) mends it: a loss, whatever it might also do
        const fed = ab.power ? this.fedBy(u, t, ab, sneak) : 0;
        if (fed > 0) { s -= Math.min(fed, t.maxHp - t.hp) * 1.5 + 6; continue; }
        let v = Math.min(exp, t.hp);
        if (ab.execute && !t.boss && t.hp - exp < t.maxHp * ab.execute) v = t.hp;
        if (ab.slay && exp < t.hp && !(t.inf && this.knBared(u, t, ab, () => this.infKeeps(u, t, ab)))) { // instant death, by levels (combat.js slayOdds); with the Goal of All Life behind it, death all the same some rounds later (rpg/tombarts.js)
          const c = this.slayOdds(u, t, ab), late = this.has(u, 'eclipse') && !this.bearsWorldItem(t) && !this.has(t, 'deathclock') ? (1 - c) * Math.max(0.2, 1 - 0.05 * (CLOCK[id] || 6)) : 0;
          v += (t.hp - exp) * (c + late);
        }
        if (v < t.hp && t.statuses.some((x) => x.id === 'deathclock' && x.turns < 3)) v *= 0.6; // dying already: better spent on the others
        if (exp >= t.hp * 0.95 || v >= t.hp) v += 12 + this.dps(t) * 2 + (t.boss ? 30 : 0) + (u.traits.has('opportunist') ? 6 : 0);
        for (const [sid, ch, turns, val] of ab.status || []) s += this.statusValue(u, t, sid, ch, turns, val, C, ab) * (exp >= t.hp ? 0 : 1);
        // life drunk back with every blow: the art's own lifesteal, and a draining weapon's (Bloodthirst) on weapon blows,
        // as combat.js resolveOn gives it; nothing from the undead or constructs
        const ls = (ab.lifesteal || 0) + (ab.kind === 'melee' || ab.kind === 'ranged' || (ab.power && !ab.stat) ? u.s.drain || 0 : 0);
        if (ls && exp > 0 && !t.tags.includes('undead') && !t.tags.includes('construct')) v += Math.min(u.maxHp - u.hp, (out.strike ?? exp) * ls) * 0.8;
        if (ab.push) v += 3 * ab.push * (u.style === 'brute' || u.style === 'defender' ? 1.5 : 1) + (t.worship?.kind === 'prayer' && !t.boss ? this.worshipStake(t) * (t.wor?.unbroken && !t.unbrokenUsed ? 0.3 : 0.8) : 0);
        if (t.casting && ab.power && this.smart(u)) v += this.superBreakWorth(u, t, exp); // a super-tier spell to break before it goes off (rpg/supercast.js)
        if (ab.steal) v += t.kind === 'monster' ? 5 : 0;
        if (ab.kit) v += this.arWorth(u, t, ab, exp, C); // the class tree's own kinds of blow (rpg/arts.js)
        if (t.inf) v = this.infPlan(u, t, ab, id, v, exp, C); // Gojo's Infinity: taken off with the rest, waited out, or made the most of while it is off (rpg/infinity.js)
        if (ab.ground && ab.ground[0] !== 'smoke') v += 3;
        if (ab.dtype === 'fire' && this.groundAt(x, z)?.type === 'brambles') v += 8;
        if (C.taunter && t !== C.taunter) v *= 0.3;
        v *= clamp(1 + this.threat(u, t, ox, oz) / 80, 0.5, 2);
        // a foe that cannot act for a turn or more comes after those that can (heldLoss)
        if (ab.power && exp > 0) v -= this.heldLoss(t, C, v, exp >= t.hp * 0.95);
        // the counters it walks into: fewer if the blow kills; weighed more the more it is hurt, and heavily if they could
        // kill it
        if (out.risk) v -= out.risk * (exp >= t.hp ? 0.35 : 1) * clamp(0.45 + (1 - C.hpF) * 0.8, 0.45, 1.25) + (out.risk >= u.hp ? 15 : 0);
        // a shotgun's spread, a hand cannon's blast: whoever stands beside them has a share of it (data/guns.js)
        const gun = ab.power && this.gunOf(u, t, ab, id);
        if (gun?.spread && !ab.aoe && !ab.line) for (const w of C.foes || this.units) if (w !== t && w.alive && this.hostile(u, w) && cheb(w.x, w.z, t.x, t.z) <= 1) { const e = this.expectedDamage(u, w, ab, id, false, {}) * gun.spread; v += Math.min(e, w.hp) * 0.8 + (e >= w.hp ? 10 : 0); }
        // a greatsword's swing carried on, a spear's point run through, the other fan (rpg/twohands.js); a dent for everyone after
        const heft = ab.power && u.s.heft && this.heftOf(u, t, ab), also = heft && this.heftAlso(u, t, ab);
        if (also) { const w = also[0], e = (w === t ? exp : this.expectedDamage(u, w, ab, id, false, {})) * also[1]; v += w === t ? Math.max(0, Math.min(e, t.hp - exp)) : Math.min(e, w.hp) * 0.8 + (e >= w.hp ? 10 : 0); }
        if (heft?.dent && t.hp > exp && (this.stat(t, 'dented')?.value || 0) < heft.dent * heft.dents - 0.001) v += C.partyDps * heft.dent * 0.5;
        s += v;
      }
      if (s > 0 && this.tkDom && ab.power && !ab.tk && (ab.kind === 'melee' || ab.kind === 'ranged' || !ab.stat)) s += this.tkHeldGood(u); // a heart or a diamond held (rpg/trickery.js)
      // what an attack also does for you or your friends (an offered-up bite, a sermon that rallies)
      if (s > 0 && ab.selfStatus) for (const t of ab.allies ? C.friends.filter((f) => this.within(u, f, ab)) : [u]) for (const [sid, ch, turns, val] of ab.selfStatus) s += this.statusValue(u, t, sid, ch, turns, val, C, ab);
      if (ab.hpCost && s > 0) s -= this.arPrice(u, ab);
      if (ab.later) s *= ab.later > 1 ? 0.55 : 0.7; // (they may have walked off it by then)
      return s - this.resourceCost(u, ab);
    } finally { u.x = ox; u.z = oz; u.moved = om; }
  },
  // actionValue, cached when the result cannot depend on the cell it is used from (area spells and
  // shots aimed at a cell: only height, for physical shots, and whether the unit moved matter), and
  // skipping cells with nobody in the blast.
  // Aimed at a cell, and worth something only by who stands in what it covers there.
  freeCell(ab) { return ab.target === 'cell' && !ab.line && !ab.allies && !ab.charge && !ab.teleportBehind && ab.kind !== 'melee' && ab.kind !== 'summon' && !((ab.tk || ab.hs) && !ab.aoe); }, // (a flip, a trap card: valued by where it lands)
  planValue(u, id, ab, n, tx, tz, C, start, tag = '') {
    // (a summon goes on an empty cell, so it is valued where it lands, not by who stands there)
    if (!this.freeCell(ab)) return this.actionValue(u, id, ab, n, tx, tz, C);
    const r = ab.aoe || 0;
    if (!C.units.some((v) => cheb(v.x, v.z, tx, tz) <= r)) return 0;
    const phys = ab.kind === 'ranged';
    const key = tag + id + '|' + tx + ',' + tz + '|' + (n === start ? 0 : 1) + '|' + (phys ? this.h(n.x, n.z) : 0);
    let v = C.vcache.get(key);
    if (v === undefined) { v = this.actionValue(u, id, ab, n, tx, tz, C); C.vcache.set(key, v); }
    return v;
  },
  // Whether t's plain Attack reaches a foe at (x, z) from where t stands (combat.js answers, without its cell-by-cell
  // checks): its weapon's reach and a bow's least range, and a clear line for a shot.
  reachesCell(t, x, z) {
    const d = cheb(t.x, t.z, x, z);
    if (d < (t.s.minRange || 0) || d > this.shotRange(t, t.x, t.z, x, z)) return false;
    return d <= 1 || !t.s.ranged || this.los(t.x, t.z, x, z);
  },
  // Expected damage of one use of ab by u on t, with every modifier the rules apply. With `out`, it also says what the
  // blows themselves deal (out.strike: what drains life back) and what t's counter-attacks are expected to cost u
  // (out.risk; actionValue weighs it).
  expectedDamage(u, t, ab, id, sneak, out) { return this.knBared(u, t, ab, () => this.expectedAs(u, t, ab, id, sneak, out)); }, // (what it takes off them first is off: rpg/knacks.js)
  expectedAs(u, t, ab, id, sneak, out) {
    // (World Savior's Last Blow from the off hand is struck with the club's own dice: combat.js strike)
    const s0 = u.s;
    if (ab.saviorLast && this.lastFromOff(u)) u.s = this.offStats(u);
    let c;
    try { c = this.attackCalc(u, t, ab, sneak); } finally { u.s = s0; }
    const burst = this.burstOf(u, t, ab, id); // (a repeater's, an assault rifle's: data/guns.js)
    const hits = ab.hits === 'missiles' ? clamp(1 + Math.floor(((u.castL ?? u.lvl) - 1) / 4), 1, 5) : burst?.burst || ab.hits || 1;
    const physical = ab.kind === 'melee' || ab.kind === 'ranged' || !!(ab.power && !ab.stat); // as combat.js resolveOn counts a weapon blow
    const land = hits * c.chance / 100; // blows expected to land
    let e = (c.lo + c.hi) / 2 * c.mult * (c.chance / 100) * (1 + c.critChance / 100 * (c.critMult - 1)) * hits * (burst?.burstK || 1) * this.ramp;
    if (c.gun?.again) e += Math.min(1, land * c.critChance / 100) * this.plainHit(u, t);
    const r = t.resist?.[c.dtype];
    if (r != null) e *= Math.max(0, r);
    if (this.has(t, 'wet')) { if (c.dtype === 'lightning') e *= 1.5; else if (c.dtype === 'fire') e *= 0.6; else if (c.dtype === 'cold') e += 12; }
    // World Savior: what its blows have made it, in the hand that swings it (combat.js strikeRoll), and its Last
    // Blow, once a battle, all of that in one.
    if (physical && this.saviorIn(u, ab, id === 'attack_off' ? 'off' : 'main')) e *= ab.saviorLast ? saviorLastMul(u.ref) : saviorMul(u.ref);
    if (u.s.art?.echo && id !== 'attack' && id !== 'attack_off') e *= 1 + 0.5 * u.s.art.echo; // (rpg/arts.js arEcho)
    if (t.s.art || this.anyCover || this.anyShare) e *= this.arTaken(t, u, {}) * this.genFresh(t, u, c.dtype); // what it shrugs off, what its friends take for it, and what it is used to
    const strike = e;
    // what burns or bites with every blow that lands (combat.js resolveOn): Flame Blade, an enchanted weapon's added harm
    let rider = 0;
    if (physical && ab.power) {
      if (this.has(u, 'flameblade')) rider += (4 + u.lvl * 0.6) * Math.max(0, t.resist?.fire ?? 1) * (this.has(t, 'wet') ? 0.6 : 1);
      if (this.has(u, 'dragon')) rider += formHit(u.lvl) * Math.max(0, t.resist?.[ELEMENTS[u.element]?.d || 'fire'] ?? 1);
      if (u.s.extra) rider += u.s.extra[1] * Math.max(0, t.resist?.[u.s.extra[0]] ?? 1);
      const oe = !/^attack/.test(id) && u.s.offhand?.extra; // a skill carries the off hand's too (combat.js offhandRiders)
      if (oe) rider += oe[1] * Math.max(0, t.resist?.[oe[0]] ?? 1);
    }
    e += rider * (burst ? 1 - (1 - c.chance / 100) ** hits : land) * this.ramp;
    if (physical && this.tkDom && !ab.tk) e += this.tkHeldHarm(u, t) * (1 - (1 - c.chance / 100) ** hits) * this.ramp; // the card it holds, once an attack (rpg/trickery.js)
    const keep = e > 0 ? strike / e : 1; // the blows' own share of what follows
    if (this.has(t, 'fortress')) e *= 0.5;
    if (this.has(t, 'mist')) e *= physical ? 0.25 : 0.6; // Shalltear's Mist Form
    const sh = this.stat(t, 'shield'); if (sh) e = Math.max(0, e - (sh.value || 0) * 0.7);
    if (c.physical && t.shield && t.traits.has('block')) { const fx = Math.sign(u.x - t.x), fz = Math.sign(u.z - t.z); if (fx * t.fx + fz * t.fz > 0) e *= 1 - stackChance(this.has(t, 'guard') || this.has(t, 'defend') ? 0.4 : 0.25, traitN(t, 'block')) * 0.67; }
    if (isWeaponShot(u, ab, id, t) && !u.s.gun && t.traits.has('deflect')) e *= 1 - stackChance(0.3, traitN(t, 'deflect')); // bullets are too fast to knock aside
    if (t.s.nullify && u.lvl < t.s.nullify && c.physical) e = 0;
    if (ab.tier && t.s.spellImmune >= ab.tier) e = 0;
    // Raincheck (rpg/trickery.js tkReflectOdds): one shot, throw or spell in five at Trap Trick comes back on its sender,
    // about as hard as it would have struck her
    const ta = this.taShotOdds(u, t, ab, id), rf = ta ? ta.back : this.tkReflectOdds(u, t, ab, id), back = e * rf;
    e *= 1 - rf;
    // Albedo's own answers (rpg/tombarts.js): shots knocked aside, blows turned; and the heavy blows that come to nothing
    // on her armour or on Shalltear's Time Reverse. Each of those spent is worth something, so it is not worth nothing.
    const tp = this.taParryOdds(u, t, ab, id); if (tp && physical) e *= 1 - tp;
    const sv = this.taSaves(t); if (sv?.left > 0 && (e / hits >= t.maxHp * 0.1 || e >= t.hp)) e *= 1 - 0.6 * Math.min(1, sv.left / hits);
    if (t.inf && ab.power && this.hostile(u, t) && this.infKeeps(u, t, ab)) e *= u.s.art?.adaptMost ? 0.35 : 0; // (Mahoraga has to be stopped to get used to it) Gojo's Infinity (rpg/infinity.js)
    if (this.infOut && ab.power && this.infFar(u, t, ab)) e = 0;
    if (!ab.aoe && !ab.line && !ab.cone && ab.power && this.hostile(u, t) && t.statuses.some((s) => s.id === 'inflent')) { const L = this.infLender(u, t); if (L && this.infKeeps(u, L, ab)) e = 0; } // (Lends You the Gap)
    if (out) {
      out.strike = Math.max(0, e * keep);
      // An attack that harms can be answered once it is over, landed or dodged, by each foe it struck at whose weapon
      // reaches the attacker (its own counter chance, and more On Guard): a blow, a shot or a spell, and one chance
      // however many cuts it strikes (combat.js counterBlow).
      const cc = ab.power && this.hostile(t, u) && !this.feeds(t, u) && !this.noCounter(u, t, ab) && this.reachesCell(t, u.x, u.z) ? this.counterChance(t) : 0;
      out.risk = (cc ? cc * this.plainHit(t, u) : 0) + back;
      if (t.s.art?.thorns && physical && cheb(u.x, u.z, t.x, t.z) <= 1) out.risk += Math.max(0, e) * t.s.art.thorns; // its thorns
    }
    // a plain Attack with a weapon in each hand: the off-hand blow follows (combat.js offhandBlow; no counter answers it)
    if (id === 'attack' && u.s.offhand && cheb(u.x, u.z, t.x, t.z) <= u.s.offhand.range) {
      const s0 = u.s; u.s = this.offStats(u);
      try { const o = this.expectedDamage(u, t, ab, 'attack_off', false); e += o; if (out) out.strike += o; } finally { u.s = s0; }
    }
    return Math.max(0, e);
  },
  // What one use of ab by u would give back to t instead of taking from it: a blow of a kind t drinks in (a resistance
  // below 0, as negative energy is to the undead; combat.js damage heals it).
  fedBy(u, t, ab, sneak) {
    const c = this.attackCalc(u, t, ab, sneak), r = t.resist?.[c.dtype];
    if (r == null || r >= 0) return 0;
    const hits = ab.hits === 'missiles' ? clamp(1 + Math.floor(((u.castL ?? u.lvl) - 1) / 4), 1, 5) : ab.hits || 1;
    return (c.lo + c.hi) / 2 * c.mult * (c.chance / 100) * hits * this.ramp * -r;
  },
  // Whether foe t is out of the fight for its next turn: stunned, asleep, frozen or charmed (combat.js startTurn); or
  // afraid, when the battle AI runs it (it only runs away; a player's own fighter can still strike). The status, or null.
  heldBy(t) {
    return t.statuses.find((st) => DISABLING.has(st.id)) || (!t.controlled ? t.statuses.find((st) => st.id === 'fear' && !this.has(t, 'rage')) : null) || null;
  },
  // What striking foe t costs while it is out of the fight (heldBy) and another foe is still in it. Auto went for the
  // stunned and the charmed first, since they can neither dodge nor answer: but the ones still fighting are the ones
  // hitting back this turn. A blow on a held foe is worth half (it comes next); a killing blow too, since it would
  // have sat out the turn anyway. Charm and sleep end on the first blow that hurts (combat.js; a poison or burn ticking
  // does not end them), so a blow that leaves it standing also gives back every turn the hold had left: each worth
  // what it would strike your side for, and a charmed one's blows on its own side as well. With every foe held, only
  // a little, so the first struck is the one about to act again anyway. v: what the blow is worth on t.
  heldLoss(t, C, v = 0, kills = false) {
    const held = (f) => this.heldBy(f);
    const h = held(t);
    if (!h) return 0;
    const turns = Math.min(3, h.turns + (h.fresh ? 1 : 0));
    const breaks = !kills && (h.id === 'charm' || h.id === 'sleep') && !h.held; // (a succubus's hold does not break)
    let lost = 0;
    if (breaks) {
      // (its blow on each of you, worked out directly: a charmed foe is no foe of yours, combat.js hostile)
      let blow = 0;
      for (const f of C.friends) if (f.alive && f.side !== t.side) blow = Math.max(blow, this.expectedHit(t, f));
      lost = (blow + (h.id === 'charm' ? this.turnedBlow(t) : 0)) * turns;
    }
    if (!C.foes.some((f) => f !== t && f.alive && !held(f))) return lost * 0.3 + Math.max(0, turns - 1) * 2;
    return v * 0.5 + (breaks ? 10 + lost : 4);
  },
  // What a charmed t strikes its own side for in a turn: its best blow on one of its friends it can reach.
  turnedBlow(t) {
    const reach = (t.s.ranged ? t.s.range : t.s.range || 1) + this.moveRange(t);
    let best = 0;
    for (const v of this.units) if (v.alive && v !== t && v.side === t.side && cheb(t.x, t.z, v.x, v.z) <= reach) best = Math.max(best, this.expectedHit(t, v));
    return best;
  },
  // MP and SP are worth more as they run out.
  // A summon is worth, for every body it brings, what that body will hit these foes for over the turns it lasts, plus
  // the blows it draws away from the party. (A flat guess rated a Death Knight like a 1st-tier skeleton and below any
  // damage spell, so a necromancer on Auto never raised anything. Then the body was weighed against a practice
  // dummy and as if it lived four turns, so a level-64 caster raised level-24 skeletons for level-78 liches to cut
  // down at a blow, turn after turn, instead of casting.) How long it lasts: its HP against the hardest blow any one
  // of these foes lands on it; one felled at a blow gets next to nothing done before it is gone.
  summonWorth(u, ab, C, tx, tz) {
    // weighed once a turn (it is asked for every cell the summon could land on, from every cell u could stand on)
    if (this._swTurn !== this.turnKey) { this._sw = new Map(); this._swTurn = this.turnKey; }
    const sm = ab.summon || {};
    const corpse = sm.fromCorpse ? this.corpses.findLast((k) => k.x === tx && k.z === tz) || this.corpses[0] : null;
    const key = `${u.uid}|${ab.name}|${corpse ? corpse.lvl : ''}|${C.foes.length}`;
    if (this._sw.has(key)) return this._sw.get(key);
    const bodies = this.summonPreview(u, ab, corpse);
    // (one that stays for the whole battle is worth more turns to the Tomb's own, who call it at the start; Mahoraga, who
    // stays though his caller falls, to whoever has him)
    const turns = Math.min((sm.turns || 5) + 2 * traitN(u, 'wild'), bodies[0]?.stays ? 10 : u.allOut && sm.turns >= 90 ? 7 : 4);
    const pressure = C.foes.reduce((s, f) => s + this.dps(f), 0);
    const foes = C.foes.filter((f) => f.alive);
    const hurts = (z) => (foes.length ? foes.reduce((s, f) => s + this.expectedHit(z, f), 0) / foes.length : this.dps(z));
    const lasts = (z) => {
      const blow = Math.max(0, ...foes.filter((f) => !this.disabled(f)).map((f) => this.expectedHit(f, z)));
      // (each kind of blow hurts Mahoraga less the oftener it falls: he stands about twice as long as his health says)
      return blow > 0 ? clamp((z.maxHp / blow) * (z.s.art?.adaptMost ? 2 : 1) - 0.5, 0.2, turns) : turns;
    };
    // and, for one that can mend (a wraith's Touch of the Grave), the friends of its kind it can keep standing
    const mends = (z) => {
      const hs = (z.abilities || []).map((id) => ABILITIES[id]).filter((ab) => ab?.kind === 'heal' && !ab.revive);
      if (!hs.length) return 0;
      const kin = (C.friends || [u]).filter((f) => f.alive && hs.some((ab) => this.healEffect(ab, f) === 'heal'));
      return kin.length ? Math.min(kin.reduce((s, f) => s + f.maxHp, 0) * 0.15, 6 + turns * 3) : 0;
    };
    // (Mahoraga is called first of all: every turn he is out is a turn more of him, and he learns)
    const v = bodies.length ? bodies.reduce((s, z) => s + hurts(z) * lasts(z) * 0.6 + Math.min(z.maxHp, pressure * 2) * 0.25 + mends(z), 8) * (bodies[0].stays ? 2.5 : 1) : 14 + Math.min(sm.turns || 5, 6) * 4;
    this._sw.set(key, v);
    return v;
  },
  // ------------------------------------------------------------ the next few turns
  // A short look at u's own next turns (LOOK_TURNS) against the foe it is likeliest to fight, the nearest: what a choice
  // now leaves it able to strike then. Its arts wait on their cooldowns and its SP and MP; a damage buff now (Ability
  // Boost, Rage, Bless, Flame Blade) makes every blow of the turns it lasts harder, a many-cut art's most of all; a big
  // art spent now is not there next turn. A choice is worth what its next turns deal, less what they would deal after a
  // plain Attack now (so Attack itself adds nothing), each turn further off counting a little less, and nothing past
  // what the foes have left to lose, the rest of the party wearing them down too. Without it a buff was weighed by the
  // plain swing, and "Sixfold now, plain blows after" always beat "Ability Boost now, a boosted Sixfold next turn".
  // Returns id => worth, or null for a unit that does not plan ahead.
  lookahead(u, C) {
    if (C.look !== undefined) return C.look;
    C.look = null;
    if (!this.smart(u) || !C.foes.length) return null;
    let T = null, td = 1e9;
    for (const f of C.foes) { const d = cheb(u.x, u.z, f.x, f.z) + (f.inf && this.infKeeps(u, f) ? 99 : 0); if (d < td) { td = d; T = f; } } // (one behind Infinity last)
    if (td >= 99) td -= 99;
    const opts = [];
    let kept = false; // (Infinity stands in the way of a blow)
    for (const id of new Set(['attack', ...u.abilities])) {
      const ab = ABILITIES[id];
      if (!ab?.power || !['melee', 'ranged', 'spell'].includes(ab.kind) || ab.fieldOnly || ab.superTier || ab.slay || ab.quick) continue;
      if (ab.uses || ab.itemCharges || ab.xpCost || ab.copies) continue; // once-a-battle and paid-for things are not planned around
      if (u.kind === 'char' && this.gearNeeds(u, ab.requires)) continue;
      if (ab.requires?.shield && !u.shield && !u.wingShield) continue;
      if (isSpellAb(ab) && this.has(u, 'silence')) continue;
      if (ab.tier && T.s.spellImmune >= ab.tier) continue;
      const c = this.attackCalc(u, T, ab, false);
      if (c.physical && T.s.nullify && u.lvl < T.s.nullify) continue;
      if (T.inf && this.infKeeps(u, T, ab)) { kept = true; continue; } // Infinity would stop it next turn too: nothing to make ready for (rpg/infinity.js)
      const hits = (ab.hits === 'missiles' ? clamp(1 + Math.floor(((u.castL ?? u.lvl) - 1) / 4), 1, 5) : ab.hits || 1) + (id === 'attack' && u.s.offhand ? 0.8 : 0);
      const per = this.ramp * (c.lo + c.hi) / 2 * (1 + c.critChance / 100 * (c.critMult - 1)) * Math.max(0, T.resist?.[c.dtype] ?? 1);
      const phys = c.physical || !ab.stat; // a weapon blow, as combat.js resolveOn counts one
      const extra = phys ? this.ramp * [u.s.extra, id !== 'attack' && u.s.offhand?.extra].reduce((n, x) => n + (x ? x[1] * Math.max(0, T.resist?.[x[0]] ?? 1) : 0), 0) : 0;
      opts.push({ id, c, hits, per, phys, extra, sp: ab.sp || 0, mp: ab.mp || 0, cd: ab.cd || 0 });
    }
    if (!opts.length) return kept ? (C.look = () => 0) : null;
    const flameHit = (4 + u.lvl * 0.6) * Math.max(0, T.resist?.fire ?? 1);
    // the damage buffs u has on it now (already in attackCalc's numbers), and how many of its next turns each lasts
    const val = (sid, v) => (sid === 'atk_up' ? v || 0.2 : sid === 'acc_up' ? v || 0 : 1);
    const held = u.statuses.filter((s) => LOOK.has(s.id)).map((s) => ({ sid: s.id, val: val(s.id, s.value), until: s.fresh ? s.turns : s.turns - 1 }));
    const at = (list, j) => {
      const B = { atk_up: 0, rage: 0, bless: 0, acc_up: 0, flameblade: 0 };
      for (const b of list) if (j <= b.until) B[b.sid] = Math.max(B[b.sid], b.val);
      return B;
    };
    const now = at(held.map((b) => ({ ...b, until: 0 })), 0);
    const dmg = (o, B) => {
      const ch = o.c.physical ? clamp(o.c.chance + (B.acc_up - now.acc_up) + 10 * (B.bless - now.bless), 5, 98) / 100 : o.c.chance / 100;
      const mult = Math.max(0.1, o.c.mult + (B.atk_up - now.atk_up) + 0.5 * (B.rage - now.rage) + 0.1 * (B.bless - now.bless));
      const land = o.hits * ch;
      return o.per * mult * land + land * (o.extra + (o.phys && B.flameblade ? flameHit : 0));
    };
    const pool0 = C.foes.reduce((s, f) => s + f.hp, 0);
    const others = C.friends.reduce((s, f) => s + (f === u ? 0 : this.dpsVs(f, C.foes)), 0) * 0.6;
    const reachR = u.s.ranged ? u.s.range || 1 : 1, mv = Math.max(1, this.moveRange(u));
    const wait = Math.max(0, Math.ceil((td - reachR - mv) / (mv * 1.5))); // turns still spent closing in
    const keep = LOOK_KEEP * (C.hpF < 0.35 ? 0.7 : 1);
    const sim = (first) => {
      const fa = ABILITIES[first];
      const cds = {};
      for (const o of opts) cds[o.id] = u.cds[o.id] || 0;
      let sp = u.sp - (fa.sp || 0), mp = u.mp - (fa.mp || 0);
      if (fa.cd) cds[first] = fa.cd + 1 - encoreCut(u, fa);
      const list = held.slice();
      for (const [sid, , turns, v] of fa.selfStatus || []) if (LOOK.has(sid)) list.push({ sid, val: val(sid, v), until: turns + (fa.school === 'song' && u.traits.has('virtuoso') ? 1 : 0) });
      const o0 = opts.find((o) => o.id === first);
      let pool = pool0 - (o0 ? dmg(o0, now) : 0) - others, total = 0;
      for (let j = 1; j <= LOOK_TURNS; j++) {
        for (const k in cds) if (cds[k] > 0) cds[k]--;
        sp = u.s.endless ? u.maxSp : Math.min(u.maxSp, sp + Math.max(1, Math.round(u.maxSp * 0.06)));
        if (u.s.mpRegen > 0 && u.maxMp) mp = Math.min(u.maxMp, mp + Math.max(1, Math.round(u.maxMp * u.s.mpRegen)));
        if (j <= wait || pool <= 0) continue;
        const B = at(list, j);
        let best = 0, bo = null;
        for (const o of opts) {
          if (cds[o.id] > 0 || o.sp > sp || o.mp > mp) continue;
          const d = dmg(o, B);
          if (d > best) { best = d; bo = o; }
        }
        if (bo) { if (bo.cd) cds[bo.id] = bo.cd + 1 - encoreCut(u, ABILITIES[bo.id]); sp -= bo.sp; mp -= bo.mp; }
        const got = Math.min(best, pool);
        total += got * keep ** j;
        pool -= got + others;
      }
      return total;
    };
    const base = sim('attack'), memo = new Map();
    // in the same coin as a blow struck now, which actionValue weighs by how much the target matters (threat)
    const tf = clamp(1 + this.threat(u, T) / 80, 0.5, 2);
    C.look = (id) => {
      if (id === 'attack') return 0;
      let v = memo.get(id);
      if (v === undefined) {
        const ab = ABILITIES[id];
        v = ab && (opts.some((o) => o.id === id) || (ab.selfStatus || []).some(([sid]) => LOOK.has(sid))) ? (sim(id) - base) * tf : 0;
        memo.set(id, v);
      }
      return v;
    };
    return C.look;
  },
  resourceCost(u, ab) {
    const mp = ab.mp || 0, sp = ab.sp || 0;
    const mpw = mp ? 0.3 * (1 + 2 * (1 - u.mp / Math.max(1, u.maxMp))) : 0;
    const spw = sp ? 0.22 * (1 + 1.5 * (1 - u.sp / Math.max(1, u.maxSp))) : 0;
    return mp * mpw + sp * spw;
  },

  // ------------------------------------------------------------ items (the party's shared pack)
  itemPlans(u, reach, C, start = reach[0]) {
    const bag = this.bag(u);
    if (u.side !== 'ally' || u.kind !== 'char' || u.acted || !bag?.length) return [];
    const out = [];
    for (const stack of bag) {
      const it = ITEMS[stack.id], U = it?.use;
      if (!U?.battle || stack.n <= 0) continue;
      const price = Math.min(30, (it.value || 50) / 40); // dear things are kept for when they matter
      if (U.flee) {
        if (!this.canFlee) continue;
        const party = C.friends.filter((f) => f.kind === 'char');
        const avg = party.reduce((s, f) => s + f.hp / f.maxHp, 0) / Math.max(1, party.length);
        const foeHp = C.foes.reduce((s, f) => s + f.hp, 0), ourDps = party.reduce((s, f) => s + this.dps(f), 0);
        if (avg < 0.25 && foeHp > ourDps * 4 && party.reduce((s, f) => s + this.threatTo(f), 0) > party.reduce((s, f) => s + f.hp, 0) * 0.6) out.push({ x: u.x, z: u.z, item: stack.id, tx: u.x, tz: u.z, v: 500 });
        continue;
      }
      if (U.hourglass) continue; // the cash-shop Hourglass is yours to spend, not the auto battle's
      if (U.summon) { // the Goblin General's Horn: blown only when the fight is long and hard
        const party = C.friends.filter((f) => f.kind === 'char');
        const foeHp = C.foes.reduce((s, f) => s + f.hp, 0), ourDps = party.reduce((s, f) => s + this.dps(f), 0);
        const cells = this.summonCells(u);
        if (cells.length && foeHp > ourDps * 5) out.push({ x: u.x, z: u.z, item: stack.id, tx: cells[0][0], tz: cells[0][1], v: 40 + Math.min(60, foeHp / Math.max(1, ourDps)) });
        continue;
      }
      if (U.dmg) { // thrown flasks
        for (const n of reach) {
          for (const f of C.foes) {
            if (cheb(n.x, n.z, f.x, f.z) > (U.range || 4)) continue;
            let v = 0, hit = 0, kills = 0;
            for (const g of C.foes) if (cheb(g.x, g.z, f.x, f.z) <= (U.aoe || 0) && flaskHurts(U, g)) {
              let d = flaskDamage(U, g) * this.ramp * (u.traits.has('brew') ? 1.25 : 1); // Field Alchemy
              const r = g.resist?.[U.dtype]; if (r != null) d *= Math.max(0, r);
              if (d <= 0 || (g.inf && this.infKeeps(u, g))) continue; // (it would stop in front of Gojo: rpg/infinity.js)
              hit++; if (d >= g.hp) kills++;
              v += Math.min(d, g.hp) + (d >= g.hp ? 12 + this.dps(g) * 2 : 0);
              v -= this.heldLoss(g, C, Math.min(d, g.hp), d >= g.hp * 0.95); // one out of the fight for now comes later
              if (U.status) v += this.statusValue(u, g, U.status[0], U.status[1], U.status[2], U.status[3], C);
            }
            if (hit < 2 && !kills) continue; // keep flasks for a crowd or a finishing throw
            v = v - price - 6;
            if (v > 0) out.push({ x: n.x, z: n.z, item: stack.id, tx: f.x, tz: f.z, v, cost: n.cost });
          }
        }
        continue;
      }
      if (U.cast) {
        const ab = ABILITIES[U.cast];
        if (!ab) continue;
        const free = { ...ab, mp: 0, sp: 0 }, save = { matk: u.s.matk, natk: u.s.natk, heal: u.s.heal };
        for (const k in save) u.s[k] = Math.max(u.s[k] ?? 0, 4 + ab.tier * 6);
        try {
          for (const n of ab.kind === 'summon' ? [reach[0]] : reach) {
            for (const [tx, tz] of this.targetCells(u, U.cast, n.x, n.z)) {
              const v = this.planValue(u, U.cast, free, n, tx, tz, C, start, 'scroll:') - price - 6;
              if (v > 0) out.push({ x: n.x, z: n.z, item: stack.id, tx, tz, v, cost: n.cost });
            }
          }
        } finally { Object.assign(u.s, save); }
        continue;
      }
      // drinks and salves: on yourself or an ally next to you
      for (const n of reach) {
        for (const t of C.friends) {
          if (t.kind !== 'char' && t.kind !== 'monster') continue;
          if (t.summoner) continue;
          if (cheb(n.x, n.z, t.x, t.z) > 1) continue;
          const undead = t.tags.includes('undead');
          let v = 0;
          const amt = ((U.heal || 0) + (U.healPct ? t.maxHp * U.healPct : 0)) * (u.traits.has('brew') ? 1.5 : 1);
          if (amt) {
            if (U.negative ? !undead : undead) continue; // the wrong energy would hurt them
            const f = t.hp / t.maxHp;
            if (f < 0.45 || this.threatTo(t) >= t.hp) v += this.healValue(u, t, amt, C) * 1.1;
          }
          if (U.mp && t.maxMp) {
            const cheapest = Math.min(99, ...t.abilities.map((id) => ABILITIES[id]?.mp || 99));
            if (t.mp < cheapest || t.mp / t.maxMp < 0.2) v += Math.min(U.mp, t.maxMp - t.mp) * 0.9 * (C.foes.length ? 1 : 0);
          }
          if (U.sp) {
            const cheapest = Math.min(99, ...t.abilities.map((id) => ABILITIES[id]?.sp || 99));
            if (t.sp < cheapest) v += Math.min(U.sp, t.maxSp - t.sp) * 0.5;
          }
          if (U.cure) for (const st of t.statuses) if (U.cure.includes(st.id)) v += (st.value || 3) * st.turns + 4;
          v -= price;
          // they can drink it themselves on their own turn, unless they cannot act or would not live that long
          if (t !== u) v *= this.disabled(t) || this.threatTo(t) >= t.hp ? 0.9 : 0.35;
          if (v > 4) out.push({ x: n.x, z: n.z, item: stack.id, tx: t.x, tz: t.z, v, cost: n.cost });
        }
      }
    }
    return out;
  },

  // ------------------------------------------------------------ the turn
  aiContext(u, taunter) {
    const foes = this.foesOf(u);
    // charmed, its friends are those who charmed it (and itself); its foes are its own side (combat.js hostile)
    const friends = this.charmed(u) ? this.units.filter((v) => v.alive && (v === u || (v.side !== u.side && v.side !== 'neutral'))) : this.units.filter((v) => v.alive && v.side === u.side);
    const C = { foes, friends, taunter, role: this.role(u), hpF: u.hp / u.maxHp };
    C.danger = this.dangerMap(u, foes, C);
    C.units = this.units.filter((v) => v.alive);
    C.vcache = new Map();
    // what this side does to these foes in a turn (not to a practice dummy: against armour like a Fog Knight's it is a
    // seventh of that)
    C.partyDps = friends.reduce((s, f) => s + this.dpsVs(f, foes), 0) * 0.6;
    // whom each foe is likely to go for next, worked out once from where everyone stands now (aimOf)
    C.aim = new Map();
    for (const f of foes) this.aimOf(f, C);
    // the marks of foes' prayers on the ground, and what each would do to u if it stood in one when it lands
    C.marks = this.worshipMarks().filter((m) => !m.sanctuary && this.hostile(u, this.units.find((v) => v.uid === m.uid) || u)).map((m) => ({ ...m, hurt: this.markHurt(m, u) }));
    return C;
  },
  runAI(u) {
    u.aiTurns = (u.aiTurns | 0) + 1; // its own turns so far (bestPlan: the Tomb's own open with their best)
    if(u.frameId && !u.insideFrame && this.canMove(u)){
      const f=this.units.find(v=>v.uid===u.frameId);
      if(f?.alive && (f.noMp || u.mp>=100) && (u.hp<u.maxHp*.7 || this.foesOf(u).some(v=>v.lvl>=u.lvl*.65)))
        this.move(u,f.x,f.z);
    }
    // waiting (u.waits: his own turns of it): he stands and lets them come at him (game/raid.js); then he toys with
    // them for u.toying more turns (bestPlan)
    if (u.waits > 0 && u.hp > u.maxHp * 0.75) {
      u.waits--;
      this.emit({ type: 'text', uid: u.uid, text: u.waitLine || `${u.name} does nothing. He lets them come.` });
      return this.endTurn(u);
    }
    u.toyTurn = u.toying > 0; // this turn is one of them
    if (u.toying > 0) u.toying--;
    if (u.ai === 'civilian') return this.aiCivilian(u);
    if (this.war && this.has(u, 'rout')) return this.aiRout(u);
    if (this.war?.escape && u.side === 'ally' && u.controlled) return this.aiLeadOut(u);
    // fleeing monsters
    if (u.side === 'enemy' && u.flee && !this.taShutIn(u) && u.hp / u.maxHp < 0.3 && this.alive('enemy').length <= this.alive('ally').length && this.rng.chance(u.flee)) {
      u.alive = false; this.fled.push(u);
      this.emit({ type: 'flee', uid: u.uid, text: `${u.name} flees!` });
      this.checkEnd();
      return;
    }
    const foes = this.foesOf(u);
    if (!foes.length) { this.endTurn(u); return; }
    // fear: run away
    if (this.has(u, 'fear') && !this.has(u, 'rage')) {
      const reach = this.reachable(u);
      let best = null, bd = -Infinity;
      for (const n of reach.values()) { const d = Math.min(...foes.map((f) => cheb(n.x, n.z, f.x, f.z))) * 3 - this.groundCost(u, n) * 0.5; if (d > bd) { bd = d; best = n; } } // away, but not into the flames
      if (best) this.move(u, best.x, best.z);
      this.emit({ type: 'text', text: `${u.name} cowers in fear.` });
      this.endTurn(u);
      return;
    }
    const taunt = this.stat(u, 'taunt');
    const taunter = taunt && this.units.find((v) => v.uid === taunt.src && v.alive);
    // Auto pressed after the player already acted this turn: only the step back is left to decide
    if (u.acted) { if (u.worship?.kind === 'chant') this.aiChantStep(u, this.aiContext(u, taunter)); else this.aiReposition(u, taunter); if (this.state === 'active' && this.cur === u) this.endTurn(u); return; }
    let C = this.aiContext(u, taunter);
    // Trap Trick's free deck work (Stack the Deck, Shuffle Up, Trap Card) first, where it stands (rpg/trickery.js)
    if (u.tk && this.tkQuick(u, C)) { if (this.state !== 'active' || !u.alive || this.cur !== u) return; C = this.aiContext(u, taunter); }
    // Hellsing's change and his step, which cost no action (rpg/revenant.js)
    if (this.hsQuick(u, C)) { if (this.state !== 'active' || !u.alive || this.cur !== u) return; C = this.aiContext(u, taunter); }
    // Ainz's hourglass and the Goal of All Life Is Death: free, and only when they would do something (rpg/tombarts.js)
    if (u.allOut && !this.charmed(u) && this.taQuick(u)) { if (this.state !== 'active' || !u.alive || this.cur !== u) return; C = this.aiContext(u, taunter); }
    // cowards break off when hurt
    if (u.style === 'coward' && C.hpF < 0.4 && !this.has(u, 'rage')) {
      this.emit({ type: 'text', text: `${u.name} backs away.` });
      this.aiMoveTo(u, this.aiBestCell(u, C, (n) => Math.min(...foes.map((f) => cheb(n.x, n.z, f.x, f.z))) * 3));
      if (u.alive && this.state === 'active' && !u.acted) { const c = this.targetCells(u, 'attack'); if (c.length) this.act(u, 'attack', c[0][0], c[0][1]); }
      if (this.state === 'active' && this.cur === u) this.endTurn(u);
      return;
    }
    const plan = this.bestPlan(u, C);
    // turns in a row spent only on buffs and guards (bestPlan, momentum); a blow, a heal, a summon or an item ends the run
    u.aiGuardRun = plan && !plan.item && this.guardLike(ABILITIES[plan.id]) ? (u.aiGuardRun || 0) + 1 : plan ? 0 : u.aiGuardRun || 0;
    // turns in a row out of the fight (posValue): nothing done to a foe, no body called, nobody mended who needed it
    u.aiHold = this.idlePlan(u, plan) ? (u.aiHold || 0) + 1 : 0;
    if (plan) {
      if (plan.x !== u.x || plan.z !== u.z) this.move(u, plan.x, plan.z);
      if (this.state === 'active' && u.alive && this.cur === u) {
        if (plan.item) this.useItem(u, plan.item, plan.tx, plan.tz);
        else this.act(u, plan.id, plan.tx, plan.tz, { charge: plan.charge });
        // metamagic leaves the action free: now the spell it shapes
        if (ABILITIES[plan.id]?.quick && !u.acted && this.state === 'active' && u.alive && this.cur === u) {
          const kept = u.statuses, far = this.has(u, 'infall'); if (far) u.statuses = kept.filter((s) => s.id !== 'infall'); // (it will not last: what stops a foe for longer is worth as much as ever)
          let next; try { next = this.bestPlan(u, this.aiContext(u, taunter)); } finally { if (far) u.statuses = kept; }
          if (next && !next.item && !ABILITIES[next.id]?.quick) { if (next.x !== u.x || next.z !== u.z) this.move(u, next.x, next.z); if (this.state === 'active' && u.alive && this.cur === u) this.act(u, next.id, next.tx, next.tz, { charge: next.charge }); }
        }
        // Opportunist: a kill gave the action back, so take it (each one given back, once)
        for (let k = 0; !this.clash && !u.acted && (u.oppActs || 0) > k && this.state === 'active' && u.alive && this.cur === u; k++) {
          const next = this.bestPlan(u, this.aiContext(u, taunter));
          if (!next) break;
          if (next.x !== u.x || next.z !== u.z) this.move(u, next.x, next.z);
          if (this.state !== 'active' || !u.alive || this.cur !== u) break;
          if (next.item) this.useItem(u, next.item, next.tx, next.tz); else this.act(u, next.id, next.tx, next.tz, { charge: next.charge });
        }
      }
      if (this.clash) { this.clash.ai = true; return; } // it opened a domain, and a person is asked whether to join in: the rest of this turn waits (rpg/clash.js)
      if (this.state === 'active' && u.alive && this.cur === u) { if (u.worship?.kind === 'chant') this.aiChantStep(u, this.aiContext(u, taunter)); else this.aiReposition(u, taunter); }
    } else this.aiIdle(u, C);
    if (this.state === 'active' && this.cur === u) this.endTurn(u);
  },
  // Every (cell, ability or item, target) option, valued; the best worth doing, or null.
  bestPlan(u, C) {
    let reach = [...this.reachable(u).values()];
    const start = reach.find((n) => n.x === u.x && n.z === u.z) || { x: u.x, z: u.z, cost: 0 };
    const pos = new Map(reach.map((n) => [n.x + ',' + n.z, this.posValue(u, n, C)]));
    // Trap Trick stepping through her Wonderland can stand almost anywhere (rpg/trickery.js tkBlinkCells): only the
    // best-placed cells, and the best within a card's throw of a foe, are weighed for what to do from them
    if (reach.length > 64 && this.tkBlinks?.(u)) {
      const v = (n) => pos.get(n.x + ',' + n.z), by = reach.filter((n) => n !== start).sort((a, b) => v(b) - v(a));
      reach = [...new Set([start, ...by.slice(0, 32), ...by.filter((n) => C.foes.some((f) => cheb(n.x, n.z, f.x, f.z) <= 5)).slice(0, 24)])];
    }
    // standing still to act keeps the move for afterwards: shoot, then back off
    const canAfter = (C.role.after || C.hpF < 0.5 || u.traits.has('flow')) && !this.has(u, 'root');
    const bestAfter = canAfter ? Math.max(...pos.values()) : pos.get(start.x + ',' + start.z);
    const posOf = (n) => (n === start || (n.x === start.x && n.z === start.z) ? bestAfter : pos.get(n.x + ',' + n.z)) - n.cost * 0.1;
    let best = null, bs = -Infinity, bestDo = null, bsDo = -Infinity; // bestDo: the best that is not a buff or a guard
    // a monster keeps its super-tier magic back until it is hurt or faces an army, the way the story's mightiest do
    // (owner's rule) except the Tomb's own (u.allOut): they open every battle with everything they have
    const holdBack = u.kind === 'monster' && !u.allOut && u.hp > u.maxHp * 0.6 && this.units.filter((v) => v.alive && this.hostile(u, v)).length < 6;
    // one who toys with his foes (u.toying: his own turns of it left; game/raid.js) lets them come at him: nothing that
    // strikes many at once, nothing past the third tier, until the turns run out or he is hurt
    const toy = u.toyTurn && u.hp > u.maxHp * 0.75;
    const toyed = (ab) => toy && ab && (ab.aoe || ab.line || ab.superTier || (ab.kind === 'spell' ? (ab.tier ?? 99) > 3 : (ab.power || 0) > 1.5)); // a spell of no stated tier counts as past it
    // a charmed one only strikes its own side: it does not mend, bless or summon for anyone, or use the party's things
    const charmed = this.charmed(u);
    const harmful = (ab) => ab && !['heal', 'buff', 'summon', 'utility'].includes(ab.kind) && ab.target !== 'ally' && ab.target !== 'corpse' && (ab.target !== 'self' || (ab.power && ab.aoe));
    const shut = u.abilities.some((id) => domainOf(ABILITIES[id])) && (this.clashWaits(u) || this.clashLoses(u)); // a domain that would likely lose the clash it starts, or one over a friend's (rpg/clash.js)
    const ids = [...new Set(['attack', ...u.abilities])].filter((id) => id!=='frame_exit' && !this.canUse(u, id) && !(shut && domainOf(ABILITIES[id])) && !(holdBack && ABILITIES[id]?.superTier) && !toyed(ABILITIES[id]) && (!charmed || harmful(ABILITIES[id])));
    // what each choice leaves for its next turns: a buff before the big art, a big art not wasted (lookahead)
    const look = this.lookahead(u, C);
    for (const id of ids) {
      const ab = ABILITIES[id];
      if (!ab || ab.fieldOnly || (ab.kind === 'utility' && !ab.teleportBehind && !ab.tk && !ab.hs) || (ab.hs && ab.quick) || ab.worship) continue; // prayers and chants: below
      const selfOnly = ab.target === 'self' && !ab.power && !ab.aoe;
      const later = look ? look(id) : 0;
      // (owner's rule) the Tomb's own (u.allOut) open every battle with their best: in their first three turns their
      // super-tier, once-a-battle, seventh-tier-and-up and long-cooldown arts count for more, so they are spent at the
      // start and not kept back (but not Perfect Warrior, which would silence a caster for the rest of the fight). An
      // art that would do nothing here (an order the foe is too strong to obey) is worth nothing all the same.
      const opening = u.allOut && (u.aiTurns | 0) <= 3 && (ab.superTier || ab.uses || (ab.tier ?? 0) >= 7 || (ab.cd ?? 0) >= 3) && !ab.selfStatus?.some(([sid]) => sid === 'silence') ? (ab.uses === 1 ? 1.65 : 1.35) : 1; // what there is one of, first (Shalltear's Einherjar)
      // (a cell with nobody within its area is worth nothing, planValue: not even looked at)
      const r = ab.aoe || 0, want = this.freeCell(ab) && later * opening <= 0.5 ? (x, z) => C.units.some((v) => cheb(v.x, v.z, x, z) <= r) : null;
      for (const n of selfOnly ? [start] : reach) {
        if ((ab.charge || ab.still) && n !== start) continue; // a charge is the move; an aimed shot needs you not to have moved
        for (const [tx, tz] of this.targetCells(u, id, n.x, n.z, want)) {
          const v = (this.planValue(u, id, ab, n, tx, tz, C, start) + later) * opening * (ab.superTier ? this.superOdds(u, C, n) : 1); // (drawn out first, and may be broken: rpg/supercast.js)
          if (v <= 0.5) continue;
          // a charge ends next to its target: value that cell, not the start
          let p = posOf(n);
          if (ab.charge) { const path = this.chargePath(u, tx, tz), [ex, ez] = path[path.length - 1]; p = this.posValue(u, { x: ex, z: ez, cost: 0, harm: this.pathHarm(u, path) }, C); } // and the fire it runs through
          if (ab.teleportBehind) { const t = this.unitAt(tx, tz); if (t) p = this.posValue(u, { x: t.x - t.fx, z: t.z - t.fz, cost: 0 }, C) + 2; }
          // Momentum: a buff or a guard only buys time, and time is worth something only if it is used. Each of u's own
          // turns in a row spent on them (u.aiGuardRun, runAI) makes the next count for less, so against a foe that
          // hits hard and can hardly be hurt Auto still strikes between its wards instead of renewing them for ever
          // (a level 86 Rimuru cast Magic Shield, Haste and Stoneskin 900 times at an Elder Soul Eater and never hit it).
          // A mend for a scratch counts for less in the same way, the longer u has kept out of the fight (u.aiHold).
          const scratch = u.aiHold && ab.kind === 'heal' && this.idlePlan(u, { id, tx, tz });
          let total = (u.aiGuardRun && this.guardLike(ab) ? v * 0.5 ** u.aiGuardRun : scratch ? v * 0.5 ** u.aiHold : v) + p;
          // Rimuru still respects legal actions, collateral damage and the player's tactic.
          // Prefer healing through contact when hurt and exploiting a known weakness.
          if(u.ref?.predation){
            const target=this.unitAt(tx,tz);
            const hurt=1-u.hp/u.maxHp;
            if(ab.lifesteal) total+=v*hurt*(u.lvl<=5?1.6:1);
            if(u.ref.learned.includes(id) && target?.side!==u.side && target?.resist?.[ab.dtype]>1)
              total+=v*(u.passives.includes('tempest_raphael') ? .45 : .25);
            if(u.lvl<=5 && hurt>.45 && p<0) total+=p*.5;
          }
          if (total > bs) { bs = total; best = { x: n.x, z: n.z, id, tx, tz, v }; }
          if (!this.guardLike(ab) && total > bsDo) { bsDo = total; bestDo = { x: n.x, z: n.z, id, tx, tz, v }; }
        }
      }
    }
    // a Spiritualist's prayers and chants (rpg/worship.js), valued per turn they take; one who kneels to pray stays
    // where they knelt, so the cell is valued as it is, not as the best one left to step to afterwards
    for (const w of charmed ? [] : this.worshipPlans(u, reach, C, start, ids)) {
      const p = w.kneel ? pos.get(w.x + ',' + w.z) - (w.node?.cost || 0) * 0.1 : posOf(w.node || start);
      const total = w.v + p;
      if (total > bs) { bs = total; best = w; }
    }
    for (const it of charmed ? [] : this.itemPlans(u, reach, C, start)) {
      const p = it.x === start.x && it.z === start.z ? bestAfter : pos.get(it.x + ',' + it.z) - (it.cost || 0) * 0.1;
      const total = it.v + p;
      if (total > bs) { bs = total; best = { x: it.x, z: it.z, item: it.item, tx: it.tx, tz: it.tz, v: it.v }; }
    }
    // Act only if acting beats simply walking to the best cell it can reach and holding there.
    const idle = Math.max(...reach.map((n) => pos.get(n.x + ',' + n.z) - n.cost * 0.1));
    // Momentum, firmly: after two turns in a row of buffs and guards, a third is not taken while there is a blow, a
    // heal or a summon worth making from somewhere no worse than holding still
    if (best && !best.item && (u.aiGuardRun || 0) >= 2 && this.guardLike(ABILITIES[best.id]) && bestDo && bestDo.v > 0.5 && bsDo >= idle - 0.25) return bestDo;
    return best && best.v > 0.5 && bs >= idle - 0.25 ? best : null;
  },
  // Buys time rather than spending it: a buff, a ward or a guard on yourself or a friend that harms nobody (not a heal,
  // a summon, or an attack that also steels you).
  guardLike(ab) { return !!ab && !ab.power && (ab.kind === 'buff' || (ab.kind !== 'heal' && ab.kind !== 'summon' && (ab.target === 'self' || ab.target === 'ally') && !ab.aoe)); },
  // A turn spent out of the fight: nothing at all, a buff or a guard, or a mend for someone hardly hurt.
  idlePlan(u, plan) {
    if (!plan) return true;
    if (plan.item || !plan.id) return false;
    const ab = ABILITIES[plan.id];
    if (this.guardLike(ab)) return true;
    if (ab?.kind !== 'heal' || ab.revive) return false;
    const to = ab.allies ? this.healArea(u, ab) : [this.unitAt(plan.tx, plan.tz)].filter(Boolean);
    return !to.some((f) => this.hostile(u, f) ? this.healEffect(ab, f, u) === 'harm' : f.hp < f.maxHp * 0.65);
  },
  aiMoveTo(u, n) { if (n && (n.x !== u.x || n.z !== u.z)) this.move(u, n.x, n.z); },
  // The HP the ground costs u to reach cell n of reachable() and stand on it into its next turn (fire, thorns, holy or
  // defiled ground that harms it): for the moves made without posValue (fear, a rout, a civilian running).
  groundCost(u, n) { const g = this.groundAt(n.x, n.z); return (n.harm || 0) + Math.max(0, this.groundLasts(g) ? this.groundHarm(u, g, false) : 0); },
  aiBestCell(u, C, extra) {
    let best = null, bs = -1e9;
    for (const n of this.reachable(u).values()) {
      const s = this.posValue(u, n, C) + (extra ? extra(n) : 0) - n.cost * 0.1;
      if (s > bs) { bs = s; best = n; }
    }
    return best;
  },
  // After acting: ranged units, casters, healers and the wounded step to the best cell left to them.
  aiReposition(u, taunter) {
    if (!this.canMove(u)) return;
    const C = this.aiContext(u, taunter);
    if (!C.foes.length) return;
    // out of the fight too long (posValue): the turn went on a buff or a scratch, so the step goes toward the foe
    if (this.keptOut(u, C) > 0) return this.aiMoveTo(u, this.aiCloseIn(u, C));
    if (!(C.role.after || C.hpF < 0.5 || u.extraMove > 0)) return;
    const here = this.posValue(u, { x: u.x, z: u.z, cost: 0 }, C);
    const best = this.aiBestCell(u, C);
    if (best && this.posValue(u, best, C) - best.cost * 0.1 > here + 1.5) this.move(u, best.x, best.z);
  },
  // How many turns too long u has kept out of the fight (u.aiHold, runAI): the badly hurt may take longer over it.
  keptOut(u, C) { return (u.aiHold || 0) - (C.hpF > 0.45 ? 1 : 3); },
  // The best cell to be in for acting next turn: toward the foe it would go for.
  aiCloseIn(u, C) {
    const R = C.role;
    const target = C.taunter || C.foes.reduce((a, b) => (this.threat(u, a) > this.threat(u, b) ? a : b));
    const reachNext = R.ranged ? Math.max(u.s.range, 4) : 1;
    return this.aiBestCell(u, C, (n) => {
      const d = cheb(n.x, n.z, target.x, target.z);
      // close in to where it can act next turn (melee: next to the target; ranged: inside its range)
      let s = -Math.max(0, d - reachNext) * (R.ranged ? 1.2 : 2.2);
      if (C.hpF < 0.3 && !R.contact) s *= 0.3;
      return s;
    });
  },
  // Nothing worth doing from anywhere it can reach this turn: get into position for the next one.
  aiIdle(u, C) {
    this.aiMoveTo(u, this.aiCloseIn(u, C));
    // nothing to hit: rangers watch the approaches; guards simply hold (ending the turn raises their guard)
    if (this.state === 'active' && u.alive && this.canOverwatch(u)) this.setOverwatch(u);
  },
  // A soldier whose line has broken runs for the edge of the field their side came from, keeping clear of the
  // enemy where it can, and leaves the field from it. In the rout at Katze (war.escape) a panicking soldier with
  // nobody to follow runs blind: he stumbles half as far, not always the right way, and now and then throws himself
  // down among the dead and will not get up. One of the party within 2 cells, and he follows them out at a run.
  aiRout(u) {
    const reach = this.reachable(u), foes = this.foesOf(u);
    let lim = Infinity, blind = 0;
    if (this.war.escape && u.side === 'ally') {
      const led = this.units.some((v) => v.alive && v.side === 'ally' && v.controlled && cheb(v.x, v.z, u.x, u.z) <= 2);
      if (!led) {
        if (this.rng.chance(0.35)) {
          if (!u.cowerSaid) { u.cowerSaid = true; this.emit({ type: 'text', text: `${u.name} throws himself down among the dead and will not get up.` }); }
          if (this.cur === u) this.endTurn(u);
          return;
        }
        lim = Math.max(1, Math.floor(this.moveRange(u) / 2)); blind = 3;
      } else if (!u.ledSaid) { u.ledSaid = true; this.emit({ type: 'callout', uid: u.uid, label: 'Follows you', text: `${u.name} sees you and follows.` }); }
    }
    let best = null, bs = Infinity;
    for (const n of reach.values()) {
      if (n.cost > lim) continue;
      const near = foes.length ? Math.min(...foes.map((f) => cheb(n.x, n.z, f.x, f.z))) : 9;
      const s = this.edgeDist(u.side, n.x, n.z) * 2 - Math.min(near, 4) * 0.7 + n.cost * 0.05 + (blind ? this.rng.float() * blind : 0) + this.groundCost(u, n) * 0.4;
      if (s < bs) { bs = s; best = n; }
    }
    if (best && (best.x !== u.x || best.z !== u.z)) this.move(u, best.x, best.z);
    if (!u.alive || this.state !== 'active') return;
    if (!this.edgeDist(u.side, u.x, u.z)) { this.leave(u); return; }
    if (this.cur === u) this.endTurn(u);
  },
  // Auto for the party in the rout at Katze: there is nothing here to fight. Keep out of reach of the black shapes,
  // gather up the men within a few cells, and step off the field to the west once nobody near is left to follow
  // (or the shapes are close).
  aiLeadOut(u) {
    const men = this.units.filter((v) => v.alive && v.side === 'ally' && !v.controlled && v.line), foes = this.foesOf(u);
    // how far each of them can strike from where it stands: its move, then its longest blow (a lash along a line
    // reaches past its first cell)
    const reach = (f) => this.moveRange(f) + Math.max(1, ...f.abilities.map((id) => { const ab = ABILITIES[id]; if (!ab || ab.target === 'self') return 1; return (ab.range === 'weapon' ? f.s.range : (ab.range ?? 1) + fartherBy(ab, f.s)) + (ab.line ? ab.line - 1 : 0); }));
    const margin = (x, z) => (foes.length ? Math.min(...foes.map((f) => cheb(x, z, f.x, f.z) - reach(f))) : 99); // > 0: out of their reach next turn
    const pressed = margin(u.x, u.z) <= 1;
    let best = null, bs = Infinity;
    for (const n of this.reachable(u).values()) {
      if (this.unitAt(n.x, n.z) && !(n.x === u.x && n.z === u.z)) continue;
      const e = this.edgeDist(u.side, n.x, n.z), m = margin(n.x, n.z);
      if (!e && !pressed && men.some((v) => cheb(v.x, v.z, n.x, n.z) <= 5)) continue;
      const s = e - Math.min(3, men.filter((v) => cheb(v.x, v.z, n.x, n.z) <= 2).length) * 2 + (m <= 0 ? (1 - m) * 8 : 0) + n.cost * 0.05 + this.groundCost(u, n) * 0.4;
      if (s < bs) { bs = s; best = n; }
    }
    if (best && (best.x !== u.x || best.z !== u.z)) this.move(u, best.x, best.z);
    if (u.alive && this.state === 'active' && this.cur === u) this.endTurn(u);
  },
  aiCivilian(u) {
    const foes = this.foesOf(u);
    const reach = this.reachable(u);
    let best = null, bd = -Infinity;
    for (const n of reach.values()) { const d = (foes.length ? Math.min(...foes.map((f) => cheb(n.x, n.z, f.x, f.z))) : 0) * 3 - this.groundCost(u, n) * 0.5; if (d > bd) { bd = d; best = n; } }
    if (best) this.move(u, best.x, best.z);
    this.endTurn(u);
  },
  // Which foe u most wants to hit (style decides: brutes the nearest, packs gang up, flankers go for the back line).
  threat(u, t, ox = u.x, oz = u.z) {
    // how far t is from being able to strike u, not how far it stands: an archer that has you in range is as close
    // as a sword at your side, and keeping the swords at arm's length does nothing about it
    const d = cheb(ox, oz, t.x, t.z), gap = Math.max(0, d - (t.s.ranged ? t.s.range : t.s.range || 1));
    let s = (1 - t.hp / t.maxHp) * (u.easyAI ? 10 : 40) + (t.isPlayer ? 8 : 0) + (t.side === 'neutral' ? 6 : 0) - gap * 3 + (t.s.heal > 6 ? 5 : 0);
    const st = u.style;
    if (st === 'brute' || st === 'relentless') s -= d * 3;
    if (st === 'coward') s += t.hp < 30 ? 12 : -t.hp / 20;
    if (st === 'pack' && !u.easyAI) s += this.units.filter((v) => v.alive && v !== u && v.side === u.side && cheb(v.x, v.z, t.x, t.z) <= 1).length * 8;
    if (st === 'flanker' || st === 'skirmish') s += t.s.ranged || t.s.heal > 6 ? 8 : 0;
    if (this.has(t, 'mark')) s += 8;
    if (u.combo?.uid === t.uid) s += 6 * u.combo.n; // keep the chain going
    if (this.smart(u)) s += Math.min(20, this.dps(t)); // the dangerous ones first
    // a battle of the war: soldiers go for the other side's banner, and for its commander most of all, since that
    // is what breaks a line (combat.js warLoss)
    if (this.war && !this.war.escape) s += (t.head ? 14 : 0) + (t.standard ? 8 : 0);
    return s;
  },
};

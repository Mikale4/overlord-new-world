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
import { ABILITIES, isSpellAb } from '../data/abilities.js';
import { ITEMS, flaskHurts, flaskDamage } from '../data/items.js';
import { traitN, stackChance } from './traits.js';

const cheb = (ax, az, bx, bz) => Math.max(Math.abs(ax - bx), Math.abs(az - bz));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DISABLING = new Set(['stun', 'sleep', 'charm', 'frozen']);
const isWeaponShot = (u, ab, id) => ab.kind === 'ranged' || (ab.range === 'weapon' && u.s.ranged) || (id === 'attack' && u.s.ranged);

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
  smart(u) { return u.side === 'ally' || u.boss || u.traits.has('focus') || u.kind === 'char'; },

  // ------------------------------------------------------------ estimates
  // Expected damage of one plain attack (or its best ready damaging skill) by a on t.
  expectedHit(a, t) {
    const [lo, hi] = a.s.dmg;
    // what t takes from a kind of harm: nothing from what it drinks in (a wraith's touch on a lich)
    const takes = (dtype) => Math.max(0, t.resist?.[dtype] ?? 1);
    const phys = ((lo + hi) / 2 + (a.s.atkFlat || 0)) * (1 + (a.s.atkPct || 0)) * 20 / (20 + Math.max(0, t.s.def)) * takes(a.s.dtype);
    const hit = clamp(a.s.acc - t.s.eva, 5, 98) / 100;
    let best = phys * hit * (1 + (a.s.crit || 0) / 100 * ((a.s.critMult || 1.5) - 1));
    for (const id of a.abilities || []) {
      const ab = ABILITIES[id];
      if (!ab?.power || !ab.stat || (ab.mp || 0) > a.mp || ab.kind === 'heal') continue;
      const v = ((ab.base || 0) + ab.power * (a.s[ab.stat] || 0)) * 22 / (22 + t.s.mdef) * 0.9 * (ab.hits === 'missiles' ? clamp(1 + Math.floor(((a.castL ?? a.lvl) - 1) / 4), 1, 5) : 1) * takes(!ab.dtype || ab.dtype === 'weapon' ? a.s.dtype : ab.dtype);
      if (v > best) best = v;
    }
    if (t.s.nullify && a.lvl < t.s.nullify) best *= 0.1;
    return best;
  },
  // Rough damage a unit deals in a turn against a typical target.
  dps(a) {
    if (!a._dps || a._dpsTurn !== this.turn) {
      const dummy = { s: { def: 6, mdef: 5, eva: 12, nullify: 0 } };
      a._dps = this.expectedHit(a, dummy); a._dpsTurn = this.turn;
    }
    return a._dps;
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
  // For every cell: how much damage the foes could put into u there before its next turn.
  dangerMap(u, foes) {
    const g = this.grid, map = new Float32Array(g.w * g.h);
    for (const f of foes) {
      if (!f.alive || this.disabled(f)) continue; // stunned, asleep or charmed: no threat next turn
      const est = this.expectedHit(f, u);
      if (est <= 0) continue;
      const sm = f.moved, se = f.extraMove;
      f.moved = false; f.extraMove = 0;
      const reach = this.has(f, 'root') ? [{ x: f.x, z: f.z }] : [...this.reachable(f).values()];
      f.moved = sm; f.extraMove = se;
      let R = f.s.ranged ? f.s.range : (f.s.range || 1);
      for (const id of f.abilities || []) { const ab = ABILITIES[id]; if (ab?.power && typeof ab.range === 'number' && (ab.mp || 0) <= f.mp) R = Math.max(R, ab.range); }
      const hit = new Uint8Array(g.w * g.h);
      for (const n of reach) {
        for (let z = Math.max(0, n.z - R); z <= Math.min(g.h - 1, n.z + R); z++) for (let x = Math.max(0, n.x - R); x <= Math.min(g.w - 1, n.x + R); x++) hit[z * g.w + x] = 1;
      }
      // a foe goes for whoever is nearest: friends standing between it and a cell share the blows
      const fd = this.units.filter((v) => v.alive && v !== u && v.side === u.side && !v.summoner).map((v) => cheb(v.x, v.z, f.x, f.z));
      for (let i = 0; i < hit.length; i++) if (hit[i]) {
        const d = cheb(i % g.w, (i / g.w) | 0, f.x, f.z);
        let closer = 0; for (const e of fd) if (e < d) closer++;
        map[i] += est / (1 + closer * 0.6);
      }
    }
    return map;
  },
  // Chance a status lands, as applyStatus works it out.
  landChance(src, t, ch, sid, ab) {
    const [pw, rs] = this.statusOdds(src, t, sid, ab);
    let c = ch * clamp(1 - (rs - pw * 0.5) / 60, 0.35, 1.1);
    if (t.boss) c *= 0.4;
    if (t.lvl > src.lvl + 10) c *= 0.5;
    return clamp(c, 0, 1);
  },
  // What putting status sid on t is worth, in HP.
  statusValue(src, t, sid, ch, turns, val, C, ab) {
    if (t.immune?.includes(sid) || (sid === 'fear' && (t.traits.has('relentless') || this.has(t, 'rage')))) return 0;
    const had = this.stat(t, sid);
    if (had && had.turns >= turns) return 0;
    turns = Math.min(turns, 3);
    if (this.hostile(src, t)) {
      const p = this.landChance(src, t, ch, sid, ab), d = this.dps(t);
      let v = 0;
      if (sid === 'stun' || sid === 'frozen') v = d * 1.2;
      else if (sid === 'sleep' || sid === 'charm') v = d * Math.min(turns, 2) * 0.7;
      else if (sid === 'fear') v = d * 0.55 * turns;
      else if (sid === 'root') v = t.s.ranged ? d * 0.1 : d * 0.75 * Math.min(turns, 2) * (C.friends.some((f) => cheb(f.x, f.z, t.x, t.z) <= 1) ? 0.4 : 1);
      else if (sid === 'slow') v = d * 0.35 * turns;
      else if (sid === 'blind') v = t.s.ranged || !t.s.dmg ? d * 0.25 * turns : d * 0.3 * turns;
      else if (sid === 'atk_down') v = d * (val || 0.2) * turns;
      else if (sid === 'mark') v = C.partyDps * 0.2 * Math.min(turns, 2) * 0.8;
      else if (sid === 'def_down') v = C.partyDps * (val || 0.3) * 0.5 * Math.min(turns, 2);
      else if (sid === 'poison' || sid === 'burn' || sid === 'bleed') v = ((val || 3) + src.lvl * 0.4) * turns;
      else if (sid === 'silence') v = t.abilities.some((id) => isSpellAb(ABILITIES[id])) ? d * 0.6 * Math.min(turns, 2) : 0;
      else if (sid === 'taunt') v = src.style === 'defender' || src.hp / src.maxHp > 0.6 ? d * 0.6 * (C.friends.some((f) => f !== src && cheb(f.x, f.z, t.x, t.z) <= 2 && (f.s.ranged || f.maxHp < src.maxHp)) ? 1.5 : 0.5) : 0;
      return v * p;
    }
    // on a friend
    const inc = t === src && C.danger ? C.danger[this.idx(t.x, t.z)] : this.threatTo(t);
    const d = this.dps(t), busy = C.foes.some((f) => cheb(f.x, f.z, t.x, t.z) <= 6) ? 1 : 0.3;
    if (sid === 'atk_up') return d * (val || 0.2) * Math.min(turns, 3) * busy;
    if (sid === 'bless') return d * 0.18 * turns * busy;
    if (sid === 'acc_up') return d * (val || 10) / 100 * turns * busy;
    if (sid === 'haste') return d * 0.5 * turns * busy;
    if (sid === 'def_up') return inc * ((val || 0.3) / (1 + (val || 0.3))) * 0.7 * turns;
    if (sid === 'mdef_up') return inc * 0.15 * turns;
    if (sid === 'eva_up') return inc * Math.min(0.6, (val || 20) / 100) * turns;
    if (sid === 'fortress') return inc * 0.5;
    if (sid === 'shield') return Math.min(this.statusAmount(src, val) || 0, inc * turns) * 0.9 + (t.hp / t.maxHp < 0.5 ? 4 : 0);
    if (sid === 'regen') return Math.min(t.maxHp - t.hp + inc * 0.5, t.maxHp * (val || 0.05) * turns) * 0.8;
    if (sid === 'hidden') return d * 0.35 + inc * 0.4;
    if (sid === 'rage') return d * 0.5 * turns * busy - inc * 0.25 * turns;
    if (sid === 'flameblade') return t.s.ranged ? 0 : (4 + src.lvl * 0.6) * turns * 0.8 * busy;
    if (sid === 'empower') return t.abilities?.some((id) => ABILITIES[id]?.stat && ABILITIES[id].power) ? d * (val || 0.2) * Math.min(turns, 3) * busy : 0;
    if (sid === 'guarded') return t !== src && t.hp < src.hp ? this.threatTo(t) * 0.6 : 0;
    // the story's magic (data/canon_magic.js): wards, a guarded mind, metamagic, and the silence a Perfect Warrior keeps
    if (sid.startsWith('ward_')) return inc * 0.2 * turns;
    if (sid === 'mindward') return C.foes.some((f) => f.abilities.some((id) => (ABILITIES[id]?.status || []).some(([x]) => x === 'charm' || x === 'fear' || x === 'sleep'))) ? 3 + d * 0.3 : 0.5;
    const nuke = t.abilities?.some((id) => ABILITIES[id]?.kind === 'spell' && ABILITIES[id].power && !this.canUse(t, id));
    if (sid === 'twin' || sid === 'triplet' || sid === 'widen') return nuke ? d * (sid === 'triplet' ? 1.6 : sid === 'twin' ? 0.8 : 0.35) : 0;
    if (sid === 'penetrate') return nuke && C.foes.some((f) => f.s.spellImmune) ? d * 0.6 : 0;
    if (sid === 'silentcast') return this.has(t, 'hidden') && nuke ? d * 0.3 : 0;
    if (sid === 'silence') return t.abilities?.some((id) => isSpellAb(ABILITIES[id]) && ABILITIES[id].power) ? -d * 0.8 * turns : 0;
    return 2;
  },
  // What healing amt on t is worth.
  healValue(src, t, amt, C) {
    if (!t.alive) return 0;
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
    p -= dz * fear * hpK * 0.8;
    if (dz >= u.hp) p -= 25 * fear + (R.fear ? 6 : 0);
    else if (dz >= u.hp * 0.6) p -= 8 * fear;
    if (R.keep) {
      p -= Math.max(0, R.keep - near) * 3 * (this.smart(u) ? 1 : 0.6);
      p += Math.min(near, R.keep + 3) * 0.3; // a little more room is a little better
    }
    if (u.s.ranged && near < (u.s.minRange || 0)) p -= 5; // too close to shoot next turn without stepping away
    if (R.contact && C.hpF > 0.3) p += (near <= 1 ? R.contact : 0) - Math.max(0, near - 2) * 0.3;
    const g = this.groundAt(n.x, n.z);
    if (g?.type === 'fire') p -= 18;
    if (g?.type === 'brambles' && !u.flying) p -= 4;
    if (g?.type === 'holy') p += u.tags.includes('undead') || u.tags.includes('demon') ? -12 : g.side === u.side ? 4 : 0;
    if (g?.type === 'smoke' && R.ranged) p += 3;
    if (R.ranged && C.foes.length) p += clamp(this.h(n.x, n.z) - Math.max(...C.foes.map((f) => this.h(f.x, f.z))), 0, 4) * (u.traits.has('highground') ? 1.6 : 0.6);
    // walking out of a foe's zone of control costs a free strike
    if (!u.traits.has('slippery') && !this.has(u, 'hidden') && (n.x !== u.x || n.z !== u.z)) for (const f of C.foes) if ((f.reacted || 0) < traitN(f, 'zoc') && !f.s.ranged && cheb(f.x, f.z, u.x, u.z) <= 1 && cheb(f.x, f.z, n.x, n.z) > 1) p -= this.expectedHit(f, u) * 0.75 + 2;
    // defenders stand between the foe and the soft back line
    if (u.style === 'defender') {
      const soft = C.friends.filter((f) => f !== u && (f.s.ranged || f.s.heal > 6 || f.style === 'caster' || f.style === 'support' || f.hp / f.maxHp < 0.5));
      if (soft.length) {
        p -= Math.min(...soft.map((f) => cheb(n.x, n.z, f.x, f.z))) * 0.6;
        for (const f of C.foes) if (cheb(f.x, f.z, n.x, n.z) <= 1 && soft.some((s) => cheb(s.x, s.z, f.x, f.z) <= 3)) p += 2.5;
      }
    }
    // healers stay within reach of whoever will need them
    if (u.style === 'support') {
      const hurt = C.friends.filter((f) => f !== u).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (hurt) p -= Math.max(0, cheb(n.x, n.z, hurt.x, hurt.z) - 4) * 1.5;
    }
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
      if (ab.kind === 'summon') {
        const mine = this.units.filter((v) => v.alive && v.summoner === u.uid).length;
        if (mine >= 3 || (ab.target === 'corpse' && !this.corpses.length)) return 0;
        return this.summonWorth(u, ab, C) * (mine ? 0.6 : 1) * (C.foes.length >= 2 ? 1.2 : 0.8) - this.resourceCost(u, ab);
      }
      if (ab.kind === 'heal') {
        if (ab.revive) return 0;
        const amt = (ab.base || 0) + (ab.power || 0) * u.s.heal;
        const area = ab.allies ? this.healArea(u, ab) : [this.unitAt(tx, tz)].filter(Boolean);
        let s = 0;
        for (const f of area) {
          const fx = this.healEffect(ab, f), foe = this.hostile(u, f);
          if (fx === 'harm') { // positive energy on the undead, or negative energy on the living
            if (!foe) { s -= 12 + amt; continue; }
            const dmg = amt * Math.max(0, f.resist?.[ab.energy === 'negative' ? 'negative' : 'holy'] ?? 1);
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
            if (!this.hostile(u, t)) s += t.statuses.filter((st) => ['poison', 'burn', 'bleed', 'fear', 'charm', 'slow', 'blind'].includes(st.id)).reduce((a, st) => a + 4 + (st.value || 3) * st.turns, 0) + (t.maxMp ? Math.min(t.maxMp - t.mp, 3 + t.maxMp * 0.05) * 0.8 : 0);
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
        if (!sts.length) return 0;
        const tgts = ab.selfStatus ? (ab.allies ? C.friends.filter((f) => cheb(f.x, f.z, u.x, u.z) <= (ab.aoe || 0)) : [u]) : [this.unitAt(tx, tz)].filter(Boolean);
        let s = 0;
        for (const t of tgts) {
          if (this.hostile(u, t) || (ab.onlyTag && !t.tags.includes(ab.onlyTag))) continue;
          for (const [sid, ch, turns, val] of sts) s += this.statusValue(u, t, sid, ch, turns, val, C, ab);
        }
        if (ab.status && ab.selfStatus) { const t = this.unitAt(tx, tz); if (t && !this.hostile(u, t)) for (const [sid, ch, turns, val] of ab.status) s += this.statusValue(u, t, sid, ch, turns, val, C, ab); }
        if (ab.ground?.[0] === 'smoke') s += C.danger[this.idx(u.x, u.z)] * 0.5;
        if (ab.teleportBehind) s += 2;
        return s - this.resourceCost(u, ab);
      }
      // offensive
      const area = ab.aoe || ab.line ? this.area(u, id, tx, tz) : [[tx, tz]];
      const sneak = this.has(u, 'hidden');
      let s = 0;
      for (const [x, z] of area) {
        const t = this.unitAt(x, z);
        if (!t || (t === u && !(ab.target === 'cell' && ab.power))) continue;
        if (ab.onlyTag && !t.tags.includes(ab.onlyTag)) continue;
        if (ab.skipTags && ab.skipTags.some((g) => t.tags.includes(g))) continue;
        const foe = this.hostile(u, t);
        if (!foe && !(ab.target === 'cell' && ab.power && (ab.aoe || ab.line))) continue;
        let exp = 0;
        if (ab.power) exp = this.expectedDamage(u, t, ab, id, sneak);
        if (!foe) { s -= exp * (t === u ? 2 : 1.6) + 6; continue; } // friendly fire
        // a blow the foe drinks in (negative energy on the undead) mends it: a loss, whatever it might also do
        const fed = ab.power ? this.fedBy(u, t, ab, sneak) : 0;
        if (fed > 0) { s -= Math.min(fed, t.maxHp - t.hp) * 1.5 + 6; continue; }
        let v = Math.min(exp, t.hp);
        if (ab.execute && !t.boss && t.hp - exp < t.maxHp * ab.execute) v = t.hp;
        if (ab.slay && !t.boss && !t.tags.includes('undead') && !t.tags.includes('construct') && exp < t.hp) v += (t.hp - exp) * ab.slay[0] * 0.6;
        if (exp >= t.hp * 0.95 || v >= t.hp) v += 12 + this.dps(t) * 2 + (t.boss ? 30 : 0) + (u.traits.has('opportunist') ? 6 : 0);
        for (const [sid, ch, turns, val] of ab.status || []) s += this.statusValue(u, t, sid, ch, turns, val, C, ab) * (exp >= t.hp ? 0 : 1);
        if (ab.lifesteal && exp > 0 && !t.tags.includes('undead')) v += Math.min(u.maxHp - u.hp, exp * ab.lifesteal) * 0.8;
        if (ab.push) v += 3 * ab.push * (u.style === 'brute' || u.style === 'defender' ? 1.5 : 1);
        if (ab.steal) v += t.kind === 'monster' ? 5 : 0;
        if (ab.ground && ab.ground[0] !== 'smoke') v += 3;
        if (ab.dtype === 'fire' && this.groundAt(x, z)?.type === 'brambles') v += 8;
        if (C.taunter && t !== C.taunter) v *= 0.3;
        v *= clamp(1 + this.threat(u, t, ox, oz) / 80, 0.5, 2);
        s += v;
      }
      // what an attack also does for you or your friends (an offered-up bite, a sermon that rallies)
      if (s > 0 && ab.selfStatus) for (const t of ab.allies ? C.friends.filter((f) => cheb(f.x, f.z, u.x, u.z) <= (ab.aoe || 0)) : [u]) for (const [sid, ch, turns, val] of ab.selfStatus) s += this.statusValue(u, t, sid, ch, turns, val, C, ab);
      return s - this.resourceCost(u, ab);
    } finally { u.x = ox; u.z = oz; u.moved = om; }
  },
  // actionValue, cached when the result cannot depend on the cell it is used from (area spells and
  // shots aimed at a cell: only height, for physical shots, and whether the unit moved matter), and
  // skipping cells with nobody in the blast.
  planValue(u, id, ab, n, tx, tz, C, start, tag = '') {
    // (a summon goes on an empty cell, so it is valued where it lands, not by who stands there)
    const free = ab.target === 'cell' && !ab.line && !ab.allies && !ab.charge && !ab.teleportBehind && ab.kind !== 'melee' && ab.kind !== 'summon';
    if (!free) return this.actionValue(u, id, ab, n, tx, tz, C);
    const r = ab.aoe || 0;
    if (!C.units.some((v) => cheb(v.x, v.z, tx, tz) <= r)) return 0;
    const phys = ab.kind === 'ranged';
    const key = tag + id + '|' + tx + ',' + tz + '|' + (n === start ? 0 : 1) + '|' + (phys ? this.h(n.x, n.z) : 0);
    let v = C.vcache.get(key);
    if (v === undefined) { v = this.actionValue(u, id, ab, n, tx, tz, C); C.vcache.set(key, v); }
    return v;
  },
  // Expected damage of one use of ab by u on t, with every modifier the rules apply.
  expectedDamage(u, t, ab, id, sneak) {
    const c = this.attackCalc(u, t, ab, sneak);
    const hits = ab.hits === 'missiles' ? clamp(1 + Math.floor(((u.castL ?? u.lvl) - 1) / 4), 1, 5) : ab.hits || 1;
    let e = (c.lo + c.hi) / 2 * c.mult * (c.chance / 100) * (1 + c.critChance / 100 * (c.critMult - 1)) * hits;
    const r = t.resist?.[c.dtype];
    if (r != null) e *= Math.max(0, r);
    if (this.has(t, 'wet')) { if (c.dtype === 'lightning') e *= 1.5; else if (c.dtype === 'fire') e *= 0.6; else if (c.dtype === 'cold') e += 12; }
    if (this.has(t, 'fortress')) e *= 0.5;
    const sh = this.stat(t, 'shield'); if (sh) e = Math.max(0, e - (sh.value || 0) * 0.7);
    if (c.physical && t.shield && t.traits.has('block')) { const fx = Math.sign(u.x - t.x), fz = Math.sign(u.z - t.z); if (fx * t.fx + fz * t.fz > 0) e *= 1 - stackChance(this.has(t, 'guard') || this.has(t, 'defend') ? 0.4 : 0.25, traitN(t, 'block')) * 0.67; }
    if (isWeaponShot(u, ab, id) && !u.s.gun && t.traits.has('deflect')) e *= 1 - stackChance(0.3, traitN(t, 'deflect')); // bullets are too fast to knock aside
    if (t.s.nullify && u.lvl < t.s.nullify && c.physical) e = 0;
    if (ab.tier && t.s.spellImmune >= ab.tier) e = 0;
    if (c.physical && cheb(u.x, u.z, t.x, t.z) <= 1 && t.s.counter && !t.s.ranged) e -= this.expectedHit(t, u) * t.s.counter * 0.5; // risk of a counter
    // a plain Attack with a weapon in each hand: the off-hand blow follows (combat.js offhandBlow)
    if (id === 'attack' && u.s.offhand && cheb(u.x, u.z, t.x, t.z) <= u.s.offhand.range) {
      const s0 = u.s; u.s = this.offStats(u);
      try { e += this.expectedDamage(u, t, ab, 'attack_off', false); } finally { u.s = s0; }
    }
    return Math.max(0, e);
  },
  // What one use of ab by u would give back to t instead of taking from it: a blow of a kind t drinks in (a resistance
  // below 0, as negative energy is to the undead; combat.js damage heals it).
  fedBy(u, t, ab, sneak) {
    const c = this.attackCalc(u, t, ab, sneak), r = t.resist?.[c.dtype];
    if (r == null || r >= 0) return 0;
    const hits = ab.hits === 'missiles' ? clamp(1 + Math.floor(((u.castL ?? u.lvl) - 1) / 4), 1, 5) : ab.hits || 1;
    return (c.lo + c.hi) / 2 * c.mult * (c.chance / 100) * hits * -r;
  },
  // How much of what z can do lands on these foes, 0 to 1.5: the best of its kinds of harm against each, averaged. A
  // wraith, all negative energy, is worth nothing as a fighter among the undead, who drink it in.
  harmShare(z, foes) {
    if (!foes?.length) return 1;
    const kinds = new Set([z.s.dtype]);
    for (const id of z.abilities || []) { const ab = ABILITIES[id]; if (ab?.power && ab.kind !== 'heal') kinds.add(!ab.dtype || ab.dtype === 'weapon' ? z.s.dtype : ab.dtype); }
    let s = 0;
    for (const f of foes) s += Math.min(1.5, Math.max(...[...kinds].map((k) => Math.max(0, f.resist?.[k] ?? 1))));
    return s / foes.length;
  },
  // MP and SP are worth more as they run out.
  // A summon is worth, for every body it brings, what that body will hit for over the next few turns plus the
  // blows it draws away from the party. (A flat guess rated a Death Knight like a 1st-tier skeleton and below any
  // damage spell, so a necromancer on Auto never raised anything.)
  summonWorth(u, ab, C) {
    // weighed once a turn (it is asked for every cell the summon could land on, from every cell u could stand on)
    if (this._swTurn !== this.turn) { this._sw = new Map(); this._swTurn = this.turn; }
    const key = `${u.uid}|${ab.name}|${this.corpses.length}|${C.foes.length}`;
    if (this._sw.has(key)) return this._sw.get(key);
    const sm = ab.summon || {};
    const bodies = this.summonPreview(u, ab);
    const turns = Math.min((sm.turns || 5) + 2 * traitN(u, 'wild'), 4);
    const pressure = C.foes.reduce((s, f) => s + this.dps(f), 0);
    // and, for one that can mend (a wraith's Touch of the Grave), the friends of its kind it can keep standing
    const mends = (z) => {
      const hs = (z.abilities || []).map((id) => ABILITIES[id]).filter((ab) => ab?.kind === 'heal' && !ab.revive);
      if (!hs.length) return 0;
      const kin = (C.friends || [u]).filter((f) => f.alive && hs.some((ab) => this.healEffect(ab, f) === 'heal'));
      return kin.length ? Math.min(kin.reduce((s, f) => s + f.maxHp, 0) * 0.15, 6 + turns * 3) : 0;
    };
    const share = this.harmShare(bodies[0] || { s: {}, abilities: [] }, C.foes);
    const v = bodies.length ? bodies.reduce((s, z) => s + this.dps(z) * turns * 0.6 * share + Math.min(z.maxHp, pressure * 2) * 0.25 + mends(z), 8) : 14 + Math.min(sm.turns || 5, 6) * 4;
    this._sw.set(key, v);
    return v;
  },
  resourceCost(u, ab) {
    const mp = ab.mp || 0, sp = ab.sp || 0;
    const mpw = mp ? 0.3 * (1 + 2 * (1 - u.mp / Math.max(1, u.maxMp))) : 0;
    const spw = sp ? 0.22 * (1 + 1.5 * (1 - u.sp / Math.max(1, u.maxSp))) : 0;
    return mp * mpw + sp * spw;
  },

  // ------------------------------------------------------------ items (the party's shared pack)
  itemPlans(u, reach, C, start = reach[0]) {
    if (u.side !== 'ally' || u.kind !== 'char' || u.acted || !this.inv?.length) return [];
    const out = [];
    for (const stack of this.inv) {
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
              let d = flaskDamage(U, g) * (u.traits.has('brew') ? 1.25 : 1); // Field Alchemy
              const r = g.resist?.[U.dtype]; if (r != null) d *= Math.max(0, r);
              if (d <= 0) continue;
              hit++; if (d >= g.hp) kills++;
              v += Math.min(d, g.hp) + (d >= g.hp ? 12 + this.dps(g) * 2 : 0);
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
    const friends = this.units.filter((v) => v.alive && v.side === u.side);
    const C = { foes, friends, taunter, role: this.role(u), hpF: u.hp / u.maxHp };
    C.danger = this.dangerMap(u, foes);
    C.units = this.units.filter((v) => v.alive);
    C.vcache = new Map();
    C.partyDps = friends.reduce((s, f) => s + this.dps(f), 0) * 0.6;
    return C;
  },
  runAI(u) {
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
    if (u.side === 'enemy' && u.flee && u.hp / u.maxHp < 0.3 && this.alive('enemy').length <= this.alive('ally').length && this.rng.chance(u.flee)) {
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
      let best = null, bd = -1;
      for (const n of reach.values()) { const d = Math.min(...foes.map((f) => cheb(n.x, n.z, f.x, f.z))); if (d > bd) { bd = d; best = n; } }
      if (best) this.move(u, best.x, best.z);
      this.emit({ type: 'text', text: `${u.name} cowers in fear.` });
      this.endTurn(u);
      return;
    }
    const taunt = this.stat(u, 'taunt');
    const taunter = taunt && this.units.find((v) => v.uid === taunt.src && v.alive);
    // Auto pressed after the player already acted this turn: only the step back is left to decide
    if (u.acted) { this.aiReposition(u, taunter); if (this.state === 'active' && this.cur === u) this.endTurn(u); return; }
    const C = this.aiContext(u, taunter);
    // cowards break off when hurt
    if (u.style === 'coward' && C.hpF < 0.4 && !this.has(u, 'rage')) {
      this.emit({ type: 'text', text: `${u.name} backs away.` });
      this.aiMoveTo(u, this.aiBestCell(u, C, (n) => Math.min(...foes.map((f) => cheb(n.x, n.z, f.x, f.z))) * 3));
      if (u.alive && this.state === 'active' && !u.acted) { const c = this.targetCells(u, 'attack'); if (c.length) this.act(u, 'attack', c[0][0], c[0][1]); }
      if (this.state === 'active' && this.cur === u) this.endTurn(u);
      return;
    }
    const plan = this.bestPlan(u, C);
    if (plan) {
      if (plan.x !== u.x || plan.z !== u.z) this.move(u, plan.x, plan.z);
      if (this.state === 'active' && u.alive && this.cur === u) {
        if (plan.item) this.useItem(u, plan.item, plan.tx, plan.tz);
        else this.act(u, plan.id, plan.tx, plan.tz);
        // metamagic leaves the action free: now the spell it shapes
        if (ABILITIES[plan.id]?.quick && !u.acted && this.state === 'active' && u.alive && this.cur === u) {
          const next = this.bestPlan(u, this.aiContext(u, taunter));
          if (next && !next.item && !ABILITIES[next.id]?.quick) { if (next.x !== u.x || next.z !== u.z) this.move(u, next.x, next.z); if (this.state === 'active' && u.alive && this.cur === u) this.act(u, next.id, next.tx, next.tz); }
        }
        // Opportunist twice over or more: a kill gave the action back, so take it (each one given back, once)
        for (let k = 0; !u.acted && (u.oppActs || 0) > k && this.state === 'active' && u.alive && this.cur === u; k++) {
          const next = this.bestPlan(u, this.aiContext(u, taunter));
          if (!next) break;
          if (next.x !== u.x || next.z !== u.z) this.move(u, next.x, next.z);
          if (this.state !== 'active' || !u.alive || this.cur !== u) break;
          if (next.item) this.useItem(u, next.item, next.tx, next.tz); else this.act(u, next.id, next.tx, next.tz);
        }
      }
      if (this.state === 'active' && u.alive && this.cur === u) this.aiReposition(u, taunter);
    } else this.aiIdle(u, C);
    if (this.state === 'active' && this.cur === u) this.endTurn(u);
  },
  // Every (cell, ability or item, target) option, valued; the best worth doing, or null.
  bestPlan(u, C) {
    const reach = [...this.reachable(u).values()];
    const start = reach.find((n) => n.x === u.x && n.z === u.z) || { x: u.x, z: u.z, cost: 0 };
    const pos = new Map(reach.map((n) => [n.x + ',' + n.z, this.posValue(u, n, C)]));
    // standing still to act keeps the move for afterwards: shoot, then back off
    const canAfter = (C.role.after || C.hpF < 0.5 || u.traits.has('flow')) && !this.has(u, 'root');
    const bestAfter = canAfter ? Math.max(...pos.values()) : pos.get(start.x + ',' + start.z);
    const posOf = (n) => (n === start || (n.x === start.x && n.z === start.z) ? bestAfter : pos.get(n.x + ',' + n.z)) - n.cost * 0.1;
    let best = null, bs = -Infinity;
    // a monster keeps its super-tier magic back until it is hurt or faces an army, the way the story's mightiest do
    const holdBack = u.kind === 'monster' && u.hp > u.maxHp * 0.6 && this.units.filter((v) => v.alive && this.hostile(u, v)).length < 6;
    // one who toys with his foes (u.toying: his own turns of it left; game/raid.js) lets them come at him: nothing that
    // strikes many at once, nothing past the third tier, until the turns run out or he is hurt
    const toy = u.toyTurn && u.hp > u.maxHp * 0.75;
    const toyed = (ab) => toy && ab && (ab.aoe || ab.line || ab.superTier || (ab.kind === 'spell' ? (ab.tier ?? 99) > 3 : (ab.power || 0) > 1.5)); // a spell of no stated tier counts as past it
    const ids = [...new Set(['attack', ...u.abilities])].filter((id) => !this.canUse(u, id) && !(holdBack && ABILITIES[id]?.superTier) && !toyed(ABILITIES[id]));
    for (const id of ids) {
      const ab = ABILITIES[id];
      if (!ab || ab.fieldOnly || (ab.kind === 'utility' && !ab.teleportBehind)) continue;
      const selfOnly = ab.target === 'self' && !ab.power && !ab.aoe;
      for (const n of selfOnly ? [start] : reach) {
        if ((ab.charge || ab.still) && n !== start) continue; // a charge is the move; an aimed shot needs you not to have moved
        for (const [tx, tz] of this.targetCells(u, id, n.x, n.z)) {
          const v = this.planValue(u, id, ab, n, tx, tz, C, start);
          if (v <= 0.5) continue;
          // a charge ends next to its target: value that cell, not the start
          let p = posOf(n);
          if (ab.charge) { const sx = Math.sign(tx - u.x), sz = Math.sign(tz - u.z); p = this.posValue(u, { x: tx - sx, z: tz - sz, cost: 0 }, C); }
          if (ab.teleportBehind) { const t = this.unitAt(tx, tz); if (t) p = this.posValue(u, { x: t.x - t.fx, z: t.z - t.fz, cost: 0 }, C) + 2; }
          const total = v + p;
          if (total > bs) { bs = total; best = { x: n.x, z: n.z, id, tx, tz, v }; }
        }
      }
    }
    for (const it of this.itemPlans(u, reach, C, start)) {
      const p = it.x === start.x && it.z === start.z ? bestAfter : pos.get(it.x + ',' + it.z) - (it.cost || 0) * 0.1;
      const total = it.v + p;
      if (total > bs) { bs = total; best = { x: it.x, z: it.z, item: it.item, tx: it.tx, tz: it.tz, v: it.v }; }
    }
    // Act only if acting beats simply walking to the best cell it can reach and holding there.
    const idle = Math.max(...reach.map((n) => pos.get(n.x + ',' + n.z) - n.cost * 0.1));
    return best && best.v > 0.5 && bs >= idle - 0.25 ? best : null;
  },
  aiMoveTo(u, n) { if (n && (n.x !== u.x || n.z !== u.z)) this.move(u, n.x, n.z); },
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
    if (!(C.role.after || C.hpF < 0.5 || u.extraMove > 0)) return;
    const here = this.posValue(u, { x: u.x, z: u.z, cost: 0 }, C);
    const best = this.aiBestCell(u, C);
    if (best && this.posValue(u, best, C) - best.cost * 0.1 > here + 1.5) this.move(u, best.x, best.z);
  },
  // Nothing worth doing from anywhere it can reach this turn: get into position for the next one.
  aiIdle(u, C) {
    const R = C.role;
    const target = C.taunter || C.foes.reduce((a, b) => (this.threat(u, a) > this.threat(u, b) ? a : b));
    const reachNext = R.ranged ? Math.max(u.s.range, 4) : 1;
    const cell = this.aiBestCell(u, C, (n) => {
      const d = cheb(n.x, n.z, target.x, target.z);
      // close in to where it can act next turn (melee: next to the target; ranged: inside its range)
      let s = -Math.max(0, d - reachNext) * (R.ranged ? 1.2 : 2.2);
      if (C.hpF < 0.3 && !R.contact) s *= 0.3;
      return s;
    });
    this.aiMoveTo(u, cell);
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
      const s = this.edgeDist(u.side, n.x, n.z) * 2 - Math.min(near, 4) * 0.7 + n.cost * 0.05 + (blind ? this.rng.float() * blind : 0);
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
    const reach = (f) => this.moveRange(f) + Math.max(1, ...f.abilities.map((id) => { const ab = ABILITIES[id]; if (!ab || ab.target === 'self') return 1; return (ab.range === 'weapon' ? f.s.range : ab.range ?? 1) + (ab.line ? ab.line - 1 : 0); }));
    const margin = (x, z) => (foes.length ? Math.min(...foes.map((f) => cheb(x, z, f.x, f.z) - reach(f))) : 99); // > 0: out of their reach next turn
    const pressed = margin(u.x, u.z) <= 1;
    let best = null, bs = Infinity;
    for (const n of this.reachable(u).values()) {
      if (this.unitAt(n.x, n.z) && !(n.x === u.x && n.z === u.z)) continue;
      const e = this.edgeDist(u.side, n.x, n.z), m = margin(n.x, n.z);
      if (!e && !pressed && men.some((v) => cheb(v.x, v.z, n.x, n.z) <= 5)) continue;
      const s = e - Math.min(3, men.filter((v) => cheb(v.x, v.z, n.x, n.z) <= 2).length) * 2 + (m <= 0 ? (1 - m) * 8 : 0) + n.cost * 0.05;
      if (s < bs) { bs = s; best = n; }
    }
    if (best && (best.x !== u.x || best.z !== u.z)) this.move(u, best.x, best.z);
    if (u.alive && this.state === 'active' && this.cur === u) this.endTurn(u);
  },
  aiCivilian(u) {
    const foes = this.foesOf(u);
    const reach = this.reachable(u);
    let best = null, bd = -1;
    for (const n of reach.values()) { const d = foes.length ? Math.min(...foes.map((f) => cheb(n.x, n.z, f.x, f.z))) : 0; if (d > bd) { bd = d; best = n; } }
    if (best) this.move(u, best.x, best.z);
    this.endTurn(u);
  },
  // Which foe u most wants to hit (style decides: brutes the nearest, packs gang up, flankers go for the back line).
  threat(u, t, ox = u.x, oz = u.z) {
    // how far t is from being able to strike u, not how far it stands: an archer that has you in range is as close
    // as a sword at your side, and keeping the swords at arm's length does nothing about it
    const d = cheb(ox, oz, t.x, t.z), gap = Math.max(0, d - (t.s.ranged ? t.s.range : t.s.range || 1));
    let s = (1 - t.hp / t.maxHp) * 40 + (t.isPlayer ? 8 : 0) + (t.side === 'neutral' ? 6 : 0) - gap * 3 + (t.s.heal > 6 ? 5 : 0);
    const st = u.style;
    if (st === 'brute' || st === 'relentless') s -= d * 3;
    if (st === 'coward') s += t.hp < 30 ? 12 : -t.hp / 20;
    if (st === 'pack') s += this.units.filter((v) => v.alive && v !== u && v.side === u.side && cheb(v.x, v.z, t.x, t.z) <= 1).length * 8;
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

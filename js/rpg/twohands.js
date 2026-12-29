// What each kind of two-handed weapon does in a fight besides its damage (data/twohands.js HEFT; #447). Mixed into
// Battle (rpg/combat.js). A perk goes with the blows of the weapon itself: a plain Attack, a weapon skill, a counter's
// multipliers; never with a spell, and a perk's own blows never set off another.
import { ABILITIES } from '../data/abilities.js';
import { HARVEST_REACH } from '../data/twohands.js';

const cheb = (ax, az, bx, bz) => Math.max(Math.abs(ax - bx), Math.abs(az - bz));
const drinks = (t) => !t.tags.includes('undead') && !t.tags.includes('construct');

export const TWO_HANDS = {
  // The perk of the weapon u strikes t with, or null: a melee kind's with a blow of it, a bow's with a shot of it.
  heftOf(u, t, ab) { const H = u.s.heft; return H && t !== u && !ab.stat && (ab.kind === 'melee' || ab.kind === 'ranged') ? H : null; },
  // What it adds to one blow's damage (combat.js attackCalc), and what the aim panel says of it.
  heftMul(u, t, ab, physical) {
    let m = 0; const notes = [];
    if (physical) { const d = this.stat(t, 'dented'); if (d) { m += d.value; notes.push(`Dented armour +${Math.round(d.value * 100)}%`); } }
    const H = physical ? this.heftOf(u, t, ab) : null;
    if (H) {
      const gap = cheb(u.x, u.z, t.x, t.z);
      if (H.fell && t.hp < t.maxHp * H.under) { m += H.fell; notes.push(`Finisher +${Math.round(H.fell * 100)}%`); }
      if (H.lunge && gap === 2) { m += H.lunge; notes.push(`Full reach +${Math.round(H.lunge * 100)}%`); }
      if (H.far && gap > 3) { const x = Math.min(H.farMax, H.far * (gap - 3)); m += x; notes.push(`Full draw +${Math.round(x * 100)}%`); }
    }
    return { m, notes };
  },
  // Who else a blow on t would catch, and at what share of the damage: [unit, share] (for the blow itself, the aim
  // panel and the battle AI). From (x, z): where u strikes from.
  heftAlso(u, t, ab, x = u.x, z = u.z) {
    const H = this.heftOf(u, t, ab);
    if (!H || ab.aoe || ab.line || !this.hostile(u, t)) return null;
    const foe = (v) => v && v !== t && v.alive && !v.stowed && this.hostile(u, v) && v.spare !== u.side;
    if (H.sweep) { // the one beside you that has least left to lose
      const v = this.units.filter((w) => foe(w) && cheb(w.x, w.z, x, z) <= 1).sort((a, b) => a.hp - b.hp || (a.uid < b.uid ? -1 : 1))[0];
      return v ? [v, H.sweep] : null;
    }
    if (H.through) {
      const dx = Math.sign(t.x - x), dz = Math.sign(t.z - z), v = this.unitAt(t.x + dx, t.z + dz);
      return foe(v) ? [v, H.through] : null;
    }
    if (H.flurry) return [t, H.flurry];
    return null;
  },
  // ... and what it may do besides, for the aim panel.
  heftNotes(u, t, ab) {
    const H = this.heftOf(u, t, ab), out = [], also = this.heftAlso(u, t, ab);
    if (!H) return out;
    if (also) out.push(also[0] === t ? `Then the other fan, ${Math.round(also[1] * 100)}%` : `${also[0].name} takes ${Math.round(also[1] * 100)}% too`);
    if (H.dent && (this.stat(t, 'dented')?.value || 0) < H.dent * H.dents - 0.001) out.push('Dents its armour');
    if (H.reap && drinks(t)) out.push(`${Math.round(H.reap * 100)}% of it heals you`);
    if (H.quick) out.push(`Next turn ${H.quick}% sooner`);
    return out;
  },
  // Once an attack of it has landed on t (resolveOn, after every blow of it; dealt: what they did in all).
  heftAfter(u, t, ab, id, dealt) {
    const H = this.heftOf(u, t, ab);
    if (!H || !u.alive || !this.hostile(u, t)) return;
    if (H.dent && t.alive && !this.tkTurned(u, t, 'dented', 3, H.dent)) { // (turned round: Trap Trick, in her Wonderland)
      const d = this.stat(t, 'dented'), n = Math.min(H.dents, Math.round((d?.value || 0) / H.dent) + 1);
      if (d) d.value = n * H.dent; else t.statuses.push({ id: 'dented', turns: 99, value: H.dent, src: u.uid });
      if (!d || n * H.dent > d.was) this.emit({ type: 'status', uid: t.uid, status: 'dented', text: `${t.name}'s armour is dented: weapons do ${Math.round(n * H.dent * 100)}% more to them. (${n} of ${H.dents})` });
      this.stat(t, 'dented').was = n * H.dent;
    }
    if (H.reap && dealt > 0 && drinks(t)) this.drink(u, Math.round(dealt * H.reap));
    if (H.soon && !t.alive) { u.ct += H.soon; this.emit({ type: 'text', uid: u.uid, text: `${u.name} is already lifting the axe again.` }); }
    const more = this.heftAlso(u, t, ab);
    if (more && more[0].alive) {
      const [v, k] = more;
      this.emit({ type: 'act', uid: u.uid, ability: 'attack', tx: v.x, tz: v.z, tuid: v.uid, anim: 'attack', follow: true, text: H.sweep ? `The swing carries on into ${v.name}.` : H.through ? `The point goes on, into ${v.name}.` : `${u.name}'s other fan comes round.` });
      const got = this.strike(u, v, ab, id, { physical: true, scale: k });
      if (got > 0 && u.s.drain && drinks(v)) this.drink(u, Math.round(got * u.s.drain));
      if (got > 0 && H.soon && !v.alive) u.ct += H.soon;
    }
  },
  // A short bow let go this turn: the next turn sooner (combat.js actNow).
  heftShot(u, ab) { if (!ab.stat && (ab.kind === 'melee' || ab.kind === 'ranged') && u === this.cur && !u.quickNow) { u.quickNow = true; u.ct += u.s.heft.quick; } },
  // Someone fell (combat.js fall): whoever stands near with a scythe has their share.
  heftFall(t) {
    for (const u of this.units) {
      const H = u.s?.heft;
      if (!H?.harvest || !u.alive || u.stowed || !this.hostile(u, t) || cheb(u.x, u.z, t.x, t.z) > HARVEST_REACH) continue;
      const mp = Math.min(u.maxMp - u.mp, Math.round(u.maxMp * H.harvest));
      if (u.hp < u.maxHp) this.drink(u, Math.round(u.maxHp * H.harvest));
      if (mp > 0) u.mp += mp;
      this.emit({ type: 'text', uid: u.uid, text: `${u.name}'s scythe has its harvest.` });
    }
  },
  // Who with a halberd has u step into their reach, walking from (px, pz) to (x, z) (combat.js moveTo; the move preview).
  wardens(u, px, pz, x, z) {
    return this.units.filter((h) => h.alive && h !== u && h.s?.heft?.ward && !h.warded && !h.stowed && this.hostile(h, u) && this.hostile(u, h) && !this.disabled(h)
      && cheb(h.x, h.z, x, z) <= h.s.range && cheb(h.x, h.z, px, pz) > h.s.range && Math.abs(this.h(h.x, h.z) - this.h(x, z)) <= 2 && !this.feeds(h, u) && this.los(h.x, h.z, x, z));
  },
  // The halberd's blow at whoever stepped in: true if it stops them where they stand.
  wardStrike(h, u) {
    h.warded = true;
    h.fx = Math.sign(u.x - h.x); h.fz = Math.sign(u.z - h.z);
    this.emit({ type: 'act', uid: h.uid, ability: 'attack', tx: u.x, tz: u.z, tuid: u.uid, anim: 'attack', react: 'ward', text: `${h.name} meets ${u.name} with the point of the halberd!` });
    const got = this.strike(h, u, ABILITIES.attack, 'attack', { physical: true, scale: h.s.heft.ward });
    if (got == null) return false;
    if (h.alive && u.alive) this.weaponRiders(h, u);
    if (u.alive && !u.boss) this.emit({ type: 'text', uid: u.uid, text: `${u.name} is brought up short.` });
    return !u.boss;
  },
};

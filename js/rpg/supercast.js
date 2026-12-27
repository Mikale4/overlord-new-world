// The casting time of super-tier magic (#426), mixed into Battle (combat.js). The owner: "add the casting time and let
// damage interrupt it, but it has to be a certain amount of damage, like a threshold to be met before interrupting it".
//
// In the story a super-tier spell is drawn out in a great dome of circles before it goes off, enough damage in that time
// breaks it, and a cash-shop hourglass does away with the wait. Here, for everyone who casts one, monster or player:
//   begin   it takes the caster's action, and they stand where they are until it goes off
//   land    at the start of their next turn, before anything else they do; that turn is then theirs as usual
//   break   if they lose two fifths of their full HP before then (SUPER_BREAK, data/canon_magic.js; what a shield or a
//           ward takes does not count), the circles come apart and the spell is spent for nothing. One ordinary blow
//           does not do it. Nothing but damage does: stunned, asleep, frozen or charmed when it is due, they hold it
//           until they have a turn of their own again
//   hurry   an hourglass (Ainz's art, rpg/tombarts.js, or the item, combat.js useItem): the next one goes off at once
// The share and the turn it takes are this game's numbers.
//
// u.casting: { id, tx, tz, tuid (whom it is meant for), need (the damage that breaks it), took, began (the battle's turn) }
import { ABILITIES } from '../data/abilities.js';
import { SUPER_BREAK } from '../data/canon_magic.js';

const cheb = (ax, az, bx, bz) => Math.max(Math.abs(ax - bx), Math.abs(az - bz));
const HELD = new Set(['stun', 'sleep', 'frozen', 'charm', 'shutdown']);
// metamagic waits with the spell it was cast for
const META = new Set(['widen', 'penetrate', 'silentcast', 'eclipse']);

export const SuperCast = {
  // the damage that breaks a super-tier spell u is casting
  superNeed(u) { return Math.max(1, Math.round(u.maxHp * SUPER_BREAK)); },
  // whether a super-tier spell of u's would have to be drawn out (not in a hurry)
  superSlow(u, ab) { return !!ab?.superTier && !u.hurry; },

  // combat.js actNow, once it is paid for: the circles go up
  beginSuper(u, id, ab, tx, tz) {
    const t = ab.target === 'enemy' || ab.target === 'cell' ? this.superMark(u, ab, tx, tz) : null;
    u.casting = { id, tx, tz, tuid: t?.uid ?? null, need: this.superNeed(u), took: 0, began: this.turn };
    u.moved = true; u.extraMove = 0;
    if (tx !== u.x || tz !== u.z) { u.fx = Math.sign(tx - u.x); u.fz = Math.sign(tz - u.z); }
    if (!this.has(u, 'silentcast')) this.unstat(u, 'hidden');
    for (const s of u.statuses) if (META.has(s.id)) s.turns = Math.max(s.turns, 3);
    u.statuses = u.statuses.filter((s) => s.id !== 'casting');
    u.statuses.push({ id: 'casting', turns: 99 });
    this.emit({ type: 'act', uid: u.uid, ability: id, tx, tz, tuid: t?.uid, anim: 'cast', gather: true,
      text: `${u.name} begins to cast ${ab.name}. It goes off at the start of ${u.name}'s next turn, unless ${u.casting.need} damage breaks it first.` });
    return true;
  },
  // who a spell aimed at a cell is meant for: the foe standing there, or the one nearest to it inside the area
  superMark(u, ab, tx, tz) {
    const at = this.unitAt(tx, tz);
    if (at && at !== u && this.hostile(u, at)) return at;
    if (ab.target !== 'cell' || !ab.power) return null;
    const r = (ab.aoe || 0) + (this.widened(u, ab) ? 1 : 0);
    return this.units.filter((v) => v.alive && !v.stowed && this.hostile(u, v) && cheb(v.x, v.z, tx, tz) <= r)
      .sort((a, b) => cheb(a.x, a.z, tx, tz) - cheb(b.x, b.z, tx, tz) || a.hp - b.hp || (a.uid < b.uid ? -1 : 1))[0] || null;
  },
  // Where it goes off: { x, z, none }. One aimed at a foe follows them (or takes another in reach if they are gone); an
  // area is laid so that it takes in the one it was meant for, with as many of the others and as few friends as it can;
  // one laid on empty ground stays there; what is called up comes to the free cell nearest the one chosen.
  superAim(u, ab, c = u.casting) {
    if (ab.target === 'self') return { x: u.x, z: u.z };
    const R = this.abilityRange(u, ab)[1], seen = (v) => v && v.alive && !v.stowed && this.hostile(u, v) && cheb(v.x, v.z, u.x, u.z) <= R && !(this.has(v, 'hidden') && cheb(v.x, v.z, u.x, u.z) > 1);
    if (ab.kind === 'summon') {
      let best = null, bd = Infinity;
      for (let z = u.z - R; z <= u.z + R; z++) for (let x = u.x - R; x <= u.x + R; x++) if (this.inside(x, z) && this.free(x, z)) { const d = cheb(x, z, c.tx, c.tz) * 100 + cheb(x, z, u.x, u.z); if (d < bd) { bd = d; best = [x, z]; } }
      return best ? { x: best[0], z: best[1] } : { x: c.tx, z: c.tz, none: true };
    }
    const mark = this.units.find((v) => v.uid === c.tuid), foes = this.units.filter(seen);
    if (ab.target === 'enemy') {
      const t = seen(mark) ? mark : foes.sort((a, b) => cheb(a.x, a.z, c.tx, c.tz) - cheb(b.x, b.z, c.tx, c.tz) || a.hp - b.hp)[0];
      return t ? { x: t.x, z: t.z } : { x: c.tx, z: c.tz, none: true };
    }
    if (c.tuid == null) return { x: c.tx, z: c.tz };
    const r = (ab.aoe || 0) + (this.widened(u, ab) ? 1 : 0), sure = seen(mark) ? mark : null;
    const all = this.units.filter((v) => v.alive && !v.stowed && (v === u || !this.hostile(u, v) || seen(v)));
    let best = null, bs = -Infinity;
    for (let z = Math.max(0, u.z - R); z <= Math.min(this.grid.h - 1, u.z + R); z++) for (let x = Math.max(0, u.x - R); x <= Math.min(this.grid.w - 1, u.x + R); x++) {
      if (sure && cheb(x, z, sure.x, sure.z) > r) continue;
      let s = 0, hit = 0;
      for (const v of all) if (cheb(v.x, v.z, x, z) <= r) { if (v !== u && this.hostile(u, v)) { hit++; s += v.summoner ? 0.4 : 1; } else s -= v === u ? 2 : v.summoner ? 0.6 : 1.5; }
      if (!hit) continue;
      s -= cheb(x, z, sure ? sure.x : c.tx, sure ? sure.z : c.tz) * 0.01;
      if (s > bs) { bs = s; best = { x, z }; }
    }
    return best || { x: c.tx, z: c.tz };
  },
  // combat.js startTurn: it goes off, or is held until they can act
  superTick(u) {
    const c = u.casting, ab = ABILITIES[c.id];
    if (!ab) { this.superStop(u); return; }
    if (u.stowed || u.statuses.some((s) => HELD.has(s.id))) {
      u.acted = true; u.moved = true; u.extraMove = 0;
      this.emit({ type: 'text', uid: u.uid, text: `The circles hang round ${u.name}: ${ab.name} waits until they can act.` });
      return;
    }
    const at = this.superAim(u, ab, c), was = u.acted;
    this.superStop(u);
    this.superRest(u);
    if (at.none) { this.emit({ type: 'callout', uid: u.uid, label: ab.name, text: `${ab.name} finds ${ab.kind === 'summon' ? 'nowhere to come' : 'nobody'}.` }); return; }
    this.act(u, c.id, at.x, at.z, { free: true, landing: true });
    u.acted = was; // the turn is still theirs
  },
  // combat.js damage: what they really lost. Enough of it, and the circles come apart
  superHurt(t, amount) {
    const c = t.casting;
    c.took += amount;
    if (c.took < c.need) return;
    const ab = ABILITIES[c.id];
    this.superStop(t);
    this.superRest(t);
    this.emit({ type: 'castbreak', uid: t.uid, ability: c.id, label: 'Casting broken', text: `${t.name}'s casting is broken: ${ab?.name || 'the spell'} comes to nothing.` });
  },
  // the circles go out: it has gone off, come apart, or died with its caster
  superStop(u) { u.casting = null; this.unstat(u, 'casting'); },
  // a monster's wait for its next one is counted from here (rpg/tombarts.js taSuperWait)
  superRest(u) { if (u.kind === 'monster') u.superAt = this.round; },

  // ---------------------------------------------------------------- for the battle AI
  // The chance a super-tier spell begun at a cell is still whole when it is due, by what the foes are likely to do to u
  // there before then (the AI's own map of danger).
  superOdds(u, C, n) {
    if (!this.superSlow(u, { superTier: true })) return 1;
    const d = C.danger?.[this.idx(n.x, n.z)] || 0;
    return Math.max(0.35, Math.min(1, 1.3 - 0.6 * d / this.superNeed(u)));
  },
  // What a spell t is casting would do to the side of those it is cast against, in the AI's own coin (HP, near enough)
  superStake(t) {
    if (t._ss != null && t._ssTurn === this.turnKey) return t._ss;
    const c = t.casting, ab = ABILITIES[c?.id];
    let s = 0;
    if (ab) {
      const at = this.superAim(t, ab, c), r = ab.target === 'enemy' ? 0 : ab.aoe || 0;
      if (ab.kind === 'summon' || ab.summonAfter) s += (ab.summon || ab.summonAfter).n * t.lvl * 1.5;
      if (ab.wish) s += t.maxHp * 0.3;
      if (!at.none && (ab.power || ab.status)) for (const v of this.units) {
        if (!v.alive || v.stowed || !this.hostile(t, v) || cheb(v.x, v.z, at.x, at.z) > r) continue;
        const e = ab.power ? this.expectedDamage(t, v, ab, c.id, false, {}) : 0;
        s += Math.min(e, v.hp) + (e >= v.hp ? 12 + this.dps(v) * 2 : 0);
        if (ab.slay && e < v.hp) s += (v.hp - e) * this.slayOdds(t, v, ab);
        for (const [sid, ch, turns] of ab.status || []) if (HELD.has(sid)) s += ch * turns * this.dps(v);
      }
    }
    t._ss = s; t._ssTurn = this.turnKey;
    return s;
  },
  // What a blow of exp on t is worth beyond the hurt, for bringing the casting nearer to breaking: nearly all that hangs
  // on it if this blow does it; its share if those of u's side with a turn before t's could finish it between them
  superBreakWorth(u, t, exp) {
    const left = t.casting.need - t.casting.took;
    if (!(exp > 0) || left <= 0) return 0;
    const stake = this.superStake(t) * 0.8;
    if (exp >= left) return stake;
    const when = (v) => (100 - v.ct) / Math.max(0.1, this.speedOf(v)), due = when(t);
    let more = 0;
    for (const v of this.units) if (v.alive && v !== u && v !== t && v.side === u.side && !this.disabled(v) && when(v) < due) more += this.dps(v);
    return stake * (exp / left) * (exp + more >= left ? 0.9 : 0.3);
  },
};

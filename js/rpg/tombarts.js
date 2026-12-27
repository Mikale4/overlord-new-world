// The reactions and one-off powers of the Great Tomb's own (#378, data/tombkits.js), mixed into Battle (combat.js).
// Whose they are and what they do are the story's; when they answer and every number is this game's own.
//
//   Time Reverse (Shalltear)             three times a battle, a heavy blow never landed, and heals her as much
//   Hermes Trismegistus (Albedo)         three times a battle, a layer of the armour takes a heavy blow whole
//   Counter Arrow, Parry Missile (Albedo) shots struck out of the air, some of them back at whoever sent them
//   Parry (Albedo)                       a melee blow turned on the haft
//   the Spuit Lance (Shalltear)          drinks with every blow, while she still has it in her hand
//   The Goal of All Life Is Death (Ainz) the next instant death takes anything (combat.js slayOdds), and whoever it
//                                        does not kill dies when their clock runs out (CLOCK rounds)
//   the cash-shop hourglass (Ainz)       his next super-tier spell goes off at once (rpg/supercast.js), and what he has
//                                        already cast can be cast again, once its wait is over
import { ABILITIES } from '../data/abilities.js';
import { CLOCK } from '../data/tombkits.js';
import { isWeaponShot } from './battleai.js';
import * as MK from './frames.js';

// what counts as a heavy blow: this share of the HP of whoever it falls on, or one that would kill
export const HEAVY = 0.1, SAVES = 3;
// of the shots that would land on one with Counter Arrow and Parry Missile: struck back, and knocked aside
export const TURN = { back: 0.2, aside: 0.25 };
// Depiction of Nature and Society's worlds (three of its hundred), what each does besides the hurt, and how many rounds
// nobody can leave it: this game's
export const PAINTED = { fire: { name: 'burning rock, and rivers of fire', status: ['burn', 1, 3, 10] }, cold: { name: 'ice, and snow without an end', status: ['slow', 1, 3] }, lightning: { name: 'a black sky, and lightning that does not stop', status: ['stun', 0.35, 1] } };
export const PAINTED_ROUNDS = 5;
// the super-tier spells one monster casts in a battle, however many it knows (in the story, four in a day at level 100)
export const SUPER_CAP = 4;
// and how many rounds go by from one of them to the next, whichever it is (#425, the owner: "I dont like how ainz can spam
// fallen down every single turn"). In the story nobody can cast one after another: a super-tier spell cast leaves the
// caster's side unable to cast any for a long while, and an hourglass does away with the casting time, not with that wait.
// Ainz's two against Shalltear are the first and the last of his spells. The number is this game's.
export const SUPER_REST = 5;
const cheb = (ax, az, bx, bz) => Math.max(Math.abs(ax - bx), Math.abs(az - bz));

// The lance drinks only for the one who holds it: set again whenever what she carries changes (a thief, or a piece that
// is already yours: game.js startBattle).
export function refitCarried(u) {
  const want = u.passives?.includes('spuit_drain') && u.carries?.includes('spuit_lance') ? ABILITIES.spuit_drain.mods.drain : 0;
  u.s.drain = Math.max(0, (u.s.drain || 0) - (u.spuit || 0) + want);
  u.spuit = want;
  return u;
}

export const TombArts = {
  taHas(u, id) { return !!u?.passives?.includes(id); },
  // the armour's layers, or Time Reverse: which of them t still has to answer a heavy blow with, and how many
  taSaves(t) {
    const id = this.taHas(t, 'hermes_layers') && t.carries?.includes('hermes_trismegistus') ? 'hermes_layers' : this.taHas(t, 'time_reverse') ? 'time_reverse' : null;
    return id ? { id, left: SAVES - (t.uses?.[id] || 0) } : null;
  },
  // combat.js damage, once armour and shields have had their share: true if the blow comes to nothing
  taSave(t, amount, dtype, src, o) {
    if (!src || src === t || o.dot || o.env || o.execute || dtype === 'true' || this.disabled(t)) return false;
    if (amount < t.maxHp * HEAVY && amount < t.hp) return false;
    const S = this.taSaves(t);
    if (!S || S.left <= 0) return false;
    t.uses[S.id] = (t.uses[S.id] || 0) + 1;
    const left = S.left - 1, more = left ? `${left} more this battle` : 'the last';
    if (S.id === 'time_reverse') {
      this.emit({ type: 'callout', uid: t.uid, label: 'Time Reverse', text: `The blow runs backwards: it never landed on ${t.name}. (Time Reverse: ${more})` });
      this.heal(t, amount, t);
      this.undone = true; // (nothing it would have left on her, either: strikeRoll)
    } else this.emit({ type: 'callout', uid: t.uid, label: 'Hermes Trismegistus', text: `A layer of ${t.name}'s armour takes the whole of it and falls away. (Hermes Trismegistus: ${more})` });
    return true;
  },
  // A shot (an arrow, a bolt, a bullet, anything thrown) at one who strikes them out of the air: the odds it goes back,
  // and that it is knocked aside. Not one already turned back, and not while they cannot act.
  taShotOdds(u, t, ab, id) {
    if (!this.taHas(t, 'counter_arrow') || this.mirror || t === u || !u?.alive || !t.alive || !this.hostile(u, t) || this.disabled(t)) return null;
    return ab.kind === 'ranged' || isWeaponShot(u, ab, id) ? TURN : null;
  },
  taReturns(u, t, ab, id) { const o = this.taShotOdds(u, t, ab, id); return !!o && this.rng.chance(o.back); },
  // back it goes: played out on its sender, as Trap Trick's umbrella does it (rpg/trickery.js tkReflect)
  taReturn(u, t, fn) {
    this.emit({ type: 'reflect', uid: t.uid, src: u.uid, text: `${t.name} strikes it out of the air and back at ${u.name}! (Counter Arrow)` });
    const m0 = this.mirror, b0 = this.mirrorBy;
    this.mirror = u; this.mirrorBy = t;
    try { fn(); } finally { this.mirror = m0; this.mirrorBy = b0; }
  },
  // combat.js strikeRoll: a blow that would land, turned aside. The odds of it, and the roll.
  taParryOdds(u, t, ab, id) {
    if (t === u || this.mirror || this.disabled(t)) return 0;
    const s = this.taShotOdds(u, t, ab, id);
    if (s) return s.aside / (1 - s.back); // (of those that did not go back)
    if (!this.taHas(t, 'albedo_parry') || !this.hostile(u, t) || cheb(u.x, u.z, t.x, t.z) > 2 || !(ab.kind === 'melee' || (ab.power && !ab.stat && ab.kind !== 'ranged'))) return 0;
    return ABILITIES.albedo_parry.mods.tombParry;
  },
  taParries(u, t, ab, id) {
    const p = this.taParryOdds(u, t, ab, id);
    if (!p || !this.rng.chance(p)) return false;
    const shot = !!this.taShotOdds(u, t, ab, id);
    this.emit({ type: 'deflect', uid: t.uid, src: u.uid, label: shot ? 'Parry Missile' : 'Parry', text: shot ? `${t.name} knocks it out of the air. (Parry Missile)` : `${t.name} turns ${u.name}'s blow on the haft. (Parry)` });
    return true;
  },
  // an art that is not a blow, a ward or a summons (data/tombkits.js tombAct)
  taAct(u, id, ab) {
    if (ab.tombAct === 'hourglass') {
      let n = 0;
      for (const k in u.uses) if (ABILITIES[k]?.superTier && u.uses[k] > 0) { u.uses[k] = 0; n++; }
      u.hurry = true;
      this.emit({ type: 'text', uid: u.uid, text: `${u.name} breaks an hourglass in one hand. The next super-tier spell will go off at once${n ? ', and what was already spent can be cast once more' : ''}.` });
    }
  },
  // Depiction of Nature and Society (data/canon_items.js): the painted world they can bear least, everyone in it who has
  // no World Item, and the way out shut for a while. [what it does to them, whom it takes in]
  taPaint(u, ab, targets) {
    const into = targets.filter((t) => { const safe = this.bearsWorldItem(t); if (safe) this.emit({ type: 'immune', uid: t.uid, text: `The World Item ${t.name} bears keeps ${t.name} out of the painting.` }); return !safe; });
    const bears = (d) => into.reduce((s, t) => s + (t.resist?.[d] ?? 1) - (t.immune?.includes(PAINTED[d].status[0]) ? 0.1 : 0), 0);
    const dtype = Object.keys(PAINTED).reduce((a, d) => (bears(d) > bears(a) + 1e-9 ? d : a)), W = PAINTED[dtype];
    this.painted = { side: u.side, until: this.round + PAINTED_ROUNDS };
    this.emit({ type: 'callout', uid: u.uid, label: 'Depiction of Nature and Society', text: `The field is gone. In its place, as far as anyone can see: ${W.name}.` });
    return [{ ...ab, dtype, status: [W.status, ['dimlock', 1, PAINTED_ROUNDS]] }, into];
  },
  // whether u is shut inside a foe's painted world, with no way off the field yet
  taShutIn(u) { return !!this.painted && this.round < this.painted.until && this.painted.side !== u.side; },
  // whether u may still cast a super-tier spell
  taSuperLeft(u) { return u.kind !== 'monster' || (u.superCast || 0) < SUPER_CAP; },
  // how many rounds until u may cast its next one (a monster's; 0: now)
  taSuperWait(u) { return u.kind !== 'monster' || u.superAt == null ? 0 : Math.max(0, u.superAt + SUPER_REST - this.round); },
  // The battle AI's free arts (they leave the action free, so they are not weighed against it: battleai.js runAI):
  // the hourglass once Fallen Down is spent (cast, or broken), and the wait after it over, with a super-tier spell still to cast, and the Goal of All
  // Life when an instant death is ready that it would make worth calling.
  taQuick(u) {
    let done = false;
    const can = (id) => u.abilities.includes(id) && !this.canUse(u, id);
    if (can('cash_hourglass') && u.uses.fallen_down && this.taSuperLeft(u) && !this.taSuperWait(u) && this.foesOf(u).length) { this.act(u, 'cash_hourglass', u.x, u.z); done = true; }
    if (can('goal_of_all_life') && !this.has(u, 'eclipse')) {
      const mv = this.moveRange(u), foes = this.foesOf(u);
      // it kills whoever it touches, now or later, and comes once a battle: worth calling when it would take half of
      // those worth taking (not what somebody summoned, and nobody with a World Item), or when he is hurt or the fight is long
      const marks = foes.filter((f) => !f.summoner && !f.prop && !this.has(f, 'deathclock') && !this.bearsWorldItem(f));
      const ready = u.abilities.filter((id) => ABILITIES[id]?.slay && !this.canUse(u, id));
      const most = Math.max(0, ...ready.map((id) => { const ab = ABILITIES[id], near = marks.filter((f) => cheb(u.x, u.z, f.x, f.z) <= (ab.aoe || ab.range || 1) + mv);
        return ab.aoe ? Math.max(0, ...near.map((f) => near.filter((v) => cheb(f.x, f.z, v.x, v.z) <= ab.aoe).length)) : Math.min(1, near.length); }));
      if (most && (most * 2 >= marks.length || u.hp < u.maxHp * 0.6 || this.round > 4)) { this.act(u, 'goal_of_all_life', u.x, u.z); done = true; }
    }
    return done;
  },
  // The Goal of All Life Is Death (the owner's rule): t lived through the instant death it was spent on, and from now on
  // has a clock. It dies at the end of its CLOCK'th turn from here, whatever its level, its shields or its wards. What
  // keeps the dying up or brings them back does so here too (combat.js endLife), and the clock is spent on it.
  taClockOn(u, t, id) {
    if (!t.alive || t.prop) return;
    if (this.bearsWorldItem(t)) { this.emit({ type: 'immune', uid: t.uid, text: `The World Item ${t.name} bears turns the clock aside.` }); return; }
    if (this.has(t, 'deathclock')) return;
    const n = CLOCK[id] || 6;
    t.statuses.push({ id: 'deathclock', turns: n, value: n, src: u.uid });
    this.emit({ type: 'toll', uid: t.uid, left: n, of: n, text: `A clock opens over ${t.name}. In ${n} round${n > 1 ? 's' : ''} ${t.name} dies. (The Goal of All Life Is Death)` });
  },
  taClockTick(u) {
    const s = u.statuses.find((x) => x.id === 'deathclock');
    if (s && !u.stowed) this.emit({ type: 'toll', uid: u.uid, left: s.turns, of: s.value, tick: true, text: s.turns > 1 ? `The clock over ${u.name}: ${s.turns} rounds left.` : `The clock over ${u.name}: this is their last turn.` });
  },
  taClockDue(u, s) {
    if (!u.alive || this.state !== 'active') return;
    if (u.stowed) { u.statuses.push({ ...s, turns: 1 }); return; } // (out of the world for now: it is waiting when they come back)
    this.emit({ type: 'toll', uid: u.uid, left: 0, of: s.value, text: `The clock over ${u.name} runs out.` });
    if (u.insideFrame) { const out = `The clock does not care what ${u.name} is wearing.`; MK.exit(this, u, false, out) || MK.exit(this, u, true, out); }
    this.endLife(u, this.units.find((v) => v.uid === s.src));
  },
  // what the forecast says of a foe's reactions before you commit (combat.js forecast)
  taNotes(u, t, ab, id) {
    const out = [], s = this.taShotOdds(u, t, ab, id), p = s ? 0 : ab.power ? this.taParryOdds(u, t, ab, id) : 0, S = this.taSaves(t);
    if (s) out.push(`Counter Arrow: ${Math.round(s.back * 100)}% it comes back at you, ${Math.round(s.aside * 100)}% it is knocked aside`);
    if (p) out.push(`Parry: ${Math.round(p * 100)}% it is turned`);
    if (S?.left > 0 && ab.power) out.push(`${S.id === 'time_reverse' ? 'Time Reverse' : 'Hermes Trismegistus'}: the next ${S.left > 1 ? `${S.left} heavy blows come` : 'heavy blow comes'} to nothing`);
    return out;
  },
};

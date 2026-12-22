// The coach to another land (rpg/travel.js MODES.coach), driven down the long road itself (world/longroad.js,
// game.js enterRoad) instead of the days passing on a menu. It is a merchant company's coach with two of its own
// guards walking beside it, at a horse's trot (3.2 paces a second, against a loaded wagon's 2.4). You start on the
// bench beside the driver; climb down (jump or E) and walk beside it if you like, and it stops to wait for you when
// you fall 30 paces behind. Every pace it makes along the road is so many minutes of the journey, as on foot: the
// coach is quicker on the road (its days are four-fifths of a walker's), and its guards make it less likely that
// anything waits on the way.
//
// Whatever does wait (the land's own dangers: robbers on the West Road, the dead of the Katze Plains...) steps out
// ahead and the driver reins in. You are set down: the coach's guards fight beside you, the coach stands on the
// field as cover. Walk off and leave it (45 paces), and its guards fight without you, blow by blow (game/brawl.js).
// Beaten off, the coach rolls on. If they win (with you gone, or you beaten), they break open the strongbox and
// the driver whips the team on without you: you walk the rest of the road. Run from the fight and they rob the
// coach, and it goes on and waits for you further along. A guard killed is gone for the rest of the way.
//
// At the far end the coach sets you down outside the land's gate; coming home, at the edge of the borderlands
// where you set out. It does not turn round on the road.
import { Convoy } from './convoy.js';
import * as CO from '../rpg/coach.js';

export const COACH_GUARDS = 2;
export const COACH_SPEED = 3.2;

// The coach's record (kept on S.road.coach, so a save made on the road keeps where it is): a stand-in for one of
// your wagons (rpg/careers.js) as game/convoy.js drives them, with no cargo of yours on it.
export function coachTrip(dir, ambushF = null, foes = null) {
  return { id: 'coach', name: 'the coach', coach: true, trip: { guards: COACH_GUARDS, ride: { road: true, dir, s: 0, ambushF, foes, met: false } } };
}

export class CoachRide extends Convoy {
  get speed() { return COACH_SPEED; }
  guardKind() { return { model: 'guard', name: 'Coach guard', monster: CO.GUARD, lvl: CO.GUARD_LVL }; }

  // nothing of yours to loot: the strongbox and the other passengers' bags
  robbed(frac, why) {
    const g = this.g, L = this.leg;
    g.journal(why, true);
    this.halt = null;
    if (L) { L.ambushAt = null; L.foes = null; L.met = true; }
  }
  // The coach goes on without you: robbed, its guards down, the driver does not wait. The rest of the road is
  // yours to walk (game.js roadEnd on foot).
  leave(why) {
    const g = this.g, S = g.S;
    g.journal(why, true);
    if (S.road?.coach === this.w) S.road.coach = null;
    this.end();
  }
  unguarded() { this.leave(`While you were away, the ${this.halt.foes} ${this.halt.thieves ? 'robbed the coach' : 'fell on the coach'}, and with no guards left the driver whipped the team on without you. You walk the rest of the way.`); }
  brawlOver(r, B, quiet, I) {
    const g = this.g, L = this.leg;
    if (r === 'a') {
      g.journal(`${quiet ? 'Out of your sight, the' : 'The'} coach's guards beat off the ${I.foes}${I.beat}.${I.lost} The coach rolls on when you come back to it.`, true);
      if (L) { L.ambushAt = null; L.foes = null; L.met = true; }
      return;
    }
    this.leave(`${quiet ? 'Out of your sight, the' : 'The'} ${I.foes} cut down the coach's guards${I.thieves ? ' and break open its strongbox' : ''}.${I.lost} The driver whips the team on and is gone down the road without you: you walk the rest of the way.`);
    if (!quiet) g.ui.toast('The coach has gone on without you.', 4000);
  }
  afterFight(packs, res, battle) {
    const g = this.g, T = this.T;
    if (!T) return;
    const dead = battle.units.filter((u) => u.wagon === this.w.id && u.hired != null && !u.alive).map((u) => u.hired).sort((a, b) => b - a);
    for (const i of dead) { const ge = this.guards[i]; if (ge) { g.entities.remove(ge); this.guards.splice(i, 1); } T.guards = Math.max(0, (T.guards || 0) - 1); }
    if (dead.length) g.journal(`${dead.length === 1 ? 'One of the coach\'s guards' : `${dead.length} of the coach's guards`} fell in the fight.`, true);
    for (const u of battle.units) if (u.alive && u.ent && u.ent.hpLeft != null) u.ent.hpLeft = u.foeHpK ? u.hp / u.foeHpK : u.hp; // (as it was before the world's difficulty: rpg/difficulty.js)
    if (!this.halt || !packs.includes(this.halt.pack)) return;
    this.brawl = null; this.regroup = 20;
    const foes = this.halt.foes, thieves = this.halt.thieves;
    if (res.state === 'victory') { this.robbed(0, `The road is clear. The guards climb back up and the coach rolls on.`); return; }
    if (g.entities.packs.includes(packs[0])) g.entities.removePack(packs[0]);
    if (res.state === 'defeat') { this.leave(`They leave you lying in the road. By the time you are on your feet the coach is gone: the driver did not wait. You walk the rest of the way.`); return; }
    this.robbed(0, `You got away. The ${foes} ${thieves ? 'break open the strongbox on the roof' : 'tear at the coach and its team'} and go; the driver waits for you further on.`);
  }
  // the far end (game.js roadEnd): you get down outside the gate, or at the edge of the borderlands
  arrive() {
    const g = this.g;
    if (g.aboard === this) this.alight();
    this.halt = { roadEnd: true };
    setTimeout(() => g.roadEnd(this.leg.dir === 'out' ? 'far' : 'near', true), 0);
  }
  decide() {}
}

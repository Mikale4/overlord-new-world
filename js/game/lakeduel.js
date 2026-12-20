// Zaryusu Shasha's single combat with Zenberu Gugu at the Dragon Tusk (sim/director.js zaryusu_duel; sim/live_events.js;
// game/scenes.js s_zaryusu_duel). The story's (volume 4): Zaryusu comes to the Dragon Tusk with Crusch Lulu to ask them
// into the alliance of the tribes against the dead; Zenberu will have it only if Zaryusu proves himself, one on one;
// Zaryusu, the weaker of the two, wins with Frost Pain's cold, Zenberu yields with a laugh, and the Dragon Tusk join.
// That you can watch it as a real fight, which either of them can win, and what comes of Zaryusu losing it (the
// Dragon Tusk keep to their own marsh), are this game's.
import { unitFromMonster } from '../rpg/combat.js';

// Zaryusu as he fights: Frost Pain's cold on every blow, and the chill that slows (data/canon_gear.js frost_pain)
export function zaryusuUnit(side = 'ally') {
  const u = unitFromMonster('zaryusu', side, { uid: 'duel_zaryusu' });
  u.s.extra = ['cold', 6];
  u.s.onHit = ['slow', 0.25, 2]; u.s.onHits = null;
  if (side === 'ally') u.controlled = false;
  return u;
}
export function zenberuUnit(side = 'enemy') { return unitFromMonster('zenberu', side, { uid: 'duel_zenberu' }); }
// the two as battle units, each tied to the actor standing for them in the ring (so the fight starts where they stand)
export function duelUnits(L) {
  const A = L?.run?.actors || {}, a = zaryusuUnit('ally'), b = zenberuUnit('enemy');
  if (A.zaryusu) a.ent = A.zaryusu;
  if (A.zenberu) b.ent = A.zenberu;
  return { a: [a], b: [b] };
}
// What is said when it is over, by who won (the beats after the scene act it out: sim/live_events.js)
export function outcomeText(won, watched, crusch = true) {
  if (won) return `${watched ? 'The last blow is Zaryusu\'s. ' : ''}Frost has crept over Zenberu's scales wherever the blade touched him, and his great arm moves slower each time. At last he drops to one knee in the steam off the deck and raises an open hand.\n\n"Enough! I yield!" He laughs, a sound that shakes the huts. "Cold. That sword is cold. Fine, Zaryusu Shasha. The Dragon Tusk stand with you."\n\nThe ring of warriors roars.${crusch ? ' Crusch lets out a breath she seems to have held the whole fight.' : ''}`;
  return `${watched ? 'The last blow is Zenberu\'s. ' : ''}Zaryusu goes down on the planks and does not get up quickly enough. Zenberu stands over him, breathing hard, frost still white on his arm.\n\n"You are good," he says. "Better than I thought. Not good enough." He offers a hand and hauls Zaryusu up. "The Dragon Tusk keep to their own marsh. If the dead come here, we will break them ourselves."\n\n${crusch ? 'Crusch says nothing at all. Zaryusu bows to the chief, and the two of them walk back out along the causeway alone.' : 'Zaryusu bows to the chief, and walks back out along the causeway alone.'}`;
}

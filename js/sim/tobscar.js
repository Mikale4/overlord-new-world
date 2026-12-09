// Where the fight in the northern forest was (sim/director.js god_battle), how far round it the forest burned, and
// how far its dome of black reached while it stood (game/skyshow.js; world/structures.js tobScarPlan). All this
// game's. No three.js here: the simulation and the tests read it too.
export const SCAR = { x: 585, z: 128, r: 22 };
export const WARD = 44;
export const SHOW_FROM = -60, SHOW_TO = 0; // game minutes from the event's time: the dome stands, the lights go on
// The dome stands from the start of the show until its end (and is gone the moment it is over).
export const domeUp = (m) => m >= SHOW_FROM && m < SHOW_TO;
// Where you may stand while it is up: anywhere outside it (a point inside is put back just outside, on your side).
export function outsideWard(p, m) {
  if (!domeUp(m)) return null;
  const dx = p.x - SCAR.x, dz = p.z - SCAR.z, d = Math.hypot(dx, dz);
  if (d >= WARD + 1) return null;
  const k = (WARD + 1.5) / (d || 1);
  return d ? { x: SCAR.x + dx * k, z: SCAR.z + dz * k } : { x: SCAR.x + WARD + 1.5, z: SCAR.z };
}
// How busy the sky is at minute m: nothing at first, then more and more, the last minutes the worst of it.
export function intensity(m) {
  if (m < SHOW_FROM + 10 || m >= SHOW_TO) return 0;
  const k = (m - SHOW_FROM - 10) / (SHOW_TO - SHOW_FROM - 10);
  return 0.5 + k * 2.5;
}

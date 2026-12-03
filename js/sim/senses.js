// How fast someone notices you, per second: when what they have noticed reaches 1, they have seen you. Monster
// groups use it (game/entities.js), and so do guards looking for a wanted face; the notice meter over their heads
// (game/noticeview.js) shows how far they have got.
//
// They notice you by sight and by sound, faster the nearer you are (about half a second up close, a few seconds
// at the edge of their senses):
//   sight   only if nothing solid is between their eyes and you (sees). Full in front of them, about half to
//           the side, very little behind. Running catches the eye more than walking, walking more than
//           standing still. In the dark, those that need light see you less, unless you carry one.
//   sound   running is loud whichever way they face; walking is quiet; standing still is silent. Rain covers
//           footsteps; beasts have keen ears.
//
// o: { d: distance, range: how far their senses reach, fwd: cosine between where they face and where you are,
//      sees, move: your speed, night, darkSight, lit, rain, keenEars }
export const RUN = 3.5, STILL = 0.4;
export function senseRate(o) {
  if (!(o.d <= o.range)) return 0;
  const running = o.move > RUN, still = o.move < STILL;
  const prox = 1 / (0.4 + 2.2 * o.d / o.range);
  const cone = o.fwd > 0.5 ? 1 : o.fwd > -0.2 ? 0.45 : 0.08;
  const light = o.night && !o.darkSight ? (o.lit ? 1.1 : 0.6) : 1;
  const sight = o.sees ? cone * (running ? 0.75 : still ? 0.3 : 0.45) * light : 0;
  const hear = (running ? 0.3 : still ? 0 : 0.04) * (o.rain ? 0.5 : 1) * (o.keenEars ? 1.5 : 1);
  return prox * (sight + hear);
}
// Seconds until someone notices you at a steady distance, or Infinity.
export const secondsToNotice = (o) => { const r = senseRate(o); return r > 0 ? 1 / r : Infinity; };

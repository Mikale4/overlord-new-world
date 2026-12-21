// Trap Trick's tricks, played out (this game's own; she is the owner's character). Ask her for a trick ("Show me a
// trick.", once a day, game/dialogue.js) and she does one where she stands, with her own moves from her own game
// (render/ttacts.js) and her own little voxel cards (render/ttprops.js), in a short cutscene round the two of you:
//   cards   pick one of three; it flies to you, and she names it before you turn it over (now and then a Joker)
//   rain    her umbrella up, a snap of her fingers, and it rains diamonds on the pair of you
//   hat     her hat off and empty, your card into it, the hat back on, and the card behind your ear
//   behind  gone in a whirl of cards, and behind you before the cards have landed
//   ring    the whole deck round you in a ring, and back into her hand in order
import { THREE } from '../render/renderer.js';
import { Cutscene } from './cutscene.js';
import { ttPlay, ttUmbrella, ttHat, ttHand, ttHatPos, ttFace } from '../render/ttacts.js';
import { ttFx } from '../render/ttprops.js';
import { RNG } from '../core/math.js';

export const TT_TRICKS = ['cards', 'rain', 'hat', 'behind', 'ring'];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SUIT_WORD = ['spades', 'hearts', 'clubs', 'diamonds'], RANK_WORD = { 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine', 10: 'Ten', 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace' };

// Play trick `kind` with her entity e. o: { pick (the card you picked: 0 left, 1 middle, 2 right), seed }.
// done(text): when it is over, what she said last (for the conversation to go on from).
export function ttTrick(g, e, kind, o = {}, done = () => {}) {
  if (!e?.model) { done(null); return null; }
  const m = e.model, sc = g.r.scene, P = g.player, pp = P.body.pos, her = e.body.pos;
  const rng = new RNG(o.seed || 1);
  // she faces you, you face her
  e.yaw = Math.atan2(pp.x - her.x, pp.z - her.z);
  P.yaw = Math.atan2(her.x - pp.x, her.z - pp.z);
  const look = framing(g, her, pp), wide = { eye: [look.eye, look.eye], at: [look.at, look.at] };
  const fx = Math.sin(e.yaw), fz = Math.cos(e.yaw);
  const close = { eye: [[her.x + fx * 1.9 - fz * 0.5, her.y + 1.55, her.z + fz * 1.9 + fx * 0.5], [her.x + fx * 1.7 - fz * 0.45, her.y + 1.5, her.z + fz * 1.7 + fx * 0.45]], at: [[her.x, her.y + 1.25, her.z], [her.x, her.y + 1.3, her.z]] };
  const hand = () => ttHand(m, 'R') || V(her.x, her.y + 1.1, her.z);
  const yours = () => V(pp.x - Math.sin(P.yaw) * -0.25, pp.y + 1.05, pp.z - Math.cos(P.yaw) * -0.25);
  const ear = () => V(pp.x + Math.cos(P.yaw) * 0.18, pp.y + 1.62, pp.z - Math.sin(P.yaw) * 0.18);
  const who = 'Trap Trick';
  e.ttScene = true; e.talking = false;
  let shots, last;
  if (kind === 'cards') {
    const joker = rng.chance(0.15), r = rng.int(2, 14), su = rng.int(0, 3), k = o.pick ?? 1;
    last = joker ? `You turn it over. A Joker, grinning.\n\n"That one's not supposed to be in there." She takes it back and it is the ${['two of clubs', 'nine of hearts', 'Queen of Diamonds'][k]}. "There."`
      : `"${RANK_WORD[r] || r} of ${SUIT_WORD[su]}," she says, before you turn it over. It is.\n\n"You were going to pick the ${['right', 'left', 'middle'][k]} one. You didn't. That's fine."`;
    shots = [
      { ...close, dur: 2.0, cue: () => ttPlay(m, 'cardFan') },
      { ...wide, dur: 1.4, cue: () => { ttPlay(m, 'offer'); }, cues: [[0.5, () => { ttFx.flick(sc, hand(), yours(), ['spade', 'heart', 'club', 'diamond'][su]); g.sfx?.('page'); }]] },
      { ...wide, who, text: last, cue: () => { if (joker) ttFace(m, 'pout'); ttPlay(m, joker ? 'hatFix' : 'snap'); },
        cues: [[1.6, () => { ttFace(m, 'smug'); ttPlay(m, joker ? 'snap' : 'point'); }]] },
    ];
  } else if (kind === 'rain') {
    last = 'She puts up her umbrella and snaps her fingers. It rains cards on the pair of you, out of the night sky, every one of them a diamond. She stays dry.\n\n"Forecast said cards."';
    const fall = () => {
      for (let i = 0; i < 6; i++) {
        const a = rng.next() * Math.PI * 2, r = 0.3 + rng.next() * 2.2, cx = (her.x + pp.x) / 2, cz = (her.z + pp.z) / 2;
        const to = V(cx + Math.cos(a) * r, Math.min(her.y, pp.y) + 0.05, cz + Math.sin(a) * r);
        ttFx.flick(sc, to.clone().add(V(rng.next() - 0.5, 4.5 + rng.next() * 2, rng.next() - 0.5)), to, 'diamond', 0.9 + rng.next() * 0.5);
      }
    };
    shots = [
      { ...close, dur: 1.6, cue: () => { ttUmbrella(m, true, 1); ttPlay(m, 'snap'); } },
      { ...wide, who, text: last, cues: [[0, fall], [0.35, fall], [0.7, fall], [1.05, fall], [1.4, fall], [1.75, fall], [2.1, () => ttPlay(m, 'lazyTwirl')]] },
      { ...close, dur: 1.4, cue: () => ttPlay(m, 'curtsy'), cues: [[1.2, () => ttUmbrella(m, false)]] },
    ];
  } else if (kind === 'hat') {
    last = 'She sweeps off her hat and shows you it is empty. You drop your card in. The hat goes back on her head; she taps the brim, and cards burst out from under it in every direction but yours.\n\n"Yours?" She takes it from behind your ear.';
    shots = [
      { ...close, dur: 2.4, cue: () => ttPlay(m, 'hatBow') },
      { ...wide, dur: 1.2, cues: [[0.2, () => { const h = ttHatPos(m); if (h) ttFx.flick(sc, yours(), h.clone().add(V(0, 0.2, 0)), 'heart', 0.5); }]] },
      { ...close, dur: 1.4, cue: () => ttPlay(m, 'hatFix'), cues: [[0.9, () => { const h = ttHatPos(m); if (h) { ttFx.cardWhirl(sc, h.clone().add(V(0, -0.2, 0)), 12, 0.6); ttFx.cardPuff(sc, h, 8); g.sfx?.('riffle'); } }]] },
      { ...wide, who, text: last, cue: () => ttPlay(m, 'offer'), cues: [[0.3, () => ttFx.flick(sc, ear(), hand(), 'heart', 0.5)]] },
    ];
  } else if (kind === 'behind') {
    last = '"Behind you."';
    const bx = pp.x - Math.sin(P.yaw) * 1.4, bz = pp.z - Math.cos(P.yaw) * 1.4;
    const by = g.ttNight?.standAt(bx, bz, pp.y) ?? null;
    const to = by != null ? V(bx, by, bz) : V(her.x, her.y, her.z);
    shots = [
      { ...close, dur: 1.2, cue: () => ttPlay(m, 'vanish'),
        cues: [[0.72, () => { ttFx.cardWhirl(sc, V(her.x, her.y, her.z), 16, 1.6); ttFx.cardFlight(sc, V(her.x, her.y + 1.2, her.z), to.clone().add(V(0, 1.1, 0)), 12, 0.8); e.sceneHidden = true; g.sfx?.('vanish'); }]] },
      { ...wide, dur: 1.1 },
      { ...(() => { const f = framing(g, to, pp); return { eye: [f.eye, f.eye], at: [f.at, f.at] }; })(), who, text: last, cue: () => {
        her.x = to.x; her.y = to.y; her.z = to.z; e.sceneHidden = false;
        e.yaw = Math.atan2(pp.x - her.x, pp.z - her.z);
        ttFx.cardPuff(sc, to.clone().add(V(0, 1.1, 0)), 12); g.sfx?.('riffle');
        ttPlay(m, 'appear');
      }, cues: [[1.7, () => { P.yaw = Math.atan2(her.x - pp.x, her.z - pp.z); ttPlay(m, 'peace'); }]] },
    ];
  } else {
    last = 'She throws the deck. It does not come down: the cards go round you in a ring at the height of your heart, faster and faster, and then all of them at once back into her hand, in order.\n\n"Fifty-two. I counted."';
    const ring = (out) => {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2, p = V(pp.x + Math.cos(a) * 1.1, pp.y + 1.2, pp.z + Math.sin(a) * 1.1);
        if (out) ttFx.cardFlight(sc, hand(), p, 1, 0.6 + i * 0.03);
        else ttFx.cardFlight(sc, p, hand(), 1, 0.5 + i * 0.02);
      }
    };
    shots = [
      { ...close, dur: 1.3, cue: () => ttPlay(m, 'cardFan') },
      { ...wide, dur: 2.2, cue: () => ttPlay(m, 'enGarde'), cues: [[0.4, () => { ring(true); g.sfx?.('riffle'); }], [0.9, () => ring(true)], [1.5, () => { ring(false); g.sfx?.('riffle'); }]] },
      { ...wide, who, text: last, cue: () => ttPlay(m, 'tada') },
    ];
  }
  g.input?.clearMove?.(); g.ui.hideHUD();
  g.mode = 'cutscene';
  const cs = g.cine = new Cutscene(g, shots, {
    onEnd: () => {
      g.cine = null;
      if (g.mode === 'cutscene') g.mode = 'explore';
      g.ui.showHUD();
      ttUmbrella(m, false);
      e.sceneHidden = false; e.ttScene = false;
      g.ttNight?.moved?.(e);
      done(last);
    },
  });
  return cs;
}

// a camera from the side of the two of you, out of anything solid and with a clear look at you both
export function framing(g, a, b) {
  const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, my = Math.max(a.y, b.y) + 1.15;
  let dx = b.x - a.x, dz = b.z - a.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  const px = -dz, pz = dx, mid = V(mx, my, mz);
  for (const [s, r, up] of [[1, 3.4, 0.45], [-1, 3.4, 0.45], [1, 2.5, 0.35], [-1, 2.5, 0.35], [1, 1.9, 0.9], [-1, 1.9, 0.9]]) {
    const eye = V(mx + px * s * r - dx * 0.4, my + up, mz + pz * s * r - dz * 0.4);
    if (!solidAt(g, eye) && (g.ttNight?.clear(eye, mid) ?? true)) return { eye: eye.toArray(), at: [mx, my - 0.2, mz] };
  }
  const c = g.r.camera.position;
  return { eye: [c.x, c.y, c.z], at: [mx, my - 0.2, mz] };
}
function solidAt(g, p) {
  if (g.tt) { const q = g.tt.local(p); return g.tt.place.solid(q.x, q.y, q.z); }
  return g.world.isSolid(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)) || g.world.isSolid(Math.floor(p.x), Math.floor(p.y - 0.6), Math.floor(p.z));
}

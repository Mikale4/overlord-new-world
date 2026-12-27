// What lives in Purgatory (data/hellsing.js PURGATORY_MONSTERS): the wretch, the penance brute and the gaoler, built
// like the other things that are called up (render/called_models.js, whose tools come in as `t`); the hound is a hound,
// and is in render/beasts.js. All this game's own. Ash, old iron, and the fire that shows through the cracks.
import { VX } from './vox.js';
const H = VX.hash3, glow = VX.glow;
const IRON = [0x3c3a42, 0x55525c, 0x26242a], RUST = 0x6a4434, EMBER = glow(0xff6a1c), HOT = glow(0xffc25a), BONE = 0xcfc4ac;

export const purgatoryKinds = ({ tube, shade, tint, grain }) => {
  const ash = (base) => (x, y, z) => {
    // the skin has cracked, as a fire's crust does: a few thin seams of it still alight
    const n = Math.sin(x * 0.36 + Math.sin(y * 0.31 + z * 0.12) * 2.1 + Math.sin(y * 0.83) * 0.5);
    if (Math.abs(n) < 0.13 && Math.sin(y * 0.17 + x * 0.09 + z * 0.13) > 0.35) return H(x, y, z) < 0.25 ? HOT : EMBER;
    return grain(base, x, y, z, 0.2);
  };
  const iron = (x, y, z) => { const h = H(x, y, z); return h < 0.1 ? RUST : h > 0.86 ? IRON[1] : h < 0.3 ? IRON[2] : IRON[0]; };
  // links along a path, each other one turned: a chain that hangs
  const chain = (g, a, b, sag = 0) => {
    const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 3));
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, z = a[2] + (b[2] - a[2]) * t;
      if (i % 2) g.box(x - 1, y - 1, z, x + 1, y + 1, z, IRON[1]); else g.box(x, y - 1, z - 1, x, y + 1, z + 1, IRON[0]);
    }
  };
  return {
    // Somebody, once: skin over ribs, a board of iron nailed where the eyes were, and arms grown long from reaching up
    purgatory_wretch: { k: 0.98, move: 'biped', build(M) {
      const skin = ash(0x7d7470), dark = 0x453e3e;
      const T = M.part('torso', null, [0, 30, 0]);
      tube(T, [[0, 31, -1, 5], [0, 37, -2, 4.4], [0, 44, -2.5, 5.6], [0, 50, -1, 6.2]], skin);
      T.ell(-5, 51, -1, 3.6, 3.2, 3.4, skin).ell(5, 51, -1, 3.6, 3.2, 3.4, skin);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) T.line(s, 49 - i * 3, 5 - i * 0.5, s * 5.4, 47.4 - i * 3, 1.6, BONE, 0.5); // ribs
      for (let i = 0; i < 8; i++) T.box(-1, 33 + i * 2.4, -7 - Math.sin(i / 7 * Math.PI) * 1.6, 1, 34 + i * 2.4, -6, BONE); // the spine
      // a rag round the hips, and what is left of a rope
      for (let a = 0; a < 46; a++) { const t = a / 46 * Math.PI * 2, x = Math.sin(t) * 5.9, z = Math.cos(t) * 4.9 - 1, l = 6 + H(a, 3, 5) * 9; T.box(x, 32 - l, z, x, 33, z, (px, py) => (H(px, py, a) < 0.2 ? 0x2a2224 : 0x453538)); }
      T.ell(0, 33.4, -1, 6.4, 1, 5.5, 0x6a5a44);
      const Hd = M.part('head', 'torso', [0, 53, 1]);
      tube(Hd, [[0, 52, 0.5, 2.3], [0, 56, 2.6, 2.4]], skin);
      Hd.ell(0, 61, 4, 5, 5.6, 5.4, skin); Hd.ell(0, 57.4, 6.4, 3.4, 3, 3.6, skin);
      Hd.box(-7, 60, 8, 7, 64, 9, (x, y, z) => (H(x, y, 4) < 0.12 ? RUST : y === 60 || y === 64 ? IRON[2] : iron(x, y, z))); // the board over the eyes, and its nails
      for (const x of [-5, 0, 5]) Hd.box(x, 62, 10, x, 62, 10, 0xb4aebc); for (const x of [-5, 5]) Hd.box(x, 58, 9, x, 59, 9, 0x5a1412).set(x, 57, 8, 0x5a1412);
      Hd.ell(0, 56.4, 9, 2.1, 2.6, 1.6, 0x1a0c0c); Hd.set(0, 55, 10, EMBER).set(-1, 55, 10, EMBER).set(1, 56, 10, HOT);
      for (const x of [-2, 0, 2]) Hd.set(x, 58, 10, BONE).set(x, 54, 9, BONE);
      for (let i = 0; i < 26; i++) { const x = (H(i, 1, 1) - 0.5) * 9, l = 6 + H(i, 2, 2) * 12; Hd.line(x, 65 - Math.abs(x) * 0.3, 1 - H(i, 3, 3) * 3, x * 1.25, 65 - l, -2 - H(i, 4, 4) * 2, 0x2e2828, 0.4); }
      for (const [id, s] of [['armL', -1], ['armR', 1]]) {
        const A = M.part(id, 'torso', [s * 8, 51, -1]);
        tube(A, [[s * 8, 51, -1, 2.7], [s * 11, 40, 0, 1.9], [s * 11.6, 38, 0.4, 2.2], [s * 11, 24, 4, 1.6]], skin);
        A.ell(s * 11, 26, 3.6, 2.7, 1.5, 2.7, iron); chain(A, [s * 12, 25, 3], [s * 13.6, 11, 1]); // a cuff, and the end of its chain
        A.ell(s * 11, 21, 4.6, 2.1, 2.8, 2, dark);
        for (const dx of [-1.8, 0, 1.8]) A.line(s * 11 + dx, 20, 5.4, s * 11 + dx * 1.5, 12, 7.6, (x, y) => (y < 14 ? BONE : dark), 0.55);
      }
      for (const [id, s] of [['legL', -1], ['legR', 1]]) {
        const G = M.part(id, 'torso', [s * 3.4, 31, -1]);
        tube(G, [[s * 3.4, 31, -1, 3], [s * 4, 17, 1.6, 2.1], [s * 4, 15.6, 1.8, 2.4], [s * 4.2, 4, -1.6, 1.6]], skin);
        G.box(s * 4 - 2, 0, -3, s * 4 + 2, 2, 5, dark); for (const dx of [-2, 0, 2]) G.set(s * 4 + dx, 0, 6, BONE).set(s * 4 + dx, 1, 6, BONE);
        G.ell(s * 4.2, 6, -1.4, 2.6, 1.3, 2.6, iron);
      }
    } },
    // Everybody's chains: a giant of slag with a cracked bell shut over its head, and a ball of iron it drags by one arm
    purgatory_brute: { k: 1.42, move: 'heavy', build(M) {
      const skin = ash(0x5c4a46), pale = ash(0x745c54);
      const T = M.part('torso', null, [0, 27, 0]);
      tube(T, [[0, 28, 0, 9.4], [0, 37, 1, 11.4], [0, 47, 0, 13]], skin);
      T.ell(0, 36, 7, 8.4, 7, 5, pale); T.ell(-12, 53, -1, 7.4, 6.4, 7, skin).ell(12, 53, -1, 7.4, 6.4, 7, skin); T.ell(0, 54, -5, 12, 7.4, 8, skin);
      for (const s of [-1, 1]) T.ell(s * 5, 48, 9, 5.6, 4.4, 4, pale);
      // chains across it both ways, a padlock where they meet, and a weight of iron about the hips
      const wrap = (x0, y0, x1, y1) => { const n = 13; let last = null; for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; let z = 24; while (z > -20 && !T.has(Math.round(x), Math.round(y), z)) z--; const p = [x, y, z + 1.6]; if (last) chain(T, last, p); last = p; } };
      wrap(-15, 57, 9, 30); wrap(15, 57, -9, 30); wrap(-13, 41, 13, 41);
      T.box(-4, 38, 13, 4, 46, 17, iron).box(-1, 41, 17, 1, 43, 18, EMBER); T.box(-3, 46, 14, -2, 50, 16, IRON[1]).box(2, 46, 14, 3, 50, 16, IRON[1]).box(-3, 50, 14, 3, 51, 16, IRON[1]);
      for (let a = 0; a < 70; a++) { const t = a / 70 * Math.PI * 2, x = Math.sin(t) * 11.4, z = Math.cos(t) * 10.6 + 0.6, l = 9 + H(a, 3, 5) * 8; T.box(x, 28 - l, z, x, 29, z, (px, py) => (H(px, py, a) < 0.22 ? 0x2a1e1c : 0x4a322a)); }
      T.ell(0, 29.4, 0.6, 12.2, 1.6, 11.4, iron);
      for (const [x, y, z] of [[-9, 58, -10], [0, 60, -12], [9, 58, -10]]) tube(T, [[x, y - 3, z + 3, 1.8], [x * 1.2, y + 5, z - 4, 0.6]], (a, b, c) => (H(a, b, c) < 0.3 ? shade(BONE, 0.7) : BONE)); // stakes driven in
      // the bell: cracked down one side, with something burning in it
      const Hd = M.part('head', 'torso', [0, 56, 3]);
      const bronze = (x, y, z) => { const h = H(x, y, z); return h < 0.18 ? 0x3e6a5a : h > 0.84 ? 0x8a7a4a : 0x5e5434; };
      for (let y = 54; y <= 72; y++) { const k = (y - 54) / 18, r = y < 57 ? 9.6 - (y - 54) * 0.45 : 8.2 - Math.pow(k, 2.6) * 4.4; for (let x = -11; x <= 11; x++) for (let z = -11; z <= 11; z++) { const d = Math.hypot(x, z); if (d <= r && (d > r - 1.7 || y > 70)) { const crack = Math.abs(x - 2.6 - Math.sin(y * 0.9) * 1.6) < 1.1 && z > 0 && y < 70; Hd.set(x, y, z + 4, crack ? (H(x, y, z) < 0.4 ? HOT : EMBER) : bronze(x, y, z)); } } }
      Hd.box(-6, 63, 10, -3, 64, 13, 0x120808).box(-5, 63, 12, -4, 64, 13, HOT); // one hole to see by
      for (let y = 58; y <= 59; y++) for (let a = 0; a < 44; a++) { const t = a / 44 * Math.PI * 2; Hd.set(Math.round(Math.sin(t) * 9), y, Math.round(Math.cos(t) * 9) + 4, 0xa08a4a); }
      Hd.ell(0, 74, 4, 2.4, 2, 2.4, iron); chain(Hd, [0, 75, 3], [0, 60, -8], -3);
      for (const [id, s] of [['armL', -1], ['armR', 1]]) {
        const A = M.part(id, 'torso', [s * 17, 53, -1]);
        tube(A, [[s * 17, 53, -1, 5.8], [s * 22, 41, 0, 5], [s * 23, 25, 4, 5.8]], skin);
        A.ell(s * 23, 28, 3.4, 7, 2.4, 6.8, iron).ell(s * 22.8, 34, 2.4, 6.6, 1.4, 6.4, iron);
        A.ell(s * 23, 18, 5, 5.6, 5.4, 5.6, pale);
        for (const dx of [-3.4, 0, 3.4]) tube(A, [[s * 23 + dx, 16, 8, 1.7], [s * 23 + dx * 0.9, 12.4, 8.6, 1.5]], pale);
        if (s > 0) { // its ball
          chain(A, [23, 14, 8], [25, 11, 17]); A.ell(25, 8, 24, 7.6, 7.6, 7.6, iron);
          for (const [x, y, z] of [[8, 0, 0], [-8, 0, 0], [0, 8, 0], [0, 0, 8], [5, 5, 5], [-5, 5, 5], [0, 0, -8]]) A.line(25 + x * 0.9, 8 + y * 0.9, 24 + z * 0.9, 25 + x * 1.35, 8 + y * 1.35, 24 + z * 1.35, IRON[1], 0.8);
        } else chain(A, [-24, 22, 9], [-26, 3, 11]);
      }
      for (const [id, s] of [['legL', -1], ['legR', 1]]) {
        const G = M.part(id, 'torso', [s * 6.4, 28, 0]);
        tube(G, [[s * 6.4, 28, 0, 6], [s * 7.4, 15, 1.4, 5], [s * 7.8, 5, -0.4, 5.2]], skin);
        G.box(s * 7.8 - 5, 0, -6, s * 7.8 + 5, 3, 8, (x, y, z) => grain(0x3e302e, x, y, z, 0.2)); for (const dx of [-3.4, 0, 3.4]) G.box(s * 7.8 + dx - 1, 0, 8, s * 7.8 + dx, 2, 10, BONE);
        G.ell(s * 7.7, 8, -0.2, 6.4, 1.8, 6.4, iron);
      }
    } },
    // The Gaoler: a lean lord of the place in a scorched black habit, a cage of iron for a head with the fire shut in it,
    // the keys at its belt, the list down one side, and a branding iron as long as a man
    purgatory_fiend: { k: 1.24, move: 'heavy', build(M) {
      const cloth = (x, y, z) => { const h = H(x, Math.floor(y / 3), z); return y < 7 + H(x, 1, z) * 6 && H(x, y, z) < 0.3 ? EMBER : h < 0.2 ? 0x121016 : h > 0.86 ? 0x342a34 : 0x1e1a22; };
      const trim = (x, y, z) => (H(x, y, z) < 0.2 ? 0x7a1c1c : 0x5a1216), skin = ash(0x4a3a3e);
      const T = M.part('torso', null, [0, 34, 0]);
      tube(T, [[0, 35, 0, 6.2], [0, 44, 0, 6.6], [0, 55, -0.6, 8.6]], cloth);
      T.ell(-9, 58, -1, 5, 4, 5.4, iron).ell(9, 58, -1, 5, 4, 5.4, iron);
      for (const s of [-1, 1]) for (const [a, l] of [[0, 9], [0.7, 7], [-0.7, 7]]) T.line(s * 11, 60, -1 + a * 5, s * (13 + l * 0.6), 60 + l, -2 + a * 9, IRON[1], 0.9); // spikes on the shoulders
      // the habit: to the ground, open at the front over greaves, torn at the hem
      for (let y = 1; y <= 35; y++) { const r = 6.4 + (35 - y) * 0.23; for (let a = 0; a < 90; a++) { const t = a / 90 * Math.PI * 2, x = Math.sin(t) * r, z = Math.cos(t) * r * 0.88, open = Math.cos(t) > 0.8 && y < 26 - Math.abs(x); if (open || (y < 6 && H(Math.floor(a / 3), y, 7) < (6 - y) / 6)) continue; const edge = Math.cos(t) > 0.7 && Math.cos(t) <= 0.86 && y < 30; T.set(Math.round(x), y, Math.round(z), edge ? trim(x, y, z) : cloth(Math.round(x), y, Math.round(z))); } }
      for (let y = 36; y < 58; y++) for (const x of [-1, 0, 1]) { let z = 14; while (z > -4 && !T.has(x, y, z)) z--; T.set(x, y, z + 1, x ? trim(x, y, z) : y % 5 === 0 ? 0xc89a3c : trim(x, y, z)); }
      T.ell(0, 36, 0, 7.8, 1.7, 7.2, 0x2a2024); T.box(-2, 34, 7, 2, 38, 9, 0xb08a3c);
      // the keys
      for (let a = 0; a < 26; a++) { const t = a / 26 * Math.PI * 2; T.set(Math.round(8.6), Math.round(29 + Math.cos(t) * 4), Math.round(3 + Math.sin(t) * 4), 0xc89a3c); }
      for (const [z, l] of [[0, 8], [2, 10], [4, 7], [6, 9]]) { T.line(9, 26, z, 9.6, 26 - l, z, 0xb8b2a4, 0.4); T.box(10, 26 - l, z, 11, 27 - l, z + 1, 0xb8b2a4); }
      // the list of names, and it goes on
      for (let y = 6; y <= 36; y++) { const z = Math.round(3 + Math.sin(y * 0.3) * 1.6); for (let w = -2; w <= 3; w++) T.set(-10, y, z + w, y % 3 === 0 && w > -2 && w < 3 && H(y, w, 3) < 0.85 ? (y === 21 ? 0xb01c1c : 0x4a3a2c) : H(y, w, 9) < 0.15 ? 0xb09a72 : 0xd8c79c); }
      // the cage: bars from a collar to a crown of points, two horns through it, and the fire
      const Hd = M.part('head', 'torso', [0, 61, 1]);
      tube(Hd, [[0, 59, 0, 3], [0, 62, 1, 3]], skin); Hd.ell(0, 63, 1, 6.4, 1.2, 6.4, iron);
      for (let i = 0; i < 8; i++) { const t = (i + 0.5) / 8 * Math.PI * 2; let last = [Math.sin(t) * 5.8, 63, Math.cos(t) * 5.8 + 1]; for (const [r, y] of [[7, 67], [6.8, 72], [4.6, 76]]) { const p = [Math.sin(t) * r, y, Math.cos(t) * r + 1]; Hd.line(...last, ...p, iron, 0.6); last = p; } }
      for (let a = 0; a < 48; a++) { const t = a / 48 * Math.PI * 2; Hd.set(Math.round(Math.sin(t) * 7), 70, Math.round(Math.cos(t) * 7) + 1, IRON[1]); Hd.set(Math.round(Math.sin(t) * 4.6), 76, Math.round(Math.cos(t) * 4.6) + 1, IRON[1]); }
      for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; Hd.line(Math.sin(t) * 4.6, 76, Math.cos(t) * 4.6 + 1, Math.sin(t) * 5.6, 81 + (i % 2) * 3, Math.cos(t) * 5.6 + 1, IRON[1], 0.7); }
      Hd.ell(0, 68, 1, 3.6, 4.4, 3.6, (x, y, z) => (H(x, y, z) < 0.35 ? HOT : EMBER)); tube(Hd, [[0, 70, 1, 2.8], [1, 75, 0.4, 1.8], [0.4, 79, 0, 0.8]], (x, y, z) => (H(x, y, z) < 0.5 ? HOT : glow(0xffe6a0)));
      for (const s of [-1, 1]) { Hd.box(s * 2 - 0.6, 69, 5, s * 2 + 0.6, 70, 5, 0x1a0606); tube(Hd, [[s * 6, 71, -1, 2.2], [s * 12, 74, -3, 1.9], [s * 15, 81, -3, 1.4], [s * 13.6, 88, -1, 0.7]], (x, y, z) => ((Math.floor(y / 2) % 2) ? 0x2a2226 : 0x3e3236)); }
      for (const [id, s] of [['armL', -1], ['armR', 1]]) {
        const A = M.part(id, 'torso', [s * 10, 57, -1]);
        tube(A, [[s * 10, 57, -1, 4.2], [s * 13, 46, 0, 3.6], [s * 13.6, 37, 3, 4.6]], cloth); A.ell(s * 13.6, 36, 3.2, 5, 1.2, 5, trim);
        tube(A, [[s * 13.6, 37, 3, 2.2], [s * 13.6, 31, 5, 2]], skin); A.ell(s * 13.6, 29, 5.6, 2.4, 2.8, 2.4, 0x2c2428);
        if (s > 0) { // the iron: a long haft, and a cross at the end of it, still hot
          A.line(13.6, 29, -16, 13.6, 29, 32, iron, 0.9); A.box(13, 28, -18, 14, 30, -15, IRON[1]);
          A.box(12, 22, 31, 15, 37, 33, (x, y, z) => (H(x, y, z) < 0.3 ? HOT : EMBER)).box(8, 28, 31, 19, 31, 33, (x, y, z) => (H(x, y, z) < 0.3 ? HOT : EMBER));
          for (const dx of [-1.8, 0, 1.8]) A.line(13.6 + dx, 31, 6.4, 13.6 + dx, 27, 7, 0x1e181c, 0.7);
        } else for (const dx of [-2, 0, 2]) A.line(-13.6 + dx, 27, 6, -13.6 + dx * 1.6, 20, 8, (x, y) => (y < 22 ? BONE : 0x2c2428), 0.6);
      }
      for (const [id, s] of [['legL', -1], ['legR', 1]]) {
        const G = M.part(id, 'torso', [s * 3.4, 32, 0]);
        tube(G, [[s * 3.4, 32, 0, 3.4], [s * 3.8, 17, 1.4, 2.7], [s * 3.8, 5, 0, 2.8]], iron);
        G.ell(s * 3.8, 17, 3, 2.8, 2.4, 2, IRON[1]); G.box(s * 3.8 - 2.6, 0, -3, s * 3.8 + 2.6, 3, 6, iron); G.line(s * 3.8, 2, 6, s * 3.8, 1, 9, IRON[1], 1);
      }
    } },
  };
};

// Hellsing the Revenant (#429), after the picture the owner gave of him: a tall pale man in a wide black hat and round
// red shades, straight silver-white hair to the small of his back, a high collar lined in red, a cape to the elbow with a
// silver cross on it, a long coat split to walk in and lined in crimson, buckles on everything. Quarter-block costume
// grids on the articulated folk pivots (render/tailor.js), as the redesigned story figures are.
//
// What he fights with is whatever is in his hand (o.weapon …, game/entities.js), his own four with models of their own
// (render/hellsing_arms.js). The skirts of the coat hang in four, and swing with the legs inside them (R.flaps,
// render/models.js). Eclipse Form (render/eclipse.js): R.eclipse, the parts of him that change.
import { Group, Mesh, MeshBasicMaterial } from '../../vendor/three/three.module.min.js';
import { tailor, rightHanded, combed, brow } from './tailor.js';
import { oval, strand } from './voxelShapes.js';

const { abs, round: r, sin, cos, sqrt } = Math, sides = [-1, 1];
const skin = 0xf0ddd6, shade = 0xd9bfb8, hair = 0xd6d8e0, lit = 0xf4f5fa, deep = 0xa9acba,
  coat = 0x1d1a20, fold = 0x2b2730, dark = 0x131116, red = 0x8c1019, crimson = 0xb8161f, wine = 0x5a0a12, blood = 0xd01a26,
  silver = 0xc2c8d2, bright = 0xf0f3f8, steel = 0x838a96, leather = 0x33241f, hide = 0x4a342c, boot = 0x19161a, sole = 0x0d0b0e, cloth = 0x232027;
const noise = (x, y, z) => ((Math.imul((x * 73856093) ^ (y * 19349663) ^ (z * 83492791), 0x45d9f3b) >>> 16) & 255) / 255;
function band(g, c, y, h, w, d = w) {
  for (let x = -w; x <= w; x++) { const z = r(d * sqrt(1 - (x / (w + .5)) ** 2)); g.box(x, y, -z, x, y + h - 1, z, c); }
}
const buckle = (g, x, y, z, w = 3, h = 2) => { g.box(x - w, y - h, z, x + w, y + h, z, silver).box(x - w + 1, y - h + 1, z, x + w - 1, y + h - 1, z, leather).box(x, y - h, z + 1, x, y + h, z + 1, bright); };
// the cross he wears everywhere: flared arms, a red stone where they meet
function cross(g, x, y, z, up, down, side, dz = 1, gem = blood) {
  g.box(x, y - down, z, x, y + up, z, silver).box(x - side, y, z, x + side, y, z, silver);
  for (const [a, b] of [[0, up], [0, -down], [side, 0], [-side, 0]]) { const v = !b; for (const e of [-1, 1]) g.set(x + a + (v ? 0 : e), y + b + (v ? e : 0), z, silver); g.set(x + a, y + b, z + dz, bright); }
  if (up > 4) for (const e of [-1, 1]) g.box(x + e, y - down + 4, z, x + e, y + up - 2, z, steel).box(x - side + 2, y + e, z, x + side - 2, y + e, z, steel).set(x + e * 2, y + e * 2, z, silver).set(x + e * 2, y - e * 2, z, silver);
  g.set(x, y, z + dz, gem); if (up > 4) g.box(x - 1, y - 1, z + dz, x + 1, y + 1, z + dz, gem).set(x, y, z + dz * 2, 0xff6a70);
}

// The looks on his face (#485, moods.js): the mouth from the top row down, a cell to a letter ('-' skin, 'd' the dark line,
// 'w' teeth, 'f' a fang, 'r' the inside, 't' tongue), and the brows: how high they stand and how far their inner ends come down
const TINT = { d: 0x4a1a20, w: 0xf3efec, g: 0xb9aeb0, f: 0xffffff, r: 0x5e1620, t: 0xb0444e };
const LOOKS = {
  smirk: { at: 4, m: ['------dd', 'dddddd--', '-f---f--'], up: 0, in: 0 },
  grin: { at: 5, m: ['d-------d', 'dwgwgwgwd', '-dfdwdfd-', '---ddd---'], up: 0, in: 1 },
  focus: { at: 3, m: ['-ddddddd-'], up: -1, in: 2, glint: true },
  grit: { at: 4, m: ['-ddddddd-', 'dwgwgwgwd', 'dfdddddfd', '-ddddddd-'], up: -1, in: 2 },
  shout: { at: 5, m: ['-ddddddd-', 'dfwgwgwfd', 'dfrrrrrfd', '-drttrrd-', '--ddddd--'], up: 0, in: 2, glint: true },
  shock: { at: 4, m: ['--ddd--', '-drrrd-', '-drtrd-', '--ddd--'], up: 2, in: -1, slip: 1, wide: true },
  hurt: { at: 4, m: ['----dddd-', 'dddwgwgwd', '-dfdddfd-'], up: -1, in: -1, slip: 2, shut: true },
  talk: { at: 4, m: ['-ddddd-', 'dfwgwfd', '-drrrd-', '--ddd--'], up: 0, in: 0 },
  snarl: { at: 4, m: ['-ddddd-', 'dfwgwfd', '-drrrd-', '--ddd--'], up: -1, in: 2 },
  wild: { at: 5, m: ['d-------d', 'dfwgwgwfd', 'dfrrrrrfd', '-drtttrd-', '--ddddd--'], up: 1, in: 1, glint: true },
};
function face(g, look = null) {
  oval(g, skin, 0, 12, 3, 10, 12, 10);
  // Rounded cheek line tapering into a shorter chin.
  const jaw = [4, 6, 7, 8, 9, 9, 10, 10, 11, 11, 11, 11];
  for (let y = 0; y < 21; y++) brow(g, skin, y, jaw[y] ?? 10);
  for (const s of sides) {
    oval(g, skin, s * 10.4, 10, 1, 2, 3, 2);
    oval(g, skin, s * 7, 7, 10, 4, 4, 3);
    // the eye behind the glass: crimson, narrow
    if (look?.shut) g.box(s * 3, 11, 13, s * 7, 11, 13, 0x3a3440).box(s * 3, 10, 13, s * 7, 10, 13, shade);
    else if (look?.wide) g.box(s * 3, 9, 13, s * 7, 13, 13, 0xfaf0ee).box(s * 5 - 1, 10, 13, s * 5 + 1, 12, 13, blood).set(s * 5, 11, 13, 0x2a060a).box(s * 3, 14, 13, s * 7, 14, 13, 0x3a3440);
    else g.box(s * 3, 10, 13, s * 7, 11, 13, 0xf4e8e6).box(s * 5 - 1, 10, 13, s * 5 + 1, 11, 13, blood).box(s * 3, 12, 13, s * 7, 12, 13, 0x3a3440);
    const u = look?.up || 0, n = look?.in || 0;
    strand(g, 0x8a8c9a, [s * 2, 14 + u - n, 13], [s * 5, 15 + u - n * .4, 13], [s * 8, 14 + u, 13]);
  }
  g.box(0, 6, 13, 0, 11, 14, skin).box(-1, 6, 13, 1, 7, 14, skin).set(0, 6, 15, skin).set(-1, 5, 13, shade).set(1, 5, 13, shade);
  // Neutral mouth with two small fang tips.
  if (look) { look.m.forEach((row, j) => [...row].forEach((k, i) => { if (TINT[k]) { const x = i - (row.length >> 1), y = look.at - j; g.box(x, y, 12, x, y, 13, TINT[k]); } })); return; }
  g.box(-3, 3, 13, 3, 3, 13, 0x7a3a3e).box(-1, 1, 13, 1, 1, 13, shade).set(-2, 2, 13, 0xffffff).set(2, 2, 13, 0xffffff);
}
function shades(g, glint = false) {
  // round glasses, dark red, in a thin silver wire
  for (const s of sides) for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) { const d = Math.hypot(x, y); if (d <= 3.3) g.set(s * 5 + x, 10 + y, 16, glint && x + y > -3 ? (x + y > 3 || x - y > 3 ? 0xff9a9a : 0xfff0ec) : y === 1 && (x === -1 || x === -2) || x === -1 && y === 2 ? 0xd8505a : y < -1 ? 0x8e121c : 0x5c0912); else if (d <= 4.5) g.set(s * 5 + x, 10 + y, 16, y > 2 ? bright : steel); }
  g.box(-1, 11, 16, 1, 11, 17, bright);
  for (const s of sides) strand(g, silver, [s * 9, 11, 16], [s * 12, 11, 8], [s * 12, 11, 0]);
}
// Eclipse strips away the brim and lenses: a slit of white heat under a hard brow, and what burns in it trailing off
// at the outer corner.
function burn(g) {
  for (const s of sides) {
    for (const [x, y] of [[2, 11], [3, 12], [4, 12], [5, 13], [6, 13], [7, 13], [8, 14], [9, 14]]) g.set(s * x, y, 15, dark).set(s * x, y + 1, 15, dark);
    for (let x = 2; x <= 9; x++) { const y = 9 + r(x * .28); g.box(s * x, y - 1, 15, s * x, y + 1, 15, blood); if (x > 2 && x < 9) g.set(s * x, y, 16, x === 5 || x === 6 ? 0xfff4bb : 0xff9a4a); }
    for (const [x, y, z] of [[10, 12, 15], [10, 13, 15], [11, 13, 14], [12, 14, 14], [12, 15, 13]]) g.set(s * x, y, z, x < 12 ? blood : crimson);
  }
}
// the top of the same head, with no hat on it: the fringe he always has, and the rest torn up off the crown and blown back
function crest(g) {
  tresses(g);
  for (const k of [...g.m.keys()]) if (((k >> 8) & 255) - 128 <= 20) g.m.delete(k);
  for (let i = -5; i <= 5; i++) for (let k = 0; k < 4; k++) {
    // (the front ones stand highest; the last lie back over what streams out below them)
    const x = i * 2.1 + (k & 1), y = 26 - abs(i) * .9 - k * 1.6, z = 6 - k * 5.4, w = 3.4 * sin(i * 2.3 + k * 1.9), up = [13, 10, 5, 0][k] + 3.4 * sin(i * 1.7 + k * 2.6) - abs(i) * .8, L = [15, 20, 26, 32][k];
    strand(g, (i + k) % 3 === 0 ? lit : (i + k) % 2 ? hair : deep, [x, y, z, 2.6], [x * 1.18, y + up * .55, z - L * .25, 2.2], [x * 1.35 + w * .4, y + up * .95, z - L * .6, 1.5], [x * 1.55 + w, y + up * .9 - k, z - L, 0]);
  }
}
// one tongue of it: from (x, y, z) out along a curve, black at the edge, red inside, hot at the root. As thick as two
// cells and the same from behind
function tongue(g, s, x, y, z, a, len, wide, bend, ph) {
  for (let n = 0; n <= len * 2; n++) {
    const t = n / (len * 2), b = a + bend * t + .22 * sin(t * 7 + ph), W = wide * (1 - t) ** .8 * (1 + .3 * sin(t * 13 + ph * 2)) + .3;
    for (let w = -W; w <= W; w += .5) {
      const q = abs(w + W * .15) / W, c = q > .66 && W > 1.4 ? dark : q > .3 || t > .55 ? (q > .5 ? wine : t > .7 ? 0xff3a20 : blood) : t < .3 ? 0xff7a34 : 0xf0301e;
      const X = r(s * (x + cos(b) * w)), Y = r(y - sin(b) * w), Z = r(z - t * 9);
      g.set(X, Y, Z, c).set(X, Y, Z - 1, c);
    }
    x += sin(b) * .5; y += cos(b) * .5;
  }
}
// the fire that goes up off his shoulders and the ends of the cape
function embers(g) {
  // [where it leaves the cloth, the way it goes (0 is up, a quarter turn is out), how long, how wide, how it bends, its own wave]
  for (const s of sides) for (const [x, y, z, a, len, wide, bend, ph] of [
    [17, 38, -11, 1.25, 38, 5.2, -1.5, 0], [21, 27, -14, 1.75, 44, 5.4, -1.9, 2.2], [20, 13, -16, 2.0, 40, 4.8, -1.9, 4], [26, 36, -14, .9, 20, 2.8, -1.1, 3], [33, 22, -17, 1.5, 22, 2.8, -1.7, 5]])
    tongue(g, s, x, y, z - (s > 0 ? 1 : 0), a, len + (s > 0 ? 3 : 0), wide, bend, ph + s);
}
function tresses(g) {
  // full, straight and heavy, from under the hat: a fringe either side of the parting, two curtains to the chest
  oval(g, hair, 0, 15, -2, 12.4, 13, 12.6);
  for (let i = -7; i <= 7; i++) {
    // (parted in the middle: each lock leaves the glass clear and falls outside it)
    const s = i < 0 ? -1 : 1, x = i * 1.5, out = 9.4 + abs(i) * .5, end = abs(i) < 2 ? 15.6 : 9 - abs(i) * 1.6 - (i & 1);
    strand(g, i % 3 === 0 ? lit : i % 2 ? hair : deep, [x * .5, 27, 4, 2], [x * .8 + s * .6, 22, 12, 2], [abs(i) < 2 ? x + s * 2 : s * (4 + abs(i)), 17.6, 14, 1.2], [abs(i) < 2 ? x + s * 4 : s * out, abs(i) < 2 ? end : 14, 14, .8], [abs(i) < 2 ? x + s * 5 : s * (out + .6), end, 13.6, 0]);
  }
  for (const s of sides) for (let i = 0; i < 4; i++) {
    const c = i % 3 === 0 ? lit : i % 3 === 1 ? hair : deep, z = 12 - i * 2.2;
    strand(g, c, [s * 8, 25, z * .8, 2], [s * 12.6, 17, z, 2], [s * 13.6, 6, z + .6, 1.9], [s * (13.4 + (i & 1)), -8, z + 1.4, 1.6], [s * (12.6 + i * .4), -19 - (i * 5) % 7, z + 2, 0]);
  }
  combed(strand, g, (i) => i % 3 ? hair : i % 2 ? deep : lit, 1.7, 4.58, .16, () => -2, .4);
}
// with the hat on: nothing of it comes up through the brim, and what falls inside the collar ends there (it came out
// through the back of it); the two curtains before go down over it
function locks(g) {
  tresses(g);
  for (const k of [...g.m.keys()]) { const y = ((k >> 8) & 255) - 128, z = (k & 255) - 128; if (y > 20 || y < 3 && z < 4) g.m.delete(k); }
}
const mane = (g) => { // what falls down behind, inside the collar, so the cross on his back is never covered
  for (let i = -8; i <= 8; i++) {
    const x = i * 1.35, c = i % 3 === 0 ? lit : i % 2 ? hair : deep;
    strand(g, c, [x, 16, -13, 2], [x, 7, -12.6, 2], [x * .9, 2, -10, 1.4]);
  }
};
const flying = (g) => { // the same hair, with something under it that burns
  for (let i = -8; i <= 8; i++) for (let k = 0; k < 2; k++) {
    const x = i * 1.5, c = (i + k) % 3 === 0 ? lit : (i + k) % 2 ? hair : deep, w = 6 * sin(i * 1.7 + k * 2), L = 1 + .25 * sin(i * 2.3 + k);
    strand(g, c, [x, 10 - k * 6, -13, 2.2], [x * 1.3, 6 - k * 8, -20 - k * 2, 2], [x * 1.7 + w * .4, 9 - k * 9 + w * .5, -30 * L, 1.8], [x * 2.1 + w, 3 - k * 9 + w, -40 * L, 1.3], [x * 2.4 + w * 1.6, 8 - k * 8 + w * 1.4, -51 * L, 0]);
  }
};
function hat(g) {
  // a brim as wide as his shoulders, dipping before and behind, red beneath
  for (let x = -31; x <= 31; x++) for (let z = -31; z <= 31; z++) {
    const d = Math.hypot(x, z * 1.03); if (d > 30.4) continue;
    const y = 21 + r(abs(x) * .055 * (d / 30) - (abs(z) / 30) ** 2 * 2.6);
    if (d > 11) g.set(x, y, z, d > 28.8 ? wine : wine + (noise(x, 1, z) < .2 ? 0x0a0202 : 0));
    g.set(x, y + 1, z, d > 28.8 ? fold : noise(x, 2, z) < .16 ? fold : coat);
  }
  // the crown, a little pinched, and its band
  for (let y = 22; y <= 37; y++) { const k = (y - 22) / 15, w = 13.6 - k * 1.9, d = 13.8 - k * 1.6; for (let x = -14; x <= 14; x++) for (let z = -14; z <= 14; z++) { const q = Math.hypot(x / w, z / d); if (q > 1) continue; if (y > 35 && Math.hypot(x / (w * .5), z / (d * .72)) < 1) continue; if (q < .8 && y < 34) continue; g.set(x, y, z, y < 28 ? (y === 23 || y === 27 ? wine : (x + z + 40) % 9 === 0 ? wine : red) : noise(x, y, z) < .14 ? fold : coat); } }
  cross(g, 5, 28, 14, 6, 6, 5); // on the band, over his left eye
}

function chest(g, low = false) { // (low: the collar turned down before his mouth, for when his face is what is looked at)
  // black shirt and a vest strapped down the front
  for (let y = 0; y < 41; y++) { const w = 13 + r(2.4 * sin(y * .1 - 1.2)); band(g, y % 9 === 0 ? dark : cloth, y, 1, w, y >= 20 ? 10 : 9); }
  band(g, 0x1a171c, 36, 11, 6);
  for (const y of [5, 11, 17, 23]) { g.box(-9, y, 10, 9, y + 2, 11, leather); buckle(g, 0, y + 1, 12, 2, 2); for (const x of [-7, 7]) g.set(x, y + 1, 12, steel); }
  g.box(0, 2, 11, 0, 30, 11, 0x3a343e);
  // the cravat, two tails of it and a knot with a stone
  for (const s of sides) strand(g, s > 0 ? crimson : red, [s * 1, 37, 11, 2.4], [s * 2.6, 31, 13, 2.4], [s * 3.2, 25, 13, 1.8], [s * (2.2 + s * .6), 18, 13, 0]);
  strand(g, blood, [0, 36, 13, 1.4], [0, 28, 14, 1.4], [1, 20, 14, 0]); oval(g, crimson, 0, 37, 11, 4, 3, 3); oval(g, silver, 0, 36, 14, 2, 2, 1); g.set(0, 36, 16, blood);
  // the coat over it, open down the front: its two edges in red, silver studs, a belt across the chest
  for (let y = 0; y < 42; y++) {
    const w = 16 + r(2.6 * sin(y * .1 - 1.2)), open = y > 30 ? 10 - r((y - 30) * .4) : 8 + r((30 - y) * .06);
    for (let x = -w; x <= w; x++) { const z = r(13 * sqrt(1 - (x / (w + .5)) ** 2)); g.box(x, y, -z, x, y, -Math.max(0, z - 2), noise(x, y >> 1, 1) < .12 ? fold : coat); if (abs(x) >= open) g.box(x, y, Math.max(0, z - 2), x, y, z, abs(x) === open ? crimson : abs(x) === open + 1 ? red : noise(x, y >> 1, 2) < .12 ? fold : coat); }
  }
  for (const s of sides) for (const y of [6, 14, 22]) g.box(s * 11, y, 13, s * 12, y + 1, 13, silver);
  strand(g, leather, [-14, 33, 11, 1.6], [-4, 20, 14, 1.6], [8, 6, 14, 1.6]); buckle(g, -7, 24, 15, 2, 2);
  cross(g, 11, 30, 14, 4, 6, 3);
  // A fastened funnel collar, higher behind the ears than across the mouth.
  for (let y=35;y<=55;y++) {
    const k=(y-35)/20, X=16+k*9, Z=14+k*10;
    for (let a=0;a<2*Math.PI;a+=.02) {
      const rise=55-r(low?16*Math.max(0,cos(a))**.75:6*Math.max(0,cos(a)));
      if(y>rise)continue;
      for (const n of [2,1,0,-.5]) {
        const x=r(sin(a)*(X-n)), z=r(cos(a)*(Z-n)-1);
        const seam=cos(a)>0 && abs(x)<=2;
        g.set(x,y,z,n>0?red:y===rise?crimson:y===rise-1?wine:seam?fold:coat);
      }
    }
  }
  for(const y of [39,46])oval(g,silver,0,y,r(14+(y-35)*.5),1);
}

function cape(g) {
  // over the shoulders to the elbow; the cross on the back of it
  for (let y = 43; y >= 9; y--) {
    const k = (43 - y) / 34, w = 13 + r(9.5 * Math.min(1, k * 2.1)) + r(k * 1.6);
    for (let x = -w; x <= w; x++) {
      const hem = 11 + 2.4 * sin(x * .42) + (abs(x) % 9 < 2 ? 2 : 0); if (y < hem) continue;
      const z = -r(14 + k * 3.6 - (x / w) ** 2 * (9 - k * 3) + .8 * sin(x * .62));
      g.box(x, y, z, x, y, z + 1, y < hem + 1.4 ? crimson : (x + 60) % 11 === 0 ? dark : noise(x, y >> 2, 3) < .1 ? fold : coat).set(x, y, z + 2, wine);
    }
  }
  for (let y = 44; y >= 38; y--) for (const s of sides) for (let x = 8; x <= 21; x++) { const top = 44 - ((x - 8) / 13) ** 2 * 6; if (y > top) continue; for (let z = -11; z <= 10; z++) if ((z / 11.5) ** 2 + ((x - 8) / 16) ** 2 < 1) g.set(s * x, y, z, noise(x, y, z) < .1 ? fold : coat); }
  for (const s of sides) { // its two fronts, turned back a finger's width in red
    for (let y = 40; y >= 20; y--) { const k = (40 - y) / 20; for (let x = 9 + r(k * 2); x <= 18 + r(k * 3); x++) { const z = r(13.4 + k * 1.2 - ((x - 9) / 12) ** 2 * 6); g.box(s * x, y, z, s * x, y, z + 1, y < 21 + (x % 4 === 0 ? 1 : 0) || x === 9 + r(k * 2) ? crimson : noise(x, y, 5) < .1 ? fold : coat); } }
    buckle(g, s * 12, 37, 15, 2, 1);
  }
  g.box(0, 0, 0, 0, 0, 0, null);
  const z = -18; for (let i = 0; i < 1; i++) { cross(g, 0, 30, z - 1, 9, 14, 8, -1); for (const s of sides) g.set(s * 8, 31, z - 1, bright).set(s * 8, 29, z - 1, bright); }
}
function waist(g) {
  band(g, leather, -5, 6, 16, 13); band(g, hide, -4, 1, 16, 13); band(g, hide, -1, 1, 16, 13);
  buckle(g, 0, -2, 14, 4, 3); g.set(0, -2, 16, blood);
  for (const x of [-11, -8, 8, 11]) g.set(x, -2, 13, steel);
  strand(g, leather, [-15, -3, 6, 1.5], [-6, -9, 13, 1.5], [6, -11, 13, 1.5], [16, -6, 5, 1.5]); buckle(g, 4, -10, 15, 2, 2);
  band(g, dark, -11, 7, 12, 10);
  // on his right the blood in its glass, on his left the pouches, and a knife behind
  for (let i = 0; i < 3; i++) { const x = -(12 + i * 2.6), z = 11 - i * 3.4; g.box(r(x) - 1, -17, r(z), r(x) + 1, -6, r(z) + 1, 0x7c0c16).box(r(x), -15, r(z) + 2, r(x), -8, r(z) + 2, 0xff5a5e).box(r(x) - 1, -5, r(z), r(x) + 1, -4, r(z) + 1, silver).box(r(x) - 1, -11, r(z), r(x) + 1, -11, r(z) + 2, leather); }
  for (const [x, z] of [[14, 8], [17, 1]]) g.box(x - 2, -13, z - 2, x + 3, -5, z + 3, hide).box(x - 2, -8, z - 2, x + 3, -7, z + 4, leather).set(x + 1, -8, z + 4, silver);
  strand(g, dark, [15, -6, -8, 2], [18, -20, -11, 1.4]); strand(g, wine, [15, -1, -7, 1.3], [14, 5, -6, 1.3]); g.box(12, -2, -8, 18, -1, -6, silver);
}
// one of the four skirts of the coat, hung from the waist: s the side, back or front. Crimson within; a small silver
// cross low down; the hem cut into points
function skirt(g, s, back) {
  for (let i = 0; i <= 52; i++) {
    const k = i / 52, y = -i, a0 = back ? 1.5 : .42 + k * .1, a1 = back ? 3.06 - k * .04 : 1.62, R = 15.5 + k * 9.5, D = 13 + k * (back ? 9 : 6.5);
    const n = 44; for (let j = 0; j <= n; j++) {
      const a = a0 + (a1 - a0) * j / n, x = sin(a) * R * s, z = cos(a) * D, q = j / n;
      const hem = 49 + 3 * sin(q * 12.5 + (back ? 1 : 0)) + (back ? 0 : -3 * (1 - q)); if (i > hem) continue;
      const edge = i > hem - 1.6 || j < 2 && !back || back && j > n - 2, nx = sin(a) * s, nz = cos(a), wave = 1.1 * sin(a * 9 + s) * k;
      const X = x + nx * wave, Z = z + nz * wave;
      g.set(r(X), y, r(Z), edge ? crimson : (j % 11 === 0) ? dark : noise(j, i >> 2, back ? 7 : 8) < .1 ? fold : coat).set(r(X - nx), y, r(Z - nz), edge ? crimson : coat).set(r(X - nx * 2), y, r(Z - nz * 2), j % 9 === 0 ? wine : red);
    }
  }
  const a = back ? 2.55 : .72, R = 24, D = back ? 20.6 : 18.4, x = r(sin(a) * R * s), z = r(cos(a) * D) + (back ? -2 : 2);
  g.box(x, -45, z, x, -36, z, silver).box(x - 2, -39, z, x + 2, -39, z, silver).set(x, -39, z + (back ? -1 : 1), blood);
}
function arm(g, s) {
  band(g, coat, -30, 32, 7);
  // the shoulder of the cape goes with the arm
  for (let y = 5; y >= -17; y--) { const k = (5 - y) / 22, w = 9.4 + k * 2.4; for (let a = 0; a < 6.283; a += .045) { const hem = -15.5 + 1.8 * sin(a * 5); if (y < hem) continue; const x = sin(a) * w, z = cos(a) * w; if (x * s < -5) continue; g.set(r(x), y, r(z), y < hem + 1.4 ? crimson : (r(a * 10)) % 9 === 0 ? dark : noise(r(a * 9), y >> 1, 4) < .12 ? fold : coat).set(r(x * .88), y, r(z * .88), wine); } }
  oval(g, coat, 0, 2, 0, 9, 5, 9);
  // a red cuff turned back, a bracer buckled three times over it, a black glove with his cross on the back of the hand
  for (let y = -21; y >= -27; y--) band(g, y > -23 ? crimson : red, y, 1, 9 - r((-21 - y) * .15)); band(g, fold, -26, 3, 9);
  band(g, leather, -38, 12, 7); for (const y of [-29, -33, -37]) { band(g, hide, y, 2, 8); buckle(g, s * 1, y + 1, 8, 2, 1); }
  g.box(s * 7, -36, -2, s * 8, -28, 2, steel).box(s * 9, -34, 0, s * 9, -30, 0, silver);
  oval(g, 0x1b181d, 0, -41, 1, 5.4, 5, 4.4); for (let i = -3; i <= 3; i += 2) strand(g, 0x242028, [i, -42, 3, 1.2], [i, -46, 2, 1]);
  const x = s * 6; g.box(x, -45, 1, x, -38, 1, silver).box(x, -41, -1, x, -41, 3, silver).set(x + s, -41, 1, blood);
}
function leg(g, s) {
  band(g, 0x1c191f, -27, 28, 6); g.box(s * 6, -24, 0, s * 6, 0, 0, dark);
  if (s < 0) { band(g, leather, -14, 3, 7); buckle(g, 0, -13, 8, 2, 1); g.box(-9, -19, -3, -7, -8, 3, hide).box(-10, -10, -2, -8, -6, 1, wine); } else { band(g, leather, -10, 2, 7); g.set(3, -9, 7, silver); }
  // boots to the knee, buckled below it and at the ankle
  band(g, boot, -47, 25, 6); band(g, fold, -23, 3, 8);
  for (const y of [-27, -32]) { band(g, leather, y, 3, 7); buckle(g, 0, y + 1, 8, 2, 1); g.set(s * 7, y + 1, 2, steel); }
  band(g, leather, -43, 3, 7); buckle(g, s * 2, -42, 8, 2, 1);
  for (let y = -40; y < -34; y++) g.set(0, y, 6, steel);
  g.box(-5, -48, -5, 5, -43, 7, boot); oval(g, boot, 0, -46, 7, 5, 3.4, 6); g.box(-4, -44, 9, 4, -44, 11, fold); g.box(-5, -50, -6, 5, -49, 13, sole).box(-5, -48, -6, 5, -46, -5, sole);
}

export function hellsing(root, spec, o, Grid, cached, cell, held) {
  const scale = 1.09, u = root.userData, R = u.rig;
  R.body.scale.setScalar(scale); R.scale = scale;
  const own = (joint, key, draw, mat = u.mat) => { const m = new Mesh(cached('hellsing:' + key, () => { const g = new Grid(); draw(g); return g.geometry(-.5, 0, -.5, cell, true); }), mat); joint.add(m); return m; };
  const part = tailor(R, (joint, key, draw) => own(joint, key, draw), 'brain', cell);
  for (const j of [R.head, R.torso, R.hips, R.armL, R.armR, R.legL, R.legR]) for (const m of [...j.children]) if (m.isMesh) j.remove(m);
  const plain = part(R.head, 'face', (g) => face(g)), looks = {}; const glasses = part(R.head, 'shades', (g) => shades(g)); part(R.head, 'locks', locks); R.hat = part(R.head, 'hat', hat); R.hat.userData.at = [R.hat.position.y, R.hat.position.z];
  const down = part(R.head, 'mane', mane), up = part(R.head, 'flying', flying);
  const fire = new MeshBasicMaterial({ vertexColors: true }), eyes = part(R.head, 'burn', burn); eyes.material = fire;
  const buttoned = part(R.torso, 'chest', (g) => chest(g)); part(R.torso, 'cape', cape); part(R.hips, 'waist', waist);
  // the coat's skirts, each on a hinge at the belt
  R.flaps = [];
  for (const s of sides) for (const back of [false, true]) {
    const hinge = new Group(); hinge.position.set(0, -.03, back ? -.06 : .05); R.hips.add(hinge);
    const m = own(hinge, `skirt${s}${back}`, (g) => skirt(g, s, back)); m.scale.set(.66, .98, .76); m.position.z = -hinge.position.z;
    R.flaps.push({ g: hinge, s, back });
  }
  for (const s of sides) { part(s < 0 ? R.armL : R.armR, 'arm' + s, (g) => arm(g, s)); part(s < 0 ? R.legL : R.legR, 'leg' + s, (g) => leg(g, s)); }
  rightHanded(R);
  // the pendant's own light, and what is in his hands
  const kind = o.weapon || 'none';
  if (kind !== 'none' && kind !== 'fist') {
    const w = held(kind, o.metal, o.sig, u.mat); R.rHand.add(w); R.rWeapon = w;
    if (o.pair) { const l = held(kind, o.metal, o.sig, u.mat); l.userData.wfx = 'off'; R.lHand.add(l); R.twin = true; } else if (o.offWeapon) { const l = held(o.offWeapon, o.offMetal, o.offSig, u.mat); l.userData.wfx = 'off'; R.lHand.add(l); R.twin = true; }
  }
  R.head.scale.setScalar(.93); R.low = true; // (a man's head on a tall man; his guns rest muzzle down, clear of the brim)
  const flames = part(R.torso, 'embers', embers); flames.material = fire; flames.userData.sy0 = flames.scale.y;
  R.eclipse = { calm: [down, glasses, R.hat], wild: [up, eyes, part(R.head, 'crest', crest), flames], stream: [up, flames], flames, on: false };
  for (const m of R.eclipse.stream) m.userData.rx0 = m.rotation.x;
  for (const m of R.eclipse.wild) m.visible = false;
  // the same face with another look on it, and the light on his glasses
  let bright = null, turned = null;
  R.mood = (name) => { // (null: as he always is)
    if (name) turned ||= part(R.torso, 'chest:low', (g) => chest(g, true));
    if (turned) { turned.visible = !!name; buttoned.visible = !name; }
    const L = LOOKS[name]; if (L) looks[name] ||= part(R.head, 'face:' + name, (g) => face(g, L));
    for (const k in looks) looks[k].visible = k === name;
    plain.visible = !L;
    if (L?.glint) { bright ||= part(R.head, 'shades:lit', (g) => shades(g, true)); }
    if (bright) { bright.visible = !!L?.glint && !R.eclipse.on; glasses.visible = !bright.visible && !R.eclipse.on; }
    glasses.position.y = L?.slip ? -.045 : 0; glasses.rotation.z = L?.slip === 2 ? .09 : 0; // (down his nose, when something gets to him)
  };
  u.farMats = [...(u.farMats || []), fire];
  u.weapon = kind; u.metal = o.metal || 'none'; u.spec = { ...spec, weapon: kind, metal: o.metal, sig: o.sig, fx: o.fx, fxTier: o.fxTier, ...(o.pair ? { offWeapon: kind, offSig: o.sig, offFx: o.fx, offFxTier: o.fxTier } : {}) };
  u.height = 136 * cell * scale;
  return root;
}

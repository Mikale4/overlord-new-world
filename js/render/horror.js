// The Dark Young of the Katze Plains, the things Ainz's great spell calls up out of the dead: a tree of black,
// wet rope-like tentacles twisted into a trunk, standing on four goat legs with cloven hooves and shaggy fetlocks,
// with lipped mouths full of teeth opening in the trunk and dripping green, and a crown of tentacles that writhe.
// Built at the people's 2.4 cm voxels and scaled up (about 6.7 m tall). Every tentacle is a chain of joints, so it
// moves: the crown sways, the hanging arms lash when it attacks, the great mouth opens and the legs stamp.
import * as THREE from '../../../vendor/three/three.module.min.js';
import { VX } from './vox.js';
import { assemble, meshModel, cachedGeo, BEAST_OPTS } from './folk.js';

const S = 0.024, K = 1.7; // voxel size, and how much the whole thing is scaled up (to some 6.7 m, so a battle can frame it)
const H = VX.hash3, glow = VX.glow;
const BLK = 0x1e1826, BLK_D = 0x060508, BLK_L = 0x463a58, SHEEN = 0x6e5c86;
const HOOF = 0x3e342a, HOOF_L = 0x5a4a3a, SHAG = 0x2e2634;
const LIP = 0x4a1c2a, LIP_L = 0x6c2c3e, GUM = 0x7a2a38, TOOTH = 0xe4dabe, TOOTH_D = 0xb2a78e, THROAT = 0x260408;
const SUCKER = 0x6a5672, SUCKER_D = 0x4a3a52;
const DROOL = 0x8cff5a, DROOL_D = 0x52c83a;

// wet black rope: dark in the grooves between strands, a sheen here and there on the crests
// (sparing with the noise: runs of one colour merge into big faces, so the mesh stays light)
const rope = (x, y, z, k = 0) => { const h = H(x, y, z); return h < 0.025 ? SHEEN : h < 0.07 + k ? BLK_L : h > 0.96 ? BLK_D : BLK; };

// a tapering tube through points [x, y, z, r]
function tube(g, pts, col) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay, az, ar] = pts[i], [bx, by, bz, br] = pts[i + 1];
    const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) * 1.4));
    for (let j = 0; j <= n; j++) { const t = j / n, r = ar + (br - ar) * t; g.ell(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t, r, r, r, col); }
  }
}

// ------------------------------------------------------------------------------------------ the trunk
const Y0 = 46, Y1 = 128, ROPES = 9;
// the radius of the mass at height y: a bole swelling over the legs, a waist, a swell at the mouths, a narrowing crown
const radius = (y) => { const t = (y - Y0) / (Y1 - Y0); return 14.5 + 3.6 * Math.sin(t * Math.PI * 0.95 + 0.25) - t * 4.5; };
function trunk(g) {
  for (let y = Y0; y <= Y1 + 6; y++) {
    const cap = y > Y1 ? (y - Y1) / 6 : 0, Rc = radius(Math.min(y, Y1)) * (1 - cap * 0.6);
    const ctr = [];
    for (let i = 0; i < ROPES; i++) {
      // the strands twist round each other, two rates so they weave
      const a = (i / ROPES) * Math.PI * 2 + y * (i % 2 ? 0.05 : 0.036), rr = Rc * (0.6 + 0.07 * Math.sin(y * 0.19 + i * 1.3));
      ctr.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    const ropeR = Rc * 0.47, M = Math.ceil(Rc + 2);
    for (let x = -M; x <= M; x++) for (let z = -M; z <= M; z++) {
      let b = 1e9, b2 = 1e9;
      for (const [cx, cz] of ctr) { const d = Math.hypot(x - cx, z - cz); if (d < b) { b2 = b; b = d; } else if (d < b2) b2 = d; }
      const core = Math.hypot(x, z) < Rc * 0.62;
      if (b > ropeR && !core) continue;
      // a groove where two strands meet, a crest along the middle of each
      g.set(x, y, z, b2 - b < 1.3 && b > ropeR * 0.55 ? BLK_D : b < ropeR * 0.4 ? (H(x, y, z) < 0.06 ? SHEEN : BLK_L) : rope(x, y, z));
    }
  }
  // the strands' loose ends hang below the bole like roots
  for (let i = 0; i < ROPES; i++) {
    const a = (i / ROPES) * Math.PI * 2 + Y0 * (i % 2 ? 0.05 : 0.036), r0 = radius(Y0) * 0.62, len = 7 + (i * 5) % 6;
    const ox = Math.cos(a), oz = Math.sin(a);
    tube(g, [[ox * r0, Y0 + 2, oz * r0, 4.2], [ox * (r0 + 3), Y0 - len * 0.6, oz * (r0 + 3), 2.4], [ox * (r0 + 4.5), Y0 - len, oz * (r0 + 4.5), 0.6]], (x, y, z) => rope(x, y, z));
  }
}

// ------------------------------------------------------------------------------------------ mouths
// A mouth carved into the trunk facing angle `a` (0 = straight ahead): lips round a lens, teeth along both edges,
// a dark throat, green drool from the lower lip. With `jaw` the lower lip, teeth and drool go on that part instead.
function mouth(g, a, yc, w, h, jaw) {
  const nx = Math.sin(a), nz = Math.cos(a), ux = Math.cos(a), uz = -Math.sin(a);
  const surf = (s, y) => { for (let d = 40; d > -4; d -= 0.5) { const x = Math.round(s * ux + d * nx), z = Math.round(s * uz + d * nz); if (g.has(x, y, z)) return d; } return null; };
  const at = (s, d) => [Math.round(s * ux + d * nx), Math.round(s * uz + d * nz)];
  const open = (s) => h * Math.sqrt(Math.max(0, 1 - (s / w) ** 2));
  // where the surface is, measured before anything is carved or added (so the lips don't creep outward)
  const SURF = new Map();
  for (let s = -w - 2; s <= w + 2; s += 0.5) for (let y = Math.floor(yc - h - 4); y <= Math.ceil(yc + h + 3); y++) SURF.set(s + ':' + y, surf(s, y));
  for (let s = -w - 2; s <= w + 2; s += 0.5) {
    const o = open(s);
    for (let y = Math.floor(yc - h - 3); y <= Math.ceil(yc + h + 3); y++) {
      const d0 = SURF.get(s + ':' + y); if (d0 == null) continue;
      const dy = y - yc, inside = Math.abs(s) <= w && Math.abs(dy) <= o;
      if (inside) {
        // hollow it out, a throat at the back, teeth hanging from the gums at each edge
        for (let d = d0; d >= d0 - 5; d -= 0.5) { const [x, z] = at(s, d); g.del(x, y, z); }
        const [bx, bz] = at(s, d0 - 5.5); g.set(bx, y, bz, H(bx, y, bz) < 0.3 ? glow(0x5a0a10) : THROAT);
        const edge = o - Math.abs(dy), up = dy > 0;
        if (edge < 2.2) {
          const tooth = (Math.floor(s + w) % 2 === 0) || edge < 1;
          const tg = jaw && !up ? jaw : g;
          for (let d = d0 - 0.5; d >= d0 - 2; d -= 0.5) { const [x, z] = at(s, d); tg.set(x, y, z, tooth ? (edge < 1 ? GUM : d < d0 - 1.2 ? TOOTH_D : TOOTH) : GUM); }
        }
      } else if (Math.abs(s) <= w + 2 && Math.abs(dy) <= o + 2.2) {
        // the lips, thick and wet, standing a voxel proud
        const up = dy > 0, tg = jaw && !up && Math.abs(s) < w + 1 ? jaw : g;
        for (let d = d0 + 1; d >= d0 - 1; d -= 0.5) { const [x, z] = at(s, d); tg.set(x, y, z, Math.abs(dy) <= o + 1 ? LIP_L : LIP); }
      }
    }
  }
  // green drool from the lower lip
  const dg = jaw || g;
  for (let k = 0; k < Math.round(w / 2.5); k++) {
    const s = Math.round((-w * 0.7 + (k + 0.5) * (w * 1.4) / Math.round(w / 2.5) + (H(k, yc, a * 10) - 0.5) * 2) * 2) / 2, y0 = Math.floor(yc - open(s) - 2.5);
    const d0 = SURF.get(s + ':' + (y0 + 1)) ?? 0, len = 3 + Math.floor(H(k, 3, yc) * 7);
    for (let i = 0; i < len; i++) { const [x, z] = at(s, d0 + 1 + i * 0.12); dg.set(x, y0 - i, z, glow(i > len - 2 ? DROOL : DROOL_D)); }
  }
}

// ------------------------------------------------------------------------------------------ legs
// A goat's leg: a heavy thigh, the hock bending back, a long cannon, a shaggy fetlock and a cloven hoof.
function goatLeg(M, id, sx, sz) {
  const hx = sx * 10, hz = sz * 7, kx = sx * 14, kz = hz - 1, fx = sx * 15;
  const U = M.part('leg' + id, 'torso', [hx, 52, hz]);
  tube(U, [[hx, 54, hz, 7.6], [sx * 13, 39, hz + 4, 5.6], [kx, 26, kz, 3.7]], (x, y, z) => ((x * 7 + z * 13 + y) % 6 === 0 ? BLK_D : rope(x, y, z, -0.04)));
  const D = M.part('shin' + id, 'leg' + id, [kx, 26, kz]);
  tube(D, [[kx, 26, kz, 3.4], [fx, 9, kz + 3, 2.4], [fx, 6, kz + 3.6, 2.9]], (x, y, z) => ((x * 5 + z * 11) % 7 === 0 ? BLK_D : rope(x, y, z, -0.04)));
  // shag round the fetlock, strands of it hanging over the hoof
  for (let q = 0; q < 28; q++) {
    const ang = (q / 28) * Math.PI * 2, r = 3.4, x = Math.round(fx + Math.cos(ang) * r), z = Math.round(kz + 3.6 + Math.sin(ang) * r), len = 2 + Math.floor(H(q, 5, sx + sz * 3 + 9) * 3);
    for (let y = 7; y >= 7 - len; y--) D.set(x, y, z, y === 7 - len ? BLK_D : SHAG);
  }
  // the hoof, split down the front
  const cz = kz + 4;
  D.disc(fx, cz, 3.4, 0, 3, (x, y, z) => (y === 3 ? HOOF_L : H(x, y, z) < 0.15 ? HOOF_L : HOOF));
  for (let y = 0; y <= 3; y++) { D.del(fx, y, Math.round(cz + 3.4)); D.del(fx, y, Math.round(cz + 2.4)); }
}

// ------------------------------------------------------------------------------------------ tentacles
// A chain of `L.length` jointed segments from `base`, each heading out at angle `th` around the trunk and
// pitched by `el` (degrees); suckers dot the underside. Returns the joint names, root first.
function tentacle(M, name, parent, base, th, el, L, r0, r1, bend = 0) {
  const names = [], n = L.length;
  let p = base.slice(), par = parent, th2 = th;
  for (let k = 0; k < n; k++) {
    const e = (el[k] * Math.PI) / 180, dx = Math.cos(th2) * Math.cos(e), dy = Math.sin(e), dz = Math.sin(th2) * Math.cos(e);
    const q = [p[0] + dx * L[k], p[1] + dy * L[k], p[2] + dz * L[k]];
    const ra = r0 + (r1 - r0) * (k / n), rb = r0 + (r1 - r0) * ((k + 1) / n);
    const nm = name + k, G = M.part(nm, par, p.map((v) => Math.round(v * 2) / 2));
    tube(G, [[...p, ra], [...q, rb]], (x, y, z) => rope(x, y, z));
    // suckers on the underside: pale rings with a dark centre
    G.paint((x, y, z) => !G.has(x, y - 1, z) && H(x, y, z) < 0.3, (x, y, z) => (H(x, y + 7, z) < 0.4 ? SUCKER_D : SUCKER));
    names.push(nm); par = nm; p = q; th2 += bend;
  }
  // the tip curls
  return names;
}

// ------------------------------------------------------------------------------------------ building
function horrorData() {
  return cachedGeo('h:dark_young' + (BEAST_OPTS.merge ? ':m' : ''), () => {
    const M = new VX.Model(S);
    const T = M.part('torso', null, [0, 52, 0]);
    trunk(T);
    // the great mouth in front, its lower half a jaw that opens; three smaller ones round the trunk
    const J = M.part('jaw', 'torso', [0, 90, 6]);
    mouth(T, 0, 90, 9, 5, J);
    mouth(T, 2.3, 108, 6, 3.4);
    mouth(T, -2.1, 74, 6, 3.4);
    mouth(T, Math.PI, 98, 7, 4);
    goatLeg(M, 'FL', 1, 1); goatLeg(M, 'FR', -1, 1); goatLeg(M, 'BL', 1, -1); goatLeg(M, 'BR', -1, -1);
    // the crown: a joint the tentacles grow from, so the whole crown can turn toward a foe
    M.part('crown', 'torso', [0, Y1, 0]);
    const chains = [];
    for (let i = 0; i < 9; i++) {
      const th = (i / 9) * Math.PI * 2 + 0.3, up = (i % 2) * 10;
      const base = [Math.cos(th) * 7, Y1 + 1 + (i % 3) * 2, Math.sin(th) * 7];
      chains.push(tentacle(M, 'c' + i + '_', 'crown', base, th, [72 + up, 46 + up, 16 + up, -18, -46], [13, 12, 11, 10, 8], 5, 0.6, 0.12 * ((i % 2) * 2 - 1)));
    }
    // arms: two hang from the shoulders of the trunk in front, two lower behind; these lash
    const arms = [];
    for (const [phi, y, rr] of [[0.95, 104, 12], [-0.95, 104, 12], [Math.PI - 0.8, 86, 15], [-Math.PI + 0.8, 86, 15]]) {
      const th = Math.atan2(Math.cos(phi), Math.sin(phi));
      arms.push(tentacle(M, 'a' + arms.length + '_', 'torso', [Math.sin(phi) * rr, y, Math.cos(phi) * rr], th, [-8, -34, -58, -74, -82], [12, 12, 11, 10, 9], 4.4, 0.6));
    }
    let top = 0, half = 0;
    for (const name of M.order) M.parts[name].grid.each((x, y) => { if (y > top) top = y; if (name === 'torso' && Math.abs(x) > half) half = Math.abs(x); });
    return { ...meshModel(M), chains, arms, top: top + 1, half: half + 1 };
  });
}

// o: { scale } → { body, rig, height, shadow }
export function buildHorror(o, mat) {
  const d = horrorData();
  const { root, joints } = assemble(d, mat);
  const k = K * (o.scale || 1);
  const body = new THREE.Group(); body.add(root); body.scale.setScalar(k);
  const LEGS = ['FL', 'FR', 'BL', 'BR'];
  const rig = {
    kind: 'horror', body, torso: joints.torso, head: joints.crown, jaw: joints.jaw,
    legs: LEGS.map((id) => joints['leg' + id]), shins: LEGS.map((id) => joints['shin' + id]),
    crown: d.chains.map((c) => c.map((n) => joints[n])), arms: d.arms.map((c) => c.map((n) => joints[n])),
    lieY: d.half * S * k,
  };
  return { body, rig, height: d.top * S * k, shadow: d.half * 1.5 * S * k };
}

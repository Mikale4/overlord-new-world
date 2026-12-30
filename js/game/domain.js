// Domains (#367). The owner, of Wonderland: "i wanted it to be like a domain expansion, literally we are teleported to
// her wonderland and fight there. there should be a cinematic cutscene and everything."
//
// When Trap Trick opens Wonderland (rpg/trickery.js 'wonder') the fight leaves the world for her own Wonder Garden:
// the garden of her own game (assets/tt/garden, drawn by tt/land.js TTStage), grown until its fence stands clear of the
// field, so that everything in it is the wrong size. The field itself is a chessboard: a square to each cell, as high
// as the ground there was, so high ground is still high ground; what blocked the way is a hedge now, a toadstool or
// a standing card here and there. Nothing of the rules changes: this only draws.
//
// How: the battle view places everything through wpos(x, z); while a domain stands, wpos adds `lift`, and the garden
// is built LIFT metres above the world, past where the world can be seen from. The world's own chunks, clouds and rain
// are not drawn (renderer.away), and its light and sky are the garden's twilight (renderer.scenery).
//
//   preload(battle)     when a fight starts with someone who can open one: her garden's files, fetched ahead
//   open(uid)           the way in: a heart closes over the screen, the world is gone, the garden is shown, then her
//   close(text)         the way out: the heart closes again, and you are back where you stood
//   enter()             straight in, with no scene (a co-op fight taken up part way through)
//   end()               the fight is over: all of it put away
import { THREE } from '../render/renderer.js';
import { VX } from '../render/vox.js';
import { loadPlace, TTStage } from '../tt/land.js';
import { cardMesh } from '../render/ttprops.js';
import { TRAPTRICK } from '../render/traptrick.js';
import { playAction } from '../render/models.js';

export const LIFT = 1500;                 // metres above the world
const COURT = 9.6;                        // the garden's courtyard, clear of its fence (tt/garden.js BOUND 10)
const PALE = 0xd9d2e6, DARK = 0x4a3c74, SIDE = 0x2c2448, GOLD = 0xc99a3a;
const H = VX.hash3;

// What the board is, from the battle's grid (pure: tests/domain.test.mjs): a column to each cell, a hedge where the
// way is blocked beside open ground, nothing where it is blocked all round.
export function boardOf(G) {
  const at = (x, z) => (x < 0 || z < 0 || x >= G.w || z >= G.h ? null : z * G.w + x);
  const top = (i) => (G.floor ? G.floor[i] : G.height[i]);
  let low = Infinity, high = -Infinity;
  for (let i = 0; i < G.w * G.h; i++) if (!G.blocked[i]) { low = Math.min(low, top(i)); high = Math.max(high, top(i)); }
  if (low === Infinity) low = high = top(0) || 0;
  const cells = [], hedges = [];
  for (let z = 0; z < G.h; z++) for (let x = 0; x < G.w; x++) {
    const i = at(x, z);
    if (!G.blocked[i]) { cells.push({ x, z, y: top(i), dark: (x + z) % 2 === 1 }); continue; }
    // as high as the open ground beside it
    let y = -Infinity;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const j = at(x + dx, z + dz); if (j != null && !G.blocked[j]) y = Math.max(y, top(j)); }
    if (y === -Infinity) continue;
    const r = H(x, z, 77);
    hedges.push({ x, z, y, kind: r < 0.12 ? 'toad' : r < 0.2 ? 'card' : 'hedge' });
  }
  return { low, high, cells, hedges };
}
// How much her garden is grown so the whole field stands inside its fence, and never less than this.
export const gardenScale = (G) => Math.max(1.7, (Math.hypot(G.w, G.h) / 2 + 1.2) / COURT);

// ------------------------------------------------------------------------------------------ pieces of the board
function hedgeGeo() {
  const g = new VX.Grid(); g.jit = 0.03;
  g.box(-7, 0, -7, 7, 13, 7, (x, y, z) => {
    if (Math.abs(x) < 6 && Math.abs(z) < 6 && y < 12) return -1;
    if ((Math.abs(x) === 7 && Math.abs(z) === 7) || (y === 13 && (Math.abs(x) === 7 || Math.abs(z) === 7))) return -1;
    const n = H(Math.floor(x / 3) + 9, Math.floor(y / 3), Math.floor(z / 3) + 9), f = H(x + 20, y, z + 20);
    if (y === 13 && n < 0.35) return -1;
    if (f > 0.975) return 0xd42a45; if (f > 0.962) return 0xf5f1fb;
    return n < 0.35 ? 0x2b5a35 : n < 0.7 ? 0x347042 : 0x44874a;
  });
  return VX.meshGrid(g, 1 / 15, { ao: true }).lit;
}
// a suit laid into some of the squares
function suitTexture(suit) {
  const N = 32, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), F = TRAPTRICK.SUIT[suit]; // (the true suits of her own cards)
  x.fillStyle = suit === 'heart' || suit === 'diamond' ? '#d42a45' : '#1d1b26';
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (F(((i + 0.5) / N - 0.5) * 2.2, -((j + 0.5) / N - 0.5) * 2.2)) x.fillRect(i, j, 1, 1);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// the garden's twilight, over whatever hour and weather it is in the world (renderer.js updateEnv calls it last)
const TOP = new THREE.Color(0.07, 0.05, 0.2), HOR = new THREE.Color(0.62, 0.32, 0.55), FOG = new THREE.Color(0.36, 0.24, 0.44);
const SUN = new THREE.Color(1.0, 0.8, 0.82), AMB = new THREE.Color(0.62, 0.52, 0.72), DIR = new THREE.Vector3(0.35, 0.72, 0.6).normalize();
function twilight(r) {
  r.U.uSunDir.value.copy(DIR); r.U.uSunCol.value.copy(SUN); r.U.uAmb.value.copy(AMB); r.U.uFogCol.value.copy(FOG); r.U.uHaze.value.copy(FOG);
  r.skyU.uTop.value.copy(TOP); r.skyU.uHor.value.copy(HOR); r.skyU.uSunCol.value.setRGB(0.3, 0.2, 0.3); r.skyU.uNight.value = 0.9; r.skyU.uMist.value = 0;
  r.scene.fog.color.copy(FOG); r.scene.fog.near = 70; r.scene.fog.far = 420;
  r.sun.position.copy(DIR).multiplyScalar(60); r.sun.color.copy(SUN);
  r.hemi.color.copy(AMB).multiplyScalar(1.4); r.hemi.groundColor.copy(AMB).multiplyScalar(0.6);
  r.clouds.visible = false; r.rain.visible = false;
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const ease = (k) => k * k * (3 - 2 * k);

export class WonderDomain {
  constructor(view) { this.v = view; this.on = false; this.stage = null; this.board = null; this.iris = null; this.hid = new Set(); }
  full() { return (this.v.g.settings?.domainFx || 'Full') === 'Full'; }
  preload(b) { if (this.full() && b.units.some((u) => u.abilities?.includes('wonderland'))) this.load(); }
  load() { return (this.loading ||= loadPlace('garden').then((p) => (this.place = p)).catch(() => { this.loading = null; return null; })); }

  // ---------------------------------------------------------------- the heart over the screen
  // k 0: nothing of it to be seen; 1: closed, all dark. Drawn as one path: the screen with a heart cut out of it.
  heart(k) {
    if (!this.iris) {
      const d = this.iris = document.createElement('div'); d.className = 'bt-heart';
      d.innerHTML = '<svg viewBox="-50 -50 100 100" preserveAspectRatio="xMidYMid slice"><path fill-rule="evenodd"/><path class="rim"/></svg>';
      this.v.root.appendChild(d);
    }
    const [hole, rim] = this.iris.querySelectorAll('path'), s = Math.max(0.0001, (1 - k) * 4.2);
    this.iris.style.display = k <= 0 ? 'none' : 'block';
    const path = heartPath(s);
    hole.setAttribute('d', `M-200 -200H200V200H-200Z${path}`);
    rim.setAttribute('d', path); rim.style.strokeWidth = Math.min(2.4, s * 2);
  }
  async sweep(from, to, sec) {
    const t0 = performance.now();
    if (this.v.skip) { this.heart(to); return; }
    for (;;) {
      const k = Math.min(1, (performance.now() - t0) / (sec * 1000));
      this.heart(from + (to - from) * ease(k));
      if (k >= 1 || !this.v.b) return;
      await new Promise((r) => requestAnimationFrame(r));
    }
  }

  // ---------------------------------------------------------------- the way in
  async open(uid) {
    const v = this.v, b = v.b;
    if (!b || this.on || !this.full() || v.skip) return false;
    const got = this.place || await Promise.race([this.load(), wait(6000)]);
    if (!got || v.b !== b || v.skip) return false;
    const m = v.models.get(uid), cine = v.cine, show = cine.on(), sc = cine.sc();
    // she bows, and her cards go up all round her until they hide everything
    if (m) {
      playAction(m, 'cheer', 1.1); v.sfx('summon', {}, m);
      const t = openSide(v, m, 2.7, 0.5);
      if (show) cine.scene({ hard: false, dur: 1.2, fov: 40, eye: (k) => around(m, 2.7 - k * 0.5, t + 0.25 + k * 0.5, 0.95), look: () => v.chest(m) }, uid);
      this.cards(m, 1.6 * sc);
    }
    await v.wait(0.95 * sc);
    await this.sweep(0, 1, 0.42);
    if (v.b !== b) { this.heart(0); return false; }
    this.enter();
    // her garden: up from among the roses, the Heart Castle and the moon beyond, and down onto the board
    const c = v.wpos(Math.floor(b.grid.w / 2), Math.floor(b.grid.h / 2)), s = this.scale, R = Math.hypot(b.grid.w, b.grid.h) / 2;
    if (show) {
      const e0 = new THREE.Vector3(c.x - 5, this.floor + 2.2, c.z + R + 4.5), e1 = new THREE.Vector3(c.x + 3, c.y + R * 0.8 + 3, c.z + R + 7);
      const l0 = new THREE.Vector3(c.x + 9, this.floor + 22 * s, c.z - 78 * s), l1 = c.clone();
      cine.scene({ hard: true, dur: 2.7, fov: 58, eye: (k) => e0.clone().lerp(e1, ease(k)), look: (k) => l0.clone().lerp(l1, ease(Math.max(0, (k - 0.35) / 0.65))) }, uid);
    }
    await wait(60); // (a frame or two: her pieces unpacked under the dark)
    v.banner('Wonderland', `${v.unit(uid)?.name || 'Trap Trick'}'s own world`, 'title');
    await this.sweep(1, 0, 0.7);
    await v.wait((show ? 2.1 : 0.3) * sc);
    if (v.b !== b) return true;
    if (show && m) {
      playAction(m, 'wave', 1);
      const t = openSide(v, m, 2.5, -0.2);
      cine.scene({ hard: true, dur: 1, fov: 38, eye: (k) => around(m, 2.5 - k * 0.3, t - 0.45 + k * 0.35, 1.15), look: () => v.chest(m).setY(m.position.y + (m.userData.height || 1.7) * 0.72) }, uid);
      await v.wait(1 * sc);
      cine.cut();
    }
    return true;
  }
  // ---------------------------------------------------------------- the way out
  async close() {
    const v = this.v, b = v.b;
    if (!this.on) return false;
    if (v.skip) { this.leave(); return true; }
    const c = v.wpos(Math.floor(b.grid.w / 2), Math.floor(b.grid.h / 2)), show = v.cine.on(), sc = v.cine.sc(), R = Math.hypot(b.grid.w, b.grid.h) / 2;
    v.sfx('vanish', {}, c);
    if (show) v.cine.scene({ hard: false, dur: 1.4, fov: 60, eye: (k) => new THREE.Vector3(c.x, c.y + R + 2 + k * 6, c.z + R + 3 + k * 5), look: () => c }, null);
    for (let i = 0; i < 90; i++) v.vfx.p({ x: c.x + (Math.random() - 0.5) * R * 2, y: c.y + Math.random() * 3, z: c.z + (Math.random() - 0.5) * R * 2, vy: 2.5 + Math.random() * 3, g: -1, life: 1.6 * sc, size: 0.12, col: i % 3 ? 0xf2a6cf : 0xd42a45, glow: false });
    await v.wait(0.9 * sc);
    await this.sweep(0, 1, 0.38);
    if (v.b === b) this.leave();
    v.cine.cut(true);
    await this.sweep(1, 0, 0.45);
    return true;
  }
  // her cards thrown up in a turning ring that widens past the camera
  cards(m, life) {
    const v = this.v, at = m.position.clone(), n = 56, group = new THREE.Group();
    const L = [];
    for (let i = 0; i < n; i++) { const c = cardMesh(['heart', 'spade', 'diamond', 'club'][i % 4]); c.scale.setScalar(1.3); group.add(c); L.push({ c, a: (i / n) * Math.PI * 8, y: (i / n) * 2.8, sp: 3 + Math.random() * 3, r: 0.5 + Math.random() * 0.4 }); }
    v.r.scene.add(group); this.fly = group;
    v.tween(life, (k) => {
      for (const o of L) { const r = o.r + k * k * 4.5, a = o.a + k * o.sp * 2.2; o.c.position.set(at.x + Math.sin(a) * r, at.y + 0.15 + o.y * Math.min(1, k * 3) + k * 1.2, at.z + Math.cos(a) * r); o.c.rotation.set(k * o.sp * 3, a, k * o.sp * 2); }
    }).then(() => this.clearCards(group));
  }
  clearCards(g = this.fly) { if (!g) return; this.v.r.scene.remove(g); if (this.fly === g) this.fly = null; } // (their shapes are shared: kept)

  // ---------------------------------------------------------------- there and back, at once
  enter() {
    const v = this.v, b = v.b;
    if (this.on || !b || !this.place) return false;
    const G = b.grid, B = boardOf(G), s = this.scale = gardenScale(G), scene = v.r.scene;
    this.on = true; this.B = B; this.floor = B.low - 0.55 + LIFT;
    const cx = G.ox + G.w / 2, cz = G.oz + G.h / 2;
    // her garden without what would stand on the board: its circle, the roses and paths under it. (fine: her floating
    // cards and the Heart Castle are drawn finer than their distance asks for, tt/land.js: the scene looks right at them)
    const under = (x, z, r = 0) => Math.abs(x * s) < G.w / 2 + 0.6 + r && Math.abs(z * s) < G.h / 2 + 0.6 + r;
    const P = this.place;
    const place = { ...P, pieces: P.pieces.filter((p) => !under(p.p[0], p.p[2], 0.5)).map((p) => (/^float/.test(p.name || '') ? { ...p, fine: 0 } : p.p[2] === -78 ? { ...p, fine: 1 } : p)), inst: P.inst.map((it) => ({ ...it, list: it.list.filter((e) => !under(e[0], e[1])) })) };
    this.stage = new TTStage(place, scene, { offset: [cx, this.floor, cz] });
    this.stage.root.scale.setScalar(s);
    this.buildBoard(B, G, P);
    this.shift(LIFT);
    v.r.away = true; v.r.scenery = twilight;
    this.step(0, true);
    return true;
  }
  leave() {
    if (!this.on) return;
    this.on = false;
    this.shift(-LIFT);
    this.dispose();
  }
  // everything the battle view has already placed, moved with it
  shift(d) {
    const v = this.v;
    v.lift = d > 0 ? d : 0;
    v.shot = null;
    for (const m of v.models.values()) { m.position.y += d; if (m.userData.ring) m.userData.ring.position.y += d; }
    if (v.tiles) v.tiles.position.y = v.lift;
    if (v.grid) { v.grid.position.y = v.lift; v.grid.visible = !v.lift; }
    v.camCenter.y += d; v.center.y += d; if (v.fcAnchor) v.fcAnchor.y += d;
    v.vfx.setGround([]); v.vfx.setDomain([]);
    v.syncGround();
  }
  buildBoard(B, G, P) {
    const g = this.board = new THREE.Group(); g.name = 'wonderland board';
    const lit = (o) => new THREE.MeshLambertMaterial(o), M = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
    const base = this.floor - 0.05, X = (c) => G.ox + c.x + 0.5, Z = (c) => G.oz + c.z + 0.5, Y = (c) => c.y + LIFT;
    this.own = [];
    const inst = (geo, mat, list, put, colour, shared) => { // (shared: the material is everyone's, not ours to let go)
      if (!list.length) return null;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((c, i) => { put(c); im.setMatrixAt(i, M); if (colour) im.setColorAt(i, col.setHex(colour(c))); });
      im.frustumCulled = false; g.add(im); this.own.push(geo); if (!shared) this.own.push(mat);
      return im;
    };
    // the squares: the column under each, and its top a little smaller, so the lines between them show
    const all = [...B.cells, ...B.hedges];
    inst(new THREE.BoxGeometry(1, 1, 1), lit({}), all, (c) => { const h = Y(c) - 0.05 - base; M.makeScale(1, h, 1); M.setPosition(X(c), base + h / 2, Z(c)); }, () => SIDE);
    inst(new THREE.BoxGeometry(0.965, 0.06, 0.965), lit({}), B.cells, (c) => { M.makeTranslation(X(c), Y(c) - 0.03, Z(c)); }, (c) => (c.dark ? DARK : PALE));
    // suits laid into some of the pale ones
    for (const [k, suit] of ['heart', 'spade', 'diamond', 'club'].entries()) {
      const geo = new THREE.PlaneGeometry(0.62, 0.62); geo.rotateX(-Math.PI / 2);
      const map = suitTexture(suit); this.own.push(map);
      inst(geo, lit({ map, transparent: true, alphaTest: 0.5 }), B.cells.filter((c) => !c.dark && H(c.x, c.z, 5) < 0.3 && Math.floor(H(c.x, c.z, 6) * 4) === k), (c) => { M.makeTranslation(X(c), Y(c) + 0.006, Z(c)); });
    }
    // a gold edge round the lot
    const x0 = G.ox - 0.18, x1 = G.ox + G.w + 0.18, z0 = G.oz - 0.18, z1 = G.oz + G.h + 0.18, eh = B.low + LIFT - 0.12 - base;
    inst(new THREE.BoxGeometry(1, 1, 1), lit({ color: GOLD }), [[(x0 + x1) / 2, z0, x1 - x0 + 0.36, 0.36], [(x0 + x1) / 2, z1, x1 - x0 + 0.36, 0.36], [x0, (z0 + z1) / 2, 0.36, z1 - z0], [x1, (z0 + z1) / 2, 0.36, z1 - z0]],
      ([x, z, w, d]) => { M.makeScale(w, eh, d); M.setPosition(x, base + eh / 2, z); });
    // the hedges, and what stands in place of some: her toadstools and her standing cards, by the garden's own pieces
    const kindAt = (x, z) => P.pieces.find((p) => Math.abs(p.p[0] - x) < 0.3 && Math.abs(p.p[2] - z) < 0.3 && p.p[1] === 0)?.k;
    const toad = P.pieces.find((p) => Math.abs(p.p[0] - P.data.colliders[6].x) < 0.05 && Math.abs(p.p[2] - P.data.colliders[6].z) < 0.05)?.k, card = kindAt(11.5, 15.5);
    const spin = (c) => q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.floor(H(c.x, c.z, 9) * 4) * Math.PI / 2);
    const put = (k) => (c) => M.compose(new THREE.Vector3(X(c), Y(c) - 0.02, Z(c)), spin(c), new THREE.Vector3(k, k, k));
    const own = { hedge: [], toad: [], card: [] };
    for (const c of B.hedges) own[c.kind === 'toad' && toad == null ? 'hedge' : c.kind === 'card' && card == null ? 'hedge' : c.kind].push(c);
    inst(hedgeGeo(), VX.grainMat(), own.hedge, put(1), null, true);
    for (const [kind, k] of [['toad', toad], ['card', card]]) {
      if (k == null || !own[kind].length) continue;
      const Q = this.stage.geo(k, Math.min(1, P.kinds[k].lods.length - 1));
      for (const [part, mat] of [['lit', VX.grainMat()], ['glow', VX.glowMat()]]) if (Q[part]) {
        const geo = Q[part].clone(); geo.computeBoundingBox();
        const bb = geo.boundingBox, w = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z), k2 = Math.min(1.5, (kind === 'toad' ? 1.15 : 1.0) / Math.max(0.3, w));
        inst(geo, mat, own[kind], put(k2), null, true);
      }
    }
    this.v.r.scene.add(g);
  }
  // is there something of the board at p (scene coordinates)? For where a shot's camera may stand (battlecine.js).
  solid(p) {
    const G = this.v.b.grid, x = Math.floor(p.x - G.ox), z = Math.floor(p.z - G.oz), y = p.y - LIFT;
    if (p.y < this.floor + 0.1) return true;
    if (x < 0 || z < 0 || x >= G.w || z >= G.h) return false;
    const i = z * G.w + x;
    if (!G.blocked[i]) return y < (G.floor ? G.floor[i] : G.height[i]) + 0.15;
    const c = (this.B ||= boardOf(G)).hedges.find((h) => h.x === x && h.z === z);
    return !!c && y < c.y + 1.1;
  }
  // ---------------------------------------------------------------- each frame (battleview update, after its camera)
  step(dt, force) {
    if (!this.on || !this.stage) return;
    const v = this.v, S = this.stage, cam = v.r.camera.position, R = S.root.position, s = this.scale, N = S.named;
    this.t = (this.t || 0) + dt;
    // (the stage works out its distances from where the camera would be were it not grown)
    S.update({ x: R.x + (cam.x - R.x) / s, y: R.y + (cam.y - R.y) / s, z: R.z + (cam.z - R.z) / s }, dt);
    for (let i = 0; N['float_' + i]; i++) { const f = N['float_' + i]; f.userData.y0 ??= f.position.y; f.position.y = f.userData.y0 + Math.sin(this.t * 0.6 + i * 1.7) * 0.45; f.rotation.y += dt * (i % 2 ? 0.15 : -0.12); }
    // what stands between the camera and the field is not drawn
    const c = v.center, ax = cam.x - c.x, az = cam.z - c.z, far = Math.hypot(ax, az) || 1;
    for (const pc of S.pieces) {
      if (pc.lod < 0) continue;
      const p = pc.rec.p, x = R.x + p[0] * s - c.x, z = R.z + p[2] * s - c.z, along = (x * ax + z * az) / far, off = Math.abs(x * az - z * ax) / far, r = pc.r * s;
      const line = cam.y + ((c.y - cam.y) * (far - along)) / far; // (how high the line of sight is where it stands)
      const block = along > 2 && along < far + r && off < r * 0.75 + 1.5 && R.y + p[1] * s + r > line;
      if (block) { pc.g.visible = false; this.hid.add(pc); } else if (this.hid.delete(pc)) pc.g.visible = true;
    }
    // petals coming down
    if (!force && v.vfx && Math.random() < dt * 14) {
      const G = v.b.grid;
      v.vfx.p({ x: G.ox + Math.random() * G.w, y: c.y + 3 + Math.random() * 2, z: G.oz + Math.random() * G.h, vx: (Math.random() - 0.5) * 0.6, vy: -0.6 - Math.random() * 0.4, vz: (Math.random() - 0.5) * 0.6, g: 0, drag: 0.2, life: 5, size: 0.09, size1: 0.07, col: Math.random() < 0.6 ? 0xf2a6cf : Math.random() < 0.5 ? 0xd42a45 : 0xf5f1fb, glow: false });
    }
  }
  dispose() {
    const r = this.v.r;
    r.away = false; r.scenery = null;
    this.v.lift = 0;
    this.stage?.dispose(); this.stage = null; this.hid.clear();
    if (this.board) { r.scene.remove(this.board); for (const im of this.board.children) im.dispose?.(); for (const o of this.own || []) o.dispose?.(); this.board = null; this.own = null; }
  }
  end() { this.on = false; this.clearCards(); this.dispose(); this.iris?.remove(); this.iris = null; }
}
// a place round someone: r away, a turned from the way they face, h of their height up
// How far round to go from angle a so that nobody else on the board stands between the camera and them (0: nobody does).
export function openSide(v, m, r, a) {
  const y = m.rotation.y, P = m.position, others = [...v.models.values()].filter((o) => o !== m && o.visible);
  const shut = (t) => { const dx = Math.sin(y + t), dz = Math.cos(y + t); return others.some((o) => { const x = o.position.x - P.x, z = o.position.z - P.z, f = x * dx + z * dz; return f > 0.2 && f < r + 0.7 && Math.abs(x * dz - z * dx) < 0.75; }); };
  return [0, 0.5, -0.5, 0.9, -0.9, 1.3, -1.3, 1.8, -1.8].find((t) => !shut(a + t)) || 0;
}
export function around(m, r, a, h) {
  const y = m.rotation.y + a, k = Math.max(1, (m.userData.height || 1.7) / 1.7);
  return new THREE.Vector3(m.position.x + Math.sin(y) * r * k, m.position.y + h * k, m.position.z + Math.cos(y) * r * k);
}
// a heart about the middle, s times its size of a hundred
function heartPath(s) {
  const f = (n, mid) => ((n - mid) * s).toFixed(2);
  return `M${f(50, 50)} ${f(88, 45)}C${f(20, 50)} ${f(62, 45)} ${f(6, 50)} ${f(46, 45)} ${f(6, 50)} ${f(28, 45)}C${f(6, 50)} ${f(14, 45)} ${f(17, 50)} ${f(5, 45)} ${f(29, 50)} ${f(5, 45)}C${f(38, 50)} ${f(5, 45)} ${f(46, 50)} ${f(10, 45)} ${f(50, 50)} ${f(18, 45)}`
    + `C${f(54, 50)} ${f(10, 45)} ${f(62, 50)} ${f(5, 45)} ${f(71, 50)} ${f(5, 45)}C${f(83, 50)} ${f(5, 45)} ${f(94, 50)} ${f(14, 45)} ${f(94, 50)} ${f(28, 45)}C${f(94, 50)} ${f(46, 45)} ${f(80, 50)} ${f(62, 45)} ${f(50, 50)} ${f(88, 45)}Z`;
}

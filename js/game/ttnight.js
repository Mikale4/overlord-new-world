// Trap Trick by night (this game's own; she is the owner's character, from her own game). By day nobody sees her. At
// night (sim/traptrick.js: from eight to five) she is somewhere high or empty in whichever nation she has picked for the
// night: walking a roof's ridge, pacing the top of a city wall or sitting on its edge with her legs over the drop,
// standing about in a dark empty building, on the Academy's roofs or on a desk in one of its empty classrooms in
// Thistlewick. She has no little round of a day's errands like Frieren's: only her perch, and up and down it.
//
// Look at her (turn the camera until she is on the screen, with nothing in the way) and she knows. Every time: the
// camera goes to her, she notices she is being watched, tips her hat, goes in a whirl of her own cards, the cards fly to
// you, and she arrives beside you in a puff of them. Then she is on the ground and you can talk to her as to anyone.
// She stays down until you leave her far behind, two hours go by, or the night ends; then she is off to another perch.
//
// Where she perches is worked out from what is there: a building's highest run of roof (its ridge), the walkway on top
// of a wall (E-Rantel's three walls, and the other cities' walls by their own shapes), a building with nobody in it at
// night (a warehouse, a smithy, a shop, an empty house), and in Thistlewick, places measured on her own town's and
// Academy's roofs and desks. Nothing here is saved: her nights follow from the world's seed (sim/traptrick.js).
import { THREE } from '../render/renderer.js';
import { TT_ID, ttHauntNow, nightOf } from '../sim/traptrick.js';
import { hourOf, HOUR } from '../sim/time.js';
import { hashStr, RNG } from '../core/math.js';
import { REGIONS } from '../data/regions.js';
import { BLOCKS, B } from '../data/blocks.js';
import { ER, ellSD } from '../world/structures.js';
import { wallSD as capSD, CAP } from '../world/reestize.js';
import { wallSD as arwSD, ARW } from '../world/arwintar.js';
import { wallSD as holySD, HOLY } from '../world/holycity.js';
import { wallSD as cncSD, COUNCIL } from '../world/councilcity.js';
import { Cutscene } from './cutscene.js';
import { framing } from './tttricks.js';
import { ttPlay, ttSit, ttFace } from '../render/ttacts.js';
import { ttFx } from '../render/ttprops.js';
import { warpShape, WARP_OUT, WARP_IN } from '../render/warp.js';

const TAU = Math.PI * 2;
const wrap = (a) => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
const LEAF = new Set([B.LEAVES, B.PINE_LEAVES, B.BIRCH_LEAVES].filter((b) => b != null));
// how far off she can be seen and know it, how long you must look, and how far you may go before she leaves you
export const WATCH_RANGE = 48, WATCH_HOLD = 0.5, LEAVE_RANGE = 40, GROUND_HOURS = 2;
// buildings with nobody in them at night
const EMPTY_KINDS = new Set(['empty', 'warehouse', 'smithy', 'shop', 'shopfront', 'apothecary', 'stable']);

/* --------------------------------------------------------------------------------- Thistlewick's places -- */
// In her own metres (game/ttland.js local), measured on her town's and Academy's roofs (a ray down onto each roof's
// meshes): [x0, z0, x1, z1, y] a ridge from end to end, at the height of its top.
const TT_RIDGES = {
  academy: [[-19, -13, -5, -13, 18.1], [5, -13, 19, -13, 18.1], [-33.5, 15, -33.5, 27, 14.21], [33.75, 15, 33.75, 27, 14.02]],
  town: [[-11.5, -14.5, -3.5, -14.5, 13.73], [4.5, -14, 11.5, -14, 13.25], [-2.5, -14, 3.5, -14, 10.37], [-16.5, -10, -16.5, -6.5, 13.73],
    [16, -9.5, 16, -3.5, 10.37], [16, 3.5, 16, 9.5, 10.37], [20.5, -6.5, 27.5, -6.5, 9.79], [20.5, 6.5, 27.5, 6.5, 9.79],
    [-11.5, 14.5, -3.5, 14.5, 10.75], [3.5, 14.5, 11.5, 14.5, 13.82], [-7, 19.5, -7, 28, 10.37], [7, 19.5, 7, 28, 10.37],
    [-20.5, -15, -12.5, -15, 8.74], [12.5, -14.5, 19.5, -14.5, 10.22], [20.5, -14.5, 27.5, -14.5, 13.2]],
};
// the Academy's classrooms with desks in them, and the height of each storey's floor; a desk's top is 0.74 above it
const TT_CLASSES = ['1A', '2A', '3A'], TT_FLOORS = [0.048, 3.648, 7.248], DESK_TOP = 0.74;

export class TTNight {
  constructor(g) {
    this.g = g;
    this.cache = new WeakMap(); // world.plan -> Map(key -> resolved perch, or 'bad')
    this.ttCache = new Map();
    this.hop = 0; // perches given up tonight (after each time she came down to you)
    this.gnd = null; // she is on the ground beside you: { x, y, z, t, region, tg }
    this.seen = 0; this.cool = 0;
    this.goneFrom = null;
  }

  /* ----------------------------------------------------------------------------- where she is tonight -- */
  // her target for entities.js (npcTarget): null (not here, or by day), a perch, or the ground beside you
  // (a different game loaded: nothing of the last one's night carries over)
  fresh() { if (this.S !== this.g.S) { this.S = this.g.S; this.gnd = null; this.hop = 0; this.seen = 0; this.cool = 0; } }
  target(n) {
    this.fresh();
    const g = this.g, S = g.S, e = g.entities.npc.get(TT_ID);
    if (e?.ttScene || (e?.talking && this.gnd)) return e.tgt;
    const haunt = ttHauntNow(S, n), region = g.city?.region || null;
    const here = haunt && (haunt.startsWith('tt_') || REGIONS[haunt] ? haunt === region : !g.city);
    if (!here) {
      // gone at dawn (or wherever she went): in a puff of cards, if you were near enough to see it
      if (e && !e.sceneHidden && e.model.visible && this.near(e, 40)) { this.puff(e.body.pos, 12); this.g.warpLight?.(true, new THREE.Vector3(e.body.pos.x, e.body.pos.y, e.body.pos.z), e.model.userData.height || 1.9, 'cards'); }
      this.gnd = null;
      return null;
    }
    if (this.gnd && this.gnd.region === region) return this.gnd.tg;
    this.gnd = null;
    return this.perch(haunt, n);
  }
  near(e, r) { const P = this.g.player.body.pos; return Math.hypot(e.body.pos.x - P.x, e.body.pos.z - P.z) < r; }
  puff(p, n = 12) { ttFx.cardPuff(this.g.r.scene, new THREE.Vector3(p.x, p.y + 1, p.z), n); }

  // her perch tonight in this haunt: picked by the world's seed, the night, before or after midnight, and how many
  // she has given up; one that does not work out (no such roof, a tree in the way) passes to the next
  perch(haunt) {
    const S = this.g.S, list = this.candidates(haunt);
    if (!list.length) return null;
    const night = nightOf(S.t), half = hourOf(S.t) < 12 ? 1 : 0;
    const rng = new RNG(hashStr(`ttperch:${S.created ?? 0}:${night}:${half}:${this.hop}`));
    const kinds = [...new Set(list.map((c) => c.kind))];
    const order = [];
    // a kind first (walls and roofs more than rooms), then one of that kind, then the rest in turn
    const wOf = { wall: 4, roof: 4, ridge: 5, room: 2, desk: 3 };
    let tot = kinds.reduce((a, k) => a + (wOf[k] || 1), 0), r = rng.next() * tot, first = kinds[0];
    for (const k of kinds) if ((r -= wOf[k] || 1) < 0) { first = k; break; }
    const ofKind = (k) => list.filter((c) => c.kind === k);
    const a = ofKind(first), i0 = rng.int(0, a.length - 1);
    for (let i = 0; i < a.length; i++) order.push(a[(i0 + i) % a.length]);
    for (const k of kinds) if (k !== first) order.push(...ofKind(k));
    for (const c of order.slice(0, 24)) {
      const p = this.resolve(c);
      if (p === 'bad') continue;
      if (p === 'pending') return { x: Math.floor(c.x), z: Math.floor(c.z), act: 'perch', loose: true, ttOwn: true, pending: true };
      return p.tg;
    }
    return null;
  }

  // the places she could perch in this haunt (cheap: from the map's plan, before any voxel is looked at)
  candidates(haunt) {
    const g = this.g;
    if (haunt.startsWith('tt_')) {
      const name = haunt.slice(3);
      if (g.tt?.name !== name) return [];
      if (!this.ttCache.has(name)) this.ttCache.set(name, this.ttList(name));
      return this.ttCache.get(name);
    }
    const plan = g.world.plan;
    let C = this.cache.get(plan);
    if (!C) this.cache.set(plan, C = { list: {}, res: new Map() });
    if (C.list[haunt]) return C.list[haunt];
    const out = [], foreign = !!REGIONS[haunt];
    for (const b of Object.values(plan.buildings || {})) {
      if (!b?.bbox || (!foreign && b.place !== haunt)) continue;
      const cx = (b.bbox[0] + b.bbox[3]) / 2, cz = (b.bbox[2] + b.bbox[5]) / 2;
      out.push({ kind: 'roof', key: 'roof:' + b.id, b, x: cx, z: cz });
      if (EMPTY_KINDS.has(b.kind) && b.center) out.push({ kind: 'room', key: 'room:' + b.id, b, x: b.center.x, z: b.center.z });
    }
    for (const w of this.walls(haunt)) out.push(w);
    return C.list[haunt] = out;
  }
  // the walls of a haunt, as places along them: { sd(x, z) (< 0 inside), cx, cz, a (the angle round the middle) }
  walls(haunt) {
    const out = [], add = (sd, cx, cz, n, tag) => {
      for (let k = 0; k < n; k++) {
        const a = ((k + 0.25) / n) * TAU, p = wallPoint(sd, cx, cz, a);
        if (p) out.push({ kind: 'wall', key: `wall:${tag}:${k}`, sd, cx, cz, a, x: p[0], z: p[1] });
      }
    };
    if (haunt === 'erantel') ER.walls.forEach((w, i) => add((x, z) => ellSD(x, z, w.rx, w.rz), ER.cx, ER.cz, [16, 12, 8][i], 'er' + i));
    else if (haunt === 'capital') add(capSD, CAP.cx, CAP.cz, 12, 'cap');
    else if (haunt === 'arwintar') add(arwSD, ARW.cx, ARW.cz, 12, 'arw');
    else if (haunt === 'theocracy') add(holySD, HOLY.cx, HOLY.cz, 12, 'holy');
    else if (haunt === 'argland') add(cncSD, COUNCIL.cx, COUNCIL.cz, 12, 'cnc');
    return out;
  }

  // a candidate made real against the voxels: 'pending' (its ground is not loaded yet), 'bad', or the perch
  resolve(c) {
    if (c.p) return c.p;
    const g = this.g;
    if (c.tt) return c.p = c.tt(); // (Thistlewick's are measured already)
    const C = this.cache.get(g.world.plan), hit = C?.res.get(c.key);
    if (hit) return hit;
    const w = g.world, box = c.b?.bbox || [c.x - 12, 0, c.z - 12, c.x + 12, 0, c.z + 12];
    for (const [x, z] of [[box[0], box[2]], [box[3], box[2]], [box[0], box[5]], [box[3], box[5]], [c.x, c.z]]) if (!w.hasChunk(Math.floor(x) >> 5, Math.floor(z) >> 5)) return 'pending';
    const pts = c.kind === 'roof' ? roofLine(w, c.b) : c.kind === 'room' ? roomLine(w, c.b) : wallLine(w, c);
    const p = pts ? makePerch(c.kind, pts, c.kind === 'wall' ? { cx: c.cx, cz: c.cz } : null) : 'bad';
    C?.res.set(c.key, p);
    return p;
  }

  // Thistlewick's perches, in this game's coordinates
  ttList(name) {
    const g = this.g, T = g.tt, out = [];
    const W = (x, y, z) => { const p = T.world(x, y, z); return [p.x, p.y, p.z]; };
    for (const [x0, z0, x1, z1, y] of TT_RIDGES[name] || []) {
      // a step in from each gable's end
      const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, m = Math.min(0.6, L * 0.2);
      const a = W(x0 + ux * m, y, z0 + uz * m), b = W(x1 - ux * m, y, z1 - uz * m);
      out.push({ kind: 'ridge', key: `tt:${name}:${x0},${z0}`, x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2, tt: () => makePerch('roof', [a, b]) });
    }
    if (name === 'academy') {
      const rooms = T.data?.rooms || {};
      for (const id of TT_CLASSES) {
        const r = rooms[id];
        if (!r || r.f == null) continue;
        const desks = (r.seats || []).filter((s) => s.desk);
        // a few of each room's desks: the front row's, and one at the back
        for (const s of [desks[0], desks[Math.floor(desks.length / 2)], desks[desks.length - 1]].filter(Boolean)) {
          const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw); // the pupil's way: she sits facing their chair
          const p = W(s.desk[0] - fx * 0.12, TT_FLOORS[r.f] + DESK_TOP, s.desk[1] - fz * 0.12);
          out.push({ kind: 'desk', key: `tt:desk:${id}:${s.desk[0]},${s.desk[1]}`, x: p[0], z: p[2], tt: () => makePerch('desk', [p], null, wrap(s.yaw + Math.PI)) });
        }
      }
    }
    return out;
  }

  /* ----------------------------------------------------------------------------- her on her perch -- */
  // every frame, before entities.js would move her: true when this has her (on a perch, or in the scene)
  own(e, dt) {
    const tg = e.tgt, P = tg?.perch;
    // (a hop cut short by a scene, or by her coming down: she is herself again at once)
    if (e.hop && (e.ttScene || !P)) { e.model.scale.copy(e.hop.s0); e.yaw = e.hop.yaw0; e.hop = null; }
    if (e.ttScene) return true;
    if (!P) { e.talkable = true; if (e.ppSit) { ttSit(e.model, null); e.ppSit = false; } return false; }
    e.talkable = false; e.arrived = true; e.path = null; e.needPath = false;
    const m = e.model;
    if (e.ppFor !== P) {
      // to a new perch: if you can see her, she is drawn up into her cards where she was, and out of them there
      // (render/warp.js); unseen, she is simply there
      const feet = () => new THREE.Vector3(e.body.pos.x, e.body.pos.y, e.body.pos.z), h = m.userData.height || 1.9;
      if (!e.hop && e.ppFor && !e.sceneHidden && m.visible && this.near(e, 40)) {
        e.hop = { t: 0, s0: m.scale.clone(), yaw0: e.yaw };
        this.g.warpLight?.(true, feet(), h, 'cards'); this.g.sfx?.('riffle');
        try { ttPlay(m, 'vanish'); } catch { /* (the classic body has no such act) */ }
      }
      if (e.hop && !e.hop.moved) {
        const H = e.hop, w = warpShape(Math.min(1, (H.t += dt) / WARP_OUT), true);
        m.scale.set(H.s0.x * w.sx, H.s0.y * w.sy, H.s0.z * w.sx); e.yaw = H.yaw0 + w.spin; e.state = 'idle';
        if (H.t < WARP_OUT) return true;
        m.scale.set(H.s0.x * 0.001, H.s0.y * 0.001, H.s0.z * 0.001); H.moved = true; H.t = -0.12;
      }
      const s0 = P.len * (0.25 + (hashStr(P.key || '') % 50) / 100);
      e.pp = { s: s0, goal: s0, rest: 1 + Math.random() * 3, sit: false, sk: 0, look: P.face ?? e.yaw };
      e.ppFor = P;
      const at = pointAt(P, s0); e.body.pos.x = at[0]; e.body.pos.y = at[1]; e.body.pos.z = at[2];
      if (P.kind === 'desk') { e.pp.sit = true; e.yaw = P.face; }
      if (e.hop) { e.hop.yaw0 = e.yaw; e.hop.landed = false; }
      else if (e.spawnedOnce && !e.sceneHidden && this.near(e, 40)) { this.puff(e.body.pos, 10); this.g.sfx?.('riffle'); }
      e.spawnedOnce = true;
    }
    // coming out of the light on the new perch
    if (e.hop?.moved) {
      const H = e.hop;
      H.t += dt;
      if (H.t < 0) return true;
      if (!H.landed) { H.landed = true; this.g.warpLight?.(false, new THREE.Vector3(e.body.pos.x, e.body.pos.y, e.body.pos.z), m.userData.height || 1.9, 'cards'); this.g.sfx?.('riffle'); }
      const w = warpShape(Math.min(1, H.t / WARP_IN), false);
      m.scale.set(H.s0.x * w.sx, H.s0.y * w.sy, H.s0.z * w.sx); e.yaw = H.yaw0 + w.spin;
      if (H.t >= WARP_IN) { m.scale.copy(H.s0); e.yaw = H.yaw0; e.hop = null; }
    }
    const pp = e.pp;
    if (P.kind === 'desk') { sitOn(e, 0); e.state = 'idle'; this.deskFidget(e, dt); return true; }
    if (pp.rest > 0) {
      pp.rest -= dt;
      e.state = 'idle';
      if (pp.sit) sitOn(e, 0); else if (e.ppSit) { ttSit(m, null); e.ppSit = false; }
      e.yaw = turn(e.yaw, pp.sit ? P.sitYaw : pp.look, dt * 2.5);
      // now and then, standing at rest, a flourish of her cards: a little flutter up there that catches the eye of
      // someone in the street looking about for her (#358)
      if (!pp.sit && (e.ppT = (e.ppT ?? 2 + Math.random() * 4) - dt) <= 0) {
        e.ppT = 9 + Math.random() * 6;
        try { ttPlay(m, 'cardFan'); } catch { /* (the classic body has no such act) */ }
        if (!e.sceneHidden && m.visible && this.near(e, 60)) this.puff(e.body.pos, 5);
      }
      if (pp.rest <= 0) {
        // up again, and off to another spot along it (if there is room to walk)
        pp.sit = false;
        if (P.len > 1.5) {
          let goal = pp.s;
          for (let k = 0; k < 6 && Math.abs(goal - pp.s) < Math.min(1.5, P.len * 0.4); k++) goal = Math.random() * P.len;
          pp.goal = goal;
        } else pp.rest = 4 + Math.random() * 6;
      }
    } else {
      const d = pp.goal - pp.s, step = Math.min(Math.abs(d), dt * 1.0) * Math.sign(d);
      if (e.ppSit) { ttSit(m, null); e.ppSit = false; }
      pp.s += step;
      e.state = Math.abs(d) > 0.02 ? 'walk' : 'idle';
      const dir = dirAt(P, pp.s, Math.sign(d || 1));
      if (Math.abs(d) > 0.02) e.yaw = turn(e.yaw, dir, dt * 8);
      if (Math.abs(pp.goal - pp.s) <= 0.02) {
        pp.rest = 5 + Math.random() * 8;
        // a look out over the drop, one way or the other; on a wall, often a sit on its edge with her legs over it
        pp.sit = !!P.sitOff && Math.random() < 0.45;
        const side = Math.random() < 0.5 ? 1 : -1;
        pp.look = P.face != null && Math.random() < 0.6 ? P.face : dir + side * Math.PI / 2;
      }
    }
    pp.sk += ((pp.sit ? 1 : 0) - pp.sk) * Math.min(1, dt * 3);
    const at = pointAt(P, pp.s), o = P.sitOff;
    e.body.pos.x = at[0] + (o ? o[0] * pp.sk : 0); e.body.pos.y = at[1]; e.body.pos.z = at[2] + (o ? o[1] * pp.sk : 0);
    e.body.vel.x = e.body.vel.y = e.body.vel.z = 0;
    return true;
  }
  // on a desk: her legs swinging, and now and then something to do with her hands
  deskFidget(e, dt) {
    e.ppT = (e.ppT ?? 4) - dt;
    if (e.ppT > 0) return;
    e.ppT = 8 + Math.random() * 7;
    ttPlay(e.model, ['cardFan', 'hatFix', 'lookAround'][Math.floor(Math.random() * 3)]);
  }

  // she moved herself while on the ground (a trick: game/tttricks.js): that is where she stands now
  moved(e) {
    if (!this.gnd || e?.npcId !== TT_ID) return;
    const p = e.body.pos, tg = { ...this.gnd.tg, x: Math.floor(p.x), z: Math.floor(p.z), y: p.y };
    Object.assign(this.gnd, { x: p.x, y: p.y, z: p.z, tg });
    e.tgt = tg; e.arrived = true; e.path = null;
  }

  /* ------------------------------------------------------------------------- caught looking at her -- */
  // every frame of exploring (game.js updateExplore): are you looking at her? And is it time she went back up?
  frame(dt, free) {
    this.fresh();
    const g = this.g, S = g.S, n = S?.npcs?.[TT_ID];
    this.cool = Math.max(0, this.cool - dt);
    if (!n) return;
    const e = g.entities.npc.get(TT_ID);
    if (this.gnd) {
      // back up to a perch: you went off and left her, two hours went by, or she went with you
      const P = g.player.body.pos, far = !e || Math.hypot(e.body.pos.x - P.x, e.body.pos.z - P.z) > LEAVE_RANGE;
      if (e?.talking) this.gnd.t = S.t;
      else if (n.inParty || far || S.t - this.gnd.t > GROUND_HOURS * HOUR || (g.city?.region || null) !== this.gnd.region) {
        if (e && !n.inParty && e.model.visible && this.near(e, 40)) { this.puff(e.body.pos, 12); this.g.warpLight?.(true, new THREE.Vector3(e.body.pos.x, e.body.pos.y, e.body.pos.z), e.model.userData.height || 1.9, 'cards'); }
        this.gnd = null; this.hop++; this.cool = 6;
        g.entities.syncT = 0;
      }
    }
    if (!e || !e.tgt?.perch || e.ttScene || !free || g.mode !== 'explore' || g.cine || this.cool > 0 || !e.model.visible) { this.seen = 0; return; }
    this.seen = this.watched(e) ? this.seen + dt : Math.max(0, this.seen - dt * 2);
    if (this.seen >= WATCH_HOLD) { this.seen = 0; this.drop(e); }
  }
  // is she on your screen, near enough, with nothing between the camera and her?
  watched(e) {
    const g = this.g, cam = g.r.camera, p = e.body.pos;
    const head = new THREE.Vector3(p.x, p.y + 1.45, p.z), d = cam.position.distanceTo(head);
    if (d > WATCH_RANGE) return false;
    const v = head.clone().project(cam);
    if (v.z > 1 || Math.abs(v.x) > 0.8 || Math.abs(v.y) > 0.8) return false;
    const see = (to) => this.clear(cam.position, to) && !this.behindYou(cam.position, to);
    return see(head) || see(new THREE.Vector3(p.x, p.y + 0.9, p.z));
  }
  // your own body in the way (the camera is behind you): she is hidden, not seen
  behindYou(c, to) {
    const P = this.g.player.body.pos, d = c.distanceTo(to), dir = to.clone().sub(c).divideScalar(d || 1);
    for (const hy of [0.5, 1.0, 1.5]) {
      const q = new THREE.Vector3(P.x, P.y + hy, P.z), t = q.clone().sub(c).dot(dir);
      if (t > 0 && t < d && c.clone().addScaledVector(dir, t).distanceTo(q) < 0.42) return true;
    }
    return false;
  }
  clear(a, b) {
    const g = this.g, d = a.distanceTo(b), dir = b.clone().sub(a).divideScalar(d || 1);
    if (g.tt) {
      const P = g.tt.place;
      for (let k = 0.3; k < d - 0.6; k += 0.25) { const q = g.tt.local({ x: a.x + dir.x * k, y: a.y + dir.y * k, z: a.z + dir.z * k }); if (q.y > 0.1 && P.solid(q.x, q.y, q.z)) return false; }
      return true;
    }
    return !g.world.raycast(a.x, a.y, a.z, dir.x, dir.y, dir.z, d - 0.7);
  }

  // The scene: she notices, tips her hat, goes in a whirl of cards, the cards fly to you, and she is beside you.
  drop(e) {
    const g = this.g, S = g.S, n = S.npcs[TT_ID], m = e.model, cam = g.r.camera, sc = g.r.scene;
    const P = g.player.body.pos, kind = e.tgt.perch.kind;
    const C0 = cam.position.clone(), H = new THREE.Vector3(e.body.pos.x, e.body.pos.y + 1.45, e.body.pos.z);
    const d0 = C0.distanceTo(H), D = H.clone().sub(C0).divideScalar(d0 || 1);
    const L = this.landing(), LH = new THREE.Vector3(L.x, L.y + 1.1, L.z);
    const near = C0.clone().addScaledVector(D, Math.max(0, d0 - Math.max(6, d0 * 0.45)));
    const close = H.clone().addScaledVector(D, -Math.min(2.4, d0 * 0.6)).add(new THREE.Vector3(0, 0.12, 0));
    const fly = Math.min(1.8, Math.max(0.75, 0.55 + H.distanceTo(LH) * 0.025));
    const bearing = Math.atan2(C0.x - e.body.pos.x, C0.z - e.body.pos.z);
    // the last shot: from the side of the two of you, clear of roofs and walls
    const end = framing(g, L, P), E1 = new THREE.Vector3(...end.eye), A1 = new THREE.Vector3(...end.at);
    n.caught = (n.caught || 0) + 1;
    const rng = new RNG(hashStr(`ttcaught:${S.created ?? 0}:${n.caught}`)), pick = (a) => a[rng.int(0, a.length - 1)];
    const first = n.caught === 1;
    const caught = first ? pick(['"Oh. Hello down there."', '"Nobody ever looks up."', '"You weren\'t supposed to look up."'])
      : kind === 'wall' ? pick(['"The watch walks this wall twice a night. You\'re neither of them."', '"Best view in the city. Don\'t tell the watch."', '"Caught me."'])
      : kind === 'desk' ? pick(['"Class is over. You\'re late."', '"Lights out was an hour ago."', '"Don\'t tell the Proctor."'])
      : kind === 'room' ? pick(['"Nobody\'s home. Except me, apparently."', '"I wasn\'t taking anything. I was looking."', '"Caught me."'])
      : pick(['"Caught me."', '"Took you long enough."', '"Peeking is rude, you know."', '"You again."']);
    const here = pick(first ? ['"There. Now you don\'t have to crane your neck."', '"Evening."'] : ['"Evening."', '"Looking for me?"', '"Well? You looked. Here I am."', '"Don\'t make a habit of it." She will, of course, be up there again.']);
    // the scene has her (entities.js leaves her be while e.ttScene)
    e.ttScene = true; e.state = 'idle'; e.pp && (e.pp.sit = false);
    if (e.ppSit) { ttSit(m, null); e.ppSit = false; }
    const place = () => {
      // down beside you, facing you, and you turned to her
      e.body.pos.x = L.x; e.body.pos.y = L.y; e.body.pos.z = L.z;
      e.yaw = Math.atan2(P.x - L.x, P.z - L.z);
      g.player.yaw = Math.atan2(L.x - P.x, L.z - P.z);
      e.sceneHidden = false;
    };
    const shots = [
      { name: 'caught', dur: 1.7, eye: [C0.toArray(), near.toArray()], at: [H.toArray(), H.toArray()],
        cue: () => ttPlay(m, 'notice', { lookYaw: wrap(bearing - e.yaw) }) },
      { name: 'line', eye: [close.toArray(), close.clone().addScaledVector(D, 0.25).toArray()], at: [H.clone().add(new THREE.Vector3(0, -0.08, 0)).toArray(), H.toArray()],
        cue: () => { e.yaw = bearing; ttFace(m, 'smug'); ttPlay(m, first ? 'wave' : 'hatTip'); }, who: 'Trap Trick', text: caught },
      { name: 'go', dur: 1.25, eye: [close.clone().addScaledVector(D, 0.25).toArray(), close.clone().addScaledVector(D, -0.5).toArray()], at: [H.toArray(), H.toArray()],
        cue: () => ttPlay(m, 'vanish'),
        cues: [[0.72, () => {
          const feet = new THREE.Vector3(e.body.pos.x, e.body.pos.y, e.body.pos.z);
          ttFx.cardWhirl(sc, feet, 18, 1.7);
          ttFx.cardFlight(sc, H, LH, 16, fly);
          e.sceneHidden = true;
          g.sfx?.('vanish'); g.sfx?.('riffle');
        }]] },
      { name: 'flight', dur: fly + 0.2, eye: [close.clone().addScaledVector(D, -0.5).toArray(), E1.toArray()], at: [H.toArray(), A1.toArray()] },
      { name: 'here', eye: [E1.toArray(), E1.toArray()], at: [A1.toArray(), A1.toArray()],
        cue: () => { place(); ttFx.cardPuff(sc, LH, 14); g.sfx?.('riffle'); ttPlay(m, 'appear'); }, who: 'Trap Trick', text: here },
    ];
    g.input?.clearMove?.(); g.ui.hideHUD();
    g.mode = 'cutscene';
    g.cine = new Cutscene(g, shots, {
      onEnd: () => {
        g.cine = null;
        if (g.mode === 'cutscene') g.mode = 'explore';
        g.ui.showHUD();
        if (e.sceneHidden) place();
        const region = g.city?.region || null;
        const tg = { x: Math.floor(L.x), z: Math.floor(L.z), y: L.y, act: 'idle', loose: false, ttOwn: true, gnd: true };
        this.gnd = { x: L.x, y: L.y, z: L.z, t: S.t, region, tg };
        e.tgt = tg; e.arrived = true; e.path = null; e.needPath = false; e.ppFor = null;
        e.ttScene = false; e.talkable = true; e.state = 'idle';
      },
    });
  }
  // where she lands: a step or two in front of you (beyond you, as the camera sees it), on open ground
  landing() {
    const g = this.g, P = g.player.body.pos, cam = g.r.camera.position;
    let fx = P.x - cam.x, fz = P.z - cam.z, l = Math.hypot(fx, fz);
    if (l < 0.1) { fx = Math.sin(g.player.yaw); fz = Math.cos(g.player.yaw); l = 1; }
    fx /= l; fz /= l;
    for (const r of [2.2, 1.7, 2.8]) for (const a of [0.55, -0.55, 1.0, -1.0, 0, 1.6, -1.6, 2.6, -2.6]) {
      const c = Math.cos(a), s = Math.sin(a), x = P.x + (fx * c - fz * s) * r, z = P.z + (fx * s + fz * c) * r;
      const y = this.standAt(x, z, P.y);
      if (y != null) return { x, y, z };
    }
    return { x: P.x + fx * 0.9, y: P.y, z: P.z + fz * 0.9 };
  }
  standAt(x, z, near) {
    const g = this.g;
    if (g.tt) {
      const T = g.tt, Pl = T.place, q = T.local({ x, y: near, z });
      if (!Pl.inside(q.x, q.z, 0.3)) return null;
      const gy = Pl.groundY(q.x, q.y + 0.3, q.z);
      if (Number.isNaN(gy) || Math.abs(gy - q.y) > 0.6) return null;
      const c = Pl.collide({ x: q.x, y: gy, z: q.z }, 0.3);
      if (Math.hypot(c.x - q.x, c.z - q.z) > 0.05 || Pl.solid(q.x, gy + 1, q.z)) return null;
      return gy + (near - q.y);
    }
    const w = g.world, bx = Math.floor(x), bz = Math.floor(z);
    const y = w.surfaceY(bx, bz, near, 1, 2);
    if (y == null || Math.abs(y - near) > 1.2) return null;
    const fy = Math.floor(y + 0.05);
    if (w.isSolid(bx, fy, bz) || w.isSolid(bx, fy + 1, bz)) return null;
    // and nothing between you and there
    const P = g.player.body.pos, dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz);
    if (w.raycast(P.x, P.y + 1.2, P.z, dx / d, 0, dz / d, d)) return null;
    return y;
  }
}

/* ------------------------------------------------------------------------------- perches in voxels -- */
// a perch from a line of points ([x, y, z] where her feet go), along which she walks
function makePerch(kind, pts, wall = null, face = null) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]));
  const P = { kind, pts, L, len: L[L.length - 1], face, key: kind + ':' + pts[0].map((v) => v.toFixed(1)).join(',') };
  if (wall) {
    // her legs over the city side when she sits on a wall (the outer side has the battlements)
    const m = pts[Math.floor(pts.length / 2)], ix = wall.cx - m[0], iz = wall.cz - m[2], il = Math.hypot(ix, iz) || 1;
    P.sitOff = [(ix / il) * 0.6, (iz / il) * 0.6]; P.sitYaw = Math.atan2(ix, iz); P.face = Math.atan2(-ix, -iz);
  }
  const [x, y, z] = pts[Math.floor(pts.length / 2)];
  P.tg = { x: Math.floor(x), z: Math.floor(z), y, act: 'perch', loose: false, ttOwn: true, perch: P };
  return P;
}
function pointAt(P, s) {
  const { pts, L } = P;
  if (pts.length === 1) return pts[0];
  s = Math.max(0, Math.min(P.len, s));
  let i = 1;
  while (i < pts.length - 1 && L[i] < s) i++;
  const k = (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1), a = pts[i - 1], b = pts[i];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}
// which way along the line is forward at s (sgn: +1 toward its end)
function dirAt(P, s, sgn) {
  let a = pointAt(P, s), b = pointAt(P, s + sgn * 0.3);
  if (Math.hypot(b[0] - a[0], b[2] - a[2]) < 0.05) { b = a; a = pointAt(P, s - sgn * 0.3); }
  return Math.atan2(b[0] - a[0], b[2] - a[2]);
}
function turn(a, b, k) { return a + wrap(b - a) * Math.min(1, k); }
function sitOn(e, h) { if (!e.ppSit) { ttSit(e.model, h); e.ppSit = true; } }

// the top of a column where someone could stand on it (not on a tree's crown): its height to stand at, or null
function standTop(w, x, z) {
  const t = w.topY(x, z), b = w.getBlock(x, t, z);
  if (LEAF.has(b) || !BLOCKS[b]?.solid || b === B.WATER) return null;
  return w.standable(x, t + 1, z) ? t + 1 : null;
}
// A building's ridge: the highest level of its roof with a straight run of four or more columns (a chimney is not a
// ridge), and that run.
function roofLine(w, b) {
  const [x0, , z0, x1, , z1] = b.bbox, X0 = x0 + 1, X1 = x1 - 1, Z0 = z0 + 1, Z1 = z1 - 1;
  if (X1 - X0 < 2 || Z1 - Z0 < 2) return null;
  const top = new Map();
  for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) { const y = standTop(w, x, z); if (y != null && y > b.oy + 2) top.set(x + ',' + z, y); }
  const levels = [...new Set(top.values())].sort((a, c) => c - a);
  for (const y of levels.slice(0, 4)) {
    let best = null;
    for (const [k, v] of top) {
      if (v !== y) continue;
      const [x, z] = k.split(',').map(Number);
      for (const [dx, dz] of [[1, 0], [0, 1]]) {
        if (top.get((x - dx) + ',' + (z - dz)) === y) continue; // only from the start of a run
        let n = 1; while (top.get((x + dx * n) + ',' + (z + dz * n)) === y) n++;
        if (n >= 4 && (!best || n > best.n)) best = { x, z, dx, dz, n };
      }
    }
    if (best) return [[best.x + 0.5, y, best.z + 0.5], [best.x + best.dx * (best.n - 1) + 0.5, y, best.z + best.dz * (best.n - 1) + 0.5]];
  }
  return null;
}
// Inside a building with a ceiling: the longest straight walk through its middle on its ground floor.
function roomLine(w, b) {
  const c = b.center, y = c.y;
  const ok = (x, z) => w.standable(x, y, z) && [2, 3, 4, 5, 6].some((k) => w.isSolid(x, y + k, z)) && x > b.bbox[0] && x < b.bbox[3] && z > b.bbox[2] && z < b.bbox[5];
  let start = null;
  for (let r = 0; r <= 3 && !start; r++) for (let dx = -r; dx <= r && !start; dx++) for (let dz = -r; dz <= r && !start; dz++) if (ok(c.x + dx, c.z + dz)) start = [c.x + dx, c.z + dz];
  if (!start) return null;
  let best = null;
  for (const [dx, dz] of [[1, 0], [0, 1]]) {
    let a = 0, bb = 0;
    while (a < 5 && ok(start[0] - dx * (a + 1), start[1] - dz * (a + 1))) a++;
    while (bb < 5 && ok(start[0] + dx * (bb + 1), start[1] + dz * (bb + 1))) bb++;
    if (!best || a + bb > best.n) best = { n: a + bb, a, b: bb, dx, dz };
  }
  const p = (k) => [start[0] + best.dx * k + 0.5, y, start[1] + best.dz * k + 0.5];
  return best.n >= 1 ? [p(-best.a), p(best.b)] : [p(0)];
}
// where a wall's walkway is at an angle round the middle: the middle of the top (sd about -2.1: the battlements are on
// the outer edge, sd > -1.2), marched out from the middle
function wallPoint(sd, cx, cz, a) {
  const ux = Math.cos(a), uz = Math.sin(a);
  for (let r = 4; r < 260; r += 0.25) { const x = cx + ux * r, z = cz + uz * r; if (sd(x, z) >= -2.1) return [x, z]; }
  return null;
}
// a walk along a wall's top: points a metre apart either way round, as far as the walkway runs level (a tower stops it)
function wallLine(w, c) {
  const p0 = wallPoint(c.sd, c.cx, c.cz, c.a);
  if (!p0) return null;
  const R = Math.hypot(p0[0] - c.cx, p0[1] - c.cz), da = 1 / Math.max(R, 1);
  const at = (j) => wallPoint(c.sd, c.cx, c.cz, c.a + j * da);
  const y0 = standTop(w, Math.floor(p0[0]), Math.floor(p0[1]));
  if (y0 == null) return null;
  // a wall: solid stone under its walkway, a good way down
  for (let k = 2; k <= 6; k++) if (!w.isSolid(Math.floor(p0[0]), y0 - k, Math.floor(p0[1]))) return null;
  const good = (p) => p && w.hasChunk(Math.floor(p[0]) >> 5, Math.floor(p[1]) >> 5) && standTop(w, Math.floor(p[0]), Math.floor(p[1])) === y0;
  const pts = [[p0[0], y0, p0[1]]];
  for (let j = 1; j <= 7; j++) { const p = at(-j); if (!good(p)) break; pts.unshift([p[0], y0, p[1]]); }
  for (let j = 1; j <= 7; j++) { const p = at(j); if (!good(p)) break; pts.push([p[0], y0, p[1]]); }
  return pts.length >= 3 ? pts : null;
}

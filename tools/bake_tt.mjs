// tools/bake_tt.mjs -- bakes Trap Trick's places (js/tt/town.js, garden.js, farm.js, academy.js: from the owner's own
// game) into what this game loads when you go there (js/tt/land.js). Building a place in the browser takes 2 to 20
// seconds (a phone several times that), so it is done here, once, whenever a place's source changes:
//
//   node tools/bake_tt.mjs [town garden farm academy]      (all four if none is named)
//
// For each place it writes, into assets/tt/:
//   <place>.json      every piece and where it stands (position, turn, size, and whether it is a small thing drawn only
//                     close by), the place's own data (where one may walk, what is in the way, seats, the townsfolk
//                     and their lines, doors, floors...), the ground pictures and the instanced grass;
//   <place>.bin.gz    every kind of piece as quads, at up to three levels of detail (as built, and coarsened once and
//                     twice the way her game coarsens what is far off, TOWN_KIT.coarsen), packed small;
//   <place>_*.png     the ground's pictures (the country round, and the streets a pixel to each of her 2.4 cm voxels).
// Colours are baked as painted with each corner's shade apart (vox.js meshGrid opts.raw), so the land can be coloured
// Vivid or Legacy when it is loaded, as everything else is.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import * as THREE from '../vendor/three/three.module.min.js';
import { VX } from '../js/render/vox.js';
import { setCanvasFactory } from '../js/tt/canvas.js';
import { packQuads } from './tt_pack.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'assets', 'tt');
fs.mkdirSync(OUT, { recursive: true });

// ------------------------------------------------------------------------------------------ PNG
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const t = Buffer.from(type, 'ascii'), len = Buffer.alloc(4), c = Buffer.alloc(4);
  len.writeUInt32BE(data.length); c.writeUInt32BE(crc(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, c]);
}
// RGB (the alpha is always full), each row filtered the way that packs it smallest
function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 3 + 1) * h), row = Buffer.alloc(w * 3), prev = Buffer.alloc(w * 3), tries = [0, 1, 2, 4].map(() => Buffer.alloc(w * 3));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) row[x * 3 + k] = rgba[(y * w + x) * 4 + k];
    let best = 0, bestSum = Infinity;
    [0, 1, 2, 4].forEach((f, ti) => {
      const o = tries[ti]; let sum = 0;
      for (let i = 0; i < row.length; i++) {
        const a = i >= 3 ? row[i - 3] : 0, b = prev[i], c = i >= 3 ? prev[i - 3] : 0;
        let p = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : (() => { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; })();
        const v = (row[i] - p) & 255; o[i] = v; sum += v < 128 ? v : 256 - v;
      }
      if (sum < bestSum) { bestSum = sum; best = ti; }
    });
    raw[y * (w * 3 + 1)] = [0, 1, 2, 4][best]; tries[best].copy(raw, y * (w * 3 + 1) + 1);
    row.copy(prev);
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// ------------------------------------------------------------------------------------------ the bake
// The canvases her places paint their ground on keep their pixels here
setCanvasFactory(() => { const cv = { width: 0, height: 0, getContext: () => ({ createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), putImageData(img) { cv.img = img; } }) }; return cv; });

const coarsenOf = async () => (await import('../js/tt/town.js')).TOWN_KIT.coarsen;

async function bake(place) {
  const coarsen = await coarsenOf();
  const KINDS = [], real = VX.meshGrid;
  // every kind her place builds, as raw quads at up to three levels of detail; stand-ins go into her scene
  VX.meshGrid = (g, s, o = {}) => {
    const lods = [{ s, r: real(g, s, { ...o, raw: true }) }];
    const q = (r) => (r.lit ? r.lit.i.length / 6 : 0) + (r.glow ? r.glow.i.length / 6 : 0);
    if (q(lods[0].r) > 1500 && s < 0.5) {
      let gg = g, ss = s, best = q(lods[0].r);
      for (let k = 0; k < 2; k++) {
        gg = coarsen(gg); ss *= 2;
        const r = real(gg, ss, { ...o, raw: true });
        if (q(r) < best * 0.75) { lods.push({ s: ss, r }); best = q(r); }
      }
    }
    const id = KINDS.length;
    KINDS.push({ id, s, lods, used: false });
    const stand = (part) => { if (!lods[0].r[part]) return null; const geo = new THREE.BufferGeometry(); geo.userData.bake = { kind: id, part }; geo.index = { count: lods[0].r[part].i.length }; return geo; };
    return { lit: stand('lit'), glow: stand('glow') };
  };
  const t0 = Date.now();
  const mod = { town: ['../js/tt/town.js', 'TOWN'], garden: ['../js/tt/garden.js', 'WORLD'], farm: ['../js/tt/farm.js', 'FARM'], academy: ['../js/tt/academy.js', 'ACADEMY'] }[place];
  const Place = (await import(mod[0]))[mod[1]], scene = new THREE.Scene(), W = new Place(scene);
  VX.meshGrid = real;
  scene.updateMatrixWorld(true);
  const pieces = [], planes = [], inst = [], images = {};
  const r4 = (v) => Math.round(v * 1e4) / 1e4;
  const saveImg = (name, w, h, data) => { const f = `${place}_${name}.png`; fs.writeFileSync(path.join(OUT, f), png(w, h, data)); images[name] = f; return f; };
  const clouds = new Set(W.clouds || []);
  const named = new Map(Object.entries(W.named || {}).map(([k, v]) => [v, k]));
  scene.traverse((o) => {
    if (o.isInstancedMesh) {
      const b = o.geometry.userData.bake; if (!b) return;
      const m = new THREE.Matrix4(), p = new THREE.Vector3(), qq = new THREE.Quaternion(), sc = new THREE.Vector3(), e = new THREE.Euler(), list = [];
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); m.premultiply(o.matrixWorld); m.decompose(p, qq, sc); e.setFromQuaternion(qq, 'YXZ'); list.push([r4(p.x), r4(p.z), r4(e.y), r4(sc.x), r4(p.y)]); }
      KINDS[b.kind].used = true;
      inst.push({ k: b.kind, list, near: 0 });
      return;
    }
    if (!o.isMesh) return;
    const b = o.geometry.userData.bake, g = o.parent;
    if (b) {
      if (b.part === 'glow' && g.children.some((c) => c.isMesh && c.geometry.userData.bake?.part === 'lit')) return; // (its group is placed once, with both)
      if (g.userData.lod === 'f') return; // her own far copy: this game draws its own levels of detail
      const p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
      o.matrixWorld.decompose(p, q, sc);
      const e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
      const rec = { k: b.kind, p: [r4(p.x), r4(p.y), r4(p.z)], ry: r4(e.y) };
      if (Math.abs(e.x) > 1e-4 || Math.abs(e.z) > 1e-4) rec.rxz = [r4(e.x), r4(e.z)];
      if (Math.abs(sc.x - 1) > 1e-4) rec.s = r4(sc.x);
      if (g.userData.near) rec.near = 1;
      if (g.userData.bake) rec.name = g.userData.bake;
      if (named.has(g)) rec.name = named.get(g);
      if (clouds.has(g)) rec.cloud = 1;
      const mat = o.material; if (mat && mat.fog === false) rec.nofog = 1;
      if (g.children.some((c) => c.isMesh && c.material?.fog === false)) rec.nofog = 1;
      KINDS[b.kind].used = true;
      pieces.push(rec);
      return;
    }
    // a flat plane: the ground (a painted picture), or a plain colour far off
    if (o.geometry.type === 'PlaneGeometry') {
      const pr = o.geometry.parameters, map = o.material.map, rec = { w: pr.width, h: pr.height, p: [r4(o.position.x), r4(o.position.y), r4(o.position.z)] };
      if (map?.image?.img) { const im = map.image.img; rec.img = saveImg('plane' + planes.length, im.width, im.height, im.data); if (map.magFilter === THREE.NearestFilter) rec.nearest = 1; }
      else rec.color = o.material.color.getHex();
      planes.push(rec);
    }
  });
  // a Stage's own ground pictures and instanced grass (js/tt/stage.js), kept as data rather than drawn
  // (the Garden's own is drawn on a plane of its own, met above)
  if (W.core?.data && W.core.x != null) { const c = W.core; planes.push({ w: c.size, h: c.size, p: [c.x, 0.002, c.z], img: saveImg('core', c.w, c.h, c.data), nearest: 1, core: 1 }); }
  if (W.ground?.data) { const c = W.ground; planes.push({ w: c.size, h: c.size, p: [c.x, -0.004, c.z], img: saveImg('ground', c.w, c.h, c.data) }); }
  for (const it of W.instances || []) { const b = (it.geo.lit || it.geo.glow).userData.bake; KINDS[b.kind].used = true; inst.push({ k: b.kind, list: it.list, near: it.near || 0 }); }
  // the kinds used, renumbered, packed
  const used = KINDS.filter((k) => k.used), num = new Map(used.map((k, i) => [k.id, i]));
  const bufs = [], kinds = [];
  let off = 0;
  const add = (ta) => { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength), pad = (4 - (off % 4)) % 4; if (pad) { bufs.push(Buffer.alloc(pad)); off += pad; } bufs.push(b); const at = off; off += b.length; return at; };
  let quads = 0;
  for (const k of used) {
    kinds.push({ lods: k.lods.map((L) => {
      const parts = {};
      for (const part of ['lit', 'glow']) {
        if (!L.r[part]) continue;
        const Q = packQuads(L.r[part]); quads += Q.n;
        parts[part] = { n: Q.n, L: Q.L, F: add(Q.F), P: add(Q.P), C: add(Q.C), K: add(Q.K) };
      }
      return { s: L.s, ...parts };
    }) });
  }
  for (const p of pieces) p.k = num.get(p.k);
  for (const it of inst) it.k = num.get(it.k);
  // the place's own data: whatever of it is plain data
  const data = {};
  for (const [key, v] of Object.entries(W)) {
    if (['scene', 'kinds', 'core', 'ground', 'instances', 'clouds', 'named', 'lights'].includes(key)) continue;
    if (typeof v === 'function') continue;
    try { const js = JSON.stringify(v); if (js !== undefined && !/"isObject3D"|"uuid"/.test(js)) data[key] = JSON.parse(js); } catch { /* not plain data */ }
  }
  if (W.lights) data.lights = W.lights.map((l) => (Array.isArray(l.p) ? l : { p: [l.x, l.y, l.z], c: l.c, e: l.e, r: l.r }));
  const bin = zlib.gzipSync(Buffer.concat(bufs), { level: 9 });
  fs.writeFileSync(path.join(OUT, place + '.bin.gz'), bin);
  fs.writeFileSync(path.join(OUT, place + '.json'), JSON.stringify({ place, version: 1, kinds, pieces, planes, inst, data, images }));
  console.log(`${place}: ${used.length} kinds, ${pieces.length} pieces, ${quads} quads; ${(off / 1048576).toFixed(1)} MB packed, ${(bin.length / 1048576).toFixed(1)} MB gzipped; ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}

const which = process.argv.slice(2);
for (const p of which.length ? which : ['town', 'garden', 'farm', 'academy']) await bake(p);

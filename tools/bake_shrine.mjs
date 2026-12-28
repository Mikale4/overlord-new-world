// tools/bake_shrine.mjs -- paints the Malevolent Shrine (js/render/shrinePaint.js) and packs it into
// assets/domains/shrine.bin.gz, which js/render/malevolentShrine.js loads. Run it whenever shrinePaint.js changes, and
// then tools/bake_domains.mjs shrine, for the picture shown when domains clash.
//   node tools/bake_shrine.mjs
// The file, once unzipped: the length of the list (4 bytes), the list as JSON (each part's block size and where its quads
// lie), then the quads as tools/tt_pack.mjs packs them.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { VX } from '../js/render/vox.js';
import { shrineGrids } from '../js/render/shrinePaint.js';
import { TOWN_KIT } from '../js/tt/town.js';
import { packQuads } from './tt_pack.mjs';

// Nobody ever sees it from behind (js/render/realms.js takes it away when the camera goes round there): the faces that
// look that way are left out of everything that stands still.
const still = new Set(['house', 'horns', 'trees', 'heap']);
function front(m) {
  const n = m.i.length / 6, Q = []; for (let j = 0; j < n; j++) if (m.n[j * 12 + 2] > -0.5) Q.push(j);
  const cut = (a, w) => { const o = new Float32Array(Q.length * w); Q.forEach((j, q) => { for (let i = 0; i < w; i++) o[q * w + i] = a[j * w + i]; }); return o; };
  const i = []; Q.forEach((j, q) => { for (let k = 0; k < 6; k++) i.push(m.i[j * 6 + k] - j * 4 + q * 4); });
  return { ...m, p: cut(m.p, 12), n: cut(m.n, 12), c: cut(m.c, 12), k: cut(m.k, 4), i };
}
const list = {}, bufs = []; let at = 0;
const put = (a) => { const o = at, b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - (b.length % 4)) % 4; bufs.push(b, Buffer.alloc(pad)); at += b.length + pad; return o; };
for (const [name, o] of Object.entries(shrineGrids(TOWN_KIT.coarsen))) {
  const m = VX.meshGrid(o.g, o.s, { merge: true, ao: !name.endsWith('~') || name === 'house~', raw: true, offset: o.off }), rec = list[name] = { s: o.s };
  for (const k of ['lit', 'glow']) if (m[k]) { const q = packQuads(still.has(name.replace('~', '')) ? front(m[k]) : m[k]); rec[k] = { n: q.n, L: q.L, F: put(q.F), P: put(q.P), C: put(q.C), K: put(q.K) }; }
  console.log(name.padEnd(12), rec.lit.n * 2, 'triangles');
}
const head = Buffer.from(JSON.stringify(list)), n = Buffer.alloc(4); n.writeUInt32LE(head.length);
const out = new URL('../assets/domains/shrine.bin.gz', import.meta.url).pathname; fs.writeFileSync(out, zlib.gzipSync(Buffer.concat([n, head, ...bufs]), { level: 9 })); console.log(fs.statSync(out).size, 'bytes');

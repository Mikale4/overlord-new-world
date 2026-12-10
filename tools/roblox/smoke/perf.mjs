// How long the world takes to make and to turn into boxes, chunk by chunk: node tools/roblox/smoke/perf.mjs, or in Luau.
import { World } from '../../../js/world/world.js';
import { chunkBoxes } from '../../../js/render/boxes.js';

export function perf(log = console.log) {
  const w = new World({});
  const now = () => performance.now();
  let tg = 0, tb = 0, n = 0, parts = 0;
  for (const [cx, cz] of [[23, 21], [23, 22], [10, 10], [15, 25]]) {
    let t = now(); w.getChunk(cx, cz); tg += now() - t;
    // the neighbours too, as boxes look at them
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) w.getChunk(cx + dx, cz + dz);
    t = now(); const b = chunkBoxes(w, cx, cz); tb += now() - t;
    n++; parts += b.boxes.length / 9 + b.plants.length / 6;
  }
  log(`world ${(tg / n).toFixed(0)} ms a chunk, boxes ${(tb / n).toFixed(0)} ms a chunk, ${Math.round(parts / n)} parts a chunk`);
}
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('perf.mjs')) perf();

// The pictures on the level-up tiles (data/classpics.js, render/classpic.js): every job has one, no two the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../js/data/classes.js';
import { TREE_CLASSES } from '../js/data/tree.js';
import { CLASS_PICS, readPic, raceLight } from '../js/data/classpics.js';
import { PROPS } from '../js/render/classprops.js';
import { NEW_ARMS, newArm, newArmClassic } from '../js/render/newarms.js';
import { SIGNATURE } from '../js/render/signature.js';
import { VX } from '../js/render/vox.js';
import { heldGeos } from '../js/render/folk.js';

const jobs = (all) => Object.keys(all).filter((k) => !all[k].racial);
test('every job class of today and of the tree has a picture of its own', () => {
  for (const all of [Object.fromEntries(Object.entries(CLASSES).filter(([k]) => !TREE_CLASSES[k])), TREE_CLASSES]) {
    const seen = new Map();
    for (const id of jobs(all)) {
      assert.ok(CLASS_PICS[id], `${id} has no picture`);
      const key = CLASS_PICS[id].split('|').slice(0, 2).join('|');
      assert.ok(!seen.has(key), `${id} and ${seen.get(key)} share a picture`);
      seen.set(key, id);
    }
  }
});
test('everything in them can be drawn', () => {
  const LAY = new Set(['one', 'up', 'cross', 'pair', 'shield', 'fan', 'row', 'trio']), done = new Set();
  for (const [id, s] of Object.entries(CLASS_PICS)) {
    const p = readPic(s);
    assert.ok(LAY.has(p.layout), `${id}: ${p.layout}`);
    assert.ok(p.light > 0 && p.light <= 0xffffff, `${id}: light`);
    assert.equal(p.parts.length === 3, p.layout === 'trio' || (p.layout === 'fan' || p.layout === 'row') && p.parts.length === 3, `${id}: a trio is three`);
    for (const x of p.parts) {
      const k = `${x.kind}:${x.metal}`;
      if (done.has(k)) continue;
      done.add(k);
      if (PROPS[x.kind]) { const g = new VX.Grid(); PROPS[x.kind](g, x.metal); assert.ok(g.size > 10, `${id}: ${k} draws nothing`); }
      else if (x.kind === 'sig') assert.ok(SIGNATURE[x.metal], `${id}: no model ${x.metal}`);
      else if (x.kind === 'shield') assert.ok(x.extra, `${id}: a shield needs a colour`);
      else { const g = heldGeos({ weapon: x.kind, metal: x.metal }).weapon; assert.ok((g.lit || g.glow)?.attributes.position.count > 20, `${id}: ${k} draws nothing`); }
    }
  }
});
test('the new kinds of weapon have both models', () => {
  for (const k of NEW_ARMS) for (const m of ['iron', 'gold', 'dark']) {
    const a = newArm(new VX.Grid(), k, m, [1, 2, 3], [4, 5], [6, 7]);
    assert.ok(a.size > 20, k);
    let n = 0; const g = { box() { n++; return this; }, set() { n++; return this; } };
    newArmClassic(g, k, m, 1, 2); assert.ok(n > 1, k);
  }
  assert.match(raceLight('ghost'), /^#[0-9a-f]{6}$/);
});

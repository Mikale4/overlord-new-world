// Walking in a long skirt (render/models.js animate, SKIRT_STEP): through a whole stride, walking and running, no part of
// a leg comes out through a floor-length or mid-calf skirt. The feet may show at the hem, as under any gown.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/three.module.min.js';
import { PEOPLE } from '../js/render/people.js';
import { SKIRT_STEP } from '../js/render/models.js';

// how far (in voxels) the legs come out through the skirt over a stride; `feet` rows above the hem are left out
function poke(L, step, feet) {
  const M = PEOPLE.build(L), P = M.parts, N = 32, dir = (x, z) => Math.round((Math.atan2(x, z) + Math.PI) / (2 * Math.PI) * N) % N;
  const shell = new Map();
  P.skirt.grid.each((x, y, z) => { const k = y * N + dir(x, z); shell.set(k, Math.max(shell.get(k) || 0, Math.hypot(x, z))); });
  const ys = [...shell.keys()].map((k) => Math.floor(k / N)), hem = Math.min(...ys), top = Math.max(...ys);
  const piv = (n) => new THREE.Vector3(...P[n].pivot), X = new THREE.Vector3(1, 0, 0);
  const vox = (n) => { const out = []; P[n].grid.each((x, y, z) => out.push(new THREE.Vector3(x, y, z))); return out; };
  let worst = 0;
  for (let ph = 0; ph < Math.PI * 2; ph += Math.PI / 16) {
    const sw = Math.sin(ph) * step.amp, c = Math.cos(ph), p = Math.abs(Math.sin(ph));
    const sp = piv('skirt'), sx = 1 + (step.sx || 0) * p, sz = 1 + (step.sz || 0) * p;
    for (const [n, th, kn] of [['L', sw, 0.05 + Math.max(0, -c) * step.amp * step.knee], ['R', -sw, 0.05 + Math.max(0, c) * step.amp * step.knee]]) {
      const tp = piv('thigh' + n), kp = piv('shin' + n), qt = new THREE.Quaternion().setFromAxisAngle(X, th), qk = new THREE.Quaternion().setFromAxisAngle(X, kn);
      const pts = [...vox('thigh' + n).map((v) => v.sub(tp).applyQuaternion(qt).add(tp)), ...vox('shin' + n).map((v) => v.sub(kp).applyQuaternion(qk).add(kp).sub(tp).applyQuaternion(qt).add(tp))];
      for (const v of pts) {
        const ux = (v.x - sp.x) / sx, uz = (v.z - sp.z) / sz, y = Math.round(v.y);   // into the skirt's frame, unswollen
        if (y <= hem + feet || y > top) continue;
        worst = Math.max(worst, Math.hypot(ux, uz) - (shell.get(y * N + dir(ux, uz)) || 0));
      }
    }
  }
  return worst;
}

const SKIN = 0xe8b894, DRESS = 0x7a2a3a;
const FIGURES = {
  'a woman in a gown': [{ fem: true, dress: DRESS, long: true, skin: SKIN }, 'long', 3],
  'a man in a robe': [{ dress: DRESS, long: true, sleeve: DRESS, skin: SKIN }, 'long', 3],
  'a big woman in a gown': [{ fem: true, big: true, dress: DRESS, long: true, skin: SKIN }, 'long', 3],
  'a big man in a robe': [{ big: true, dress: DRESS, long: true, sleeve: DRESS, skin: SKIN }, 'long', 3],
  'a woman in a mid-calf dress': [{ fem: true, dress: DRESS, skin: SKIN }, 'dress', 1],
};

test('no leg comes through a long skirt, walking or running', () => {
  for (const [who, [L, k, feet]] of Object.entries(FIGURES)) {
    assert.equal(PEOPLE.build(L).raw.skirtK, k, who);
    for (const [i, gait] of [[0, 'walking'], [1, 'running']]) {
      const S = SKIRT_STEP[k], step = { amp: S.amp[i], knee: S.knee, sx: S.sx[i], sz: S.sz[i] };
      const w = poke(L, step, feet);
      assert.ok(w <= 1.6, `${who}, ${gait}: a leg ${w.toFixed(1)} voxels out through the skirt`);
    }
  }
  // (the measure is real: the ordinary stride, with the skirt held still, comes well out through a gown)
  assert.ok(poke(FIGURES['a woman in a gown'][0], { amp: 0.55, knee: 1.15 }, 3) > 8);
});

test('short skirts and trousers keep the ordinary stride', () => {
  assert.equal(PEOPLE.build({ fem: true, dress: DRESS, skirtLen: 'mini', skin: SKIN }).raw.skirtK, 'mini');
  assert.equal(PEOPLE.build({ fem: true, dress: DRESS, skirtLen: 'knee', skin: SKIN }).raw.skirtK, 'knee');
  assert.equal(PEOPLE.build({ skin: SKIN }).raw.skirtK, null);
  assert.equal(SKIRT_STEP.mini, undefined); assert.equal(SKIRT_STEP.knee, undefined);
});

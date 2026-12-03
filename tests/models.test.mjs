// The detailed models build for every animal and a spread of people, with the joints models.js animates.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../vendor/three/three.module.min.js';
import { buildBeast, BEASTS } from '../js/render/beasts.js';
import { buildFolk, rigFolk } from '../js/render/folk.js';

const tris = (o) => { let n = 0; o.traverse((m) => { if (m.isMesh && m.geometry.index) n += m.geometry.index.count / 3; }); return n; };

test('every animal and colour variant builds a quad rig with knees, a head and a tail', () => {
  for (const type of BEASTS) for (let v = 0; v < 4; v++) {
    const B = buildBeast(type, { variant: v }, new THREE.MeshLambertMaterial({ vertexColors: true }));
    assert.ok(B, type);
    const R = B.rig;
    assert.equal(R.kind, 'quad');
    assert.equal(R.legs.length, 4); assert.equal(R.shins.length, 4);
    for (const j of [...R.legs, ...R.shins, R.head, R.torso, R.tail]) assert.ok(j && j.isObject3D, type + ' joint');
    assert.ok(B.height > 0.5 && B.height < 3.2, type + ' height ' + B.height);
    const n = tris(B.body);
    assert.ok(n > 2000 && n < 40000, type + ' triangles ' + n);
  }
  // the knees hang under the hips: each shin joint sits below its leg joint
  const W = buildBeast('wolf', { variant: 0 }, new THREE.MeshLambertMaterial());
  W.body.updateMatrixWorld(true);
  const y = (o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).y;
  W.rig.legs.forEach((l, i) => assert.ok(y(W.rig.shins[i]) < y(l)));
});

test('an unknown animal gives no model (the caller falls back to the blocky one)', () => {
  assert.equal(buildBeast('dragon', {}, new THREE.MeshLambertMaterial()), null);
});

test('people of several races, armours and weapons rig with hands and a weapon', () => {
  const cases = [
    [{ race: 'human', sex: 'm', armor: 'plate', helm: 'greathelm', weapon: 'greatsword', metal: 'steel', cape: 0x8a1a1a }, {}],
    [{ race: 'elf', sex: 'f', armor: 'robe', helm: 'hood', weapon: 'staff' }, {}],
    [{ race: 'skeleton', sex: 'm', armor: 'chain', helm: 'none', weapon: 'mace', shield: true }, { bones: true, noHair: true, eyes: 0xff4030 }],
    [{ race: 'angel', sex: 'f', armor: 'priest', helm: 'none', weapon: 'holy' }, { wings: 0xf4f0e8, halo: true }],
  ];
  for (const [sp, R] of cases) {
    const b = buildFolk(sp, R);
    const rig = rigFolk(b, new THREE.MeshLambertMaterial({ vertexColors: true }));
    assert.ok(rig.handR.children.length + rig.handL.children.length > 0, sp.race + ' holds something');
    assert.ok(tris(rig.root) > 3000, sp.race + ' detail');
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {presetModel, animate, playAction} from '../js/render/models.js';
import {setRevealed} from '../js/render/entoma.js';

test('Entoma shares geometry but changes mask and limbs independently', () => {
  const a = presetModel('entoma'), b = presetModel('entoma_true');
  const x = a.userData.entoma, y = b.userData.entoma;
  assert.equal(x.face.geometry, y.face.geometry);
  assert.ok(x.face.visible && y.maw.visible);
  assert.equal(x.legs.length, 4);
  assert.ok(a.userData.height > 1.5 && a.userData.height < 2);
  for (const on of [true, false]) {
    setRevealed(a, on);
    assert.equal(x.face.visible, !on);
    assert.equal(x.maw.visible, on);
    assert.ok(x.legs.every(l => l.visible === on));
    assert.ok(y.maw.visible && y.legs.every(l => l.visible));
    playAction(a, "cast");
    for (const state of ['idle','walk','run','dead']) {
      animate(a, .05, state);
      a.updateMatrixWorld(true);
      a.traverseVisible(o => assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
    }
  }
});

import {BattleView} from '../js/game/battleview.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {presetModel,animate,playAction} from '../js/render/models.js';

test('Brain carries one katana across travel, battle and attacks',()=>{
  const world=presetModel('brain'), battle=BattleView.prototype.modelOf({kind:'monster',mid:'brain'});
  function check(m,state,drawn){
    animate(m,.016,state);
    const {grip,sword}=m.userData.brain;
    assert.equal(sword.visible,drawn);
    assert.equal(grip.visible,!drawn);
    assert.equal(sword.parent,m.userData.rig.rHand);
  }
  for(const state of ['idle','walk','run'])check(world,state,false);
  for(const state of ['ready','run','hit'])check(battle,state,true);
  assert.equal(world.userData.brain.grip.visible,true);
  playAction(world,'slash',.3);
  check(world,'idle',true);
  for(let i=0;i<30;i++)animate(world,.016,'idle');
  check(world,'idle',false);
});

test('Brain uses the folk knee and elbow pivots and a moving grip',()=>{
  const m=presetModel('brain'),R=m.userData.rig;
  animate(m,.016,'run');
  assert.equal(R.rHand.parent,R.foreR);
  assert.ok(R.foreR.rotation.x<-.5);
  assert.ok(R.shinR.rotation.x>.1);
  assert.equal(R.shinL.parent.position.y,-.384);
  assert.equal(R.foreL.parent.position.y,-.24);
});

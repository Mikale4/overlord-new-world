import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3} from '../vendor/three/three.module.min.js';
import {BattleView} from '../js/game/battleview.js';
import {presetModel,animate,playAction} from '../js/render/models.js';

for(const name of ['nabe','narberal']){
  test(name+' keeps her identity across travel and combat',()=>{
    const world=presetModel(name);
    const battle=BattleView.prototype.modelOf(
      {kind:'monster',mid:'narberal',model:name});
    const npc=BattleView.prototype.modelOf(
      {kind:'npc',npcRec:{preset:name}});
    assert.equal(world.userData.nabe.battle,false);
    for(const m of [battle,npc]){
      assert.equal(m.userData.nabe.battle,true);
      assert.equal(m.userData.nabe.maid,name==='narberal');
      assert.equal(m.userData.nabe.pony.geometry,world.userData.nabe.pony.geometry);
      assert.notEqual(m.userData.nabe.pony,world.userData.nabe.pony);
    }
    for(const m of [world,battle]){
      for(const state of ['idle','walk','run','ready','hit','dead']){
        if(state==='ready')playAction(m,'cast',.3);
        for(let i=0;i<8;i++){
          animate(m,.05,state);
          const box=new Box3().setFromObject(m);
          assert.ok([...box.min,...box.max].every(Number.isFinite));
          if(state==='idle')assert.ok(box.min.y>-.05&&box.max.y<1.95);
        }
      }
    }
  });
}

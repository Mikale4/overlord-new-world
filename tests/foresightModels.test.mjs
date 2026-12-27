import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3} from '../vendor/three/three.module.min.js';
import {modelForNPC} from '../js/game/entities.js';
import {BattleView} from '../js/game/battleview.js';
import {foresightUnit} from '../js/game/raid.js';
import {animate,playAction,presetModel} from '../js/render/models.js';
import {modelForChar} from '../js/game/entities.js';
import {houseTeam} from '../js/game/pghouse.js';

for(const [id,weapon,action] of [
  ['hekkeran','twin','slash'],['imina','bow','shoot'],
  ['roberdyck','mace','attack'],['arche','staff','cast']
]){
  test(id+' matches the town appearance on both sides of the raid',()=>{
    const town=modelForNPC({id,preset:id});
    for(const side of ['ally','enemy']){
      const unit=foresightUnit({S:{npcs:{}}},id,side);
      const model=BattleView.prototype.modelOf(unit);
      const {rig,swords}=model.userData;
      assert.equal(rig.head.children[0].geometry,town.userData.rig.head.children[0].geometry);
      assert.equal(rig.rHand.parent,rig.foreR);
      assert.equal(model.userData.weapon,weapon);
      for(const state of ['idle','walk','ready','hit','idle']){
        animate(model,.05,state);
        if(weapon==='staff')continue;
        const armed=state==='ready'||state==='hit';
        assert.equal(swords.combat.length,id==='hekkeran'?2:1);
        assert.ok(swords.travel.every(m=>m.visible!==armed));
        assert.ok(swords.combat.every(m=>m.visible===armed));
        if(id==='hekkeran'&&state==='idle')assert.ok(Math.abs(rig.armR.rotation.x)<.1);
      }
      playAction(model,action);
      animate(model,.12,'ready');
      const bounds=new Box3().setFromObject(model);
      assert.ok([...bounds.min,...bounds.max].every(Number.isFinite));
    }
  });
}

test('the story teams come to the ranked ladder in their own likeness',()=>{
  for(const team of ['swords_of_darkness','foresight'])for(const c of houseTeam(team).chars){
    const id=c.id.replace('hc_',''),own=presetModel(id).userData.rig.head.children[0].geometry;
    assert.equal(modelForChar(c).userData.rig.head.children[0].geometry,own,id);
  }
});

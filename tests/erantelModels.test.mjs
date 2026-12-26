import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3} from '../vendor/three/three.module.min.js';
import {NAMED_NPCS} from '../js/sim/npcs.js';
import {modelForNPC,modelForChar} from '../js/game/entities.js';
import {presetModel,animate} from '../js/render/models.js';

for(const [id,weapon] of Object.entries({gazef:'sword',climb:'sword',nfirea:'none',clementine:'twin_dagger',khajit:'staff'})){
  test(id+' retains articulated limbs and equipment',()=>{
    const model=presetModel(id),{rig,swords}=model.userData;
    assert.equal(model.userData.weapon,weapon);
    assert.equal(rig.rHand.parent,rig.foreR);
    if(id==='nfirea'){
      for(const m of [modelForNPC(NAMED_NPCS.find(n=>n.id===id)),modelForChar({id})])
        assert.equal(m.userData.rig.head.children[0].geometry,rig.head.children[0].geometry);
    }
    for(const state of ['walk','run','ready','hit','idle']){
      animate(model,.06,state);
      const bounds=new Box3().setFromObject(model);
      assert.ok([...bounds.min,...bounds.max].every(Number.isFinite));
      if(['sword','twin_dagger'].includes(weapon)){
        const armed=state==='ready'||state==='hit';
        assert.equal(swords.combat.length,id==='clementine'?2:1);
        assert.ok(swords.travel.every(m=>m.visible!==armed));
        assert.ok(swords.combat.every(m=>m.visible===armed));
      }
    }
  });
}

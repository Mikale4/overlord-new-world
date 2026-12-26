import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3} from '../vendor/three/three.module.min.js';
import {modelForNPC,modelForChar} from '../js/game/entities.js';
import {presetModel,animate,playAction} from '../js/render/models.js';

for(const id of ['lakyus','evileye','gagaran','tia','tina']){
  test(id+' uses the Blue Rose rig in town and combat',()=>{
    const record={id,preset:id,sex:'f'};
    const town=modelForNPC(record),battle=modelForChar(record);
    const {rig,swords}=battle.userData;
    assert.equal(rig.head.children[0].geometry,town.userData.rig.head.children[0].geometry);
    assert.equal(rig.rHand.parent,rig.foreR);
    for(const state of ['idle','walk','ready','hit','idle']){
      animate(battle,.06,state);
      if(id!=='evileye'){
        const armed=state==='ready'||state==='hit';
        assert.equal(swords.travel[0].visible,!armed);
        assert.equal(swords.combat[0].visible,armed);
      }
    }
    playAction(battle,id==='evileye'?'cast':'slash');
    animate(battle,.1,'ready');
    const bounds=new Box3().setFromObject(battle);
    assert.ok([...bounds.min,...bounds.max].every(Number.isFinite));
  });
}
test('Evileye defaults to her mask after rendering the alternate portrait',()=>{
  const head=options=>presetModel('evileye',options).userData.rig.head.children[0].geometry;
  const masked=head();
  assert.notEqual(head({unmasked:true}),masked);
  assert.equal(head(),masked);
});

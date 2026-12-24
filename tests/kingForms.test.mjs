import test from 'node:test';
import assert from 'node:assert/strict';
import {presetModel, animate, playAction} from '../js/render/models.js';
import {Box3} from '../vendor/three/three.module.min.js';

for(const [form,weapon] of Object.entries({ainz:'staff',ainz_unmasked:'staff',momon:'twin',ainz_warrior:'sword'})){
  test(form+' keeps its equipment attached through scene and combat poses',()=>{
    const m=presetModel(form),u=m.userData,R=u.rig;
    assert.equal(u.weapon,weapon);
    assert.equal(R.rHand.children[0].userData.wfx,'main');
    assert.equal(R.lHand.children.length,weapon==='staff'?0:1);
    for(const pose of ['idle','walk','run','ready','cast','raise','slash','dead']){
      if(['cast','raise','slash'].includes(pose))playAction(m,pose,.5);
      for(let i=0;i<12;i++){
        animate(m,.05,u.act?'ready':pose);
        const b=new Box3().setFromObject(m);
        assert.ok([...b.min,...b.max].every(Number.isFinite));
        if(pose==='idle')assert.ok(b.min.y>-.06 && b.max.y>1.8);
      }
    }
  });
}

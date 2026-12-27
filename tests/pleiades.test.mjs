import test from 'node:test';
import assert from 'node:assert/strict';
import {presetModel,playAction,animate} from '../js/render/models.js';
import {modelForMonster} from '../js/game/entities.js';
import {NinthFloor} from '../js/game/ninth.js';
import {Box3} from '../vendor/three/three.module.min.js';

for(const [id,weapon] of Object.entries({cz:'assault_rifle',lupusregina:'holy',yuri:'fist',solution:'none',sebas:'none'})){
  test(id+' retains articulated joints and equipment',()=>{
    const m=modelForMonster(id),u=m.userData,r=u.rig;
    assert.equal(u.weapon,weapon);
    if(id!=='lupusregina'){
      const home=NinthFloor.prototype.model({id});
      assert.equal(home.userData.rig.head.children[0].geometry,r.head.children[0].geometry);
    }
    assert.equal(r.rHand.parent,r.foreR);
    if(weapon==='assault_rifle'||weapon==='holy')assert.equal(r.rHand.children[0].userData.wfx,'main');
    for(const state of ['idle','walk','run','ready','sit','dead']){
      animate(m,.08,state);
      if(state==='run')assert.ok(r.shinL.rotation.x>.1||r.shinR.rotation.x>.1);
      const b=new Box3().setFromObject(m);
      assert.ok([...b.min,...b.max].every(Number.isFinite));
    }
  });
}
test('Solution reveals her slime only during an attack and keeps her disguise independent',()=>{
  const a=presetModel('solution'),b=presetModel('solution'),dress=presetModel('solution_dress');
  playAction(a,'attack',.3);animate(a,.1,'ready');
  assert.ok(a.userData.solution.gel.visible&&a.userData.solution.hands.every(h=>h.visible));
  assert.equal(b.userData.solution.gel.visible,false);
  assert.equal(dress.userData.solution,undefined);
  animate(a,.4,'idle');
  assert.equal(a.userData.solution.gel.visible,false);
});

import {Entities} from '../js/game/entities.js';
import {Scene} from '../vendor/three/three.module.min.js';
import {DAY} from '../js/sim/time.js';

test('Solution changes at departure and return, including time skips and reloads',()=>{
  const scene=new Scene(),S={t:0},world=new Entities({S,r:{scene}});
  const e=world.makeEnt('scene',presetModel('solution'),1,2,3);
  for(const [day,dress] of [[9,false],[10,true],[11,true],[12,true],[58,true],[59,false],[25,true],[2,false]]){
    S.t=day*DAY;
    world.syncSolution(e);
    assert.equal(e.model.userData.solutionDress,dress);
    assert.deepEqual(e.model.position.toArray(),[1,2,3]);
    assert.equal(scene.children.length,1);
    const m=e.model;
    world.syncSolution(e);
    assert.equal(m,e.model);
    assert.equal(modelForMonster('solution').userData.solutionDress,false);
  }
});

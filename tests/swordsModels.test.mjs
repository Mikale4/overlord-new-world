import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3} from '../vendor/three/three.module.min.js';
import {NAMED_NPCS} from '../js/sim/npcs.js';
import {modelForNPC,modelForChar} from '../js/game/entities.js';
import {BattleView} from '../js/game/battleview.js';
import {animate,playAction} from '../js/render/models.js';

for(const [id,weapon] of Object.entries({peter:'sword',lukrut:'bow',dyne:'staff',ninya:'staff'})){
  test(id+' keeps the same articulated appearance in town and in battle',()=>{
    const npcRec=NAMED_NPCS.find(n=>n.id===id);
    const world=modelForNPC(npcRec),member=modelForChar({id}),battle=BattleView.prototype.modelOf({kind:'npc',npcRec});
    for(const m of [world,member,battle]){
      const {rig,swords}=m.userData;
      assert.equal(m.userData.weapon,weapon);
      assert.equal(rig.rHand.parent,rig.foreR);
      assert.equal(rig.head.children[0].geometry,world.userData.rig.head.children[0].geometry);
      for(const state of ['walk','run','ready','hit','idle']){
        animate(m,.06,state);
        const armed=state==='ready'||state==='hit';
        assert.ok(swords.travel.every(x=>x.visible!==armed));
        assert.ok(swords.combat.every(x=>x.visible===armed));
        const bounds=new Box3().setFromObject(m);
        assert.ok([...bounds.min,...bounds.max].every(Number.isFinite));
      }
    }
    playAction(battle,id==='lukrut'?'shoot':id==='peter'?'slash':'cast');
    animate(battle,.1,'ready');
    animate(battle,.6,'run');
    assert.ok(battle.userData.swords.combat.every(x=>x.visible));
    assert.ok(world.userData.swords.combat.every(x=>!x.visible));
  });
}

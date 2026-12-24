import './old_classes.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import {SHOPS} from '../js/sim/society.js';
import {UI} from '../js/ui/ui.js';

function hero(){
  const c=CH.newCharacter({race:'human',cls:'fighter',rollSeed:12345});
  c.pendingLevels=2;
  return c;
}
test('the Magician Guild stocks both level items',()=>{
  for(const id of ['seal_choice','die_renewal']) assert.ok(SHOPS.magic.items.includes(id));
});
test('picker takes priority, previews without charging, then pays once for all grants',()=>{
  const c=hero(), original=structuredClone(c), inv=[{id:'seal_choice',n:1},{id:'die_renewal',n:1}];
  const picks={};
  let plan;
  while((plan=CH.pickLevel(c,'mage',inv,picks)).next){
    const {id,options}=plan.next;
    picks[id]=options.at(-1);
  }
  assert.deepEqual(c,original);
  assert.equal(CH.invCount(inv,'seal_choice'),1);
  assert.equal(Object.keys(picks).length,3);
  const result=CH.pickLevel(c,'mage',inv,picks,true);
  assert.equal(c.pendingLevels,1);
  for(const r of result.rolls) assert.equal(c.rolls['mage:'+r.id],picks[r.id]);
  assert.deepEqual(inv,[{id:'die_renewal',n:1}]);
  assert.deepEqual(CH.knownAbilities(JSON.parse(JSON.stringify(c))),CH.knownAbilities(c));
});
test('each reroll changes eligible grants without paying another level or changing earlier choices',()=>{
  const c=hero(), inv=[{id:'die_renewal',n:2}], ui=Object.create(UI.prototype);
  let popup;
  Object.assign(ui,{g:{S:{inv},sfx(){},refreshPlayerModel(){}},renderTab(){},toast(){},
    rollPop(c,rolls,title,keep,again){popup={rolls,keep,again};}});
  const old={...c.rolls};
  ui.takeLevel(c,'mage');
  const levels={...c.classes};
  for(let n=1;n>=0;n--){
    const prev=popup.rolls;
    popup.again();
    assert.equal(CH.invCount(inv,'die_renewal'),n);
    popup.rolls.forEach((r,i)=>assert.notEqual(r.choice,prev[i].choice));
    assert.deepEqual(c.classes,levels);
    assert.equal(c.pendingLevels,1);
    for(const [k,v] of Object.entries(old)) assert.equal(c.rolls[k],v);
  }
  assert.equal(popup.again,null);
  popup.keep();
});
test('fixed kits, missing items and no pending level bypass the picker',()=>{
  const c=hero(), inv=[{id:'seal_choice',n:1}];
  assert.equal(CH.pickLevel(c,'mage',[]),null);
  assert.equal(CH.pickLevel({...c,fixedKit:true},'mage',inv),null);
  assert.equal(CH.pickLevel({...c,pendingLevels:0},'mage',inv),null);
  assert.equal(inv[0].n,1);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resumeWorld,member} from '../js/game/worldresume.js';

function snapshot(name, day) {
  return {coop:{id:'abc', founder:'Wawa', members:['Wawa','Mihe','Mikhail'].map(key=>({key}))},
    flags:{}, npcs:{}, player:{name}, t:86400*(day-1), coin:day, edits:[]};
}
function resume(S,other,shared=false) {
  const data = {};
  for (const [i,save] of [S,other].entries()) {
    const path='overlord_nw_a_'+save.player.name+'_coop_abc';
    data[path]=save;
    data[path+'_meta']={coop:{id:'abc',shared},t:save.t,real:i+1};
  }
  return resumeWorld(S,S.player.name,{length:4,key:i=>Object.keys(data)[i]},p=>structuredClone(data[p]));
}
test('members share a browser timeline without sharing characters',()=>{
  const old=snapshot('Mihe',1), recent=snapshot('Mikhail',17);
  recent.clem={owner:'Wawa',n:2};
  recent.coopBands={Mihe:{kind:'lair',lead:'Wawa'}};
  const S=resume(old,recent);
  assert.equal(S.player.name,'Mihe');
  assert.equal(S.coin,1);
  assert.equal(S.t,recent.t);
  assert.equal(S.clem.owner,'Wawa');
  assert.equal(S.coopMember.lead,'Wawa');
  assert.ok(member(S.coop,'Mihe'));
  assert.ok(!member(S.coop,'Unknown'));
});
test('new saves honor rewinds and removal, unrelated founders do not mix',()=>{
  const old=snapshot('Mihe',17), newer=snapshot('Mikhail',15);
  assert.equal(resume(old,newer,true).t,16*86400, 'recently saved older day never wins');
  newer.coopRewind=1;
  assert.equal(resume(old,newer,true).t,newer.t);
  newer.coop.members=newer.coop.members.filter(m=>m.key!=='Mihe');
  assert.equal(resume(old,newer,true),null);
  newer.coop.founder='Other';
  assert.ok(resume(old,newer,true));
});

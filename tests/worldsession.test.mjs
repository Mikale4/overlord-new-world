import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SharedWorld} from '../server/worker.js';
import {checkpoint,restoreCheckpoint,claimWorld} from '../js/game/worldsession.js';

const world = () => ({
  coop:{id:'abc123',code:'ABCDE',founder:'a:wawa',members:['a:wawa','a:mihe','a:mikhail'].map(key=>({key}))},
  player:{name:'Wawa'}, coin:100, t:16*86400, flags:{'clementine.spared':1}, clem:{owner:'a:wawa',n:2},
  coopBands:{'a:mikhail':{lead:'a:wawa',kind:'lair'}}, npcs:{}, edits:[[17,5]]
});

test('shared checkpoint restores the day and pursuit without copying the host character',()=>{
  const S=world(), data=checkpoint(S);
  const guest={...world(),t:0,coin:5,player:{name:'Mihe'},clem:null,coopBands:{}};
  restoreCheckpoint(guest,data);
  assert.equal(guest.t,S.t);
  assert.equal(guest.player.name,'Mihe');
  assert.equal(guest.coin,5);
  assert.deepEqual(guest.clem,S.clem);
  assert.deepEqual(guest.coopBands,S.coopBands);
  assert.deepEqual(guest.edits,S.edits);
});

test('a migrated world fails closed when storage is down',async()=>{
  const S=world(), g={cloud:{account:{},backend:{kind:'relay',req:async()=>{throw Object.assign(new Error('offline'),{status:404});}}}};
  assert.equal(await claimWorld(g,S),null);
  S.coop.persistent=true;
  await assert.rejects(claimWorld(g,S),/offline/);
});

test('one active writer, no empty-world time, membership checks, recovery after crash',async t=>{
  const sqlite=await import('node:sqlite').catch(()=>null);
  if(!sqlite) return t.skip('SQLite requires Node 22+');
  const db=new sqlite.DatabaseSync(':memory:');
  // Cloudflare's SQL storage takes and gives a blob as an ArrayBuffer; Node's takes and gives a Uint8Array
  const w=new SharedWorld({storage:{transactionSync:f=>f(),sql:{exec(q,...args){
    const rows=db.prepare(q).all(...args.map(a=>a instanceof ArrayBuffer?new Uint8Array(a):a))
      .map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,v instanceof Uint8Array?v.slice().buffer:v])));
    return {toArray:()=>rows};
  }}}});
  const S=world();
  S.flags.test='雪'.repeat(200000);
  const snapshot=checkpoint(S), claim={op:'claim',snapshot};
  const first=await w.change('a:wawa',claim,0).json();
  assert.equal(w.change('a:other',claim,100).status,403);
  assert.deepEqual(await w.change('a:mihe',claim,100).json(),{active:true,code:'ABCDE'});
  snapshot.time+=500;
  const finish={...first,op:'finish',snapshot};
  assert.equal(w.change('a:wawa',finish,101).status,200);
  const second=await w.change('a:mikhail',{op:'claim'},9999999).json();
  assert.deepEqual(second.snapshot,snapshot);
  assert.equal(w.change('a:wawa',finish,10000000).status,409);
  const third=await w.change('a:mihe',claim,10100000).json();
  assert.ok(third.lease && third.lease!==second.lease);
  assert.equal(w.change('a:mikhail',{...second,op:'save'},10100001).status,409);
  db.close();
});

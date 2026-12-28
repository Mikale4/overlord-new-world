import test from 'node:test';
import { OVERHAUL } from '../js/data/overhaul.js';
import { guestLevels } from '../js/rpg/guests.js';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import {spawnRimuru,rimuruHour,bond,requiredTrust,absorb,appearance,synthesize} from '../js/sim/rimuru.js';
import {predator} from '../js/cine/scenes/predator.js';
import {presetModel,animate,disposeModel} from '../js/render/models.js';
import {CoopFrieren} from '../js/game/coopfrieren.js';
import * as sync from '../js/game/coopsync.js';
import {ABILITIES} from '../js/data/abilities.js';
const world=()=>({npcs:{},companions:{},party:[],player:{},t:25200,edits:[]});
test('level one, private classes and permanent personal early friendship',()=>{
  const S=world(),n=spawnRimuru(S),c=n.traveler;
  assert.equal(spawnRimuru(S),n);
  assert.equal(CH.totalLevel(c),1);
  assert.equal(c.preset,'rimuru');
  assert.ok(CH.knownAbilities(c).includes('tempest_predator'));
  const player=CH.newCharacter({id:'player',name:'Player',race:'slime',sex:'m'});
  assert.equal(CH.addClassLevel(player,OVERHAUL?'gb_tempest_slime':'tempest_1',true),false);
  bond(player,5).trust+=8;
  assert.equal(bond(player,5).bonus,30);
  assert.equal(bond(player,80).bonus,30);
  assert.ok(requiredTrust(80)>requiredTrust(5));
});
test('Predator filters targets and repeated samples never stack copies',()=>{
  const c=spawnRimuru(world()).traveler;
  for(const id of ['ainz','unknown','bandit']) absorb(c,id,()=>0);
  assert.equal(c.predation.samples,0);
  absorb(c,'wolf',()=>.91);
  assert.equal(c.predation.samples,0);
  for(let i=0;i<10;i++) absorb(c,'wolf',()=>0);
  assert.ok(c.learned.includes('bite'));
  assert.equal(c.learned.length,new Set(c.learned).size);
});
test('hourly growth is idempotent, survives save and stops while recruited',()=>{
  let S=world();spawnRimuru(S);
  for(let h=7;h<24*130;h++){
    S.t=h*3600;rimuruHour({S},h%24);
    if(h===720){
      assert.ok(S.npcs.rimuru.lvl>=40 && S.npcs.rimuru.lvl<=55);
      S=JSON.parse(JSON.stringify(S));
    }
  }
  const n=S.npcs.rimuru,c=n.traveler;
  assert.equal(n.lvl,100);
  assert.ok(CH.knownAbilities(c).includes('tempest_raphael'));
  assert.ok(c.learned.every(k=>ABILITIES[k]&&!ABILITIES[k].superTier));
  appearance(n,c,true);assert.equal(c.preset,'rimuru_lord');
  const copy=structuredClone(n);
  rimuruHour({S},23);assert.deepEqual(n,copy);
  n.inParty=true;S.t+=3600;rimuruHour({S},0);assert.deepEqual(n.route,copy.route);
});
test('all forms animate and introductions compile',()=>{
  for(const id of ['rimuru','rimuru_human','rimuru_lord']){
    const m=presetModel(id);
    assert.ok(m.userData.height>0);
    for(const state of ['walk','idle','dead']) animate(m,.1,state);
    disposeModel(m);
    assert.deepEqual(predator({x:490,z:424},0,id).problems,[]);
  }
});
test('world snapshots carry one guest build and leave friendship private',()=>{
  const S=world(),v=world(),n=spawnRimuru(S);
  const make=(s,key)=>new CoopFrieren({S:s},{meKey:key,on(){},listen(){}},'rimuru');
  const owner=make(S,'a'),other=make(v,'b');
  S.companions.rimuru=n.traveler;delete n.traveler;n.inParty=true;
  bond(S.player,1).trust=15;owner.snapshot(S);
  sync.applyWhole(v,sync.whole(S));other.reconcile(v);
  assert.equal(v.npcs.rimuru.fellow,'a');assert.deepEqual(v.party,[]);
  assert.equal(v.player.rimuruBond,undefined);
  make(v,'a').reconcile(v);assert.deepEqual(v.party,['rimuru']);
});

test('saved hunt resolves identically for both viewers with no extra XP or absorption',async()=>{
  const {currentHunt,huntUnits}=await import('../js/sim/tempestHunt.js');
  const {boutUnseen}=await import('../js/rpg/arena.js');
  const S=world(),v=world(),n=spawnRimuru(S);
  S.t=v.t=9*3600;
  rimuruHour({S},9);
  const saved=JSON.stringify(n);
  sync.applyWhole(v,sync.whole(S));
  for(const viewer of [S,v,JSON.parse(JSON.stringify(S))]){
    const f=currentHunt(viewer);
    assert.deepEqual(f,n.hunt);
    const {a,b}=huntUnits(f);
    const r=boutUnseen({x:f.x,y:28,z:f.z},a,b,f);
    assert.equal(r.winner==='a'&&!r.decision,f.won);
    assert.deepEqual(viewer.npcs.rimuru.hunt,n.hunt);
  }
  assert.equal(JSON.stringify(n),saved);
  S.t+=3600;
  assert.equal(currentHunt(S),null);
});

test('hunt models are removed on expiry and are never a second encounter',async()=>{
  const {Entities}=await import('../js/game/entities.js');
  const S=world(),n=spawnRimuru(S),models=new Set();
  S.t=9*3600;
  rimuruHour({S},9);
  const E=new Entities({S,mode:'explore',r:{scene:{add:m=>models.add(m),remove:m=>models.delete(m)}},world:{surfaceY:()=>25}});
  const e=E.makeEnt('npc',presetModel(n.preset),490,25,424,{npcId:n.id});
  E.drawHunt(e,.1,true);
  assert.equal(models.size,2);
  assert.equal(E.list.length,1);
  S.t+=3600;
  E.drawHunt(e,.1,true);
  assert.equal(models.size,1);
  E.remove(e);
  assert.equal(models.size,0);
});
test('Predator is a passive: melee hits feed him, a ranged weapon does not',()=>{
  const c=spawnRimuru(world()).traveler;
  assert.equal(ABILITIES.tempest_predator.kind,'passive');
  assert.ok(!CH.actives?.(c)?.includes?.('tempest_predator'));
  assert.equal(CH.derived(c).drain,.15);
  c.equip.main='shortbow';
  assert.equal(CH.derived(c).drain,0);
});
test('synthesis: each stage brings its band (Black Hole at 75), analyses fuse the rest, an old save catches up once',()=>{
  const c=spawnRimuru(world()).traveler;
  assert.deepEqual(synthesize(c),[],'a level 1 slime synthesizes nothing');
  const levelTo=(L)=>{ while(CH.totalLevel(c)<L){ CH.gainXP(c,CH.xpToNext(CH.totalLevel(c))); if(OVERHAUL) guestLevels(c); } };
  levelTo(30);
  assert.equal(CH.totalLevel(c),30);
  assert.deepEqual(synthesize(c),['dragon_lightning','caustic_spray'],'with no analyses yet, only the first of each band reached');
  c.predation.samples=6;
  assert.deepEqual(synthesize(c),['thunderball','electrosphere'],'one more for every three analyses, the higher band first');
  assert.deepEqual(synthesize(c),[],'and twice changes nothing');
  c.predation.samples=30;
  levelTo(75);
  const at75=synthesize(c);
  assert.equal(at75[0],'black_hole','Black Hole comes with the Demon Slime');
  assert.ok(at75.includes('chain_dragon_lightning') && at75.includes('explosion'));
  assert.ok(c.learned.every(k=>ABILITIES[k]&&!ABILITIES[k].superTier));
  assert.equal(c.learned.length,new Set(c.learned).size);
});
// The owner's rule: "Sword weapons, when equipped with Rimuru, use the intelligence stat instead of any other stat".
test('swords in his hands use Intelligence, and auto-equip keeps a sword there, but never makes him weaker for one',async()=>{
  const {ITEMS}=await import('../js/data/items.js');
  const AG=await import('../js/rpg/autogear.js'),{bothArms}=await import('../js/data/twohands.js');
  const grown=(lvl)=>{const c=spawnRimuru(world()).traveler;const at=[1,5,15,30,50,75,100];while(CH.totalLevel(c)<lvl){const n=CH.totalLevel(c)+1;assert.ok(CH.addClassLevel(c,'tempest_'+at.findLast(l=>n>=l),true));}return c;};
  const c=grown(40),other=CH.newCharacter({id:'player',name:'P',race:'human',sex:'m',cls:'fighter'});
  const swing=(who,id,attr,n)=>CH.derived({...who,equip:{...who.equip,main:id,off:null},attrs:{...who.attrs,[attr]:who.attrs[attr]+n}});
  for(const id of Object.keys(ITEMS).filter(i=>ITEMS[i].weapon?.sword)){
    const base=swing(c,id,'str',0),int=swing(c,id,'int',10);
    assert.equal(int.atkFlat-base.atkFlat,bothArms(ITEMS[id].weapon)?10:5,id); // (a two-handed one has both arms behind it)
    assert.ok(Math.abs(int.acc-base.acc-10)<1e-9,id);
    for(const a of ['str','dex','wis']){assert.equal(swing(c,id,a,10).atkFlat,base.atkFlat,id+a);assert.equal(swing(c,id,a,10).acc,base.acc,id+a);}
    assert.ok(base.prof,id+' trained');
    const use=(who)=>CH.itemStats(ITEMS[id],1,who).find(r=>r.label==='Damage uses').value;
    assert.equal(use(c),'Intelligence (Rimuru)');assert.ok(!/Int/.test(use(other)));
  }
  // nobody else's swords change, nor his other weapons
  assert.equal(swing(other,'katana_steel','int',10).atkFlat,swing(other,'katana_steel','int',0).atkFlat);
  assert.equal(swing(c,'mace_crude','int',10).atkFlat,swing(c,'mace_crude','int',0).atkFlat);
  assert.equal(AG.autoProfile(c),'spellsword');
  // with a sword in hand only a better sword will do, whatever staves, daggers and maces the pack has
  const A=AG.autoCfg({}),pack=['staff_magus','staff_winter','viper_fang','mace_crude','katana_steel','shortsword_crude'].map(id=>({id,n:1}));
  const to=(who,inv)=>AG.planEquip([who],inv,A).rows[0].to.main;
  c.equip.main='shortsword_crude';
  assert.equal(to(c,pack),'katana_steel');
  c.equip.main='katana_steel';
  assert.equal(to(c,pack.filter(x=>!ITEMS[x.id].weapon.sword)),'katana_steel');
  assert.equal(AG.gearFor(c,pack,A).get('staff_magus').gain,0);
  assert.equal(AG.explainGain(c,A,'staff_magus'),null);
  assert.ok(!AG.upgradesIn([c],pack,A).has('staff_magus'));
  // a staff he was given is not put away for a sword that makes him weaker (the owner, of the Aeonwell: "why does the auto equip suggest this")
  for(const hand of ['staff_magus',null]) for(const share of [false,true]){
    c.equip.main=hand;const r=AG.planEquip([c],pack,A,share).rows[0];
    assert.ok(r.after>=r.before,`${hand} ${share}`);if(hand)assert.match(ITEMS[r.to.main].kind,/staff/);
  }
  c.equip.main='katana_steel';
  // the player can still choose another profile for him
  A.chars.rimuru.profile='arcanist';
  assert.match(ITEMS[to(c,pack)].kind,/staff/);
});

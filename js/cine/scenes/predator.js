import { compileScene } from '../compile.js';
import { BLOCKS } from '../../data/blocks.js';

export function predator(pos,yaw,preset) {
  return compileScene({id:'predator',title:'The smallest hunter',actors:{
    slime:{name:'Rimuru',model:'rimuru',at:[0,0],face:yaw},
    prey:{model:'wolf',at:[1.15,0],state:'dead'}
  },sequences:[{id:'first',steps:[
    {do:'camera',shot:'orbit',on:'slime',height:1.1,dist:3.2,angle:-20,speed:9},
    {do:'say',who:'slime',text:'Sage, what was that howl doing to my legs? I don’t even have legs.',dur:3.5},
    {do:'act',who:'slime',anim:'raise',dur:1.6,block:false},
    {do:'fx',kind:'charge',at:'slime',color:'#60caff',life:1.5},
    {do:'move',who:'prey',to:[0,0],dur:.8},
    {do:'remove',who:'prey'},
    {do:'fx',kind:'ring',at:'slime',color:'#adfaff',size:1.5,life:.7},
    {do:'wait',secs:.9},
    ...(preset==='rimuru'?[]:[{do:'transform',who:'slime',into:preset,fx:'flash',color:0x78dfff}]),
    {do:'say',who:'slime',text:preset==='rimuru'?'Hey! Give me a little room. I can talk.':'Oh, hi. Is this shape easier to talk to?',dur:2.8}
  ]}]},{origin:{x:pos.x,z:pos.z}});
}
export function meetRimuru(g, invited=false) {
  if(g.S.player.metTempest || g.cinema || g.city || g.tomb || g.mode!=='explore' || g.ui.modalOpen()) return;
  const e=g.entities.npc.get('rimuru'),n=g.S.npcs.rimuru;
  if(!e?.model.visible || !n?.alive || !n.traveler || e.talking) return;
  const p=g.player.body.pos,f=e.body.pos,x=p.x-f.x,y=p.y-f.y,z=p.z-f.z,d=Math.hypot(x,y,z);
  if(d>10 || d<.1 || Math.abs(y)>3 || (!invited && d>2 && x*Math.sin(g.camera.yaw)+z*Math.cos(g.camera.yaw)<.55*d)) return;
  if(g.world.raycast(f.x,f.y+.6,f.z,x/d,y/d,z/d,d,b=>BLOCKS[b]?.solid)) return;
  if(!invited && g.coop?.online) return g.coop.tempestIntro.request();
  const scene=predator(f,Math.atan2(x,z)*180/Math.PI,invited?.preset||n.preset);
  e.talking=e.sceneHidden=true;
  e.model.visible=false;
  const P=g.playCinema(scene,{eventId:'predator',onEnd:({skipped})=>{
    g.S.player.metTempest=true;
    e.talking=e.sceneHidden=false;
    if(e.model) e.model.visible=true;
    if(skipped && P.tempestId && !P.tempestRemote && g.coop?.online)
      g.coop.tempestIntro.command(P.tempestId,true);
    if(!g.S.coop && d<=3 && g.entities.npc.get(n.id)===e && n.traveler) g.talkTo(n,e);
  }});
  if(invited){
    P.tempestId=invited.id;
    if(invited.time>.05) P.seek(invited.time);
    P.onAdvance=time=>g.coop.tempestIntro.command(invited.id,false,time);
  }
}

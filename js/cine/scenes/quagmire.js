import { compileScene } from '../compile.js';
import { BLOCKS } from '../../data/blocks.js';

export function quagmire(pos,yaw,preset='rudeus') {
  return compileScene({id:'quagmire',title:'A little too much rain',actors:{
    rudy:{name:'Rudeus',model:preset,at:[0,0],face:yaw},
    wolf:{model:'wolf',at:[0,5]}
  },sequences:[{id:'first',steps:[
    {do:'camera',shot:'orbit',on:'rudy',height:2.1,dist:5,angle:55,speed:6},
    {do:'move',who:'wolf',to:[0,2],dur:.8},
    {do:'act',who:'rudy',anim:'raise',dur:1,block:false},
    {do:'fx',kind:'ring',at:'wolf',color:'#996337',size:2,life:1},
    {do:'say',who:'rudy',text:'Easy. I only need you to stay put until the cart gets past.',dur:3},
    {do:'move',who:'wolf',to:[0,7],dur:1},
    {do:'remove',who:'wolf'},
    {do:'say',who:'rudy',text:'Oh. The cart’s stuck too. Could you give me a hand?',dur:3}
  ]}]},{origin:{x:pos.x,z:pos.z}});
}
export function meetRudeus(g, invited=false) {
  if(g.S.player.metGreyrat || g.cinema || g.city || g.tomb || g.mode!=='explore' || g.ui.modalOpen()) return;
  const e=g.entities.npc.get('rudeus'),n=g.S.npcs.rudeus;
  if(!e?.model.visible || !n?.alive || !n.traveler || e.talking) return;
  const p=g.player.body.pos,f=e.body.pos,x=p.x-f.x,y=p.y-f.y,z=p.z-f.z,d=Math.hypot(x,y,z);
  if(d>10 || d<.1 || Math.abs(y)>3 || (!invited && d>2 && x*Math.sin(g.camera.yaw)+z*Math.cos(g.camera.yaw)<.55*d)) return;
  if(g.world.raycast(f.x,f.y+.6,f.z,x/d,y/d,z/d,d,b=>BLOCKS[b]?.solid)) return;
  if(!invited && g.coop?.online) return g.coop.greyratIntro.request();
  const scene=quagmire(f,Math.atan2(x,z)*180/Math.PI,invited?.preset||n.preset);
  e.talking=e.sceneHidden=true;
  e.model.visible=false;
  const P=g.playCinema(scene,{eventId:'quagmire',onEnd:({skipped})=>{
    g.S.player.metGreyrat=true;
    e.talking=e.sceneHidden=false;
    if(e.model) e.model.visible=true;
    if(skipped && P.tempestId && !P.tempestRemote && g.coop?.online)
      g.coop.greyratIntro.command(P.tempestId,true);
  }});
  if(invited){
    P.tempestId=invited.id;
    if(invited.time>.05) P.seek(invited.time);
    P.onAdvance=time=>g.coop.greyratIntro.command(invited.id,false,time);
  }
}

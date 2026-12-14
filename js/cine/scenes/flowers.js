import * as T from '../../../vendor/three/three.module.min.js';
import { compileScene } from '../compile.js';
import { BLOCKS } from '../../data/blocks.js';

export function flowers(pos,yaw) {
  return compileScene({id:'flowers',title:'What lasts',actors:{
    mage:{name:'Frieren',model:'@frieren',at:[0,0],face:yaw}
  },sequences:[{id:'first',steps:[
    {do:'camera',shot:'close',on:'mage',angle:-18,dist:3.4},
    {do:'say',who:'mage',text:'I thought I’d forgotten the shade of yellow she liked.',dur:2.8},
    {do:'camera',shot:'orbit',on:'mage',angle:18,speed:-9,dist:4.35,height:2.15,blend:.8},
    {do:'act',who:'mage',anim:'raise',dur:1.3,block:false},
    {do:'fx',kind:'charge',at:'mage',color:'#fce587',life:1.1},
    {do:'wait',secs:1},
    ...[1,2,3].flatMap(r=>[
      {do:'fx',kind:'ring',at:'mage',y:.12,color:'#ffe486',size:r,life:.85,radiusStep:r},
      {do:'wait',secs:.45}]),
    {do:'wait',secs:1.1},
    {do:'camera',shot:'close',on:'mage',angle:-30,dist:2.75,blend:.7},
    {do:'say',who:'mage',text:'There. Flamme always said I made them a little too pale.',dur:3.1},
  ]}]},{origin:{x:pos.x,z:pos.z}});
}

// Keep the bloom visible during chunk rebuilds and on stone. One draw call,
// also used in shared worlds where the local cutscene must not edit terrain.
function bouquet(scene, world, origin) {
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), 64*7);
  mesh.count=0;
  mesh.frustumCulled=false;
  scene.add(mesh);
  const part=new T.Object3D();
  const box=(x,y,z,w,h,d,color)=>{
    part.position.set(x,y,z);
    part.scale.set(w,h,d);
    part.updateMatrix();
    mesh.setMatrixAt(mesh.count,part.matrix);
    mesh.setColorAt(mesh.count++,new T.Color(color));
  };
  let shown=0;
  return {
    wave(r) {
      if(shown>=r) return;
      shown=r;
      for(let i=0;i<r*10;i++){
        const a=i*2.39996, radius=r-.4+.22*Math.sin(i*5);
        const x=origin.x+radius*Math.cos(a),z=origin.z+radius*Math.sin(a);
        const y=world.surfaceY(Math.floor(x),Math.floor(z),origin.y,1,2);
        if(y==null || Math.abs(y-origin.y)>1.4) continue;
        const h=.18+.12*Math.abs(Math.sin(i*9)), col=i%5===0?0xfff5dc:0xffcb35;
        box(x,y+h/2,z,.025,h,.025,0x519039);
        box(x+.035,y+h*.6,z,.09,.032,.06,0x85bc4d);
        box(x,y+h,z,.075,.07,.075,0xdc8120);
        for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) box(x+dx*.064,y+h+.014,z+dz*.064,.073,.05,.073,col);
      }
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
    },
    dispose() {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
    }
  };
}

export function meetGuest(g, bloom) {
  if(g.S.player.metFlowers || g.cinema || g.city || g.tomb || g.mode!=='explore' || g.ui.modalOpen()) return;
  const e=g.entities.npc.get('frieren');
  if(!e || !e.model.visible || !g.S.npcs.frieren?.alive) return;
  const p=g.player.body.pos, f={...e.body.pos};
  const dx=p.x-f.x, dz=p.z-f.z, dy=p.y-f.y, d=Math.hypot(dx,dy,dz);
  if(d>11 || d<.1 || Math.abs(dy)>4) return;
  const yaw=g.camera.yaw;
  if(d>2 && dx*Math.sin(yaw)+dz*Math.cos(yaw)<.55*Math.hypot(dx,dz)) return;
  if(g.world.raycast(f.x,f.y+1.2,f.z,dx/d,dy/d,dz/d,d,b=>BLOCKS[b]?.solid)) return;
  const scene=flowers(f,Math.atan2(dx,dz)*180/Math.PI);
  e.sceneHidden=true; e.model.visible=false;
  e.talking=true;
  const field=bouquet(g.r.scene,g.world,f);
  g.playCinema(scene,{eventId:'flowers',onStep:s=>{
    if(s.radiusStep) field.wave(s.radiusStep);
  },onEnd:()=>{
    field.dispose();
    if(!g.S.coop) bloom(g.world,f);
    g.S.player.metFlowers=true;
    e.sceneHidden=false; if(e.model) e.model.visible=true;
    e.talking=false;
  }});
}

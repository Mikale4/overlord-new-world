import {tailor,rightHanded} from './tailor.js';
// Brain Unglaus. Each joint uses quarter-block coordinates.
import {Mesh} from '../../vendor/three/three.module.min.js';
import {oval,strand} from './voxelShapes.js';
const {abs,round:r,sqrt}=Math, sides=[-1,1];
const skin=0xefbc8e, shadow=0xb57959, navy=0x112958, blue=0x204d94, light=0x4274bc,
  shirt=0x242835, seam=0x161823, hide=0x60331f, boot=0x40231d, trim=0x9d552b,
  brass=0xd39a45, steel=0xd3cabb, linen=0xc2a682, ink=0x271c23;

function band(g,c,y,h,w,d=w){
  for(let x=-w;x<=w;x++){
    const z=r(d*sqrt(1-(x/(w+.5))**2));
    g.box(x,y,-z,x,y+h-1,z,c);
  }
}
function buckle(g,x,y,z,w,h){
  g.box(x-w,y-h,z,x+w,y+h,z,steel).box(x-w+1,y-h+1,z,x+w-1,y+h-1,z,boot)
    .box(x,y,z+1,x+w,y,z+1,steel);
}
function face(g){
  oval(g,navy,0,15,-2,14,15,14);
  oval(g,skin,0,13,3,12,13,10);
  for(let y=0;y<=20;y++){
    const w=Math.min(11,4+y);
    g.box(-w,y,4,w,y,12,skin);
    if(y<6)g.set(w-1,y,13,shadow).set(1-w,y,13,shadow);
  }
  for(const s of sides){
    g.box(s*3,10,13,s*8,12,13,0xfff4df).box(s*4,10,14,s*6,12,14,0x493437)
      .set(s*4,12,15,steel).set(s*5,11,15,ink);
    strand(g,ink,[s*2,12,14],[s*9,13,14]);
    strand(g,navy,[s*2,13,14],[s*7,16,14,1],[s*9,16,14,0]);
    oval(g,skin,s*12,10,2,2,3,2);
    // Stagger the waves around the crown, temples and nape.
    for(let i=0;i<6;i++){
      const x=s*Math.min(13,4+i*3),z=-14+i*4,end=(i%3)*2-4;
      strand(g,i%2?blue:navy,[s*2,28,-2,3],[x*.82,24,z*.8,4],[x,16,z,3],
        [x-s,10,z,3],[x+s,4,z-1,2],[x,end,z-4,0]);
      strand(g,blue,[s*2,30,-2,1],[x*.85,26,z*.9,2],[x+s*2,17,z,2],[x+s,10,z,1],[x+s*3,4,z-2,0]);
    }
    for(let i=0;i<2;i++){
      const x=s*(9+3*i);
      strand(g,blue,[s*2,28,4,3],[x,24,9,3],[x+s*2,17,12,2],[x,10,12,1.5],[x+s*2,4-i*5,11,0]);
      strand(g,light,[s*3,30,6],[x,26,11,1],[x+s*2,18,14,0]);
    }
  }
  strand(g,blue,[4,28,7,3],[-3,23,12,3],[-1,18,14,2],[-2,12,15,0]);
  strand(g,light,[4,28,10],[-4,23,15],[-2,18,16]);
  g.box(0,7,13,0,10,14,skin).set(0,7,15,shadow).box(-3,4,13,2,4,13,boot).set(3,5,13,boot);
  for(let x=-4;x<=4;x+=2)g.set(x,abs(x)%3,13,0x815741);
}
function torso(g){
  band(g,skin,38,9,6);
  for(let y=0;y<=42;y++){
    band(g,shirt,y,1,Math.min(18,13+r(abs(y-11)*.21)),9);
    if(y>=34)g.box(34-y,y,7,y-34,y,10,skin);
  }
  for(const s of sides){
    strand(g,trim,[s*3,34,10,1],[s*11,44,6,2],[s*13,46,-6,2],[0,46,-9,2]);
    strand(g,0x732420,[s*6,44,6],[s*4,39,11],[0,34,11]);
    strand(g,seam,[s*2,24,10],[s*11,25,8],[s*15,27,5]);
    strand(g,0x363949,[s*2,11,10],[s*11,15,6]);
  }
  g.box(0,24,10,0,33,10,seam).box(-1,33,12,1,35,12,steel);
  for(const y of [26,31])oval(g,steel,1,y,11,1);
  for(let x=-15;x<=15;x++){
    const z=r(11*sqrt(1-(x/16)**2)),y=4+r(x*.24);
    for(const s of sides)g.box(x,y,s*z-2,x,y+5,s*z+2,hide).set(x,y+5,s*(z+2),trim);
  }
  buckle(g,3,7,14,4,3);
}
function arm(g,s){
  oval(g,skin,0,-16,0,6,11,6);
  oval(g,skin,0,-24,0,5,8,5);
  oval(g,shirt,0,-4,0,8,8,8);
  band(g,trim,-11,2,7);
  if(s>0)band(g,hide,-16,2,6);
  band(g,boot,-35,10,5);
  for(const y of [-35,-26])band(g,steel,y,1,5);
  oval(g,skin,0,-39,1,4,5,4);
  oval(g,skin,-s*3,-38,4,2,3,2);
}
function leg(g,s){
  band(g,linen,-26,29,7,8);
  oval(g,linen,0,-24,1,7,5,8);
  strand(g,0x987859,[-s*5,-20,6],[s*2,-23,9]);
  g.box(s*5,-9,-6,s*7,3,6,hide);
  band(g,hide,-9,4,7,9);
  buckle(g,0,-7,10,3,2);
  for(let y=-18;y<-10;y+=3){
    band(g,trim,y,3,7,8);
    strand(g,hide,[-6,y,5],[0,y+1,9],[6,y+2,5]);
  }
  band(g,boot,-46,19,5,6);
  for(let y=-40;y<-28;y+=6)for(const a of sides)
    strand(g,linen,[a*5,y,3],[0,y+3,7],[-a*5,y+6,3]);
  band(g,steel,-43,3,5,6);
  oval(g,boot,0,-45,4,5,3,10);
  g.box(-4,-48,-5,4,-47,12,ink);
}
function handle(g){
  band(g,hide,-10,20,2);
  for(let y=-8;y<=8;y+=4)for(const s of sides)g.set(s*3,y,0,linen).set(0,y,s*3,linen);
  band(g,steel,-11,2,2);
  band(g,steel,9,2,5,4);
  band(g,boot,10,1,4,3);
}
export function brain(root,battle,Grid,cached,cell){
  const u=root.userData,R=u.rig;
  const part=tailor(R,meshPart,'brain',cell);
  function meshPart(j,key,draw){
    const geo=cached('brain:'+key,()=>{
      const g=new Grid();draw(g);return g.geometry(-.5,0,-.5,cell,true);
    });
    const m=new Mesh(geo,u.mat);j.add(m);return m;
  }
  for(const j of [R.head,R.torso,R.armL,R.armR,R.legL,R.legR])
    for(const m of [...j.children])if(m.isMesh)j.remove(m);
  part(R.head,'head',face);
  part(R.torso,'shirt',torso);
  for(const s of sides){
    const j=s<0?R.armL:R.armR;
    part(j,'arm'+s,g=>arm(g,s));
    part(s<0?R.legL:R.legR,'leg'+s,g=>leg(g,s));
  }
  const sheath=part(R.hips,'sheath',g=>{
    for(let y=11;y<=70;y++){
      const z=-r(((y-11)/26)**2); // (it bends away from the edge, which is at +z)
      g.box(-2,y,z-2,2,y,z+2,y<14||y>68?steel:0xeee4cf);
      for(let x=-2;x<=2;x++)if((y+x)%13<3)g.box(x,y,z-2,x,y,z+2,brass);
    }
  });
  sheath.scale.set(.85,.9,.85);
  sheath.position.set(11*cell,8*cell,14*cell);
  sheath.rotation.x=-2.1;
  const grip=part(sheath,'grip',handle);
  const sword=part(R.rHand,'katana',g=>{
    handle(g);
    for(let y=11;y<=70;y++){
      const z=-r(((y-11)/26)**2);
      g.box(-1,y,z-1,1,y,z+1,0x8999ae).box(-1,y,z+2,1,y,z+2,0xf5fcff);
    }
    strand(g,steel,[0,70,-4,1],[0,74,-5,0]);
  });
  sword.rotation.x=Math.PI/2; // weapon axis follows the rig's local +Z
  sword.userData.wfx='main';
  sword.visible=battle;grip.visible=!battle;
  u.brain={grip,sword,battle};
  rightHanded(R);
  u.weapon='katana';u.metal='steel';u.height=124*cell*R.scale;
  return root;
}

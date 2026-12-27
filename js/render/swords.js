// Swords of Darkness. Quarter-block costume grids on the articulated folk pivots.
import {Mesh} from '../../vendor/three/three.module.min.js';
import {tailor,rightHanded,holdPole,brow} from './tailor.js';
import {oval,strand} from './voxelShapes.js';
const {abs,round:r,sin,cos,sqrt}=Math, sides=[-1,1];
const ink=0x24202a, leather=0x482c25, brass=0xc79454, steel=0xaabac9, ivory=0xeee1d5,
  red=0x942f2f, olive=0x636038, tan=0xc59a70, green=0x516938;
const looks={
  peter:[0xc38548,0xf1b86e,0xffdbb6,0x335f99,0x975028,'sword',1],
  lukrut:[0xe3ab41,0xffdf76,0xffdabe,0x6d4c38,red,'bow',1.02],
  dyne:[0xa69853,0xd4c377,0xe4b18c,leather,0x645e41,'staff',1.04],
  ninya:[0x603733,0x864b3d,0xffded0,0x5ca6cd,0xc2afa2,'staff',.83]
};
export const isSwordMember=id=>Object.hasOwn(looks,id);
function band(g,c,y,h,w,d=w){
  for(let x=-w;x<=w;x++){
    const z=r(d*sqrt(1-(x/(w+.5))**2));
    g.box(x,y,-z,x,y+h-1,z,c);
  }
}
function buckle(g,x,y,z){
  g.box(x-3,y-2,z,x+3,y+2,z,steel).box(x-2,y-1,z+1,x+2,y+1,z+1,leather).set(x,y,z+2,steel);
}
function portrait(g,{hair,lit,skin,eye,P,L,D,N}){
  oval(g,hair,0,15,-2,13,14,13);
  oval(g,skin,0,12,3,11,12,10);
  for(let y=0;y<21;y++){
    const w=Math.min(10,(D?7:N?5:3)+y);
    brow(g,skin,y,w);
  }
  for(const s of sides){
    oval(g,skin,s*11,10,1,2,3,2);
    if(D){
      strand(g,leather,[s*3,10,14],[s*6,11,14],[s*9,10,14]);
      strand(g,hair,[s*10,10,10,2],[s*8,2,12,2],[s*3,-1,13,2],[0,-2,13,2]);
      strand(g,lit,[s,6,14,1],[s*6,5,14,1],[s*8,2,14]);
    }else{
      const y=N?8:10;
      g.box(s*3,y,13,s*8,13,13,ivory).box(s*4,y,14,s*7,12,14,eye)
        .box(s*5,y+1,15,s*6,12,15,ink).set(s*4,12,16,0xffffff);
      strand(g,ink,[s*2,12,14],[s*5,13,15],[s*8,13,15],[s*9,12,14]);
      if(!L)for(const x of [6,8])g.set(s*x,7,13,0xde9980);
    }
    strand(g,D?hair:leather,[s*3,15,14],[s*6,16,14],[s*9,15,13]);
    if(D){
      for(let i=0;i<5;i++){
        const z=6-5*i,x=s*(i===4?6:12);
        strand(g,i%2?lit:hair,[0,26,0,3],[x,21,z,4],[x-s,12,z,3],[x+s*2,5,z-2,3],[x,-5,z-5,0]);
      }
      strand(g,lit,[s*2,25,10,2],[s*6,21,13,1],[s*5,14,15,0]);
    }else for(let i=0;i<5;i++){
      const z=7-i*4;
      strand(g,i%2?hair:lit,[s*8,20,z,3],[s*12,17,z,2],[s*(L?18:13),L?12-i:12,z-5,0]);
    }
  }
  if(!D)for(let i=-3;i<=3;i++)for(let j=0;j<4;j++){
    const x=i*3,y=25-abs(i)+j%2,z=9-6*j;
    strand(g,(i+j)%3?hair:lit,[x,y-2,z,3],[x+2,y+2,z,2],[x+(P?-4:N?(i%2?3:-3):5),y+(N?4:6)+(i+j)%3,z-4,0]);
    if(N&&!j)strand(g,hair,[x,23,10,2],[x+(i%2?2:-2),16+abs(i),14,0]);
    if(P&&!j)for(const k of [0,1.5])strand(g,k?lit:hair,[x+k,26,7,2],[x+k,22,12.5,1.8],[x+k-2.5,16.5+(i*3+k*2+30)%3,14.4,0]);
  }
  if(L||D){
    band(g,L?0x712126:green,19,L?3:2,14,14);
    if(L){
      strand(g,lit,[7,24,11,2],[-4,18,15,2],[-11,10,14,0]);
      strand(g,lit,[7,23,12,2],[11,14,13,1],[10,6,13,0]);
    }
  }
  if(D)oval(g,lit,0,0,14,2,4,1);
  g.set(0,7,14,0xc58a6a).box(-2,4,14,2,4,14,0x88483c);
  if(!D)g.set(3,5,14,leather);
  if(L)g.box(-2,5,14,2,5,14,ivory).set(4,6,14,leather);
}
function jacket(g,{P,L,D,N,coat}){
  const depth=D?13:9;
  for(let y=D?-9:0;y<43;y++){
    const w=D?21-r(y*.05):r((N?11:13)+abs(y-10)*.17);
    band(g,coat,y,1,w,depth);
  }
  band(g,ink,40,8,6);
  for(const s of sides){
    strand(g,P?brass:L?tan:D?ivory:ink,[0,31,depth+1,1],[s*11,42,6,2],[s*12,46,-5,2],[0,45,-10,2]);
    if(P){
      strand(g,brass,[0,33,10,1],[0,10,10,1],[s*13,4,6,1]);
      strand(g,0x61331d,[s*7,35,9],[s*11,25,7],[s*10,12,7]);
    }
    if(N){
      strand(g,leather,[s*4,36,11,1],[s*13,27,10,1]);
      strand(g,red,[0,30,12],[s*3,20,12]);
    }
    if(D)strand(g,0x403b26,[s*12,36,12],[s*11,19,12],[s*16,17,9]);
  }
  if(P||D)for(const y of D?[22,29]:[16,28]){
    g.box(-10,y-2,depth,8,y+2,depth+1,0x32231e);
    buckle(g,P?-7:-2,y,depth+2);
    g.box(-10,y-2,-depth,10,y+2,-depth-1,leather);
  }
  if(L){
    for(let x=-12;x<=12;x++){
      const z=11-r(x*x/40);
      g.box(x,19+r(abs(x)*.4),z,x,31,z,0x744025).set(x,31,z+1,tan);
      if(x%5===0)g.box(x,23,z+1,x,30,z+1,leather);
    }
    strand(g,ink,[-17,41,7,2],[-7,30,13,2],[8,8,12,2]);
    band(g,green,2,10,14,10);
  }
  if(N||D){
    band(g,N?ink:ivory,37,8,12,11);
    strand(g,N?0x383039:0xcdbab2,[-11,42,6],[0,37,12],[11,43,6]);
  }
  oval(g,steel,0,34,depth+3,4,2,1);g.box(-2,34,depth+4,1,34,depth+4,ivory);
  band(g,leather,4,5,D?22:15,depth+1);buckle(g,1,6,depth+2);
  if(D)for(let i=0;i<3;i++){
    const x=4+i*7;
    strand(g,leather,[x,5,14],[x,-6,15,1]);
    oval(g,0xb18c71,x,-9,15,3,5,3);oval(g,tan,x,-5,15,3,1,3);
  }
  if(P||N){
    const x=N?-9:-15;
    g.box(x-5,-9,5,x+4,5,12,N?0x994926:0x73503d).box(x-5,-3,12,x+4,4,13,leather);
    oval(g,brass,x,-3,14,1);
  }
  if(N){
    g.box(-6,-19,7,6,2,10,ink).box(-5,-17,10,5,2,11,coat);
    oval(g,0xa9755f,13,-5,8,4,7,4);band(g,ink,40,5,12,11);
  }
}
function cape(g){
  for(let y=-39;y<=39;y++){
    const w=22+r((39-y)*.13);
    for(let x=-w;x<=w;x++){
      const z=r(-13-(39-y)*.13+10*(x/w)**2+1.4*cos(x*.6));
      g.box(x,y,z,x,y,z+2,cos(x*.6)<-.65?0x956e51:tan);
    }
  }
  for(const s of sides)strand(g,tan,[s*5,39,6,3],[s*17,36,5,5],[s*23,31,-2,3]);
}
function arm(g,s,{P,L,D,N,skin,coat}){
  const cloth=N?ink:L?0x635963:ivory;
  strand(g,cloth,[0,0,0,6],[0,-17,0,D?7:5],[0,-35,2,4]);
  if(P)for(const x of [-3,0,3])strand(g,0xc3b1a9,[x,-8,5],[x,-18,5],[x,-23,4]);
  if(!N){
    const c=D?olive:P?0x64504a:s<0?0x703b21:red;
    oval(g,c,0,-4,0,D?11:9,8,8);
    oval(g,c,s*2,-9,0,D?11:9,4,8);
    strand(g,L?brass:D?0x363426:leather,[-7,-11,4],[0,-12,8],[8,-11,4]);
  }else oval(g,tan,0,-3,0,8,8,7);
  band(g,D?olive:N?ink:0x774126,-35,13,5,6);
  for(const y of [-35,-26])band(g,N?ivory:leather,y,2,6);
  oval(g,D?0x86604d:skin,0,-39,2,4,5,4);
  if(P||L)band(g,leather,-40,4,4,5);
}
function leg(g,{P,L,D,N}){
  const pants=P?0x8e5940:D?0x674132:ink,boot=P?0xdac2ad:L?leather:0x362324;
  for(let y=-25;y<=1;y++){
    const w=(D?8:7)-(y<-14?1:0);
    band(g,pants,y,1,w,7);
  }
  strand(g,L||N?0x403342:0x553322,[-6,-12,4],[3,-16,7],[6,-16,4]);
  strand(g,L||N?0x443940:0x865640,[-5,-21,5],[2,-19,7]);
  oval(g,pants,0,-23,0,7,5,7);
  band(g,boot,-46, L?27:21,5,6);
  band(g,leather,L?-25:-35,6,7);
  if(P){
    oval(g,brass,0,-22,6,6,7,3);oval(g,leather,0,-22,8,5,5,3);
    band(g,ivory,-36,1,6);
  }
  if(L){
    oval(g,leather,0,-21,0,8,6,8);band(g,brass,-25,2,7);
    strand(g,tan,[2,-27,6],[2,-44,6]);
  }
  oval(g,boot,0,-44,4,5,3,7);
  band(g,P?0xc09f85:leather,-42,2,5,6);
  g.box(-5,-48,-5,5,-44,11,boot).box(-5,-48,-5,5,-48,11,ink);
  if(N)for(const y of [-35,-40,-44])band(g,brass,y,2,6);
}
function bow(g){
  for(const s of sides){
    strand(g,0x935931,[0,0,0,2],[0,s*17,1,2],[0,s*31,-9,1],[0,s*40,-10,1]);
    strand(g,ivory,[0,0,-13],[0,s*40,-10]);
  }
  band(g,leather,-5,10,2);
}
function blade(g){
  band(g,leather,-8,16,2);
  oval(g,brass,0,-9,0,2);
  g.box(-8,7,-1,8,9,1,brass);
}
function equipment(R,p,part,cell,u){
  const {P,L,N}=p,travel=[],combat=[];
  if(P||L){
    const sheath=part(R.hips,'sheath',g=>{
      g.box(-3,-48,-2,3,0,2,ink);
      strand(g,brass,[3,0,2],[3,-47,2],[0,-50,1]);
      band(g,brass,-2,3,3);
    });
    sheath.position.set(.17,.02,.07);sheath.rotation.x=.58;
    if(L)sheath.scale.multiplyScalar(.68);
    const hilt=part(sheath,'hilt',blade);
    hilt.rotation.x=Math.PI;hilt.position.y=9*cell;
    if(P){
      travel.push(hilt);
      const sword=part(R.rHand,'steel',g=>{
        blade(g);g.box(-2,10,-1,2,54,1,steel).box(0,10,2,0,54,2,ivory);
        strand(g,steel,[0,54,0,2],[0,59,0,0]);
      });
      sword.rotation.x=Math.PI/2;sword.userData.wfx='main';
      const shield=part(R.lHand,'kite',g=>{
        for(let y=-20;y<=15;y++){
          const w=Math.min(13,r((20+y)*.8),29-y);
          g.box(-w,y,4,w,y,6,brass);
          if(w>1)g.box(1-w,y,7,w-1,y,7,leather);
        }
        oval(g,steel,0,2,8,4,4,2);
      });
      shield.rotation.y=-Math.PI/2; // on the outside of the forearm; turned to the foe in a fight (models.js faceShield)
      combat.push(sword,shield);
    }else{
      const quiver=part(R.torso,'quiver',g=>{
        band(g,leather,-23,46,5);
        for(const y of [-23,21])band(g,tan,y,3,6);
        for(const x of [-3,0,3])g.box(x,22,0,x,37,0,tan).box(x-1,30,0,x+1,36,0,ivory);
      });
      quiver.position.set(0,.24,-.2);quiver.rotation.z=.49;
      const back=part(R.torso,'bow',bow);
      back.position.set(0,.26,-.28);back.rotation.order='ZXY';back.rotation.z=.83;back.rotation.y=-1.57;
      back.scale.y=1.26;
      travel.push(back);
      const held=part(R.lHand,'bow',bow);
      held.userData.wfx='main';combat.push(held);
    }
  }else{
    const staff=part(R.rHand,'staff',g=>{
      g.box(-1,-47,-1,1,43,1,N?0xb79885:0x71452a);
      if(N){
        for(let i=0;i<80;i++)oval(g,0xc5ada1,6*cos(i*.08),49+6*sin(i*.08),0,1.6);
        band(g,steel,39,3,2);
      }else{
        strand(g,leather,[0,39,0,2],[5,48,0,2],[0,53,0,2],[-5,50,0,1]);
        oval(g,green,0,47,0,3);
      }
    });
    staff.userData.wfx='main';
    holdPole(R,staff);
    if(N)R.splay=-.23;
  }
  for(const m of combat)m.visible=false;
  u.swords={travel,combat};
}
export function swords(root,id,Grid,cached,cell){
  const [hair,lit,skin,eye,coat,weapon,scale]=looks[id];
  const p={hair,lit,skin,eye,coat,P:id==='peter',D:id==='dyne',N:id==='ninya',L:id==='lukrut'};
  const u=root.userData,R=u.rig;
  R.body.scale.setScalar(scale);R.scale=scale;
  const part=tailor(R,(joint,key,draw)=>{
    const geo=cached('swords:'+id+':'+key,()=>{
      const g=new Grid();draw(g);return g.geometry(-.5,0,-.5,cell,true);
    });
    const m=new Mesh(geo,u.mat);joint.add(m);return m;
  },p.D?'momon':'brain',cell);
  for(const j of [R.head,R.torso,R.armL,R.armR,R.legL,R.legR])
    for(const m of [...j.children])if(m.isMesh)j.remove(m);
  part(R.head,'portrait',g=>portrait(g,p));
  part(R.torso,'jacket',g=>jacket(g,p));
  if(p.N)R.trail=part(R.torso,'cloak',cape);
  for(const s of sides){
    part(s<0?R.armL:R.armR,'arm'+s,g=>arm(g,s,p));
    part(s<0?R.legL:R.legR,'leg',g=>leg(g,p));
  }
  equipment(R,p,part,cell,u);
  rightHanded(R);
  u.weapon=weapon;u.shield=p.P;u.height=126*cell*scale;
  return root;
}

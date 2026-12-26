// Four costumes on the same joints. Units are quarter blocks, +Z faces forward.
import {Group,Mesh} from '../../vendor/three/three.module.min.js';
import {oval, strand} from './voxelShapes.js';
const {round:r,abs,cos,sin,PI,sqrt}=Math, sides=[-1,1];
const bone=0xefeadd, ash=0xafaab0, black=0x0b0913, robe=0x1c1b30, satin=0x32344e,
  plum=0x693b97, violet=0xa975dc, gold=0xf1bc44, light=0xffe794, brass=0x986121,
  red=0xb51b2b, blood=0x630e20, steel=0x334565, navy=0x13192b, ice=0xbacde0;
function jewel(g,x,y,z,w){
  oval(g,blood,x,y,z,w);
  oval(g,red,x,y+1,z+1,w*.86);
  oval(g,0xff6467,x-1,y+2,z+w-1,w*.47);
  oval(g,0xffdfcf,x-2,y+3,z+w,w*.22);
}
function face(g,masked,hood){
  const c=masked?red:bone, shade=masked?0x254a36:ash;
  oval(g,c,0,14,0,10,10,10);
  oval(g,shade,0,7,3,7,7,6);
  for(let y=0;y<18;y++){
    const w=Math.min(8,2+y,y<9?6:9);
    g.box(-w,y,5,w,y,10,c);
  }
  for(const s of sides){
    strand(g,c,[s*8,10,8,2],[s*5,7,10,1],[s*4,2,10,1],[0,0,10]);
    strand(g,black,[s*2,11,11,1],[s*6,13,10,2],[s*8,15,10]);
    strand(g,shade,[s*2,13,11],[s*6,16,10]);
    oval(g,masked?0x25bafa:0xff3643,s*5,12,13,masked?1.5:1);
    strand(g,black,[0,10,11],[s,8,11]);
    strand(g,shade,[s*6,7,11],[s*5,3,11],[s*2,1,11]);
  }
  g.box(-4,4,11,4,6,11,black);
  for(let x=-4;x<=4;x++)g.box(x,4,12,x,6,12,(_,y)=>y===5?black:x%2?bone:ash);
  // Individual teeth, split mandible and temple ridges.
  for(const s of sides){
    strand(g,shade,[s*3,14,12],[s*6,17,11],[s*7,20,8]);
    strand(g,c,[s*2,14,13],[s*6,16,12],[s*8,17,10]);
    strand(g,shade,[s*8,10,11],[s*6,9,12],[s*5,7,12]);
    strand(g,masked?0x48885d:ash,[s*4,3,12],[s*2,1,12],[0,0,12]);
    g.set(s*5,12,14,masked?0x88eeff:0xff2424);
  }
  for(let x=-4;x<=4;x+=2)g.set(x,6,13,bone).set(x,4,13,bone);
  if(!hood)return;
  oval(g,black,0,13,-5,14,14,11);
  for(let z=-14;z<=14;z++)for(let x=-17;x<=17;x++){
    const w=17-Math.max(0,-z-4),y=r(27-abs(x)*.43-abs(z)*.18);
    if(abs(x)<=w)g.box(x,y-2,z,x,y,z,z===14||abs(x)===w||abs(abs(x)-6)===0&&z<6?gold:robe);
  }
  for(const s of sides){
    strand(g,plum,[s*11,19,6,2],[s*14,2,9,3],[s*16,-7,12,2]);
    strand(g,gold,[0,25,14,1],[s*4,27,13,1]);
  }
}
function chest(g,warrior){
  for(let y=0;y<46;y+=3)oval(g,ash,0,y,-4,3,2,3);
  for(const s of sides){
    strand(g,bone,[0,39,5,2],[s*15,42,0,2],[s*21,39,0,3]);
    for(let i=0;i<6;i++){
      const y=38-i*4.5,w=12+3*sin(i*.65);
      strand(g,bone,[0,y,13,1.15],[s*8,y+2,12,1.3],[s*w,y-1,7,1.25],[s*w,y-3,0,1.1],[s*7,y-4,-6,1],[0,y-4,-5,1]);
    }
  }
  jewel(g,0,9,8,6);
  strand(g,bone,[0,38,14,2],[0,17,15,1.6],[0,5,16,0]);
  oval(g,warrior?0x36323a:gold,0,42,1,12,5,11);
  if(!warrior)for(let x=-9;x<=9;x+=3){
    const z=r(13-x*x*.04);
    g.box(x-1,39,z,x+1,44,z,brass).box(x-1,40,z+1,x,44,z+1,gold).set(x,44,z+2,light);
  }
}
function mantle(g,mask){
  for(let y=0;y<46;y++) {
    const w=r(16+y*.38);
    g.box(-w,y,-11,w,y,5,robe);
    for(let x=-w;x<=w;x++){
      const hem=25+r(abs(x)*.19),z=-13-r(2*cos(.47*x));
      g.box(x,y,z,x,y,-11,y===hem||y===hem+1?gold:y<hem?robe:satin);
    }
    if(mask)g.box(-2,y,6,2,y,7,plum);
  }
  for(let y=0;y<43;y++)for(let x=-15;x<=15;x++){
    const h=23+abs(x);
    if(y>=h)g.box(x,y,-18,x,y,-12,y===h?gold:black);
  }
  // The train flares behind the shoulders and drapes over the skirt.
  for(let y=25;y>=-46;y--) {
    const w=r(32+(25-y)*.19);
    for(let x=-w;x<=w;x++){
      const f=cos(x*16/w),z=r(-17-(25-y)*.16+14*(x/w)**2+2*f);
      if(y<-43+3*cos(x*.32))continue;
      g.box(x,y,z,x,y,z+2,y>22?gold:f>.6?black:f<-.7?satin:robe);
    }
  }
  if(!mask)chest(g,false);
  else oval(g,gold,0,42,1,12,5,11);
  for(const s of sides){
    oval(g,ash,s*26,41,0,15,10,13);
    for(let i=0;i<5;i++){
      const point=t=>[s*(27+8*t-t*t*.35),47-.98*t*t,0,10-1.85*t];
      strand(g,i%2?0xd1cdd0:bone,point(i),point(i+1));
      oval(g,ash,...point(i));
      const [x,y,z,w]=point(i);
      oval(g,0x817886,x,y,z,1.3,w+.4,w+.4);
      oval(g,bone,x+s,y,z,1,w+.7,w+.7);
      strand(g,0xfff8e8,[x,y+w*.6,w*.7],[x+s*5,y+w*.55-i*1.6,w*.6]);
    }
    oval(g,0x5e3642,s*24,47,10,10,10,6);
    jewel(g,s*24,47,10,9);
    oval(g,0xffb4a1,s*24-3,51,18,2);
    g.set(s*24-3,52,20,0xffffff);
    strand(g,ash,[s*16,38,11,1],[s*25,34,12,1],[s*34,39,10,1]);
    strand(g,bone,[s*16,39,12],[s*25,35,13],[s*34,40,11]);
    for(let i=0;i<3;i++)strand(g,brass,[s*34,26-i*4,8,1],[s*40,23-i*4,5,1],[s*41,26-i*4,0,1]);
    strand(g,plum,[s*14,49,9,3],[s*18,25,12,3],[s*14,9,14,3],[0,-4,16,2]);
    strand(g,violet,[s*15,43,13],[s*18,26,15],[s*14,9,17]);
    strand(g,gold,[s*19,30,9,1],[s*34,27,8,1],[s*39,29,4,1]);
    strand(g,bone,[s*37,43,9,1],[s*34,35,10,1],[s*36,29,10]);
  }
}
// Radial fabric folds and contrasting woven edges.
function drape(g,cape){
  for(let y=cape?40:3;y>=-47;y--){
    const t=(3-y)/50;
    for(let i=0;i<=420;i++){
      const a=(i/420-.5)*(cape?3.3:2*PI)+(cape?PI:0),f=cos(15*a+t);
      if(cape&&y<-39+4*cos(5*a))continue;
      const x=r(((cape?32:20)+t*15+f*2)*sin(a)),z=r(((cape?15:14)+t*8+f*2)*cos(a))-(cape?7:0);
      const edge=abs(abs(x)-Math.max(1,t*12-5));
      const c=cape?(f<-.35?blood:f>.83?0xc32a27:0x92202a):z>0&&edge<2?(edge<.6?plum:0x9455bb):f<-.5?black:f>.85?satin:robe;
      g.box(x-1,y,z-1,x+1,y,z+1,c);
    }
  }
  if(!cape)for(const s of sides){
    strand(g,0x472457,[s*15,9,15,2],[s*24,-12,17,2],[s*22,-30,20,2],[s*15,-40,22]);
    strand(g,violet,[s*13,10,16],[s*22,-12,18],[s*20,-30,21],[s*15,-39,22]);
  }
  if(!cape)for(const s of sides)strand(g,plum,[s*14,10,14,2],[s*23,-12,16,2],[s*21,-30,19,2],[s*15,-40,21]);
}
function staff(g){
  const path=[[0,-49,0,0],[5,-39,0,2],[-4,-30,0,3],[3,-19,0,3],[0,0,0,2],[-7,15,0,3],[6,30,0,3],[-3,42,0,3],[0,48,0,3]];
  strand(g,gold,...path);
  strand(g,light,...path.map(([x,y,z,w])=>[x-1,y,z+w]));
  strand(g,gold,[0,1,0,2],[9,12,0,2],[-5,27,0,2],[4,42,0,2],[0,48,0,3]);
  strand(g,gold,[5,10,0,2],[15,15,0,1],[17,21,0]);
  for(let y of [-31,-19,47,51,54])oval(g,y===51?brass:gold,y===-31?-4:y===-19?3:0,y,0,y<0?5:12,2,y<0?4:12);
  for(let i=0;i<3;i++)oval(g,0x217dbb,4-i,-12+i*4,2,1.5);
  for(let y of [49,53])oval(g,0x633619,0,y,0,12,1,12);
  for(const s of sides)strand(g,light,[s*6,46,9,1],[s*7,55,11,1]);
  const gems=[red,0x184bdd,0x24c7de,0x61bd4a,0xff7e19,0xc74dda,0xffdb42];
  gems.forEach((c,i)=>{
    const a=i*2*PI/7,x=r(11*sin(a)),z=r(11*cos(a));
    strand(g,gold,[0,48,0,2],[x,52,z,2],[x,58,z,3]);
    oval(g,light,x,59,z,4,2,4);
    oval(g,brass,r(x*1.18),57,r(z*1.18),3.2);
    oval(g,c,r(x*1.3),57,r(z*1.3),2.5);
    g.set(r(x*1.45),58,r(z*1.45),0xfffef2);
    for(const s of sides)g.set(x+s*2,60,z+2,black).set(x+s*2,58,z+3,bone);
  });
}
function helmet(g){
  oval(g,navy,0,12,0,12,14,12);
  for(let x=-11;x<=11;x++){
    const z=r(14-abs(x)*.6),y=r(9+abs(x)*.45);
    g.box(x,r(abs(x)*.52),0,x,y+6,z,abs(x)<2?steel:navy);
    g.box(x,y-1,z,x,y+2,z+1,black).set(x,y-2,z+1,gold).set(x,y+3,z+1,gold);
    if(abs(x)%3===0)g.box(x,4,z,x,y-3,z,black);
    g.set(x,24-r(abs(x)*.6),z,gold);
  }
  for(const s of sides)for(const y of [12,17])
    strand(g,gold,[s*11,y+2,8],[s*12,y,0],[s*9,y,-8],[0,y,-12]);
  for(const s of sides){
    strand(g,steel,[0,24,14,1],[s*6,20,11,1],[s*10,17,8]);
    strand(g,0x7692ac,[0,23,15],[s*6,19,11]);
    strand(g,steel,[s*2,1,14],[s*7,6,11],[s*10,14,9]);
    oval(g,brass,s*11,15,7,2);
    g.set(s*11,15,9,light);
  }
  strand(g,steel,[0,22,6,3],[0,27,-6,2],[0,32,-21]);
}
function plate(g){
  oval(g,0x302734,0,14,0,15,24,10);
  for(let x=-23;x<=23;x++){
    const h=r(abs(x)*.37),z=r(14-x*x*.015);
    g.box(x,20+h,-6,x,39,z,abs(x)<2?steel:navy).set(x,20+h,z+1,gold);
    g.box(x,33+h,z+1,x,40+h,z+3,red).set(x,36+h,z+4,blood);
  }
  oval(g,red,0,43,0,18,5,14);
  for(const s of sides){
    for(let i=0;i<3;i++){
      const y=6+i*5;
      strand(g,0x53404a,[s*2,y,11,1],[s*8,y+1,9,1],[s*14,y+5,6]);
      strand(g,black,[s*2,y-2,11],[s*9,y,9],[s*13,y+3,7]);
    }
    strand(g,steel,[0,21,15,1],[s*11,26,13,1],[s*18,29,10]);
    strand(g,0xe44639,[0,37,17],[s*12,41,15],[s*17,44,11]);
  }
  g.box(-4,0,12,4,4,14,brass).box(-3,1,15,3,3,15,gold).set(0,3,16,light);
  for(let i=0;i<3;i++){
    strand(g,i===1?blood:red,[0,33+i*3,14,2],[-16,37+i*3,12,4],[-32,38+i*4,4,5],[-37,35+i*4,-6,3]);
    strand(g,red,[-4,34,15,2],[-27,23+i*5,13,4],[-35,12+i*6,8,3],[-39,-18+i*5,2]);
  }
  for(const s of sides){
    strand(g,gold,[0,1,11,1],[s*14,5,9,1],[s*16,5,0,1]);
    strand(g,steel,[s*3,24,15],[s*15,29,12]);
  }
  for(let y=0;y>=-20;y--){
    const w=r(6+y*.26);
    g.box(-w,y,10,w,y,12,navy).set(-w,y,13,gold).set(w,y,13,gold).set(0,y,13,steel);
  }
}
function limb(g,s,momon,leg){
  const n=leg?48:40;
  strand(g,0x28232e,[0,0,0,leg?(momon?8:6):6],[0,-n/2,0,4],[0,-n+4,0,4]);
  if(leg){
    if(momon)oval(g,navy,0,-9,0,8,14,8);else oval(g,0x242129,0,-9,0,6,14,6);
    strand(g,momon?navy:black,[0,-25,0,momon?6:5],[0,-42,0,4],[0,-45,9,3]);
    g.box(-4,-48,-4,4,-45,10,black);
    if(momon){
      oval(g,brass,0,-23,6,6,7,4);oval(g,gold,0,-23,9,4);
      oval(g,brass,0,-23,12,3,4,1);oval(g,gold,0,-22,13,2);
      for(let j=0;j<3;j++){
        const y=-3-j*5;
        strand(g,steel,[s*2,y,9,1],[s*8,y-4,7,1],[s*10,y-5,2]);
        strand(g,0x7488a0,[s*2,y,10],[s*6,y-3,9]);
      }
      strand(g,0x6d8cab,[0,-29,7],[0,-39,6],[0,-44,12]);
      strand(g,steel,[0,-29,6,1],[0,-42,5],[0,-44,11]);
      for(let i=0;i<3;i++)strand(g,gold,[s*2,-i*5,9],[s*9,-5-i*5,6],[s*10,-6-i*5,0]);
    }
  }else{
    oval(g,navy,0,-22,0,6,7,6);oval(g,steel,0,-35,1,5,6,5);
    if(s<0)oval(g,red,-2,0,1,11,7,10);
    if(s>0)for(let i=0;i<2;i++){
      const y=1-i*7;
      oval(g,navy,3,y,0,13,8,11);
      strand(g,navy,[6,y,0,7],[17,y+7,0,1]);
      strand(g,gold,[-7,y,9],[3,y+3,11],[10,y+2,8],[17,y+7,1]);
    }
  }
}
// The blades are drawn standing (length up y, width across x), then laid along the fist's +z with their edges up and
// down, as every weapon in the game is held (models.js holdWeapon): `lay` turns the finished voxels over.
function lay(Grid,draw){
  const a=new Grid(),b=new Grid();draw(a);
  for(const [k,c] of a.m)b.set((k&255)-128,(k>>16&255)-128,(k>>8&255)-128,c);
  return b;
}
// Momon's two great blades, each broad and dark with a hooked point.
function greatBlade(g){
  g.box(-1,-14,-1,1,15,1,steel);
  for(let y=8;y<=76;y++){
    g.box(-5,y,-1,5,y,1,navy).set(-5,y,2,ice).set(5,y,2,ice).set(-5,y,-2,ice).set(5,y,-2,ice);
    for(const z of [2,-2])g.box(-3,y,z,-1,y,z,steel).set(-4,y,z,0x819bb6).set(3,y,z,black);
  }
  strand(g,ice,[-9,71,0],[-5,76,0,3],[0,78,0,3],[6,76,0,2],[10,71,0]);
  strand(g,steel,[-6,74,1,1],[0,76,1,3],[6,74,1,1]);
  for(const s of sides)strand(g,ice,[0,6,0,3],[s*6,10,0,2],[s*5,19,0]);
}
// The sword he takes up without his magic (its look is this game's own): a slim longsword, the blade blackened, one
// voxel thin with a raised ridge, bright along both edges and drawn to a straight point.
function longsword(g){
  for(let y=4;y<=60;y++){
    const w=y<47?2:y<57?1:0;
    g.box(-w,y,0,w,y,0,c=>abs(c)===w?ice:steel);
    if(y<50)g.box(0,y,-1,0,y,1,y%9===4?plum:navy);
  }
  g.box(-1,2,-1,1,4,1,brass);
  for(const s of sides)strand(g,brass,[0,3,0,1],[s*7,3,0,1],[s*9,5,0]);
  for(const s of sides)g.set(s*9,6,0,gold).box(s*6,3,-1,s*6,3,1,gold);
  oval(g,red,0,3,0,1,1,2);
  for(let y=-9;y<=1;y++)g.box(-1,y,-1,1,y,1,(x,_,z)=>x&&z?undefined:(y+x+z+20)%3?black:0x4a3a5c);
  oval(g,brass,0,-11,0,2);g.box(0,-13,0,0,-13,0,gold);
}
// His arm without the sleeve: one bone above the elbow, two below it, and a fist closed on what it holds (the grip runs
// through it along z). The arm is built whole, hanging from the shoulder, and cut at the elbow like the others.
function boneArm(g){
  oval(g,bone,0,0,0,4);strand(g,bone,[0,-2,0,3],[0,-9,0,2],[0,-17,0,2.4]);oval(g,ash,0,-19,0,3,2,3);
  for(const s of sides)strand(g,s>0?bone:ash,[s*2,-20,0,1.6],[s*2.4,-26,0,1],[s*1.6,-32,0,1.3]);
  oval(g,bone,0,-32,0,3,1.5,2.5);
  for(let i=-2;i<=2;i++){
    const z=i*2,far=i===2;
    for(let a=0;a<24;a++){
      const t=a*PI/12,k=far?.8:1;
      g.set(r(3.4*k*cos(t)),-36+r(3.4*k*sin(t)),z,a%8===0?ash:bone);
    }
    oval(g,bone,0,-33,z,1.4,1,1);
    g.set(3,-36,z,gold).set(4,-36,z,i===0?red:0x249cea);
  }
}
function sleeve(g,s,mask){
  const c=mask?0x8191ac:bone;
  strand(g,c,[0,0,0,4],[s*4,-20,3,3],[s*4,-36,14,2]);
  for(let i=0;i<58;i++){
    const w=r(Math.min(10+i*.18,(60-i)*.66)),z=r(5+i*.32);
    g.box(-w,-i,-7,w,-i,z,(x,y,k)=>k>=z-1&&s*x>=w-2?gold:abs(x)>w*.85||abs(x+2)<2?satin:robe);
  }
  for(let i=0;i<56;i++){
    const w=r(Math.min(10+i*.18,(60-i)*.66)),z=r(5+i*.32);
    const x=s*r(w*.65);
    g.box(x-1,-i,z,x+1,-i,z+1,0x393954).set(x+s,-i,z+2,0x525172);
    g.set(s*(w-1),-i,z+1,light).set(s*(w-3),-i,z+1,brass);
  }
  oval(g,c,s*4,-36,18,5,4,4);
  for(let i=-2;i<=2;i++){
    const x=s*4+i*2;
    strand(g,c,[x,-36,19,1],[x,-34,24,1],[x,-31,25]);
    g.box(x,-37,24,x,-32,26,c).box(x,-36,27,x,-35,27,mask?steel:gold)
      .set(x,-34,27,mask?ice:ash).set(x,-32,27,mask?steel:bone);
    if(!mask)g.set(x,-35,28,i===0?red:0x249cea);
  }
}
function roundShield(g){
  oval(g,ash,0,4,5,17,20,2);oval(g,bone,0,4,7,15,18,2);oval(g,ash,0,4,9,4);
  for(let i=0;i<120;i++){
    const a=2*PI*i/120;
    g.set(r(14*sin(a)),4+r(17*cos(a)),10,steel);
    if(i%10===0)oval(g,ice,r(13*sin(a)),4+r(16*cos(a)),11,1);
  }
  oval(g,steel,0,4,12,3,3,1);oval(g,ice,0,5,13,2);
  for(let i=0;i<8;i++){
    const a=i*PI/4;
    strand(g,ash,[6*sin(a),4+7*cos(a),10],[15*sin(a),4+18*cos(a),9,1]);
  }
  g.box(-1,-3,1,1,3,4,black);
}
export function king(root,name,spec,Grid,cached,cell){
  const u=root.userData,R=u.rig,momon=name==='momon',mask=name==='ainz',warrior=name==='ainz_warrior',robed=!warrior&&!momon;
  u.spec=spec;u.weapon=spec.weapon;u.shield=!!spec.shield;u.metal=spec.metal;
  u.height=(momon?125:120)*cell*R.scale;
  function add(joint,key,draw){
    const geo=cached('king:'+name+key,()=>{
      const g=new Grid();draw(g);return g.geometry(-.5,0,-.5,cell,true);
    });
    const m=new Mesh(geo,u.mat);joint.add(m);return m;
  }
  for(const j of [R.torso,R.head,R.armL,R.armR,R.legL,R.legR])
    for(const m of [...j.children])if(m.isMesh)j.remove(m);
  add(R.head,'head',g=>momon?helmet(g):face(g,mask,robed));
  add(R.torso,'chest',g=>momon?plate(g):warrior?chest(g,true):mantle(g,mask));
  if(!warrior)add(R.hips,'cloth',g=>drape(g,momon));
  else add(R.hips,'sash',g=>oval(g,black,0,0,0,18,6,11));
  // Without the robe his elbows and knees show, so those two bodies bend at them as the detailed people do, and hold what
  // they carry in the same poses: the right hand (at -x, as he faces +z) has the sword.
  if(!robed)R.mirror=true;
  function limbs(joint,key,at,draw){
    // one drawing cut in two at the joint, a little of each side left in the other so no gap opens as it bends
    const part=low=>g=>{
      const a=new Grid();draw(a);
      for(const [k,c] of a.m){const y=(k>>8&255)-128;if(low?y<=-at+2:y>=-at-2)g.set((k>>16&255)-128,low?y+at:y,(k&255)-128,c);}
    };
    add(joint,key,part(false));
    const lower=new Group();lower.position.y=-at*cell;joint.add(lower);add(lower,key+'low',part(true));
    return lower;
  }
  for(const s of sides){
    const left=(s<0)!==!!R.mirror;
    const arm=left?R.armL:R.armR,leg=left?R.legL:R.legR,hand=left?R.lHand:R.rHand;
    arm.position.x=s*(robed?31:23)*cell;
    leg.position.x=s*9*cell;
    if(robed){
      add(arm,'arm'+s,g=>sleeve(g,s,mask));
      hand.position.set(s*5*cell,-36*cell,21*cell);
      if(left)continue;
      const weapon=add(hand,'item'+s,g=>staff(g));
      weapon.userData.wfx='main';weapon.rotation.z=-.14;
      continue;
    }
    const shin=limbs(leg,'leg'+s,23,g=>limb(g,s,momon,true));
    const fore=limbs(arm,'arm'+s,19,g=>momon?limb(g,s,true,false):boneArm(g));
    if(left){R.shinL=shin;R.foreL=fore;}else{R.shinR=shin;R.foreR=fore;}
    fore.add(hand);hand.position.set(0,(momon?-16:-17)*cell,momon?cell:0);
    const shield=warrior&&left;
    const weapon=add(hand,'item'+(shield?'shield':''),g=>{
      if(shield)return roundShield(g);
      for(const [k,c] of lay(Grid,momon?greatBlade:longsword).m)g.m.set(k,c);
    });
    weapon.userData.wfx=left?'off':'main';
    if(shield)weapon.rotation.y=PI/2; // strapped to the outside of the forearm (models.js faceShield turns it to the foe)
  }
  if(momon){
    // out of a fight both great blades are crossed on his back, over the cape, and his hands are empty
    R.twin=true;
    const back=new Group();back.position.set(0,24*cell,-25*cell);back.visible=false;R.torso.add(back);
    for(const s of sides){
      const m=add(back,'back',g=>greatBlade(g));
      m.rotation.z=PI+s*.62;m.position.set(-s*17*cell,24*cell,s*2*cell);
    }
    u.sheath={on:back,off:[R.rHand,R.lHand]};
  }
  return root;
}

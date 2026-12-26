import {tailor,rightHanded,inSkirt} from './tailor.js';
// Narberal's two identities share a face and ponytail. Coordinates in quarter blocks.
import { Mesh } from '../../vendor/three/three.module.min.js';
import { oval, strand } from './voxelShapes.js';
const {round:r,abs,sin,cos,sqrt,PI}=Math, sides=[-1,1];
const ink=0x111020, hair=0x201f39, indigo=0x39395e, glint=0x7274a8,
  skin=0xffdfc4, black=0x171721, slate=0x333440, silk=0xfaf6ef, shade=0xbdbaca,
  rust=0xb65532, dark=0x713324, sun=0xd37747, gold=0xe5ac37, leather=0x493033;

// A row of the garment with a curved front and back.
function row(g,y,w,d,c){
  for(let x=-w;x<=w;x++){
    const z=r(d*sqrt(1-(x/(w+.5))**2));
    g.box(x,y,-z,x,y,z,c);
  }
}
function head(g,maid){
  oval(g,hair,0,14,-2,13,15,13);
  oval(g,skin,0,12,3,11,12,10);
  for(let y=0;y<=16;y++){
    const w=Math.min(10,2+y);
    g.box(-w,y,6,w,y,12,skin);
  }
  for(const s of sides){
    g.box(s*3,9,13,s*8,11,13,silk).box(s*4,9,14,s*6,11,14,ink)
      .set(s*5,9,15,glint).set(s*4,11,15,silk);
    strand(g,ink,[s*2,11,14],[s*7,12,14],[s*9,13,13]);
    strand(g,hair,[s*2,13,13],[s*8,15,13]);
    strand(g,hair,[s*9,22,5,4],[s*11,14,9,2],[s*10,4,12,1.6],[s*9,-7,15]);
    strand(g,indigo,[s*10,22,9],[s*12,15,10],[s*11,5,13],[s*9,-6,15]);
    oval(g,skin,s*11,10,1,2,3,2);
    for(let i=0;i<4;i++){
      const x=s*(1+2*i);
      strand(g,i%2?hair:ink,[x*.6,26,4,2],[x,21,11,2.4],[x,15+i%2,13,1.5]);
      g.set(x,20,14,indigo).set(x+s,20,14,i===2?glint:indigo);
    }
  }
  g.box(-1,4,13,1,4,13,0xa6625e).set(0,7,14,0xe3af93);
  oval(g,maid?silk:gold,0,26,-10,7,4,6);
  oval(g,hair,0,29,-13,6,5,6);
  for(const s of sides){
    strand(g,maid?silk:gold,[0,27,-12,1],[s*9,26,-12,maid?4:1],[s*6,22,-13,1],[s*10,14,-14,maid?2:1]);
    if(maid)for(let i=0;i<6;i++){
      const x=2.6*i,y=28-.045*x*x;
      strand(g,i%2?shade:silk,[s*x,y-2,4,2],[s*x*1.1,y+2,3,2]);
    }
  }
}
function tail(g){
  strand(g,ink,[0,0,0,5],[0,-10,-6,6],[1,-32,-9,5],[4,-48,-12,3],[7,-54,-15]);
  for(let i=-1;i<=1;i++)strand(g,i?hair:indigo,[i*3,2,-4,1],[i*4,-12,-10,2],[i*3,-31,-13,1.5],[i*2+4,-48,-15]);
}
function bodice(g,maid,armor){
  g.box(-5,37,-4,5,47,4,maid?black:skin);
  for(let y=0;y<=40;y++){
    const w=r(10+abs(y-13)*.18);
    row(g,y,w,8,maid&&!armor&&y<18?black:y===4?leather:silk);
    if(!maid||armor)g.box(-1,y,9,1,y,9,armor?shade:slate);
    if(y%7===0)g.set(0,y,10,maid?shade:silk);
  }
  if(!maid){
    g.box(-12,2,-6,12,5,9,leather).box(-2,2,10,2,5,10,0xa98565).box(-1,3,11,1,4,11,leather);
    strand(g,leather,[-12,6,10,1],[10,-1,11,1],[15,2,7,1]);
    return;
  }
  for(const s of sides){
    for(let j=0;j<5;j++)oval(g,j%2?shade:silk,s*(10+j*.8),24+j*4,6,2,3,2);
    strand(g,0x746e83,[0,34,11,2],[s*7,30,11,3],[s*5,24,12,2]);
    strand(g,silk,[s*2,33,12,2],[s*6,26,13,2]);
    oval(g,0x918a9e,s*6,34,12,5,5,2);
    strand(g,silk,[0,35,12,1],[s*7,37,12,3],[s*7,32,12,3],[0,35,12,1]);
    if(armor){
      strand(g,shade,[s*10,27,7,2],[s*7,13,8,1],[0,5,10]);
      strand(g,0x747184,[0,19,10],[s*5,20,10]);
      oval(g,gold,s*13,2,8,7,4,4);
    }
  }
  oval(g,0x797387,0,35,14,2);
  oval(g,silk,0,35,16,1.6);
}
function skirt(g,armor){
  for(let y=3;y>=-41;y--){
    const t=(3-y)/44,w=14+15*sin(t*1.46);
    for(let i=0;i<320;i++){
      const a=2*PI*i/320,f=cos(20*a),x=r((w+f)*sin(a)),z=r((w*.78+f)*cos(a));
      const lace=y<-37||(!armor&&abs(y+23+f)<2.8);
      let c=lace?(f>0?silk:shade):f<-.46?black:slate;
      if(!armor&&z>0&&abs(x)<14&&y>=-14+abs(x)*.18)c=silk;
      g.box(x-1,y,z-1,x+1,y,z+1,c);
    }
  }
  if(!armor){
    for(const s of sides)for(const d of sides)
      strand(g,black,[s*9-2,-6+d*2,16],[s*9+2,-6-d*2,16]);
    return;
  }
  // Three overlapping runs of chevron plates follow the bell of the skirt.
  for(const s of [-1,0,1])for(let y=1;y>=-35;y--){
    const w=14+15*sin((3-y)/44*1.46);
    for(let j=-5;j<=5;j++){
      const x=r(s*w*.72)+j,z=r(.78*sqrt(Math.max(0,w*w-x*x)))+3;
      const seam=(abs(j)*.7-y+42)%7;
      if(y<-35+abs(j)||s&&y>-4)continue;
      g.box(x,y,z-3,x,y,z+r(seam*.26),seam<1?0x656377:j<0?shade:silk);
    }
  }
}
function cloak(g,open){
  for(let y=40;y>=-39;y--){
    const t=(40-y)/79,w=20+t*(open?24:11);
    for(let i=0;i<=300;i++){
      const a=i*PI*2/300,f=cos(12*a+t*2+1.3*sin(3*a+t*4)),x=r((w+2*f)*sin(a)),z=r((13+t*9+f)*cos(a)-t*(open?17:3));
      if(y<-35+3*cos(a*5))continue;
      const split=open?Math.min(1.52,.13+t*3):.18*t;
      if(a<split||a>PI*2-split)continue;
      const c=f<-.76?dark:f>.93?sun:rust;
      g.box(x-1,y,z-1,x+1,y,z+1,c);
    }
  }
  for(let y=21;y<=43;y++)for(let x=-23;x<=23;x++){
    const hem=32-abs(x)*.45;
    if(y<hem||abs(x)>23-(y-34)*1.3)continue;
    const z=r(16-abs(x)*.21);
    g.box(x,y,-10,x,y,z,y<hem+1?dark:rust);
  }
  for(let y=39;y<=46;y++)row(g,y,13,14,y===42?dark:rust);
  strand(g,dark,[-19,23,14],[6,38,16],[14,41,14]);
  for(const s of sides)strand(g,ink,[10,39,17],[10+s*3,36,17],[10,35,17],[10+s*2,30,17]);
  // Scabbard and wrapped grip sit on the belt, in front of the cloak slit.
  strand(g,black,[12,1,17,2],[25,-29,21,2],[27,-34,21]);
  strand(g,leather,[11,4,8,2],[14,1,17,2],[15,-3,18,2]);
  strand(g,0x986952,[11,-2,20],[16,0,19]);
  strand(g,leather,[7,13,17,1],[12,1,17,1]);
  strand(g,0x8b7662,[7,-1,17,1],[17,4,17,1]);
  for(let j=0;j<4;j++)strand(g,0x926d54,[7+j,11-j*2,18],[9+j,12-j*2,18]);
  oval(g,shade,7,13,17,1.7);
}
function arm(g,s,maid,armor){
  strand(g,maid?black:silk,[0,0,0,5],[0,-18,0,4],[s*2,-34,2,4]);
  oval(g,maid?slate:rust,0,-3,0,7,9,7);
  oval(g,armor?gold:maid?black:dark,0,-10,0,6,2,6);
  if(armor)for(let i=-1;i<=1;i++)strand(g,i?shade:silk,[i*4,-10,4,2],[i*2,-18,5,1]);
  g.box(s*2-4,-36,-2,s*2+4,-33,6,armor?slate:maid?silk:black);
  oval(g,armor?black:skin,s*2,-40,3,3,5,3);
}
function leg(g,maid){
  if(!maid){
    strand(g,leather,[0,0,0,7],[0,-17,0,7],[0,-23,0,5]);
    oval(g,0x674346,0,-20,0,7,4,7);
  }
  strand(g,black,[0,-21,0,5],[0,-41,0,4],[0,-45,7,3]);
  g.box(-4,-48,-4,4,-46,9,ink);
  oval(g,slate,0,-45,7,4,2,5);
  for(const s of sides)strand(g,maid?shade:0xb69575,[0,-27,6],[s*5,-24,3],[s*5,-22,-3]);
}
export function nabe(root,maid,battle,Grid,cached,cell){
  const u=root.userData,R=u.rig,armor=maid&&battle;
  const part=tailor(R,meshPart,'nabe',cell);
  function meshPart(j,key,draw){
    const geo=cached('nabe:'+key,()=>{
      const g=new Grid();draw(g);return g.geometry(-.5,0,-.5,cell,true);
    });
    const m=new Mesh(geo,u.mat);j.add(m);return m;
  }
  for(const j of [R.head,R.torso,R.armL,R.armR,R.legL,R.legR])
    for(const m of [...j.children])if(m.isMesh)j.remove(m);
  part(R.head,'head'+maid,g=>head(g,maid));
  const pony=part(R.head,'tail',tail);
  pony.position.set(0,27*cell,-11*cell);
  u.nabe={pony,maid,battle};
  part(R.torso,'bodice'+maid+armor,g=>bodice(g,maid,armor));
  inSkirt(R,maid?part(R.hips,'skirt'+armor,g=>skirt(g,armor)):part(R.torso,'cloak'+battle,g=>cloak(g,battle)),'long');
  for(const s of sides){
    const limb=s<0?R.armL:R.armR;
    part(limb,'arm'+s+maid+armor,g=>arm(g,s,maid,armor));
    part(s<0?R.legL:R.legR,'leg'+maid,g=>leg(g,maid));
  }
  if(maid){
    u.weapon='wand';u.metal='mithril';
    const rod=part(R.rHand,'wand',g=>{
      g.box(-1,-7,-1,1,16,1,shade);
      oval(g,0x868bd9,0,17,0,2);
    });
    rod.userData.wfx='main';rod.rotation.x=Math.PI/2;
  }
  else{u.holdAs='wand';u.strike='cast';} // as Nabe the blade stays at the belt: spells from the open hand (models.js animate, attackAnim)
  rightHanded(R);
  u.height=126*cell*R.scale;
  return root;
}

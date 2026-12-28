// E-Rantel and the royal guard. Local coordinates in quarter blocks.
import {Mesh} from '../../vendor/three/three.module.min.js';
import {tailor,rightHanded,holdPole,inSkirt,combed,brow} from './tailor.js';
import {oval,strand} from './voxelShapes.js';
const {abs,round:r,sin,sqrt}=Math, sides=[-1,1];
function band(g,c,y,h,w,d=w){
  for(let x=-w;x<=w;x++){
    const z=r(d*sqrt(1-(x/(w+.5))**2));
    g.box(x,y,-z,x,y+h-1,z,c);
  }
}
const ink=0x241d28, wine=0x551d32, red=0xb62537, gold=0xf3bf5e, copper=0xc16a39,
  bone=0xfff4e2, frost=0xdaf1f5, steel=0x8faebc, violet=0x795786, linen=0xe9dacc,
  apron=0xaa7031, blood=0x890d23, shadow=0x490d23, rope=0xa17d74;
const palette={
  gazef:[1.055,0xc18a65,0x352632,0x59404b,0x413236],
  climb:[.94,0xffcf9f,0xe8b340,0xffdf77,0x305dac],
  nfirea:[.87,0xffdcc0,0xae7838,0xd4a450,0x359ed0],
  clementine:[.96,0xffded2,0xffc738,0xffe065,0xbc144b],
  khajit:[.99,0xd5bfc3,0x765668,0xeddad6,ink]
};
function portrait(g,{G,C,N,A,K,skin,hair,lit,eye}){
  oval(g,K?skin:hair,0,15,-1,N||A?14:12,14,13);
  oval(g,skin,0,12,3,11,12,10);
  for(let y=0;y<22;y++){
    brow(g,skin,y,Math.min(10,(G?6:3)+y),K?13:15);
  }
  for(const s of sides){
    oval(g,skin,s*11,10,2,2,3,2);
    const x=s*5,y=N?9:10;
    if(K)oval(g,0x5c4254,x,y,12,4,3,1);
    if(A){
      // a cat's eyes about to pounce: the lids lowered over them and slanting to the nose, a slit in each, white showing
      // below; thin fair brows drawn down above
      const at=(k,yy,z,c)=>g.set(s*k,yy,z,c);
      for(let k=3;k<=8;k++)for(let yy=k<4||k>7?9:8;yy<=(k<4?10:11);yy++)at(k,yy,12,bone);
      for(let k=4;k<=6;k++)for(let yy=9;yy<=11;yy++)at(k,yy,13,k===5?0x33061c:yy>10?0x7a0d3c:yy<10?0xe8558a:eye);
      at(s>0?6:4,11,13,0xffe6ef);
      for(const [k,yy] of [[2,11],[3,11],[4,12],[5,12],[6,12],[7,12],[8,12],[9,13]])at(k,yy,13,ink);
      for(const [k,yy] of [[2,14],[3,14],[4,14],[5,15],[6,15],[7,16],[8,16]])at(k,yy,13,0xb9812a);
    }else{
      g.box(x-3,y-1,13,x+3,y+1,13,bone).box(x-1,y-1,14,x+1,y+1,14,eye);
      g.box(x-3,y+2,14,x+3,y+2,14,ink).set(x,y+1,15,bone);
    }
    if(!N&&!A)strand(g,K?hair:C?apron:ink,[s*2,14,13],...(G?[[s*5,15,13],[s*9,16,13]]:[[s*7,15,13],[s*9,14,13]]));if(G)strand(g,ink,[s*2,13,13],[s*6,15,13]);
    if(G){
      // Wrap the sideburn around the cheek and under the jaw.
      strand(g,hair,[s*11,16,5,1],[s*11,9,5,1],[s*10,5,6,1],
        [s*8,2,8,1],[s*6,1,11,1],[s*4,0,12,1],[0,0,12,1]);
      strand(g,hair,[s*10,6,6],[s*9,3,9],[s*6,1,12]);
    }
    if(K){
      strand(g,0x987882,[s*9,9,13],[s*6,6,13],[s*5,2,13]);
      strand(g,lit,[s,14,13,1],[s*8,16,12,1]);
    }
    if(A||N){
      oval(g,hair,s*11,13,3,4,10,9);if(N)strand(g,hair,[s*11,23,8,2],[s*12,15,11,2],[s*12,7,11,1]);
      if(N)for(let i=0;i<5;i++)strand(g,0x89542f,[s*14,12,8-i*4,1],[s*(10+i%3),5+i%2,7-i*4,1]);
    }
  }
  if(A)g.set(0,7,14,0xf0b9a8).set(0,8,13,skin);else g.box(-1,7,13,1,8,14,K?0x997580:skin);
  if(K)strand(g,skin,[0,13,14,1],[0,7,17,1],[0,6,16]);
  if(!A)g.box(-3,4,13,3,4,13,K?ink:0x884941);
  if(G)g.box(-1,1,13,1,2,13,hair);
  if(A){
    // her grin, set flush in the face: a long thin line curling up at both ends, a whole row of teeth under it (#444; one
    // white tooth had looked like the rest were missing, #443). # the line, w y the teeth, m the lip. Kept this plain on
    // purpose: at a portrait's size more steps or a darker lip turn into a jagged clown's mouth.
    ['#...........#','.#.........#.','..#########..','...wwywyww...','....mmmmm....'].forEach((row,j)=>
      [...row].forEach((c,i)=>{if(c!=='.')g.set(i-6,6-j,12,c==='#'?0x4c1a26:c==='m'?0x9a5450:c==='w'?0xffffff:0xdcdfe8);}));
  }
  if(N)g.box(-3,4,13,1,4,13,0x753832).box(2,5,13,4,5,13,0x753832).set(5,6,13,0x753832);
  if(K)for(const s of sides)g.set(s*4,3,13,ink);
  if(K)return;
  const deep=G?0x241b22:C?0xc48e2c:0xdf9a2c;
  if(G||C||A){
    // a full head of hair standing proud of the brow all round, its front edge at the hairline
    const line=x=>abs(x)>9?A?6:9:G?20:C?18:16, low=A?3:G?4:3, wide=A?14:13.4;
    for(let x=-14;x<=14;x++)for(let y=low;y<=30;y++){
      const q=(x/wide)**2+((y-15)/14.6)**2;
      if(q>=1)continue;
      const z=14.6*sqrt(1-q),front=y>=line(x)?r(z-.4):Math.min(r(z-.4),abs(x)>10&&y>8?4:0);
      g.box(x,y,r(-.4-z),x,y,front,(x+20)%5===0?deep:hair);
    }
  }
  if(G||C){
    // the fringe: thick locks from the crown forward over the brow, each ending in its own point
    for(let i=-6;i<=6;i++){
      const x=i*1.85,end=G?(i&1?19:16.6)-(abs(i)>4?1.5:0)+(abs(i)<2?1:0):16+(i*5+60)%4*.9-(abs(i)>4?2:0);
      strand(g,i%3===0?lit:i%2?hair:deep,[x*.4,29,2,2],[x*.8,27,9,2],[x*1.02,G?23:22,13,2],[x+(G?-1.2:1.6),end,G?14:14.6,0]);
    }
    for(const s of sides)for(let i=0;i<4;i++)
      strand(g,i%2?hair:lit,[s*9,26,5-i*4,2],[s*13,19,6-i*4,1.8],[s*12.6,(G?11:9)-i%2*2,7-i*4,0]);
    // short tufts over the crown and down the back
    for(let i=0;i<30;i++){
      const a=i*2.4,q=2+i*.36,x=q*sin(a),z=-1+q*Math.cos(a),y=15+14.6*sqrt(1-(q/13.6)**2),k=G?1.6:2.6;
      strand(g,i%3?hair:lit,[x,y-1,z,2],[x*1.18+(C?1:0),y+k,z*1.12-1.5,0]);
    }
    for(let i=-4;i<=4;i++)strand(g,i%3?hair:lit,[i*2.5,23,-10.5,2],[i*2.7,14,-13,1.3],[i*2.4,4+abs(i)%2,-10.5,0]);
  }
  if(A){
    // a chin-length bob: a heavy fringe to just above the eyes, a lock at each cheek, the ends turned in
    combed(strand,g,i=>i%3?hair:i%2?deep:lit,1.25,5.03,.19,(a,i)=>abs(a-3.14)>1.6?2+i%2:1+i%3,.8);
    for(let i=-6;i<=6;i++){
      const x=i*1.7,end=15+r(abs(i-1)*.3)+(i&1);
      strand(g,i%3===0?lit:i===2||i===-4?0xeba531:hair,[x*.4,28.4,2,2],[x*.8,26.8,9,2],[x*1.04,21,14,2],[x*1.02,end+2,15.4,1],[x*.94,end,15.4,0]);
    }
    for(const s of sides)for(let i=0;i<3;i++)
      strand(g,i===1?lit:hair,[s*8,27,8-i*3,2],[s*13,19,10-i*4,2],[s*13.6,9,11-i*4,1.7],[s*(11-i*.4),2+i,11.5-i*4,0]);
  }
  if(N)for(let i=-5;i<=5;i++){
    const x=i*2;
    {
      const end=N?(i===2||i===3?15:8):12+r(abs(i)*.8);
      strand(g,i%3?hair:lit,[x,27-x*x*.05,3,3],[x,24-x*x*.03,10,2],[x,18,14,2],[x,end+2,15,1],[x+(A?-Math.sign(x):0),end,15]);
      if(A)strand(g,0xef9135,[x,end+2,16],[x,end,16]);
    }
  }
}
function chest(g,{G,C,N,A,K,skin}){
  const base=G?bone:C?frost:N?linen:A?skin:blood;
  for(let y=0;y<40;y++)band(g,base,y,1,(A?10:13)+r(3*sin(y*.087-1))+ (K?2:0),y>19?9:8);
  band(g,skin,37,10,6);
  band(g,K?shadow:A?ink:N?apron:ink,0,6,14,9);
  if(G||C){
    band(g,steel,36,6,10);band(g,base,39,4,10);
    for(const s of sides){
      if(G){
        for(const z of [-10,10]){
          strand(g,gold,[-14*s,10,z,2],[14*s,36,z,2]);
          strand(g,red,[-14*s,10,z+Math.sign(z),1],[14*s,36,z+Math.sign(z),1]);
        }
        oval(g,steel,0,23,12,3,4,2);
        g.box(-3,1,10,3,5,10,bone).box(-2,2,11,2,4,11,ink);
      }else{
        oval(g,steel,s*12,33,9,4,4,2);oval(g,frost,s*12,34,11,3,3,1);
        for(let j=0;j<3;j++)strand(g,steel,[s*15,29-j*5,5,1],[s*9,25-j*5,9,1]);
        strand(g,0x88c8d9,[0,13,10],[s*3,23,10],[s*8,26,10],[s*6,29,10]);
        strand(g,steel,[0,35,10],[s*9,32,10]);
        for(let j=0;j<3;j++)band(g,j%2?steel:frost,j*3,3,10+j,10);
      }
    }
  }else if(N){
    for(const s of sides){
      strand(g,0xb49a88,[s*8,6,8],[s*8,28,9],[s*15,29,4]);
      strand(g,bone,[s*8,42,5,2],[s*7,36,9,2],[0,29,10]);
      strand(g,apron,[0,4,-10,1],[s*6,6,-10,1],[0,2,-11,1],[s*4,-9,-11]);
    }
    for(let y=9;y<30;y+=5)g.set(0,y,10,apron);
  }else if(A){
    // Taper the cuirass under the tag plates and follow the hip line.
    for(let y=5;y<13;y++)band(g,skin,y,1,13-r((y-5)*.6),8);
    band(g,ink,19,7,13,9);
    for(const s of sides){
      for(const z of [-10,10])strand(g,0x713621,[s*8,41,z,1],[-s*12,29,z,1]);
      oval(g,copper,s*7,25,9,7,6,6);
      for(let i=0;i<3;i++)strand(g,i===1?gold:0xffac65,[s*2,21+i*3,13],[s*7,22+i*3,15],[s*12,24+i*3,12]);
      strand(g,0x793a24,[s,36,11],[s*12,30,11]);
      strand(g,gold,[s,2,11],[s*13,6,7]);
      oval(g,copper,s*13,1,4,4,6,4);
    }
    oval(g,copper,0,1,9,7,5,2);
    for(let y=-1;y<5;y+=2)g.box(-4,y,12,4,y,12,gold);
  }else{
    for(let i=0;i<4;i++)band(g,i%2?blood:shadow,32+i*3,3,19-i,13-i);
    // the hood of the robe, thrown back: a thick roll round the neck, hanging to a point between the shoulders
    for(let y=16;y<=38;y++){
      const w=r(1+(y-16)*.55);
      for(let x=-w;x<=w;x++)g.box(x,y,-10-r(4.5*sqrt(1-(x/(w+.6))**2)),x,y,-7,abs(x)>w-2||y<18?shadow:0xa01727);
    }
    for(let i=-9;i<=9;i++){
      const a=Math.PI+i*.2;
      oval(g,abs(i)%3?blood:0xa01727,12*sin(a),38-abs(i)*.25,-1+10*Math.cos(a),3.4,3,3.4);
    }
    band(g,rope,0,5,16,10);
    for(const s of sides)for(let i=0;i<=7;i++){
      const x=s*(12-r(i*.85)),y=35-i*3;
      oval(g,gold,x,y,13,1,2,1);g.set(x,y,14,shadow);
    }
    strand(g,gold,[-7,14,13],[0,10,13],[7,14,13]);
    for(const x of [-7,0,7]){
      const y=x?14:10;
      oval(g,bone,x,y,15,3,3,2);g.box(x-1,y-4,16,x+1,y-2,16,bone);
      for(const s of sides)g.box(x+s,y-1,17,x+s,y,17,ink);
    }
  }
}
function arm(g,s,{G,C,N,A,K,skin}){
  const plate=G?bone:C?frost:copper;
  band(g,K?blood:N?linen:C?ink:skin,-36,38,5);
  if(K){
    oval(g,blood,0,3,0,7,5,8);
    for(let i=0;i<8;i++)band(g,i===7?shadow:blood,-5*i,5,7+r(i*.5),8);
    strand(g,blood,[0,-30,-3,7],[s*2,-41,-11,1]); // (the sleeve's long corner hangs, arm down or raised)
  }else if(N){
    oval(g,linen,0,1,0,7,5,7);band(g,linen,-20,21,7);band(g,0xc2aa99,-24,5,8);band(g,bone,-22,3,8);
  }else{
    oval(g,plate,0,-2,0,A?7:9,8,9);
    if(C){
      for(let i=0;i<3;i++){
        band(g,frost,-4*i,3,8+i,9);band(g,steel,-4*i-1,1,9+i,10);
      }
      strand(g,steel,[-s*5,9,0,1],[-s*2,2,0,3]);
    }else band(g,G?red:gold,-7,3,8);
    band(g,A?ink:C?steel:skin,-35,15,5);
    for(const y of [-23,-31])band(g,G?red:C?violet:copper,y,2,6);
    oval(g,plate,s*4,-27,2,3,9,5);
    band(g,plate,-36,3,6);
  }
  const glove=A?steel:G?wine:C?frost:skin;
  oval(g,glove,0,-39,1,4,5,4);
  for(let i=-3;i<=3;i+=2)strand(g,glove,[i,-40,3,1],[i,-44,2,1]);
}
function leg(g,s,{G,C,N,A,K,skin}){
  const boot=G?wine:C?frost:N?0xc89553:A?copper:ink;
  band(g,G?0xb68960:C||K?ink:N?0x493530:skin,-26,27,7);
  band(g,G?wine:C?steel:A?ink:0x372831,-45,21,5);
  if(G){
    oval(g,bone,s*7,-6,0,3,10,7);
    strand(g,red,[-s*7,0,7,2],[s*6,-10,6,2]);
    band(g,red,-25,3,7);
    g.box(0,-44,6,0,-28,6,gold);
    band(g,gold,-30,1,6);
  }
  if(C){
    band(g,frost,-21,20,7);
    for(const y of [-5,-15,-20])band(g,violet,y,2,8);
    for(let i=0;i<4;i++){
      band(g,frost,-31-i*4,4,7-r(i*.5));
      strand(g,steel,[-5,-30-i*4,4],[0,-32-i*4,7],[5,-30-i*4,4]);
    }
  }
  if(A){
    band(g,ink,-5,6,7);band(g,ink,-26,11,7);
    g.box(s*3,-17,7,s*3,-5,7,ink);oval(g,gold,s*3,-15,8,2,2,1);
    if(s>0)oval(g,copper,0,-34,2,6,12,5);
  }
  if(G||C||A&&s>0){
    oval(g,C?steel:ink,0,-24,5,7,6,3);
    oval(g,G?bone:boot,0,-24,7,6,5,3);
  }
  band(g,boot,-47,5,6);
  oval(g,boot,0,-47,4,6,3,9);g.box(-5,-50,-4,5,-50,11,ink);
  for(let i=0;i<2;i++)g.box(-5,-44-i,5+i*3,5,-44-i,6+i*3,G?bone:C?steel:N?ink:0x713721);
}
function drape(g,{N}){
  if(N){
    for(let i=0;i<26;i++)g.box(-14-r(i/8),-i,10,14+r(i/8),-i,11,apron);
    g.box(-10,-13,12,10,-3,12,0x955927);
    for(const s of sides){
      strand(g,0x955927,[s*9,-13,12,1],[s*5,-16,12,1],[0,-17,12,1]);
      for(let i=0;i<5;i++)g.box(s*9,-3-i*3,13,s*11,-3-i*3,13,ink);
      for(let i=1;i<4;i++)g.set(s*i*2,-17+r(i/2),13,ink);
    }
  }else{
    for(let i=0;i<49;i++){
      const w=16+r(i/7),d=11+r(i/9);
      band(g,blood,-i,1,w,d);
      for(const s of sides)for(const z of sides){
        oval(g,shadow,s*r(w*.58),-i,z*r(d*.8),2,1,2);
        oval(g,0xa01727,s*r(w*.4),-i,z*r(d*.9),2,1,2);
      }
    }
    strand(g,rope,[-11,1,9,2],[-13,-21,15,1]);
    strand(g,rope,[-11,1,9,2],[-8,-15,15,1]);
  }
}
function equipment(part,R,u,{K,N,A}){
  if(K){
    const staff=part(R.rHand,'crook',g=>strand(g,ink,[0,-48,0,1],[0,10,0,2],[3,21,0,2],[-1,49,0,2],[3,55,0,3],[7,52,0,1]));
    staff.userData.wfx='main';holdPole(R,staff);
    return;
  }
  if(N){
    part(R.hips,'vial',g=>{
      band(g,0x9442bc,-6,6,2);band(g,steel,0,3,1);band(g,apron,3,2,2);
      g.box(1,-4,2,1,-1,2,bone);
    }).position.set(.15,0,.13);
    return;
  }
  const travel=[],combat=[];
  for(const s of A?sides:[1]){
    const sheath=part(R.hips,'sheath',g=>{
      band(g,ink,A?-25:-41,A?26:42,2);band(g,gold,-2,3,3);
    });
    sheath.position.set(s*.17,.01,-.05);sheath.rotation.x=A?1:.56;
    const grip=g=>{
      band(g,ink,-5,11,1);band(g,gold,-6,2,2);
      g.box(-5,5,-1,5,6,1,steel);
    };
    const hilt=part(sheath,'hilt',grip);
    hilt.rotation.x=Math.PI;hilt.position.y=.1;travel.push(hilt);
    const blade=part(s>0?R.rHand:R.lHand,'blade',g=>{
      grip(g);strand(g,steel,[0,7,0,A?1:2],[0,A?30:45,0,1],[0,A?34:49,0,0]);
      g.box(0,7,A?1:2,0,A?28:36,A?1:2,frost);
    });
    blade.rotation.x=Math.PI/2;blade.userData.wfx=s>0?'main':'off';
    blade.visible=false;combat.push(blade);
  }
  u.swords={travel,combat};
}
export function cityModel(root,id,spec,Grid,cached,cell){
  const [scale,skin,hair,lit,eye]=palette[id];
  const p={skin,hair,lit,eye,G:id==='gazef',C:id==='climb',N:id==='nfirea',A:id==='clementine',K:id==='khajit'};
  const u=root.userData,R=u.rig;
  R.body.scale.setScalar(scale);R.scale=scale;
  const part=tailor(R,(joint,key,draw)=>{
    const geo=cached('city:'+id+':'+key,()=>{
      const g=new Grid();draw(g);return g.geometry(-.5,0,-.5,cell,true);
    });
    const m=new Mesh(geo,u.mat);joint.add(m);return m;
  },p.G?'momon':p.A?'nabe':'brain',cell);
  for(const j of [R.head,R.torso,R.armL,R.armR,R.legL,R.legR])
    for(const m of [...j.children])if(m.isMesh)j.remove(m);
  part(R.head,'portrait',g=>portrait(g,p));
  part(R.torso,'chest',g=>chest(g,p));
  if(p.N||p.K){
    const cloth=part(R.hips,'drape',g=>drape(g,p));
    if(p.N)cloth.rotation.x=-.24;
    else inSkirt(R,cloth,'long');
  }
  for(const s of sides){
    part(s<0?R.armL:R.armR,'arm'+s,g=>arm(g,s,p));
    part(s<0?R.legL:R.legR,'leg'+s,g=>leg(g,s,p));
  }
  equipment(part,R,u,p);
  if(p.A)R.twin=true;
  rightHanded(R);
  u.weapon=spec.weapon;u.metal=spec.metal;u.spec=spec;u.height=126*cell*scale;
  return root;
}

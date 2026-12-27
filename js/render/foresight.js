import {Mesh} from '../../vendor/three/three.module.min.js';
import {tailor} from './tailor.js';
import {oval,strand} from './voxelShapes.js';
const {abs,round:r,sin,sqrt}=Math, sides=[-1,1];
function band(g,c,y,h,w,d=w){
  for(let x=-w;x<=w;x++){
    const z=r(d*sqrt(1-(x/(w+.5))**2));
    g.box(x,y,-z,x,y+h-1,z,c);
  }
}
// Foresight, in quarter-block units on the articulated folk rig.
const ink=0x231c25, leather=0x523025, navy=0x292954, red=0xad2233, garnet=0x751828,
  gold=0xe1a443, brass=0xa87228, silver=0xc4d1d3, plate=0x98a99c, shadow=0x515d55,
  linen=0xffead1, orange=0xd56534, bronze=0xbd612d, pink=0xe35565, blush=0xffbaba,
  olive=0x6b6836, plum=0x592347, violet=0x733094, umber=0x36201e;
const looks={
  hekkeran:[1,0xffce9f,0xf3be40,0xffdf78,0x536397],
  imina:[.94,0xffdbc2,violet,0xa74fcd,0x65ac39],
  roberdyck:[1.055,0xeab387,0xdca143,0xffcc66,0x576dac],
  arche:[.84,0xffddd0,0xf7c454,0xffe88d,0x4899c1]
};
function portrait(g,{H,I,R,A,skin,hair,light,eye}){
  oval(g,hair,0,15,-2,13,14,13);
  oval(g,skin,0,12,3,11,12,10);
  for(let y=0;y<22;y++){
    const w=Math.min(10,(R?7:H||A?5:3)+y);
    g.box(-w,y,5,w,y,12,skin);
  }
  for(const s of sides){
    const x=s*5,y=A?9:10;
    oval(g,skin,s*11,10,2,2,3,2);
    g.box(x-3,y-1,13,x+3,y+1,13,linen).box(x-1,y-1,14,x+1,y+1,14,eye)
      .box(x-3,y+2,14,x+3,y+2,14,ink).set(x,y+1,15,0xffffff);
    if(I||A)g.set(s*9,y+3,14,ink);
    if(!A)strand(g,I?violet:brass,[s*2,15,13],[s*6,16,13],[s*8,15,13]);
    if(R){
      strand(g,hair,[s*11,15,5,1],[s*10,6,7,1],[s*8,2,11,1],[s*5,0,12,1],[0,0,12,1]);
      g.set(s*4,5,13,leather);
    }
    if(I){
      strand(g,skin,[s*11,10,3,3],[s*18,14,1,0]);
      strand(g,0xc28677,[s*12,11,6],[s*16,13,3]);
      strand(g,hair,[s*9,21,9,2],[s*11,12,10,1],[s*10,6,11,0]);
      oval(g,red,s*13,21,-5,2,3,3);
      for(let i=0;i<2;i++){
        const k=s*(23+4*i);
        strand(g,i?hair:0x562479,[s*15,22,-6,3],[s*21,19,-8,3],[k,9,-11,2],
          [k+s*3,-5,-13,1],[k,-13-i*5,-14,1],[k+s*3,-16-i*5,-13,0]);
      }
    }
    if(A){
      for(let i=-3;i<3;i++)strand(g,i%2?light:hair,[s*10,19,i*4,2],[s*12,7,i*4,2],[s*15,1,i*4,0]);
      strand(g,hair,[s*10,20,11,2],[s*10,10,12,1],[s*8,3,13,0]);
      strand(g,ink,[0,28,8,1],[s*7,26,9,1],[s*12,19,8,1]);
    }
  }
  const mouth=0x96554b;
  g.box(A||I?-1:-3,4,13,A||I?1:3,4,13,mouth);
  if(H)g.set(4,5,13,mouth);
  if(R)g.box(-1,1,13,1,2,13,hair);
  for(let i=-4;i<=4;i++){
    const x=i*2,c=i%3?hair:light;
    if(A)strand(g,c,[x,24,10,2],[x,19,14,2],[x,14+abs(i%2),14,1]);
    else if(I)strand(g,c,[x+2,24,7,2],[x-3,22,12,2],[x-6,18,13,0]);
    else{
      strand(g,c,[x,23,9,2],[x-(H?1:4),17+abs(i%3),13,0]);
      if(H)strand(g,c,[x,24,4,3],[x+3,32-abs(i),1,0]);
    }
  }
  if(H)for(let i=0;i<3;i++)strand(g,red,[9,22,9,1],[10+2*i,28-i*2,10,0]);
}
function torso(g,{H,I,R,A,skin}){
  const base=H?0x684331:I?0x907024:R?linen:blush;
  for(let y=0;y<40;y++){
    const w=(R?16:H?14:12)+r(2*sin(y*.11-1.4));
    band(g,I&&y<18?linen:A&&y<13?pink:base,y,1,w,y>=20?10:9);
  }
  band(g,skin,38,9,6);
  band(g,H?navy:R?leather:I?brass:blush,0,6,R?17:14,11);
  if(H){
    band(g,leather,37,6,9);
    for(let y=19;y<41;y++)g.box(-r((y-19)/3),y,11,r((y-19)/3),y,11,garnet);
    g.box(0,21,12,0,39,12,gold);
    for(const s of sides)for(const z of [-11,11])
      strand(g,gold,[s*8,6,z,1],[s*11,38,z,1]);
    for(const z of [-13,13])strand(g,navy,[-13,9,z,2],[14,38,z,2]);
    strand(g,0xd6aa82,[-9,12,15],[4,22,15],[12,34,15]);
    oval(g,gold,11,34,16,2);
    oval(g,0xe3ad90,0,3,12,5,3,1);
    g.box(-3,3,14,3,3,14,leather).box(0,1,14,0,5,14,leather);
  }else if(I){
    band(g,ink,38,6,7);
    for(const s of sides){
      strand(g,bronze,[s*12,39,6,2],[-s*11,16,9,2]);
      strand(g,leather,[s*3,20,11],[-s*3,14,11]);
      g.box(s*13,-3,4,s*17,5,9,leather).box(s*13,2,5,s*17,5,10,bronze);
    }
    oval(g,bronze,0,29,11,9,9,2);oval(g,umber,0,29,13,7,7,1);
    g.box(-1,23,15,1,35,15,leather).box(-6,28,15,6,30,15,leather);
    oval(g,shadow,-3,3,12,4,4,1);
  }else if(R){
    g.box(-2,6,11,2,37,11,red);
    for(const s of sides){
      strand(g,red,[s*9,31,11],[s*13,27,10],[s*9,22,11]);
      for(const z of [-12,12])strand(g,leather,[s*15,39,z,1],[-s*15,10,z,1]);
    }
    for(let i=0;i<3;i++)band(g,i===1?0x393423:0x504b2b,36+i*3,3,15-i,13-i);
    oval(g,shadow,0,25,14,5,5,2);oval(g,silver,0,25,16,3);
    g.box(-6,25,17,6,25,17,silver).box(0,18,17,0,32,17,silver);
    g.box(-4,-1,12,4,5,13,brass).box(-18,-9,5,-11,3,12,umber).set(-14,0,13,gold);
  }else{
    band(g,gold,2,2,14,12);band(g,garnet,17,2,13,10);
    for(let i=0;i<3;i++)band(g,i===1?red:pink,36+i*3,3,11,10);
    for(let y=20;y<36;y++){
      const w=Math.min(7,y-19);
      g.box(-w,y,11,w,y,12,brass).set(-w,y,13,gold).set(w,y,13,gold);
    }
    for(const s of sides){
      strand(g,red,[0,18,13,1],[s*3,13,13,1],[s*2,10,14,0]);
      strand(g,umber,[s*6,37,8,2],[s*16,33,5,3],[s*20,29,-5,2]);
    }
  }
}
function panels(g,{H,I,R,A}){
  if(H){
    for(let x=-15;x<=15;x++){
      const y=r(x*.45)-12;
      g.box(x,y,11,x,0,12,orange).box(x,y-4,11,x,y,12,x%3?orange:garnet);
      g.box(x,-20+abs(x),-12,x,0,-11,orange);
    }
  }else if(R){
    for(let i=0;i<34;i++){
      const w=17+r(i/5),gap=r(i*.18),c=i>31?red:linen;
      const back=-12-r(i*.32);
      g.box(-w,-i,back,w,-i,back+2,c);
      for(const s of sides){
        g.box(s*w,-i,back+1,s*(w-2),-i,11,c);
        g.box(s*gap,-i,11,s*w,-i,13,c).box(s*gap,-i,14,s*(gap+1),-i,14,red);
        if(i<=14)g.box(s*i,-i,14,s*(i+2),-i,14,leather);
        for(const rad of [10,14]){
          if(abs(i-19)>rad)continue;
          const x=r(sqrt(rad**2-(i-19)**2));
          if(x>gap)g.box(s*x,-i,14,s*(x+1),-i,14,red);
        }
      }
    }
  }else if(I){
    for(let i=0;i<23;i++){
      const w=15+r(i*.35);
      const back=-12-r(i*.32);
      g.box(-w,-i,back,w,-i,back+2,linen);
      if(i<14)for(const s of sides)g.box(s*w,-i,back+1,s*(w-2),-i,9-i,linen);
    }
  }else if(A){
    for(let i=0;i<7;i++)band(g,pink,-i,1,14+r(i*.65),12);
    for(let x=0;x<=16;x++){
      const y=-6-r(x*.57);
      g.box(x,y,12,x,-6,13,garnet).set(x,y,14,gold);
    }
  }
}
function cloak(g){
  for(let y=39;y>=-45;y--){
    const w=15+r((39-y)*.19);
    for(let x=-w;x<=w;x++){
      const z=-14+r(2*sin(x*.5)+(x/w)**2*7+(y-39)*.12);
      if(y>-43+2*sin(x*.5))g.box(x,y,z,x,y,z+2,abs(x)%10<3?0x472520:umber);
    }
  }
}
function arm(g,s,{H,I,R,A,skin}){
  const glove=H?garnet:I?0x77502b:R?plate:olive;
  band(g,H?0xffd2b3:I?ink:R?shadow:pink,-36,38,R?7:5);
  if(H){
    oval(g,0x654231,0,-1,-1,7,6,7);
    if(s>0)band(g,navy,-16,5,6);
    band(g,garnet,-37,12,6);band(g,red,-27,3,8);
  }else if(I){
    if(s>0){
      band(g,bronze,-11,15,8);band(g,leather,-10,12,1,9);
      for(const y of [-11,3])band(g,orange,y,2,9);
    }else for(let y=-16;y<-6;y+=4)band(g,violet,y,2,6);
    band(g,brass,-35,14,6);
    for(const y of [-33,-25])band(g,leather,y,3,6);
  }else if(R){
    oval(g,plate,0,-1,0,10,9,10);
    for(const y of [-11,-17,-26,-32,-38]){
      band(g,plate,y,5,y<-18?8:7);band(g,shadow,y,1,8);
      oval(g,silver,s*7,y+2,3,1);
    }
  }else{
    band(g,olive,-36,15,6);band(g,olive,-24,5,8);
    for(const y of [-36,-27]){
      band(g,plum,y,2,6);
      for(const x of [-2,2])oval(g,plum,x,y,6,2,1,1);
    }
  }
  oval(g,glove,0,-39,1,R?5:4,5,4);
  for(let i=-3;i<=3;i+=2)strand(g,I?skin:glove,[i,-40,3,1],[i,-44,2,1]);
}
function leg(g,s,{H,I,R,A}){
  const boot=H?ink:I?brass:R?plate:0xc27929;
  band(g,H?0x37271f:I?0x222931:R?shadow:plum,-26,27,R?7:6);
  band(g,boot,-46,22,5);
  if(H){
    for(const y of [-39,-30])band(g,0xa54126,y,4,6);
    for(const y of [-44,-35,-26])band(g,ink,y,5,7);
  }else if(I){
    for(const y of [-8,-13])band(g,s<0?leather:violet,y,2,6);
    band(g,brass,-23,5,8);
    for(let i=0;i<3;i++){
      oval(g,bronze,0,-26-i*4,4,7-i,5,4);
      strand(g,orange,[-5,-25-i*4,6],[0,-28-i*4,8],[5,-25-i*4,6]);
    }
  }else if(R){
    band(g,plate,-44,26,7);
    oval(g,silver,0,-24,5,7,6,4);band(g,shadow,-41,2,7);
  }else{
    band(g,bronze,-9,10,7);band(g,boot,-43,28,6);
    band(g,linen,-19,6,7);band(g,gold,-20,1,7);
    for(const d of sides)strand(g,plum,[d*5,-24,4,1],[0,-28,7,1],[-d*5,-32,4,1]);
    for(const y of [-34,-38,-42])oval(g,navy,s*5,y,4,1);
    band(g,red,-45,2,6);
  }
  band(g,boot,-48,5,6);oval(g,R?leather:boot,0,-47,4,6,3,9);
  g.box(-5,-50,-4,5,-50,11,ink).box(-5,-44,5,5,-44,8,H?bronze:R?plate:boot);
}
function grip(g){
  band(g,leather,-7,14,1);
  for(let i=-6;i<6;i+=3)band(g,brass,i,1,1);
  band(g,gold,5,2,5,3);
  for(const s of sides)strand(g,gold,[s*4,6,0,1],[s*5,2,0,1],[s*4,0,0,0]);
  oval(g,gold,0,-7,0,2);
}
function bow(g){
  for(const s of sides){
    strand(g,brass,[0,0,0,2],[0,s*16,2,2],[0,s*31,-7,1],[0,s*39,-6,1]);
    strand(g,gold,[0,s*30,-7,1],[0,s*37,-7,1],[0,s*41,-4,0]);
    strand(g,linen,[0,0,-12],[0,s*39,-6]);
  }
  band(g,leather,-5,10,2);
}
function equip(part,R,u,{H,I,A}){
  const travel=[],combat=[];
  if(H){
    R.twin=true;
    for(const s of sides){
      const scabbard=part(R.hips,'case',g=>{
        band(g,umber,-37,38,2);band(g,bronze,-4,5,3);band(g,gold,-38,2,2);
      });
      scabbard.position.set(s*.18,0,.06);scabbard.rotation.x=.67;
      const hilt=part(scabbard,'hilt',grip);
      hilt.rotation.x=Math.PI;hilt.position.y=.1;travel.push(hilt);
      const blade=part(s>0?R.rHand:R.lHand,'sword',g=>{
        grip(g);g.box(-2,7,-1,2,40,1,silver).box(0,7,2,0,40,2,0xf2fbff);
        strand(g,silver,[0,40,0,2],[0,45,0,0]);
      });
      blade.rotation.x=Math.PI/2;blade.userData.wfx=s>0?'main':'off';combat.push(blade);
    }
  }else if(I){
    const quiver=part(R.torso,'quiver',g=>{
      band(g,leather,-21,44,5);
      for(const y of [-21,21])band(g,bronze,y,3,6);
      for(const x of [-4,-1,2,4])g.box(x,22,0,x,38,0,brass).box(x,31,0,x+1,38,1,silver);
    });
    quiver.position.set(-.04,.24,-.21);quiver.rotation.z=.54;
    const back=part(R.torso,'bow',bow);
    back.position.set(0,.26,-.29);back.rotation.order='ZXY';back.rotation.z=.83;back.rotation.y=-1.57;
    back.scale.y=1.26;travel.push(back);
    combat.push(part(R.lHand,'bow',bow));
  }else if(A){
    const staff=part(R.rHand,'staff',g=>{
      band(g,0x64476c,-47,94,1);band(g,plum,38,11,3);
      for(const y of [39,43,47])band(g,gold,y,2,3);
      for(const s of sides)strand(g,orange,[0,45,0,1],[s*6,47,0,1],[s*9,43,0,1],[s*7,39,0,0]);
    });
    staff.rotation.z=-.22;staff.userData.wfx='main';return;
  }else{
    const mace=part(R.rHand,'mace',g=>{
      band(g,leather,-7,34,2);band(g,brass,20,4,3);oval(g,shadow,0,29,0,7);
      for(const s of sides)for(const y of [26,32]){
        strand(g,silver,[s*5,y,0,2],[s*10,y,0,0]);
        strand(g,silver,[0,y,s*5,2],[0,y,s*10,0]);
      }
    });
    mace.rotation.x=Math.PI/2;combat.push(mace);
    const charm=part(R.hips,'charm',g=>{
      band(g,leather,-9,10,1);oval(g,silver,0,-10,0,3,4,3);
      g.box(0,-13,3,0,-7,3,shadow);
    });
    charm.position.set(.18,0,.11);travel.push(charm);
  }
  combat[0].userData.wfx='main';
  for(const m of combat)m.visible=false;
  u.swords={travel,combat};
}
export function foresight(root,id,spec,Grid,cached,cell){
  const [scale,skin,hair,light,eye]=looks[id];
  const p={skin,hair,light,eye,H:id==='hekkeran',I:id==='imina',R:id==='roberdyck',A:id==='arche'};
  const u=root.userData,R=u.rig;
  R.body.scale.setScalar(scale);R.scale=scale;
  const part=tailor(R,(joint,key,draw)=>{
    const geo=cached('foresight:'+id+':'+key,()=>{
      const g=new Grid();draw(g);return g.geometry(-.5,0,-.5,cell,true);
    });
    const m=new Mesh(geo,u.mat);joint.add(m);return m;
  },p.R?'momon':p.H?'brain':'nabe',cell);
  for(const j of [R.head,R.torso,R.armL,R.armR,R.legL,R.legR])
    for(const m of [...j.children])if(m.isMesh)j.remove(m);
  if(p.R){
    R.legL.position.x=-.116;R.legR.position.x=.116;
  }
  part(R.head,'portrait',g=>portrait(g,p));
  part(R.torso,'torso',g=>torso(g,p));
  const cloth=part(R.hips,'panels',g=>panels(g,p));
  cloth.rotation.x=-.16;
  if(p.A)part(R.torso,'cloak',cloak);
  for(const s of sides){
    part(s<0?R.armL:R.armR,'arm'+s,g=>arm(g,s,p));
    part(s<0?R.legL:R.legR,'leg'+s,g=>leg(g,s,p));
  }
  equip(part,R,u,p);
  u.weapon=spec.weapon;u.metal=spec.metal;u.spec=spec;u.height=126*cell*scale;
  return root;
}

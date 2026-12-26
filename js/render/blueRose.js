import {Mesh} from '../../vendor/three/three.module.min.js';
import {tailor,rightHanded,inSkirt,brow} from './tailor.js';
import {oval,strand} from './voxelShapes.js';
const {abs,round:r,sin,sqrt}=Math, sides=[-1,1];
function band(g,c,y,h,w,d=w){
  for(let x=-w;x<=w;x++){
    const z=r(d*sqrt(1-(x/(w+.5))**2));
    g.box(x,y,-z,x,y+h-1,z,c);
  }
}
const ink=0x201b29, ivory=0xffefd6, gold=0xe7a63c, sun=0xffda80, silver=0xbac3d6,
  teal=0x075174, ruby=0xc01e42, wine=0x611630, rose=0xa33558, rust=0x9e3024,
  cloak=0xb31331, plum=0x39344f, amber=0xf39e31, leather=0x473735, blue=0x1952ac;

function portrait(g,{L,E,G,T,hair,skin,accent,masked}){
  oval(g,E?cloak:hair,0,15,-2,E?16:13,E?17:14,E?16:13);
  oval(g,skin,0,12,3,11,12,10);
  for(let y=0;y<=21;y++){
    brow(g,skin,y,Math.min(10,(G?6:E?5:3)+y));
  }
  if(masked){
    oval(g,ivory,0,12,11,11,12,4);
    g.box(-10,11,15,10,11,15,ink).box(0,12,15,0,17,15,ink);
    oval(g,ruby,0,18,16,1,2,1);
    g.set(0,19,17,0xff98ae);
  }else{
    const iris=L?0x298755:G?0x3576a0:ruby;
    for(const s of sides){
      const x=s*5;
      g.box(x-3,9,13,x+3,11,13,ivory).box(x-1,9,14,x+1,11,14,iris);
      g.box(x-3,12,14,x+3,12,14,ink).set(s*9,13,14,ink).set(x,11,15,ivory);
      strand(g,leather,[s*2,15,13],[s*6,16,13],[s*8,15,13]);
      if(G)g.set(s*4,5,13,leather);
    }
    g.box(-2,4,13,2,4,13,0x984f4b);
    if(G)g.box(-3,4,13,3,4,13,leather);
  }
  if(L||G){
    band(g,silver,19,G?3:1,12,14);
    oval(g,silver,0,19,14,2,2,1);g.set(0,19,15,G?ruby:teal);
  }
  for(const s of sides){
    if(E)strand(g,cloak,[s*12,24,8,4],[s*13,13,7,4],[s*12.5,2,5,4]);else oval(g,hair,s*10,19,4,4,8,6); // (the temples: hair, or the hood's edge)
    if(E){
      if(masked){
        strand(g,ink,[s*5,11,16],[s*6,6,15],[s*7,3,14]);
        strand(g,ink,[s*6,7,15],[s*9,5,14]);
      }else strand(g,hair,[0,24,12,2],[s*6,19,13,2],[s*10,12,14,0]);
      strand(g,cloak,[0,28,8,4],[s*10,23,11,4],[s*14,14,8,3],[s*14,4,4,4]);
      strand(g,hair,[s*10,21,13,2],[s*10,5,16,1],[s*8,-13,18,0]);
    }else{
      strand(g,hair,[0,24,9,3],[s*6,27,9,3],[s*10,21,10,2],[s*10,9,10,2]);
      if(G)for(let i=-2;i<=2;i++)
        strand(g,i%2?hair:gold,[s*10,18,i*4,2],[s*13,8,i*4,2],[s*11,2,i*4+1,1]);
      if(L){
        strand(g,hair,[s*3,22,12,2],[s*10,16,13,2],[s*16,14,12,0]);
        strand(g,sun,[s*10,17,10,1],[s*11,5,11,1],[s*10,-7,13,0]);
      }
      if(T){
        strand(g,accent,[0,26,8,1],[s*9,22,8,1],[s*12,15,3,1],[s*11,10,-8,1]);
        strand(g,hair,[s*2,21,13,1],[s*9,26,14,1],[s*11,14,14,1],[s*9,5,15,0]);
        strand(g,accent,[0,29,-6,1],[s*10,35,-5,1],[s*8,40,-6,1],[0,29,-6,1]);
      }
    }
  }
  if(T){
    strand(g,hair,[0,27,-6,3],[4,34,-12,7],[8,38,-16,5],[11,42,-19,0]);
    oval(g,accent,0,29,-6,3);
  }
  if(L){
    for(let i=0;i<6;i++)oval(g,i%2?blue:0x3686da,-11+2*Math.cos(i),20+2*sin(i),12,2);
    oval(g,teal,-11,20,14,2);
  }
}

function bodice(g,{L,E,G,T,skin,accent,hair}){
  const base=L?teal:E?plum:G?wine:leather;
  for(let y=0;y<40;y++){
    const w=(G?17:12)+r(3*sin(y*.11-1.2));
    band(g,T&&y<18?skin:base,y,1,w,G?11:8);
  }
  band(g,L?rust:G?ink:skin,38,8,6);
  band(g,L?gold:E?plum:G?rose:ink,0,4,G?17:14,10);
  for(const s of sides){
    if(L){
      oval(g,ivory,s*7,26,7,8,8,6);
      strand(g,ivory,[s*11,40,-5,3],[s*11,38,6,3],[s*10,31,9,3]);
      for(let i=0;i<2;i++)strand(g,gold,[0,21+6*i,11],[s*6,25+6*i,13],[s*12,25+6*i,11]);
      strand(g,gold,[s*13,19,6],[s*7,17,9],[0,20,10]);
      strand(g,teal,[s*6,1,10,2],[s*16,-10,6,2],[s*19,-12,0,1]);
      strand(g,gold,[s*7,2,12],[s*17,-9,8]);
    }else if(G){
      oval(g,rose,s*9,26,10,9,8,6);
      oval(g,wine,s*9,26,15,5,5,2);
      oval(g,rose,s*9,26,17,2);
      for(let i=-1;i<=1;i++)strand(g,wine,[s*9+i*4,31,14,2],[s*9+i*4,34,17,0]);
      oval(g,wine,s*16,-5,3,5,11,7);
    }else if(E){
      strand(g,ivory,[s*7,26,8],[s*6,15,8],[s*8,1,9]);
      for(const y of [4,23])oval(g,gold,s*7,y,9,2,2,1);
      strand(g,cloak,[s*14,37,-3,5],[s*23,44,-2,3],[s*30,38,-3,1],[s*27,30,-3,0]);
    }else{
      oval(g,leather,s*6,25,7,7,7,5);
      for(let i=0;i<7;i++)g.box(s*(6+i),1-i,11,s*12,1-i,11,accent);
      for(let y=4;y<18;y++)for(let x=-9;x<=9;x++)
        if((x+s*y)%8===0){
          const z=r(8*sqrt(1-(x/10)**2))+1;
          g.set(x,y,z,leather).set(x,y,-z,leather);
        }
    }
  }
  if(E){
    // Overlap the hip panels while the chest turns during casting.
    for(let y=-4;y<=37;y++){
      bandBack(g,cloak,y,21,-17);
      for(const s of sides){
        const edge=11-r(y*.22);
        strand(g,cloak,[s*20,y,-16,2],[s*18,y,0,2],[s*edge,y,12,2]);
        strand(g,wine,[s*edge,y,12,1],[s*(edge+1),y,13,1]);
      }
    }
  }else if(L){
    strand(g,gold,[0,3,10],[0,19,10],[0,29,12]);
    for(let i=0;i<8;i++)oval(g,i%2?hair:sun,3*sin(i),41-i*6,-14,8-i*.5,6,6);
  }else if(G){
    for(let i=0;i<3;i++)band(g,rose,6+i*4,1,16+i,12);
    band(g,wine,37,6,19,13);
    for(let i=0;i<40;i++)bandBack(g,rust,i,13+r(i*.23),-15);
    for(let i=0;i<4;i++)g.box(-7,-i*4,11,7,2-i*4,12,rose);
  }else{
    for(let i=0;i<3;i++)band(g,T?amber:i===1?wine:cloak,32+i*5,5,(T?15:20)-i*2,14-i);
    if(T)for(const x of [-7,5]){
      const y=x<0?37:41;
      g.box(x-2,y,13,x+2,y,13,accent).box(x,y-2,13,x,y+2,13,accent);
    }
  }
}
function bandBack(g,c,y,w,z){
  for(let x=-w;x<=w;x++){
    const fold=z+r(2*sin(x*.55));
    g.box(x,y,fold,x,y,fold+2,c);
  }
}
function drape(g,{L,E,accent}){
  if(E){
    for(let i=0;i<48;i++){
      const w=21+r(i*.22);
      for(let x=-w;x<=w;x++){
        if(i>41+5*sin(x*.74))continue;
        const z=r(-18-i*.13+13*(x/w)**2+2*sin(x*.51));
        g.box(x,-i,z,x,-i,z+2,cloak);
      }
      for(const s of sides){
        if(i<43+3*s)strand(g,cloak,[s*w,-i,-7,2],[s*(w-3),-i,6,2],[s*(11+r(i*.34)),-i,12,1]);
      }
      if(i<21)band(g,plum,-i,1,14+r(i*.25),12);
    }
    for(let x=-15;x<=15;x++)g.box(x,-19,10,x,-24-r(4*sin(x*.62)),11,plum);
  }else if(L){
    for(let i=0;i<45;i++){
      const w=5+r(i/16);
      for(const z of [-12,12]){
        g.box(-w,-i,z,w,-i,z+1,teal);
        for(const x of [-w,0,w])g.set(x,-i,z+Math.sign(z),gold);
      }
    }
    for(const y of [-13,-34])for(const s of sides)strand(g,gold,[0,y+3,14],[s*2,y,14],[0,y-3,14]);
  }else{
    strand(g,amber,[0,0,12,3],[-9,-14,14,3],[-16,-28,14,2]);
    strand(g,accent,[0,0,-12,3],[4,-27,-13,3]);
  }
}
function arm(g,s,{L,E,G,T,skin,accent}){
  band(g,L?rust:G?wine:E?plum:leather,-38,40,G?8:5);
  if(G){
    band(g,wine,-9,16,11,12);band(g,rust,-10,3,11);
    for(const y of [4,-22]){
      band(g,rose,y-3,5,y>0?12:10);
      strand(g,wine,[s*9,y,0,3],[s*16,y,0,0]);
      oval(g,wine,0,y,y>0?12:10,2);
    }
    for(let i=0;i<3;i++)band(g,0xbb6638,-36+i*3,1,8);
  }else if(L){
    if(s>0)band(g,teal,-12,8,6);
    for(const y of [-6,-13])strand(g,s>0?gold:silver,[-5,y,3],[5,y-4,3]);
    for(let i=0;i<15;i++)band(g,i%14?ivory:gold,-35+i,1,5+r(i*.21));
  }else if(E){
    band(g,cloak,-9,13,7);
    for(let i=-2;i<=2;i++)oval(g,ruby,i*2,-35,4,1);
  }else{
    band(g,skin,-8,11,5);
    for(let i=0;i<3;i++)oval(g,silver,s*4,-23-i*4,2,3,3,4);
    band(g,amber,-35,6,7);band(g,accent,-37,2,6);
  }
  oval(g,G?wine:E?plum:ink,0,-39,1,G?6:4,5,4);
  for(let i=-3;i<=3;i+=2)strand(g,T?skin:L?silver:G?wine:plum,[i,-40,3,1],[i,-44,2,1]);
}
function leg(g,s,{L,E,G,T,accent,skin}){
  band(g,L?rust:E?leather:skin,-44,45,G?8:5);
  if(L){
    band(g,ivory,-45,20,5);
    for(const y of [-23,-27,-43])band(g,gold,y,3,7);
    g.box(0,-43,6,0,-25,6,gold);
    if(s>0)band(g,teal,-16,6,6);
    else for(let y=-4;y>-20;y-=6)strand(g,silver,[-5,y,3],[0,y-2,6],[5,y-4,3]);
  }else if(G){
    band(g,ink,-5,6,8);band(g,wine,-44,34,8);
    for(const y of [-21,-25,-40]){
      band(g,rose,y,2,9);
      strand(g,rose,[s*8,y,0,2],[s*13,y,0,0]);
      oval(g,wine,0,y,9,2);
    }
  }else if(E){
    band(g,plum,-39,3,7);band(g,ivory,-44,5,5);
    if(s<0)band(g,ruby,-36,2,6);
  }else{
    oval(g,amber,0,-11,0,9,12,9);
    band(g,accent,-20,2,8);band(g,amber,-23,3,7);
    for(let y=-34;y<-22;y++)for(let x=-5;x<=5;x++)
      if((x+y)%6===0||(x-y)%6===0)g.set(x,y,r(sqrt(26-x*x)),leather);
    band(g,ink,-45,12,5);band(g,leather,-37,4,6);band(g,accent,-43,2,6);
  }
  const shoe=L?ivory:E?plum:ink;
  band(g,shoe,-48,5,6);oval(g,shoe,0,-47,4,6,3,9);
  g.box(-5,-50,-4,5,-50,11,L?gold:ink).box(-5,-44,5,5,-44,7,L?gold:G?rose:T?leather:plum);
}

function weapon(g,{L,G,accent}){
  if(G){
    band(g,ink,-16,62,2);
    for(const y of [-16,-6,9,24,32])band(g,gold,y,3,3);
    for(let x=-12;x<=12;x++){
      const size=abs(x)>8?8:7;
      g.box(x,41-size,-size,x,41+size,size,abs(x)===12?plum:gold);
    }
    strand(g,gold,[0,48,0,4],[0,55,0,0]);
    strand(g,gold,[-11,41,0,5],[-21,38,0,0]);
  }else if(L){
    band(g,0x973779,-10,22,2);oval(g,blue,0,-11,0,3);
    for(let y=11;y<=84;y++){
      const w=Math.min(7,3+y-11,r((85-y)*.42));
      g.box(-w,y,-1,w,y,1,0x101c58);
      for(const s of sides)g.set(s*w,y,1,0x548dec);
      if(y%8===0)oval(g,0x70cfff,r(3*sin(y)),y,2,1);
    }
    for(const s of sides)strand(g,silver,[0,13,2],[s*4,21,2],[0,29,2],[-s*4,21,2],[s*4,21,2]);
  }else{
    band(g,ink,-6,13,1);band(g,silver,6,2,5,2);
    for(let y=8;y<=30;y++){
      const x=r((y-8)**2/85),w=Math.min(3,r((30-y)*.3));
      g.box(x-w,y,-1,x+w,y,1,silver).set(x,y,2,accent);
    }
    oval(g,silver,0,-7,0,2);g.set(0,-7,2,ink);
  }
}
function equip(part,R,u,p){
  if(p.E)return;
  const draw=g=>weapon(g,p),held=part(R.rHand,'held',draw);
  held.rotation.set(Math.PI/2,Math.PI/2,0);held.userData.wfx='main';held.visible=false;
  const back=part(R.torso,'back',p.T?g=>{
    band(g,0x213633,6,27,3);band(g,ink,-6,13,1);oval(g,silver,0,-7,0,2);
  }:draw);
  back.position.set(p.T?-.18:-.26,p.T?.12:.52,p.L?-.33:p.T?-.2:-.26); // the hilt to the right hand
  back.rotation.z=p.T?-1.88:.5-Math.PI;
  u.swords={travel:[back],combat:[held]};
}
export function blueRose(root,id,spec,options,Grid,cached,cell){
  const L=id==='lakyus',G=id==='gagaran',E=id==='evileye',T=!L&&!G&&!E;
  const scale=spec.scale||(T?.88:.97),masked=E&&!options.unmasked;
  const p={L,G,E,T,masked,hair:T||E?0xeaa457:G?0xd69b51:0xf2be55,skin:G?0xe9ae86:0xffd9bc,accent:id==='tia'?blue:ruby};
  const u=root.userData,R=u.rig;
  R.body.scale.setScalar(scale);R.scale=scale;
  const part=tailor(R,(joint,key,draw)=>{
    const geo=cached('blueRose:'+id+masked+':'+key,()=>{
      const g=new Grid();draw(g);return g.geometry(-.5,0,-.5,cell,true);
    });
    const m=new Mesh(geo,u.mat);joint.add(m);return m;
  },p.G?'momon':'nabe',cell);
  for(const j of [R.head,R.torso,R.armL,R.armR,R.legL,R.legR])
    for(const m of [...j.children])if(m.isMesh)j.remove(m);
  if(G){
    R.legL.position.x=-.116;R.legR.position.x=.116;
  }
  part(R.head,'portrait',g=>portrait(g,p));
  part(R.torso,'bodice',g=>bodice(g,p));
  if(!G){
    const cloth=part(R.hips,'drape',g=>drape(g,p));
    if(E)inSkirt(R,cloth,'long');else cloth.rotation.x=-.14;
  }
  for(const s of sides){
    part(s<0?R.armL:R.armR,'arm'+s,g=>arm(g,s,p));
    part(s<0?R.legL:R.legR,'leg'+s,g=>leg(g,s,p));
  }
  equip(part,R,u,p);
  if(L)u.holdAs='greatsword';
  rightHanded(R);
  u.weapon=spec.weapon;u.metal=spec.metal;u.spec=spec;u.height=126*cell*scale;
  return root;
}

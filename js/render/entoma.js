import {tailor,rightHanded,inSkirt} from './tailor.js';
// Entoma Vasilissa Zeta. Coordinates are third-voxels relative to the moving joints.
import * as T from '../../vendor/three/three.module.min.js';
const ink=0x21131f, hair=0x57203f, wine=0x853960, shine=0xc2789d, white=0xfff3fb,
 lace=0xceb1d1, silk=0x59342a, fold=0x341e20, gold=0xe8ae54, red=0xb61f23,
 skin=0xffdfc7, shell=0x443263, iris=0xdb2435;
const {round,abs,sqrt,cos,sin}=Math;
const sides=[-1,1];
import {oval,strand} from './voxelShapes.js';
function coiffure(g){
  oval(g,hair,0,12,-2,12,12,10);
  for(let i=-10;i<=10;i+=3){
    const z=-round(sqrt(125-i*i));
    strand(g,wine,[i*.45,22,-3,1],[i,15,z,2],[i,6,z+1,1],[i*.8,3,z+3,0]);
  }
  for(const s of sides){
    oval(g,hair,s*10,17,-5,6,7,6);
    for(let j=-4;j<=4;j+=3){
      strand(g,wine,[s*9,22,j-5,2],[s*14,19,j-5,2],[s*15,15,j-5,1],[s*12,12,j-5,1]);
    }
    // Raised ridges follow the curve of each chitin bun.
    for(const z of [-8,-4]){
      strand(g,shine,[s*9,23,z],[s*14,21,z],[s*16,17,z],[s*15,14,z]);
      strand(g,ink,[s*12,22,z-1],[s*16,18,z-1],[s*16,15,z-1]);
    }
    strand(g,hair,[s*12,15,-6,2],[s*17,7,-5,1.5],[s*16,2,-3,1],[s*14,0,-1,0]);
    strand(g,0xe4922e,[s*3,21,3,1],[s*5,30,4,1],[s*9,37,5,0],[s*13,34,6,0],[s*14,30,6,0]);
  }
  for(let i=-4;i<=4;i++){
    const y=23-round(i*i*.33);
    oval(g,i%2?lace:white,i*3,y,3,2.5,3,3);
    strand(g,white,[i*3,y,5,2],[i*3,y+3,5,0]);
  }
}
function mask(g){
  oval(g,skin,0,11,4,10,11,8);
  for(let y=2;y<18;y++){
    const w=Math.min(9,3+y);
    g.box(-w,y,7,w,y,11,skin);
  }
  for(const s of sides){
    g.box(s*3,8,12,s*7,12,12,white).box(s*4,8,13,s*6,12,13,iris)
      .box(s*5,9,14,s*5,12,14,ink).box(s*3,13,13,s*7,13,13,ink)
      .set(s*8,14,13,ink).set(s*4,12,14,white).set(s*6,8,14,0xff7a6a)
      .box(s*6,6,12,s*6,7,12,ink).box(s*7,6,12,s*8,6,12,0xf5ae9e);
    g.set(s*4,12,15,white).set(s*6,9,15,0xff6750).set(s*7,13,14,ink);
    strand(g,hair,[s*3,16,12],[s*6,17,12]);
    strand(g,hair,[s*6,19,7,3],[s*11,13,7,2.6],[s*10,6,8,2],[s*8,3,10,0]);
    strand(g,shine,[s*9,17,10],[s*11,12,10],[s*10,7,10]);
  }
  strand(g,0x8f5650,[-3,4,12],[-2,3,12],[0,4,12],[2,3,12],[3,4,12]);
  for(let i=-2;i<=2;i++){
    const x=i*3;
    strand(g,i%2?hair:wine,[x-2,22,5,2],[x,21,10,2.6],[x+3,18,12,2],[x+5,15,12,0]);
    strand(g,shine,[x-1,23,8],[x+1,21,13],[x+3,19,14]);
  }
}
function predator(g){
  for(const s of sides)for(let i=0;i<4;i++){
    const y=i*6;
    strand(g,wine,[s*7,y+2,6,2],[s*(14+i),y+5,8,2],[s*(17+i),y,12,1],[s*(15+i),y-3,14,0]);
  }
  oval(g,0x333044,0,11,5,12,12,9);
  for(const s of sides)for(const [x,y,z,r] of [[7,11,13,3.4],[3,18,12,2.4],[2,12,15,1.4],[9,16,10,1.6]]){
    oval(g,ink,s*x,y,z,r+1);oval(g,0x921433,s*x,y,z+1,r);
    oval(g,iris,s*x,y+1,z+2,r*.72);g.set(s*x-1,y+1,round(z+r+1),white);
  }
  for(const s of sides){
    g.set(s*7-1,12,18,white).set(s*7,13,17,0xff6473);
    strand(g,0x696080,[s*4,7,15],[s*8,6,14],[s*11,10,11]);
  }
  oval(g,0x120b1a,0,4,14,5,6,2);
  for(const s of sides){
    strand(g,white,[s*6,6,14,1.8],[s*6,3,17,1.5],[s*3,-1,19,0]);
    strand(g,lace,[s*4,0,14,1],[s*2,3,17,0]);
    g.set(s*2,8,16,white);
  }
}
function dress(g){
  g.box(-4,25,-4,4,34,4,ink);
  for(let y=0;y<=30;y++){
    const w=round(10+abs(y-13)*.2);
    g.box(-w,y,-6,w,y,6,y>=8&&y<=13?ink:silk);
    if(y>13){
      const x=round((y-19)*.72);
      g.box(-x-2,y,7,-x+2,y,7,lace).box(x-3,y,8,x+2,y,8,white).set(x-3,y,9,wine);
    }
  }
  // Pleated skirt, longer behind and on her left.
  for(let y=7;y>=-27;y--){
    const w=13+(7-y)*.34;
    for(let i=0;i<240;i++){
      const a=i*Math.PI/120, p=cos(18*a), x=round((w+p)*sin(a)),z=round((w*.66+p)*cos(a));
      const hem=round(-17-5*sin(a)+6*cos(a));
      if(y<hem-2)continue;
      g.set(x,y,z,y<=hem+1?(p>0?white:lace):p<-.55?fold:p>.65?0x704435:silk);
      if(abs(a<Math.PI?a:a-2*Math.PI)<.86 && y>hem+2){
        const edge=y-hem;
        g.set(x,y,z+2,edge===5?red:edge<5?lace:white);
      }
    }
  }
  for(const s of sides){
    for(let i=0;i<6;i++)oval(g,i%2?white:lace,s*(11+i*.65),17+i*3,5,2,3,2);
    oval(g,0xb63359,s*6,30,7,3,2,2);
    strand(g,red,[0,11,12,1.6],[s*7,15,12,1.4],[s*11,13,12,1.7],[s*10,8,12,1.4],[s*6,8,12,1.3],[0,11,12,1]);
    strand(g,red,[s*2,10,12,1],[s*7,4,15,1.3],[s*9,-5,17,1.3],[s*8,-10,18,2],[s*6,-13,18,0]);
  }
  for(const s of sides){
    strand(g,0xff5341,[s*2,12,14],[s*7,15,14],[s*10,14,14]);
    strand(g,0x7d0a1d,[s*2,10,14],[s*7,7,13],[s*10,8,14]);
    strand(g,0xf34835,[s*3,9,14],[s*7,4,16],[s*9,-5,18],[s*8,-9,20]);
    strand(g,lace,[s*10,30,-6],[s*8,22,-7],[s*6,14,-7]);
    oval(g,0x99214a,s*3,30,-6,3,2,2);
    g.set(s*3,31,-8,shine);
  }
  oval(g,0xe33c32,0,11,13,2);
}
function sleeve(g,s){
  strand(g,0xc89c76,[0,0,0,2],[s*6,-9,0,2],[s*14,-13,0,2]);
  for(let y=-4;y>=-58;y--){
    const t=-y, width=Math.max(1,round(Math.min(10,t*.55,(60-t)*.53)));
    const x=round(Math.min(10,t*.48)),depth=round(width*.71);
    for(let j=-width;j<=width;j++){
      const z=round(depth*sqrt(1-(j/width)**2));
      const col=t<10?silk:t===11||t===14||t===15?gold:j<-width*.6?fold:j>width*.77?red:silk;
      g.box(s*(x+j),y,-z,s*(x+j),y,z,col);
      if(t>=17&&t<55){
        const crease=round(width*.37*sin(t*.09));
        if(j===crease||j===crease-1)
          g.box(s*(x+j),y,-z-1,s*(x+j),y,z+1,j===crease?0x794839:fold);
        if(j===round(width*.72))g.set(s*(x+j),y,z+1,red);
      }
      if(t===11||t===14)g.set(s*(x+j),y,z+1,0xffdb80);
      if(j>width*.77&&t>17&&t<46){
        g.box(s*(x+j+1),y,-z,s*(x+j+2+t%4),y,z,t%4===0?white:lace);
      }
    }
  }
}
function claw(g,s,outer){
  const pts=outer?[[0,0,0,3],[s*20,32,-8,3],[s*44,23,-5,4],[s*53,-15,5,5],[s*49,-37,16,4],[s*36,-49,25,0]]:
    [[0,0,0,2],[s*20,8,-8,2],[s*35,-8,-1,3],[s*39,-30,9,3],[s*28,-41,20,0]];
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i];
    strand(g,i%2?shell:0x675681,a,b);
    const [x,y,z,w]=a;
    oval(g,0x302044,x,y,z,w+.65);
    oval(g,0x756094,x,y,z+w*.55,w*.72);
    g.set(x-1,y+1,z+w+1,0xdec9ee);
    strand(g,0xa28ec2,...[a,b].map(([x,y,z,r])=>[x,y,z+r,r*.32]));
  }
}
export function entoma(root,Grid,cached,cell,reveal){
  const ud=root.userData,R=ud.rig;
  const part=tailor(R,meshPart,'entoma',cell);
  function meshPart(j,key,draw){
    const geo=cached('entoma:'+key,()=>{const g=new Grid();draw(g);return g.geometry(-.5,0,-.5,cell,true);});
    const mesh=new T.Mesh(geo,ud.mat);j.add(mesh);return mesh;
  }
  for(const joint of [R.head,R.torso,R.armL,R.armR,R.legL,R.legR])
    for(const m of [...joint.children])if(m.isMesh)joint.remove(m);
  part(R.head,'hair',coiffure);
  inSkirt(R,part(R.torso,'silk',dress),'dress');
  const face=part(R.head,'mask',mask), maw=part(R.head,'eyes',predator), legs=[];
  for(const s of sides){
    const side=s<0?'L':'R';
    part(R['leg'+side],'stocking',g=>{
      for(let y=-1;y>=-34;y--){const w=y<-23?2:3;g.box(-w,y,-w,w,y,w,0xa45458);}
      for(let j=-3;j<=3;j++){
        const y=-17+s*j;
        g.box(j,y,-3,j,y+2,3,0xd29a76);
        g.set(j,y+2,3,0xf1c79a);
      }
      g.box(-2,-27,-2,2,-25,2,0xd29a76);
      g.box(-3,-36,-3,3,-34,7,ink).box(-3,-34,3,3,-32,6,fold).box(-2,-31,2,2,-30,3,ink);
    });
    part(R['arm'+side],'sleeve'+side,g=>sleeve(g,s));
    for(const outer of [false,true]){
      const pivot=new T.Group();pivot.position.set(s*8*cell,(outer?27:16)*cell,-7*cell);
      R.torso.add(pivot);legs.push(pivot);
      part(pivot,'limb'+side+outer,g=>claw(g,s,outer));
    }
  }
  rightHanded(R);
  ud.entoma={face,maw,legs};
  ud.height=106*cell*R.scale;
  setRevealed(root,reveal);
  return root;
}
export function setRevealed(root,on){
  const e=root.userData.entoma;
  if(!e)return;
  e.face.visible=!on;e.maw.visible=!!on;
  for(const leg of e.legs)leg.visible=!!on;
}

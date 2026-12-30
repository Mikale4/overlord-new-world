import { Mesh } from '../../vendor/three/three.module.min.js';
import { tailor, rightHanded } from './tailor.js';
import { head, hair, blindfold, ears, mask, features } from './sorcererHeads.js';
import { repaint } from './moods.js';
import { chest, waist, arm, leg, kingArm, elbowBall, second } from './sorcererClothes.js';
import { mahoraga, agito, halo } from './shikigami.js';

const sides=[-1,1];
// Hair is a shell, and a good part of its faces look at the skull or at the next lock: those no straight line out of the
// head comes to are not drawn. The faces are in the order in which Grid.geometry makes them.
const ways=[65536,-65536,256,-256,1,-1],about=[];
for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let c=-1;c<2;c++)if(a||b||c)about.push(a*65536+b*256+c);
function outside(g,geo) {
  const full=new Uint8Array(1<<24),i=geo.index.array,keep=[];let n=0;
  for(let x=-23;x<23;x++)for(let y=2;y<56;y++)for(let z=-23;z<23;z++)
    if(((x+.5)/22.8)**2+((y-28.5)/26.8)**2+((z+.5)/22.8)**2<1)full[g.k(x,y,z)]=1;
  for(const k of g.m.keys())full[k]=1;
  for(const k of g.m.keys())for(const w of ways){
    const at=k+w;
    if(g.m.has(at))continue;
    if(!full[at]&&about.some(d=>{for(let q=at+d,s=0;s<30;s++,q+=d)if(full[q])return false;return true;}))for(let j=0;j<6;j++)keep.push(i[n+j]);
    n+=6;
  }
  geo.setIndex(keep);return geo;
}
// where in the geometry the cells are that a look may paint over: [first corner, how many, x, y, the bare colour, the colour now]
function places(g) {
  const want=new Map(g.cells.map(([i,j,l,x,y,bare])=>[g.k(i,j,l),[x,y,bare]])),out=[];let n=0;
  for(const [k,c] of g.m){let f=0;for(const w of ways)if(!g.m.has(k+w))f++;const p=want.get(k);if(p&&f)out.push([n*4,f*4,...p,c]);n+=f;}
  return out;
}
// wheel: Sukuna has tamed Mahoraga, and the wheel stands behind him
// grown: how much bigger than usual (Mahoraga, Taller Than the Gatehouse: rpg/general.js)
export function jujutsu(root,id,Grid,cached,cell,wheel=false,grown=1) {
  const uniform=id==='gojo', duel=id==='gojo_shinjuku', gojo=uniform||duel;
  const cloak=id==='sukuna', fight=id==='sukuna_battle', robe=cloak||fight, king=id==='sukuna_heian', spirit=id==='jj_general'||id==='jj_agito';
  const skin=king?0xe4b797:gojo?0xffdcca:0xf1cdb3;
  const scale=id==='jj_general'?1.55*grown:spirit?1.36:king?1.24:gojo?1.1:1.02;
  const u=root.userData,R=u.rig;
  R.body.scale.setScalar(scale); R.scale=scale;
  const own=(joint,key,draw)=>{
    const m=new Mesh(cached(id+':'+key,()=>{const g=new Grid();draw(g);return g.geometry(-.5,0,-.5,cell,.62);}),u.mat);
    joint.add(m);return m;
  };
  const reach=king?1.22:1,part=tailor(R,own,king||spirit?'momon':'brain',cell,reach);
  for(const j of [R.head,R.torso,R.hips,R.armL,R.armR,R.legL,R.legR]) {
    for(const m of [...j.children]) if(m.isMesh)j.remove(m);
  }
  const done=tall=>{
    rightHanded(R);
    u.height=tall*cell*scale;
    u.jujutsuPreset=id;
    u.spec={race:'human',sex:'m',weapon:'none',armor:'cloth',scale};
    return root;
  };
  const fine=(key,draw,grain=.45,shell=true)=>{ // (as tailor.js has the head it lies on, in blocks of half the size)
    const m=new Mesh(cached(id+':'+key,()=>{const g=new Grid();draw(g);const geo=g.geometry(0,0,0,cell/2,grain);if(g.cells)geo.userData.paint=places(g);return shell?outside(g,geo):geo;}),u.mat);
    m.scale.set(.9,.96,.9);m.position.x=-cell*.45*.5;R.head.add(m);return m;
  };
  if(spirit){(id==='jj_general'?mahoraga:agito)(R,part,own,(key,draw)=>fine(key,draw,.6,false));return done(id==='jj_general'?134:126);}
  const top=fine('hair',g=>hair(g,id));
  // (who: whose face is under it. With the blindfold off, his own as he shows it at Shinjuku)
  const visage=who=>g=>{const cells=[];head(g,who,skin,(...c)=>cells.push(c));ears(g,skin,king);if(who==='gojo')blindfold(g);if(king)mask(g);g.cells=cells;};
  const face=fine('face',visage(id),.6);let open=null,down=null;
  // the same face with another look on it (sorcererHeads.js MOODS); bare: Gojo with the blindfold off
  R.mood=(name,bare=false)=>{
    const off=bare&&uniform,who=off?'gojo_shinjuku':id;
    if(off&&!open){open=fine('bareface',visage(who),.6);down=fine('barehair',g=>hair(g,who));} // (and his hair comes down, as it does)
    if(open){open.visible=down.visible=off;face.visible=top.visible=!off;}
    const m=off?open:face,base=m.userData.calm||=m.geometry;
    m.geometry=name==='calm'?base:cached(`${id}:${off?'bare':''}face:${name}`,()=>repaint(base,features(who,name)));
  };
  const fig=id==='gojo'?'uniform':duel?'duel':cloak?'cloak':fight?'fight':'king';
  part(R.torso,'torso',g=>chest(g,fig,skin));
  part(R.hips,'belt',g=>waist(g,fig,skin));
  for(const s of sides){
    part(s<0?R.armL:R.armR,'arm'+s,g=>king?kingArm(g,skin,s):arm(g,fig,skin,s));
    if(king){
      own(s<0?R.foreL:R.foreR,'ball',g=>elbowBall(g,skin)).scale.set(.69,.0124*reach/cell,.76);
      R.extraArms=[...R.extraArms||[],second(R,own,skin,s,cell,reach)];
    }
    part(s<0?R.legL:R.legR,'leg'+s,g=>leg(g,fig,skin,s));
  }
  if(king)R.wide=[.86,.46];
  if(wheel&&!gojo)halo(R,own,king);
  R.head.scale.setScalar(.94);
  return done(uniform?130:119);
}

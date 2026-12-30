// Adapt detailed costume grids to the folk animation channels. Keep pivots
// unscaled so the two-handed reach solver works in the torso's local units.
import {Group} from '../../vendor/three/three.module.min.js';

// reach: how long the arms are, against everyone else's
export function tailor(R,part,style,cell,reach=1){
  const petite=style==='entoma', robe=style==='robe', plate=style==='momon';
  const lady=style==='nabe', unit=petite? .75:1;
  const width=robe?.77:plate?.71:petite?.81:lady?.69:.62;
  const depth=robe?.84:plate?.82:petite?.87:.76;
  const shoulder=robe?.365:plate?.246:petite?.207:lady?.194:.202;
  const limbs=new Map();
  R.splay=plate?-.22:lady?-.19:petite?-.13:-.14;
  R.legLen=.876/.0625;
  R.hips.position.y=.876;
  R.head.position.y=.516;
  for(const side of ['L','R']){
    const sign=side==='L'?-1:1;
    for(const arm of [true,false]){
      const upper=R[(arm?'arm':'leg')+side], lower=new Group(), frame=new Group();
      R[(arm?'fore':'shin')+side]=lower;
      // The grip solver expects shoulder and elbow origins outside the rotations.
      if(arm){
        const socket=new Group();
        R.torso.add(socket);socket.position.set(sign*shoulder,.48,0);
        socket.add(upper);upper.position.set(0,0,0);
      }else upper.position.x=sign*(plate?.093:.075);
      upper.add(frame);frame.add(lower);
      const cut=arm?(petite?13:20):24*unit;
      const length=arm?.24*reach:.384;
      const sx=arm?(robe?.76:petite?.84:lady?.74:.69):(petite?.89:plate?.69:.62);
      const sz=arm?(robe?.8:.76):.79;
      const sy=arm?(petite?.015:.0124)*reach:.492/(24*unit);
      const x=petite&&arm?sign*6*cell*sx:0;
      const z=arm&&(robe||style==='warrior')?3*cell*sz:0;
      frame.position.set(x,-length,z);
      if(arm){
        const hand=R[side.toLowerCase()+'Hand'];
        lower.add(hand);
        hand.position.set(hand.position.x*sx-x,(hand.position.y/cell+cut)*sy,hand.position.z*sz-z);
      }
      limbs.set(upper,{lower,cut,length,sx,sy,sz,x,z});
    }
  }
  return (joint,key,draw)=>{
    const limb=limbs.get(joint);
    if(limb){
      const {lower,cut,length,sx,sy,sz,x,z}=limb;
      // Cap both halves with a small overlap so bent elbows and knees stay closed.
      const half=bottom=>g=>{
        draw(g);
        for(const k of g.m.keys()){
          const y=((k>>8)&255)-128;
          if(bottom?y>1-cut:y< -cut-2)g.m.delete(k);
        }
      };
      const top=part(joint,key+'Upper',half(false));
      const end=part(lower,key+'Lower',half(true));
      top.scale.set(sx,length/(cut*cell),sz);
      end.scale.set(sx,sy/cell,sz);
      end.position.set(-x,cut*sy,-z);
      return top;
    }
    const m=part(joint,key,draw);
    if(joint===R.head)m.scale.set(petite?.84:.9,petite?.88:.96,.9);
    if(joint===R.hips||joint===R.torso){
      m.scale.set(width,joint===R.hips?1.165:.76,depth);
      // Long garments span both the shorter chest and longer legs.
      if(key.startsWith('cloak')||key==='silk'||(plate&&key==='cloth')){
        m.scale.y=1;
        m.position.y=-.13;
      }
    }
    return m;
  };
}

// The figures are drawn with what they fight with in the hand at +x, which is their left as they face +z. This hands it
// over: the limbs trade names, what each hand holds goes across (its lean turned about), and the rig says so to the poses
// (models.js animate, R.mirror), as the detailed people's does. Call it last.
export function rightHanded(R){
  for(const j of ['arm','fore','leg','shin'])[R[j+'L'],R[j+'R']]=[R[j+'R'],R[j+'L']];
  const {lHand,rHand}=R,inL=[...lHand.children],inR=[...rHand.children];
  R.lHand=rHand;R.rHand=lHand;
  const over=(m,hand)=>{hand.add(m);m.position.x*=-1;m.rotation.y*=-1;m.rotation.z*=-1;};
  for(const m of inL)over(m,R.lHand);
  for(const m of inR)over(m,R.rHand);
  // stand on the soles as they are drawn, however thick
  let sole=0;
  for(const m of R.shinL.children)if(m.isMesh){m.geometry.boundingBox||m.geometry.computeBoundingBox();sole=Math.min(sole,m.position.y+m.geometry.boundingBox.min.y*m.scale.y);}
  if(sole)R.hips.position.y=(R.legLen=(-R.shinL.parent.position.y-sole)/.0625)*.0625;
  R.splay=-R.splay;R.mirror=true;R.frame=R.body;R.headW=5;R.poleOut=.45;
}
// A staff or a long haft is drawn standing (up y) and lies through the closed fist along its z, so it stands on its butt
// at rest and takes both hands in a fight like every other pole (models.js poleHand, restPole, gripWithBoth).
export function holdPole(R,mesh){
  mesh.rotation.set(Math.PI/2,0,0);
  R.staff=true;R.rWeapon=mesh;
}
// The bare face drawn in front of the skull, rounding back into it above the brow instead of standing off it as a box.
export function brow(g,skin,y,w,from=15){
  const t=Math.max(0,Math.min(1,(y-from)/4));
  for(let x=-w;x<=w;x++){
    const q=1-(x/13)**2-((y-14)/15)**2,ball=-1+13.2*Math.sqrt(Math.max(0,q)),z=Math.round(12+(Math.min(12,ball)-12)*t);
    if(z>=5)g.box(x,y,5,x,y,z,skin);
  }
}
// A skirt, robe or closed cloak the legs walk inside: the poses take shorter steps and the cloth swells with them
// (models.js SKIRT_STEP; `kind` long or dress).
export function inSkirt(R,mesh,kind){
  const g=new Group();
  mesh.parent.add(g);g.add(mesh);
  R.skirt=g;R.skirtK=kind;
}
// Hair combed out from the crown of a head whose skull is centred at (0,15,-1): one lock for each step round, lying
// close to the skull. `end(a)` is how low the lock at angle a (0 in front) comes, `out` how far it stands off there.
export function combed(strand,g,colour,from,to,step,end,out=0){
  for(let a=from,i=0;a<=to+1e-6;a+=step,i++){
    const x=Math.sin(a),z=Math.cos(a),e=end(a,i);
    strand(g,colour(i),[x*3,28,-1+z*3,2],[x*9,26,-1+z*9.5,2.2],[x*12.4,20,-1+z*13.4,1.8],
      [x*(13+out),(20+e)/2,-1+z*(14+out),1.4],[x*(12.6+out),e,-1+z*(14+out),0]);
  }
}

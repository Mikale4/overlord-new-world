// Adapt detailed costume grids to the folk animation channels. Keep pivots
// unscaled so the two-handed reach solver works in the torso's local units.
import {Group} from '../../vendor/three/three.module.min.js';

export function tailor(R,part,style,cell){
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
      const length=arm?.24:.384;
      const sx=arm?(robe?.76:petite?.84:lady?.74:.69):(petite?.89:plate?.69:.62);
      const sz=arm?(robe?.8:.76):.79;
      const sy=arm?(petite?.015:.0124):.492/(24*unit);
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

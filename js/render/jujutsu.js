import { Mesh, Group } from '../../vendor/three/three.module.min.js';
import { tailor, brow } from './tailor.js';
import { oval, strand } from './voxelShapes.js';

const ink=0x10101b, coat=0x242337, seam=0x41415e, white=0xe7e6ef, shadow=0xaaaabc;
const sides=[-1,1], {sin,cos,round}=Math;
function band(g,c,y,h,w,d=w) {
  for(let x=-w;x<=w;x++) {
    const z=round(d*Math.sqrt(1-(x/(w+.5))**2));
    g.box(x,y,-z,x,y+h-1,z,c);
  }
}

export function jujutsu(root,id,Grid,cached,cell) {
  const uniform=id==='gojo', duel=id==='gojo_shinjuku', gojo=uniform||duel;
  const cloak=id==='sukuna', fight=id==='sukuna_battle', robe=cloak||fight, king=id==='sukuna_heian', general=id==='jj_general', beast=id==='jj_agito', spirit=general||beast;
  const skin=spirit?0xd7dce0:king?0xd7a181:gojo?0xffdcca:0xf2cfc0;
  const scale=spirit?1.43:king?1.24:gojo?1.1:1.02;
  const u=root.userData,R=u.rig;
  R.body.scale.setScalar(scale); R.scale=scale;
  const own=(joint,key,draw)=>{
    const m=new Mesh(cached(id+':'+key,()=>{const g=new Grid();draw(g);return g.geometry(-.5,0,-.5,cell,true);}),u.mat);
    joint.add(m);return m;
  };
  const part=tailor(R,own,king||spirit?'momon':'brain',cell);
  for(const j of [R.head,R.torso,R.hips,R.armL,R.armR,R.legL,R.legR]) {
    for(const m of [...j.children]) if(m.isMesh)j.remove(m);
  }
  part(R.head,'face',g=>{
    oval(g,skin,0,14,0,12,14,12);
    for(let y=0;y<21;y++)brow(g,uniform&&y>=8&&y<=18?ink:skin,y,Math.min(11,5+round(y*.86)));
    for(const s of sides) {
      oval(g,skin,s*11,10,0,2,3,2);
      if(king&&s===1)oval(g,0x98545a,6,13,12,6,8,2);
      if(!uniform)for(const y of king?(s===1?[9,15]:[8,13]):[11]) {
        const z=king&&s===1?15:13;
        g.box(s*3,y-1,z,s*8,y+1,z,0xfffafa).box(s*4,y-1,z,s*6,y+1,z,gojo?0x169cdf:0xb12930);
        g.set(s*5,y,z,ink).set(s*4,y+1,z,white);
        strand(g,ink,[s*3,y+1,z],[s*8,y+2,z],[s*9,y+3,z]);
        if(!king||y>10)strand(g,gojo?shadow:ink,[s*2,y+3,z],[s*8,y+5,z]);
      }
      if(robe||king) {
        if(!king)strand(g,ink,[s*10,9,13],[s*7,7,13],[s*10,8,13]);
        strand(g,ink,[s*9,5,13],[s*6,2,13],[s*4,1,13]);
        strand(g,ink,[s*2,16,13],[s*4,18,13],[s*4,20,12]);
      }
    }
    g.box(0,7,13,0,10,14,skin).set(0,6,14,0xc78f7d);
    if(king)g.box(-4,4,13,4,4,13,0x562e34);
    else strand(g,0x632f38,[-4,4,13],[0,3,13],[4,4,13],[5,5,13]);
    if(!gojo)g.box(-2,8,14,2,8,14,ink).box(0,16,13,0,20,13,ink);
    if(uniform) {
      band(g,ink,8,11,14,14);
      for(const s of sides)strand(g,ink,[s*6,12,13,3],[s*11,12,10,3],[s*13,12,4,3]);
      for(const s of sides)strand(g,0x292837,[0,8,14,1],[s*8,10,12,1],[s*13,12,4,1]);
    }
    if(spirit) {
      band(g,skin,9,13,13,14);
      g.box(-7,3,14,7,7,14,ink);
      for(let x=-6;x<=6;x+=2)g.box(x,5,15,x,7,15,white).set(x,3,15,white);
      for(const s of sides)for(let j=0;j<3;j++)
        strand(g,white,[s*3,12+j*3,13,2],[s*16,11+j*4,6,3],[s*(23+j*3),15+j*6,-9,0]);
    }
  });
  part(R.head,'hair',g=>{
    if(general){
      for(let k=0;k<100;k++) {
        const a=k*Math.PI/50;
        oval(g,0xd7aa44,18*sin(a),34,18*cos(a),1);
        if(k%25===0)strand(g,0xd7aa44,[0,34,0,1],[18*sin(a),34,18*cos(a),1]);
      }
      for(let k=0;k<8;k++)oval(g,0xffda75,18*sin(k*.785),34,18*cos(k*.785),2);
      strand(g,skin,[0,20,-6,6],[0,17,-21,5],[0,9,-38,3],[0,-7,-48,1]);return;
    }
    if(beast){
      for(const s of sides)strand(g,ink,[s*6,20,2,4],[s*11,34,0,3],[s*9,44,0,0]);
      for(let i=0;i<12;i++)oval(g,white,13*sin(i),17,13*cos(i),5);return;
    }
    // Lay locks in courses from the nape to the hairline. The fringe
    // falls forward only when the blindfold comes off.
    const [base,light,dark]=gojo?[0xe3e4f6,0xfafaff,0xbabbd9]:
      king?[0xcc666a,0xe98a81,0x9f444f]:[0x191c2c,0x30354c,0x10111e];
    oval(g,dark,0,17,-5,13,12,10);
    oval(g,base,0,22,-2,14,9,15);
    for(const s of sides){
      strand(g,dark,[s*11,19,5,3],[s*12,11,5,0]);
      for(let j=0;j<3;j++){
        const y=15+j*4;
        strand(g,base,[s*10,y,0,4],[s*13,y+2,-6,3],[s*(15+j),y+(duel?-2:5),-13,0]);
      }
    }
    for(let i=-2;i<=2;i++){
      const x=i*5;
      strand(g,base,[x,18,-9,4],[x,13,-12,3],[x+i,8,-13,0]);
      strand(g,base,[x,24,-7,5],[x+i,26,-13,4],[x+3*i,duel?23:31-i*i,-19,0]);
    }
    if(duel){
      strand(g,light,[-2,28,0,3],[-5,32,-2,2],[-9,35,-3,0]);
      for(const s of sides)for(let j=0;j<3;j++)
        strand(g,j===1?light:base,[s*6,26-j*2,0,5],[s*12,26-j*3,4,3],[s*(17+j),25-j*4,6,0]);
      for(const [x,tip,y] of [[-10,-15,13],[10,14,14],[-7,-10,15],[7,9,13],[-4,-7,12],[4,3,11],[0,-3,14]]){
        const z=14-round(x*x*.055);
        strand(g,base,[x,26,z-6,4],[x,21,z-1,3],[tip,y,z+1,0]);
        strand(g,light,[x,25,z-2,1],[round((x+tip)/2),19,z+1,0]);
      }
      return;
    }
    const rise=uniform?5:king?3:2;
    for(const [x,tip,h] of [[-11,-19,26],[11,19,27],[-8,-13,31],[8,15,31],[-4,-7,34],[4,8,34],[0,2,36]]){
      const y=h+rise+(king?round(x*.23):0),z=9-round(x*x*.055);
      if(king) {
        strand(g,base,[x,22,z,4],[x-1,27,z-1,4],[tip+3,y,-6,0]);
        strand(g,light,[x,24,z+3,1],[x+1,29,z+1,1],[tip+3,y,-6,0]);
        continue;
      }
      strand(g,base,[x,22,z-2,5],[x,28,z-5,4],[tip,y,-9,0]);
      strand(g,base,[x,21,z,4],[x,25,z+1,3],[tip,y-2,2,0]);
      strand(g,light,[x,25,z+4,1],[tip,y-3,3,0]);
    }
    for(let i=-3;i<=3;i++){
      const x=3*i,z=12-round(x*x*.045);
      if(king){
        strand(g,base,[x,23,z,3],[x+2,28,z-1,2],[x+6,32+i,z-5,0]);
        continue;
      }
      strand(g,base,[x,22,z,3],[x+i,26,z,2],[x+2*i+2,30+rise-Math.abs(i),z-3,0]);
      strand(g,base,[x,22,z,2],[x-1,uniform?16:19+Math.abs(i%2),z+1,0]);
    }
  });
  const shirt=uniform?coat:duel?0x242530:robe?white:skin;
  part(R.torso,'torso',g=>{
    for(let y=0;y<42;y++)band(g,shirt,y,1,12+round(4*sin(y*.057)),y<21?9:10);
    band(g,robe?ink:skin,38,10,6);
    if(uniform){
      band(g,coat,36,12,14,12);band(g,seam,47,1,14,12);
      g.box(0,0,11,1,47,12,ink);
      for(const s of sides)strand(g,seam,[s*14,36,5],[s*7,33,10],[s*2,33,11]);
    } else if(robe) {
      for(let y=0;y<42;y++)for(const s of sides) {
        const w=y>32?14:11;
        if(cloak)g.box(s*w,y,-9,s*17,y,9,coat);
        if(cloak)g.box(s*w,y,9,s*(w-2),y,10,ink);
        if(y>22)g.box(0,y,11,s*round((y-22)*.44),y,11,ink);
      }
      if(fight)strand(g,shadow,[-10,41,11,1],[-1,23,11,1]);
      strand(g,shadow,[-10,8,10,1],[0,22,12,1],[10,41,12,1]);
    } else {
      for(const s of sides){
        oval(g,shirt,s*8,31,8,8,7,4);
        for(let j=0;j<3;j++)oval(g,shirt,s*4,9+j*6,9,4,3,2);
        if(!duel)strand(g,ink,[s*6,42,10,1.6],[s*7,33,13,1.4],[s*3,30,13,0]);
        if(beast)for(let j=0;j<4;j++)strand(g,ink,[s*14,11+j*5,8,1],[s*5,6+j*5,12,0]);
      }
      if(king){
        oval(g,0x581925,0,13,12,9,6,2);
        for(let x=-7;x<=7;x+=2){const d=round(x*x/15);g.box(x,16-d,15,x+1,17-d,15,white).set(x,9+d,15,white);}
      }
    }
  });
  const pants=uniform?coat:spirit?0x1d292e:white;
  part(R.hips,'belt',g=>{
    band(g,uniform?coat:pants,-6,11,14,9);
    if(!uniform){
      band(g,spirit?shadow:ink,0,4,15,10);
      oval(g,coat,0,1,11,3);
      for(const s of sides)strand(g,coat,[0,0,12,2],[s*6,-8,13,1],[s*5,-12,12,0]);
    }
    if(cloak)for(let y=-31;y<=3;y++){
      const w=17-round(y*.25);
      g.box(-w,y,-12,w,y,-10,coat);
      for(const s of sides)g.box(s*w,y,-11,s*(w-2),y,8,coat);
    }
  });
  for(const s of sides){
    const draw=g=>{
      const sleeve=uniform||cloak;
      // Contours measured down from the shoulder. The joint is at 20.
      const profile=sleeve
        ? [[0,7],[7,6],[15,5],[18,6],[20,5],[23,6],[30,5],[35,robe?8:5],[37,robe?8:6]]
        : [[0,7],[5,6],[8,5],[12,6],[16,5],[20,4],[23,5],[25,5],[29,4],[32,4],[36,3],[38,3]];
      for(let j=1;j<profile.length;j++){
        const [a,r]=profile[j-1], [b,t]=profile[j];
        for(let y=a;y<b;y++){
          const w=round(r+(t-r)*(y-a)/(b-a))-(duel&&y>7&&y<17?1:0);
          const cloth=sleeve||duel&&y<10;
          const color=cloth?(sleeve?coat:shirt):skin;
          const z=y>8&&y<16?1:0;
          oval(g,color,0,-y,z,w,1,w+(y>9&&y<17?1:0));
        }
      }
      oval(g,sleeve?coat:duel?shirt:skin,0,0,0,7,6,7);
      if(sleeve)band(g,seam,-37,1,robe?8:6);
      if(king||spirit||fight){
        for(const y of [-15,-10])band(g,ink,y,2,6,7);
        band(g,ink,-36,2,4);
      }
      if(king||fight)oval(g,ink,s*5,0,2,2,4,4);
      oval(g,skin,0,-40,1,4,5,4);
      oval(g,skin,-s*3,-40,4,2,3,2);
      for(let x=-3;x<=3;x+=2)g.box(x,-45+(Math.abs(x)===3?1:0),1,x+1,-42,4,skin);
      if(general&&s>0)strand(g,shadow,[0,-32,8,2],[0,-63,8,0]);
    };
    part(s<0?R.armL:R.armR,'arm'+s,draw);
    if(king){
      const joint=new Group();R.torso.add(joint);joint.position.set(s*.21,.26,.05);
      const elbow=new Group();
      joint.add(elbow);
      elbow.position.y=-20*cell*.78;
      for(const lower of [false,true]){
        const m=own(lower?elbow:joint,'aux'+s+lower,g=>{
          draw(g);
          for(const k of g.m.keys()){
            const y=((k>>8)&255)-128;
            if(lower?y> -19:y< -22)g.m.delete(k);
          }
        });
        m.scale.set(.68,.78,.72);
        if(lower)m.position.y=-elbow.position.y;
      }
      (R.extraArms ||= []).push({joint,elbow,s});
    }
    part(s<0?R.legL:R.legR,'leg'+s,g=>{
      for(let y=0;y>=-45;y--){
        const wide=!uniform&&y> (spirit?-26:-40);
        const w=wide?round(9+2*sin(-y*.08)):uniform?6:5;
        band(g,wide||uniform?pants:skin,y,1,w,w-1);
        if(wide)g.set(s*4,y,w-1,spirit?ink:shadow);
      }
      if(king||spirit){
        band(g,ink,-43,2,5);
        oval(g,skin,0,-47,3,6,3,9);
        for(let x=-4;x<=4;x+=2)oval(g,skin,x,-49,11-round(Math.abs(x)/2),1,1,2);
      }else{
        // One continuous upper with an inset heel and rounded toe.
        const leather=robe?0x242335:0x171723;
        band(g,leather,-48,uniform?9:robe?8:5,6,6);
        for(let z=-6;z<=14;z++){
          const w=z< -4?4:z<3?5:z<11?6:6-(z-10);
          const top=z<4?-44:z<9?-45:z<13?-46:-47;
          g.box(-w,-49,z,w,top,z,leather);
          if(z<14)g.box(1-w,-50,z,w-1,-50,z,leather);
        }
        strand(g,0x343446,[-4,-45,6],[0,-45,7],[4,-45,6]);
      }
    });
  }
  R.head.scale.setScalar(.94);
  u.height=(general?129:uniform?126:119)*cell*scale;
  u.jujutsuPreset=id;
  u.spec={race:'human',sex:'m',weapon:'none',armor:'cloth',scale};
  return root;
}

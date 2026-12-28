import { Mesh, Group } from '../../vendor/three/three.module.min.js';
import { tailor, brow, rightHanded } from './tailor.js';
import { oval, strand } from './voxelShapes.js';

const ink=0x10101b, coat=0x242337, seam=0x41415e, white=0xe7e6ef, shadow=0xaaaabc;
const sides=[-1,1], {sin,cos,round}=Math;
function band(g,c,y,h,w,d=w) {
  for(let x=-w;x<=w;x++) {
    const z=round(d*Math.sqrt(1-(x/(w+.5))**2));
    g.box(x,y,-z,x,y+h-1,z,c);
  }
}

// The features, in blocks half the size of the head's: at a whole block every line on a face is a stripe of paint, and
// a mouth is lipstick. Each is drawn on whatever lies under it (the flat of the face, the nose, the plate over half a face).
function visage(g,id) {
  const king=id==='sukuna_heian', duel=id==='gojo_shinjuku', gojo=duel||id==='gojo', curse=!gojo;
  const near=(x,y,...p)=>{ // how far a point lies from a line through these
    let best=99;
    for(let i=1;i<p.length;i++){
      const [ax,ay]=p[i-1],[bx,by]=p[i],dx=bx-ax,dy=by-ay,k=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
      best=Math.min(best,Math.hypot(x-ax-k*dx,y-ay-k*dy));
    }
    return best;
  };
  const front=(x,y)=>{ // the last block of the head at this place
    let z=12;
    if(y>15)z=round(12+(Math.min(12,-1+13.2*Math.sqrt(Math.max(0,1-(x/13)**2-((y-14)/15)**2)))-12)*Math.min(1,(y-15)/4));
    if(Math.abs(x)<.6&&y>6.5&&y<10.6)z=14;
    if(king){const h=1-((round(x)-6)/6)**2-((round(y)-13)/8)**2;if(h>=0)z=Math.max(z,12+Math.floor(2*Math.sqrt(h)));}
    return z;
  };
  // an eye: its middle, half its width, how far it opens, the iris; the lids slant down to the nose
  const eye=(x,y,k,cy,h,iris,glow)=>{
    const u=(k-5.6)/3.1;if(Math.abs(u)>1.12)return;
    const top=cy+h*(.62-.38*u*u)+u*.55,low=cy-h*(.55-.5*u*u)+u*.2;
    if(y>top-.12&&y<top+.62)return ink;
    if(Math.abs(u)>1||y>=top||y<=low)return y<=low&&y>low-.45&&Math.abs(u)<.8?(curse?0x7d3b36:0xd3a596):undefined;
    const d=Math.hypot(k-5.3,(y-cy)*.92);
    if(d<.52)return ink;
    if(d<1.62)return d>1.2?iris[1]:y>cy+.3?iris[1]:iris[0];
    return y>top-.6?0xc9c4d2:0xfdfbfb;
  };
  const red=[0xd3222e,0x7a0c1c],blue=[0x4fc4ff,0x1673c4];
  for(let h=-24;h<24;h++)for(let v=-2;v<44;v++){
    const x=(h+.5)/2,y=v/2-.25,k=Math.abs(x),s=x<0?-1:1;let c;
    if(duel){
      c=eye(x,y,k,10.9,2,blue);
      if(!c&&near(k,y,[2.6,14.2],[6,15.5],[8.7,14.9])<.42)c=0xb9b9cc;
    }
    if(curse){
      if(king)for(const cy of s>0?[15,9.2]:[13.2,8.4])c||=eye(x,y,k,cy,1.75,red);
      else c=eye(x,y,k,10.9,1.8,red);
      const mark=(w,...p)=>{if(!c&&near(k,y,...p)<w)c=ink;};
      if(!king){
        mark(.5,[2.3,13.3],[5.2,14.6],[8.4,15.4]);                    // brow
        mark(.42,[9.7,8.7],[8.3,7.6],[6.2,7.7]);mark(.34,[8.3,7.6],[6.9,6.8]); // the second pair, shut
      }
      mark(.5,[9.3,5.6],[7.4,3],[4.6,1.1]);                             // along the jaw
      mark(.46,[2,king?17.2:16],[3.7,17.7],[3.8,20.6]);
      mark(.4,[0,17],[0,21]);
      if(!king||s<0)mark(.34,[5.9,king?17.6:17.2],[7.8,18.4]);
      if(!c&&k<(king?1.7:2.2)&&Math.abs(y-8.1)<.4)c=ink;                 // over the nose
    }
    if(k<.6&&Math.abs(y-6.3)<.3)c=curse?0xb67a68:0xe0a493;
    // the mouth: one thin line, up at one corner
    const lip=king?0x43181f:curse?0x6d2f33:0xa9605c;
    if(!c&&near(x,y,...(king?[[-4.6,4.6],[-2.6,3.7],[2.6,3.7],[5,5]]:gojo?[[-3.4,3.7],[-1.2,3],[1.8,3.05],[4,4.2]]:[[-3.9,3.7],[-1.4,3],[2,3.1],[4.8,4.8]]))<.27)c=lip;
    if(!c&&!king&&Math.abs(y-1.6)<.27&&k<1.3)c=curse?0xd5a596:0xe9b7a6;
    if(c)g.box(h,v,k<1.1&&y>6.5&&y<10.6?24:2*front(x,y),h,v,2*front(x,y),c);
  }
}

// The two he calls. Neither is a man painted white: both stand half as broad again as he does, on hips and shoulders set
// out to match. Mahoraga has wings where eyes would be, teeth with no lip over them, the blade bound along his right arm
// and the wheel over his head, which turns an eighth each time he is struck. Agito is the others run together: the owl's
// mask and feathers, the deer's antlers, the tiger's stripes and the serpent for a tail.
function shikigami(R,id,part,own,cell) {
  const great=id==='jj_general';
  const flesh=great?0xc6cad1:0xd3ccbf, dim=great?0x979daa:0xa49c8e, pale=0xf6f4ee, bone=0xe9e2cf, gold=0xc9983a, lit=0xffd970;
  const mix=(y,...p)=>{for(let i=1;i<p.length;i++)if(y<=p[i][0]){const [a,r]=p[i-1],[b,t]=p[i];return r+(t-r)*(y-a)/(b-a);}return p.at(-1)[1];};
  for(const l of ['L','R']){R['arm'+l].parent.position.x*=great?1.5:1.24;R['leg'+l].position.x*=great?1.6:1.3;}
  part(R.head,'face',g=>{
    if(great)strand(g,flesh,[0,22,-7,7],[0,21,-19,6.4],[0,14,-32,5],[0,0,-41,3.4],[0,-20,-43,0]);
    oval(g,flesh,0,14,0,12,14,12);
    for(let y=0;y<21;y++)brow(g,flesh,y,Math.min(11,6+round(y*.8)));
    if(great){
      for(let y=1;y<9;y++)for(let x=-8;x<=8;x++){ // two rows, shut
        const end=Math.abs(x)>7-(y<2||y>7?1:0);
        g.set(x,y,13,end||y===1||y===8||y===4||(x+9)%3===0?ink:y===3||y===5?0xd8d0bb:bone);
      }
      for(const s of sides){
        for(let j=0;j<8;j++){ // the upper wing and the lower
          const up=j<5,a=up?1.12-j*.25:-.32-(j-5)*.3,L=up?29-Math.abs(j-1)*2.4:20-(j-5)*3,c=cos(a),d=sin(a),y=up?15:12.5;
          strand(g,j%2?0xdcdde2:pale,[s*(up?4:7),y,13,up?2:1.6],[s*(4+L*.45*c),y+L*.5*d,11,2.3],[s*(4+L*c),y+L*d,2,0]);
          strand(g,dim,[s*(5+L*.2*c),y+L*.22*d,14,0],[s*(4+L*.8*c),y+L*.84*d,7,0]);
        }
        oval(g,pale,s*4,14,13,3,3,2);
      }
      return;
    }
    // the mask, and what looks out of it
    for(let y=6;y<27;y++)for(let x=-10;x<=10;x++){
      const k=Math.abs(x),h=1-(x/10.5)**2-((y-16)/11)**2;if(h<0)continue;
      const hole=Math.hypot(k-4.6,(y-15)*.9);
      g.box(x,y,12,x,y,13+round(2*h),hole<1?0xffc02e:hole<2.9?ink:hole<3.8?0xc9c0aa:pale);
      if(k<1.4&&y>17)g.set(x,y,13+round(2*h),0xb3372c);
    }
    strand(g,ink,[0,12,15,1.7],[0,10,17,1.2],[0,8,18,0]);
    for(let x=-6;x<=6;x++)for(let y=1;y<5;y++)g.set(x,y,13,y===1||y===4||(x+9)%3===0?ink:bone);
    for(const s of sides){
      const horn=0x4a3a2c,tip=0xb39a74;
      strand(g,horn,[s*5,25,1,2.6],[s*9,34,-2,2.2],[s*16,43,-5,1.7],[s*17,54,-4,1]);strand(g,tip,[s*17,54,-4,1],[s*16,59,-3,0]);
      strand(g,horn,[s*10,35,-2,1.7],[s*13,40,5,1.2]);strand(g,tip,[s*13,40,5,1],[s*13,46,9,0]);
      strand(g,horn,[s*15,42,-5,1.6],[s*23,45,-7,1]);strand(g,tip,[s*23,45,-7,1],[s*27,51,-7,0]);
    }
    for(let i=0;i<22;i++){ // the ruff
      const a=i/22*2*Math.PI,x=sin(a),z=cos(a);if(z>.75)continue;
      strand(g,i%2?0xd9d4c8:pale,[x*9,20-z*2,z*9-1,3],[x*15,11,z*14-1,3],[x*19,i%3-1,z*17-2,0]);
    }
  });
  part(R.torso,'torso',g=>{
    const B=great?1:.76;
    for(let y=0;y<43;y++)band(g,flesh,y,1,round(mix(y,[0,17],[9,18],[29,29],[37,26],[42,14])*B),round(mix(y,[0,11],[28,14],[42,9])*(great?1:.86)));
    band(g,flesh,38,11,great?9:7);
    for(const s of sides){
      oval(g,flesh,s*13*B,30,great?10:8,12*B,8,6);oval(g,flesh,s*10*B,41,-2,12*B,5,8);
      for(let j=0;j<4;j++)oval(g,flesh,s*5*B,3+j*6,great?9:7,5*B,3,4);
      strand(g,dim,[s*2,24,great?15:12,0],[s*12*B,22,great?14:11,0],[s*22*B,25,great?10:7,0]); // under the breast
      for(let j=0;j<3;j++)strand(g,dim,[s*2,6+j*6,great?13:10,0],[s*9*B,6+j*6,great?12:9,0]);
      if(great)strand(g,ink,[s*9,43,10,2],[s*10,35,16,2],[s*4,28,17,0]);
      else for(let j=0;j<5;j++)strand(g,ink,[s*21,33-j*6,4,1.3],[s*14,31-j*6,11,1.3],[s*6,27-j*6,13,0]);
    }
    strand(g,dim,[0,4,great?14:11,0],[0,34,great?16:13,0]);
    // down the back: the spine, and the feathers or the stripes over it
    strand(g,dim,[0,2,great?-12:-10,1],[0,38,great?-13:-11,1]);
    if(!great)for(const s of sides)for(let j=0;j<4;j++)strand(g,ink,[s*18,32-j*8,-5,1.2],[s*4,28-j*8,-11,0]);
  });
  const cloth=great?0x1c1e2a:0x2b2420;
  part(R.hips,'belt',g=>{
    const w=great?21:15;
    for(let y=-9;y<6;y++)band(g,y<1?cloth:great?bone:0x7a2f26,y,1,w-(y<-4?1:0),great?14:11);
    if(great)for(let x=-w;x<=w;x+=3)g.box(x,1,round(14*Math.sqrt(1-(x/(w+.5))**2))+1,x,5,round(14*Math.sqrt(1-(x/(w+.5))**2))+1,0xb9ae93); // rope
    for(const s of sides)strand(g,great?bone:0x7a2f26,[0,2,15,2.4],[s*5,-8,16,2],[s*(great?7:5),-21,15,0]);
    for(let y=-24;y<-2;y++)g.box(-7-round(y*-.08),y,great?12:10,7+round(y*-.08),y,great?14:12,cloth);
    if(!great){ // the serpent
      strand(g,0x4d5c49,[0,-2,-9,5],[0,-14,-21,4.6],[7,-23,-32,4],[17,-19,-41,3.6],[19,-6,-45,3.2],[14,3,-48,3.4]);
      oval(g,0x5e7058,13,5,-51,5,4,7);for(const s of sides)g.set(13+s*4,7,-56,0xffc02e).set(13+s*4,7,-55,0xffc02e);
      for(let k=0;k<9;k++)oval(g,0x33402f,round(mix(k,[0,0],[2,2],[5,12],[8,19])),round(mix(k,[0,-4],[4,-20],[6,-20],[8,-7]))+3,-12-k*4,2,2,2);
    }
  });
  for(const s of sides){
    part(s<0?R.armL:R.armR,'arm'+s,g=>{
      const B=great?1:.8;
      for(let y=0;y<39;y++){const w=mix(y,[0,11],[6,11.4],[12,10.4],[19,7.6],[25,9.8],[30,8.6],[37,6],[39,6])*B;oval(g,flesh,0,-y,y>8&&y<16?1:0,round(w),1,round(w));}
      oval(g,flesh,0,0,0,13*B,9,12*B);
      for(const y of great?[-16,-11,-36]:[-7,-13,-25,-31]){
        const w=round(mix(-y,[0,11],[12,10.4],[19,7.6],[25,9.8],[37,6])*B)+1;
        for(let x=-w;x<=w;x++)for(const z of [-1,1]){const q=round(w*Math.sqrt(1-(x/(w+.5))**2)),d=great?0:round(Math.abs(x)*.35);g.box(x,y-d,z*q,x,y+1-d,z*q,ink);}
      }
      oval(g,flesh,0,-41,1,7*B,5,7*B);
      for(let i=0;i<4;i++){const x=(-5+i*3.4)*B;strand(g,flesh,[x,-44,4,1.9],[x,-49,5,1.6]);strand(g,great?dim:ink,[x,-50,5,1],[x,-54,3,0]);}
      strand(g,flesh,[-s*6*B,-40,5,2],[-s*8*B,-46,8,1.4]);
      if(great&&s<0){ // the blade, bound to the forearm
        const x=s*11;
        for(let y=-22;y>=-92;y--){
          const h=y<-78?Math.max(0,round((92+y)*.42)):y>-28?4:6;
          g.box(x,y,-h+1,x-1,y,h+1,pale).box(x-1,y,h+1,x-1,y,h+1,0xffffff).box(x,y,-1,x,y,2,0x8c93a3);
        }
        for(const y of [-25,-30,-35])for(let z=-7;z<=8;z++)g.box(x-2,y,z,x+1,y+1,z,cloth);
      }
      if(!great)for(let j=0;j<5;j++)strand(g,j%2?0xd9d4c8:pale,[s*3,-20-j*4,-5,2],[s*7,-19-j*4,-12,1.6],[s*9,-10-j*4,-20,0]); // feathers off the forearm
    });
    part(s<0?R.legL:R.legR,'leg'+s,g=>{
      const B=great?1:.8;
      for(let y=0;y>=-45;y--){
        const wide=y>(great?-32:-25),w=round(mix(-y,[0,14],[14,15],[great?31:24,wide?13:9],[great?32:25,8],[38,8],[45,6])*B);
        band(g,wide?cloth:flesh,y,1,w,round(w*.95));
        if(wide)for(const x of [-8,-3,3,8])if((y+x)%5)g.set(round(x*B),y,round(w*.95*Math.sqrt(1-(x*B/(w+.5))**2)),great?0x2d3040:0x43382f);
        if(!great&&!wide&&(y===-31||y===-37))band(g,ink,y,2,w+1,w);
      }
      if(great)for(const y of [-37,-43])band(g,ink,y,2,y<-40?8:9);
      oval(g,flesh,0,-47,3,8*B,3,11*B);
      for(let i=0;i<4;i++){const x=(-5.4+i*3.6)*B;oval(g,flesh,x,-49,13*B,1.6,1,3);g.box(round(x),-49,round(16*B),round(x),-48,round(18*B),great?dim:ink);}
    });
  }
  if(!great)return;
  const w=R.wheel=new Group();R.head.parent.add(w);
  w.position.set(0,R.head.position.y+.66,0);w.userData={to:0};
  own(w,'wheel',g=>{
    for(let k=0;k<220;k++){const a=k*Math.PI/110;oval(g,gold,19*sin(a),0,19*cos(a),1.5,1,1.5);oval(g,k%2?gold:lit,6*sin(a),0,6*cos(a),1);}
    for(let k=0;k<8;k++){const x=sin(k*Math.PI/4),z=cos(k*Math.PI/4);strand(g,gold,[x*5,0,z*5,1],[x*24,0,z*24,1]);oval(g,lit,x*27,0,z*27,2.6);oval(g,lit,x*19,0,z*19,2);}
  });
}

export function jujutsu(root,id,Grid,cached,cell) {
  const uniform=id==='gojo', duel=id==='gojo_shinjuku', gojo=uniform||duel;
  const cloak=id==='sukuna', fight=id==='sukuna_battle', robe=cloak||fight, king=id==='sukuna_heian', spirit=id==='jj_general'||id==='jj_agito';
  const skin=king?0xd7a181:gojo?0xffdcca:0xf2cfc0;
  const scale=id==='jj_general'?1.55:spirit?1.36:king?1.24:gojo?1.1:1.02;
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
  const done=tall=>{
    rightHanded(R);
    u.height=tall*cell*scale;
    u.jujutsuPreset=id;
    u.spec={race:'human',sex:'m',weapon:'none',armor:'cloth',scale};
    return root;
  };
  if(spirit){shikigami(R,id,part,own,cell);return done(id==='jj_general'?134:126);}
  part(R.head,'face',g=>{
    oval(g,skin,0,14,0,12,14,12);
    for(let y=0;y<21;y++)brow(g,uniform&&y>=8&&y<=18?ink:skin,y,Math.min(11,5+round(y*.86)));
    for(const s of sides) {
      oval(g,skin,s*11,10,0,2,3,2);
      if(king&&s===1)oval(g,0x98545a,6,13,12,6,8,2);
    }
    g.box(0,7,13,0,10,14,skin);
    if(uniform) {
      band(g,ink,8,11,14,14);
      for(const s of sides)strand(g,ink,[s*6,12,13,3],[s*11,12,10,3],[s*13,12,4,3]);
      for(const s of sides)strand(g,0x292837,[0,8,14,1],[s*8,10,12,1],[s*13,12,4,1]);
    }
  });
  {
    const m=new Mesh(cached(id+':visage',()=>{const g=new Grid();visage(g,id);return g.geometry(0,0,.12,cell/2,true);}),u.mat);
    m.scale.set(.9,.96,.9);R.head.add(m); // (as tailor.js has the head it lies on)
  }
  part(R.head,'hair',g=>{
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
    if(uniform){ // the blindfold holds it up: separate locks, straight as a brush, the dark between them
      oval(g,dark,0,25,-2,12,9,12);
      for(let ring=0;ring<4;ring++)for(let i=0,n=[15,12,8,4][ring];i<n;i++){
        const a=(i+ring*.5)/n*2*Math.PI,d=[12,9.4,6,2.4][ring],h=[33,38,42,44][ring]+(i*7+ring*3)%4,lean=1.24-.05*ring;
        const x=d*sin(a),z=-2+d*cos(a),t=(i*5+ring)%3;
        strand(g,t===2?light:base,[x,20,z,2.6],[x*1.08,h-9,-2+(z+2)*1.08,2.3],[x*lean+(t-1),h,-3+(z+2)*lean,0]);
        if(t)strand(g,t===1?light:dark,[x*1.12,24,-2+(z+2)*1.12,1],[x*1.16,h-7,-2+(z+2)*1.16,0]);
      }
      for(const [x,y,s] of [[-9,15,-1],[-5,17,1],[-1,16,-1],[4,17,1],[8,15,1]])strand(g,light,[x,25,12-round(x*x*.045),2],[x+s,y,15-round(x*x*.045),0]);
      return;
    }
    const rise=king?3:2;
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
      strand(g,i%2?light:base,[x,23,z,2.4],[x,20,z+1,[1,1.4,1.7,1.7][Math.abs(i)]],[x+(i<0?-1:1),[19,19,16,13][Math.abs(i)],z+2,0]);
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
        if(cloak)g.box(s*w,y,-9,s*17,y,9,coat).box(0,y,-12,s*(y>38?13:16),y,-10,coat);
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
      }
      if(king){
        oval(g,0x581925,0,13,12,9,6,2);
        for(let x=-7;x<=7;x+=2){const d=round(x*x/15);g.box(x,16-d,15,x+1,17-d,15,white).set(x,9+d,15,white);}
      }
    }
  });
  const pants=uniform?coat:white;
  part(R.hips,'belt',g=>{
    band(g,uniform?coat:pants,-6,11,14,9);
    if(!uniform){
      band(g,ink,0,4,15,10);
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
      if(king||fight){
        for(const y of [-15,-10])band(g,ink,y,2,6,7);
        band(g,ink,-36,2,4);
      }
      if(king||fight)oval(g,ink,s*5,0,2,2,4,4);
      oval(g,skin,0,-40,1,4,5,4);
      oval(g,skin,-s*3,-40,4,2,3,2);
      for(let x=-3;x<=3;x+=2)g.box(x,-45+(Math.abs(x)===3?1:0),1,x+1,-42,4,skin);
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
        const wide=!uniform&&y> -40;
        const w=wide?round(9+2*sin(-y*.08)):uniform?6:5;
        band(g,wide||uniform?pants:skin,y,1,w,w-1);
        if(wide)g.set(s*4,y,w-1,shadow);
      }
      if(king){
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
  return done(uniform?130:119);
}

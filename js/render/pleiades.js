import {Mesh} from '../../vendor/three/three.module.min.js';
import {tailor,rightHanded,holdPole,inSkirt,brow} from './tailor.js';
import {oval,strand} from './voxelShapes.js';

const {sin,cos,abs,round:r,PI,sqrt}=Math, sides=[-1,1];
const black=0x191926,fold=0x343444,white=0xfff9eb,silver=0xcbd6e1,steel=0x718298,
  gold=0xf4be40,blue=0x2359ac,red=0xa62342,green=0x456b34,pearl=0xeeeade;
const palettes={
  yuri:[0x202429,0x485053,0xffdfcc,0x526879],
  lupusregina:[0xb93328,0xf66a42,0xe39a67,0xffc71c],
  shizu:[0xe57f60,0xffb387,0xffe5d6,0x88cf28],
  solution:[0xe9ab30,0xffe578,0xffdec1,0x2182cf],
  sebas:[0xb9b6b8,0xf8f3e8,0xcea282,0x627584]
};
const camo=(x,y,z)=>[0x544f3c,0x8b845e,0xb4a784,0x393c30][(r(x/4)+r(y/4)+r(z/3)+r(2*sin(x*.6+y*.4)))&3];
function band(g,c,y,h,w,d=w){
  for(let x=-w;x<=w;x++){
    const z=r(d*sqrt(1-(x/(w+.5))**2));
    g.box(x,y,-z,x,y+h-1,z,c);
  }
}
function head(g,p){
  const {hair,lit,skin,eye,yuri,lupus,delta,butler,dress}=p;
  oval(g,hair,0,15,-2,14,15,14);
  oval(g,skin,0,12,3,11,12,10);
  for(let y=delta?2:0;y<=19;y++){
    const w=delta?Math.min(11,r(sqrt(121-(Math.min(y,10)-10)**2))):Math.min(10,(butler?6:3)+y);
    brow(g,skin,y,w);
  }
  for(const s of sides){
    oval(g,skin,s*11,10,2,2,3,2);
    oval(g,hair,s*(butler?9:10),20,5,4,7,6); // the temple, between the fringe and the back of the hair
    const h=butler?11:12;
    g.box(s*3,9,13,s*8,h,13,white).box(s*4,9,14,s*6,h,14,eye)
      .set(s*5,11,15,black).set(s*4,h,16,white);
    if(lupus||p.solution){
      strand(g,black,[s*2,h,14],[s*8,h+1,14],[s*9,h+2,13]);
      strand(g,hair,[s*2,13,14],[s*8,16,13]);
    }else{
      if(delta){
        g.box(s*3,8,13,s*8,12,13,white).box(s*4,8,14,s*7,12,14,eye)
          .box(s*5,10,15,s*6,12,15,black).set(s*4,11,16,white).set(s*6,8,15,0xe0fa74);
      }
      strand(g,black,[s*2,h,14],[s*4,h+1,15],[s*8,h+1,15],[s*9,h,13]);
      strand(g,butler?lit:delta?0xbb674e:0x514343,[s*3,15,14],[s*6,16,14],[s*9,15,13]);
    }
    if(yuri){
      g.box(s,8,16,s*10,8,16,steel).box(s,13,16,s*10,13,16,steel)
        .box(s,9,16,s,12,16,steel).box(s*10,9,16,s*10,12,16,steel);
      strand(g,steel,[s*10,12,16],[s*13,12,3]);
    }
    for(let i=0;i<3;i++){
      const x=s*(8+i*2),y=butler?14:8;
      strand(g,i===1?lit:hair,[s*2,28,5,3],[x,23,10-i,3],[x+s*2,16,11-i,2],
        [x+s*(lupus?8:2),y-i,11-i,0]);
      strand(g,lit,[s*3,29,7],[x,24,13-i],[x+s*2,17,13-i]);
    }
    if(butler){
      strand(g,hair,[s*11,18,6,1.6],[s*11,11,8,1.4],[s*10,6,10,1.6],[s*8,3,12,2],[s*3,-1,13,2],[0,-2,13,1]);
      strand(g,lit,[0,6,15,1],[s*4,5,15,1],[s*7,2,14,0]);
      strand(g,0x856453,[s*3,8,13],[s*8,7,13],[s*9,5,13]);
    }else if(!lupus){
      for(let i=0;i<6;i++){
        const x=s*(i*2+1), y=31-r(i*i*.25);
        oval(g,delta?camo(x,y,0):dress?red:p.solution?black:white,x,y,5,2,i%2?3:4,3);
      }
    }
  }
  g.box(-2,4,13,2,4,13,0x8f4b46).set(0,7,14,0xb87d68);
  if(delta)g.box(-2,4,13,2,4,13,skin).box(-1,5,13,1,5,13,0xc38278);
  if(yuri){
    oval(g,hair,0,26,-11,10,10,9);
    strand(g,lit,[-8,28,-14,1],[-4,34,-14,1],[4,35,-13,1],[9,30,-12]);
    strand(g,hair,[-11,12,8,1],[-13,6,7,1],[-10,3,8,1],[-12,-2,9]);
    g.box(-1,11,16,1,11,16,steel);
  }
  if(lupus||delta){
    strand(g,hair,[-6,25,12,3],[1,18,14,3],[3,11,16,0]);
    strand(g,lit,[-6,26,15],[1,18,17],[3,12,17]);
  }
  if(delta){
    strand(g,black,[0,9,16],[12,20,13]);
    oval(g,0x51343b,6,11,16,5,5,1);
    g.set(4,12,18,steel).set(8,10,18,steel);
  }
  if(lupus){
    // a round-crowned cap with a white brim, two white ribs over the crown, and a peak at each side
    const crown=y=>sqrt(1-((y-22)/15)**2);
    for(let y=22;y<=34;y++)band(g,black,y,1,Math.max(2,r(14.6*crown(y))),Math.max(2,r(15.4*crown(y))));
    band(g,white,21,5,15,16);
    for(const s of sides){
      strand(g,black,[s*10,29,0,4],[s*14,37,-1,0]);
      strand(g,white,...[26,29,32,34].map(y=>[s*3,y,15.4*crown(y),.9]),...[34,32,29,26].map(y=>[s*3,y,-15.4*crown(y),.9]));
      strand(g,gold,[s*2,25,17],[0,22,17],[-s*2,25,17]);
    }
    oval(g,red,14,26,4,2);
    strand(g,red,[14,26,4,1],[16,18,5,0]);
    g.set(3,5,13,0x8f4b46);
  }
}
// Long hair is carried by the shoulders so looking around leaves the ends clear.
function locks(g,p){
  const {delta,lupus,hair,lit}=p;
  if(delta){
    // long and straight, in locks that lie over and under one another, no two ending together
    const deep=0xc65f45;
    for(let i=-10;i<=10;i++){
      const x=i*1.7,over=(i&1)*2.5+1.5*cos(i*1.9),y=-30+abs(i)*1.7+((i*7+70)%5)*2;
      strand(g,i&1?hair:i%4?deep:hair,[x*.55,55,-9,3],[x*.95,36,-14-over*.5,3],[x*1.2,8,-17-over,2.6],[x*1.25,y+9,-18-over,1.8],[x*1.12,y,-18-over*.6,0]);
      if(i%3===0)strand(g,lit,[x*.55,52,-12,1],[x*.95,35,-17-over*.5,1],[x*1.2,9,-19.6-over,.9],[x*1.24,y+12,-19.8-over,0]);
    }
  }else for(const s of sides){
    if(lupus){
      for(let i=0;i<12;i++){
        const x=s*(9+i*1.85),y=49-4*i;
        oval(g,hair,x,y,-12,4,4,4);
        strand(g,lit,[x-2,y+2,-15,1],[x+2,y-1,-15,1]);
      }
      oval(g,0x437076,s*30,3,-12,4,4,4);
      for(const y of [0,6])oval(g,white,s*30,y,-12,5,1,5);
      strand(g,hair,[s*30,0,-12,2],[s*33,-7,-11,3],[s*31,-12,-9,0]);
    }else for(let i=0;i<4;i++){
      const x=s*(18-i*5),z=7-i*7;
      strand(g,hair,[s*9,55,-4,4],[x,43,z,3]);
      for(let j=0;j<30;j++){
        const a=j*.72,w=3.8-j*.083;
        const X=x+w*cos(a),Z=z+w*sin(a);
        oval(g,j%8===0?hair:lit,X,43-j,Z,w);
      }
    }
  }
}
function chest(g,p){
  const {yuri,lupus,delta,butler,solution,dress,skin}=p;
  band(g,skin,37,10,5);
  for(let y=0;y<=42;y++){
    const w= r((butler?13:10)+abs(y-12)*(butler?.23:.17));
    band(g,dress?0xd89559:butler?0x242533:black,y,1,w,8);
    if(!butler&&!delta&&y>=24&&y<=37)band(g,solution&&!dress?black:white,y,1,w,10);
    if(y%6===0)g.set(0,y,10,silver);
  }
  if(delta){
    for(let y=3;y<=17;y++)band(g,white,y,1,12,9);
    band(g,camo,37,10,15,12);
    g.box(-11,4,10,-6,40,14,camo);
    strand(g,white,[-4,35,10],[9,35,9]);
    return;
  }
  for(const s of sides){
    if(butler){
      strand(g,0xb5a27b,[s*6,43,6],[s*14,37,7],[s*9,35,9],[s*13,32,8],[0,22,10]);
      strand(g,white,[0,42,9,2],[0,38,10,1],[0,25,10,2]);
      strand(g,0xb5a27b,[0,22,10],[0,3,10],[s*13,-10,6]);
      g.box(7,29,8,12,30,9,white).set(10,31,9,white);
    }else{
      for(let j=0;j<6;j++)oval(g,j%2?pearl:white,s*(1+j*2),36+r(j*.5),10-j*.64,2,2,1);
      if(yuri){
        strand(g,blue,[0,36,12,1],[s*7,35,12,3]);
        strand(g,blue,[0,36,12,1],[s*4,30,13,1]);
      }else{
        for(let y=12;y<=32;y+=5)strand(g,dress?red:lupus?black:pearl,[s*4,y,11],[-s*4,y+5,11]);
      }
    }
  }
  if(butler)return;
  band(g,yuri?blue:black,42,4,6);
  band(g,yuri?blue:dress?red:fold,4,6,12,10);
  if(yuri){
    band(g,silver,10,7,11,9);
    g.box(-1,1,12,1,19,12,gold).box(-6,13,12,6,14,12,gold);
    oval(g,silver,0,36,14,2);
  }
  if(solution&&!dress)for(const x of [-8,0,8])
    g.box(x-3,4,10,x+3,10,11,silver).box(x-2,5,12,x+2,9,12,black);
  if(dress)for(const x of [-4,0,4])oval(g,x?red:blue,x,37,12,1);
}
function skirt(g,p){
  const {butler,lupus,delta,dress,yuri}=p;
  if(!butler)band(g,dress?0xcf8556:black,-1,5,12,9); // the waist, under the belt
  const n=butler?24:yuri?47:dress?42:delta?34:lupus?41:13;
  for(let i=0;i<280;i++){
    const a=i*PI/140,f=cos(14*a),front=cos(a);
    for(let j=0;j<=n;j++){
      if(butler&&front>1-j*.105||lupus&&abs(a-.39)<.09+j*.008)continue;
      const panel=delta&&front<.73;
      const hem=delta&&!panel?22:n;
      if(j>hem)continue;
      const w=14+j*(butler?.16:yuri?.19:lupus?.47:.39)+f;
      const x=r(w*sin(a)),z=r((10+j*(butler?.13:.23)+f)*front);
      let c=f>.68?fold:black;
      if(dress)c=front>.65?0xffdc87:f>.6?0xf5b16c:0xcf8556;
      if(panel)c=f<-.75?steel:f>.6?white:silver;
      if(!butler&&!yuri&&!panel&&j>=hem-2)c=f<0?pearl:white;
      if(butler&&front> .85-j*.105)c=0xb5a27b;
      if(lupus&&front>.93&&j<14-abs(x))c=gold;
      if(p.solution&&!dress&&front>.73&&j<10-abs(x)*.45)c=white;
      g.box(x-1,-j,z-1,x+1,-j,z+1,c);
    }
  }
  for(const s of sides){
    if(yuri)for(let k=0;k<3;k++){
      const y=-4-k*7;
      strand(g,steel,[s*12,y,6,4],[s*20,y-9,5,2],[s*21,y-12,3,0]);
      strand(g,pearl,[s*12,y+1,7,4],[s*19,y-7,7,3],[s*21,y-11,4,0]);
    }
    if(dress||yuri||lupus){
      const c=yuri?blue:dress?red:0x564959,z=yuri?-12:13;
      const x=dress?10:0;
      strand(g,c,[x,3,z,2],[x+s*7,3,z,3]);
      strand(g,c,[x,3,z,2],[x+s*6,-10,z*1.26,1]);
    }
  }
}
function arm(g,s,p){
  const {yuri,lupus,delta,butler,dress,skin,solution}=p;
  const cloth=dress?0xdc965a:butler?0x242533:black;
  strand(g,cloth,[0,0,0,5],[0,-18,0,4],[0,-35,2,4]);
  oval(g,delta&&s<0?silver:cloth,0,-3,0,butler?7:8,8,7);
  if(yuri){
    if(s>0)for(let i=0;i<3;i++)
      strand(g,i%2?silver:pearl,[-3,2-4*i,0,7.6],[5,1-4*i,0,6.4],[11,1-4*i,0,3.4],[17-i*2,3-4*i,0,0]);
    for(let y=-19;y<-9;y+=3)band(g,silver,y,2,5);
    band(g,green,-35,15,8);
    for(const y of [-35,-29,-21])band(g,y===-21?silver:gold,y,1,9);
    for(const y of [-32,-25]){
      strand(g,silver,[0,y,8,2],[0,y,12,0]);
      strand(g,silver,[s*8,y,0,2],[s*13,y,0,0]);
    }
    for(const x of [-5,5])g.box(x,-35,7,x,-21,7,gold);
  }else if(!butler){
    band(g,solution&&!dress||lupus?skin:cloth,-17,7,4);
    for(const y of [-12,-34])band(g,delta?camo:solution&&!dress?silver:white,y,3,6);
    if(delta)band(g,camo,-34,10,6);
    if(lupus&&s>0)band(g,gold,-16,2,6);
  }else for(let i=0;i<3;i++)g.set(s*4,-33+i*2,4,steel);
  oval(g,butler?white:delta?0x665f46:solution&&!dress?black:skin,0,-39,2,4,5,4);
}
function leg(g,p){
  const {butler,delta,solution,dress,lupus}=p;
  const armor=delta||solution&&!dress;
  strand(g,butler?black:delta?0x655d45:p.skin,[0,0,0,6],[0,-22,0,5],[0,-44,1,4]);
  if(lupus||armor){
    band(g,delta?camo:lupus?pearl:0x52444a,-42,27,5);
    for(const y of [-18,-15])band(g,black,y,1,6);
    if(armor){
      strand(g,silver,[0,-22,0,6],[0,-39,0,4],[0,-45,6,5]);
      strand(g,white,[0,-21,6,1],[0,-38,5],[0,-45,11,1]);
      for(const y of [-39,-42,-24])strand(g,steel,[-6,y+2,2],[0,y,7],[6,y+2,2]);
    }else for(const s of sides)strand(g,black,[s*4,-39,4],[-s*4,-45,7]);
  }
  if(butler)strand(g,fold,[0,-2,6],[0,-24,5],[0,-44,5]);
  g.box(-4,-48,-4,4,-44,10,dress?red:armor?steel:black);
}
function weapon(g,gun){
  if(gun){
    // Her Magic Gun: a firearm out of YGGDRASIL, silvery white with a touch of grey at the front, somewhere between an
    // assault rifle and a marksman's (as the story has it; its lines here are this game's own)
    const W=0xe6eaee,WL=0xf8fbff,WD=0xb4bcc6,GR=0x7c8490,DK=0x2a2d34;
    for(let y=-8;y<=1;y++){const z=Math.round(y*.4);g.box(-1,y,z-3,1,y,z+1,y%3?DK:0x3c4048);}
    g.box(-2,1,-9,2,8,20,(x,y,z)=>y===8?WL:y===1?WD:Math.abs(x)===2&&y===5&&z>-6?WD:Math.abs(x)===2&&z>12&&y===3?GR:W);
    g.box(-2,3,3,-2,6,10,DK).box(-3,6,2,-3,6,3,GR);
    // the stock: a skeleton of a thing, with a cheek rest
    g.box(-1,6,-28,1,8,-10,(x,y,z)=>y===8?WL:W).box(-1,-3,-29,1,8,-27,(x,y)=>y%2?WD:W).box(-1,-3,-29,1,8,-29,DK);
    for(let z=-26;z<=-10;z++){const y=Math.round(-2+(z+26)*.24);g.box(-1,y,z,1,y+1,z,WD);}
    // the magazine, and a second taped beside it
    for(let y=1;y>=-11;y--){const z=10+Math.round(y*y*.035);g.box(-1,y,z,1,y,z+5,y===-11?GR:y%4===0?WD:W);}
    // the shroud, its vents, and the long grey barrel with its brake
    g.box(-2,2,21,2,7,42,(x,y,z)=>y===7?WL:Math.abs(x)===2&&(y===4||y===5)&&z%5<3?DK:z>38?GR:W);
    g.box(-1,4,43,1,5,58,GR).box(-2,3,58,2,6,64,(x,y,z)=>z%3===0?DK:GR);
    g.box(-1,-1,30,1,1,33,WD);
    // the sight: a long glass on a rail, lit green as her eyes
    g.box(0,9,-6,0,9,36,(x,y,z)=>z%2?DK:GR);
    for(let z=-4;z<=16;z++){const q=z<0||z>11?2.4:1.6;for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++)if(Math.hypot(x,y)<=q)g.set(x,12+y,z,z===-4||z===16?0x58e0a0:z===0||z===11?WL:DK);}
    g.box(0,-2,2,0,-2,9,GR).box(0,-1,9,0,0,9,GR).set(0,-1,4,DK);
    for(const s of sides)g.box(s*2,6,-4,s*2,7,-3,0xd04858); // her mark, in red
  }else{
    g.box(-1,-24,-1,1,49,1,black);
    for(const s of sides){
      strand(g,fold,[0,25,0,2],[s*10,34,0,3],[s*8,45,0,2],[0,54,0,1]);
      strand(g,gold,[0,31,2],[s*9,36,2],[s*7,44,2],[0,51,2]);
      strand(g,black,[s*7,36,0,3],[s*16,40,0,0]);
    }
    oval(g,0x86d3c9,0,38,1,3,5,2);
    oval(g,silver,0,-24,0,2);
  }
}
function tendrils(g){
  for(const s of sides)for(let i=0;i<3;i++){
    const y=30-i*14;
    strand(g,0x2978ae,[0,27,-8,6],[s*25,y,-13,4],[s*41,y+9,-10,3],[s*53,y+6,-4,2],[s*47,y-3,1,1]);
    strand(g,0x84edff,[s*17,y+3,-8,1],[s*41,y+11,-8,1],[s*54,y+7,-3,1]);
    oval(g,0x52bde7,s*47,y-3,1,3);
    if(i===2)strand(g,0x459ec9,[s*26,y,-12,3],[s*43,-10,-9,2],[s*39,-28,-7,2],[s*29,-32,-3,4]);
  }
}
export function household(root,name,spec,options,Grid,cached,cell){
  const u=root.userData,R=u.rig;
  const [hair,lit,skin,eye]=palettes[name];
  const p={hair,lit,skin,eye,yuri:name==='yuri',delta:name==='shizu',butler:name==='sebas',
    lupus:name==='lupusregina',solution:name==='solution',dress:name==='solution'&&!!options.disguise};
  const part=tailor(R,(joint,key,draw)=>{
    const geo=cached('house:'+name+':'+p.dress+':'+key,()=>{
      const g=new Grid();draw(g);return g.geometry(-.5,0,-.5,cell,true);
    });
    const mesh=new Mesh(geo,u.mat);joint.add(mesh);return mesh;
  },p.butler?'brain':'nabe',cell);
  for(const joint of [R.head,R.torso,R.armL,R.armR,R.legL,R.legR])
    for(const child of [...joint.children])if(child.isMesh)joint.remove(child);
  part(R.head,'head',g=>head(g,p));
  part(R.torso,'coat',g=>chest(g,p));
  const hem=part(R.hips,'hem',g=>skirt(g,p));
  if(!p.butler&&(!p.solution||p.dress))inSkirt(R,hem,p.yuri||p.lupus?'long':'dress');
  if(p.delta||p.lupus||p.solution)part(R.torso,'locks',g=>locks(g,p));
  for(const s of sides){
    part(s<0?R.armL:R.armR,'arm'+s,g=>arm(g,s,p));
    part(s<0?R.legL:R.legR,'leg',g=>leg(g,p));
  }
  if(p.yuri)R.splay=-.31;
  if(p.delta)R.sling=true;
  if(p.lupus||p.delta){
    const item=part(R.rHand,'weapon',g=>weapon(g,p.delta));
    item.userData.wfx='main';
    if(p.lupus){holdPole(R,item);u.holdAs='staff';}
  }
  if(p.solution)u.solutionDress=p.dress;
  if(p.solution&&!p.dress){
    const gel=part(R.torso,'gel',tendrils);
    gel.visible=!!options.slime;
    const hands=sides.map(s=>{
      const hand=part(s<0?R.lHand:R.rHand,'slimeHand',g=>{
        oval(g,0x439edf,0,1,0,4,5,4);
        for(let i=-2;i<=2;i++)
          strand(g,0x78dcfc,[i*2,-1,1,1],[i*3,-6,2,1],[i*3,-9,5,0]);
      });
      hand.visible=gel.visible;
      return hand;
    });
    u.solution={gel,hands,reveal:gel.visible};
  }
  rightHanded(R);
  u.spec=spec;u.weapon=spec.weapon;u.metal=spec.metal;u.height=126*cell*R.scale;
  return root;
}

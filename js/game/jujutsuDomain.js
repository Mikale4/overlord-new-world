// The same lifted board and camera lifecycle as Wonderland. Only the scenery
// moves: grid heights, cover and unit positions remain those of the encounter.
import { THREE as T } from '../render/renderer.js';
import { WonderDomain, boardOf, around, openSide, LIFT } from './domain.js';
import { playAction } from '../render/models.js';

const common = `
uniform float time;
uniform float progress;
uniform float aspect;
uniform bool shrine;
varying vec3 p;
float hash(vec2 v){return fract(sin(dot(v,vec2(41.31,289.17)))*43758.54);}
float noise(vec2 v){
  vec2 i=floor(v), f=fract(v); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float cloud(vec2 a){return .55*noise(a)+.28*noise(a*2.1)+.12*noise(a*4.3)+.05*noise(a*9.);}
`;
const curtain = common+`
void main(){
  vec2 q=p.xy*vec2(aspect,1.);
  float t=progress,r=length(q),a=atan(q.y,q.x);
  float cover=smoothstep(.20,.42,t)*(1.-smoothstep(.54,.94,t));
  vec3 col=vec3(0.);
  float glow=0.;
  if(shrine){
    for(int i=0;i<9;i++){
      float f=float(i), k=t*4.-f*.13;
      vec2 n=vec2(cos(f*1.9+.9),sin(f*1.9+.9));
      float d=abs(dot(q,n)+.85*hash(n)-.43);
      float cut=smoothstep(-.2,.2,k-dot(q,n.yx)*.11)*(1.-smoothstep(.15,.72,k));
      glow+=cut*(.005/(.002+d)+.4*exp(-d*23.));
    }
    col=vec3(1.,.03,.055)*glow+vec3(1.,.82,.75)*pow(glow,3.);
    cover=max(cover,glow*3.);
  }else{
    float radius=.001+3.*pow(t,2.);
    float ray=pow(hash(vec2(floor(480.*a),2.)),6.);
    float d=abs(r-radius);
    float wake=ray*smoothstep(.08,.65,t)*(1.-smoothstep(.57,.98,t));
    glow=.022/(d+.007)*smoothstep(.01,.22,t)+wake*r*2.;
    col=vec3(.22,.67,1.)*glow+vec3(.82,.96,1.)*glow*glow*.4;
    cover=max(cover, max(glow,1.-smoothstep(radius,radius+.11,r))*(1.-smoothstep(.55,.93,t)));
  }
  gl_FragColor=vec4(col,clamp(cover,0.,1.));
}`;
const sky = common+`
void main(){
  vec3 d=normalize(p);
  vec2 q=vec2(atan(d.x,-d.z),asin(d.y));
  vec3 c;
  if(shrine){
    float moon=length(q-vec2(.0,.48));
    float mist=cloud(q*vec2(4.,18.)+time*.07);
    c=mix(vec3(.008,.005,.022),vec3(.88,.028,.045),exp(-abs(d.y-.08)*3.5));
    c+=vec3(.7,.05,.04)*exp(-moon*4.);
    c+=vec3(.95,.43,.24)*(1.-smoothstep(.204,.207,moon));
    c*=.26+mist*1.15;
  }else{
    vec2 v=q-vec2(0.,.28);
    float r=length(v),a=atan(v.y,v.x);
    float n=cloud(vec2(3.*a+.36*time+3./(.1+r),r*15.-time*.45));
    float disk=abs(r-.235);
    c=vec3(.009,.006,.055)+mix(vec3(.24,.04,.68),vec3(.035,.64,1.),.5+.5*sin(a*3.+time))*
      (.14+pow(n,3.)*2.)*(.25+.12/(disk+.04));
    vec2 st=q*130.; float star=hash(floor(st));
    c+=smoothstep(.90,1.,star)*(1.-smoothstep(.03,.21,length(fract(st)-.5)));
    c+=vec3(.6,.95,1.)*.012/(disk+.001);
    c*=smoothstep(.21,.235,r);
    c+=vec3(.27,.78,1.)*.006/(.002+abs(v.y+.055*sin(6.*v.x)))*exp(-abs(v.x)*2.);
  }
  gl_FragColor=vec4(c,1.);
}`;
const surface=common+`
void main(){
  vec2 q=p.xz; float r=length(q);
  float n=cloud(q*.52+vec2(.0,time*.11));
  float ring=pow(.5+.5*sin(4.*r-time*1.6+n*2.),24.);
  vec3 c=shrine?vec3(.135,.009,.025):vec3(.018,.048,.14);
  vec3 light=shrine?vec3(1.,.09,.065):vec3(.12,.71,1.);
  c+=light*(pow(n,4.)*1.25+.12*ring+.36*exp(-abs(q.x+n-.5)*1.2));
  c+=light*step(.994,hash(floor(q*20.)))*.52;
  gl_FragColor=vec4(c,1.);
}`;

export class Expansion extends WonderDomain {
  constructor(view,world){
    super(view);
    this.world=world;
    this.uniforms={time:{value:0},aspect:{value:1},progress:{value:0},shrine:{value:world==='shrine'}};
  }
  async load(){return true;}
  material(fragmentShader,overlay=false){
    return new T.ShaderMaterial({uniforms:this.uniforms,fragmentShader,
      vertexShader:`varying vec3 p;void main(){p=position;gl_Position=${overlay?'vec4(position.xy,0.,1.)':'projectionMatrix*modelViewMatrix*vec4(position,1.)'};}`,
      side:T.DoubleSide,transparent:overlay,depthWrite:!overlay,depthTest:!overlay});
  }
  // A screen-space cut hides the exact frame the board moves.
  heart(k){
    if(!k){this.clearCurtain();return;}
    if(!this.overlay){
      const m=this.overlay=new T.Mesh(new T.PlaneGeometry(2,2),this.material(curtain,true));
      m.frustumCulled=false;m.renderOrder=9999;this.v.r.scene.add(m);
    }
    this.uniforms.aspect.value=this.v.r.camera.aspect;
    this.uniforms.progress.value=this.reveal?1-k*.5:k*.5;
  }
  clearCurtain(){
    const m=this.overlay;
    if(m){m.removeFromParent();m.geometry.dispose();m.material.dispose();this.overlay=null;}
  }
  async change(fn){
    const battle=this.v.b;
    try{
      this.reveal=false;
      await this.sweep(0,1,.52);
      if(!battle||battle!==this.v.b)return;
      fn();
      this.reveal=true;
      await this.sweep(1,0,.64);
    }finally{this.clearCurtain();}
  }
  // Whoever stands in the way of the close look is left out of the picture until the curtain is across it.
  aside(m,eye){
    const v=this.v,a=m.position,out=[];
    for(const o of v.models.values()){
      if(o===m||!o.visible)continue;
      const r=.55*Math.max(1,(o.userData.height||1.7)/1.7), near=[0,.5,1].some(k=>{
        const e=eye(k),dx=e.x-a.x,dz=e.z-a.z,l=dx*dx+dz*dz||1,t=Math.max(.2,Math.min(1.25,((o.position.x-a.x)*dx+(o.position.z-a.z)*dz)/l));
        return Math.hypot(a.x+dx*t-o.position.x,a.z+dz*t-o.position.z)<r;
      });
      if(near){o.visible=false;out.push(o);}
    }
    return ()=>{for(const o of out)o.visible=!o.userData.stowed;out.length=0;};
  }
  async open(uid,title){
    const v=this.v,b=v.b,m=v.models.get(uid),show=v.cine.on();
    if(!b||!this.full()||v.skip)return false;
    if(this.on)this.leave(); // (the same world opened again)
    let back=()=>{};
    if(show&&m){
      playAction(m,'cast',1.35);
      const side=openSide(v,m,3.1,.4), eye=k=>around(m,3.1-2.1*k,side+.4-.6*k,1.18+.27*k);
      back=this.aside(m,eye);
      v.cine.scene({hard:true,dur:1.3,fov:39,eye,look:()=>around(m,0,0,1.42)},uid);
      await v.wait(.78*v.cine.sc());
    }
    if(v.b!==b){back();return false;}
    try{await this.change(()=>{
      back();this.enter();
      if(show)v.cine.scene(this.revealShot(),null);
      v.sfx('summon',{},m);
    });}finally{back();}
    if(v.b!==b)return false;
    v.banner(title||(this.world==='void'?'Unlimited Void':'Malevolent Shrine'),'Domain Expansion','title');
    if(show){await v.wait(2.45*v.cine.sc());v.cine.cut();}
    return true;
  }
  revealShot(){
    const c=this.board.position,R=this.radius,red=this.world==='shrine';
    const at=(x,y,z)=>new T.Vector3(c.x+x,c.y+y,c.z+z);
    // (it starts low among them: from wherever along that line nobody is standing)
    const free=x=>Math.min(9,...[...this.v.models.values()].map(o=>Math.hypot(c.x+x-o.position.x,c.z+R*.28-o.position.z)));
    const x0=[0,.12,-.12,.24,-.24,.36,-.36].map(x=>x*R).reduce((b,x)=>free(x)>Math.min(1.6,free(b))+.05?x:b,0);
    return {hard:true,dur:3,fov:(red?58:68)*(this.v.r.camera.aspect<1?1.36:1), // (a phone held upright: wide enough for what is at the back)
      eye:k=>at(x0*(1-k)+Math.sin(k*3.14)*(red?-.42:.57)*R,1.25+R*k*k*.91,R*(.28+k*1.03)),
      look:k=>at(0,R*(.38-.31*k),-R*(1.-k))};
  }
  async close(){
    if(!this.on)return false;
    if(this.v.skip)this.leave();
    else await this.change(()=>this.leave());
    return true;
  }
  enter(){
    if(this.on||!this.v.b)return false;
    const v=this.v,G=v.b.grid,B=boardOf(G),red=this.world==='shrine';
    const R=this.radius=Math.hypot(G.w,G.h)/2;
    const root=this.board=new T.Group();
    root.position.set(G.ox+G.w/2,B.low+LIFT,G.oz+G.h/2);
    this.own=[];this.on=true;this.uniforms.time.value=0;
    const mesh=(geo,mat,x=0,y=0,z=0)=>{
      const m=new T.Mesh(geo,mat);m.position.set(x,y,z);root.add(m);
      this.own.push(geo,mat);return m;
    };
    mesh(new T.SphereGeometry(105,64,40),this.material(sky));
    // Merge all walkable column surfaces into one continuous shader field.
    const blocks=[],base=0x100f1e;
    const box=(x,y,z,w,h,d,col=base,angle=0)=>blocks.push([x,y,z,w,h,d,col,angle]);
    const vertices=[];
    for(const c of B.cells){
      const x=c.x-G.w/2,z=c.z-G.h/2,y=c.y-B.low;
      vertices.push(x,y,z,x,y,z+1,x+1,y,z,x+1,y,z,x,y,z+1,x+1,y,z+1);
      box(x+.5,y/2-.51,z+.5,1,y+1,1);
    }
    const floor=new T.BufferGeometry();
    floor.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    mesh(floor,this.material(surface));
    const accent=red?0xff3427:0x47ebff;
    for(const h of B.hedges){
      const x=h.x-G.w/2+.5,z=h.z-G.h/2+.5,y=h.y-B.low;
      box(x,y+.23,z,.81,1.95,.81);box(x,y+1,z,.83,.045,.83,accent);
    }
    if(red){
      // Stepped eaves, hanging lanterns and a maw framed by paired pillars.
      const z=-G.h/2-4;
      for(let j=0;j<6;j++)box(0,j*.22,z,15-j*.8,.23,6-j*.5,0x362332);
      for(const s of [-1,1]){
        for(let i=0;i<3;i++){
          const x=s*(3.4+i*.96);
          box(x,3.9,z,.66,6,1,0xa5141b);
          for(const y of [1.4,5.8])box(x,y,z,.85,.24,1.24,0xcf8652);
          box(x,5,z+1,.34,1.03,.34,0xff5828);
        }
        for(let i=0;i<13;i++)box(s*(2.5+i*.22),6+i*.24,z+.35,.38,.6,.52,0xe8d5ac,-s*.58);
      }
      box(0,3.7,z-.65,6.4,5,1,0x060308);
      for(let i=-8;i<=8;i++){
        const h=.6+.68*Math.cos(i*2.9)**2;
        for(const s of [-1,1])box(i*.34,3.65+s*(2-h*.5-i*i*.009),z+.12,.28,h,.42,0xd6b995,i*.025*s);
      }
      for(let j=0;j<3;j++)for(let i=-18;i<=18;i++){
        const y=6.3+j*1.43+.009*i*i-.13*Math.abs(i);
        box(i*(.43-j*.07),y,z,.45,.68,4.5-j*.65,0x190d18);
        box(i*(.43-j*.07),y-.32,z,.45,.11,4.6-j*.65,0xf32e1a);
      }
      for(let i=-7;i<=7;i++)box(i*.4,9.65-.18*Math.abs(i),z,.45,.6,2,0x241327);
      for(const s of [-1,1])for(let i=0;i<10;i++){
        const x=s*(G.w/2+2),z=(i-5)*4;
        box(x,2.5,z,.45,6,.52,0x691529);box(x,4.7,z,3,.26,.72);
        box(x-s,4,z,.36,.87,.35,0xff4529);
      }
    }
    const im=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),blocks.length);
    const obj=new T.Object3D();
    blocks.forEach(([x,y,z,w,h,d,col,a],i)=>{
      obj.position.set(x,y,z);obj.rotation.z=a;obj.scale.set(w,h,d);obj.updateMatrix();
      im.setMatrixAt(i,obj.matrix);im.setColorAt(i,new T.Color(col));
    });
    root.add(im);this.own.push(im.geometry,im.material);
    const points=[];
    for(let i=0;i<1700;i++)points.push((Math.random()-.5)*R*4,Math.random()*R*2,(Math.random()-.5)*R*4);
    const dust=new T.BufferGeometry();
    dust.setAttribute('position',new T.Float32BufferAttribute(points,3));
    const sparks=new T.PointsMaterial({color:accent,size:.045,transparent:true,opacity:.8});
    this.dust=new T.Points(dust,sparks);root.add(this.dust);this.own.push(dust,sparks);
    v.r.scene.add(root);v.r.away=true;
    v.r.scenery=r=>{
      r.clouds.visible=r.rain.visible=false;
      r.scene.fog.near=50;r.scene.fog.far=150;
      r.sun.color.setHex(red?0xff7967:0x86caff);
      r.hemi.color.setHex(red?0xffb5ae:0xb0dfff);
    };
    this.shift(LIFT);
    return true;
  }
  step(dt){
    if(!this.on)return;
    const t=this.uniforms.time.value+=dt;
    this.dust.rotation.y=t*.045;
    this.dust.position.y=Math.sin(t*.7)*.7;
  }
  end(){this.clearCurtain();super.end();}
}

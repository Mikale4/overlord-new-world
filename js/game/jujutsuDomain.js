// The same lifted board and camera lifecycle as Wonderland. Only the scenery
// moves: grid heights, cover and unit positions remain those of the encounter.
import { THREE as T } from '../render/renderer.js';
import { WonderDomain, boardOf, around, openSide, LIFT } from './domain.js';
import { playAction } from '../render/models.js';
import { ABILITIES } from '../data/abilities.js';
import { graphicsOf, isPhone } from '../render/quality.js';
import { NOISE, SPLASH, REALMS, noiseMap } from '../render/realms.js';
import { loadShrine } from '../render/malevolentShrine.js';

const curtain = `uniform float time;uniform float progress;uniform float aspect;varying vec3 p;
${NOISE}${SPLASH}
void main(){
  vec2 q=p.xy*vec2(aspect,1.);
  float t=progress,r=length(q),a=atan(q.y,q.x),cover=smoothstep(.20,.42,t)*(1.-smoothstep(.54,.94,t)),glow=0.;
  vec3 col=vec3(0.);
#ifdef SHRINE
  for(int i=0;i<9;i++){
    float f=float(i),k=t*4.-f*.13; vec2 n=vec2(cos(f*1.9+.9),sin(f*1.9+.9)); float d=abs(dot(q,n)+.85*hash(n)-.43);
    float cut=smoothstep(-.2,.2,k-dot(q,n.yx)*.11)*(1.-smoothstep(.15,.72,k)); glow+=cut*(.005/(.002+d)+.4*exp(-d*23.));
  }
  col=vec3(1.,.03,.055)*glow+vec3(1.,.82,.75)*pow(glow,3.); cover=max(cover,glow*3.);
#else
  // everything at once: it comes in as light, whites the picture out, and runs off it again like ink
  float ray=pow(hash(vec2(floor(300.*a),2.)),7.),radius=.001+5.*pow(t,2.2),d=abs(r-radius);
  if(t<.5){
    glow=.020/(d+.008)*smoothstep(.01,.22,t)+ray*smoothstep(.05,.45,t)*r*1.8; float full=smoothstep(.34,.48,t);
    col=mix(vec3(.30,.70,1.)*glow+vec3(.9,.97,1.)*glow*glow*.5,vec3(1.),full); cover=max(full,max(glow,1.-smoothstep(radius,radius+.10,r)));
    if(splash(q*1.1+2.,t*1.5-.25)>.5&&full<.9){col=vec3(1.);cover=1.;}
  }else{ float k=(t-.5)*2.; cover=splash(q*1.1+2.,1.35-1.7*k)*(1.-smoothstep(.82,1.,k)); col=vec3(1.); }
#endif
  gl_FragColor=vec4(col,clamp(cover,0.,1.));
}`;

export class Expansion extends WonderDomain {
  constructor(view,world){
    super(view);
    this.world=world;
    this.uniforms={time:{value:0},aspect:{value:1},progress:{value:0},fresh:{value:0},grain:{value:noiseMap()},back:{value:new T.Matrix3()},mid:{value:new T.Vector3()}};
  }
  // (the shrine is fetched when a fight starts with someone who can open it; without it the rest is still drawn)
  preload(b){if(this.world==='shrine'&&this.full()&&b.units.some(u=>u.abilities?.some(a=>ABILITIES[a]?.domain==='shrine')))this.load();}
  async load(){if(this.world==='shrine')this.kit=await loadShrine();return true;}
  // A screen-space cut hides the exact frame the board moves.
  heart(k){
    if(!k){this.clearCurtain();return;}
    if(!this.overlay){
      const m=this.overlay=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:this.uniforms,fragmentShader:(this.world==='shrine'?'#define SHRINE\n':'')+curtain,
        vertexShader:'varying vec3 p;void main(){p=position;gl_Position=vec4(position.xy,0.,1.);}',transparent:true,depthWrite:false,depthTest:false}));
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
    const ready=this.load();
    let back=()=>{};
    if(show&&m){
      playAction(m,'cast',1.35);
      const side=openSide(v,m,3.1,.4), eye=k=>around(m,3.1-2.1*k,side+.4-.6*k,1.18+.27*k);
      back=this.aside(m,eye);
      v.cine.scene({hard:true,dur:1.3,fov:39,eye,look:()=>around(m,0,0,1.42)},uid);
      await v.wait(.78*v.cine.sc());
    }
    await Promise.race([ready,new Promise(r=>setTimeout(r,2500))]); // (still on its way: no longer than this)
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
    const c=this.board.position,S=this.realm.shot,q=new T.Vector3(0,1,0),at=([x,y,z])=>new T.Vector3(x,y,z).applyAxisAngle(q,this.turn).add(c);
    // (it starts low among them: from wherever along that line nobody is standing)
    const free=x=>{const e=at(S.eye(0,x));return Math.min(9,...[...this.v.models.values()].map(o=>Math.hypot(e.x-o.position.x,e.z-o.position.z)));};
    const x0=[0,.12,-.12,.24,-.24,.36,-.36].map(x=>x*this.radius).reduce((b,x)=>free(x)>Math.min(1.6,free(b))+.05?x:b,0);
    return {hard:true,dur:3,fov:S.fov*(this.v.r.camera.aspect<1?1.36:1), // (a phone held upright: wide enough for what is at the back)
      eye:k=>at(S.eye(k,x0)),look:k=>at(S.look(k))};
  }
  async close(){
    if(!this.on)return false;
    if(this.v.skip)this.leave();
    else await this.change(()=>this.leave());
    return true;
  }
  enter(){
    if(this.on||!this.v.b)return false;
    const v=this.v,G=v.b.grid,B=boardOf(G),R=this.radius=Math.hypot(G.w,G.h)/2,U=this.uniforms;
    this.B=B;this.floor=B.low-.55+LIFT; // (domain.js solid: where a shot's camera may stand)
    const root=this.board=new T.Group(),far=new T.Group();
    root.position.set(G.ox+G.w/2,B.low+LIFT,G.oz+G.h/2);root.add(far);
    this.own=[];this.on=true;U.time.value=0;U.fresh.value=1;
    // What there is to see stands where the camera is looking: the shrine square to the field, the void exactly there.
    const yaw=v.camYawT??v.camYaw??0;
    this.turn=far.rotation.y=this.world==='shrine'?Math.round(yaw/(Math.PI/2))*Math.PI/2:yaw;
    U.back.value.setFromMatrix4(new T.Matrix4().makeRotationY(-this.turn));U.mid.value.copy(root.position);
    const add=(geo,mat,parent=root)=>{const m=new T.Mesh(geo,mat);parent.add(m);this.own.push(geo,mat);return m;};
    this.realm=REALMS[this.world]({G,B,R,U,lean:graphicsOf(v.g.settings)==='fast'||isPhone(),kit:this.kit,turn:this.turn,far,near:root,own:this.own,add,camera:v.r.camera,lerp:(a,b,k)=>a+(b-a)*k});
    const points=[];
    for(let i=0;i<this.realm.dust;i++)points.push((Math.random()-.5)*R*4,Math.random()*R*2,(Math.random()-.5)*R*4);
    const dust=new T.BufferGeometry();
    dust.setAttribute('position',new T.Float32BufferAttribute(points,3));
    const sparks=new T.PointsMaterial({color:this.realm.accent,size:.045,transparent:true,opacity:.8});
    this.dust=new T.Points(dust,sparks);root.add(this.dust);this.own.push(dust,sparks);
    v.r.scene.add(root);v.r.away=true;
    v.r.scenery=r=>{r.clouds.visible=r.rain.visible=false;this.realm.light(r);};
    this.shift(LIFT);
    return true;
  }
  step(dt){
    if(!this.on)return;
    const t=this.uniforms.time.value+=dt;
    this.uniforms.fresh.value=Math.max(0,1-t/1.3)**1.5;
    this.realm.step(t,dt);
    this.dust.rotation.y=t*.045;
    this.dust.position.y=Math.sin(t*.7)*.7;
  }
  end(){this.clearCurtain();super.end();}
}

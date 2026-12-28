import { THREE as T } from '../render/renderer.js';
import { playAction } from '../render/models.js';

const V = (x,y,z) => new T.Vector3(x,y,z);
const smooth = T.MathUtils.smoothstep;
const PURPLE = ['k_hollow_purple', 'k_unrestricted_purple'], SEVER = ['k_world_cutting_slash', 'k_sever_space'];
const OVER = { depthTest: false }; // (a light this wide would be cut off in a straight line where it meets the ground)
export const signature = id => PURPLE.includes(id) || SEVER.includes(id);

// Camera-facing plasma, with differently rotating layers of filaments around the core.
const plasma = `
uniform float time;
uniform vec3 tint;
varying vec2 p;
void main(){
  float r=length(p), a=atan(p.y,p.x), t=time;
  float w=sin(7.*a+4.*t+sin(a*13.-t*5.))*.045+sin(a*19.-t*9.)*.018;
  float d=r+w;
  float edge=abs(d-.94);
  float corona=exp(-edge*9.)+exp(-abs(r-.99+w*2.)*55.);
  float stream=pow(max(0.,cos(a*5.+r*9.-t*6.+w*9.)),12.);
  float sparks=pow(max(0.,cos(a*41.+r*3.+t*3.)),18.);
  vec3 c=tint*(.6+corona+stream*.7+sparks*.6)+vec3(.96,.84,1.)*(exp(-r*r*7.)+exp(-edge*65.));
  float opacity=1.-smoothstep(.89,1.09,d)+(.65+stream+sparks)*exp(-abs(r-1.)*2.7);
  gl_FragColor=vec4(c,min(1.,opacity)*(1.-smoothstep(2.,2.6,r)));
  #include <colorspace_fragment>
}`;
export function orb(group, color) {
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{time:{value:0},tint:{value:new T.Color(color)}},
    vertexShader:`varying vec2 p;
    void main(){p=position.xy*5.2;
      vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);
      float r=length(modelMatrix[0].xyz);
      c.xy+=p*r;
      gl_Position=projectionMatrix*c;
      // its depth is that of a ball, not of a card stood in the ground
      vec4 near=projectionMatrix*vec4(c.xy,c.z+min(r*2.6,-c.z*.6),1.);
      gl_Position.z=near.z/near.w*gl_Position.w;}`,fragmentShader:plasma});
  const mesh=new T.Mesh(new T.PlaneGeometry(),mat);
  mesh.frustumCulled=false;
  group.add(mesh);
  return (pos,r,t)=>{
    mesh.visible=r>.001;
    mesh.position.copy(pos);
    mesh.scale.setScalar(r);
    mat.uniforms.time.value=t;
  };
}
export function effect(x,life,build){
  const group=new T.Group(), update=build(group), resources=[];
  group.traverse(o=>{if(o.geometry)resources.push(o.geometry,o.material)});
  return x.add(group,life,update,resources);
}
function pair(group){
  const red=orb(group,0xff0015),blue=orb(group,0x004bff);
  return (center,f,t,k,size)=>{
    const angle=.68+t*.65;
    const delta=V(f.z*Math.cos(angle),Math.sin(angle),-f.x*Math.cos(angle)).multiplyScalar(1.1*(1-k));
    red(center.clone().add(delta),size,t);
    blue(center.clone().sub(delta),size,-t);
  };
}
export function holdTechnique(v,m,id){
  const x=v.vfx, purple=PURPLE.includes(id);
  let elapsed=0;
  return effect(x,.36,g=>{
    const twins=purple && pair(g);
    const blades=[];
    if(!purple)for(let i=0;i<7;i++){
      const blade=new T.Mesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial({color:i%2?0xff163a:0xffedda}));
      g.add(blade); blades.push(blade);
    }
    return (k,dt)=>{
      elapsed+=dt;
      const s=smooth(elapsed,0,.45)*(1-smooth(k,.62,1));
      const yaw=m.userData.yawT??m.rotation.y,f=V(Math.sin(yaw),0,Math.cos(yaw));
      const c=v.chest(m).addScaledVector(f,.68);
      c.y+=.24;
      if(purple)twins(c,f,v.clock,0,.36*s);
      blades.forEach((b,i)=>{
        const a=i*2.4+elapsed*.85;
        b.position.copy(c).add(V(Math.sin(a)*.79,Math.cos(a)*.79,.55*Math.sin(a*2)));
        b.rotation.set(a,.4,a+.55);
        b.scale.set(.015,.42+.3*Math.sin(elapsed*5+i),.014).multiplyScalar(s);
      });
    };
  });
}

// Sample the rendered battlefield on opposite sides of a moving fault.
// Offsets vanish as the opening closes, leaving the grid and models untouched.
function rupture(x,start,end){
  let snapshot;
  const uniforms={frame:{value:null},res:{value:new T.Vector2()},A:{value:new T.Vector3()},B:{value:new T.Vector3()},phase:{value:0}};
  const mat=new T.ShaderMaterial({uniforms,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:'void main(){gl_Position=vec4(position.xy*2.,0.,1.);}',
    fragmentShader:`
    uniform sampler2D frame;
    uniform vec2 res;
    uniform vec3 A,B;
    uniform float phase;
    float hash(vec2 p){return fract(sin(dot(p,vec2(27.13,71.3)))*43758.545);}
    void main(){
      vec2 uv=gl_FragCoord.xy/res;
      vec2 axis=(B.xy-A.xy)*res;
      vec2 dir=normalize(axis+vec2(.001));
      vec2 n=vec2(-dir.y,dir.x);
      vec2 q=(uv-B.xy*.5-.5)*res/res.y;
      float along=dot(q,dir), y=dot(q,n)-along*.25;
      float k=phase, open=smoothstep(.07,.26,k)*(1.-smoothstep(.48,1.,k));
      float reach=1.-smoothstep(smoothstep(0.,.1,k)*1.8,smoothstep(0.,.1,k)*1.8+.03,along+length(axis)*.5/res.y);
      float h=open*.062*(1.-smoothstep(0.,1.6,abs(along)));
      float seam=abs(y)-h;
      vec2 offset=(dir*.037+n*.023)*open*sign(y)*res.y/res;
      vec3 c=texture2D(frame,clamp(uv+offset,.001,.999)).rgb;
      vec2 grid=vec2(along+sign(y)*k*.14,y)*95.;
      float stars=step(.945,hash(floor(grid)))*(1.-smoothstep(.01,.17,length(fract(grid)-.5)));
      vec3 voidColor=vec3(.012,.002,.038)+stars*vec3(.8,.67,1.);
      c=mix(voidColor,c,smoothstep(-.001,.001,seam));
      float edge=abs(seam);
      c+=vec3(1.,.025,.115)*exp(-edge*92.)+vec3(1.)*exp(-edge*580.);
      float fracture=abs(abs(y)-h-abs(sin(along*19.+sin(along*54.)*.32))*.085);
      c+=vec3(1.,.22,.28)*open*exp(-fracture*860.)*step(.68,hash(vec2(floor(along*19.),sign(y))));
      gl_FragColor=vec4(c,reach*(1.-smoothstep(.76,1.,k)));
    }`});
  const plane=new T.Mesh(new T.PlaneGeometry(),mat);
  plane.frustumCulled=false; plane.renderOrder=9999;
  plane.onBeforeRender=(renderer,scene,camera)=>{
    const size=renderer.getDrawingBufferSize(uniforms.res.value);
    if(!snapshot || snapshot.image.width!==size.x || snapshot.image.height!==size.y){
      snapshot?.dispose();
      snapshot=new T.FramebufferTexture(size.x,size.y);
      uniforms.frame.value=snapshot;
    }
    renderer.copyFramebufferToTexture(snapshot);
    uniforms.A.value.copy(start).project(camera);
    uniforms.B.value.copy(end).project(camera);
  };
  x.add(plane,1.13,k=>uniforms.phase.value=k,[mat,plane.geometry,{dispose:()=>snapshot?.dispose()}]);
}
// the merged light let go where it stands: it swells over everything round him and is gone
async function burst(spec,m,ab,origin){
  const v=spec.v,x=v.vfx,R=(ab.aoe||5)+.8,ground=m.position.y,c=origin.clone();
  effect(x,1.25,g=>{
    const core=orb(g,0x6400ff);
    let last=-1;
    return k=>{
      const s=smooth(k,0,.62),r=.8+(R*.62-.8)*s;
      c.y=origin.y+s*.6;
      core(c,r*(1-smooth(k,.84,1)),1+k*2.4);
      if(k-last>.05&&k<.85){
        last=k;
        const a=k*61,edge=V(Math.cos(a),0,Math.sin(a)).multiplyScalar(R*s+.6);
        x.bolt(c,c.clone().add(edge).setY(ground+.2+(k*37%1)*2.4),0xe3aaff,.24,{jag:.5});
        x.burst(m.position.clone().add(edge),10,{col:0x443653,speed:4,g:7,life:.8,size:.16});
      }
    };
  });
  spec.light(origin,0x7213ff,1.5,1.3);
  await v.wait(.55);
  v.shake(.45);
  x.glow(c,R*1.7,0xd469ff,.6,OVER);
  x.ring?.(m.position,.6,R+.6,0xb050ff,.6);
  x.burst(origin,84,{col:0xce89ff,speed:9,g:2,life:.8,size:.1});
  await v.wait(.12);
}
export async function technique(spec,m,ab,id,at){
  const v=spec.v,x=v.vfx,purple=PURPLE.includes(id);
  const f=at.clone().sub(m.position).setY(0);
  if(f.lengthSq()<.01){const yaw=m.userData.yawT??m.rotation.y;f.set(Math.sin(yaw),0,Math.cos(yaw));}
  f.normalize();
  const origin=v.chest(m).addScaledVector(f,.68);
  origin.y+=.24;
  const target=at.clone();target.y+=1;
  playAction(m,v.castAnim(ab),1.3);
  v.sfx('cast',{dtype:ab.dtype},m);
  spec.dusk(.84,2.1);
  if(!purple){
    spec.light(origin,0xff1237,.68,.85);
    for(let i=0;i<10;i++){
      const p=origin.clone().add(V(Math.cos(i*2.4),Math.sin(i*2.4),Math.sin(i)));
      x.bolt(p,origin,0xff2244,.23,{jag:.1});
      await v.wait(.06);
    }
    await v.wait(.18);
    v.sfx('release',{dtype:ab.dtype},m);
    rupture(x,origin,target);
    await v.wait(.1);
    v.shake(.34);
    x.burst(target,54,{col:0xff3456,speed:4,g:4,life:.65,size:.05});
    return;
  }
  effect(x,1.15,g=>{
    const twins=pair(g), merged=orb(g,0x6c00ff);
    return k=>{
      twins(origin,f,v.clock,smooth(k,.06,.56),.39*(1-smooth(k,.47,.58)));
      merged(origin,.79*smooth(k,.48,.83),k*2);
    };
  });
  await v.wait(.59);
  x.glow(origin,4,0xffbaff,.29,OVER);
  spec.light(origin,0x7213ff,1.2,1.1);
  v.shake(.12);
  await v.wait(.56);
  v.sfx('release',{dtype:ab.dtype},m);
  if(!ab.line)return burst(spec,m,ab,origin); // Unrestricted Purple: not thrown, let go of
  const end=origin.clone().addScaledVector(f,ab.line-.68);
  end.y=target.y;
  effect(x,.92,g=>{
    const core=orb(g,0x6400ff);
    let last=-1;
    return k=>{
      const p=origin.clone().lerp(end,k);
      core(p,(.79+.48*k)*(1-smooth(k,.85,1)),2+k*3);
      if(k-last>.045){
        last=k;
        x.glow(p,3,0x5600ff,.44,OVER);
        x.bolt(p,p.clone().add(V(Math.sin(k*75),Math.cos(k*46),Math.sin(k*57)).multiplyScalar(1.7)),0xe3aaff,.21,{jag:.45});
        x.burst(p.clone().setY(at.y),9,{col:0x443653,speed:4,g:7,life:.7,size:.14});
      }
    };
  });
  await v.wait(.92*Math.min(1,origin.distanceTo(target)/origin.distanceTo(end)));
  v.shake(.38);
  x.glow(target,5,0xd469ff,.52,OVER);
  x.burst(target,72,{col:0xce89ff,speed:6,g:3,life:.7,size:.09});
}

import * as T from '../../vendor/three/three.module.min.js';
import { PAT } from '../world/mesher.js';
import { PAINT } from './renderer.js';

// The way into Purgatory (Astra's; #439): the battlefield as it stood is torn up round a portal and drawn through it,
// ground, trees, walls and fighters, and what is seen through the portal is the place itself, which it then becomes.
//
// It starts as the field the fight was on: the same blocks painted the same way (the terrain's own PAINT), under the
// same light and sky, with the land beyond it. The dark comes in from the edges as the portal opens. Everything torn
// up is one mesh a kind (blocks, plants, glass): each vertex knows its piece, and where the pieces are is a small
// texture written each frame, so a wood or a street costs a handful of draw calls.

const gate = new T.Vector3(0, 3.8, -6);
const ramp = T.MathUtils.smoothstep;
const fragmentShader = `
varying vec2 p;
uniform sampler2D world;
uniform vec2 resolution;
uniform float t, radius;
float hash(vec2 a){
  vec3 h=fract(a.xyx*.1031);
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}
float noise(vec2 a){
  vec2 b=floor(a),f=fract(a);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(b),hash(b+vec2(1,0)),f.x),mix(hash(b+vec2(0,1)),hash(b+1.),f.x),f.y);
}
float fire(vec2 a){
  return noise(a)*.52+noise(a*2.14)*.27+noise(a*4.4)*.14+noise(a*9.2)*.07;
}
void main(){
  vec2 q=p/radius;
  float r=length(q);
  if(r>1.65) discard;
  float a=atan(q.y,q.x)+2.5*r-7.*t;
  vec2 d=vec2(cos(a),sin(a));
  float n=fire(d*4.+r*2.+t*4.);
  float f=fire(d*15.+n*4.+r*3.-t*12.);
  float edge=r-.87-.36*(n-.5)-.19*(f-.5);
  float rim=abs(edge);
  float tunnel=smoothstep(.34,.83,r+.2*(n-.5));
  vec2 uv=mix(.5+q*vec2(.47,.75),gl_FragCoord.xy/resolution,smoothstep(.72,.97,t));
  uv+=d*.11*tunnel;
  vec3 sky=sRGBTransferEOTF(texture2D(world,uv)).rgb; // (kept as the screen would show it)
  float streak=pow(f,4.)*5.;
  vec3 col=mix(sky,vec3(.065,.002,.009)+vec3(1.,.084,.008)*streak,tunnel);
  float heat=exp(-rim*8.)*(.6+f)+.28*exp(-rim*3.);
  col+=vec3(1.9,.23,.008)*heat*heat+vec3(1.,.85,.39)*exp(-rim*47.)*2.;
  float alpha=1.-smoothstep(.0,.13+f*.42,edge);
  gl_FragColor=vec4(col,alpha);
  #include <colorspace_fragment>
}`;

// ------------------------------------------------------------------------------------------ what is torn up
const LANE = 128;                       // pieces to a row of the pose texture, four texels each
const DARK = new T.Color(0x210e21);
const VS = `
attribute vec3 acol; attribute vec2 lit; attribute float apat;
varying vec3 vCol, vN, vT, vW, vP; varying vec2 vLit; varying float vPat, vK, vDepth;
#ifdef TORN
attribute float piece; uniform highp sampler2D uPose; uniform vec3 uOrigin;
#else
uniform mat4 uBack;
#endif
void main(){
  vCol=pow(acol,vec3(2.2)); vLit=lit; vN=normal; vPat=apat;
  #ifdef TORN
  int i=int(piece+.5); ivec2 at=ivec2((i%${LANE})*4,i/${LANE});
  vec4 a=texelFetch(uPose,at,0), b=texelFetch(uPose,at+ivec2(1,0),0), c=texelFetch(uPose,at+ivec2(2,0),0), h=vec4(position,1.);
  vK=texelFetch(uPose,at+ivec2(3,0),0).x;
  vP=vec3(dot(a,h),dot(b,h),dot(c,h));
  vT=vec3(dot(a.xyz,normal),dot(b.xyz,normal),dot(c.xyz,normal));
  vW=position+uOrigin;
  #else
  vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vW=(uBack*w).xyz; vT=mat3(modelMatrix)*normal; vK=0.;
  #endif
  vec4 mv=viewMatrix*vec4(vP,1.); vDepth=-mv.z;
  gl_Position=projectionMatrix*mv;
}`;
const FS = `
uniform vec3 uSunDir,uSunCol,uAmb,uTorch,uFogCol,uPlayerCol,uSun,uGate,uDark; uniform vec4 uPlayer,uCutBox;
uniform float uFogNear,uFogFar,uOpacity,uCutY,uHell,uVoid,uFire,uSwing,uClear,uFloor;
varying vec3 vCol, vN, vT, vW, vP; varying vec2 vLit; varying float vPat, vK, vDepth;
${PAINT}
void main(){
  // indoors, what the fight's own view leaves out over head height stays left out
  if(vW.y>uCutY && vW.x>uCutBox.x && vW.x<uCutBox.z && vW.z>uCutBox.y && vW.z<uCutBox.w) discard;
  #ifndef CROSS
  if(vK<.02 && !gl_FrontFacing) discard; // (a wall seen from behind: still standing, there is no back to it)
  #endif
  // what stands between the eye and the portal is seen through, until it is torn up itself
  if(vK<.16 && vW.y>uFloor+.3){
    vec3 to=uGate-cameraPosition, o=vP-cameraPosition; float L=length(to); to/=L; float s=dot(o,to);
    if(s<L-1.2){
      float off=length(o-to*max(s,0.)), wide=mix(2.6,uClear,clamp(s/(L-3.),0.,1.));
      if(off<wide*.82 || off<wide && mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<1.) discard;
    }
  }
  float s=vLit.x, b=vLit.y, s2=s*s, alpha=uOpacity;
  vec3 n=normalize(vN), t=normalize(vT+vec3(0.,1e-5,0.)); if(vK>.02 && !gl_FrontFacing) t=-t;
  vec3 light=uAmb*(.28+.72*s2)*(.82+.18*t.y)+uSunCol*max(dot(t,uSun),0.)*s2*s+uTorch*b*b*1.25;
  if(uPlayer.w>0.) light+=uPlayerCol*pow(max(0.,1.-distance(vW,uPlayer.xyz)/uPlayer.w),1.5);
  // the light of the other side, over the light there was
  vec3 hell=mix(vec3(1.,.133,.033),vec3(.565,.737,1.),t.y*.5+.5)*.525+vec3(1.,.738,.485)*max(dot(t,vec3(-.594,.763,.254)),0.)*(2.-1.7*uSwing)*.318;
  vec3 g=uGate+vec3(0.,0.,3.)-vP; float d2=dot(g,g), w=max(0.,1.-d2*d2/810000.);
  light=mix(light,hell*(.72+.28*s),uHell)+vec3(1.,.133,.017)*uFire*.318*max(dot(t,g)/sqrt(d2),0.)*w*w/max(d2,.1);
  vec3 c=paint(vCol,n,vW,alpha)*light;
  c=mix(c,uFogCol,smoothstep(uFogNear,uFogFar,vDepth)*(1.-uHell));
  gl_FragColor=vec4(c,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.278,.086,.145),(1.-exp(-vDepth*vDepth*.002025))*uHell);
  #ifndef TORN
  gl_FragColor.rgb=mix(gl_FragColor.rgb,uDark,smoothstep(uVoid*.45,uVoid,length(vP.xz)));
  #endif
}`;

const partOf = (r, mesh) => (mesh.material && mesh.material === r.matTrans ? 'trans' : mesh.material && mesh.material === r.matCross ? 'cross' : 'opaque');

// Reassemble exposed chunk faces around local pivots. Keep crowns on the nearest
// trunk, even across a chunk boundary. Never detach anything from the real map.
// (A generator: it can be worked a few milliseconds at a time while the spell is still being cast.)
export function* tearField(r, center, {big = false} = {}) {
  const origin = new T.Vector3(Math.floor(center.x),Math.floor(center.y),Math.floor(center.z));
  const cx = center.x-origin.x, cy = center.y-origin.y, cz = center.z-origin.z;
  const cut = r.cut, meshes = [], far = [], trunks = new Map(), solid = new Set();
  const F = {mesh:[], i:[], x:[], y:[], z:[], pat:[]}; // the faces near enough, side by side
  r.terrain.updateWorldMatrix(true,true);
  r.terrain.traverseVisible(mesh => { if (mesh.isMesh && mesh.geometry.attributes.apat) meshes.push(mesh); });
  const off = new T.Vector3(), box = new T.Box3(), zero = new T.Vector3(cx,cy,cz);
  let work = 0, sky = 0, floor = 0; // (how much of the sky the ground round the middle has)
  for (const [m,mesh] of meshes.entries()) {
    const g = mesh.geometry, {position,normal,lit,apat} = g.attributes, part = partOf(r,mesh);
    off.setFromMatrixPosition(mesh.matrixWorld).sub(origin);
    if (g.boundingBox && box.copy(g.boundingBox).translate(off).distanceToPoint(zero) > 21) { far.push({mesh,part}); continue; }
    const P = position.array, keep = [];
    for (let i=0; i<position.count; i+=4) {
      if (++work%3000===0) yield;
      const k = i*3;
      const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i);
      const x = (P[k]+P[k+3]+P[k+6]+P[k+9])/4+off.x, y = (P[k+1]+P[k+4]+P[k+7]+P[k+10])/4+off.y, z = (P[k+2]+P[k+5]+P[k+8]+P[k+11])/4+off.z;
      const X = Math.floor(x-nx*.02), Y = Math.floor(y-ny*.02), Z = Math.floor(z-nz*.02);
      if (cut && y+origin.y>cut.y+.02 && x+origin.x>cut.x0 && x+origin.x<cut.x1 && z+origin.z>cut.z0 && z+origin.z<cut.z1) continue;
      if ((x-cx)**2+(y-cy)**2+(z-cz)**2 > 400 || y-cy < -3) { keep.push(i); continue; }
      const pat = Math.floor(apat.getX(i)/2);
      if (pat===PAT.LOG) trunks.set((X+512)*1024+Z+512,[X,Z]);
      if (part==='opaque' && Y>=cy) solid.add(((X+64)*128+Z+64)*128+Y+64);
      if (lit && ny>.9 && Y<cy && (x-cx)**2+(z-cz)**2<49) { sky += lit.getX(i); floor++; }
      F.mesh.push(m); F.i.push(i); F.x.push(X); F.y.push(Y); F.z.push(Z); F.pat.push(pat);
    }
    if (keep.length) far.push({mesh,part,keep});
  }
  const stems = [...trunks.values()], pieces = new Map(), out = {};
  const color = [.343,.251,.209]; // (bare soil, in the terrain's own colours)
  for (let f=0; f<F.i.length; f++) {
    if (++work%1500===0) yield;
    const mesh = meshes[F.mesh[f]], i = F.i[f], x = F.x[f], y = F.y[f], z = F.z[f], pat = F.pat[f], part = partOf(r,mesh);
    const ground = y<cy, q = big ? 2 : 1;
    let type = ground ? 'ground' : 'prop';
    let key = ground ? 's'+Math.floor((x-cx)/3)+','+Math.floor((z-cz)/3) : Math.floor(x/q)+','+Math.floor(y/q)+','+Math.floor(z/q);
    if (pat===PAT.LEAF || pat===PAT.LOG) {
      let best=22;
      for (const [a,b] of stems) {
        const dist=(a-x)**2+(b-z)**2;
        if (dist<best) {best=dist; key='t'+a+','+b; type='tree';}
        if (!best) break;
      }
    }
    let piece = pieces.get(key);
    if (!piece) pieces.set(key,piece={id:pieces.size,type,min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]});
    const o = out[part] ||= {position:[],normal:[],acol:[],lit:[],apat:[],piece:[],index:[]};
    const g = mesh.geometry, {position,normal,acol,lit,apat} = g.attributes, base = o.piece.length;
    off.setFromMatrixPosition(mesh.matrixWorld).sub(origin);
    for (let j=i;j<i+4;j++) {
      const v = [position.getX(j)+off.x,position.getY(j)+off.y,position.getZ(j)+off.z];
      for (let a=0;a<3;a++) { piece.min[a]=Math.min(piece.min[a],v[a]); piece.max[a]=Math.max(piece.max[a],v[a]); }
      o.position.push(...v); o.normal.push(normal.getX(j),normal.getY(j),normal.getZ(j));
      o.acol.push(acol.getX(j),acol.getY(j),acol.getZ(j));
      o.lit.push(lit ? lit.getX(j) : 1, lit ? lit.getY(j) : 0); o.apat.push(apat.getX(j)); o.piece.push(piece.id);
    }
    for (let j=i*1.5;j<i*1.5+6;j++) o.index.push(base+g.index.getX(j)-i);
    // Chunk meshing omits buried faces. Give exposed ground depth when
    // neighboring slabs separate, without smoothing their top normals.
    if (ground && part==='opaque' && lit && normal.getY(i)===1) {
      for (let side=0; side<4; side++) {
        const j = o.piece.length, e = base+side, h = base+(side+1)%4, dx = o.position[h*3]-o.position[e*3], dz = o.position[h*3+2]-o.position[e*3+2], len = Math.hypot(dx,dz)||1;
        for (const [row,at] of [e,h,h,e].entries()) {
          o.position.push(o.position[at*3],o.position[at*3+1]-(row<2?0:.72),o.position[at*3+2]);
          o.normal.push(-dz/len,0,dx/len); o.acol.push(...color); o.lit.push(o.lit[at*2]*.8,o.lit[at*2+1]*.8); o.apat.push(PAT.SOIL*2); o.piece.push(piece.id);
        }
        o.index.push(j,j+1,j+2,j,j+2,j+3);
      }
      piece.min[1]=Math.min(piece.min[1],o.position[base*3+1]-.72);
    }
  }
  return {center:center.clone(),origin,parts:out,far,solid,under:floor>0 && sky/floor<.2,
    pieces:[...pieces.values()].map(({type,min,max})=>({type,pivot:new T.Vector3((min[0]+max[0])/2,(min[1]+max[1])/2,(min[2]+max[2])/2)}))};
}

// ------------------------------------------------------------------------------------------ where it is seen from
// The eye's way, by time (0..1): round the portal, up, and through it.
function eyeAt(t, out) {
  const rush=ramp(t,.64,1), swing=ramp(t,0,.78);
  const a=(.27-.88*swing)*(1-rush), dist=(16+2*Math.sin(t*4))*(1-rush)+.42*rush;
  return out.set(Math.sin(a)*dist,3+6*Math.sin(swing*Math.PI)+.8*swing,gate.z+Math.cos(a)*dist);
}
// Which way round the field is seen from, in radians: the way with the least standing between the eye and the portal and
// the fighters while they still stand (a wall, a wood). 0 when nothing is in the way of it.
export function clearest(solid, center, origin) {
  if (!solid.size) return 0;
  const eye = new T.Vector3(), at = new T.Vector3(), up = new T.Vector3(0,1,0);
  const fx = center.x-origin.x, fy = center.y-origin.y, fz = center.z-origin.z;
  const marks = [gate, new T.Vector3(-2.4,4.4,gate.z), new T.Vector3(2.4,4.4,gate.z), new T.Vector3(0,1.2,0), new T.Vector3(-2,1.2,-1), new T.Vector3(2,1.2,1)];
  let best = 0, least = Infinity;
  for (let n=0;n<16;n++) {
    const yaw = (n%2?1:-1)*Math.ceil(n/2)*Math.PI/8; // (nearest to straight on first)
    let cost = n*.12;
    for (const t of [0,.06,.12,.18,.24,.3]) {
      eyeAt(t,eye);
      for (const [m,mark] of marks.entries()) {
        const L = eye.distanceTo(mark), steps = Math.ceil(L/.45);
        for (let s=0;s<steps-1;s++) {
          at.lerpVectors(eye,mark,s/steps).applyAxisAngle(up,-yaw);
          if (!solid.has(((Math.floor(at.x+fx)+64)*128+Math.floor(at.z+fz)+64)*128+Math.floor(at.y+fy)+64)) continue;
          cost += (m<3?1:.6)*(s*.45<3?2:1); break;
        }
      }
    }
    if (cost<least-1e-6) {least=cost; best=yaw;}
  }
  return best;
}

export function createPull(r, models, center, {fast = false, field = null, others = [], crowd = []} = {}) {
  if (!field) { const job=tearField(r,center,{big:fast}); let step; do step=job.next(); while(!step.done); field=step.value; }
  center=field.center;
  const scene=new T.Scene(), cam=new T.PerspectiveCamera(55,1,.035,1600);
  const owned=[], own=o=>{owned.push(o);return o;};
  // (the place through the portal is drawn as the screen itself would show it, tone and all: told it is a headset's, three.js
  // uses the very shaders the fight is about to be drawn with, so nothing changes colour, or stalls, when the portal is gone)
  const target=own(new T.WebGLRenderTarget(1,1,{internalFormat:'RGBA8'})), resolution=new T.Vector2();
  target.isXRRenderTarget=true; target.texture.colorSpace=T.SRGBColorSpace;
  const uniforms={world:{value:target.texture}, resolution:{value:resolution}, t:{value:0}, radius:{value:1}};
  const breach=new T.Mesh(own(new T.PlaneGeometry(32,32)),own(new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,fragmentShader,
    vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
  })));
  breach.position.copy(gate);
  breach.renderOrder=1;
  const light=new T.PointLight(0xff6723,0,30);
  light.position.copy(gate); light.position.z+=3;
  scene.background=DARK.clone();
  const yaw=clearest(field.solid,center,field.origin), turnTo=new T.Matrix4().makeRotationY(yaw);
  // the light there was (copied: the fight's light is Purgatory's from here on)
  const was={sun:r.sun?.color.clone()||new T.Color(1,1,1), si:r.sun?.intensity??2, dir:(r.sun?.position.clone()||new T.Vector3(-7,9,3)).normalize().applyMatrix4(turnTo),
    sky:r.hemi?.color.clone()||new T.Color(0xc6dfff), ground:r.hemi?.groundColor.clone()||new T.Color(0xff6633), hi:r.hemi?.intensity??1.65,
    fog:r.scene?.fog?.color?.clone()||new T.Color(0x8899aa), near:r.scene?.fog?.near??50, far:r.scene?.fog?.far??160};
  const to={sun:new T.Color(0xffdfb9), dir:new T.Vector3(-7,9,3).normalize(), sky:new T.Color(0xc6dfff), ground:new T.Color(0xff6633), fog:new T.Color(0x471625)};
  // (one lamp, one sun, one sky, a plain fog, as in the fight's own scene: the fighters' shaders are used as they are)
  scene.fog=new T.Fog(was.fog,was.near,was.far);
  const sun=new T.DirectionalLight(was.sun,was.si), hemi=new T.HemisphereLight(was.sky,was.ground,was.hi);
  scene.add(breach,light,sun,hemi);
  const objects=[];
  let seed=87;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  function add(mesh,type,id=-1) {
    const start=mesh.position.clone(), fighter=type==='fighter';
    const delay=fighter ? .23+rand()*.17 : type==='tree' ? .12+rand()*.1 :
      type==='ground' || type==='watcher' ? .23+rand()*.22 : .06+rand()*.22;
    objects.push({mesh,id,shown:null,start,delay,fighter,type,spin:(rand()-.5)*(fighter?2:5),height:1+rand()*3});
    if (id<0) scene.add(mesh);
  }

  // the field
  const U=r.U||{}, val=(k,d)=>({value:U[k] ? (U[k].value?.clone?.()??U[k].value) : d});
  const shared={uSunDir:val('uSunDir',new T.Vector3(0,1,0)),uSunCol:val('uSunCol',new T.Color(1,1,1)),uAmb:val('uAmb',new T.Color(.5,.5,.5)),uTorch:val('uTorch',new T.Color(1,.7,.4)),
    uFogCol:val('uFogCol',new T.Color(.6,.7,.8)),uFogNear:val('uFogNear',50),uFogFar:val('uFogFar',160),uPlayer:val('uPlayer',new T.Vector4()),uPlayerCol:val('uPlayerCol',new T.Color()),
    uCutBox:val('uCutBox',new T.Vector4()),uCutY:val('uCutY',9999),uSun:{value:null},uGate:{value:gate},uDark:{value:new T.Vector3(.129,.055,.129)},uFloor:{value:center.y},
    uHell:{value:0},uVoid:{value:1e4},uFire:{value:0},uSwing:{value:0},uClear:{value:0}};
  shared.uSun.value=shared.uSunDir.value.clone().applyMatrix4(turnTo);
  const count=field.pieces.length, rows=Math.max(1,Math.ceil(count/LANE)), poses=new Float32Array(rows*LANE*16);
  const pose=own(new T.DataTexture(poses,LANE*4,rows,T.RGBAFormat,T.FloatType));
  const material=(part,torn)=>own(new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,side:T.DoubleSide,transparent:part==='trans',
    defines:{...(torn?{TORN:1}:{}),...(part==='cross'?{CROSS:1}:{})},
    uniforms:{...shared,uOpacity:{value:part==='trans'?.72:1},...(torn?{uPose:{value:pose},uOrigin:{value:field.origin}}:{uBack:{value:back}})}}));
  // choreography = turned about the middle of the field; back undoes it
  const place=turnTo.clone().multiply(new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z)), back=place.clone().invert();
  for (const [part,o] of Object.entries(field.parts)) {
    const geo=own(new T.BufferGeometry());
    for (const [k,n] of [['position',3],['normal',3],['acol',3],['lit',2],['apat',1],['piece',1]]) geo.setAttribute(k,new T.Float32BufferAttribute(o[k],n));
    geo.setIndex(o.index);
    const mesh=new T.Mesh(geo,material(part,true));
    mesh.frustumCulled=false; mesh.name='torn-'+part; scene.add(mesh);
  }
  const fromMid=new T.Vector3().subVectors(field.origin,center);
  for (const [id,{type,pivot}] of field.pieces.entries()) {
    const proxy=new T.Object3D();
    proxy.position.copy(pivot).add(fromMid).applyMatrix4(turnTo);
    add(proxy,type,id);
  }
  // the land beyond what is torn up, as it lies, till the dark has it
  const beyond=new T.Object3D(), farOf={};
  scene.add(beyond);
  for (const {mesh,part,keep} of field.far) {
    let g=mesh.geometry;
    if (keep) { // (the same vertices, the faces that stay)
      const index=new Uint32Array(keep.length*6);
      keep.forEach((i,n)=>{for(let j=0;j<6;j++) index[n*6+j]=mesh.geometry.index.getX(i*1.5+j);});
      g=new T.BufferGeometry(); for (const k in mesh.geometry.attributes) g.setAttribute(k,mesh.geometry.attributes[k]);
      g.setIndex(new T.BufferAttribute(index,1));
      own({dispose(){for (const k in g.attributes) g.deleteAttribute(k); g.dispose();}}); // (the vertices are the map's: only let go of)
    }
    const m=new T.Mesh(g,farOf[part] ||= material(part,false));
    m.matrixAutoUpdate=false; m.matrix.multiplyMatrices(place,mesh.matrixWorld); m.frustumCulled=!keep; beyond.add(m);
  }
  // and the sky over it (none under a roof: past the walls it is dark from the first; and dark below the edge of the land)
  const over=[];
  if (r.sky?.material && !field.under) {
    const mat=own(r.sky.material.clone());
    mat.uniforms.uGone={value:0}; mat.uniforms.uDark=shared.uDark;
    mat.fragmentShader=mat.fragmentShader.replace('void main(){','uniform float uGone; uniform vec3 uDark;\nvoid main(){').replace('#include <colorspace_fragment>','#include <colorspace_fragment>\n  gl_FragColor.rgb=mix(gl_FragColor.rgb,uDark,max(uGone,smoothstep(-.06,-.14,d.y)));');
    const dome=new T.Mesh(r.sky.geometry,mat); dome.rotation.y=yaw; dome.renderOrder=-10; dome.frustumCulled=false; scene.add(dome);
    over.push(k=>{dome.visible=k<1; dome.position.copy(cam.position); mat.uniforms.uGone.value=k;});
  }
  if (!fast && !field.under && r.clouds?.visible) {
    const mat=own(r.clouds.material.clone()), c=own(new T.InstancedMesh(r.clouds.geometry,mat,r.clouds.count)), full=mat.opacity;
    mat.fog=false; c.instanceMatrix.array.set(r.clouds.instanceMatrix.array.subarray(0,r.clouds.count*16));
    c.matrixAutoUpdate=false; c.matrix.copy(place); c.frustumCulled=false; c.renderOrder=-9; scene.add(c);
    over.push(k=>{c.visible=k<1; mat.opacity=full*(1-k);});
  }

  // the fighters, and (as many as a phone or a computer can well draw) those looking on, who go with the ground they stand on
  let room=fast ? 40 : 240;
  for(const root of [...models.values(),...others]) {
    const fights=!others.includes(root);
    if (root.visible===false || !fights && room<=0) continue;
    root.updateWorldMatrix(true,true);
    const copy=new T.Group(), body=new T.Group();
    const origin=new T.Vector3().setFromMatrixPosition(root.matrixWorld);
    copy.position.copy(origin).applyMatrix4(place);
    body.rotation.y=yaw; copy.add(body);
    const local=new T.Matrix4().makeTranslation(-origin.x,-origin.y,-origin.z);
    root.traverseVisible(part=>{
      if(!part.isMesh || part.isInstancedMesh || part===root.userData.shadow) return;
      const m=new T.Mesh(part.geometry,part.material);
      m.matrix.multiplyMatrices(local,part.matrixWorld);
      m.matrixAutoUpdate=false; m.renderOrder=part.renderOrder;
      body.add(m);
    });
    if (!fights) room-=body.children.length;
    add(copy,fights?'fighter':'watcher');
  }
  // the people in the stands of an arena, drawn many at a time (render/stands.js): each goes on their own
  const seats=[];
  for (const im of crowd) {
    const n=im.count, c=own(new T.InstancedMesh(im.geometry,im.material,n));
    if (im.instanceColor) c.instanceColor=new T.InstancedBufferAttribute(im.instanceColor.array.slice(0,n*3),3);
    c.frustumCulled=false; scene.add(c); seats.push(c);
    for (let i=0;i<n;i++) {
      const proxy=new T.Object3D(), base=new T.Matrix4(); im.getMatrixAt(i,base); base.premultiply(place);
      proxy.position.setFromMatrixPosition(base); base.premultiply(new T.Matrix4().makeTranslation(-proxy.position.x,-proxy.position.y,-proxy.position.z));
      add(proxy,'watcher',i); objects.at(-1).seat={mesh:c,base};
    }
  }
  const sparks=new T.InstancedMesh(own(new T.BoxGeometry()),own(new T.MeshBasicMaterial()),fast?360:850);
  own(sparks);
  sparks.frustumCulled=false;
  scene.add(sparks);
  const dust=Array.from({length:sparks.count},(_,i)=>{
    sparks.setColorAt(i,new T.Color([0xff5011,0xffcf61,0xff8322,0x381f19][i%4]));
    return [rand(),rand()*6.28,rand()*13+2,rand()*18,rand()*.9+.6];
  });
  const dummy=new T.Object3D(), M=new T.Matrix4();
  // where a piece is, into the texture: its own turn and place, after the field's
  function lay(o,k,show) {
    if (o.seat) {
      if (!show && o.shown===false) return;
      o.shown=show; o.mesh.updateMatrix();
      o.seat.mesh.setMatrixAt(o.id,show?M.multiplyMatrices(o.mesh.matrix,o.seat.base):M.makeScale(0,0,0)); o.seat.mesh.instanceMatrix.needsUpdate=true;
      return;
    }
    const p=o.id*16;
    if (!show) { if (o.shown!==false) { poses.fill(0,p,p+12); poses[p+12]=1; o.shown=false; } return; }
    o.shown=true;
    const {pivot}=field.pieces[o.id];
    o.mesh.updateMatrix(); M.multiplyMatrices(o.mesh.matrix,turnTo).multiply(tmp.makeTranslation(-pivot.x,-pivot.y,-pivot.z));
    const e=M.elements;
    for (let row=0;row<3;row++) for (let c=0;c<4;c++) poses[p+row*4+c]=e[c*4+row];
    poses[p+12]=k;
  }
  const tmp=new T.Matrix4();
  function update(t) {
    const rush=ramp(t,.64,1), swing=ramp(t,0,.78), hell=ramp(t,.02,.34);
    eyeAt(t,cam.position);
    cam.lookAt(0,2.3+1.5*swing,gate.z+3*(1-swing));
    cam.rotateZ(.24*Math.sin(swing*6.28)+.52*Math.sin(rush*3.14));
    cam.fov=54+21*rush;
    cam.updateProjectionMatrix();
    uniforms.t.value=t;
    const radius=uniforms.radius.value=.1+2.5*ramp(t,0,.21)+2*ramp(t,.24,.43)+2.4*ramp(t,.48,.69)+2.6*rush;
    light.intensity=(320+70*Math.sin(t*80))*ramp(t,0,.24);
    // the day goes out as the portal opens: from the far edges in, and off everything that is torn up
    sun.color.lerpColors(was.sun,to.sun,hell); sun.intensity=was.si+(2-1.7*swing-was.si)*hell; sun.position.lerpVectors(was.dir,to.dir,hell).multiplyScalar(60);
    hemi.color.lerpColors(was.sky,to.sky,hell); hemi.groundColor.lerpColors(was.ground,to.ground,hell); hemi.intensity=was.hi+(1.65-was.hi)*hell;
    scene.fog.color.lerpColors(was.fog,to.fog,hell); scene.fog.near=was.near+(3-was.near)*hell; scene.fog.far=was.far+(36-was.far)*hell;
    shared.uHell.value=hell; shared.uFire.value=light.intensity; shared.uSwing.value=swing; shared.uClear.value=(radius+1.4)*ramp(t,.01,.1);
    shared.uVoid.value=26+240*(1-ramp(t,0,.3))**2; beyond.visible=t<.36;
    for (const f of over) f(ramp(t,.03,.33));
    for(const o of objects) {
      const {mesh,start,delay,spin,height,fighter,type,id}=o;
      const k=ramp(t,delay,delay+(fighter ? .51 : .44));
      if (k>=1) { if (id<0) mesh.visible=false; else lay(o,1,false); continue; }
      const ground=type==="ground", tree=type==="tree";
      if (!k) mesh.position.copy(start), mesh.rotation.set(0,0,0), mesh.scale.setScalar(1);
      else {
        const lift=Math.sin(k*Math.PI), turn=k*(fighter?1.65:1.1);
        const x=start.x*(1-k), z=(start.z-gate.z)*(1-k);
        mesh.position.set(x*Math.cos(turn)+lift*(tree?Math.sign(start.x)*4:ground?0:-2), start.y*(1-k)+gate.y*k+(ground?-2.5:height)*lift,
          gate.z+z+lift*(fighter?2+start.x*.24:-2));
        mesh.rotation.set(spin*k,k*2,spin*k-lift*.62);
        mesh.scale.setScalar(fighter?1-ramp(k,.5,1):1-k);
      }
      const close=!fighter && k>0 && mesh.position.distanceToSquared(cam.position)<(tree?10:2);
      if (id<0) mesh.visible=!close; else if (k || o.shown!==true) lay(o,k,!close);
    }
    pose.needsUpdate=true;
    dust.forEach(([phase,angle,rad,z,speed],i)=>{
      const k=(phase+t*speed*1.6)%1, a=angle+3*k*k;
      const size=(i%4===3 ? .16 : .034)*Math.sin(Math.PI*k)*ramp(t,0,.2)*(1-rush);
      dummy.position.set(Math.sin(a)*rad*(1-k),gate.y+Math.cos(a)*rad*(1-k),gate.z+z*(1-k));
      dummy.rotation.set(k*4,a,-a);
      dummy.scale.set(size,size,size*(i%4===3?1:7));
      dummy.updateMatrix(); sparks.setMatrixAt(i,dummy.matrix);
    });
    sparks.instanceMatrix.needsUpdate=true;
  }
  return {
    time:0, yaw, scene, pieces:objects,
    render(gl,world,camera) {
      gl.getDrawingBufferSize(resolution);
      cam.aspect=resolution.x/resolution.y;
      update(this.time);
      // (a phone draws the far side at half size while the portal is small)
      const half=fast && this.time<.6 ? 2 : 1;
      target.setSize(Math.ceil(resolution.x/half),Math.ceil(resolution.y/half));
      const previous=gl.getRenderTarget();
      try { gl.setRenderTarget(target); gl.render(world,camera); }
      finally { gl.setRenderTarget(previous); }
      gl.render(scene,cam);
    },
    dispose(){for(const resource of owned) resource.dispose();}
  };
}

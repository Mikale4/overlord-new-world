// The two sorcerers' domains as places (js/game/jujutsuDomain.js hangs them above the world and moves the fight there).
// Each is built round the field: a sky that goes with the camera, what stands about, and the field's own floor. Drawn from
// the owner's pictures: Sukuna's shrine (#460, malevolentShrine.js) and Gojo's Unlimited Void (#461).
//   REALMS[world](C) -> { step(t, dt), light(r), shot }   C = { G, B, R, lean, kit, turn, U, far, near, own, add, over }
//     far   a group turned so that its own -z is the way the camera looks when the domain opens
//     near  the field's own axes, its middle at the origin; y 0 is the lowest ground
import * as THREE from '../../vendor/three/three.module.min.js';
import { VX } from './vox.js';
import { SHRINE, shrineModel, skullGeo } from './malevolentShrine.js';

const T = THREE, H = VX.hash3;
// Noise out of a picture of it (256 x 256 random values, four to a point): one look-up where working it out would take a
// phone dozens of steps, many times over for every point of the sky.
let map = null;
export function noiseMap() {
  if (map) return map;
  const N = 256, a = new Uint8Array(N * N * 4); for (let i = 0; i < a.length; i++) a[i] = H(i % 1021, Math.floor(i / 1021), 77) * 256;
  map = new T.DataTexture(a, N, N); map.wrapS = map.wrapT = T.RepeatWrapping; map.magFilter = map.minFilter = T.LinearFilter; map.needsUpdate = true;
  return map;
}
export const NOISE = `
uniform sampler2D grain;
float hash(vec2 v){return fract(sin(dot(v,vec2(41.31,289.17)))*43758.54);}
vec4 dice(vec2 cell){return texture2D(grain,(cell+.5)/256.);}      // four numbers for a square of the grid
vec2 hash2(vec2 cell){return dice(cell).gb;}
float noise(vec2 v){vec2 i=floor(v),f=v-i;return texture2D(grain,(i+f*f*(3.-2.*f)+.5)/256.).r;}
#ifdef LEAN
float cloud(vec2 a){return .64*noise(a)+.36*noise(a*2.3);}
#else
float cloud(vec2 a){return .55*noise(a)+.27*noise(a*2.1)+.13*noise(a*4.3)+.05*noise(a*9.);}
#endif
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
`;
// Ink: white splashes with round black drops at their edges (1 white, 0 none); most: how much of it there is, 0..1
export const SPLASH = `
float splash(vec2 q,float most){
  float f=cloud(q*1.35+3.7)*.66+noise(q*4.1)*.22+noise(q*11.+5.)*.12, edge=.80-most*.62, d=f-edge;
  if(abs(d)>.15)return step(0.,d);
  float on=step(0.,d+(noise(q*31.)-.5)*.05), s=6.5;
#ifdef LEAN
  const int SIZES=1;
#else
  const int SIZES=2;
#endif
  for(int k=0;k<SIZES;k++){
    vec2 g=q*s,c=floor(g);
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec2 n=c+vec2(i,j),h=dice(n+float(k)*17.).gb; float rr=.46*max(0.,h.x-.42)*(1.-abs(d)*5.2);
      if(length(g-n-.2-h*.6)<rr)on=1.-step(0.,d+(h.y-.5)*.05);
    }
    s*=2.9;
  }
  return on;
}
`;
const FLAT = 'varying vec3 vp;varying vec3 vd;void main(){vp=position;vd=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}';
// a surface: where on it (vp), and the way it is looked at, both in the domain's own turn (vd)
const SEEN = 'uniform mat3 back;uniform vec3 mid;varying vec3 vp;varying vec3 vd;void main(){\n#ifdef USE_INSTANCING\n#define AT modelMatrix*instanceMatrix\n#else\n#define AT modelMatrix\n#endif\nvec4 w=AT*vec4(position,1.);vp=back*(w.xyz-mid);vd=back*(w.xyz-cameraPosition);gl_Position=projectionMatrix*viewMatrix*w;}';
const shader = (C, vert, frag, o = {}) => new T.ShaderMaterial({ uniforms: C.U, vertexShader: vert, fragmentShader: `${C.lean ? '#define LEAN\n' : ''}uniform float time;uniform float fresh;varying vec3 vp;varying vec3 vd;\n${NOISE}${frag}`, ...o });
const dome = (C, frag) => { const m = C.add(new T.SphereGeometry(120, 48, 32), shader(C, FLAT, frag, { side: T.BackSide, depthWrite: false }), C.far); m.renderOrder = 50; /* (last of what is solid, so that only what is seen of it is worked out) */ m.frustumCulled = false; m.onBeforeRender = (r, s, cam) => { m.position.copy(C.far.worldToLocal(cam.getWorldPosition(m.position))); m.updateMatrixWorld(); m.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, m.matrixWorld); }; return m; };
const many = (C, geo, mat, L, put, parent = C.far) => { const m = new T.InstancedMesh(geo, mat, L.length), o = new T.Object3D(); o.rotation.order = 'YXZ'; L.forEach((v, i) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); put(o, v, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; parent.add(m); return m; };
const lit = () => VX.litMat();
let n0 = 0; const r = () => H(n0++, 57, 11);
// half the field, along the domain's own axes
const halves = (C) => (Math.abs(Math.sin(C.turn)) > 0.7 ? [C.G.h / 2, C.G.w / 2] : [C.G.w / 2, C.G.h / 2]);

// the field's walkable tops as one surface, and the columns under them
function field(C, top, side, hedge, deep = () => 1.5) {
  const { G, B } = C, v = [], sides = [];
  for (const c of B.cells) { const x = c.x - G.w / 2, z = c.z - G.h / 2, y = c.y - B.low; v.push(x, y, z, x, y, z + 1, x + 1, y, z, x + 1, y, z, x, y, z + 1, x + 1, y, z + 1); sides.push([x + 0.5, y, z + 0.5]); }
  for (const h of B.hedges) { const x = h.x - G.w / 2, z = h.z - G.h / 2, y = h.y - B.low; v.push(x, y, z, x, y, z + 1, x + 1, y, z, x + 1, y, z, x, y, z + 1, x + 1, y, z + 1); sides.push([x + 0.5, y, z + 0.5]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); C.add(g, top, C.near).frustumCulled = false;
  const box = new T.BoxGeometry(); C.own.push(box, side); many(C, box, side, sides, (o, [x, y, z]) => { const d = deep(x, z); o.position.set(x, (y - d) / 2 - 0.01, z); o.scale.set(1, y + d, 1); }, C.near);
  if (B.hedges.length) hedge(B.hedges.map((h) => ({ x: h.x - G.w / 2 + 0.5, y: h.y - B.low, z: h.z - G.h / 2 + 0.5, k: H(h.x, h.z, 4) })));
}

// ------------------------------------------------------------------------------------------------ Malevolent Shrine
const RINGS = `
vec3 rings(vec3 d){
  float az=atan(d.x,-d.z),el=asin(clamp(d.y,-1.,1.)); vec2 q=vec2(az,el-.46);
  float r=pow(pow(abs(q.x)*.86,2.7)+pow(abs(q.y)*1.1,2.7),1./2.7)+.05*(noise(d.xz*2.6+vec2(0.,d.y*3.+time*.12))-.5);
  float b=smoothstep(-.22,.22,sin(r*21.-time*.5));
  vec3 c=mix(vec3(.007,.003,.006),vec3(.150,.013,.022),b*exp(-r*.62));
  return c+vec3(.95,.060,.045)*exp(-r*2.9)*(.42+.2*b);
}
float cut(vec2 q,float f){                                         // a cut that opens in the air and is gone
  float T=time*.42+f*.31,s=floor(T),k=fract(T); vec2 h=hash2(vec2(s,f*7.)),h3=hash2(vec2(f,s*3.));
  if(k>.22)return 0.;
  vec2 o=vec2((h.x-.5)*4.4,.12+h.y*.8),n=vec2(cos(h3.x*3.14),sin(h3.x*3.14)),p=q-o; float d=abs(dot(p,n)),l=dot(p,vec2(-n.y,n.x));
  float len=.18+.45*h3.y,w=1.-smoothstep(0.,len,abs(l)); return w*(1.-k/.22)*(.0022/(.0012+d)+.35*exp(-d*60.));
}
`;
const shrineSky = `${RINGS}
void main(){
  vec3 d=normalize(vd); float az=atan(d.x,-d.z),el=asin(d.y); vec3 c=rings(d);
  vec2 u=normalize(d.xz+1e-5); float top=.085+.055*noise(u*5.+7.)+.018*noise(u*27.+4.); /* (taken round a circle, so that it meets itself) */                        // the wall of the pit it stands in
  if(el<top){
    float s=.6*noise(u*62.+el*5.)+.4*noise(u*150.+el*9.),g=smoothstep(.72,.9,noise(u*19.+vec2(-u.y,u.x)*el*16.));
    c=mix(vec3(.030,.010,.013),vec3(.230,.070,.066),s*smoothstep(-.12,.13,el))*(1.-.6*g)+vec3(.40,.075,.06)*smoothstep(top-.010,top,el)*s;
  }
  c+=vec3(.42,.022,.026)*exp(-abs(el+.01)*11.)*(.35+.75*cloud(u*(5.+el*9.)+time*.05));
  float w=0.; for(int i=0;i<4;i++)w+=cut(vec2(az,el),float(i));
  c+=vec3(1.,.70,.62)*w;
  gl_FragColor=vec4(c,1.);
}`;
const RIPPLE = `
vec2 ripple(vec2 p){                                               // the slope of the water: rings spreading from drops
  vec2 g=vec2(noise(p*1.7+time*.23)-.5,noise(p*1.7+40.-time*.2)-.5)*.10;
  for(int i=0;i<5;i++){float f=float(i),T=time*.19+f*.21,s=floor(T),k=fract(T); vec2 o=(hash2(vec2(s,f+2.))-.5)*46.,v=p-o; float r=length(v)+1e-3,x=r-k*11.;
    g+=v/r*cos(x*3.4)*exp(-x*x*.55)*(1.-k)*.34;}
  return g;
}`;
const bloodWater = `${RINGS}${RIPPLE}
void main(){
  vec2 g=ripple(vp.xz); vec3 v=normalize(vd),n=normalize(vec3(-g.x,1.,-g.y)),b=reflect(v,n); b.y=abs(b.y);
  float fr=.10+.90*pow(1.-clamp(-v.y,0.,1.),3.); vec3 c=mix(vec3(.052,.004,.008),rings(b)*1.5+vec3(.02,.001,.002),fr);
  c+=vec3(1.,.22,.18)*pow(clamp(length(g)*1.25,0.,1.),3.)*.55;
  float away=smoothstep(52.,96.,length(vp.xz)); gl_FragColor=vec4(mix(c,vec3(.075,.006,.010),away),mix(.80,1.,max(away,fr*.6)));
}`;
const scarred = `${RINGS}${RIPPLE}
uniform vec2 half_;
void main(){
  vec2 p=vp.xz; float n=cloud(p*.75),m=noise(p*5.3); vec3 c=mix(vec3(.030,.018,.021),vec3(.125,.078,.080),n*.8+m*.2);
  vec2 t=p+half_,j=min(fract(t),1.-fract(t)); c*=(.72+.5*hash(floor(t)+3.))*mix(.45,1.,smoothstep(.015,.05,min(j.x,j.y)));                   // laid in slabs, a square each
  for(int i=0;i<8;i++){                                            // the ground raked by his cuts, as in the pages the owner sent
    float f=float(i); vec2 h=hash2(vec2(f,5.)),o=(hash2(vec2(f,9.))-.5)*24.,k=vec2(cos(h.x*6.28),sin(h.x*6.28)),q=p-o; float l=dot(q,vec2(-k.y,k.x)),d=abs(dot(q,k)+.12*sin(l*.7+f)),L=3.+7.*h.y,w=(1.-smoothstep(L*.5,L,abs(l)))*.13;
    c=mix(c,vec3(.010,.003,.004),(1.-smoothstep(w*.5,w,d))*step(.004,w)); c+=vec3(.30,.10,.09)*(1.-smoothstep(0.,.05,abs(d-w)))*step(.02,w)*.6;
  }
  float wet=smoothstep(.57,.63,cloud(p*.42+17.)); vec2 g=ripple(p)*.7; vec3 v=normalize(vd),b=reflect(v,normalize(vec3(-g.x,1.,-g.y))); b.y=abs(b.y);
  float fr=.16+.84*pow(1.-clamp(-v.y,0.,1.),3.); c=mix(c,vec3(.070,.005,.010)+rings(b)*fr*1.7+vec3(1.,.2,.16)*pow(clamp(length(g)*1.3,0.,1.),3.)*.5,wet*.82);
  gl_FragColor=vec4(c*1.75,1.);
}`;
const slab = () => { // a piece of the ground, cut out of it and left hanging
  const g = new VX.Grid(); g.jit = 0;
  for (let y = -11; y <= 11; y++) for (let x = -5; x <= 5; x++) for (let z = -1; z <= 1; z++) { const k = 1 - Math.abs(y) / 12; if (Math.abs(x + y * 0.22) > 4.8 * k ** 0.7 + H(y, 2, 1) * 1.4 - 0.5 || (z && H(x, y, z) > 0.55)) continue; g.set(x, y, z, z > 0 ? 0x7a5f5c : 0x4e3b3d); }
  return VX.meshGrid(g, 1 / 6, { merge: true, ao: false }).lit;
};
function shrineRealm(C) {
  n0 = 460; const [hx, hz] = halves(C), low = -0.4, out = -(hz + SHRINE.front + SHRINE.heap + 0.4);
  C.U.half_ = { value: new T.Vector2(hx, hz) };
  dome(C, shrineSky);
  const sea = new T.CircleGeometry(118, 48); sea.rotateX(-Math.PI / 2); const water = C.add(sea, shader(C, SEEN, bloodWater, { transparent: true, depthWrite: false }), C.far); water.position.y = low; water.renderOrder = -5;
  field(C, shader(C, SEEN, scarred), new T.MeshLambertMaterial({ color: 0x3a2628 }), (L) => {
    const one = skullGeo(C.kit, true), post = slab(); C.own.push(post);
    many(C, post, lit(), L.filter((h) => h.k < 0.55 || !one), (o, h) => { o.position.set(h.x, h.y + 0.7, h.z); o.rotation.set((h.k - 0.3) * 0.5, h.k * 40, 0.12); o.scale.set(0.62, 0.62, 1.3); }, C.near);
    if (one) many(C, one, lit(), L.filter((h) => h.k >= 0.55), (o, h) => { o.position.set(h.x, h.y + 0.05, h.z); o.rotation.set(-0.2, h.k * 40, 0.1); o.scale.setScalar(0.55); }, C.near);
  });
  const house = [], eye = new T.Vector3();
  if (C.kit) {
    const S = shrineModel(C.kit, { lean: C.lean }); S.position.set(0, low, out); C.far.add(S); house.push(S);
    if (!C.lean) { const M = shrineModel(C.kit, { lean: true, bare: true }); M.position.set(0, low, out); M.scale.y = -1; C.far.add(M); house.push(M); }
    // skulls that lie about by themselves, on every side of the field
    const L = []; for (let i = 0; i < 220 && L.length < (C.lean ? 10 : 30); i++) { const x = (r() * 2 - 1) * (hx + 15), z = (r() * 2 - 1) * (hz + 13); if (Math.abs(x) < hx + 2.2 && Math.abs(z) < hz + 2.2) continue; if (z < out + 11 && Math.abs(x) < 15) continue; if (L.some((o) => Math.hypot(o.x - x, o.z - z) < 2.6)) continue; L.push({ x, z, a: r() * 6.28, s: 0.34 + r() * 0.4, t: r() - 0.5 }); }
    many(C, skullGeo(C.kit, true), lit(), L, (o, v) => { o.position.set(v.x, low - 0.12, v.z); o.rotation.set(0.1, v.a, v.t * 0.7); o.scale.setScalar(v.s); });
  }
  // slabs of the ground hang in the air all round, and turn
  const geo = slab(), hang = [0, 1].map((k) => { const g = new T.Group(); C.far.add(g); C.own.push(geo); many(C, geo, lit(), Array.from({ length: C.lean ? 7 : 22 }), (o) => { const a = r() * 6.28, d = C.R + 16 + r() * 30, y = 2 + r() * r() * 30; o.position.set(Math.sin(a) * d, y, Math.cos(a) * d); o.rotation.set(r() * 6, r() * 6, r() * 6); const s = 0.35 + r() * 1.1; o.scale.set(s, s * (0.8 + r()), s); }, g); return g; });
  const dir = new T.Vector3(-0.42, 0.7, 0.72).normalize().applyAxisAngle(new T.Vector3(0, 1, 0), C.turn);
  return {
    accent: 0xff3a28, dust: 900,
    step(t) {
      // the camera brought round to where the shrine stands: it is behind you then, and out of the way
      C.far.worldToLocal(eye.copy(C.camera.position)); const shown = eye.z > -hz - 1.5; for (const o of house) o.visible = shown;
      hang[0].rotation.y = t * 0.012; hang[1].rotation.y = -t * 0.008; hang[0].position.y = Math.sin(t * 0.33) * 0.5; hang[1].position.y = Math.sin(t * 0.27 + 2) * 0.6;
    },
    light(R) {
      R.sun.position.copy(dir).multiplyScalar(60); R.U.uSunDir.value.copy(dir); R.sun.color.setRGB(0.92, 0.74, 0.68); R.hemi.color.setRGB(0.62, 0.42, 0.42); R.hemi.groundColor.setRGB(0.46, 0.09, 0.085);
      R.scene.fog.color.setRGB(0.10, 0.012, 0.016); R.scene.fog.near = 40; R.scene.fog.far = 190;
    },
    // up out of the heap, past the teeth, and back over the field with the whole of it in sight
    shot: { fov: 62, eye: (k, x) => [x * (1 - k), 1.6 + (C.R * 0.62 + 2) * k * k, C.lerp(-hz + 2.5, hz + 8, k ** 0.75)], look: (k) => [0, C.lerp(7.2, 7.6, k), out] },
  };
}

// ------------------------------------------------------------------------------------------------ Unlimited Void
// The black hole: a disc nothing comes back from, light streaming round it, and a thin broken ring of gold and blue
// standing well clear of it.
const HOLE = `
const float DISC=.235,RING=.50;
vec3 hole(vec3 d,out float shut){
  const vec3 o=vec3(0.,.3714,-.9285),X=vec3(1.,0.,0.); vec3 Y=cross(X,-o); Y*=sign(Y.y);
  float r=acos(clamp(dot(d,o),-1.,1.)); vec2 u=normalize(vec2(dot(d,X),dot(d,Y))+1e-5); float a=atan(u.y,u.x); shut=smoothstep(DISC-.004,DISC+.004,r);
  vec3 c=vec3(0.);
#ifndef FAINT
  vec2 s=turn(1.7*log(max(r,.05)/DISC)-time*.045)*u*(r*3.+1.3); s+=(vec2(noise(s*2.3+time*.05),noise(s*2.3+31.))-.5)*.55; float n=cloud(s*1.3),m=cloud(s*2.4+4.);
  float env=exp(-max(0.,r-DISC)*2.5),side=.35+.65*pow(.5+.5*cos(a+.75),2.)+.45*pow(.5+.5*cos(a-2.7),3.);
  c+=mix(vec3(.015,.045,.26),vec3(.36,.62,1.),smoothstep(.25,.75,n))*pow(m,1.9)*3.0*env*side;
  c+=vec3(.86,.93,1.)*smoothstep(.55,.86,n*.6+m*.5)*env*side*1.5;
#else
  c+=vec3(.05,.13,.42)*exp(-max(0.,r-DISC)*3.);
#endif
  float w=RING+.004*sin(a*3.+time*.2),dr=r-w,lobe=.16+.95*pow(.5+.5*cos(a-2.25),2.)+.75*pow(.5+.5*cos(a+1.35),3.);
  vec3 hue=mix(mix(vec3(.30,.60,1.),vec3(.62,1.,.80),smoothstep(-.030,-.010,dr)),mix(vec3(1.,.84,.46),vec3(1.,.40,.12),smoothstep(.004,.034,dr)),smoothstep(-.010,.004,dr));
  c+=hue*lobe*(.0085/(abs(dr)+.0055)*exp(-abs(dr)*13.)+.62*exp(-abs(dr)*21.))*(.75+.5*noise(u*3.+vec2(9.,time*.15)));
  for(int i=0;i<4;i++){float f=float(i),q=r-RING-.035-.028*f-.01*sin(a+f);c+=vec3(.42,.72,.88)*.0009/(abs(q)+.0016)*pow(.5+.5*cos(a+.5-f*.35),4.);}
  c*=shut; c+=vec3(.72,.86,1.)*.0055/(abs(r-DISC)+.0065)*smoothstep(DISC-.02,DISC,r)*(.45+.8*side_(a));
  return c;
}`.replace('vec3 hole(', 'float side_(float a){return .3+.7*pow(.5+.5*cos(a+.75),2.);}\nvec3 hole(');
const STARS = `
vec3 stars(vec3 d,float many){
  vec3 a=abs(d); vec2 q=a.x>a.y&&a.x>a.z?d.yz/a.x:a.y>a.z?d.xz/a.y+7.:d.xy/a.z+13.; vec3 c=vec3(0.);
  for(int k=0;k<2;k++){vec2 g=q*(k==0?42.:95.),n=floor(g),h; vec4 z=dice(n+float(k)*31.); h=z.gb; float on=step(1.-many*(k==0?.10:.16),z.a),e=length(g-n-.2-h*.6);
    c+=mix(vec3(.55,.74,1.),vec3(1.,.95,.86),h.y)*on*(.018/(e*e+.012))*smoothstep(.34,.05,e)*(.45+.75*h.x)*(.75+.25*sin(time*(1.+h.x*2.)+h.y*40.));}
  return c;
}`;
const voidSky = `${SPLASH}${HOLE}${STARS}
void main(){
  vec3 d=normalize(vd); float open; vec3 h=hole(d,open); vec2 q=turn(d.y*1.4)*d.xz/(abs(d.y)+.55)+vec2(time*.004,0.);
  float n=cloud(q*2.1+9.),m=cloud(q*vec2(1.5,4.6)+vec2(3.,time*.012)),r=acos(clamp(dot(d,vec3(0.,.3714,-.9285)),-1.,1.));
  vec3 c=vec3(.004,.006,.020)+mix(vec3(.030,.018,.13),vec3(.020,.11,.30),n)*pow(n,2.2)*1.6+vec3(.30,.52,.80)*pow(m,4.)*1.5*smoothstep(.2,.9,n);
  c+=stars(d,1.)*(1.-n*.5); c=c*open+h;
  float ink=splash(q*1.7,mix(.06,.33,smoothstep(.55,1.2,r))*smoothstep(-.95,-.1,d.y+.2)+fresh*1.15);
  c=mix(c,mix(vec3(.62,.68,.80),vec3(1.,1.03,1.10),max(fresh,noise(q*3.+8.))),ink*open*.96);
  gl_FragColor=vec4(c,1.);
}`;
const glass = `#define FAINT\n${SPLASH}${HOLE}${STARS}
uniform vec2 half_;
void main(){
  vec2 p=vp.xz; vec3 v=normalize(vd); vec2 g=vec2(noise(p*.9+time*.15)-.5,noise(p*.9+30.-time*.13)-.5)*.016; vec3 b=reflect(v,normalize(vec3(g.x,1.,g.y))); b.y=abs(b.y);
  float open,fr=.30+.70*pow(1.-clamp(-v.y,0.,1.),2.4); vec3 h=hole(b,open)+vec3(.004,.007,.022)*open; h+=stars(b,.8)*open*.6;
  float n=cloud(p*.34+vec2(time*.03,0.)),wave=pow(.5+.5*sin(length(p)*1.7-time*1.1+n*3.),26.);
  vec3 c=vec3(.007,.014,.045)+vec3(.018,.070,.20)*pow(n,2.)*1.7+h*fr*1.25+vec3(.16,.42,.80)*wave*.16*n;
  float e=min(half_.x-abs(p.x),half_.y-abs(p.y)); if(e<1.6)c=mix(c,vec3(.90,.95,1.05),splash(p*.42+5.,.62*(1.-e/1.6)));
  gl_FragColor=vec4(c,1.);
}`;
// what the field stands on: a piece of the dark, lit along its upper edge
const crag = `void main(){float k=clamp(1.+(vp.y+.25)/2.6,0.,1.);vec3 n=normalize(cross(dFdx(vp),dFdy(vp)));
  vec3 c=mix(vec3(.001,.002,.007),vec3(.022,.060,.190),k*k*(.55+.45*abs(n.x)));gl_FragColor=vec4(c,1.);}`;
// small things with the same black in them, a line of light round each
const ORB = 'uniform mat3 back;varying vec3 vp;varying vec3 vd;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vp=back*mat3(modelMatrix)*mat3(instanceMatrix)*normal;vd=back*(w.xyz-cameraPosition);gl_Position=projectionMatrix*viewMatrix*w;}';
const orb = 'void main(){float f=1.-abs(dot(normalize(vp),normalize(vd)));gl_FragColor=vec4(vec3(.50,.76,1.)*pow(f,3.2)*1.5+vec3(1.,.86,.62)*pow(f,9.)*1.2,1.);}';
// white splinters that fly out from it, each along its own length
const SPLINTER = `uniform float time;varying vec3 vp;varying vec3 vd;void main(){vec3 o=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz,k=normalize(instanceMatrix[2].xyz);
  float t=fract(dot(o,vec3(.131,.217,.173))+time*.045),w=sin(t*3.1416); vec3 q=(instanceMatrix*vec4(position*vec3(w,w,.4+.6*w),1.)).xyz+k*(t*44.-22.); vp=position;vd=vec3(w);gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`;
function voidRealm(C) {
  n0 = 461; const [hx, hz] = halves(C), hole = new T.Vector3(0, 0.3714, -0.9285);
  C.U.half_ = { value: new T.Vector2(hx, hz) };
  dome(C, voidSky);
  const ball = new T.IcosahedronGeometry(1, C.lean ? 2 : 3), black = shader(C, ORB, orb); C.own.push(ball, black);
  field(C, shader(C, SEEN, glass), shader(C, SEEN, crag), (L) => many(C, ball, black, L, (o, h) => { o.position.set(h.x, h.y + 0.62, h.z); o.scale.setScalar(0.36 + h.k * 0.16); }, C.near), (x, z) => 0.8 + H(Math.floor(x), Math.floor(z), 6) ** 2 * 2.6 + 4.5 * Math.max(0, 1 - Math.max(Math.abs(x) / C.G.w, Math.abs(z) / C.G.h) * 2) ** 0.8);
  const L = Array.from({ length: C.lean ? 26 : 52 }, () => { const a = r() * 6.28, d = C.R + 13 + r() * 28; return [Math.sin(a) * d, -7 + r() * 22, Math.cos(a) * d, 0.12 + r() ** 4 * 1.7]; }), drift = new T.Group(); C.far.add(drift);
  many(C, ball, black, L, (o, [x, y, z, s]) => { o.position.set(x, y, z); o.scale.setScalar(s); }, drift);
  const bar = new T.BoxGeometry(1, 1, 1), white = shader(C, SPLINTER, 'void main(){gl_FragColor=vec4(vec3(.95,1.,1.08)*(.35+.75*vd.x),1.);}'); C.own.push(bar, white); const at = new T.Vector3(), to = new T.Vector3();
  many(C, bar, white, Array.from({ length: C.lean ? 50 : 110 }), (o) => { const a = r() * 6.28, d = C.R + 9 + r() * 34; at.set(Math.sin(a) * d, -8 + r() * 30, Math.cos(a) * d); o.position.copy(at); to.copy(hole).multiplyScalar(90); o.lookAt(at.clone().multiplyScalar(2).sub(to).add(new T.Vector3((r() - 0.5) * 30, (r() - 0.5) * 30, 0))); const w = 0.03 + r() ** 3 * 0.16; o.scale.set(w, w * (0.6 + r()), 0.8 + r() * 4.5); });
  const dir = new T.Vector3(-0.5, 0.75, 0.55).normalize().applyAxisAngle(new T.Vector3(0, 1, 0), C.turn);
  return {
    accent: 0xbfe4ff, dust: 700,
    step(t) { drift.rotation.y = t * 0.01; drift.position.y = Math.sin(t * 0.4) * 0.4; },
    light(R) {
      R.sun.position.copy(dir).multiplyScalar(60); R.U.uSunDir.value.copy(dir); R.sun.color.setRGB(0.80, 0.90, 1.0); R.hemi.color.setRGB(0.46, 0.60, 0.84); R.hemi.groundColor.setRGB(0.12, 0.20, 0.46);
      R.scene.fog.color.setRGB(0.01, 0.02, 0.07); R.scene.fog.near = 60; R.scene.fog.far = 220;
    },
    // up at the thing itself, with everyone small under it, then back until the field is below
    shot: { fov: 66, eye: (k, x) => [x * (1 - k), 1 + C.R * 0.5 * k * k, C.R * (0.28 + 1.55 * k ** 0.9)], look: (k) => [0, C.lerp(C.R * 0.62, C.R * 0.62 + 1.5, k), -C.R] },
  };
}

export const REALMS = { shrine: shrineRealm, void: voidRealm };

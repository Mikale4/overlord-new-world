import * as T from '../../vendor/three/three.module.min.js';

// Bake one fracture field for the entire arena, including a belt of wasteland
// beyond its edges. Red encodes heat, green relief, blue basalt grain.
// It is a million texels, a third of a second's work on a good machine: worked row by row, so it can be done a little
// at a time while the fight goes on (bakeCrust), and kept for the next time he opens it.
export function* crustRows(width, depth, side = 1024) {
  const scale = Math.min(side/32, side / Math.max(width,depth));
  const w = Math.ceil(width*scale), h = Math.ceil(depth*scale);
  const data = new Uint8Array(w*h*4), vents = [];
  let seed = 731;
  const random = () => (seed = seed*16807%2147483647)/2147483647;
  const values = Float32Array.from({length:65536},random);
  function noise(x,y) {
    const i = Math.floor(x), j = Math.floor(y), a = x-i, b = y-j;
    const n = (i+j*257)&65535;
    return (1-b)*(values[n]*(1-a)+values[(n+1)&65535]*a)
      + b*(values[(n+257)&65535]*(1-a)+values[(n+258)&65535]*a);
  }
  for(let j=0;j<h;j++) { if(j) yield; for(let i=0;i<w;i++) {
    const x=i*width/w, z=j*depth/h;
    const u=(x+.56*noise(x*1.6,z*1.6)+.14*noise(x*7,z*7))/1.65;
    const v=(z+.56*noise(x*1.6+91,z*1.6)+.14*noise(x*7+31,z*7))/1.65;
    let first=10, second=10, plate=0;
    for(let b=Math.floor(v)-1;b<=Math.floor(v)+1;b++) {
      for(let a=Math.floor(u)-1;a<=Math.floor(u)+1;a++) {
        const n=(a*43+b*311)&65535;
        const dx=u-a-.1-.8*values[n], dz=v-b-.1-.8*values[(n+1)&65535];
        const d=dx*dx+dz*dz;
        if(d<first) {second=first; first=d; plate=values[(n+2)&65535];}
        else if(d<second) second=d;
      }
    }
    const gap=Math.sqrt(second)-Math.sqrt(first);
    const heat=Math.max(0,noise(x*.55,z*.55)*1.6-.36);
    const grain=noise(x*5,z*5)*.45+noise(x*17,z*17)*.3+random()*.25;
    const fire=Math.min(1,heat*(.5+grain)*Math.exp(-gap/(.014+.065*heat)));
    const k=(j*w+i)*4;
    data[k]=255*fire;
    data[k+1]=Math.min(255, Math.min(1,gap*6)*(115+plate*80)+grain*55);
    data[k+2]=grain*255;
    data[k+3]=255;
    if(fire>.62 && random()<.023) vents.push([x-width/2,z-depth/2,random()]);
  }}
  return {data,w,h,vents};
}

export const crust = (width, depth, side) => finish(crustRows(width, depth, side));
function finish(rows) { let step; do step = rows.next(); while(!step.done); return step.value; }

let bake = null; // the last field's: {key, rows, done}
const bakeOf = (G, fast) => {
  const side = fast ? 640 : 1024, key = [G.w,G.h,side].join();
  if(bake?.key!==key) bake={key,rows:crustRows(G.w+20,G.h+20,side),done:null};
  return bake;
};
// Ahead of time, a few milliseconds at a go. Resolves when it is done, or as soon as another field is wanted.
export async function bakeCrust(G, fast, pause = () => new Promise(r => setTimeout(r,16)), slice = 5) {
  const b = bakeOf(G,fast);
  while(!b.done && bake===b) {
    const until = performance.now()+slice;
    while(!b.done && performance.now()<until) { const step = b.rows.next(); if(step.done) b.done=step.value; }
    if(!b.done) await pause();
  }
}

const project = `
  vec4 p=vec4(position,1.);
  #ifdef USE_INSTANCING
    p=instanceMatrix*p;
  #endif
  p=modelMatrix*p;
  gl_Position=projectionMatrix*viewMatrix*p;
`;

export function stoneField(G, own, fast = false) {
  const size=new T.Vector2(G.w+20,G.h+20), b=bakeOf(G,fast);
  const {data,w,h,vents}=b.done ||= finish(b.rows);
  const map=new T.DataTexture(data,w,h);
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  const time={value:0};
  const center=new T.Vector2(G.ox+G.w/2,G.oz+G.h/2);
  const stone=new T.ShaderMaterial({
    vertexColors:true, fog:true,
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),time,center:{value:center},size:{value:size},map:{value:map},pixel:{value:new T.Vector2(1/w,1/h)}},
    vertexShader:`uniform vec2 center;
      varying vec2 local;
      varying float top;
      varying vec3 ash;
      #include <fog_pars_vertex>
      void main(){${project}
        vec4 mvPosition=viewMatrix*p;
        #include <fog_vertex>
        ash=color;
        local=p.xz-center;
        top=max(0.,normal.y);
      }`,
    fragmentShader:`uniform sampler2D map;
      uniform vec2 size,pixel;
      uniform float time;
      varying vec2 local;
      varying float top;
      varying vec3 ash;
      #include <fog_pars_fragment>
      void main(){
        vec2 uv=local/size+.5;
        vec2 edge=abs(local)-size*.5;
        float fade=1.-smoothstep(-7.,0.,max(edge.x,edge.y));
        vec3 s=texture2D(map,uv).rgb;
        float slope=texture2D(map,uv+pixel).g-texture2D(map,uv-pixel).g;
        float rock=max(.001,.002+s.g*.012+slope*.022+(s.b-.5)*.034);
        vec3 col=vec3(.88,.89,1.05)*rock*(.38+.62*top);
        float glow=s.r*(1.06+.17*sin(time*4.+local.x*3.+local.y*2.)+.15*sin(time*7.+s.b*16.));
        col+=vec3(3.6*glow*glow+.36*glow,.02*glow+.91*pow(glow,3.),.08*pow(glow,5.));
        gl_FragColor=vec4(mix(ash*vec3(1.,.78,.8),col,fade),1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  own.push(map,stone);
  return {stone,time,vents};
}

export function flames(time) {
  return new T.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 v;
      varying float phase;
      void main(){${project}
        v=uv;
        phase=instanceMatrix[3].x*11.+instanceMatrix[3].z;
      }`,
    fragmentShader:`varying vec2 v;
      varying float phase;
      uniform float time;
      void main(){
        float t=time*6.+phase, y=v.y;
        float x=v.x*2.-1.+y*(.27*sin(9.*y-t)+.24*sin(16.*y-1.6*t));
        float f=1.-abs(x)*1.35-y*(1.1+.26*sin(t+5.*x)+.21*sin(t*1.5+11.*x));
        gl_FragColor=vec4(1.,.06+.79*max(f,0.)*max(f,0.),.014,smoothstep(-.12,.5,f)*(1.-y));
        #include <colorspace_fragment>
      }`
  });
}

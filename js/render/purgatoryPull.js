import * as T from '../../vendor/three/three.module.min.js';
import { PAT } from '../world/mesher.js';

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
  vec3 sky=texture2D(world,uv).rgb;
  float streak=pow(f,4.)*5.;
  vec3 col=mix(sky,vec3(.065,.002,.009)+vec3(1.,.084,.008)*streak,tunnel);
  float heat=exp(-rim*8.)*(.6+f)+.28*exp(-rim*3.);
  col+=vec3(1.9,.23,.008)*heat*heat+vec3(1.,.85,.39)*exp(-rim*47.)*2.;
  float alpha=1.-smoothstep(.0,.13+f*.42,edge);
  gl_FragColor=vec4(col,alpha);
  #include <colorspace_fragment>
}`;

// Reassemble exposed chunk faces around local pivots. Keep crowns on the nearest
// trunk, even across a chunk boundary. Never detach anything from the real map.
function splitField(terrain, center, add, own) {
  const material = own(new T.MeshLambertMaterial({vertexColors:true, side:T.DoubleSide}));
  const trunks = new Map(), faces = [], pieces = new Map();
  terrain.traverseVisible(mesh => {
    if (!mesh.isMesh) return;
    const g = mesh.geometry, {position, normal, apat} = g.attributes;
    if (!apat) return;
    const off = new T.Vector3().setFromMatrixPosition(mesh.matrixWorld).sub(center);
    if (g.boundingBox && g.boundingBox.clone().translate(off).distanceToPoint(new T.Vector3()) > 21) return;
    for (let i=0; i<position.count; i+=4) {
      const pos = new T.Vector3();
      for (let j=i;j<i+4;j++) {
        pos.x+=position.getX(j); pos.y+=position.getY(j); pos.z+=position.getZ(j);
      }
      pos.multiplyScalar(.25).add(off);
      if (pos.lengthSq()>400 || pos.y < -3) continue;
      const pat = Math.floor(apat.getX(i)/2);
      const cell = pos.addScaledVector(new T.Vector3().fromBufferAttribute(normal,i),-.02).sub(off).floor().add(off);
      if (pat===PAT.LOG) trunks.set(cell.x+','+cell.z,cell);
      faces.push({g,i,cell,pat,off});
    }
  });
  const color = new T.Color();
  for (const {g,i,cell,pat,off} of faces) {
    let {x,y,z} = cell;
    let key = y<0 ? 'slab'+Math.floor(x/3)+','+Math.floor(z/3) : [x,y,z].join(',');
    if (pat===PAT.LEAF || pat===PAT.LOG) {
      let best=22;
      for (const trunk of trunks.values()) {
        const dist=(trunk.x-x)**2+(trunk.z-z)**2;
        if (dist<best) {best=dist; key='tree'+trunk.x+','+trunk.z;}
        if (!best) break;
      }
    }
    if (!pieces.has(key)) pieces.set(key,{vertices:[],colors:[],indices:[]});
    const {vertices,colors,indices}=pieces.get(key), base=vertices.length/3;
    const {position,acol}=g.attributes;
    for(let j=i;j<i+4;j++) {
      vertices.push(position.getX(j)+off.x,position.getY(j)+off.y,position.getZ(j)+off.z);
      color.setRGB(acol.getX(j),acol.getY(j),acol.getZ(j),T.SRGBColorSpace);
      colors.push(color.r,color.g,color.b);
    }
    // Chunk meshing omits buried faces. Give exposed ground depth when
    // neighboring slabs separate, without smoothing their top normals.
    if (key.startsWith('slab') && g.attributes.normal.getY(i) === 1 && g.attributes.lit) {
      for (let side=0; side<4; side++) {
        const j = vertices.length/3;
        for (const [row,index] of [side,(side+1)%4,(side+1)%4,side].entries()) {
          const offset = (base+index)*3;
          vertices.push(vertices[offset],vertices[offset+1]-(row<2?0:.72),vertices[offset+2]);
          colors.push(.095,.048,.032);
        }
        indices.push(j,j+1,j+2,j,j+2,j+3);
      }
    }
    for(let j=i*1.5;j<i*1.5+6;j++) indices.push(base+g.index.getX(j)-i);
  }
  for (const [key,{vertices,colors,indices}] of pieces) {
    const geo=own(new T.BufferGeometry());
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    const mesh=new T.Mesh(geo,material);
    geo.boundingBox.getCenter(mesh.position);
    geo.center();
    add(mesh,key.startsWith('tree')?'tree':key.startsWith('slab')?'ground':'prop');
  }
}

export function createPull(r, models, center) {
  const scene=new T.Scene(), cam=new T.PerspectiveCamera(55,1,.035,100);
  const owned=[], own=o=>{owned.push(o);return o;};
  const target=own(new T.WebGLRenderTarget()), resolution=new T.Vector2();
  const uniforms={world:{value:target.texture}, resolution:{value:resolution}, t:{value:0}, radius:{value:1}};
  const breach=new T.Mesh(own(new T.PlaneGeometry(32,32)),own(new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,fragmentShader,
    vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
  })));
  breach.position.copy(gate);
  breach.renderOrder=1;
  const light=new T.PointLight(0xff6723,0,30);
  light.position.copy(gate); light.position.z+=3;
  scene.background=new T.Color(0x210e21);
  scene.fog=new T.FogExp2(0x471625,.045);
  const sun=new T.DirectionalLight(0xffdfb9,2);
  sun.position.set(-7,9,3);
  scene.add(breach,light,sun,new T.HemisphereLight(0xc6dfff,0xff6633,1.65));
  const objects=[];
  let seed=87;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  function add(mesh,type) {
    const start=mesh.position.clone(), fighter=type==='fighter';
    const delay=fighter ? .23+rand()*.17 : type==='tree' ? .12+rand()*.1 :
      type==='ground' ? .23+rand()*.22 : .06+rand()*.22;
    objects.push({mesh,start,delay,fighter,type,spin:(rand()-.5)*(fighter?2:5),height:1+rand()*3});
    scene.add(mesh);
  }
  r.terrain.updateWorldMatrix(true,true);
  splitField(r.terrain,center,add,own);
  for(const root of models.values()) {
    root.updateWorldMatrix(true,true);
    const copy=new T.Group();
    const origin=new T.Vector3().setFromMatrixPosition(root.matrixWorld);
    copy.position.copy(origin).sub(center);
    const local=new T.Matrix4().makeTranslation(-origin.x,-origin.y,-origin.z);
    root.traverseVisible(part=>{
      if(!part.isMesh) return;
      const m=new T.Mesh(part.geometry,part.material);
      m.matrix.multiplyMatrices(local,part.matrixWorld);
      m.matrixAutoUpdate=false;
      copy.add(m);
    });
    add(copy,'fighter');
  }
  const sparks=new T.InstancedMesh(own(new T.BoxGeometry()),own(new T.MeshBasicMaterial()),850);
  own(sparks);
  sparks.frustumCulled=false;
  scene.add(sparks);
  const dust=Array.from({length:sparks.count},(_,i)=>{
    sparks.setColorAt(i,new T.Color([0xff5011,0xffcf61,0xff8322,0x381f19][i%4]));
    return [rand(),rand()*6.28,rand()*13+2,rand()*18,rand()*.9+.6];
  });
  const dummy=new T.Object3D();
  function update(t) {
    const rush=ramp(t,.64,1), swing=ramp(t,0,.78);
    const a=(.27-.88*swing)*(1-rush), dist=(16+2*Math.sin(t*4))*(1-rush)+.42*rush;
    cam.position.set(Math.sin(a)*dist,3+6*Math.sin(swing*Math.PI)+.8*swing,gate.z+Math.cos(a)*dist);
    cam.lookAt(0,2.3+1.5*swing,gate.z+3*(1-swing));
    cam.rotateZ(.24*Math.sin(swing*6.28)+.52*Math.sin(rush*3.14));
    cam.fov=54+21*rush;
    cam.updateProjectionMatrix();
    uniforms.t.value=t;
    uniforms.radius.value=.1+2.5*ramp(t,0,.21)+2*ramp(t,.24,.43)+2.4*ramp(t,.48,.69)+2.6*rush;
    light.intensity=(320+70*Math.sin(t*80))*ramp(t,0,.24);
    sun.intensity=2-1.7*swing;
    for(const {mesh,start,delay,spin,height,fighter,type} of objects) {
      const k=ramp(t,delay,delay+(fighter ? .51 : .44)), lift=Math.sin(k*Math.PI);
      mesh.visible=k<1;
      if (!mesh.visible) continue;
      const ground=type==="ground", tree=type==="tree";
      const turn=k*(fighter?1.65:1.1);
      const x=start.x*(1-k), z=(start.z-gate.z)*(1-k);
      mesh.position.set(x*Math.cos(turn)+lift*(tree?Math.sign(start.x)*4:ground?0:-2), start.y*(1-k)+gate.y*k+(ground?-2.5:height)*lift,
        gate.z+z+lift*(fighter?2+start.x*.24:-2));
      if (!fighter && mesh.position.distanceToSquared(cam.position)<(tree?10:2)) mesh.visible=false;
      mesh.rotation.set(spin*k,k*2,spin*k-lift*.62);
      mesh.scale.setScalar(fighter?1-ramp(k,.5,1):1-k);
    }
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
    time:0,
    render(gl,world,camera) {
      gl.getDrawingBufferSize(resolution);
      cam.aspect=resolution.x/resolution.y;
      update(this.time);
      target.setSize(resolution.x,resolution.y);
      const previous=gl.getRenderTarget();
      try { gl.setRenderTarget(target); gl.render(world,camera); }
      finally { gl.setRenderTarget(previous); }
      gl.render(scene,cam);
    },
    dispose(){for(const resource of owned) resource.dispose();}
  };
}

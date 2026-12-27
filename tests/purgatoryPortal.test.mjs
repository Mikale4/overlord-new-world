import test from 'node:test';
import assert from 'node:assert/strict';
import { reach } from '../js/render/purgatoryPortal.js';
import { PurgatoryDomain } from '../js/game/purgatory.js';

test('the portal grows in stages and clears the half-diagonal plus flame margin', () => {
  assert.equal(reach(0), 0);
  for(let i=1;i<=1000;i++) assert.ok(reach(i/1000)>=reach((i-1)/1000));
  assert.ok(reach(.3)>.15 && reach(.3)<.25);
  assert.ok(reach(.55)>.4 && reach(.55)<.5);
  assert.ok(reach(1)>1.32);
});

test('skipping the portal still changes worlds once without rendering a frame', async () => {
  const domain = new PurgatoryDomain({skip:true,b:{}});
  let changes=0;
  await domain.crossOver(()=>changes++,1);
  assert.equal(changes,1);
  assert.equal(domain.iris,null);
});

import { createPull } from '../js/render/purgatoryPull.js';
import { THREE as T } from '../js/render/renderer.js';

test('fighters lift off in the cinematic only, and the renderer target is restored', () => {
  const actor = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial());
  actor.position.set(12, 0, 3);
  let disposed = false;
  actor.geometry.addEventListener('dispose', () => { disposed = true; });
  const pull = createPull({terrain:new T.Group()}, new Map([[0,actor]]), new T.Vector3(10,0,0));
  const world = new T.Scene(), original = {};
  let target = original, copy;
  const gl = {
    getDrawingBufferSize: size => size.set(640,360),
    getRenderTarget: () => target,
    setRenderTarget: next => {target = next;},
    render(scene) {
      if (scene !== world) copy = scene.children.find(o => o.isGroup);
    }
  };
  pull.time = .55;
  pull.render(gl,world,new T.PerspectiveCamera());
  assert.equal(target,original);
  assert.ok(copy.position.y > 0);
  assert.deepEqual(actor.position.toArray(),[12,0,3]);
  pull.time = .96;
  pull.render(gl,world,new T.PerspectiveCamera());
  assert.equal(copy.visible,false);
  pull.dispose();
  assert.equal(disposed,false);
});

test('a crown across a chunk boundary travels with its trunk and slabs have sides', () => {
  const terrain = new T.Group();
  function face(x,y,pattern) {
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,0,0,1,1,0,1,1,0,0],3));
    g.setAttribute('acol',new T.Float32BufferAttribute(Array(12).fill(.6),3));
    g.setAttribute('lit',new T.Float32BufferAttribute(Array(8).fill(1),2));
    g.setAttribute('apat',new T.Float32BufferAttribute(Array(4).fill(pattern*2),1));
    g.setIndex([0,1,2,0,2,3]);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g);
    mesh.position.set(x,y,0);
    terrain.add(mesh);
  }
  face(15,2,8);
  face(16,3,9);
  face(15,0,1);
  const r = {terrain, matOpaque:new T.MeshBasicMaterial()}, center = new T.Vector3(15,0,0);
  const pull = createPull(r,new Map(),center);
  const gl = {getDrawingBufferSize:size=>size.set(800,600),getRenderTarget:()=>null,setRenderTarget(){},render(){}};
  pull.render(gl,new T.Scene(),new T.PerspectiveCamera());
  // one mesh, and each vertex told its piece: the trunk with its crown (two faces), the slab with four sides of soil
  const torn = pull.scene.children.filter(o=>o.name.startsWith('torn'));
  assert.equal(torn.length,1);
  const count = {};
  for (const id of torn[0].geometry.attributes.piece.array) count[pull.pieces[id].type]=(count[pull.pieces[id].type]||0)+1;
  assert.deepEqual(count,{tree:8,ground:20});
  assert.equal(pull.pieces.length,2);
  let released=0, map=0;
  torn[0].geometry.addEventListener('dispose',()=>released++);
  for (const o of terrain.children) o.geometry.addEventListener('dispose',()=>map++);
  pull.dispose();
  assert.equal(released,1);
  assert.equal(map,0,'the map itself is only looked at');
});

import { tearField, clearest } from '../js/render/purgatoryPull.js';
import { crust, crustRows, bakeCrust, stoneField } from '../js/render/purgatoryStone.js';

// a chunk of one-cell faces: [x, y, z, pattern] each, a top face
function chunk(list) {
  const g = new T.BufferGeometry(), n = list.length;
  g.setAttribute('position',new T.Float32BufferAttribute(list.flatMap(([x,y,z])=>[x,y,z,x,y,z+1,x+1,y,z+1,x+1,y,z]),3));
  g.setAttribute('normal',new T.Float32BufferAttribute(Array.from({length:n*4},()=>[0,1,0]).flat(),3));
  g.setAttribute('acol',new T.Float32BufferAttribute(Array(n*12).fill(.6),3));
  g.setAttribute('lit',new T.Float32BufferAttribute(Array(n*8).fill(1),2));
  g.setAttribute('apat',new T.Float32BufferAttribute(list.flatMap(([,,,p=1])=>Array(4).fill(p*2)),1));
  g.setIndex(list.flatMap((_,i)=>[0,1,2,0,2,3].map(k=>i*4+k)));
  return new T.Mesh(g);
}
const whole = (job) => { let s; do s=job.next(); while(!s.done); return s.value; };

test('what is too far to tear up is still drawn, and what a room leaves out is not', () => {
  const terrain = new T.Group();
  terrain.add(chunk([[0,0,0],[3,0,0],[19,0,0],[28,0,0],[2,6,2]]));
  const center = new T.Vector3(.5,0,.5);
  const open = whole(tearField({terrain},center));
  assert.equal(open.parts.opaque.piece.length,4*4+3*16); // (four faces near, three of them ground with sides)
  assert.deepEqual(open.far.map(o=>o.keep),[[12]]);
  const room = whole(tearField({terrain,cut:{x0:-4,z0:-4,x1:8,z1:8,y:3}},center));
  assert.equal(room.parts.opaque.piece.length,3*4+3*16);
});

test('the field is seen from the side with nothing in the way of the portal', () => {
  const at = (x,y,z) => ((x+64)*128+z+64)*128+y+64;
  const o = new T.Vector3(), mid = new T.Vector3(.5,0,.5);
  assert.equal(clearest(new Set(),mid,o),0);
  const wall = new Set(); for (let x=-30;x<=30;x++) for (let y=0;y<14;y++) wall.add(at(x,y,5));
  const yaw = clearest(wall,mid,o);
  assert.notEqual(yaw,0);
  // the eye, turned back into the world, is on the open side of the wall
  const eye = new T.Vector3(4.3,3,9.4).applyAxisAngle(new T.Vector3(0,1,0),-yaw);
  assert.ok(eye.z<4.5,'eye at '+eye.z);
});

test('the ground of Purgatory made ahead is the same ground, and made once', async () => {
  const G = {w:4,h:3,ox:0,oz:0}, all = crust(24,23,256);
  const rows = crustRows(24,23,256); let n = 0, s; do { s=rows.next(); n++; } while(!s.done);
  assert.equal(n,all.h);
  assert.deepEqual(s.value.data,all.data);
  assert.deepEqual(s.value.vents,all.vents);
  await bakeCrust(G,true,()=>Promise.resolve());
  const own = [], a = stoneField(G,own,true), b = stoneField(G,own,true);
  assert.equal(a.vents,b.vents);
  assert.equal(a.stone.uniforms.map.value.image.data,b.stone.uniforms.map.value.image.data);
});

test('a way in that cannot be drawn still lets the fight go on in Purgatory', async () => {
  const warn = console.warn; console.warn = () => {};
  const b = {units:[]}, view = {b,skip:false,g:{settings:{}},r:{terrain:null},models:new Map(),center:new T.Vector3(),cine:{on:()=>true}};
  const domain = new PurgatoryDomain(view); let changes = 0;
  globalThis.window ??= {};
  try { await domain.crossOver(()=>changes++,1,true); } finally { console.warn = warn; }
  assert.equal(changes,1);
  assert.equal(view.r.purgatoryPull,undefined);
});

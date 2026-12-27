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
  const pull = createPull({terrain},new Map(),new T.Vector3(15,0,0));
  const world = new T.Scene();
  let parts;
  pull.render({
    getDrawingBufferSize:size=>size.set(800,600),
    getRenderTarget:()=>null,
    setRenderTarget(){},
    render(scene) {
      if (scene!==world) parts=scene.children.filter(o=>o.material?.vertexColors);
    }
  },world,new T.PerspectiveCamera());
  assert.deepEqual(parts.map(o=>o.geometry.attributes.position.count),[8,20]);
  let released=0;
  for(const o of parts) o.geometry.addEventListener('dispose',()=>released++);
  pull.dispose();
  assert.equal(released,2);
});

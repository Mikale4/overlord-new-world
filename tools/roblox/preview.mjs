// A look at what the Roblox build would put on screen, without Roblox: runs the Roblox renderer
// (tools/roblox/js/renderer.js) over its reference bridge for a view of the world, then draws the Parts it made with
// three.js in a headless browser, as boxes, balls and cylinders in their colours under the light it chose.
//
//   node tools/roblox/preview.mjs out.png [title|town|door|people] [--web web.png]
//
// --web also draws the same view with the web build's own renderer, to compare the two.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createRequire } from 'node:module';
import * as THREE from '../../vendor/three/three.module.min.js';
import { World } from '../../js/world/world.js';
import { humanoid, randomLook } from '../../js/render/models.js';
import { Renderer } from './js/renderer.js';
import * as RB from './js/bridge.js';
import { MATERIALS, KIND } from '../../js/render/boxes.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const out = args.find((a) => a.endsWith('.png')) || 'preview.png';

// the views: where the camera stands and looks, the hour, and who stands about
const VIEWS = {
  title: { cam: [745 + Math.sin(0.6) * 150, 62, 700 + Math.cos(0.6) * 150], at: [745, 30, 700], hour: 18.6, weather: { rain: 0, cloud: 0.3, fog: 0.1 }, centre: [745 + Math.sin(0.6) * 60, 700 + Math.cos(0.6) * 60] },
  town: { cam: [760, 40, 745], at: [745, 30, 700], hour: 11, weather: { cloud: 0.2 }, centre: [750, 715] },
  door: { cam: [746, 30.5, 700], at: [751.5, 28.5, 705.5], hour: 10.5, weather: { cloud: 0.2 }, centre: [745, 700] },
  people: { cam: [0, 0, 0], at: [0, 0, 0], hour: 10.5, weather: { cloud: 0.2 }, centre: [745, 700], people: 5 },
};
const view = args.find((a) => VIEWS[a]) || 'title';
const V = VIEWS[view];

RB.reset();
const world = new World({});
const r = new Renderer(null, { viewDistance: 4 });
r.updateEnv(V.hour, V.weather, {});
for (let n = 0; n < 200 && r.updateChunks(world, V.centre[0], V.centre[1], 1e9) > 0; n++);
if (V.people) {
  // a few people on the ground, the camera close in front of them
  const x = 745, z = 700;
  world.getChunk(x >> 5, z >> 5);
  const y = world.surfaceY(x, z);
  for (let i = 0; i < V.people; i++) {
    const m = humanoid(randomLook(1000 + i * 77, i % 2 ? 'elf' : 'human'));
    m.position.set(x + (i - (V.people - 1) / 2) * 1.2, y, z);
    m.rotation.y = 0.3 * (i - 2);
    r.scene.add(m);
  }
  V.cam = [x + 1.5, y + 2.2, z + 6.5]; V.at = [x, y + 1, z];
}
r.camera.position.set(...V.cam);
r.camera.lookAt(...V.at);
r.camera.updateMatrixWorld();
r.render();
const d = RB.dump();
console.log(`${view}: ${d.parts.length} parts, ${r.chunks.size} chunks${r.skipped.size ? ', not drawn: ' + [...r.skipped].join(', ') : ''}`);

// ------------------------------------------------------------------------------------------------ drawing them
const page = `<!doctype html><html><body style="margin:0;background:#000"><canvas id=c width=1280 height=720></canvas>
<script type=module>
import * as THREE from './vendor/three/three.module.min.js';
const D = await (await fetch('./dump.json')).json();
const L = D.light, MAT = ${JSON.stringify(MATERIALS)}, KIND = ${JSON.stringify(KIND)};
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });
r.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color(L.fog);
scene.fog = new THREE.Fog(L.fog, L.near, L.far);
scene.add(new THREE.AmbientLight(L.amb, 1.6));
const a = ((L.hour - 6) / 24) * Math.PI * 2;
const sun = new THREE.DirectionalLight(L.sun, 2.2 * L.bright);
sun.position.set(Math.cos(a), Math.max(0.15, Math.sin(a)), 0.32);
scene.add(sun);
const cam = new THREE.PerspectiveCamera(D.camera.fov, 1280 / 720, 0.1, 2000);
const m = D.camera.m;
cam.matrixAutoUpdate = false;
cam.matrix.set(m[0], m[3], m[6], m[9], m[1], m[4], m[7], m[10], m[2], m[5], m[8], m[11], 0, 0, 0, 1);
cam.matrixWorld.copy(cam.matrix); cam.matrixWorldInverse.copy(cam.matrix).invert();
const geos = [new THREE.BoxGeometry(1, 1, 1), new THREE.SphereGeometry(0.5, 16, 12), new THREE.CylinderGeometry(0.5, 0.5, 1, 16)];
// groups: shape x look (solid, glass, water, glow)
const groups = new Map();
for (const p of D.parts) {
  const look = p.kind === KIND.GLOW || MAT[p.material] === 'Neon' ? 'glow' : p.kind === KIND.GLASS ? 'glass' : p.kind === KIND.WATER ? 'water' : p.opacity < 1 ? 'clear' : 'solid';
  const k = p.shape + ':' + look;
  if (!groups.has(k)) groups.set(k, []);
  groups.get(k).push(p);
}
const M = new THREE.Matrix4(), C = new THREE.Color();
for (const [k, ps] of groups) {
  const [shape, look] = k.split(':');
  const mat = look === 'glow' ? new THREE.MeshBasicMaterial() : new THREE.MeshLambertMaterial({ transparent: look !== 'solid', opacity: look === 'glass' ? 0.35 : look === 'water' ? 0.7 : 1 });
  if (look === 'clear') mat.opacity = ps[0].opacity;
  const im = new THREE.InstancedMesh(geos[+shape], mat, ps.length);
  ps.forEach((p, i) => {
    M.set(p.x[0], p.y[0], p.z[0], p.p[0], p.x[1], p.y[1], p.z[1], p.p[1], p.x[2], p.y[2], p.z[2], p.p[2], 0, 0, 0, 1);
    im.setMatrixAt(i, M);
    im.setColorAt(i, C.setHex(p.colour));
  });
  scene.add(im);
}
r.render(scene, cam);
window.done = true;
</script></body></html>`;

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
async function shot(file, html, files) {
  const pg = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  pg.on('pageerror', (e) => console.error('page:', e.message));
  pg.on('console', (m) => m.type() === 'error' && console.error('console:', m.text()));
  await pg.route('http://preview/**', (route) => {
    const f = new URL(route.request().url()).pathname.slice(1);
    if (f === 'index.html') return route.fulfill({ body: html, contentType: 'text/html' });
    if (files[f] !== undefined) return route.fulfill({ body: files[f], contentType: f.endsWith('.json') ? 'application/json' : 'text/javascript' });
    // the game's own files, for the web build's view
    try { return route.fulfill({ body: readFileSync(path.join(ROOT, f)), contentType: f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); }
    catch { console.error('preview: no file', f); return route.fulfill({ status: 404, body: '' }); }
  });
  await pg.goto('http://preview/index.html');
  await pg.waitForFunction(() => window.done, null, { timeout: 300000, polling: 1000 });
  await pg.screenshot({ path: file });
  await pg.close();
}
await shot(out, page, { 'dump.json': JSON.stringify(d) });
console.log('wrote', out);

// the same view with the web build's renderer
const wi = args.indexOf('--web');
if (wi >= 0) {
  const webOut = args[wi + 1];
  const web = `<!doctype html><html><body style="margin:0"><canvas id=c width=1280 height=720 style="width:1280px;height:720px"></canvas>
<script type=module>
import { World } from './js/world/world.js';
import { Renderer } from './js/render/renderer.js';
import { humanoid, randomLook } from './js/render/models.js';
const V = ${JSON.stringify(V)};
const world = new World({});
const r = new Renderer(document.getElementById('c'), { viewDistance: 4 });
r.updateEnv(V.hour, V.weather, {});
for (let n = 0; n < 400 && r.updateChunks(world, V.centre[0], V.centre[1], 1e9) > 0; n++);
if (V.people) {
  const x = 745, z = 700; world.getChunk(x >> 5, z >> 5); const y = world.surfaceY(x, z);
  for (let i = 0; i < V.people; i++) { const m = humanoid(randomLook(1000 + i * 77, i % 2 ? 'elf' : 'human')); m.position.set(x + (i - (V.people - 1) / 2) * 1.2, y, z); m.rotation.y = 0.3 * (i - 2); r.scene.add(m); }
}
r.camera.position.set(...V.cam); r.camera.lookAt(...V.at);
r.render(); r.render();
window.done = true;
</script></body></html>`;
  await shot(webOut, web, {});
  console.log('wrote', webOut);
}
await browser.close();

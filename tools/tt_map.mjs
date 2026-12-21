// The overhead maps of Trap Trick's places (the Map tab and the corner map in Thistlewick, her farm, the Academy and the
// Wonder Garden): each place as tools/bake_tt.mjs baked it, drawn straight down from above by the game's own renderer
// (js/tt/land.js, every piece at her full detail, no clouds), and saved as assets/tt/<place>_map.jpg.
//
//   node tools/serve.mjs &            (PORT=8123)
//   node tools/tt_map.mjs [place ...]
//
// The rectangle each covers, in her place's own metres, is TT_MAP in js/world/thistlewick.js; 6 pixels to the metre.
import fs from 'fs';
import { createRequire } from 'module';
import { TT_MAP, TT_MAP_PPM } from '../js/world/thistlewick.js';

const { chromium } = createRequire(import.meta.url)('playwright'); // (installed globally, as tools/make-icons.cjs uses it)
const base = process.env.BASE || 'http://localhost:8123';
const places = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(TT_MAP);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 800, height: 600 } });
pg.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); });
pg.on('pageerror', (e) => console.log('PAGEERR', e.message));
await pg.goto(base + '/index.html').catch(() => {});
await pg.setContent('<html><body style="margin:0;background:#000"></body></html>');
await pg.addScriptTag({ type: 'module', content: `
  import * as THREE from '/vendor/three/three.module.min.js';
  import { loadPlace, TTStage, TT_LOD } from '/js/tt/land.js';
  window.mapOf = async (place, rect, ppm) => {
    const [x0, z0, x1, z1] = rect, W = Math.round((x1 - x0) * ppm), H = Math.round((z1 - z0) * ppm);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; document.body.appendChild(cv);
    const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
    r.setSize(W, H, false);
    const sc = new THREE.Scene(); sc.background = new THREE.Color(0x4a6a3a);
    sc.add(new THREE.HemisphereLight(0xeef4ff, 0x6a5a40, 1.5));
    const sun = new THREE.DirectionalLight(0xfff2dd, 2.0); sun.position.set(-20, 60, -30); sc.add(sun);
    const cam = new THREE.OrthographicCamera(x0, x1, -z0, -z1, 1, 400);
    cam.position.set(0, 200, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
    TT_LOD.near = 1e4; TT_LOD.small = 1e4;                 // (everything at her full detail)
    const P = await loadPlace(place, '/assets/tt/'), st = new TTStage(P, sc);
    st.update({ x: (x0 + x1) / 2, y: 1.7, z: (z0 + z1) / 2 }, 0.016);
    for (const pt of st.patches) if (pt.meshes) for (const m of pt.meshes) m.visible = true;
    for (const c of st.clouds) c.g.visible = false;
    await new Promise((res) => setTimeout(res, 2500));     // (the ground pictures)
    r.render(sc, cam);
    return cv.toDataURL('image/jpeg', 0.86);
  };`, });
await pg.waitForFunction(() => window.mapOf);
for (const place of places) {
  const url = await pg.evaluate(([p, rect, ppm]) => window.mapOf(p, rect, ppm), [place, TT_MAP[place], TT_MAP_PPM]);
  const buf = Buffer.from(url.split(',')[1], 'base64');
  fs.writeFileSync(`assets/tt/${place}_map.jpg`, buf);
  console.log(place, (buf.length / 1024).toFixed(0), 'KB');
}
await b.close();

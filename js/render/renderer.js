// three.js scene: terrain chunks with a custom light model, sky, clouds, weather and model lighting.
import * as THREE from '../../../vendor/three/three.module.min.js';
import { meshChunk } from '../world/mesher.js';
import { WORLD } from '../world/geo.js';
import { clamp, lerp, smoothstep, hash2 } from '../core/math.js';

const TERRAIN_VS = `
attribute vec3 acol; attribute vec2 lit;
varying vec3 vCol; varying vec2 vLit; varying vec3 vN; varying float vDepth; varying vec3 vW;
void main(){
  vCol = pow(acol, vec3(2.2)); vLit = lit; vN = normal;
  vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
  vec4 mv = viewMatrix * w; vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const TERRAIN_FS = `
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uAmb; uniform vec3 uTorch; uniform vec3 uFogCol;
uniform float uFogNear; uniform float uFogFar; uniform float uOpacity; uniform vec4 uPlayer; uniform vec3 uPlayerCol; uniform float uTime;
uniform vec4 uCutBox; uniform float uCutY; uniform vec3 uHaze; uniform float uGrade;
varying vec3 vCol; varying vec2 vLit; varying vec3 vN; varying float vDepth; varying vec3 vW;
void main(){
  // Dollhouse cutaway: inside a building, everything of it above head height is not drawn.
  if (vW.y > uCutY && vW.x > uCutBox.x && vW.x < uCutBox.z && vW.z > uCutBox.y && vW.z < uCutBox.w) discard;
  float s = vLit.x, b = vLit.y;
  vec3 n = normalize(vN);
  float ndl = max(dot(n, uSunDir), 0.0);
  float s2 = s * s;
  vec3 light = uAmb * (0.28 + 0.72 * s2) * (0.82 + 0.18 * n.y) + uSunCol * ndl * s2 * s + uTorch * b * b * 1.25;
  float pd = distance(vW, uPlayer.xyz);
  if (uPlayer.w > 0.0) light += uPlayerCol * pow(max(0.0, 1.0 - pd / uPlayer.w), 1.5);
  vec3 c = vCol * light;
  vec3 vd = normalize(vW - cameraPosition);
  float alpha = uOpacity;
  #ifdef WATER
  c += vec3(0.02, 0.04, 0.06) * (0.5 + 0.5 * sin(vW.x * 0.7 + uTime * 1.3) * sin(vW.z * 0.6 + uTime));
  if (n.y > 0.5) { // the surface: sky reflected at grazing angles, and the sun glinting on small waves
    vec3 wn = normalize(vec3(sin(vW.x * 1.3 + uTime * 1.1) * 0.05 + sin(vW.z * 0.8 - uTime * 0.7) * 0.04, 1.0, cos(vW.z * 1.2 + uTime * 0.9) * 0.05 + cos(vW.x * 0.6 + uTime * 0.6) * 0.03));
    float fres = pow(1.0 - max(dot(-vd, wn), 0.0), 4.0);
    c = mix(c, uFogCol * 0.95, fres * 0.6 * s);
    float spec = pow(max(dot(reflect(vd, wn), uSunDir), 0.0), 90.0) * s2;
    c += uSunCol * spec * 2.2;
    alpha = min(1.0, uOpacity + fres * 0.2 + spec * 0.5);
  }
  #endif
  // gentle grade: a touch more contrast and saturation in the mid-tones
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(lum), c, 1.0 - 0.06 * uGrade);
  // aerial perspective: distance haze takes on the sun's colour when you look toward it
  float sunward = pow(max(dot(vd, uSunDir), 0.0), 5.0);
  vec3 fogc = mix(uFogCol, uHaze, sunward * 0.55 * uGrade);
  float f = smoothstep(uFogNear, uFogFar, vDepth);
  gl_FragColor = vec4(mix(c, fogc, f), alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SKY_VS = `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const SKY_FS = `
uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uNight; uniform vec3 uFogCol; uniform float uMist;
varying vec3 vDir;
float h(vec3 p){ p = fract(p * 0.3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main(){
  vec3 d = normalize(vDir);
  float t = clamp(d.y * 1.6, 0.0, 1.0);
  vec3 c = mix(uHor, uTop, pow(t, 0.7));
  float sd = dot(d, uSunDir);
  c += uSunCol * (pow(max(sd, 0.0), 12.0) * 0.35 + smoothstep(0.9993, 0.9996, sd) * 2.5);
  float md = dot(d, -uSunDir);
  c += vec3(0.8, 0.85, 1.0) * smoothstep(0.9990, 0.9993, md) * uNight * 1.2;
  if (uNight > 0.01 && d.y > 0.0) { vec3 q = floor(d * 220.0); float st = step(0.9965, h(q)); c += vec3(st) * uNight * (0.6 + 0.4 * h(q + 3.0)); }
  if (d.y < 0.0) c = mix(c, uHor * 0.6, clamp(-d.y * 4.0, 0.0, 1.0));
  c = mix(c, uFogCol, uMist);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Renderer {
  constructor(canvas, settings) {
    this.settings = settings;
    this.canvas = canvas;
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, settings.pixelRatio || 1.5));
    this.gl.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.08, 900);
    this.scene.fog = new THREE.Fog(0x8899aa, 50, 160);
    this.U = {
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) }, uAmb: { value: new THREE.Color(0.5, 0.5, 0.5) },
      uTorch: { value: new THREE.Color(1, 0.7, 0.4) }, uFogCol: { value: new THREE.Color(0.6, 0.7, 0.8) }, uFogNear: { value: 50 }, uFogFar: { value: 160 },
      uPlayer: { value: new THREE.Vector4(0, 0, 0, 0) }, uPlayerCol: { value: new THREE.Color(0.9, 0.65, 0.35) }, uTime: { value: 0 },
      uCutBox: { value: new THREE.Vector4(0, 0, 0, 0) }, uCutY: { value: 9999 },
      uHaze: { value: new THREE.Color(1, 0.8, 0.6) }, uGrade: { value: 1 },
    };
    const mk = (opacity, extra = {}) => new THREE.ShaderMaterial({ vertexShader: TERRAIN_VS, fragmentShader: TERRAIN_FS, uniforms: { ...this.U, uOpacity: { value: opacity } }, ...extra });
    this.matOpaque = mk(1);
    this.matTrans = mk(0.72, { transparent: true, depthWrite: false, defines: { WATER: 1 } });
    this.matCross = mk(1, { side: THREE.DoubleSide });
    this.chunkMeshes = new Map();
    this.terrain = new THREE.Group();
    this.scene.add(this.terrain);
    // Lights for character models (Lambert).
    this.sun = new THREE.DirectionalLight(0xffffff, 1.6);
    this.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x50402a, 0.9);
    this.scene.add(this.sun, this.sun.target, this.hemi);
    this.playerLamp = new THREE.PointLight(0xffb060, 0, 9, 1.4);
    this.scene.add(this.playerLamp);
    this.buildSky();
    this.buildClouds();
    this.buildRain();
    this.flash = 0;
    this.applyLook();
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }
  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.gl.setSize(w, h, false);
    this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  // The film look: filmic tone mapping and a light grade (Settings can turn it off).
  applyLook() {
    const on = this.settings.filmLook !== false;
    this.gl.toneMapping = on ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    this.gl.toneMappingExposure = on ? 1.12 : 1;
    if (this.U) this.U.uGrade.value = on ? 1 : 0;
    for (const m of [this.matOpaque, this.matTrans, this.matCross, this.sky?.material]) if (m) m.needsUpdate = true;
    document.body.classList.toggle('film', on);
  }
  setPixelRatio(r) { this.gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, r)); this.resize(); }

  buildSky() {
    this.skyU = { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunDir: this.U.uSunDir, uSunCol: { value: new THREE.Color() }, uNight: { value: 0 }, uFogCol: this.U.uFogCol, uMist: { value: 0 } };
    const geo = new THREE.SphereGeometry(700, 24, 16);
    this.sky = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: SKY_VS, fragmentShader: SKY_FS, uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, fog: false }));
    this.sky.renderOrder = -10;
    this.sky.frustumCulled = false;
    this.scene.add(this.sky);
  }
  buildClouds() {
    const n = 220;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    this.cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, fog: true });
    this.clouds = new THREE.InstancedMesh(geo, this.cloudMat, n);
    this.clouds.frustumCulled = false;
    this.cloudData = [];
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const c = { x: (hash2(i, 1, 9) - 0.5) * 1400, z: (hash2(i, 2, 9) - 0.5) * 1400, sx: 14 + hash2(i, 3, 9) * 40, sz: 12 + hash2(i, 4, 9) * 30, sy: 3 + hash2(i, 5, 9) * 3, y: 112 + hash2(i, 6, 9) * 10 };
      this.cloudData.push(c);
      m.makeScale(c.sx, c.sy, c.sz); m.setPosition(c.x, c.y, c.z);
      this.clouds.setMatrixAt(i, m);
    }
    this.scene.add(this.clouds);
    this.cloudOffset = 0;
  }
  buildRain() {
    const n = 1400;
    const pos = new Float32Array(n * 6);
    this.rainDrops = [];
    for (let i = 0; i < n; i++) this.rainDrops.push({ x: (Math.random() - 0.5) * 50, y: Math.random() * 30, z: (Math.random() - 0.5) * 50, v: 18 + Math.random() * 8 });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x9ab0c8, transparent: true, opacity: 0.45 }));
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    this.scene.add(this.rain);
  }

  // Environment: time of day (hours, fractional), weather intensities, region effects.
  updateEnv(hours, weather, opts = {}) {
    const a = ((hours - 6) / 24) * Math.PI * 2;
    const sd = new THREE.Vector3(Math.cos(a), Math.sin(a), 0.32).normalize();
    const day = smoothstep(-0.1, 0.22, sd.y);
    const dusk = clamp(1 - Math.abs(sd.y) / 0.28, 0, 1) * smoothstep(-0.25, 0.0, sd.y);
    const rain = weather.rain || 0, cloud = Math.max(weather.cloud || 0, rain), fogW = weather.fog || 0;
    const mist = clamp(Math.max(fogW, opts.mist || 0), 0, 1);
    const nv = opts.nightVision || 0;
    const lightDir = day > 0.05 ? sd : sd.clone().multiplyScalar(-1);
    this.U.uSunDir.value.copy(lightDir);
    const sunCol = new THREE.Color().setRGB(1.0, 0.94, 0.84).lerp(new THREE.Color(1.0, 0.55, 0.3), dusk).multiplyScalar(lerp(0.32, 1.05, day) * (1 - cloud * 0.6));
    if (day < 0.05) sunCol.setRGB(0.26, 0.31, 0.45).multiplyScalar(1 - cloud * 0.7);
    this.U.uSunCol.value.copy(sunCol);
    const amb = new THREE.Color(0.08, 0.09, 0.15).lerp(new THREE.Color(0.58, 0.62, 0.7), day).lerp(new THREE.Color(0.5, 0.5, 0.52).multiplyScalar(0.4 + day * 0.6), cloud * 0.5);
    if (nv) amb.lerp(new THREE.Color(0.32, 0.36, 0.42), nv * (1 - day));
    if (this.flash > 0) amb.lerp(new THREE.Color(1.4, 1.4, 1.6), this.flash);
    this.U.uAmb.value.copy(amb);
    this.U.uTorch.value.setRGB(1.0, 0.68, 0.36).multiplyScalar(0.55 + (1 - day) * 0.75);
    const top = new THREE.Color(0.015, 0.02, 0.05).lerp(new THREE.Color(0.28, 0.5, 0.86), day);
    const hor = new THREE.Color(0.04, 0.05, 0.1).lerp(new THREE.Color(0.68, 0.78, 0.9), day).lerp(new THREE.Color(0.95, 0.52, 0.28), dusk * 0.8);
    const grey = new THREE.Color(0.45, 0.48, 0.52).multiplyScalar(0.25 + 0.75 * day);
    top.lerp(grey, cloud * 0.75); hor.lerp(grey, cloud * 0.6);
    const mistCol = new THREE.Color(0.52, 0.52, 0.55).multiplyScalar(0.2 + 0.8 * day);
    const fogCol = hor.clone().lerp(mistCol, mist);
    if (this.flash > 0) { top.lerp(new THREE.Color(0.9, 0.9, 1), this.flash * 0.6); }
    this.U.uFogCol.value.copy(fogCol);
    this.U.uHaze.value.copy(fogCol).lerp(new THREE.Color(1.0, 0.78, 0.5), clamp(day * (1 - cloud) * 0.5 + dusk * 0.8, 0, 1)).lerp(mistCol, mist * 0.6);
    this.skyU.uTop.value.copy(top); this.skyU.uHor.value.copy(hor);
    this.skyU.uSunCol.value.setRGB(1, 0.85, 0.6).multiplyScalar(day * (1 - cloud * 0.8) + dusk * 0.5);
    this.skyU.uNight.value = (1 - day) * (1 - cloud);
    this.skyU.uMist.value = mist * 0.85;
    const vd = this.viewDist();
    const far = vd * (1 - mist * 0.72) * (1 - rain * 0.3);
    this.U.uFogFar.value = far; this.U.uFogNear.value = far * (mist > 0.3 ? 0.05 : 0.45);
    this.scene.fog.color.copy(fogCol); this.scene.fog.near = this.U.uFogNear.value; this.scene.fog.far = far;
    this.sun.position.copy(lightDir).multiplyScalar(60);
    const gain = this.settings.filmLook !== false ? 1.3 : 1; // tone mapping darkens the lit models; give them back their light
    this.sun.color.copy(sunCol); this.sun.intensity = 1.5 * gain;
    this.hemi.color.copy(amb).multiplyScalar(1.4); this.hemi.groundColor.copy(amb).multiplyScalar(0.55); this.hemi.intensity = 1.2 * gain;
    this.cloudMat.color.copy(new THREE.Color(1, 1, 1).lerp(new THREE.Color(0.55, 0.57, 0.6), cloud)).multiplyScalar(0.25 + 0.75 * day + dusk * 0.2);
    this.clouds.visible = cloud > 0.05 || true;
    this.cloudMat.opacity = 0.45 + cloud * 0.5;
    this.rain.visible = rain > 0.05;
    this.rainAmount = rain;
    this.dayFactor = day;
    this.storm = !!weather.storm;
  }
  viewDist() { return (this.settings.viewDistance || 4) * WORLD.CS + 8; }

  update(dt, time, camPos) {
    this.U.uTime.value = time;
    this.sky.position.copy(camPos);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 3);
    if (this.storm && Math.random() < dt * 0.06) this.flash = 1;
    // clouds drift east and wrap around the camera
    const m = new THREE.Matrix4();
    for (let i = 0; i < this.cloudData.length; i++) {
      const c = this.cloudData[i];
      c.x += dt * 2.2;
      if (c.x - camPos.x > 700) c.x -= 1400; if (c.x - camPos.x < -700) c.x += 1400;
      if (c.z - camPos.z > 700) c.z -= 1400; if (c.z - camPos.z < -700) c.z += 1400;
      m.makeScale(c.sx, c.sy, c.sz); m.setPosition(c.x, c.y, c.z);
      this.clouds.setMatrixAt(i, m);
    }
    this.clouds.instanceMatrix.needsUpdate = true;
    if (this.rain.visible) {
      const p = this.rain.geometry.attributes.position.array;
      const n = Math.floor(this.rainDrops.length * clamp(this.rainAmount, 0.2, 1));
      for (let i = 0; i < this.rainDrops.length; i++) {
        const d = this.rainDrops[i];
        d.y -= d.v * dt;
        if (d.y < -8) { d.y = 22 + Math.random() * 6; d.x = (Math.random() - 0.5) * 50; d.z = (Math.random() - 0.5) * 50; }
        const o = i * 6;
        if (i >= n) { p[o] = p[o + 3] = 0; p[o + 1] = p[o + 4] = -999; p[o + 2] = p[o + 5] = 0; continue; }
        p[o] = camPos.x + d.x; p[o + 1] = camPos.y + d.y; p[o + 2] = camPos.z + d.z;
        p[o + 3] = camPos.x + d.x + 0.1; p[o + 4] = camPos.y + d.y + 0.7; p[o + 5] = camPos.z + d.z;
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
    }
  }

  // box = {x0, z0, x1, z1} in world units, or null to draw everything.
  setCutaway(box, y) {
    if (!box) { this.U.uCutY.value = 9999; this.cut = null; return; }
    this.U.uCutBox.value.set(box.x0, box.z0, box.x1, box.z1); this.U.uCutY.value = y;
    this.cut = { ...box, y };
  }
  setPlayerLight(pos, radius) {
    this.U.uPlayer.value.set(pos.x, pos.y + 1, pos.z, radius);
    this.playerLamp.position.set(pos.x, pos.y + 1.6, pos.z);
    this.playerLamp.intensity = radius > 0 ? 2.2 : 0;
  }

  // Build, rebuild and drop chunk meshes around a point within a time budget.
  updateChunks(world, px, pz, budgetMs = 6) {
    const R = this.settings.viewDistance || 4;
    const pcx = Math.floor(px / WORLD.CS), pcz = Math.floor(pz / WORLD.CS);
    const need = [];
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const cx = pcx + dx, cz = pcz + dz;
      if (cx < 0 || cz < 0 || cx >= WORLD.X / WORLD.CS || cz >= WORLD.Z / WORLD.CS) continue;
      if (dx * dx + dz * dz > (R + 0.5) * (R + 0.5)) continue;
      const k = cx + cz * 64;
      const has = this.chunkMeshes.has(k);
      if (!has || world.dirty.has(k)) need.push({ cx, cz, k, d: dx * dx + dz * dz - (has ? 0 : 1000) });
    }
    need.sort((a, b) => a.d - b.d);
    const t0 = performance.now();
    let built = 0;
    for (const n of need) {
      if (built > 0 && performance.now() - t0 > budgetMs) break;
      this.buildChunk(world, n.cx, n.cz);
      world.dirty.delete(n.k);
      built++;
    }
    for (const [k, g] of this.chunkMeshes) {
      const cx = k % 64, cz = Math.floor(k / 64);
      if (Math.abs(cx - pcx) > R + 1 || Math.abs(cz - pcz) > R + 1) this.dropChunk(k, g);
    }
    return need.length - built;
  }
  buildChunk(world, cx, cz) {
    const k = cx + cz * 64;
    const old = this.chunkMeshes.get(k);
    const m = meshChunk(world, cx, cz);
    const g = new THREE.Group();
    g.position.set(cx * WORLD.CS, 0, cz * WORLD.CS);
    for (const [part, mat] of [['opaque', this.matOpaque], ['trans', this.matTrans], ['cross', this.matCross]]) {
      const d = m[part];
      if (!d) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(d.pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(d.nrm, 3, true));
      geo.setAttribute('acol', new THREE.BufferAttribute(d.col, 3, true));
      geo.setAttribute('lit', new THREE.BufferAttribute(d.lit, 2, true));
      geo.setIndex(new THREE.BufferAttribute(d.idx, 1));
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mat);
      if (part === 'trans') mesh.renderOrder = 2;
      g.add(mesh);
    }
    if (old) this.dropChunk(k, old);
    this.terrain.add(g);
    this.chunkMeshes.set(k, g);
  }
  dropChunk(k, g) {
    this.terrain.remove(g);
    g.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    this.chunkMeshes.delete(k);
  }
  clearChunks() { for (const [k, g] of this.chunkMeshes) this.dropChunk(k, g); }
  render() { this.gl.render(this.scene, this.camera); }
}

export { THREE };

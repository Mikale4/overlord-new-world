// A small live 3D view of one character, for screens over the game (designing the people you make): its own
// little renderer, scene, lights and camera on a canvas in the window. Drag to turn the figure. It stops and frees
// itself when its canvas leaves the page.
import * as THREE from '../../../vendor/three/three.module.min.js';
import { animate, disposeModel } from './models.js';

export class Portrait {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.gl.outputColorSpace = THREE.SRGBColorSpace;
    this.gl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.HemisphereLight(0xfff2dc, 0x4a3a2a, 1.5));
    const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(2, 4, 3); this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x9ab8ff, 0.6); rim.position.set(-3, 2, -2); this.scene.add(rim);
    this.cam = new THREE.PerspectiveCamera(28, 1, 0.05, 60);
    this.yaw = 0.45; this.model = null; this.last = performance.now(); this.alive = true;
    let dragX = null;
    canvas.addEventListener('pointerdown', (e) => { dragX = e.clientX; canvas.setPointerCapture?.(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (dragX == null) return; this.yaw += (e.clientX - dragX) * 0.012; dragX = e.clientX; });
    const up = () => { dragX = null; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    this.frame = this.frame.bind(this);
    requestAnimationFrame(this.frame);
  }
  // Show this model (entities.modelForChar of a character, or humanoid(look)); the old one is freed.
  show(model) {
    if (this.model) { this.scene.remove(this.model); disposeModel(this.model); }
    this.model = model;
    this.scene.add(this.model);
  }
  frame(now) {
    if (!this.canvas.isConnected) return this.dispose();
    const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
    const w = this.canvas.clientWidth || 200, h = this.canvas.clientHeight || 260;
    if (this.canvas.width !== Math.round(w * this.gl.getPixelRatio()) || this.canvas.height !== Math.round(h * this.gl.getPixelRatio())) { this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
    if (this.model) {
      this.model.rotation.y = this.yaw;
      animate(this.model, dt, 'idle');
      const ht = this.model.userData.height || 1.8;
      const dist = ht * 2.05 + 0.35;
      this.cam.position.set(0, ht * 0.6, dist);
      this.cam.lookAt(0, ht * 0.52, 0);
    }
    this.gl.render(this.scene, this.cam);
    requestAnimationFrame(this.frame);
  }
  // A still picture of the figure as it stands now, on a plain backdrop of colour bg: a PNG data URL, w by h pixels.
  snapshot(bg, w = 600, h = 800) {
    const was = { w: this.canvas.width, h: this.canvas.height, pr: this.gl.getPixelRatio(), aspect: this.cam.aspect };
    this.gl.setPixelRatio(1); this.gl.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    this.scene.background = new THREE.Color(bg);
    this.gl.render(this.scene, this.cam);
    const url = this.canvas.toDataURL('image/png');
    this.scene.background = null;
    this.gl.setPixelRatio(was.pr); this.gl.setSize(was.w / was.pr, was.h / was.pr, false);
    this.cam.aspect = was.aspect; this.cam.updateProjectionMatrix();
    return url;
  }
  dispose() {
    this.alive = false;
    if (this.model) { this.scene.remove(this.model); disposeModel(this.model); this.model = null; }
    this.gl.dispose();
    this.gl.forceContextLoss?.();
  }
}

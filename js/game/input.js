// Keyboard, mouse and touch input. Touch: left half = virtual joystick, right half = camera drag.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set(); // keys pressed this frame
    this.move = { x: 0, y: 0 };
    this.look = { dx: 0, dy: 0 };
    this.zoom = 0;
    this.touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    this.joy = null; this.lookTouch = null;
    this.enabled = true;
    this.mouseDown = false;
    this.clicks = [];
    // Esc belongs to the game. The page the game is shown inside (claude.ai's artifact viewer) otherwise takes it
    // and moves the keyboard focus out of the game, so it is caught first, before anything else on the page sees
    // it: here, and earlier still by a few lines at the top of the published page (it calls __gameEsc).
    window.__gameEsc = () => this.pressed.add('Escape');
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); e.stopImmediatePropagation(); window.__gameEsc(); } }, true);
    window.addEventListener('keyup', (e) => { if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'Backspace') e.preventDefault(); // closes a window, like Esc
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
      if (['Tab', ' ', 'ArrowUp', 'ArrowDown'].includes(e.key) && this.enabled) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; this.keys.delete(k); });
    window.addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('mousedown', (e) => { this.mouseDown = true; this.mx = e.clientX; this.my = e.clientY; this.downAt = [e.clientX, e.clientY, performance.now()]; });
    window.addEventListener('mouseup', (e) => {
      if (this.mouseDown && this.downAt) {
        const [x, y, t] = this.downAt;
        if (Math.hypot(e.clientX - x, e.clientY - y) < 6 && performance.now() - t < 400) this.clicks.push({ x: e.clientX, y: e.clientY, button: e.button });
      }
      this.mouseDown = false;
    });
    window.addEventListener('mousemove', (e) => {
      this.hx = e.clientX; this.hy = e.clientY; this.hoverCanvas = e.target === canvas;
      if (!this.mouseDown) return;
      this.look.dx += e.clientX - this.mx; this.look.dy += e.clientY - this.my;
      this.mx = e.clientX; this.my = e.clientY;
    });
    canvas.addEventListener('wheel', (e) => { this.zoom += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
    // Touch
    canvas.addEventListener('touchstart', (e) => this.onTouch(e, 'start'), { passive: false });
    canvas.addEventListener('touchmove', (e) => this.onTouch(e, 'move'), { passive: false });
    canvas.addEventListener('touchend', (e) => this.onTouch(e, 'end'), { passive: false });
    canvas.addEventListener('touchcancel', (e) => this.onTouch(e, 'end'), { passive: false });
    this.joyEl = document.getElementById('joystick');
    this.joyKnob = document.getElementById('joyknob');
    this.pinch = null;
  }
  onTouch(e, phase) {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (phase === 'start') {
        if (t.clientX < window.innerWidth * 0.42 && !this.joy && this.moveEnabled !== false) {
          this.joy = { id: t.identifier, x: t.clientX, y: t.clientY };
          if (this.joyEl) { this.joyEl.style.display = 'block'; this.joyEl.style.left = t.clientX - 60 + 'px'; this.joyEl.style.top = t.clientY - 60 + 'px'; }
        } else if (!this.lookTouch) {
          this.lookTouch = { id: t.identifier, x: t.clientX, y: t.clientY, sx: t.clientX, sy: t.clientY, t: performance.now() };
        } else if (!this.pinch) {
          this.pinch = { id: t.identifier, d: Math.hypot(t.clientX - this.lookTouch.x, t.clientY - this.lookTouch.y) };
        }
      } else if (phase === 'move') {
        if (this.joy && t.identifier === this.joy.id) {
          let dx = t.clientX - this.joy.x, dy = t.clientY - this.joy.y;
          const d = Math.hypot(dx, dy), m = 50;
          if (d > m) { dx *= m / d; dy *= m / d; }
          this.move.x = dx / m; this.move.y = -dy / m;
          if (this.joyKnob) this.joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
        } else if (this.lookTouch && t.identifier === this.lookTouch.id) {
          if (this.pinch) continue;
          this.look.dx += (t.clientX - this.lookTouch.x) * 1.2; this.look.dy += (t.clientY - this.lookTouch.y) * 1.2;
          this.lookTouch.x = t.clientX; this.lookTouch.y = t.clientY;
        } else if (this.pinch && t.identifier === this.pinch.id && this.lookTouch) {
          const d = Math.hypot(t.clientX - this.lookTouch.x, t.clientY - this.lookTouch.y);
          this.zoom += (this.pinch.d - d) * 0.03; this.pinch.d = d;
        }
      } else {
        if (this.joy && t.identifier === this.joy.id) {
          this.joy = null; this.move.x = 0; this.move.y = 0;
          if (this.joyEl) this.joyEl.style.display = 'none';
          if (this.joyKnob) this.joyKnob.style.transform = '';
        } else if (this.lookTouch && t.identifier === this.lookTouch.id) {
          const lt = this.lookTouch;
          if (Math.hypot(t.clientX - lt.sx, t.clientY - lt.sy) < 10 && performance.now() - lt.t < 350) this.clicks.push({ x: t.clientX, y: t.clientY, button: 0, touch: true });
          this.lookTouch = null; this.pinch = null;
        } else if (this.pinch && t.identifier === this.pinch.id) this.pinch = null;
      }
    }
  }
  axis() {
    let x = this.move.x, y = this.move.y;
    if (this.keys.has('w') || this.keys.has('ArrowUp')) y += 1;
    if (this.keys.has('s') || this.keys.has('ArrowDown')) y -= 1;
    if (this.keys.has('a') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('ArrowRight')) x += 1;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    return { x, y, mag: Math.min(1, l) };
  }
  was(k) { return this.pressed.has(k); }
  endFrame() { this.pressed.clear(); this.look.dx = 0; this.look.dy = 0; this.zoom = 0; this.clicks.length = 0; }
  clearMove() { this.move.x = 0; this.move.y = 0; this.joy = null; if (this.joyEl) this.joyEl.style.display = 'none'; }
}

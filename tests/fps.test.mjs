// Settings > Show frame rate (ui/fps.js): off unless you turn it on; then every half second, the frames a second, the
// game's own work a frame, the slowest frame, and the graphics setting in use.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { FpsMeter } = await import('../js/ui/fps.js');
const { DEFAULT_SETTINGS } = await import('../js/game/game.js');

test('the frame rate is hidden unless you turn it on', () => {
  assert.equal(DEFAULT_SETTINGS.showFps, false);
  const s = { ...DEFAULT_SETTINGS }, m = new FpsMeter(() => s);
  for (let t = 0; t < 2000; t += 16) assert.equal(m.frame(t, 4), null);
});

test('turned on, it counts the frames a second, the work a frame and the slowest frame', () => {
  const s = { ...DEFAULT_SETTINGS, showFps: true, graphics: 'fast', pixelRatio: 0.75 }, m = new FpsMeter(() => s);
  let r = null, t = 1000;
  m.frame(t, 0);
  // 20 ms frames (50 a second) with 6 ms of the game's work each, and one stutter of 120 ms
  for (let i = 0; i < 40 && !r; i++) { t += i === 10 ? 120 : 20; r = m.frame(t, 6); }
  assert.ok(r, 'a reading after half a second');
  assert.ok(r.fps >= 40 && r.fps <= 50, `${r.fps} fps`);
  assert.equal(r.work, 6);
  assert.equal(r.worst, 120);
  assert.equal(r.gfx, 'Fast'); assert.equal(r.scale, 0.75);
  // the next half second starts afresh: no stutter in it
  let r2 = null;
  for (let i = 0; i < 40 && !r2; i++) { t += 16; r2 = m.frame(t, 3); }
  assert.ok(r2.fps >= 58 && r2.fps <= 64, `${r2.fps} fps`);
  assert.equal(r2.worst, 16); assert.equal(r2.work, 3);
  // turned off again: nothing, and it starts over when turned back on
  s.showFps = false;
  assert.equal(m.frame(t + 16, 3), null);
  s.showFps = true; s.graphics = 'quality';
  let r3 = null;
  for (let i = 0; i < 40 && !r3; i++) { t += 33; r3 = m.frame(t, 9); }
  assert.ok(r3.fps >= 28 && r3.fps <= 32, `${r3.fps} fps`); assert.equal(r3.gfx, 'Quality');
});

// The Roblox web engine's layout (tools/roblox/js/web/layout.js) against Chromium: each captured screen of the game is
// rebuilt, styled and laid out, and every element's box (getBoundingClientRect) and its client and scroll sizes must
// come out where Chromium put them. Text is measured with the widths Chromium measured for the same screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS, loadScreen, FontBook } from './web_fixture.mjs';
import { Layout } from '../tools/roblox/js/web/layout.js';

const TOL = 1; // px
// parts of the page that are not laid out as boxes the game reads: the shapes inside an icon, and the hidden
// contents of a closed details (Chromium lays those out only when asked)
function skipped(el) {
  for (let p = el.parentNode; p && p.tag; p = p.parentNode) if (p.tag === 'svg') return true;
  for (let p = el; p && p.parentNode; p = p.parentNode) {
    const d = p.parentNode;
    if (d.tag === 'details' && !d.hasAttribute('open') && p.tag !== 'summary') return true;
  }
  return false;
}
function where(el) {
  const p = [];
  for (let x = el; x && x.tag && p.length < 4; x = x.parentNode) {
    const c = x.getAttribute('class');
    p.unshift(x.tag + (x.id ? '#' + x.id : '') + (c ? '.' + c.trim().split(/\s+/)[0] : ''));
  }
  return p.join(' > ');
}

for (const name of SCREENS) {
  test(`layout matches Chromium: ${name}`, () => {
    const { snap, doc, styler, els } = loadScreen(name);
    const fonts = new FontBook(snap);
    const L = new Layout(doc, styler, fonts);
    L.run(snap.w, snap.h);
    const bad = [];
    let checked = 0;
    for (let i = 0; i < els.length; i++) {
      const el = els[i], row = snap.rows[i];
      if (skipped(el)) continue;
      checked++;
      const r = L.rectOf(el);
      const mine = [r.x, r.y, r.width, r.height];
      if (mine.some((v, k) => !(Math.abs(v - row.rect[k]) <= TOL))) bad.push(`${where(el)}: box ${mine.map((v) => v.toFixed(1))} but Chromium ${row.rect.map((v) => v.toFixed(1))}`);
      const b = el._box;
      if (b && b.kind !== 'br' && !(b.kind === 'inline' && !b.atomic)) {
        const m = L.metrics(el);
        const mc = [m.clientWidth, m.clientHeight, m.scrollWidth, m.scrollHeight].map(Math.round);
        if (mc.some((v, k) => Math.abs(v - row.client[k]) > TOL)) bad.push(`${where(el)}: client/scroll ${mc} but Chromium ${row.client}`);
      }
    }
    assert.ok(checked > 40, 'the screen has elements');
    assert.deepEqual(bad.slice(0, 12), [], `${bad.length} of ${checked} elements off`);
  });
}

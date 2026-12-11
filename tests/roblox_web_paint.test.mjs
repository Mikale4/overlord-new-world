// The Roblox web engine's painter (tools/roblox/js/web/paint.js): each captured screen of the game is laid out and
// painted into Roblox GUI objects, which must be ones Roblox takes (finite numbers, colours and transparencies in
// range, gradients of 2 to 20 keypoints from 0 to 1, keys that tell siblings apart) and must show all the screen's text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS, loadScreen, FontBook } from './web_fixture.mjs';
import { Layout } from '../tools/roblox/js/web/layout.js';
import { Painter } from '../tools/roblox/js/web/paint.js';

const UNIT = new Set(['BackgroundTransparency', 'TextTransparency', 'Transparency', 'TextStrokeTransparency', 'ScrollBarImageTransparency']);
const COLOR = new Set(['BackgroundColor3', 'TextColor3', 'Color', 'TextStrokeColor3', 'BorderColor3', 'ScrollBarImageColor3', 'PlaceholderColor3']);
const UDIM2 = new Set(['Position', 'Size', 'CanvasSize']);

function finite(v) {
  if (typeof v === 'number') return Number.isFinite(v);
  if (Array.isArray(v)) return v.every(finite);
  return true;
}
function checkSequence(name, seq, bad, where) {
  if (seq.length < 2 || seq.length > 20) { bad.push(`${where}: ${name} has ${seq.length} keypoints`); return; }
  if (seq[0][0] !== 0 || seq[seq.length - 1][0] !== 1) bad.push(`${where}: ${name} runs ${seq[0][0]}..${seq[seq.length - 1][0]}`);
  for (let i = 1; i < seq.length; i++) if (!(seq[i][0] > seq[i - 1][0])) bad.push(`${where}: ${name} keypoint ${i} not after the one before`);
  for (const k of seq) for (let j = 1; j < k.length; j++) if (!(k[j] >= 0 && k[j] <= 1)) bad.push(`${where}: ${name} value ${k[j]} out of 0..1`);
}
function checkNode(n, bad, where) {
  const here = where + '/' + n.c + ':' + n.k;
  const keys = new Set();
  for (const k of n.kids) {
    if (keys.has(k.c + ':' + k.k)) bad.push(`${here}: two children keyed ${k.c}:${k.k}`);
    keys.add(k.c + ':' + k.k);
  }
  for (const name of Object.keys(n.p)) {
    const v = n.p[name];
    if (!finite(v)) { bad.push(`${here}: ${name} = ${JSON.stringify(v)}`); continue; }
    if (UNIT.has(name) && typeof v === 'number' && !(v >= 0 && v <= 1)) bad.push(`${here}: ${name} = ${v}`);
    if (COLOR.has(name) && Array.isArray(v) && !Array.isArray(v[0]) && v.some((c) => !(c >= 0 && c <= 1))) bad.push(`${here}: ${name} = ${v}`);
    if (UDIM2.has(name) && !(Array.isArray(v) && v.length === 4)) bad.push(`${here}: ${name} is not a UDim2`);
    if ((name === 'Color' || name === 'Transparency') && n.c === 'UIGradient') checkSequence(name, v, bad, here);
    if (name === 'ZIndex' && !(Number.isInteger(v) && v >= 1)) bad.push(`${here}: ZIndex ${v}`);
  }
  for (const k of n.kids) checkNode(k, bad, here);
}
// the letters (not spaces) of a string, counted
function letters(s, into) { for (const ch of s) if (!/\s/.test(ch)) into.set(ch, (into.get(ch) || 0) + 1); }

for (const name of SCREENS) {
  test(`painter makes good Roblox objects: ${name}`, () => {
    const { snap, doc, styler } = loadScreen(name);
    const L = new Layout(doc, styler, new FontBook(snap));
    L.run(snap.w, snap.h);
    const P = new Painter(L, {});
    P.time = 0;
    P.paint();
    P.time = 30;
    const root = P.paint();
    const bad = [];
    checkNode(root, bad, '');
    assert.deepEqual(bad.slice(0, 12), [], `${bad.length} bad properties`);

    // every letter of the text that shows is on a label or in a text box
    const painted = new Map();
    const walk = (n) => { if ((n.c === 'TextLabel' || n.c === 'TextBox') && typeof n.p.Text === 'string') letters(n.p.Text, painted); n.kids.forEach(walk); };
    walk(root);
    const wanted = new Map();
    const shows = (b) => {
      for (let p = b.parent; p && p.cs; p = p.parent) if (p.cs.opacity < 0.01 || P.animated(p) !== undefined) return false;
      return b.cs.visibility === 'visible' && b.cs.color.a > 0.01;
    };
    const texts = (b) => {
      for (const k of b.kids || []) {
        if (k.kind === 'text') { if (k.frags && shows(k)) for (const f of k.frags) letters(f.text, wanted); } else texts(k);
      }
    };
    texts(L.root);
    const missing = [];
    for (const [ch, count] of wanted) if ((painted.get(ch) || 0) < count) missing.push(`${ch} ${painted.get(ch) || 0}/${count}`);
    assert.ok(wanted.size > 5, 'the screen has text');
    assert.deepEqual(missing.slice(0, 12), [], 'letters not painted');
  });
}

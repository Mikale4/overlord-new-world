// The Roblox web engine's page on screen (tools/roblox/js/web/page.js with gui.js), through the reference GUI bridge
// (tools/roblox/js/webgui.js): the painted objects are made once and then only changed where the page changes, and
// the player's mouse, touches, keys and typing come back as the page's own events, as in a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadScreen, FontBook } from './web_fixture.mjs';
import { Page } from '../tools/roblox/js/web/page.js';
import * as bridge from '../tools/roblox/js/webgui.js';

function open(name) {
  bridge.reset();
  const { snap, doc, styler } = loadScreen(name);
  bridge.resize(snap.w, snap.h);
  bridge.poll();
  const page = new Page(doc, styler, new FontBook(snap), bridge, {});
  page.frame(0);
  // the screen's opening animations run their course
  page.frame(5);
  return { page, doc };
}
const centre = (page, el) => { const r = page.rectOf(el); return [r.left + r.width / 2, r.top + r.height / 2]; };
function click(page, el, button = 0) {
  const [x, y] = centre(page, el);
  bridge.push(['move', x, y]);
  bridge.push(['down', x, y, button]);
  bridge.push(['up', x, y, button]);
  page.frame(0.016);
}
function count(nodes) { let n = 0; const walk = (k) => { n++; k.kids.forEach(walk); }; nodes.forEach(walk); return n; }
function find(nodes, pred) { for (const k of nodes) { if (pred(k)) return k; const f = find(k.kids, pred); if (f) return f; } return null; }

test('the painting becomes objects once, then changes only where the page does', () => {
  const { page, doc } = open('settings');
  const made = bridge.count();
  assert.ok(made > 100, `${made} objects`);
  assert.equal(count(bridge.dump()), made, 'every object is in the one tree');
  assert.equal(page.render(), 0, 'nothing changed: nothing to do');
  page.frame(0.016);
  assert.equal(bridge.count(), made);
  // one word of text changes: a few objects change
  const label = [...doc.querySelectorAll('label')].find((l) => /Invert camera/.test(l.textContent));
  const t = [...label.childNodes].find((n) => n.nodeType === 3 && /Invert/.test(n.data));
  t.data = t.data.replace('Invert', 'Flip');
  page.frame(0.016);
  assert.ok(page.gui.ops > 0 && page.gui.ops < 30, `${page.gui.ops} changes for one word`);
  assert.ok(find(bridge.dump(), (k) => k.c === 'TextLabel' && /Flip camera/.test(k.p.Text)), 'the new words are on screen');
  // a whole part of the page goes: its objects go too (the bridge throws if a parent goes before its children)
  const panel = doc.querySelector('.modal, .panel, #settings') || doc.body.firstElementChild;
  panel.remove();
  page.frame(0.016);
  assert.ok(bridge.count() < made / 2, `${bridge.count()} objects left of ${made}`);
});

test('mouse: hover, click a checkbox, drag a range, pick from a select', () => {
  const { page, doc } = open('settings');
  const box = doc.querySelector('input[type=checkbox]');
  const was = box.checked;
  let changes = 0;
  box.addEventListener('change', () => changes++);
  click(page, box);
  assert.equal(box.checked, !was, 'the click ticks it');
  assert.equal(changes, 1);
  assert.equal(doc.hoverEl, box, 'the mouse is over it');

  const range = doc.querySelector('input[type=range]');
  const r = page.rectOf(range);
  let inputs = 0, rangeChanges = 0;
  range.addEventListener('input', () => inputs++);
  range.addEventListener('change', () => rangeChanges++);
  bridge.push(['down', r.left + 1, r.top + r.height / 2, 0]);
  bridge.push(['move', r.right - 1, r.top + r.height / 2]);
  bridge.push(['up', r.right - 1, r.top + r.height / 2, 0]);
  page.frame(0.016);
  assert.equal(Number(range.value), Number(range.getAttribute('max') ?? 100), 'dragged to the end');
  assert.ok(inputs >= 1);
  assert.equal(rangeChanges, 1);

  const sel = doc.querySelector('select');
  const before = sel.selectedIndex;
  const want = before === 0 ? 1 : 0;
  let selChanges = 0;
  sel.addEventListener('change', () => selChanges++);
  click(page, sel);
  const list = find(bridge.dump(), (k) => k.name === 'dropdown');
  assert.ok(list, 'the list is open');
  const row = list.kids.find((k) => k.name === 'o' + want);
  const x = list.p.Position[1] + 10, y = list.p.Position[3] + row.p.Position[3] + row.p.Size[3] / 2;
  bridge.push(['down', x, y, 0]);
  bridge.push(['up', x, y, 0]);
  page.frame(0.016);
  assert.equal(sel.selectedIndex, want);
  assert.equal(selChanges, 1);
  assert.ok(!find(bridge.dump(), (k) => k.name === 'dropdown'), 'the list is closed');
});

test('touch: a tap clicks, a drag does not', () => {
  const { page, doc } = open('title');
  const b = [...doc.querySelectorAll('button')].find((e) => page.rectOf(e).width > 0);
  let clicks = 0;
  b.addEventListener('click', () => clicks++);
  const [x, y] = centre(page, b);
  bridge.push(['touch', 'start', 1, x, y]);
  bridge.push(['touch', 'end', 1, x + 2, y]);
  page.frame(0.016);
  assert.equal(clicks, 1);
  bridge.push(['touch', 'start', 2, x, y]);
  bridge.push(['touch', 'move', 2, x + 40, y]);
  bridge.push(['touch', 'end', 2, x + 40, y]);
  page.frame(0.016);
  assert.equal(clicks, 1, 'a finger that moved did not tap');
});

test('typing in a text box and pressing keys', () => {
  const { page, doc } = open('create0');
  const input = doc.querySelector('input');
  click(page, input);
  assert.equal(doc.activeElement, input, 'a click focuses it');
  const id = page.gui.idOf(input, 'TextBox');
  assert.ok(id > 0, 'it is a TextBox');
  const seen = [];
  input.addEventListener('input', () => seen.push('input:' + input.value));
  input.addEventListener('change', () => seen.push('change:' + input.value));
  bridge.push(['focus', id]);
  bridge.push(['text', id, 'Mira']);
  bridge.push(['blur', id, false]);
  page.frame(0.016);
  assert.deepEqual(seen, ['input:Mira', 'change:Mira']);
  assert.notEqual(doc.activeElement, input, 'done typing');
  const keys = [];
  doc.window.addEventListener('keydown', (e) => keys.push(e.key + '/' + e.code));
  bridge.push(['key', true, 'w', 'KeyW', false, false, false, false]);
  bridge.push(['key', false, 'w', 'KeyW', false, false, false, false]);
  page.frame(0.016);
  assert.deepEqual(keys, ['w/KeyW']);
});

test('scrolling a list by the player and by the page', () => {
  const { page, doc } = open('menu-char');
  const box = [...doc.querySelectorAll('*')].find((e) => e._box && e._box.scroll && e.scrollHeight > e.clientHeight + 20);
  assert.ok(box, 'something scrolls');
  const id = page.gui.idOf(box, 'ScrollingFrame');
  assert.ok(id > 0);
  let scrolls = 0;
  box.addEventListener('scroll', () => scrolls++);
  bridge.push(['scroll', id, 0, 30]);
  page.frame(0.016);
  assert.equal(box.scrollTop, 30);
  assert.equal(scrolls, 1);
  const ops = page.gui.ops;
  assert.ok(ops < 10, `the frame the player scrolled sets little (${ops})`);
  box.scrollTop = 0;
  page.frame(0.016);
  assert.equal(box.scrollTop, 0);
  assert.deepEqual(find(bridge.dump(), (k) => k.id === id).p.CanvasPosition, [0, 0], 'the page scrolled it back');
});

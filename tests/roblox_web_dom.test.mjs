// The Roblox web engine's page model (tools/roblox/js/web: html.js, selector.js, dom.js) behaves as a browser's does
// for what the game's screens use.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Document, Event } from '../tools/roblox/js/web/dom.js';

const page = (html) => { const d = new Document(); d.body.innerHTML = html; return d; };

test('parsing and writing HTML: attributes, entities, void elements, the tag soup browsers mend', () => {
  const d = page('<div class="a b" data-tab="inv" id=x>Gold &amp; silver&nbsp;&middot; &#8594; &#x2665;<br><img src="i.png" alt=y><input disabled value="5"></div>');
  const x = d.getElementById('x');
  assert.equal(x.textContent, 'Gold & silver · → ♥');
  assert.equal(x.children.length, 3);
  assert.equal(x.dataset.tab, 'inv');
  assert.equal(x.getAttribute('data-tab'), 'inv');
  assert.ok(x.querySelector('input').disabled);
  assert.equal(x.outerHTML, '<div class="a b" id="x" data-tab="inv">Gold &amp; silver&nbsp;· → ♥<br><img src="i.png" alt="y"><input disabled="" value="5"></div>'.replace('disabled=""', 'disabled'));
  // <li> closes the open <li>; <tr> in a table gets its tbody; <p> closes at a block
  const d2 = page('<ul><li>one<li>two</ul><table class="stats"><tr><td>a<td>b</tr></table><p>para<div>block</div>');
  assert.equal(d2.querySelectorAll('li').length, 2);
  assert.equal(d2.querySelector('li').textContent, 'one');
  assert.ok(d2.querySelector('table > tbody > tr > td'));
  assert.equal(d2.querySelectorAll('td').length, 2);
  assert.equal(d2.querySelector('p').textContent, 'para');
  assert.equal(d2.querySelector('div').parentElement.tagName, 'BODY');
  // svg keeps its case; textarea is raw text
  const d3 = page('<svg class="ic" viewBox="0 0 16 16"><path d="M1 1L2 2"/></svg><textarea>\n<b>not bold</b></textarea>');
  assert.equal(d3.querySelector('svg').getAttribute('viewBox'), '0 0 16 16');
  assert.equal(d3.querySelector('textarea').value, '<b>not bold</b>');
});

test('selectors: :scope, combinators, :not, attributes, nth-child, closest and matches', () => {
  const d = page(`<div class="modal menu"><div class="tabs"><button class="tab on" data-tab="char">C</button><button class="tab" data-tab="inv">I</button>
    <button class="tab x" data-close>×</button></div><div class="mtoasts"><div class="toast">a</div><div class="toast out">b</div></div>
    <div class="tabbody"><table><tr><td>1</td><td>2</td><td>3</td></tr></table></div></div>`);
  const m = d.querySelector('.modal');
  assert.equal(m.querySelectorAll(':scope > .mtoasts > .toast:not(.out)').length, 1);
  assert.equal(m.querySelectorAll(':scope > .toast').length, 0);
  assert.equal(d.querySelectorAll('.tab[data-tab]').length, 2);
  assert.equal(d.querySelector('[data-tab="inv"]').textContent, 'I');
  assert.equal(d.querySelectorAll('td:nth-child(odd)').length, 2);
  assert.equal(d.querySelector('.tabs + .mtoasts').className, 'mtoasts');
  assert.equal(d.querySelectorAll('.tabs ~ div').length, 2);
  assert.equal(d.querySelector('td').closest('.modal'), m);
  assert.ok(d.querySelector('.tab.x').matches('button[data-close], .nothing'));
  assert.throws(() => d.querySelector('..bad'));
});

test('classList, dataset, style and the attributes they mirror', () => {
  const d = page('<div class="hud hidden" style="width: 40%; color: red"></div>');
  const e = d.querySelector('.hud');
  e.classList.remove('hidden');
  e.classList.add('on', 'x');
  assert.equal(e.className, 'hud on x');
  assert.equal(e.classList.toggle('on'), false);
  assert.ok(!e.classList.contains('on'));
  assert.equal(e.style.width, '40%');
  e.style.transform = 'translateX(-50%)';
  e.style.setProperty('--hp', '30%');
  assert.equal(e.style.getPropertyValue('--hp'), '30%');
  assert.match(e.getAttribute('style'), /transform: translateX\(-50%\)/);
  e.dataset.tab = 'map';
  assert.ok(d.querySelector('[data-tab=map]'));
  const v = d.version;
  e.style.width = '10%';
  assert.ok(d.checkStyles(), 'a style written as a field is noticed');
  assert.ok(d.version > v);
  assert.ok(!d.checkStyles());
});

test('events: capture then target then bubble; stopPropagation; on* handlers; once', () => {
  const d = page('<div id="a"><button id="b">x</button></div>');
  const a = d.getElementById('a'), b = d.getElementById('b'), log = [];
  d.addEventListener('click', () => log.push('doc capture'), true);
  a.addEventListener('click', () => log.push('a bubble'));
  a.addEventListener('click', () => log.push('a capture'), true);
  b.onclick = () => log.push('b on');
  b.addEventListener('click', () => log.push('b once'), { once: true });
  d.window.addEventListener('click', () => log.push('window bubble'));
  b.click();
  assert.deepEqual(log, ['doc capture', 'a capture', 'b once', 'b on', 'a bubble', 'window bubble']);
  log.length = 0;
  b.addEventListener('click', (e) => e.stopPropagation());
  b.click();
  assert.deepEqual(log, ['doc capture', 'a capture', 'b on']);
});

test('form controls: inputs, checkboxes in labels, radios, selects, details and submit', () => {
  const d = page(`<form id="f"><label class="chk"><input type="checkbox" id="c"> Detailed people</label>
    <input type="radio" name="r" value="1" checked><input type="radio" name="r" value="2">
    <select id="s"><option value="a">A</option><option value="b" selected>B</option><option>C</option></select>
    <input id="t" value="start"><input type="range" id="g" min="0" max="10" step="1">
    <details id="d"><summary>More</summary><p>hidden</p></details><button>Go</button></form>`);
  const c = d.getElementById('c'), changes = [];
  c.addEventListener('change', () => changes.push(c.checked));
  d.querySelector('label.chk').click();
  assert.equal(c.checked, true);
  d.querySelector('label.chk').click();
  assert.deepEqual(changes, [true, false]);
  const [r1, r2] = d.querySelectorAll('input[type=radio]');
  r2.click();
  assert.ok(!r1.checked && r2.checked);
  assert.ok(d.querySelector('input:checked') === r2);
  const s = d.getElementById('s');
  assert.equal(s.value, 'b');
  assert.equal(s.selectedIndex, 1);
  s.value = 'C';
  assert.equal(s.selectedIndex, 2);
  assert.equal(s.options[2].value, 'C');
  const t = d.getElementById('t');
  t.value = 'typed';
  assert.equal(t.value, 'typed');
  assert.equal(t.getAttribute('value'), 'start');
  const g = d.getElementById('g');
  assert.equal(g.value, '5');
  g.value = 12.4;
  assert.equal(g.value, '10');
  const det = d.getElementById('d');
  let toggled = 0;
  det.addEventListener('toggle', () => toggled++);
  d.querySelector('summary').click();
  assert.ok(det.open);
  d.runQueue();
  assert.equal(toggled, 1);
  let submitted = 0;
  d.getElementById('f').onsubmit = (e) => { e.preventDefault(); submitted++; };
  d.querySelector('button').click();
  assert.equal(submitted, 1);
  const ev = new Event('keydown', { bubbles: true, cancelable: true });
  ev.key = 'Enter';
  t.dispatchEvent(ev);
  assert.equal(submitted, 2, 'Enter in a text box submits its form');
});

test('a disabled button takes no clicks; focus and activeElement', () => {
  const d = page('<button id="b" disabled>x</button><input id="i">');
  let n = 0;
  d.getElementById('b').addEventListener('click', () => n++);
  d.getElementById('b').click();
  assert.equal(n, 0);
  assert.equal(d.activeElement, d.body);
  d.getElementById('i').focus();
  assert.equal(d.activeElement, d.getElementById('i'));
  assert.ok(d.querySelector('input:focus'));
});

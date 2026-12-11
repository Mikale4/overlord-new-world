// The Roblox web engine's cascade (tools/roblox/js/web/css.js) gives every element of the game's real screens the
// style Chromium gives it: the screens were captured in Chromium (tools/roblox/webcapture.mjs) with each element's
// computed style.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS, loadScreen, captured, CASCADE_PROPS, engineText, sameValue, pathOf } from './web_fixture.mjs';

for (const name of SCREENS) {
  test(`the ${name} screen styles as in Chromium`, () => {
    const { snap, styler, els, doc } = loadScreen(name);
    assert.equal(els.length, snap.rows.length, 'the same elements as the captured page');
    for (let i = 0; i < els.length; i++) assert.equal(els[i].tag, snap.rows[i].tag, `element ${i}`);
    styler.computeTree(doc.documentElement);
    const bad = [];
    for (let i = 0; i < els.length; i++) {
      const cs = els[i]._cs;
      if (!cs) continue; // inside a display:none subtree
      if (captured(snap, i, 'display') === 'none' && cs.display === 'none') continue;
      for (const p of CASCADE_PROPS) {
        if (snap.rows[i].anim && (p === 'opacity' || p === 'transform')) continue; // in motion when captured
        const mine = engineText(cs, p), theirs = captured(snap, i, p);
        if (!sameValue(p, mine, theirs)) bad.push(`${pathOf(els[i])} ${p}: engine ${mine}, Chromium ${theirs}`);
      }
      // ::before and ::after: the same ones exist
      const ps = snap.rows[i].pseudo || {};
      for (const [k, own] of [['::before', els[i]._before], ['::after', els[i]._after]]) {
        if (!!ps[k] !== !!own) bad.push(`${pathOf(els[i])} ${k}: engine ${own ? 'has it' : 'none'}, Chromium ${ps[k] ? ps[k].content : 'none'}`);
      }
    }
    assert.deepEqual(bad.slice(0, 40), [], `${bad.length} differences`);
  });
}

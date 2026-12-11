// Plays the Roblox place outside Roblox, as a check before opening it in Studio:
//   node tools/roblox/playtest.mjs [place.rbxlx] [--side server|client] [--seconds N] [--endless] [--inputs plan.luau]
// (--endless: the scripts run on for good, as a client's frame loop does; stopping them after N seconds is no failure)
// With no file it builds the place first (tools/roblox/place.mjs). It reads the place's instance tree and scripts out
// of the .rbxlx and runs them in tools/roblox/test/studio.luau, a small stand-in for Studio's Play button, under the
// Luau runner (tools/roblox/luaurun.cpp; set LUAURUN, default tools/roblox/bin/luaurun). Exits 1 if a script errors
// or runs long enough without yielding that Roblox would stop it.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); if (i < 0) return dflt; const v = args[i + 1]; args.splice(i, 2); return v; };
const side = opt('--side', 'server');
const seconds = opt('--seconds', '600');
const endless = args.includes('--endless');
const inputs = opt('--inputs', null); // a plan of presses and pointer moves (a Luau file returning function(api)), for the client
if (endless) args.splice(args.indexOf('--endless'), 1);
const runner = process.env.LUAURUN || path.join(here, 'bin/luaurun');
if (!fs.existsSync(runner)) { console.error(`No Luau runner at ${runner}. Build tools/roblox/luaurun.cpp (see its header) or set LUAURUN.`); process.exit(2); }

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'overlord-playtest-'));
let place = args[0];
if (!place) {
  place = path.join(tmp, 'place.rbxlx');
  execFileSync(process.execPath, [path.join(here, 'place.mjs'), place], { stdio: 'inherit' });
}
const xml = fs.readFileSync(place, 'utf8');

// the instance tree: only what place.mjs writes (Item, Name, Source, Disabled)
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const top = [];
const stack = [{ children: top }];
let src = null;
let nSrc = 0;
const re = /<!\[CDATA\[([\s\S]*?)\]\]>|<Item class="([^"]+)"[^>]*>|<\/Item>|<string name="Name">([^<]*)<\/string>|<ProtectedString name="Source">|<\/ProtectedString>|<bool name="Disabled">(true|false)<\/bool>/g;
for (const m of xml.matchAll(re)) {
  const node = stack.at(-1);
  if (m[1] !== undefined) { if (src !== null) src += m[1]; }
  else if (m[2]) { const n = { class: m[2], children: [] }; node.children.push(n); stack.push(n); }
  else if (m[0] === '</Item>') stack.pop();
  else if (m[3] !== undefined) node.name = unesc(m[3]);
  else if (m[0].startsWith('<ProtectedString')) src = '';
  else if (m[0] === '</ProtectedString>') { const f = path.join(tmp, `src${++nSrc}.luau`); fs.writeFileSync(f, src); node.source = f; src = null; }
  else if (m[4]) node.disabled = m[4] === 'true';
}
if (stack.length !== 1) { console.error(`${place}: unbalanced <Item> tags`); process.exit(2); }

const luaStr = (s) => '"' + s.replace(/[\\"\x00-\x1f]/g, (c) => c === '\\' ? '\\\\' : c === '"' ? '\\"' : `\\${c.charCodeAt(0)}`) + '"';
const lua = (n) => `{class=${luaStr(n.class)},name=${luaStr(n.name ?? n.class)}${n.source ? `,source=${luaStr(n.source)}` : ''}${n.disabled ? ',disabled=true' : ''},children={${n.children.map(lua).join(',')}}}`;
const manifest = path.join(tmp, 'manifest.luau');
fs.writeFileSync(manifest, `return {${top.map(lua).join(',\n')}}\n`);

const r = spawnSync(runner, [path.join(here, 'test/studio.luau'), manifest, side, seconds, endless ? 'endless' : 'once', ...(inputs ? [path.resolve(inputs)] : [])], { stdio: 'inherit' });
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(r.status ?? 1);

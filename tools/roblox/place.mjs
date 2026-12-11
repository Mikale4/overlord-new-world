// Builds the Roblox place: node tools/roblox/place.mjs [out.rbxlx]   (default build/OverlordNewWorld.rbxlx)
// Open the file in Roblox Studio (File > Open from File). It holds:
//   ReplicatedStorage.Overlord.Boot     starts the runtime (tools/roblox/roblox/Boot.luau)
//   ReplicatedStorage.Overlord.Bridge   the renderer's calls over Roblox's Instances (tools/roblox/roblox/Bridge.luau)
//   ReplicatedStorage.Overlord.WebGui   the page's screens as GUI objects, and the player's input (tools/roblox/roblox/WebGui.luau)
//   ReplicatedStorage.Overlord.PageFiles  the web build's index.html and css/game.css, as text for the web engine
//   ReplicatedStorage.Overlord.Runtime  the runtime's parts (tools/roblox/runtime)
//   ReplicatedStorage.Overlord.Modules  the game translated to Luau, one folder per directory
//   ReplicatedFirst.Loading             the loading screen and its game (Loading.luau, with CoinRush.luau inside)
//   ReplicatedFirst.LoadingScreen       puts it up first thing (LoadingScreen.client.luau)
//   ServerScriptService.Overlord        the server's script (tools/roblox/roblox/Server.server.luau)
//   StarterPlayer.StarterPlayerScripts.Overlord  the player's script (tools/roblox/roblox/Client.client.luau)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTo } from './build.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const outFile = path.resolve(process.argv[2] || path.join(root, 'build/OverlordNewWorld.rbxlx'));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'overlord-place-'));
const r = buildTo(tmp, { three: true });
if (r.failed.length) { console.error(r.failed.join('\n')); process.exit(1); }

let ref = 0;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// CDATA cannot hold "]]>": split it across two sections
const cdata = (s) => `<![CDATA[${s.split(']]>').join(']]]]><![CDATA[>')}]]>`;
function item(cls, name, props = '', children = []) {
  return `<Item class="${cls}" referent="RBX${(++ref).toString(16).toUpperCase().padStart(8, '0')}"><Properties><string name="Name">${esc(name)}</string>${props}</Properties>${children.join('')}</Item>`;
}
const script = (cls, name, source) => item(cls, name, `<ProtectedString name="Source">${cdata(source)}</ProtectedString>${cls === 'ModuleScript' ? '' : '<bool name="Disabled">false</bool>'}`);
const read = (p) => fs.readFileSync(p, 'utf8');

// the translated modules as a tree of folders
const tree = {};
for (const id of r.ids.sort()) {
  const parts = id.split('/');
  let node = tree;
  for (const p of parts.slice(0, -1)) node = node[p] ||= {};
  node[parts.at(-1)] = path.join(tmp, id + '.luau');
}
const folder = (name, node) => item('Folder', name, '', Object.keys(node).sort().map((k) => typeof node[k] === 'string' ? script('ModuleScript', k, read(node[k])) : folder(k, node[k])));

const runtimeDir = path.join(here, 'runtime');
const runtime = ['init', 'core', 'regex', 'json', 'globals', 'webapi'].map((n) => script('ModuleScript', n, read(path.join(runtimeDir, n + '.luau'))));
const rb = (f) => read(path.join(here, 'roblox', f));
// text as a Luau long string: a level of = signs the text does not close, and a newline first (Luau drops a long
// string's first newline, so the text's own first character is kept)
const long = (text) => { let n = 0; while (text.includes(']' + '='.repeat(n) + ']')) n++; const eq = '='.repeat(n); return `[${eq}[\n${text}]${eq}]`; };
const pageFiles = '-- The web build\'s page, as the web engine (tools/roblox/js/webmain.js) reads it. Written by tools/roblox/place.mjs.\n'
  + `return {\n\thtml = ${long(read(path.join(root, 'index.html')))},\n\tcss = ${long(read(path.join(root, 'css/game.css')))},\n}\n`;

const xml = '<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">'
  + item('ReplicatedStorage', 'ReplicatedStorage', '', [
    item('Folder', 'Overlord', '', [
      script('ModuleScript', 'Boot', rb('Boot.luau')),
      script('ModuleScript', 'Bridge', rb('Bridge.luau')),
      script('ModuleScript', 'WebGui', rb('WebGui.luau')),
      script('ModuleScript', 'PageFiles', pageFiles),
      item('Folder', 'Runtime', '', runtime),
      folder('Modules', tree),
    ]),
  ])
  // no Roblox character: the game draws and moves its own people (and the world has no ground at Roblox's origin)
  + item('Players', 'Players', '<bool name="CharacterAutoLoads">false</bool>')
  // shadows from the sun (ShadowMap)
  + item('Lighting', 'Lighting', '<token name="Technology">3</token><bool name="GlobalShadows">true</bool>')
  // the loading screen: up first, with its game (Coin Rush), until the player's script says the world is ready
  + item('ReplicatedFirst', 'ReplicatedFirst', '', [
    script('ModuleScript', 'Loading', rb('Loading.luau')).replace('</Item>', '') + script('ModuleScript', 'CoinRush', rb('CoinRush.luau')) + '</Item>',
    script('LocalScript', 'LoadingScreen', rb('LoadingScreen.client.luau')),
  ])
  + item('ServerScriptService', 'ServerScriptService', '', [script('Script', 'Overlord', rb('Server.server.luau'))])
  + item('StarterPlayer', 'StarterPlayer', '', [item('StarterPlayerScripts', 'StarterPlayerScripts', '', [script('LocalScript', 'Overlord', rb('Client.client.luau'))])])
  + '</roblox>\n';

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, xml);
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`wrote ${path.relative(process.cwd(), outFile)}: ${r.ids.length} modules, ${(xml.length / 1048576).toFixed(1)} MB`);

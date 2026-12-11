// JS → Luau translator for the Roblox port (see docs/ROBLOX.md).
// The web game's JavaScript stays the one source of the rules; this turns each ES module into a Luau ModuleScript that
// runs on the JS-semantics runtime in runtime/JSRuntime.luau. Conventions:
//  * every function takes `this` first: f(a) -> f(nil, a); o.m(a) -> o:m(a); arrows take a dummy `__` and use the outer this
//  * arrays are 0-based tables with a raw `length` field; objects keep insertion order (runtime ObjMT)
//  * undefined and null are both nil
//  * a module chunk returns function(__R, exports); imports are live (`__mN.name`)
import { parse } from './vendor/acorn.mjs';

const LUA_KW = new Set('and break do else elseif end false for function if in local nil not or repeat return then true until while continue goto'.split(' '));
const RESERVED = new Set([...LUA_KW, ...('export type typeof math string table bit32 utf8 coroutine debug os buffer task select pairs ipairs next ' +
  'setmetatable getmetatable rawget rawset rawequal rawlen error pcall xpcall tostring tonumber print require unpack assert newproxy ' +
  'collectgarbage gcinfo getfenv setfenv loadstring game workspace script plugin shared delay spawn wait tick time elapsedTime Instance ' +
  'Vector3 Vector2 CFrame Color3 Enum UDim UDim2 Ray BrickColor TweenInfo DateTime Random _G _VERSION exports').split(' ')]);
// Method names that strings, numbers or functions also answer to: a call through an unknown receiver dispatches at run time.
const CONFLICT = new Set(('at charAt charCodeAt codePointAt concat endsWith includes indexOf lastIndexOf localeCompare match matchAll normalize ' +
  'padEnd padStart repeat replace replaceAll search slice split startsWith substring substr toLowerCase toUpperCase toLocaleLowerCase ' +
  'toLocaleUpperCase trim trimStart trimEnd toString valueOf toFixed toPrecision toLocaleString call apply bind').split(' '));
const PREDICATE = new Set('some every find findIndex findLast findLastIndex filter'.split(' '));
const ARRAY_HAS = new Set('at concat includes indexOf lastIndexOf slice toString valueOf toLocaleString'.split(' '));
const MATH_FN = { floor: 'math.floor', ceil: 'math.ceil', abs: 'math.abs', sqrt: 'math.sqrt', sin: 'math.sin', cos: 'math.cos', tan: 'math.tan',
  asin: 'math.asin', acos: 'math.acos', atan: 'math.atan', atan2: 'math.atan2', exp: 'math.exp', sign: 'math.sign' } // not random: tests swap Math.random for a fixed roll;
const MATH_CONST = { PI: 'math.pi', E: String(Math.E), LN2: String(Math.LN2), LN10: String(Math.LN10), LOG2E: String(Math.LOG2E),
  LOG10E: String(Math.LOG10E), SQRT2: String(Math.SQRT2), SQRT1_2: String(Math.SQRT1_2) };
const RET_ARR = new Set('map filter flatMap flat split sort reverse toSorted toReversed splice'.split(' '));
const RET_STR = new Set('join toFixed toUpperCase toLowerCase trim trimStart trimEnd padStart padEnd repeat replace replaceAll substring substr charAt toPrecision localeUpper normalize'.split(' '));
const RET_NUM = new Set('indexOf lastIndexOf findIndex findLastIndex charCodeAt codePointAt localeCompare push unshift'.split(' '));
const RET_BOOL = new Set('includes some every has startsWith endsWith test isArray isFinite isInteger isNaN hasOwnProperty'.split(' '));

export function mangle(name) {
  let s = name.replace(/\$/g, '_S_').replace(/[^A-Za-z0-9_]/g, ch => '_u' + ch.codePointAt(0).toString(16) + '_');
  if (RESERVED.has(s) || s.startsWith('__')) s += '_j';
  return s;
}
const isLuaName = s => /^[A-Za-z_][A-Za-z0-9_]*$/.test(s) && !LUA_KW.has(s);
export function luaStr(s) {
  let out = '"';
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (ch === '"') out += '\\"'; else if (ch === '\\') out += '\\\\'; else if (ch === '\n') out += '\\n'; else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t'; else if (c < 32 || c === 127) out += '\\' + String(c).padStart(3, '0');
    else if (c >= 0xD800 && c <= 0xDFFF) out += '\\u{FFFD}'; else out += ch;
  }
  return out + '"';
}
function luaNum(n) {
  if (Number.isNaN(n)) return '(0/0)';
  if (!Number.isFinite(n)) return n > 0 ? 'math.huge' : '(-math.huge)';
  if (Object.is(n, -0)) return '(-0)';
  const s = String(n);
  return n < 0 ? `(${s})` : s;
}
// A JS property key as the runtime stores it: canonical numeric strings become numbers.
function keyValue(k) {
  if (typeof k === 'number') return k;
  const n = Number(k);
  if (k !== '' && String(n) === k) return n;
  return k;
}
const keyCode = k => typeof k === 'number' ? luaNum(k) : luaStr(k);
const fieldKey = k => typeof k === 'number' ? `[${luaNum(k)}]` : isLuaName(k) ? k : `[${luaStr(k)}]`;
const propOf = (obj, name) => isLuaName(name) ? `${obj}.${name}` : `${obj}[${luaStr(name)}]`;

class Unsupported extends Error {}
class Tier1Fail extends Error {}

class Scope {
  constructor(parent, kind) { this.parent = parent; this.kind = kind; this.vars = new Map(); }
  find(name) { for (let s = this; s; s = s.parent) { const b = s.vars.get(name); if (b) return b; } return null; }
}

// Does a subtree contain a function (closure) node?
function hasFunction(node) {
  let found = false;
  const visit = n => {
    if (found || !n || typeof n.type !== 'string') return;
    if (/Function|Class/.test(n.type) && n.type !== 'ClassBody') { found = true; return; }
    for (const k in n) { const v = n[k]; if (k === 'loc' || k === 'start' || k === 'end') continue; if (Array.isArray(v)) v.forEach(visit); else if (v && typeof v.type === 'string') visit(v); }
  };
  visit(node); return found;
}
// Names referenced inside closures within a subtree.
function namesInClosures(node, names) {
  const hit = new Set();
  const visit = (n, inFn) => {
    if (!n || typeof n.type !== 'string') return;
    const fn = inFn || /Function/.test(n.type);
    if (fn && n.type === 'Identifier' && names.has(n.name)) hit.add(n.name);
    for (const k in n) { const v = n[k]; if (k === 'loc') continue; if (Array.isArray(v)) v.forEach(x => visit(x, fn)); else if (v && typeof v.type === 'string') visit(v, fn); }
  };
  visit(node, false); return hit;
}
function walkAll(node, f) {
  const visit = n => { if (!n || typeof n.type !== 'string') return; f(n); for (const k in n) { const v = n[k]; if (k === 'loc') continue; if (Array.isArray(v)) v.forEach(visit); else if (v && typeof v.type === 'string') visit(v); } };
  visit(node);
}
// Pattern identifiers.
function patternNames(p, out = []) {
  if (!p) return out;
  if (p.type === 'Identifier') out.push(p.name);
  else if (p.type === 'ObjectPattern') p.properties.forEach(q => patternNames(q.type === 'RestElement' ? q.argument : q.value, out));
  else if (p.type === 'ArrayPattern') p.elements.forEach(q => patternNames(q, out));
  else if (p.type === 'AssignmentPattern') patternNames(p.left, out);
  else if (p.type === 'RestElement') patternNames(p.argument, out);
  return out;
}
// `var` names of a function body (not inside nested functions).
function varNames(body) {
  const out = [];
  const visit = n => {
    if (!n || typeof n.type !== 'string') return;
    if (/Function/.test(n.type)) return;
    if (n.type === 'VariableDeclaration' && n.kind === 'var') n.declarations.forEach(d => patternNames(d.id, out));
    for (const k in n) { const v = n[k]; if (k === 'loc') continue; if (Array.isArray(v)) v.forEach(visit); else if (v && typeof v.type === 'string') visit(v); }
  };
  visit(body); return out;
}
// Does a function body use `arguments` (arrows inside share it; other nested functions have their own)?
function usesArguments(body) {
  let found = false;
  const visit = n => {
    if (found || !n || typeof n.type !== 'string') return;
    if (n.type === 'Identifier' && n.name === 'arguments') { found = true; return; }
    if (n.type === 'FunctionExpression' || n.type === 'FunctionDeclaration' || n.type === 'ClassBody') return;
    for (const k in n) { const v = n[k]; if (k === 'loc') continue; if (Array.isArray(v)) v.forEach(visit); else if (v && typeof v.type === 'string') visit(v); }
  };
  visit(body); return found;
}
const isSymbolIterator = k => k.type === 'MemberExpression' && !k.computed && k.object.type === 'Identifier' && k.object.name === 'Symbol' && k.property.name === 'iterator';

export function translate(src, opts = {}) {
  const ast = parse(src, { ecmaVersion: 'latest', sourceType: 'module', locations: true });
  return new Compiler(src, opts).module(ast);
}

class Compiler {
  constructor(src, opts) {
    this.src = src; this.opts = opts; this.file = opts.file || 'module.js';
    this.out = []; this.ind = 1; this.tmp = 0; this.helpers = new Set(); this.keyLists = []; this.keyListIdx = new Map();
    this.warnings = []; this.imports = []; this.importVar = new Map(); this.fn = null; this.scope = null;
  }
  // ---------- output ----------
  emit(line) { this.out.push('  '.repeat(this.ind) + line); }
  capture(f) { const saved = this.out; const buf = []; this.out = buf; try { const result = f(); return { buf, result }; } finally { this.out = saved; } }
  splice(buf) { for (const l of buf) this.out.push(l); if (buf.declared) this.out.declared = true; }
  temp() { return `__t${++this.tmp}`; }
  local(code, t) { const n = this.temp(); this.emit(`local ${n} = ${code}`); this.out.declared = true; return { c: n, t, simple: true, konst: true, prim: true }; }
  H(name) { this.helpers.add(name); return name; }
  err(node, msg) { const l = node?.loc?.start; return new Unsupported(`${this.file}:${l ? l.line : '?'}: ${msg}`); }
  keyList(keys) {
    const sig = JSON.stringify(keys);
    let i = this.keyListIdx.get(sig);
    if (!i) { this.keyLists.push(keys); i = this.keyLists.length; this.keyListIdx.set(sig, i); }
    return `__K[${i}]`;
  }
  // ---------- module ----------
  module(ast) {
    const mod = new Scope(null, 'module'); this.scope = mod;
    this.fn = { isArrow: false, hasThis: false, frames: [], top: true };
    const exportsOf = new Map(); // local name -> [export names]
    const addExport = (local, ex) => { if (!exportsOf.has(local)) exportsOf.set(local, []); exportsOf.get(local).push(ex); };
    const reassigned = new Set();
    walkAll(ast, n => {
      if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier') reassigned.add(n.left.name);
      if (n.type === 'UpdateExpression' && n.argument.type === 'Identifier') reassigned.add(n.argument.name);
    });
    // imports
    for (const s of ast.body) {
      if (s.type !== 'ImportDeclaration') continue;
      const id = this.resolve(s.source.value);
      let v = this.importVar.get(id);
      if (!v) { v = `__m${this.importVar.size + 1}`; this.importVar.set(id, v); this.imports.push({ id, v }); }
      for (const sp of s.specifiers) {
        const local = sp.local.name;
        if (sp.type === 'ImportNamespaceSpecifier') mod.vars.set(local, { name: local, storage: 'raw', code: v, isConst: true });
        else {
          const imported = sp.type === 'ImportDefaultSpecifier' ? 'default' : (sp.imported.name ?? sp.imported.value);
          mod.vars.set(local, { name: local, storage: 'raw', code: propOf(v, imported), isConst: true, isImport: true });
        }
      }
    }
    // exports map
    const reexports = [];
    for (const s of ast.body) {
      if (s.type === 'ExportNamedDeclaration' && s.source) {
        const id = this.resolve(s.source.value);
        let v = this.importVar.get(id);
        if (!v) { v = `__m${this.importVar.size + 1}`; this.importVar.set(id, v); this.imports.push({ id, v }); }
        for (const sp of s.specifiers) reexports.push([sp.exported.name ?? sp.exported.value, propOf(v, sp.local.name ?? sp.local.value)]);
        continue;
      }
      if (s.type === 'ExportNamedDeclaration') {
        if (s.declaration) {
          const d = s.declaration;
          if (d.type === 'VariableDeclaration') d.declarations.forEach(x => patternNames(x.id).forEach(n => addExport(n, n)));
          else addExport(d.id.name, d.id.name);
        }
        for (const sp of s.specifiers) addExport(sp.local.name, sp.exported.name ?? sp.exported.value);
      } else if (s.type === 'ExportDefaultDeclaration' && (s.declaration.type === 'FunctionDeclaration' || s.declaration.type === 'ClassDeclaration') && s.declaration.id) {
        addExport(s.declaration.id.name, 'default');
      } else if (s.type === 'ExportAllDeclaration') throw this.err(s, 'export *');
    }
    this.exportsOf = exportsOf;
    // module-level declarations
    const stmts = ast.body.map(s => (s.type === 'ExportNamedDeclaration' || s.type === 'ExportDefaultDeclaration') && s.declaration && /Declaration$/.test(s.declaration.type) ? s.declaration : s);
    const declNames = [];
    for (const s of stmts) {
      if (s.type === 'VariableDeclaration') s.declarations.forEach(d => patternNames(d.id).forEach(n => declNames.push([n, s.kind, d])));
      else if (s.type === 'FunctionDeclaration' || s.type === 'ClassDeclaration') declNames.push([s.id.name, s.type, null]);
    }
    // count references to choose table storage when a module has too many bindings for Luau's 200-local limit
    const refs = new Map();
    walkAll(ast, n => { if (n.type === 'Identifier') refs.set(n.name, (refs.get(n.name) || 0) + 1); });
    const LIMIT = 150;
    const order = declNames.map(d => d[0]).sort((a, b) => (refs.get(b) || 0) - (refs.get(a) || 0));
    const inTable = new Set(order.length > LIMIT ? order.slice(LIMIT) : []);
    const localNames = [];
    for (const [n, kind, d] of declNames) {
      const exported = exportsOf.has(n);
      const isLet = kind === 'let' || kind === 'var';
      let b;
      if (exported && isLet && reassigned.has(n)) b = { name: n, storage: 'raw', code: propOf('exports', exportsOf.get(n)[0]), isConst: false, liveExport: true };
      else if (inTable.has(n)) b = { name: n, storage: 'raw', code: propOf('__L', n), isConst: kind === 'const' || /Declaration/.test(kind) };
      else { b = { name: n, storage: 'local', code: mangle(n), isConst: kind === 'const' || kind === 'FunctionDeclaration' || kind === 'ClassDeclaration' }; localNames.push(b.code); }
      b.predeclared = true; b.kind = kind;
      if (kind === 'const' && d && d.id.type === 'Identifier' && d.init) b.t = this.staticType(d.init);
      mod.vars.set(n, b);
    }
    // body
    const body = this.capture(() => {
      if (inTable.size) this.emit('local __L = {}');
      for (let i = 0; i < localNames.length; i += 40) this.emit(`local ${localNames.slice(i, i + 40).join(', ')}`);
      // hoisted functions
      for (const s of stmts) if (s.type === 'FunctionDeclaration') {
        const b = mod.vars.get(s.id.name);
        this.emit(`${b.code} = ${this.func(s, { name: s.id.name })}`);
        this.emitExports(s.id.name);
      }
      for (const { id, v } of this.imports) this.emit(`${v} = __R.import(${luaStr(id)})`);
      for (const [ex, src] of reexports) this.emit(`${propOf('exports', ex)} = ${src}`);
      // `import {a as b} from …; export {b as c}`: re-export of an imported binding
      for (const [local, exs] of exportsOf) {
        const b = mod.vars.get(local);
        if (b && b.storage === 'raw' && b.code.startsWith('__m')) for (const e of exs) this.emit(`${propOf('exports', e)} = ${b.code}`);
      }
      for (const s of ast.body) this.topStmt(s);
    });
    // assemble
    const L = [];
    L.push(`-- Translated from ${this.file} by tools/roblox/translate.mjs. Do not edit: change the JavaScript and translate again.`);
    L.push('return function(__R, exports)');
    const hs = [...this.helpers].sort();
    for (let i = 0; i < hs.length; i += 30) { const g = hs.slice(i, i + 30); L.push(`local ${g.join(', ')} = ${g.map(h => '__R.' + h.slice(2)).join(', ')}`); }
    if (this.helpers.has('__BR')) L.push('local __BRn = 256');
    if (this.imports.length) L.push(`local ${this.imports.map(x => x.v).join(', ')}`);
    if (this.keyLists.length) {
      L.push('local __K = {');
      for (const k of this.keyLists) L.push(`  __R.keys_shared({${k.map(keyCode).join(', ')}}),`);
      L.push('}');
    }
    L.push('local function __body()');
    if (this.fn.flags) L.push(`  local ${this.fn.flags.join(', ')}`);
    for (const l of body.buf) L.push(l);
    L.push('end');
    L.push('__body()');
    L.push('end');
    return { code: L.join('\n') + '\n', warnings: this.warnings, imports: this.imports.map(x => x.id) };
  }
  resolve(spec) {
    if (this.opts.resolve) return this.opts.resolve(spec, this.file);
    return spec;
  }
  emitExports(name) {
    const ex = this.exportsOf?.get(name);
    if (!ex || this.scope.kind !== 'module') return;
    const b = this.scope.find(name);
    if (b.liveExport) { for (const e of ex.slice(1)) this.emit(`${propOf('exports', e)} = ${b.code}`); return; }
    for (const e of ex) this.emit(`${propOf('exports', e)} = ${b.code}`);
  }
  topStmt(s) {
    if (s.type === 'ImportDeclaration') return;
    if (s.type === 'ExportNamedDeclaration') {
      if (s.declaration) return this.stmt(s.declaration);
      return; // specifiers: exported right after each binding is declared
    }
    if (s.type === 'ExportDefaultDeclaration') {
      const d = s.declaration;
      if ((d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') && d.id) return this.stmt(d);
      if (d.type === 'FunctionDeclaration') { this.emit(`exports.default = ${this.func(d, {})}`); return; }
      const e = this.expr(d); this.emit(`exports.default = ${e.c}`); return;
    }
    return this.stmt(s);
  }
  // ---------- scopes ----------
  pushScope(kind) { this.scope = new Scope(this.scope, kind); return this.scope; }
  popScope() { this.scope = this.scope.parent; }
  declare(name, kind, opts = {}) {
    const b = { name, storage: 'local', code: opts.code || mangle(name), isConst: kind === 'const' || kind === 'function' || kind === 'class', kind, t: opts.t };
    this.scope.vars.set(name, b); return b;
  }
  // Block body: hoist function declarations, pre-declare lexical names when closures could see them early.
  block(stmts, scopeKind = 'block', prologue) {
    const outerBlock = this.currentBlockNode;
    this.currentBlockNode = { type: 'BlockStatement', body: stmts }; // where a let's assignments are looked for (letType)
    try { return this.blockIn(stmts, scopeKind, prologue); } finally { this.currentBlockNode = outerBlock; }
  }
  blockIn(stmts, scopeKind, prologue) {
    this.pushScope(scopeKind);
    if (prologue) prologue();
    const lexical = [];
    for (const s of stmts) {
      if (s.type === 'VariableDeclaration' && s.kind !== 'var') s.declarations.forEach(d => patternNames(d.id).forEach(n => lexical.push([n, s.kind, d])));
      else if (s.type === 'ClassDeclaration') lexical.push([s.id.name, 'class', null]);
      else if (s.type === 'FunctionDeclaration') lexical.push([s.id.name, 'function', null]);
    }
    const pre = lexical.length && stmts.some(s => s.type === 'FunctionDeclaration' || hasFunction(s));
    if (pre) {
      const names = [];
      for (const [n, kind, d] of lexical) {
        const b = this.declare(n, kind === 'function' ? 'function' : kind === 'class' ? 'class' : kind);
        b.predeclared = true;
        if (d && d.id.type === 'Identifier' && d.init) b.t = kind === 'const' ? this.staticType(d.init) : this.letType(d, kind);
        names.push(b.code);
      }
      for (let i = 0; i < names.length; i += 40) this.emit(`local ${names.slice(i, i + 40).join(', ')}`);
      for (const s of stmts) if (s.type === 'FunctionDeclaration') this.emit(`${this.scope.vars.get(s.id.name).code} = ${this.func(s, { name: s.id.name })}`);
    }
    let ended = false;
    for (const s of stmts) {
      if (ended) { if (s.type === 'FunctionDeclaration' && !pre) this.stmt(s); continue; }
      if (s.type === 'FunctionDeclaration' && pre) continue;
      ended = this.stmt(s) === 'end';
    }
    this.popScope();
    return ended;
  }
  // ---------- statements ----------
  // Compile one statement; temporaries live in a do-block so long functions stay under Luau's local limit.
  stmt(n) {
    const loopish = /^(For|ForOf|ForIn|While|DoWhile|Switch)Statement$/.test(n.type);
    const r = this.capture(() => { const res = this.stmt0(n); if (loopish) this.afterFrame(); return res; });
    if (r.buf.declared && n.type !== 'VariableDeclaration' && n.type !== 'ClassDeclaration' && n.type !== 'FunctionDeclaration') {
      this.emit('do'); for (const l of r.buf) this.out.push('  ' + l); this.emit('end');
    } else this.splice(r.buf);
    return r.result;
  }
  stmt0(n) {
    switch (n.type) {
      case 'EmptyStatement': return;
      case 'DebuggerStatement': return;
      case 'ExpressionStatement': return this.exprStmt(n.expression);
      case 'VariableDeclaration': return this.varDecl(n);
      case 'FunctionDeclaration': {
        const b = this.scope.find(n.id.name) && this.scope.vars.get(n.id.name);
        if (b && b.predeclared) return; // hoisted already
        const nb = this.declare(n.id.name, 'function');
        this.emit(`local ${nb.code}`); this.emit(`${nb.code} = ${this.func(n, { name: n.id.name })}`); return;
      }
      case 'ClassDeclaration': return this.classDecl(n);
      case 'ReturnStatement': {
        if (!n.argument) { this.emitReturn(null); return 'end'; }
        if (this.fn.predicate) { this.emitReturn(this.cond(n.argument)); return 'end'; }
        const e = this.expr(n.argument); this.emitReturn(e.c); return 'end';
      }
      case 'IfStatement': return this.ifStmt(n);
      case 'BlockStatement': { this.emit('do'); this.ind++; const end = this.block(n.body); this.ind--; this.emit('end'); return end ? 'end' : undefined; }
      case 'ForStatement': return this.forStmt(n);
      case 'ForOfStatement': return this.forOfStmt(n);
      case 'ForInStatement': return this.forInStmt(n);
      case 'WhileStatement': {
        const pre = this.capture(() => this.cond(n.test));
        if (pre.buf.length) {
          this.emit('while true do'); this.ind++;
          this.splice(pre.buf.map(l => '  ' + l)); this.emit(`if not (${pre.result}) then break end`);
        } else { this.emit(`while ${pre.result} do`); this.ind++; }
        this.loopBody(n.body, { type: 'loop', update: [] });
        this.ind--; this.emit('end'); return;
      }
      case 'DoWhileStatement': {
        this.emit('repeat'); this.ind++;
        const frame = { type: 'loop', update: [] };
        const c = this.capture(() => this.cond(n.test));
        if (c.buf.length) throw this.err(n, 'do-while condition with side effects');
        this.loopBody(n.body, frame);
        this.ind--; this.emit(`until not (${c.result})`); return;
      }
      case 'BreakStatement': this.jump('b', { label: n.label?.name }); return 'end';
      case 'ContinueStatement': this.jump('c', { label: n.label?.name }); return 'end';
      case 'ThrowStatement': { const e = this.expr(n.argument); this.emit(`${this.H('__THROW')}(${e.c})`); return 'end'; }
      case 'TryStatement': return this.tryStmt(n);
      case 'SwitchStatement': return this.switchStmt(n);
      case 'LabeledStatement': {
        if (/^(For|ForOf|ForIn|While|DoWhile)Statement$/.test(n.body.type)) { this.fn.pendingLabel = n.label.name; return this.stmt(n.body); }
        // a labeled block runs once inside repeat ... until true, so `break label` can leave it
        const frame = { type: 'lblock', label: n.label.name };
        this.emit('repeat'); this.ind++;
        this.fn.frames.push(frame);
        this.block(n.body.type === 'BlockStatement' ? n.body.body : [n.body], 'block');
        this.fn.frames.pop();
        this.ind--; this.emit('until true');
        this.fn.lastFrame = frame; this.afterFrame();
        return;
      }
      default: throw this.err(n, 'statement ' + n.type);
    }
  }
  emitReturn(code) {
    const frames = this.fn.frames;
    for (let i = frames.length - 1; i >= 0; i--) if (frames[i].type === 'try') { frames[i].uses.add('r'); this.emit(code ? `do return "r", ${code} end` : 'do return "r" end'); return; }
    this.emit(code ? `do return ${code} end` : 'do return end');
  }
  // break ('b') or continue ('c'), optionally to a label. Leaving more than one Lua loop construct sets a flag
  // that is checked after each construct it leaves (afterFrame).
  jump(kind, o = {}) {
    const frames = this.fn.frames;
    const from = o.from ?? frames.length - 1;
    const isTarget = f => o.frame ? f === o.frame : o.label ? f.label === o.label && (kind === 'b' || f.type === 'loop') : (f.type === 'loop' || (kind === 'b' && f.type === 'switch'));
    let t = -1;
    for (let i = from; i >= 0; i--) if (isTarget(frames[i])) { t = i; break; }
    for (let i = from; i >= 0; i--) {
      const f = frames[i];
      if (i === t) {
        if (o.flag) this.emit(`${o.flag} = nil`);
        if (kind === 'b') { this.emit('break'); return; }
        for (const l of f.update) this.emit(l);
        this.emit('continue'); return;
      }
      if (f.type === 'try') {
        if (o.label || o.frame) throw new Unsupported(`${this.file}: labeled jump out of a try block`);
        f.uses.add(kind); this.emit(`do return "${kind}" end`); return;
      }
      if (f.type === 'ifswitch') continue;
      if (f.type === 'switch' && kind === 'c' && !o.label && !o.frame) { f.contUsed = true; this.emit(`${f.contVar} = true`); this.emit('break'); return; }
      if (t < 0) break;
      // leave this construct and the ones between it and the target through a flag
      const target = frames[t];
      if (!target.flag) { target.flag = `__lf${++this.tmp}`; (this.fn.flags ||= []).push(target.flag); }
      this.emit(`${target.flag} = "${kind}"`); this.emit('break');
      for (let j = i; j > t; j--) {
        const g = frames[j];
        if (g.type === 'ifswitch') continue;
        if (g.type === 'try') throw new Unsupported(`${this.file}: labeled jump out of a try block`);
        (g.after ||= new Map());
        if (!g.after.has(target.flag)) g.after.set(target.flag, { target, kinds: new Set() });
        g.after.get(target.flag).kinds.add(kind);
      }
      return;
    }
    throw new Unsupported(`${this.file}: ${o.label ? `unknown label ${o.label}` : 'break/continue outside a loop'}`);
  }
  // After a loop/switch/labeled block closes: continue any jump that left it on the way to an outer target.
  afterFrame() {
    const f = this.fn.lastFrame; this.fn.lastFrame = null;
    if (!f || !f.after) return;
    const after = f.after; f.after = null;
    for (const [flag, info] of after) {
      let first = true;
      for (const k of info.kinds) {
        const r = this.capture(() => this.jump(k, { frame: info.target, flag }));
        this.emit(`${first ? 'if' : 'elseif'} ${flag} == "${k}" then`); this.splice(r.buf.map(l => '  ' + l)); first = false;
      }
      this.emit('end');
    }
  }
  loopBody(body, frame, prologue) {
    if (this.fn.pendingLabel) { frame.label = this.fn.pendingLabel; this.fn.pendingLabel = null; }
    this.fn.frames.push(frame);
    const stmts = body.type === 'BlockStatement' ? body.body : [body];
    // every few hundred turns of any loop, the runtime may let the platform breathe (R.BR: in Roblox, long work
    // started with leave to yield waits a frame now and then, so the screen does not freeze while it runs)
    this.emit(`${this.H('__BR')}n -= 1 if __BRn < 0 then __BRn = __BR() end`);
    const ended = this.block(stmts, 'block', prologue);
    if (!ended) for (const l of frame.update) this.emit(l);
    this.fn.frames.pop();
    this.fn.lastFrame = frame;
  }
  exprStmt(e) {
    switch (e.type) {
      case 'AssignmentExpression': this.assign(e, false); return;
      case 'UpdateExpression': this.update(e, false); return;
      case 'SequenceExpression': for (const x of e.expressions) this.exprStmt(x); return;
      case 'LogicalExpression': {
        if (e.operator === '??') {
          const a = this.expr(e.left);
          const pre = this.capture(() => this.exprStmt(e.right));
          this.emit(`if ${a.c} == nil then`); this.splice(pre.buf.map(l => '  ' + l)); this.emit('end'); return;
        }
        const c = this.cond(e.left);
        const pre = this.capture(() => this.exprStmt(e.right));
        this.emit(`if ${e.operator === '&&' ? c : `not (${c})`} then`); this.splice(pre.buf.map(l => '  ' + l)); this.emit('end'); return;
      }
      case 'ConditionalExpression': {
        const c = this.cond(e.test);
        const a = this.capture(() => this.exprStmt(e.consequent)), b = this.capture(() => this.exprStmt(e.alternate));
        this.emit(`if ${c} then`); this.splice(a.buf.map(l => '  ' + l));
        if (b.buf.length) { this.emit('else'); this.splice(b.buf.map(l => '  ' + l)); }
        this.emit('end'); return;
      }
      case 'UnaryExpression':
        if (e.operator === 'delete') { this.deleteExpr(e.argument); return; }
        if (e.operator === 'void') { this.exprStmt(e.argument); return; }
        break;
      case 'Literal': case 'Identifier': case 'ThisExpression': case 'ArrowFunctionExpression': case 'FunctionExpression': return;
      case 'AwaitExpression': { const v = this.expr(e.argument); this.emit(`${this.H('__AWAIT')}(${v.c})`); return; }
      case 'YieldExpression': { const v = this.expr(e); this.emit(v.c); return; }
      case 'ChainExpression': {
        const r = this.expr(e);
        if (/^[A-Za-z_][\w.:]*\(/.test(r.c) && r.c.endsWith(')') && !r.c.startsWith('(')) this.emit(r.c); else if (!/^__t\d+$/.test(r.c)) this.emit(`local _ = ${r.c}`);
        return;
      }
    }
    const r = this.expr(e);
    if ((e.type === 'CallExpression' || e.type === 'NewExpression') && !r.c.startsWith('(') && r.c.endsWith(')') && !r.c.startsWith('if ')) this.emit(r.c);
    else if (/^__t\d+$/.test(r.c)) { /* value already computed in a prelude */ } else this.emit(`local _ = ${r.c}`);
  }
  deleteExpr(m) {
    if (m.type === 'ChainExpression') {
      // delete a?.b[k]: nothing to delete when the chain stops at a nil
      const mem = m.expression;
      if (mem.type !== 'MemberExpression') throw this.err(m, 'delete of a call');
      const o = this.local(this.expr({ type: 'ChainExpression', expression: mem.object, start: mem.start, end: mem.end }).c);
      const k = mem.computed ? this.expr(mem.property).c : luaStr(mem.property.name);
      this.emit(`if ${o.c} ~= nil then ${this.H('__DEL')}(${o.c}, ${k}) end`);
      return;
    }
    if (m.type !== 'MemberExpression') throw this.err(m, 'delete of a non-property');
    const [o, k] = this.list([m.object, m.computed ? m.property : null]);
    const key = m.computed ? k.c : luaStr(m.property.name);
    this.emit(`${this.H('__DEL')}(${o.c}, ${key})`);
  }
  varDecl(n) {
    for (const d of n.declarations) {
      if (d.id.type === 'Identifier') {
        const name = d.id.name;
        let b = n.kind === 'var' ? this.scope.find(name) : this.scope.vars.get(name);
        const fresh = !b || !b.predeclared;
        if (fresh) {
          let t;
          if (d.init) t = n.kind === 'const' ? this.staticType(d.init) : this.letType(d, n.kind);
          b = this.declare(name, n.kind, { t });
        }
        if (d.init) {
          let init;
          const r = this.capture(() => (init = d.init.type === 'FunctionExpression' || d.init.type === 'ArrowFunctionExpression' ? { c: this.func(d.init, { name, self: d.init.type === 'FunctionExpression' && d.init.id ? d.init.id.name : null }) } : this.expr(d.init)));
          if (r.buf.declared && fresh) { this.emit(`local ${b.code}`); this.emit('do'); this.splice(r.buf.map(l => '  ' + l)); this.emit(`  ${b.code} = ${init.c}`); this.emit('end'); }
          else if (r.buf.declared) { this.emit('do'); this.splice(r.buf.map(l => '  ' + l)); this.emit(`  ${b.code} = ${init.c}`); this.emit('end'); }
          else { this.splice(r.buf); this.emit(fresh ? `local ${b.code} = ${init.c}` : `${b.code} = ${init.c}`); }
        } else if (n.kind !== 'var') this.emit(fresh ? `local ${b.code}` : `${b.code} = nil`);
        else if (fresh) this.emit(`local ${b.code}`);
        if (this.scope.kind === 'module') this.emitExports(name);
      } else {
        // destructuring
        const v = this.expr(d.init);
        const src = v.simple && v.konst ? v : this.local(v.c, v.t);
        this.pattern(d.id, src, n.kind);
        if (this.scope.kind === 'module') for (const nm of patternNames(d.id)) this.emitExports(nm);
      }
    }
  }
  // Bind or assign a destructuring pattern from a simple source expression.
  pattern(p, src, kind) {
    const target = (node, valueCode) => {
      if (node.type === 'Identifier') {
        if (kind) {
          const ex = this.scope.vars.get(node.name);
          if (ex && ex.predeclared) this.emit(`${ex.code} = ${valueCode}`);
          else if (kind === 'var' && this.scope.find(node.name)) this.emit(`${this.scope.find(node.name).code} = ${valueCode}`);
          else { const b = this.declare(node.name, kind); this.emit(`local ${b.code} = ${valueCode}`); }
        } else this.assignTo(node, { c: valueCode, simple: true, konst: true });
        return;
      }
      if (node.type === 'MemberExpression') { this.assignTo(node, { c: valueCode, simple: true, konst: true }); return; }
      if (node.type === 'AssignmentPattern') {
        const t = this.local(valueCode);
        const dflt = this.capture(() => this.expr(node.right));
        this.emit(`if ${t.c} == nil then`); this.splice(dflt.buf.map(l => '  ' + l)); this.emit(`  ${t.c} = ${dflt.result.c}`); this.emit('end');
        return target(node.left, t.c);
      }
      // nested pattern
      const t = this.local(valueCode);
      this.pattern(node, t, kind);
    };
    if (p.type === 'ObjectPattern') {
      const used = [];
      for (const q of p.properties) {
        if (q.type === 'RestElement') { target(q.argument, `${this.H('__OREST')}(${src.c}, {${used.join(', ')}})`); continue; }
        let keyC;
        if (q.computed) { const k = this.expr(q.key); keyC = `${src.c}[${k.c}]`; used.push(k.c); }
        else { const name = q.key.type === 'Identifier' ? q.key.name : String(q.key.value); const kv = keyValue(name); keyC = typeof kv === 'number' ? `${src.c}[${luaNum(kv)}]` : propOf(src.c, kv); used.push(keyCode(kv)); }
        target(q.value, keyC);
      }
    } else if (p.type === 'ArrayPattern') {
      p.elements.forEach((q, i) => {
        if (!q) return;
        if (q.type === 'RestElement') target(q.argument, `${src.c}:slice(${i})`);
        else target(q, `${this.H('__IDX')}(${src.c}, ${i})`);
      });
    } else if (p.type === 'AssignmentPattern') target(p, src.c);
    else target(p, src.c);
  }
  ifStmt(n) {
    const c = this.cond(n.test);
    this.emit(`if ${c} then`);
    this.ind++; const endA = this.block(n.consequent.type === 'BlockStatement' ? n.consequent.body : [n.consequent]); this.ind--;
    let alt = n.alternate, endB = false;
    while (alt) {
      if (alt.type === 'IfStatement') {
        const r = this.capture(() => this.cond(alt.test));
        if (r.buf.length) { // condition needs statements: nest instead of elseif
          this.emit('else'); this.ind++; const e = this.stmt(alt); this.ind--; endB = e === 'end'; alt = null; break;
        }
        this.emit(`elseif ${r.result} then`);
        this.ind++; this.block(alt.consequent.type === 'BlockStatement' ? alt.consequent.body : [alt.consequent]); this.ind--;
        alt = alt.alternate;
        if (!alt) endB = false;
        continue;
      }
      this.emit('else'); this.ind++; endB = this.block(alt.type === 'BlockStatement' ? alt.body : [alt]); this.ind--; alt = null;
    }
    this.emit('end');
    return endA && endB && n.alternate && n.alternate.type !== 'IfStatement' ? 'end' : undefined;
  }
  forStmt(n) {
    this.emit('do'); this.ind++;
    this.pushScope('block');
    let captured = new Set(), declNames = [];
    if (n.init && n.init.type === 'VariableDeclaration' && n.init.kind !== 'var') {
      declNames = n.init.declarations.flatMap(d => patternNames(d.id));
      captured = namesInClosures(n.body, new Set(declNames));
    }
    if (n.init) {
      if (n.init.type === 'VariableDeclaration') {
        if (captured.size) {
          for (const d of n.init.declarations) {
            if (d.id.type !== 'Identifier') throw this.err(n, 'pattern in captured for-init');
            const b = this.declare(d.id.name, n.init.kind, { code: mangle(d.id.name) + '_L', t: this.letType(d, n.init.kind, n) });
            const v = d.init ? this.expr(d.init) : { c: 'nil' };
            this.emit(`local ${b.code} = ${v.c}`);
          }
        } else {
          for (const d of n.init.declarations) if (d.id.type === 'Identifier') { const b = this.scope.vars.get(d.id.name); if (!b) { /* typed below */ } }
          this.varDeclTyped(n.init, n);
        }
      } else this.exprStmt(n.init);
    }
    const test = n.test ? this.capture(() => this.cond(n.test)) : { buf: [], result: 'true' };
    const upd = n.update ? this.capture(() => this.exprStmt(n.update)) : { buf: [] };
    const updLines = upd.buf.declared ? ['do', ...upd.buf.map(l => '  ' + l.trimStart()), 'end'] : upd.buf.map(l => l.trimStart());
    if (test.buf.length) { this.emit('while true do'); this.ind++; this.splice(test.buf.map(l => '  ' + l)); this.emit(`if not (${test.result}) then break end`); }
    else { this.emit(`while ${test.result} do`); this.ind++; }
    const frame = { type: 'loop', update: updLines };
    if (captured.size) {
      const outer = [...captured].map(nm => this.scope.vars.get(nm));
      frame.update = [...outer.map(b => `${b.code} = ${mangle(b.name)}`), ...updLines];
      this.loopBody(n.body, frame, () => { for (const b of outer) { this.declare(b.name, b.kind, { code: mangle(b.name), t: b.t }); this.emit(`local ${mangle(b.name)} = ${b.code}`); } });
    } else this.loopBody(n.body, frame);
    this.ind--; this.emit('end');
    this.popScope();
    this.ind--; this.emit('end');
  }
  varDeclTyped(decl, forNode) {
    for (const d of decl.declarations) {
      if (d.id.type === 'Identifier' && d.init) {
        const t = this.letType(d, decl.kind, forNode);
        const v = this.expr(d.init);
        const b = this.declare(d.id.name, decl.kind, { t });
        this.emit(`local ${b.code} = ${v.c}`);
      } else this.varDecl({ type: 'VariableDeclaration', kind: decl.kind, declarations: [d] });
    }
  }
  forOfStmt(n) {
    if (n.await) throw this.err(n, 'for await');
    const left = n.left;
    let pat, kind = null;
    if (left.type === 'VariableDeclaration') { pat = left.declarations[0].id; kind = left.kind; } else pat = left;
    const R = n.right;
    // Fast paths: Object.entries/keys/values(x) without building arrays.
    let iter;
    const isObjCall = (name) => R.type === 'CallExpression' && R.callee.type === 'MemberExpression' && !R.callee.computed && R.callee.object.type === 'Identifier' && R.callee.object.name === 'Object' && !this.scope.find('Object') && R.callee.property.name === name && R.arguments.length === 1;
    let v1 = '__', v2 = this.temp(), bound = false;
    this.pushScope('block');
    if (isObjCall('entries') && pat.type === 'ArrayPattern' && pat.elements.length <= 2 && pat.elements.every(e => !e || e.type === 'Identifier') && kind) {
      const o = this.expr(R.arguments[0]);
      iter = `${this.H('__ENTRIES')}(${o.c})`;
      const [k, v] = pat.elements;
      v1 = k ? this.declare(k.name, kind).code : '__';
      v2 = v ? this.declare(v.name, kind).code : '__v';
      bound = true;
    } else if ((isObjCall('keys') || isObjCall('values')) && pat.type === 'Identifier' && kind) {
      const o = this.expr(R.arguments[0]);
      iter = `${this.H(isObjCall('keys') ? '__KEYSIT' : '__VALUESIT')}(${o.c})`;
      v2 = this.declare(pat.name, kind).code; bound = true;
    } else {
      const o = this.expr(R);
      iter = `${this.H('__ITER')}(${o.c})`;
      if (pat.type === 'Identifier' && kind) { v2 = this.declare(pat.name, kind, { t: undefined }).code; bound = true; }
    }
    this.emit(`for ${v1}, ${v2} in ${iter} do`);
    this.ind++;
    const frame = { type: 'loop', update: [] };
    this.loopBody(n.body, frame, () => {
      if (!bound) {
        if (kind) this.pattern(pat, { c: v2, simple: true, konst: true }, kind);
        else this.pattern(pat, { c: v2, simple: true, konst: true }, null);
      }
    });
    this.ind--; this.emit('end');
    this.popScope();
  }
  forInStmt(n) {
    const left = n.left;
    this.pushScope('block');
    const o = this.expr(n.right);
    let v;
    if (left.type === 'VariableDeclaration') v = this.declare(left.declarations[0].id.name, left.kind, { t: 'str' }).code;
    else v = this.temp();
    this.emit(`for _, ${v} in ${this.H('__FORIN')}(${o.c}) do`);
    this.ind++;
    this.loopBody(n.body, { type: 'loop', update: [] }, () => { if (left.type !== 'VariableDeclaration') this.assignTo(left, { c: v, simple: true, konst: true }); });
    this.ind--; this.emit('end');
    this.popScope();
  }
  tryStmt(n) {
    const ok = this.temp(), code = this.temp(), val = this.temp();
    const frame = { type: 'try', uses: new Set() };
    this.fn.frames.push(frame);
    this.emit(`local ${ok}, ${code}, ${val} = pcall(function()`);
    this.ind++; this.block(n.block.body); this.ind--;
    this.emit('end)');
    const handler = n.handler;
    if (handler && n.finalizer) {
      // catch runs protected too, so the finally block always runs
      const e0 = this.temp();
      this.emit(`if not ${ok} then`); this.ind++;
      this.emit(`local ${e0} = ${code}`);
      this.emit(`${ok}, ${code}, ${val} = pcall(function()`); this.ind++;
      this.catchBody(handler, e0);
      this.ind--; this.emit('end)');
      this.ind--; this.emit('end');
      this.fn.frames.pop();
    } else {
      this.fn.frames.pop();
      if (handler) {
        this.emit(`if not ${ok} then`); this.ind++;
        this.catchBody(handler, code);
        this.ind--; this.emit('end');
      }
    }
    if (n.finalizer) {
      this.emit('do'); this.ind++; this.block(n.finalizer.body); this.ind--; this.emit('end');
      this.emit(`if not ${ok} then error(${code}, 0) end`);
    }
    if (frame.uses.size) {
      const parts = [];
      for (const k of frame.uses) {
        const r = this.capture(() => k === 'r' ? this.emitReturn(val) : this.jump(k));
        this.fn.lastFrame = null;
        parts.push([k, r.buf]);
      }
      parts.forEach(([k, buf], i) => { this.emit(`${i ? 'elseif' : 'if'} ${ok} and ${code} == "${k}" then`); this.splice(buf.map(l => '  ' + l)); });
      this.emit('end');
    }
  }
  catchBody(handler, errVar) {
    this.pushScope('block');
    if (handler.param) {
      if (handler.param.type === 'Identifier') { const b = this.declare(handler.param.name, 'let'); this.emit(`local ${b.code} = ${this.H('__CATCH')}(${errVar})`); }
      else this.pattern(handler.param, this.local(`${this.H('__CATCH')}(${errVar})`), 'let');
    }
    this.block(handler.body.body);
    this.popScope();
  }
  switchStmt(n) {
    const disc = this.expr(n.discriminant);
    const s = disc.simple && disc.konst ? disc : this.local(disc.c, disc.t);
    const cases = n.cases;
    // Simple form: every case ends in a jump and no other break targets the switch -> plain if/elseif chain.
    const terminal = st => st && ['BreakStatement', 'ReturnStatement', 'ContinueStatement', 'ThrowStatement'].includes(st.type);
    let innerBreaks = 0;
    const countBreaks = (node, depth) => {
      if (!node || typeof node.type !== 'string') return;
      if (/Function/.test(node.type)) return;
      if (/^(For|ForOf|ForIn|While|DoWhile|Switch)Statement$/.test(node.type)) return;
      if (node.type === 'BreakStatement') { if (!node.label) innerBreaks++; return; }
      for (const k in node) { const v = node[k]; if (k === 'loc') continue; if (Array.isArray(v)) v.forEach(x => countBreaks(x)); else if (v && typeof v.type === 'string') countBreaks(v); }
    };
    let trailing = 0;
    cases.forEach((c, i) => {
      const last = c.consequent[c.consequent.length - 1];
      c.consequent.forEach((st, j) => { if (j === c.consequent.length - 1 && st.type === 'BreakStatement' && !st.label) trailing++; else countBreaks(st); });
      if (c.consequent.length && last.type === 'BlockStatement') { /* counted inside */ }
    });
    const simple = innerBreaks === 0 && cases.every((c, i) => (c.consequent.length === 0 && i < cases.length - 1) || terminal(c.consequent[c.consequent.length - 1]) || i === cases.length - 1);
    const testOf = c => { const r = this.capture(() => this.expr(c.test)); if (r.buf.length) throw this.err(c, 'switch case with side effects'); return r.result; };
    if (simple) {
      // group empty fall-through cases with the next case
      const groups = []; let pending = [];
      for (const c of cases) { pending.push(c); if (c.consequent.length || c === cases[cases.length - 1]) { groups.push(pending); pending = []; } }
      let first = true; let dflt = null;
      for (const g of groups) {
        const body = g[g.length - 1].consequent;
        const stmts = body[body.length - 1]?.type === 'BreakStatement' && !body[body.length - 1].label ? body.slice(0, -1) : body;
        if (g.some(c => !c.test)) { dflt = stmts; if (g.every(c => !c.test)) continue; }
        const conds = g.filter(c => c.test).map(c => { const t = testOf(c); return `${s.c} == ${t.c}`; });
        if (!conds.length) continue;
        this.emit(`${first ? 'if' : 'elseif'} ${conds.join(' or ')} then`); first = false;
        this.fn.frames.push({ type: 'ifswitch' });
        this.ind++; this.block(stmts); this.ind--;
        this.fn.frames.pop();
      }
      if (dflt) {
        if (first) { this.emit('do'); } else this.emit('else');
        this.fn.frames.push({ type: 'ifswitch' });
        this.ind++; this.block(dflt); this.ind--;
        this.fn.frames.pop();
        this.emit('end');
      } else if (!first) this.emit('end');
      return;
    }
    const frame = { type: 'switch', contVar: this.temp(), contUsed: false };
    const idx = this.temp();
    this.emit(`local ${frame.contVar} = false`);
    this.emit('repeat'); this.ind++;
    const defaultIdx = cases.findIndex(c => !c.test);
    this.emit(`local ${idx} = ${defaultIdx >= 0 ? defaultIdx + 1 : cases.length + 1}`);
    let first = true;
    cases.forEach((c, i) => { if (!c.test) return; const t = testOf(c); this.emit(`${first ? 'if' : 'elseif'} ${s.c} == ${t.c} then ${idx} = ${i + 1}`); first = false; });
    if (!first) this.emit('end');
    this.fn.frames.push(frame);
    this.pushScope('block');
    cases.forEach((c, i) => {
      if (!c.consequent.length) return;
      this.emit(`if ${idx} <= ${i + 1} then`); this.ind++;
      this.block(c.consequent); this.ind--; this.emit('end');
    });
    this.popScope();
    this.fn.frames.pop();
    this.fn.lastFrame = frame;
    this.ind--; this.emit('until true');
    if (frame.contUsed) {
      const r = this.capture(() => this.jump('c'));
      this.emit(`if ${frame.contVar} then`); this.splice(r.buf.map(l => '  ' + l)); this.emit('end');
    }
  }
  classDecl(n) {
    const name = n.id.name;
    let b = this.scope.vars.get(name);
    if (!b || !b.predeclared) { b = this.declare(name, 'class'); this.emit(`local ${b.code}`); }
    this.emitClass(n, b.code, name);
    if (this.scope.kind === 'module') this.emitExports(name);
  }
  classExpr(n) {
    const name = n.id ? n.id.name : 'anonymous';
    const C = this.temp();
    this.emit(`local ${C}`); this.out.declared = true;
    this.pushScope('block');
    if (n.id) this.declare(n.id.name, 'const', { code: C });
    this.emitClass(n, C, name);
    this.popScope();
    return { c: C, simple: true, konst: true, prim: true, t: 'fn' };
  }
  emitClass(n, C, name) {
    const sup = n.superClass ? this.expr(n.superClass).c : 'nil';
    this.emit(`${C} = ${this.H('__CLASS')}(${luaStr(name)}, ${sup})`);
    const members = n.body.body;
    const fields = members.filter(m => m.type === 'PropertyDefinition' && !m.static);
    let ctor = members.find(m => m.type === 'MethodDefinition' && m.kind === 'constructor');
    const cls = { ref: C, hasSuper: !!n.superClass, fields };
    const accessors = new Map();
    for (const m of members) {
      if (m.type === 'StaticBlock') throw this.err(m, 'static block');
      if (m.type === 'PropertyDefinition') continue;
      let key = m.computed ? null : (m.key.type === 'Identifier' ? m.key.name : m.key.type === 'PrivateIdentifier' ? '#' + m.key.name : String(m.key.value));
      if (key === null && isSymbolIterator(m.key)) key = '@@iterator';
      if (key === null) {
        if (m.kind !== 'method') throw this.err(m, 'computed class accessor');
        const k = this.expr(m.key).c;
        this.emit(`${m.static ? C : `${C}.prototype`}[${this.H('__KEY')}(${k})] = ${this.func(m.value, { cls, isStatic: m.static })}`);
        continue;
      }
      if (m.kind === 'constructor') { this.emit(`${C}.__init = ${this.func(m.value, { cls, isStatic: false, ctor: true })}`); continue; }
      if (m.kind === 'get' || m.kind === 'set') {
        const k = (m.static ? 'S:' : 'I:') + key;
        if (!accessors.has(k)) accessors.set(k, { key, isStatic: m.static, get: 'nil', set: 'nil' });
        accessors.get(k)[m.kind] = this.func(m.value, { cls, isStatic: m.static });
        continue;
      }
      const target = m.static ? C : `${C}.prototype`;
      this.emit(`${propOf(target, key)} = ${this.func(m.value, { cls, isStatic: m.static })}`);
    }
    for (const a of accessors.values()) this.emit(`${this.H('__ACCESSOR')}(${C}, ${luaStr(a.key)}, ${a.get}, ${a.set}, ${a.isStatic})`);
    if (fields.length && !ctor) {
      // synthesize a constructor that sets the fields
      this.emit(`${C}.__init = function(this, ...)`);
      this.ind++;
      if (n.superClass) this.emit(`${C}.__parent.__init(this, ...)`);
      this.fieldInits(fields, cls);
      this.ind--; this.emit('end');
    }
    for (const m of members) if (m.type === 'PropertyDefinition' && m.static) {
      const v = m.value ? this.expr(m.value).c : 'nil';
      this.emit(`${propOf(C, m.key.name ?? String(m.key.value))} = ${v}`);
    }
  }
  fieldInits(fields, cls) {
    const saved = this.fn;
    this.fn = { isArrow: false, hasThis: true, frames: [], cls, parent: saved };
    for (const f of fields) {
      const v = f.value ? this.expr(f.value).c : 'nil';
      this.emit(`${propOf('this', f.key.name ?? String(f.key.value))} = ${v}`);
    }
    this.fn = saved;
  }
  // ---------- functions ----------
  func(n, o = {}) {
    const isArrow = n.type === 'ArrowFunctionExpression';
    const parentFn = this.fn;
    if (n.async && n.generator) throw this.err(n, 'async generator');
    const fn = { isArrow, hasThis: isArrow ? parentFn.hasThis : true, frames: [], parent: parentFn, cls: isArrow ? parentFn.cls : o.cls, isStatic: isArrow ? parentFn.isStatic : o.isStatic, async: n.async, predicate: !!n.__predicate };
    const savedInd = this.ind, savedScope = this.scope;
    this.fn = fn; this.ind = savedInd + 1;
    const scope = this.pushScope('function');
    const params = [isArrow ? '__' : 'this'];
    const prologue = [];
    let rest = null;
    n.params.forEach((p, i) => {
      if (p.type === 'Identifier') { params.push(this.declare(p.name, 'param').code); return; }
      if (p.type === 'RestElement') { rest = p.argument; params.push('...'); return; }
      if (p.type === 'AssignmentPattern' && p.left.type === 'Identifier') { const b = this.declare(p.left.name, 'param'); params.push(b.code); prologue.push({ kind: 'default', b, value: p.right }); return; }
      const t = `__p${i + 1}`; params.push(t); prologue.push({ kind: 'pattern', pat: p, src: t });
    });
    const usesArgs = !isArrow && usesArguments(n.body);
    let argParams = null;
    if (usesArgs) {
      if (rest) throw this.err(n, 'arguments with a rest parameter');
      argParams = params.splice(1);
      params.push('...');
    }
    const body = this.capture(() => {
      if (usesArgs) {
        const ab = this.declare('arguments', 'param', { t: 'arr' });
        this.emit(`local ${ab.code} = ${this.H('__PACK')}(...)`);
        if (argParams.length) this.emit(`local ${argParams.join(', ')} = ...`);
      }
      if (o.self) { /* named function expression: name visible inside */ const sb = this.declare(o.self, 'const', { code: mangle(o.self) }); this.emit(`local ${sb.code} = __self`); }
      if (rest) {
        if (rest.type !== 'Identifier') throw this.err(n, 'rest pattern');
        const b = this.declare(rest.name, 'param', { t: 'arr' }); this.emit(`local ${b.code} = ${this.H('__PACK')}(...)`);
      }
      for (const pr of prologue) {
        if (pr.kind === 'default') {
          const d = this.capture(() => this.expr(pr.value));
          this.emit(`if ${pr.b.code} == nil then`); this.splice(d.buf.map(l => '  ' + l)); this.emit(`  ${pr.b.code} = ${d.result.c}`); this.emit('end');
        } else this.pattern(pr.pat, { c: pr.src, simple: true, konst: true }, 'let');
      }
      const vars = n.body.type === 'BlockStatement' ? varNames(n.body) : [];
      const vs = [];
      for (const v of new Set(vars)) if (!scope.vars.has(v)) { const b = this.declare(v, 'var'); b.predeclared = true; vs.push(b.code); }
      if (vs.length) this.emit(`local ${vs.join(', ')}`);
      if (o.ctor && o.cls && o.cls.fields.length && !o.cls.hasSuper) this.fieldInits(o.cls.fields, o.cls);
      const inner = () => {
        if (n.body.type === 'BlockStatement') this.block(n.body.body, 'block');
        else if (fn.predicate) this.emitReturn(this.cond(n.body));
        else { const e = this.expr(n.body); this.emitReturn(e.c); }
      };
      if (n.async || n.generator) {
        this.emit(`return ${this.H(n.async ? '__ASYNC' : '__GEN')}(function()`);
        this.ind++; inner(); this.ind--;
        this.emit('end)');
      } else inner();
    });
    this.popScope();
    if (fn.flags) body.buf.unshift('  '.repeat(savedInd + 1) + `local ${fn.flags.join(', ')}`);
    this.scope = savedScope; this.fn = parentFn; this.ind = savedInd;
    const pad = '  '.repeat(savedInd);
    let code = `function(${params.join(', ')})\n${body.buf.join('\n')}${body.buf.length ? '\n' : ''}${pad}end`;
    if (o.self && n.type === 'FunctionExpression') code = `(function() local __self; __self = ${code}; return __self end)()`;
    return code;
  }
  // ---------- expressions ----------
  // Compile operands in order; if a later one needs statements, earlier non-constant ones are saved first.
  list(nodes) {
    const rs = nodes.map(n => n ? this.capture(() => this.expr(n)) : { buf: [], result: { c: 'nil', konst: true, simple: true } });
    let last = -1; rs.forEach((r, i) => { if (r.buf.length) last = i; });
    return rs.map((r, i) => {
      this.splice(r.buf);
      if (i < last && !r.result.konst) return this.local(r.result.c, r.result.t);
      return r.result;
    });
  }
  // Ensure an expression can be repeated (no side effects, cheap).
  simple(e) { return e.simple ? e : this.local(e.c, e.t); }
  paren(e) { return e.prim ? e.c : `(${e.c})`; }
  expr(n) {
    switch (n.type) {
      case 'Literal': return this.literal(n);
      case 'Identifier': return this.ident(n);
      case 'ThisExpression': return this.fn.hasThis ? { c: 'this', simple: true, konst: true, prim: true } : { c: 'nil', simple: true, konst: true };
      case 'TemplateLiteral': return this.template(n);
      case 'ArrayExpression': return this.arrayLit(n);
      case 'ObjectExpression': return this.objectLit(n);
      case 'FunctionExpression': case 'ArrowFunctionExpression': return { c: this.func(n, { self: n.type === 'FunctionExpression' && n.id ? n.id.name : null }), t: 'fn', konst: true };
      case 'UnaryExpression': return this.unary(n);
      case 'UpdateExpression': return this.update(n, true);
      case 'BinaryExpression': return this.binary(n);
      case 'LogicalExpression': return this.logical(n);
      case 'ConditionalExpression': return this.conditional(n);
      case 'AssignmentExpression': return this.assign(n, true);
      case 'SequenceExpression': { for (const x of n.expressions.slice(0, -1)) this.exprStmt(x); return this.expr(n.expressions[n.expressions.length - 1]); }
      case 'MemberExpression': return this.member(n);
      case 'ChainExpression': return this.chain(n.expression);
      case 'CallExpression': return this.call(n);
      case 'NewExpression': return this.newExpr(n);
      case 'AwaitExpression': { const v = this.expr(n.argument); return { c: `${this.H('__AWAIT')}(${v.c})`, prim: true }; }
      case 'YieldExpression': {
        const v = n.argument ? this.expr(n.argument).c : 'nil';
        return { c: `${this.H(n.delegate ? '__YIELDS' : '__YIELD')}(${v})`, prim: true };
      }
      case 'ParenthesizedExpression': return this.expr(n.expression);
      case 'ClassExpression': return this.classExpr(n);
      case 'MetaProperty': return { c: `__R.import_meta(${luaStr(this.file)})`, prim: true };
      case 'ImportExpression': {
        if (n.source.type !== 'Literal') throw this.err(n, 'dynamic import of a computed path');
        return { c: `__R.dynimport(${luaStr(this.resolve(n.source.value))})`, prim: true, t: 'obj' };
      }
      default: throw this.err(n, 'expression ' + n.type);
    }
  }
  literal(n) {
    if (n.regex) return { c: `${this.H('__RE')}(${luaStr(n.regex.pattern)}, ${luaStr(n.regex.flags)})`, prim: true, t: 'obj' };
    if (n.value === null) return { c: 'nil', simple: true, konst: true, t: 'nil' };
    if (typeof n.value === 'boolean') return { c: String(n.value), simple: true, konst: true, t: 'bool' };
    if (typeof n.value === 'number') return { c: luaNum(n.value), simple: true, konst: true, t: 'num', num: n.value };
    if (typeof n.value === 'string') return { c: luaStr(n.value), simple: true, konst: true, t: 'str', str: n.value };
    throw this.err(n, 'literal ' + typeof n.value);
  }
  ident(n) {
    const name = n.name;
    const b = this.scope.find(name);
    if (b) return { c: b.code, simple: true, konst: b.isConst && !b.liveExport, prim: true, t: b.t };
    switch (name) {
      case 'undefined': return { c: 'nil', simple: true, konst: true, t: 'nil' };
      case 'NaN': return { c: '(0/0)', simple: true, konst: true, t: 'num' };
      case 'Infinity': return { c: 'math.huge', simple: true, konst: true, t: 'num', prim: true };
      case 'globalThis': return { c: this.H('__G'), simple: true, konst: true, prim: true, t: 'obj' };
    }
    return { c: propOf(this.H('__G'), name), simple: true, prim: true };
  }
  template(n) {
    const parts = [];
    const exprs = this.list(n.expressions);
    n.quasis.forEach((q, i) => {
      if (q.value.cooked) parts.push(luaStr(q.value.cooked));
      if (i < exprs.length) parts.push(this.strOf(exprs[i]));
    });
    if (!parts.length) return { c: '""', t: 'str', konst: true, simple: true };
    return { c: parts.length === 1 ? parts[0] : `(${parts.join(' .. ')})`, t: 'str', prim: parts.length > 1, konst: n.expressions.length === 0 };
  }
  strOf(e) { return e.t === 'str' ? this.paren(e) : `${this.H('__S')}(${e.c})`; }
  arrayLit(n) {
    const els = this.list(n.elements.map(e => e && e.type === 'SpreadElement' ? e.argument : e));
    if (n.elements.some(e => e && e.type === 'SpreadElement')) {
      const flags = n.elements.map(e => e && e.type === 'SpreadElement' ? 's' : 'v').join('');
      return { c: `${this.H('__ARRCAT')}(${luaStr(flags)}${els.map(e => ', ' + e.c).join('')})`, t: 'arr', prim: true };
    }
    if (!els.length) return { c: `${this.H('__A')}({}, 0)`, t: 'arr', prim: true };
    const [first, ...more] = els;
    return { c: `${this.H('__A')}({[0]=${first.c}${more.map(e => ', ' + e.c).join('')}}, ${els.length})`, t: 'arr', prim: true };
  }
  objectLit(n) {
    const props = n.properties;
    const dynamic = props.some(p => p.type === 'SpreadElement' || p.computed);
    const acc = props.filter(p => p.type === 'Property' && (p.kind === 'get' || p.kind === 'set'));
    if (acc.length) {
      if (acc.some(p => p.computed)) throw this.err(acc[0], 'computed object accessor');
      const base = this.objectLit({ ...n, properties: props.filter(p => !acc.includes(p)) });
      const byKey = new Map();
      for (const p of acc) { const k = p.key.type === 'Identifier' ? p.key.name : String(p.key.value); if (!byKey.has(k)) byKey.set(k, { get: 'nil', set: 'nil' }); byKey.get(k)[p.kind] = this.func(p.value, {}); }
      const parts = [...byKey].map(([k, a]) => `${luaStr(k)}, ${a.get}, ${a.set}`);
      return { c: `${this.H('__OACC')}(${base.c}, ${parts.join(', ')})`, t: 'obj', prim: true };
    }
    const keyOf = p => p.key.type === 'Identifier' ? p.key.name : String(p.key.value);
    const valueNode = p => p.type === 'SpreadElement' ? p.argument : p.value;
    if (!dynamic) {
      const vals = this.list(props.map(p => p.method || p.value.type === 'FunctionExpression' || p.value.type === 'ArrowFunctionExpression' ? null : p.value));
      const keys = []; const seen = new Set(); const fields = [];
      props.forEach((p, i) => {
        const kv = keyValue(keyOf(p));
        let v = vals[i].c;
        if (p.method || p.value.type === 'FunctionExpression' || p.value.type === 'ArrowFunctionExpression') v = this.func(p.value, { self: p.value.type === 'FunctionExpression' && p.value.id ? p.value.id.name : null });
        fields.push(`${fieldKey(kv)}=${v}`);
        const sig = typeof kv + ':' + kv;
        if (!seen.has(sig)) { seen.add(sig); keys.push(kv); }
      });
      if (!keys.length) return { c: `${this.H('__O')}()`, t: 'obj', prim: true };
      return { c: `${this.H('__OL')}({${fields.join(', ')}}, ${this.keyList(keys)})`, t: 'obj', prim: true };
    }
    // dynamic: keys and values in order
    const nodes = [];
    for (const p of props) {
      if (p.type === 'SpreadElement') nodes.push(null, p.argument);
      else nodes.push(p.computed ? p.key : null, p.method ? null : p.value);
    }
    const vals = this.list(nodes);
    const args = [];
    let i = 0;
    for (const p of props) {
      if (p.type === 'SpreadElement') { args.push(this.H('__SP'), vals[i + 1].c); }
      else {
        const k = p.computed ? vals[i].c : keyCode(keyValue(keyOf(p)));
        const v = p.method ? this.func(p.value, {}) : vals[i + 1].c;
        args.push(k, v);
      }
      i += 2;
    }
    return { c: `${this.H('__OB')}(${args.join(', ')})`, t: 'obj', prim: true };
  }
  unary(n) {
    const op = n.operator;
    if (op === 'typeof') { const v = this.expr(n.argument); return { c: `${this.H('__TYPEOF')}(${v.c})`, t: 'str', prim: true }; }
    if (op === 'delete') { this.deleteExpr(n.argument); return { c: 'true', t: 'bool', konst: true, simple: true }; }
    if (op === 'void') { if (n.argument.type !== 'Literal') this.exprStmt(n.argument); return { c: 'nil', konst: true, simple: true, t: 'nil' }; }
    if (op === '!') return { c: `(not ${this.condWrap(n.argument)})`, t: 'bool' };
    const v = this.expr(n.argument);
    if (op === '-') return v.t === 'num' ? { c: v.num !== undefined ? luaNum(-v.num) : `(-${this.paren(v)})`, t: 'num', konst: v.konst, num: v.num !== undefined ? -v.num : undefined } : { c: `(-${this.H('__NUM')}(${v.c}))`, t: 'num' };
    if (op === '+') return v.t === 'num' ? v : { c: `${this.H('__NUM')}(${v.c})`, t: 'num', prim: true };
    if (op === '~') return { c: `${this.H('__BNOT')}(${v.c})`, t: 'num', prim: true };
    throw this.err(n, 'unary ' + op);
  }
  condWrap(n) { const c = this.cond(n); return /^[\w.]+$/.test(c) || /^\(.*\)$/.test(c) && this.balanced(c) ? c : `(${c})`; }
  balanced(s) { let d = 0; for (let i = 0; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')') { d--; if (d === 0 && i < s.length - 1) return false; } } return d === 0; }
  // A Lua expression whose Lua truthiness equals the JS truthiness of n.
  // `x && x.p`: x passed a truthiness test but may still be a number, string or boolean, so read x.p safely.
  // `a?.b` on a value of unknown type: a number, boolean or function has no Lua fields, so read through __IDX
  idxRead(o, name) { return { c: `${this.H('__IDX')}(${o.c}, ${luaStr(name)})`, prim: true }; }
  guarded(left, op, fn) {
    let id = null;
    if (op === '&&' && left.type === 'Identifier') id = left.name;
    else if (op === '||' && left.type === 'UnaryExpression' && left.operator === '!' && left.argument.type === 'Identifier') id = left.argument.name;
    else if (left.type === 'BinaryExpression' && ((op === '&&' && left.operator === '===') || (op === '||' && left.operator === '!==')) &&
      left.left.type === 'UnaryExpression' && left.left.operator === 'typeof' && left.left.argument.type === 'Identifier') id = left.left.argument.name;
    if (!id) return fn();
    const b = this.scope.find(id);
    if (b && b.t) return fn();
    const saved = this.safeIds; this.safeIds = new Set(saved || []); this.safeIds.add(id);
    try { return fn(); } finally { this.safeIds = saved; }
  }
  cond(n) {
    if (n.type === 'LogicalExpression' && n.operator !== '??') {
      const a = this.cond(n.left);
      const r = this.guarded(n.left, n.operator, () => this.capture(() => this.cond(n.right)));
      if (!r.buf.length) return `(${a} ${n.operator === '&&' ? 'and' : 'or'} ${r.result})`;
      const t = this.temp(); this.emit(`local ${t} = ${a}`); this.out.declared = true;
      this.emit(`if ${n.operator === '&&' ? '' : 'not '}${t} then`); this.splice(r.buf.map(l => '  ' + l)); this.emit(`  ${t} = ${r.result}`); this.emit('end');
      return t;
    }
    if (n.type === 'UnaryExpression' && n.operator === '!') return `(not ${this.condWrap(n.argument)})`;
    const e = this.expr(n);
    return this.truthy(e);
  }
  truthy(e) {
    switch (e.t) {
      case 'bool': return e.c;
      case 'obj': case 'arr': case 'fn': return e.c;
      case 'nil': return 'false';
      case 'num': return e.num !== undefined ? String(!!e.num && e.num === e.num) : (e.simple ? `(${e.c} ~= 0 and ${e.c} == ${e.c})` : `${this.H('__T')}(${e.c})`);
      case 'str': return e.str !== undefined ? String(e.str !== '') : (e.simple ? `(${e.c} ~= "")` : `${this.H('__T')}(${e.c})`);
    }
    if (e.simple && /^[A-Za-z_][\w]*$/.test(e.c)) return `(${e.c} and ${e.c} ~= 0 and ${e.c} ~= "" and ${e.c} == ${e.c})`;
    return `${this.H('__T')}(${e.c})`;
  }
  binary(n) {
    const op = n.operator;
    // typeof x === 'string' and friends
    if ((op === '===' || op === '!==' || op === '==' || op === '!=') && (n.left.type === 'UnaryExpression' && n.left.operator === 'typeof' && n.right.type === 'Literal' || n.right.type === 'UnaryExpression' && n.right.operator === 'typeof' && n.left.type === 'Literal')) {
      const [u, lit] = n.left.type === 'UnaryExpression' ? [n.left, n.right] : [n.right, n.left];
      const v = this.simple(this.expr(u.argument));
      const neg = op[0] === '!';
      let c;
      switch (lit.value) {
        case 'string': case 'number': case 'boolean': c = `type(${v.c}) == "${lit.value}"`; break;
        case 'function': c = `${this.H('__ISFN')}(${v.c})`; break;
        case 'undefined': c = `${v.c} == nil`; break;
        case 'object': c = `${this.H('__ISOBJ')}(${v.c})`; break;
        default: c = 'false';
      }
      return { c: neg ? `(not (${c}))` : `(${c})`, t: 'bool' };
    }
    const [a, b] = this.list([n.left, n.right]);
    const both = t => a.t === t && b.t === t;
    // Numbers in a comparison or a sum not known to be numbers: when both sides are locals or literals (cheap to
    // read twice), test their types inline and only call the runtime for anything else; a call costs more than the
    // sum itself, and the world's noise and meshing do these millions of times.
    // (an operand known to be a number is not tested, so it is evaluated once whichever branch runs; it is only
    // written out twice, so keep it short)
    const dup = (e) => e.num !== undefined || (e.simple && /^[A-Za-z_]\w*$/.test(e.c)) || (e.t === 'num' && e.c.length < 120);
    const fast = (sym, slow) => {
      const test = [a, b].filter((e) => e.t !== 'num').map((e) => `type(${e.c}) == "number"`).join(' and ');
      return `(if ${test} then ${a.c} ${sym} ${b.c} else ${this.H(slow)}(${a.c}, ${b.c}))`;
    };
    switch (op) {
      case '===': case '==': return { c: `(${a.c} == ${b.c})`, t: 'bool' };
      case '!==': case '!=': return { c: `(${a.c} ~= ${b.c})`, t: 'bool' };
      case '<': case '>': case '<=': case '>=': {
        if (both('num') || both('str')) return { c: `(${a.c} ${op} ${b.c})`, t: 'bool' };
        const slow = { '<': '__LT', '>': '__GT', '<=': '__LE', '>=': '__GE' }[op];
        if (dup(a) && dup(b) && a.t !== 'str' && b.t !== 'str') return { c: fast(op, slow), t: 'bool', prim: true };
        return { c: `${this.H(slow)}(${a.c}, ${b.c})`, t: 'bool', prim: true };
      }
      case '+':
        if (both('num')) return { c: `(${a.c} + ${b.c})`, t: 'num' };
        if (a.t === 'str' || b.t === 'str') return { c: `(${this.strOf(a)} .. ${this.strOf(b)})`, t: 'str' };
        if (dup(a) && dup(b) && a.t !== 'bool' && b.t !== 'bool') return { c: fast('+', '__ADD'), prim: true };
        return { c: `${this.H('__ADD')}(${a.c}, ${b.c})`, prim: true, t: (a.t === 'num' && b.t === 'bool') ? 'num' : undefined };
      case '-': case '*': case '/':
        return { c: `(${this.numOf(a)} ${op} ${this.numOf(b)})`, t: 'num' };
      case '%': return { c: `math.fmod(${a.c}, ${b.c})`, t: 'num', prim: true };
      case '**': return { c: `(${this.numOf(a)} ^ ${this.numOf(b)})`, t: 'num' };
      case '|': case '&': case '^': case '<<': case '>>': case '>>>': return this.bitop(op, a, b);
      case 'in': return { c: `${this.H('__IN')}(${a.c}, ${b.c})`, t: 'bool', prim: true };
      case 'instanceof': return { c: `${this.H('__INSTOF')}(${a.c}, ${b.c})`, t: 'bool', prim: true };
    }
    throw this.err(n, 'binary ' + op);
  }
  // Bitwise operators on operands known to be numbers are Luau's bit32, inline (bit32 works on unsigned 32-bit
  // values; xor with the sign bit and subtracting it gives JavaScript's signed result in one step)
  bitop(op, a, b) {
    const signed = (x) => `(bit32.bxor(${x}, 0x80000000) - 0x80000000)`;
    const shift = b.num !== undefined ? String(((b.num % 32) + 32) % 32) : `bit32.band(${b.c}, 31)`;
    if (a.t === 'num' && b.t === 'num') {
      switch (op) {
        case '|': return { c: b.num === 0 ? signed(a.c) : signed(`bit32.bor(${a.c}, ${b.c})`), t: 'num', prim: true };
        case '&': return { c: b.num >= 0 && b.num < 2147483648 && Number.isInteger(b.num) ? `bit32.band(${a.c}, ${b.c})` : signed(`bit32.band(${a.c}, ${b.c})`), t: 'num', prim: true };
        case '^': return { c: `(bit32.bxor(${a.c}, ${b.c}, 0x80000000) - 0x80000000)`, t: 'num', prim: true };
        case '<<': return { c: signed(`bit32.lshift(${a.c}, ${shift})`), t: 'num', prim: true };
        case '>>': return { c: signed(`bit32.arshift(${a.c}, ${shift})`), t: 'num', prim: true };
        case '>>>': return { c: b.num === 0 ? `bit32.band(${a.c})` : `bit32.rshift(${a.c}, ${shift})`, t: 'num', prim: true };
      }
    }
    if (op === '|' && b.num === 0) return { c: `${this.H('__I32')}(${a.c})`, t: 'num', prim: true };
    if (op === '>>>' && b.num === 0) return { c: `${this.H('__U32')}(${a.c})`, t: 'num', prim: true };
    const fn = { '|': '__BOR', '&': '__BAND', '^': '__BXOR', '<<': '__SHL', '>>': '__SHR', '>>>': '__USHR' }[op];
    return { c: `${this.H(fn)}(${a.c}, ${b.c})`, t: 'num', prim: true };
  }
  numOf(e) { return e.t === 'num' || e.t === undefined ? this.paren(e) : `${this.H('__NUM')}(${e.c})`; }
  logical(n) {
    const op = n.operator;
    const a0 = this.expr(n.left);
    const rb = this.guarded(n.left, op, () => this.capture(() => this.expr(n.right)));
    const b = rb.result;
    const exact = a0.t === 'bool' || a0.t === 'obj' || a0.t === 'arr' || a0.t === 'fn';
    if (!rb.buf.length) {
      if (op === '??') { const a = this.simple(a0); return { c: `(if ${a.c} ~= nil then ${a.c} else ${b.c})`, t: a.t === b.t ? a.t : undefined }; }
      if (exact) return { c: `(${a0.c} ${op === '&&' ? 'and' : 'or'} ${b.c})`, t: a0.t === b.t ? a0.t : (op === '&&' ? b.t === 'bool' && a0.t === 'bool' ? 'bool' : undefined : undefined) };
      const a = this.simple(a0);
      const t = op === '||' ? (a.t === b.t ? a.t : undefined) : (a.t === 'bool' && b.t === 'bool' ? 'bool' : undefined);
      return op === '||' ? { c: `(if ${this.truthy(a)} then ${a.c} else ${b.c})`, t } : { c: `(if ${this.truthy(a)} then ${b.c} else ${a.c})`, t };
    }
    // right side needs statements: evaluate it only when needed
    const t = this.local(a0.c);
    const test = op === '??' ? `${t.c} == nil` : op === '||' ? `not ${this.truthy({ ...t, t: a0.t })}` : this.truthy({ ...t, t: a0.t });
    this.emit(`if ${test} then`); this.splice(rb.buf.map(l => '  ' + l)); this.emit(`  ${t.c} = ${b.c}`); this.emit('end');
    return { c: t.c, simple: true, konst: true, prim: true };
  }
  conditional(n) {
    const c = this.cond(n.test);
    const ra = this.capture(() => this.expr(n.consequent)), rb = this.capture(() => this.expr(n.alternate));
    if (!ra.buf.length && !rb.buf.length) return { c: `(if ${c} then ${ra.result.c} else ${rb.result.c})`, t: ra.result.t === rb.result.t ? ra.result.t : undefined };
    const t = this.temp(); this.emit(`local ${t}`); this.out.declared = true;
    this.emit(`if ${c} then`); this.splice(ra.buf.map(l => '  ' + l)); this.emit(`  ${t} = ${ra.result.c}`);
    this.emit('else'); this.splice(rb.buf.map(l => '  ' + l)); this.emit(`  ${t} = ${rb.result.c}`); this.emit('end');
    return { c: t, simple: true, konst: true, prim: true, t: ra.result.t === rb.result.t ? ra.result.t : undefined };
  }
  // ---------- member access ----------
  member(n) {
    if (n.object.type === 'Super') {
      const cls = this.fn.cls; if (!cls) throw this.err(n, 'super outside class');
      const key = n.computed ? this.expr(n.property).c : luaStr(n.property.name);
      return { c: `${cls.ref}.__parent${this.fn.isStatic ? '' : '.prototype'}[${key}]`, prim: true };
    }
    if (!n.computed && n.object.type === 'Identifier' && !this.scope.find(n.object.name)) {
      const g = n.object.name, p = n.property.name;
      if (g === 'Math' && MATH_CONST[p]) return { c: MATH_CONST[p], t: 'num', simple: true, konst: true, prim: true };
      if (g === 'Number') {
        const k = { MAX_SAFE_INTEGER: 9007199254740991, MIN_SAFE_INTEGER: -9007199254740991, EPSILON: Number.EPSILON, MAX_VALUE: Number.MAX_VALUE, MIN_VALUE: Number.MIN_VALUE, POSITIVE_INFINITY: Infinity, NEGATIVE_INFINITY: -Infinity, NaN: NaN }[p];
        if (k !== undefined) return { c: luaNum(k), t: 'num', simple: true, konst: true };
      }
    }
    const [o, k] = this.list([n.object, n.computed ? n.property : null]);
    return this.memberOf(o, n, k);
  }
  memberOf(o, n, k) {
    if (!n.computed) {
      const name = n.property.type === 'PrivateIdentifier' ? '#' + n.property.name : n.property.name;
      if (name === 'length') {
        if (o.t === 'arr') return { c: `${this.paren(o)}.length`, t: 'num', simple: o.simple, prim: true };
        if (o.t === 'str') return { c: `${this.H('__SLEN')}(${o.c})`, t: 'num', simple: o.simple, prim: true };
        return { c: `${this.H('__LEN')}(${o.c})`, t: 'num', simple: o.simple, prim: true };
      }
      // duck-typing probes (three.js asks `x.isVector3` of numbers too) and reads guarded by a truthiness or typeof test
      if (!o.t && ((n.object?.type === 'Identifier' && this.safeIds?.has(n.object.name)) || /^is[A-Z]/.test(name))) return { c: `${this.H('__IDX')}(${o.c}, ${luaStr(name)})`, simple: o.simple, prim: true };
      return { c: propOf(this.paren(o), name), simple: o.simple, prim: true };
    }
    if (k.t === 'str' && k.str !== undefined) {
      const kv = keyValue(k.str);
      if (typeof kv === 'string') return kv === 'length' ? this.memberOf(o, { computed: false, property: { name: 'length' } }) : { c: propOf(this.paren(o), kv), simple: o.simple, prim: true };
      return { c: `${this.paren(o)}[${luaNum(kv)}]`, simple: o.simple, prim: true };
    }
    if (k.t === 'num' && o.t !== 'arr' && o.t !== 'obj') return { c: `${this.H('__IDX')}(${o.c}, ${k.c})`, simple: o.simple && k.simple, prim: true };
    if (k.t === 'num' || k.t === 'str' || o.t === 'arr' || o.t === 'obj') return { c: `${this.paren(o)}[${k.c}]`, simple: o.simple && k.simple, prim: true };
    return { c: `${this.H('__IDX')}(${o.c}, ${k.c})`, simple: o.simple && k.simple, prim: true };
  }
  // ---------- optional chains ----------
  chain(node) {
    try {
      const r = this.capture(() => this.chainTier1(node));
      this.splice(r.buf); return r.result;
    } catch (e) { if (!(e instanceof Tier1Fail)) throw e; }
    // general form: a repeat block that breaks out on the first nil
    const res = this.temp();
    this.emit(`local ${res}`); this.out.declared = true;
    this.emit('repeat'); this.ind++;
    const v = this.chainWalk(node, true);
    this.emit(`${res} = ${v.c}`);
    this.ind--; this.emit('until true');
    return { c: res, simple: true, konst: true, prim: true };
  }
  // Tier 1: nested if-expressions, allowed when nothing after the first `?.` needs statements.
  chainTier1(node) {
    let guards = 0;
    const wrap = [];
    const self = this;
    const guard = (e) => {
      if (!e.simple) { if (guards > 0) throw new Tier1Fail(); e = self.local(e.c, e.t); }
      guards++; wrap.push(e.c); return e;
    };
    const walk = (n) => {
      if (n.type === 'MemberExpression') {
        let o = walk(n.object);
        if (n.optional) o = guard(o);
        if (n.optional && !o.t && !n.computed && n.property.type === 'Identifier') return { ...self.idxRead(o, n.property.name), thisObj: o };
        let k = null;
        if (n.computed) { const r = self.capture(() => self.expr(n.property)); if (r.buf.length) { if (guards) throw new Tier1Fail(); self.splice(r.buf); } k = r.result; }
        const m = self.memberOf(o, n, k); m.thisObj = o; return m;
      }
      if (n.type === 'CallExpression') {
        if (n.callee.type === 'MemberExpression' && !n.optional) {
          let o = walk(n.callee.object);
          if (n.callee.optional) o = guard(o);
          const r = self.capture(() => self.callMember(o, n.callee, n.arguments));
          if (r.buf.length && guards) throw new Tier1Fail();
          self.splice(r.buf); return r.result;
        }
        let f;
        if (n.callee.type === 'MemberExpression') {
          let o = walk(n.callee.object);
          if (n.callee.optional) o = guard(o);
          o = o.simple ? o : (guards ? (() => { throw new Tier1Fail(); })() : self.local(o.c, o.t));
          let k = null;
          if (n.callee.computed) { const r = self.capture(() => self.expr(n.callee.property)); if (r.buf.length) throw new Tier1Fail(); k = r.result; }
          f = self.memberOf(o, n.callee, k); f.thisObj = o;
        } else f = walk(n.callee);
        if (n.optional) f = guard(f);
        const r = self.capture(() => self.list(n.arguments.map(a => a.type === 'SpreadElement' ? a.argument : a)));
        if (r.buf.length && guards) throw new Tier1Fail();
        self.splice(r.buf);
        return { c: `${self.paren(f)}(${[f.thisObj ? f.thisObj.c : 'nil', ...self.argCodes(n.arguments, r.result)].join(', ')})`, prim: true };
      }
      return self.expr(n);
    };
    let code = walk(node).c;
    for (let i = wrap.length - 1; i >= 0; i--) code = `(if ${wrap[i]} == nil then nil else ${code})`;
    return { c: code, prim: !wrap.length };
  }
  chainWalk(n, top) {
    if (n.type === 'MemberExpression') {
      let o = this.chainWalk(n.object);
      if (n.optional) { o = this.local(o.c, o.t); this.emit(`if ${o.c} == nil then break end`); }
      if (n.optional && !o.t && !n.computed && n.property.type === 'Identifier') return { ...this.idxRead(o, n.property.name), thisObj: o };
      const k = n.computed ? this.expr(n.property) : null;
      const m = this.memberOf(o, n, k); m.thisObj = o; return m;
    }
    if (n.type === 'CallExpression') {
      if (n.callee.type === 'MemberExpression' && !n.optional) {
        let o = this.chainWalk(n.callee.object);
        if (n.callee.optional) { o = this.local(o.c, o.t); this.emit(`if ${o.c} == nil then break end`); }
        return this.callMember(o, n.callee, n.arguments);
      }
      let f;
      if (n.callee.type === 'MemberExpression') {
        let o = this.chainWalk(n.callee.object);
        if (n.callee.optional) { o = this.local(o.c, o.t); this.emit(`if ${o.c} == nil then break end`); }
        o = this.simple(o);
        const k = n.callee.computed ? this.expr(n.callee.property) : null;
        f = this.memberOf(o, n.callee, k); f.thisObj = o;
      } else f = this.chainWalk(n.callee);
      if (n.optional) { const tf = this.local(f.c); this.emit(`if ${tf.c} == nil then break end`); tf.thisObj = f.thisObj; f = tf; }
      const args = this.list(n.arguments.map(a => a.type === 'SpreadElement' ? a.argument : a));
      return { c: `${this.paren(f)}(${[f.thisObj ? f.thisObj.c : 'nil', ...this.argCodes(n.arguments, args)].join(', ')})`, prim: true };
    }
    return this.expr(n);
  }
  // ---------- calls ----------
  argCodes(argNodes, vals) {
    const spreadAt = argNodes.findIndex(a => a.type === 'SpreadElement');
    if (spreadAt < 0) return vals.map(v => v.c);
    if (spreadAt === argNodes.length - 1) return [...vals.slice(0, -1).map(v => v.c), `${this.H('__UNPACK')}(${vals[vals.length - 1].c})`];
    const flags = argNodes.map(a => a.type === 'SpreadElement' ? 's' : 'v').join('');
    return [`${this.H('__UNPACK')}(${this.H('__ARRCAT')}(${luaStr(flags)}${vals.map(v => ', ' + v.c).join('')}))`];
  }
  call(n) {
    const callee = n.callee;
    if (callee.type === 'Super') {
      const cls = this.fn.cls; if (!cls) throw this.err(n, 'super() outside class');
      const args = this.list(n.arguments.map(a => a.type === 'SpreadElement' ? a.argument : a));
      this.emit(`${cls.ref}.__parent.__init(${['this', ...this.argCodes(n.arguments, args)].join(', ')})`);
      if (cls.fields.length) this.fieldInits(cls.fields, cls);
      return { c: 'nil', konst: true, simple: true };
    }
    if (callee.type === 'MemberExpression') {
      if (callee.object.type === 'Super') {
        const cls = this.fn.cls; if (!cls) throw this.err(n, 'super outside class');
        const args = this.list(n.arguments.map(a => a.type === 'SpreadElement' ? a.argument : a));
        const key = callee.computed ? `[${this.expr(callee.property).c}]` : (isLuaName(callee.property.name) ? '.' + callee.property.name : `[${luaStr(callee.property.name)}]`);
        return { c: `${cls.ref}.__parent${this.fn.isStatic ? '' : '.prototype'}${key}(${['this', ...this.argCodes(n.arguments, args)].join(', ')})`, prim: true };
      }
      // global helpers: Math.*, String(), etc.
      if (!callee.computed && callee.object.type === 'Identifier' && !this.scope.find(callee.object.name)) {
        const fast = this.globalCall(callee.object.name, callee.property.name, n);
        if (fast) return fast;
      }
      if (!callee.computed && !callee.optional && callee.property.name === 'push' && n.arguments.some(a => a.type === 'SpreadElement')) {
        const r = this.list([callee.object, ...n.arguments.map(a => a.type === 'SpreadElement' ? a.argument : a)]);
        return { c: `${this.H('__PUSHLIST')}(${r[0].c}, ${this.spreadList(n.arguments, r.slice(1))})`, t: 'num', prim: true };
      }
      const r = this.list([callee.object]);
      return this.callMember(r[0], callee, n.arguments);
    }
    if (callee.type === 'Identifier' && !this.scope.find(callee.name)) {
      const fast = this.globalFn(callee.name, n);
      if (fast) return fast;
    }
    const vals = this.list([callee, ...n.arguments.map(a => a.type === 'SpreadElement' ? a.argument : a)]);
    const f = vals[0];
    return { c: `${this.paren(f)}(${['nil', ...this.argCodes(n.arguments, vals.slice(1))].join(', ')})`, prim: true, t: this.retType(callee, null) };
  }
  retType(callee, recvT) {
    const name = callee.type === 'MemberExpression' && !callee.computed ? callee.property.name : null;
    if (!name) return undefined;
    if (name === 'slice' || name === 'concat') return recvT === 'str' ? 'str' : recvT === 'arr' ? 'arr' : undefined;
    if (RET_ARR.has(name)) return 'arr';
    if (RET_STR.has(name)) return name === 'replace' || name === 'repeat' || name === 'padStart' || name === 'padEnd' ? (recvT === 'str' ? 'str' : undefined) : 'str';
    if (RET_NUM.has(name)) return 'num';
    if (RET_BOOL.has(name)) return 'bool';
    return undefined;
  }
  // o.m(args) with o already compiled.
  callMember(o, callee, argNodes) {
    // a callback whose result is only tested for truth: its returns compile as Lua conditions (no truthiness helper calls)
    const f0 = argNodes[0];
    if (!callee.computed && PREDICATE.has(callee.property.name) && f0 && (f0.type === 'ArrowFunctionExpression' || f0.type === 'FunctionExpression') && !f0.async && !f0.generator) f0.__predicate = true;
    const argVals0 = this.capture(() => this.list(argNodes.map(a => a.type === 'SpreadElement' ? a.argument : a)));
    if (argVals0.buf.length && !o.konst) o = this.local(o.c, o.t);
    this.splice(argVals0.buf);
    const args = this.argCodes(argNodes, argVals0.result);
    const t = this.retType(callee, o.t);
    if (callee.computed) {
      const kr = this.capture(() => this.expr(callee.property));
      if (kr.buf.length || !o.simple) { const os = this.local(o.c, o.t); this.splice(kr.buf); return { c: `${os.c}[${kr.result.c}](${[os.c, ...args].join(', ')})`, prim: true, t }; }
      const m = this.memberOf(o, callee, kr.result);
      return { c: `${m.c}(${[o.c, ...args].join(', ')})`, prim: true, t };
    }
    const name = callee.property.type === 'PrivateIdentifier' ? '#' + callee.property.name : callee.property.name;
    if (CONFLICT.has(name)) {
      if (o.t === 'str') return { c: `${propOf(this.H('__SM'), name)}(${[o.c, ...args].join(', ')})`, prim: true, t };
      if (o.t === 'num') return { c: `${propOf(this.H('__NM'), name)}(${[o.c, ...args].join(', ')})`, prim: true, t };
      if (o.t === 'fn') return { c: `${propOf(this.H('__FM'), name)}(${[o.c, ...args].join(', ')})`, prim: true, t };
      if (!(o.t === 'arr' && ARRAY_HAS.has(name)) && o.c !== 'this') return { c: `${this.H('__M')}(${[o.c, luaStr(name), ...args].join(', ')})`, prim: true, t };
    }
    if (isLuaName(name)) return { c: `${this.paren(o)}:${name}(${args.join(', ')})`, prim: true, t };
    const os = this.simple(o);
    return { c: `${os.c}[${luaStr(name)}](${[os.c, ...args].join(', ')})`, prim: true, t };
  }
  // A spread call's arguments as one array: Roblox's Luau passes at most 7999 values to a call, so calls that can spread
  // long arrays (Math.max(...heights), String.fromCharCode(...bytes), out.push(...more)) take the array and work through
  // it in pieces (core.luau LISTCALL, PUSHLIST).
  spreadList(argNodes, vals) {
    if (argNodes.length === 1) return vals[0].c;
    const flags = argNodes.map(a => a.type === 'SpreadElement' ? 's' : 'v').join('');
    return `${this.H('__ARRCAT')}(${luaStr(flags)}${vals.map(v => ', ' + v.c).join('')})`;
  }
  globalCall(g, p, n) {
    const args = () => this.list(n.arguments.map(a => a.type === 'SpreadElement' ? a.argument : a));
    const spread = n.arguments.some(a => a.type === 'SpreadElement');
    const LISTED = { Math: { max: 'fold', min: 'fold', hypot: 'fold' }, String: { fromCharCode: 'concat' } };
    if (spread && LISTED[g]?.[p]) {
      const a = args();
      return { c: `${this.H('__LISTCALL')}(${luaStr(LISTED[g][p])}, ${this.H('__G')}.${g}.${p}, ${this.H('__G')}.${g}, ${this.spreadList(n.arguments, a)})`, t: g === 'Math' ? 'num' : 'str', prim: true };
    }
    if (g === 'Math' && !spread) {
      if (MATH_FN[p]) { const a = args(); return { c: `${MATH_FN[p]}(${a.map(x => x.c).join(', ')})`, t: 'num', prim: true }; }
      if ((p === 'min' || p === 'max') && n.arguments.length >= 2) { const a = args(); return { c: `math.${p}(${a.map(x => x.c).join(', ')})`, t: 'num', prim: true }; }
      if (p === 'round') { const a = args(); return { c: `${this.H('__ROUND')}(${a[0].c})`, t: 'num', prim: true }; }
      if (p === 'trunc') { const a = args(); return { c: `${this.H('__TRUNC')}(${a[0].c})`, t: 'num', prim: true }; }
      if (p === 'pow') { const a = args(); return { c: `(${this.paren(a[0])} ^ ${this.paren(a[1])})`, t: 'num' }; }
      if (p === 'log') { const a = args(); return { c: `math.log(${a[0].c})`, t: 'num', prim: true }; }
      if (p === 'log2') { const a = args(); return { c: `math.log(${a[0].c}, 2)`, t: 'num', prim: true }; }
      if (p === 'log10') { const a = args(); return { c: `math.log10(${a[0].c})`, t: 'num', prim: true }; }
      if (p === 'imul') { const a = args(); return { c: `${this.H('__IMUL')}(${a[0].c}, ${a[1].c})`, t: 'num', prim: true }; }
    }
    if (g === 'Array' && p === 'isArray' && !spread) { const a = args(); return { c: `${this.H('__ISARR')}(${a[0].c})`, t: 'bool', prim: true }; }
    if (g === 'Object' && (p === 'keys' || p === 'values' || p === 'entries') && !spread) { const a = args(); return { c: `${this.H('__G')}.Object.${p}(nil, ${a[0].c})`, t: 'arr', prim: true }; }
    if (g === 'Number' && p === 'isFinite' && !spread) { const a = args(); return { c: `${this.H('__ISFINITE')}(${a[0].c})`, t: 'bool', prim: true }; }
    if (g === 'JSON' || g === 'Object' || g === 'Number' || g === 'String' || g === 'Array' || g === 'Math' || g === 'console' || g === 'Promise' || g === 'Date' || g === 'performance') {
      const a = args();
      const t = g === 'Math' || (g === 'Date' && p === 'now') ? 'num' : g === 'JSON' && p === 'stringify' ? 'str' : (g === 'Array' && (p === 'from' || p === 'of')) || (g === 'Object' && p === 'entries') ? 'arr' : undefined;
      return { c: `${this.H('__G')}.${g}:${p}(${this.argCodes(n.arguments, a).join(', ')})`, prim: true, t };
    }
    return null;
  }
  globalFn(name, n) {
    const spread = n.arguments.some(a => a.type === 'SpreadElement');
    if (spread) return null;
    const a = () => this.list(n.arguments);
    switch (name) {
      case 'String': { const v = a(); return { c: v.length ? this.strOf(v[0]) : '""', t: 'str', prim: true }; }
      case 'Number': { const v = a(); return { c: v.length ? `${this.H('__NUM')}(${v[0].c})` : '0', t: 'num', prim: true }; }
      case 'Boolean': { const v = a(); return { c: v.length ? `${this.H('__T')}(${v[0].c})` : 'false', t: 'bool', prim: true }; }
      case 'isNaN': { const v = a(); return { c: `${this.H('__ISNAN')}(${v[0].c})`, t: 'bool', prim: true }; }
      case 'parseInt': case 'parseFloat': { const v = a(); return { c: `${this.H('__G')}.${name}(nil, ${v.map(x => x.c).join(', ')})`, t: 'num', prim: true }; }
    }
    return null;
  }
  newExpr(n) {
    const args = this.list([n.callee, ...n.arguments.map(a => a.type === 'SpreadElement' ? a.argument : a)]);
    const C = args[0];
    const t = n.callee.type === 'Identifier' && /^(Array|Float32Array|Float64Array|Int8Array|Int16Array|Int32Array|Uint8Array|Uint16Array|Uint32Array|Uint8ClampedArray)$/.test(n.callee.name) ? 'arr' : 'obj';
    return { c: `${this.H('__NEW')}(${[C.c, ...this.argCodes(n.arguments, args.slice(1))].join(', ')})`, prim: true, t };
  }
  // ---------- assignment ----------
  // Store an already-evaluated value into a target expression.
  assignTo(target, v) {
    if (target.type === 'Identifier') {
      const b = this.scope.find(target.name);
      if (b) { if (b.isImport) throw this.err(target, 'assignment to import'); this.emit(`${b.code} = ${v.c}`); }
      else this.emit(`${propOf(this.H('__G'), target.name)} = ${v.c}`);
      return;
    }
    if (target.type === 'MemberExpression') {
      const [o, k] = this.list([target.object, target.computed ? target.property : null]);
      if (!target.computed && target.property.name === 'length') { this.emit(`${this.H('__SETLEN')}(${o.c}, ${v.c})`); return; }
      if (target.computed) {
        if (k.t === 'str' && k.str !== undefined) { const kv = keyValue(k.str); this.emit(`${typeof kv === 'number' ? `${this.paren(o)}[${luaNum(kv)}]` : propOf(this.paren(o), kv)} = ${v.c}`); return; }
        this.emit(`${this.paren(o)}[${k.c}] = ${v.c}`); return;
      }
      this.emit(`${propOf(this.paren(o), target.property.type === 'PrivateIdentifier' ? '#' + target.property.name : target.property.name)} = ${v.c}`); return;
    }
    if (target.type === 'ObjectPattern' || target.type === 'ArrayPattern') { this.pattern(target, this.simple(v), null); return; }
    throw this.err(target, 'assignment target ' + target.type);
  }
  // A target evaluated once, usable for both reading and writing.
  lvalue(target) {
    if (target.type === 'Identifier') {
      const b = this.scope.find(target.name);
      const c = b ? b.code : propOf(this.H('__G'), target.name);
      if (b && b.isImport) throw this.err(target, 'assignment to import');
      return { read: { c, simple: true, prim: true, t: b?.t }, write: c, isLen: false };
    }
    if (target.type === 'MemberExpression') {
      let [o, k] = this.list([target.object, target.computed ? target.property : null]);
      o = this.simple(o);
      if (target.computed) {
        k = this.simple(k);
        if (k.t === 'str' && k.str !== undefined) { const kv = keyValue(k.str); const w = typeof kv === 'number' ? `${o.c}[${luaNum(kv)}]` : propOf(o.c, kv); return { read: { c: w, simple: true, prim: true }, write: w }; }
        const w = `${this.paren(o)}[${k.c}]`;
        return { read: { c: w, simple: true, prim: true }, write: w };
      }
      const name = target.property.type === 'PrivateIdentifier' ? '#' + target.property.name : target.property.name;
      if (name === 'length') return { read: this.memberOf(o, target, null), write: null, obj: o, isLen: true };
      const w = propOf(this.paren(o), name);
      return { read: { c: w, simple: true, prim: true }, write: w };
    }
    throw this.err(target, 'lvalue ' + target.type);
  }
  store(lv, code) { if (lv.isLen) this.emit(`${this.H('__SETLEN')}(${lv.obj.c}, ${code})`); else this.emit(`${lv.write} = ${code}`); }
  assign(n, needValue) {
    const op = n.operator;
    if (op === '=') {
      if (n.left.type === 'Identifier') {
        const v = this.expr(n.right);
        this.assignTo(n.left, v);
        return needValue ? (v.konst ? v : this.ident(n.left)) : undefined;
      }
      if (n.left.type === 'MemberExpression') {
        const [o, k, v0] = this.list([n.left.object, n.left.computed ? n.left.property : null, n.right]);
        let v = v0;
        if (needValue && !v.konst) v = this.local(v.c, v.t);
        if (!n.left.computed && n.left.property.name === 'length') this.emit(`${this.H('__SETLEN')}(${o.c}, ${v.c})`);
        else if (n.left.computed) {
          if (k.t === 'str' && k.str !== undefined) { const kv = keyValue(k.str); this.emit(`${typeof kv === 'number' ? `${this.paren(o)}[${luaNum(kv)}]` : propOf(this.paren(o), kv)} = ${v.c}`); }
          else this.emit(`${this.paren(o)}[${k.c}] = ${v.c}`);
        } else this.emit(`${propOf(this.paren(o), n.left.property.type === 'PrivateIdentifier' ? '#' + n.left.property.name : n.left.property.name)} = ${v.c}`);
        return needValue ? v : undefined;
      }
      const v = this.simple(this.expr(n.right));
      this.pattern(n.left, v, null);
      return needValue ? v : undefined;
    }
    const lv = this.lvalue(n.left);
    if (op === '||=' || op === '&&=' || op === '??=') {
      const test = op === '??=' ? `${lv.read.c} == nil` : op === '||=' ? `not ${this.truthy(lv.read)}` : this.truthy(lv.read);
      const r = this.capture(() => this.expr(n.right));
      this.emit(`if ${test} then`); this.splice(r.buf.map(l => '  ' + l));
      const saved = this.out; const inner = []; this.out = inner; this.store(lv, r.result.c); this.out = saved; this.splice(inner.map(l => '  ' + l));
      this.emit('end');
      return needValue ? lv.read : undefined;
    }
    const v = this.expr(n.right);
    const a = lv.read;
    let code;
    const bop = op.slice(0, -1);
    switch (bop) {
      case '+':
        if (a.t === 'num' && v.t === 'num') { if (!lv.isLen) { this.emit(`${lv.write} += ${v.c}`); return needValue ? a : undefined; } code = `${a.c} + ${v.c}`; }
        else if (a.t === 'str') { if (!lv.isLen) { this.emit(`${lv.write} ..= ${this.strOf(v)}`); return needValue ? a : undefined; } }
        else code = `${this.H('__ADD')}(${a.c}, ${v.c})`;
        break;
      case '-': case '*': case '/':
        if (!lv.isLen) { this.emit(`${lv.write} ${bop}= ${this.paren(v)}`); return needValue ? a : undefined; }
        code = `${a.c} ${bop} ${this.paren(v)}`; break;
      case '**': if (!lv.isLen) { this.emit(`${lv.write} ^= ${this.paren(v)}`); return needValue ? a : undefined; } code = `${a.c} ^ ${this.paren(v)}`; break;
      case '%': code = `math.fmod(${a.c}, ${v.c})`; break;
      case '|': case '&': case '^': case '<<': case '>>': case '>>>': code = this.bitop(bop, a, v).c; break;
      default: throw this.err(n, 'assignment ' + op);
    }
    this.store(lv, code);
    return needValue ? a : undefined;
  }
  update(n, needValue) {
    const lv = this.lvalue(n.argument);
    const d = n.operator === '++' ? '+' : '-';
    if (!needValue) { if (lv.isLen) this.store(lv, `${lv.read.c} ${d} 1`); else this.emit(`${lv.write} ${d}= 1`); return; }
    if (n.prefix) { if (lv.isLen) this.store(lv, `${lv.read.c} ${d} 1`); else this.emit(`${lv.write} ${d}= 1`); return { ...lv.read, t: 'num' }; }
    const old = this.local(lv.read.c, 'num');
    this.store(lv, `${old.c} ${d} 1`);
    return old;
  }
  // ---------- light static typing ----------
  staticType(n) {
    switch (n.type) {
      case 'Literal': return n.regex ? 'obj' : n.value === null ? undefined : typeof n.value === 'number' ? 'num' : typeof n.value === 'string' ? 'str' : typeof n.value === 'boolean' ? 'bool' : undefined;
      case 'TemplateLiteral': return 'str';
      case 'ArrayExpression': return 'arr';
      case 'ObjectExpression': return 'obj';
      case 'FunctionExpression': case 'ArrowFunctionExpression': return 'fn';
      case 'NewExpression': return n.callee.type === 'Identifier' && /Array$/.test(n.callee.name) ? 'arr' : 'obj';
      case 'UnaryExpression': return n.operator === '!' ? 'bool' : n.operator === 'typeof' ? 'str' : n.operator === 'void' ? undefined : n.operator === 'delete' ? 'bool' : 'num';
      case 'BinaryExpression': {
        if (['==', '!=', '===', '!==', '<', '>', '<=', '>=', 'in', 'instanceof'].includes(n.operator)) return 'bool';
        if (n.operator === '+') { const a = this.staticType(n.left), b = this.staticType(n.right); if (a === 'str' || b === 'str') return 'str'; if (a === 'num' && b === 'num') return 'num'; return undefined; }
        return 'num';
      }
      case 'Identifier': { const b = this.scope.find(n.name); return b ? b.t : n.name === 'NaN' || n.name === 'Infinity' ? 'num' : undefined; }
      case 'MemberExpression': if (!n.computed && n.property.name === 'length') return 'num'; if (!n.computed && n.object.type === 'Identifier' && n.object.name === 'Math') return 'num'; return undefined;
      case 'CallExpression': {
        const c = n.callee;
        if (c.type === 'Identifier' && !this.scope.find(c.name)) return { String: 'str', Number: 'num', Boolean: 'bool', parseInt: 'num', parseFloat: 'num', isNaN: 'bool' }[c.name];
        if (c.type === 'MemberExpression' && !c.computed) {
          if (c.object.type === 'Identifier' && !this.scope.find(c.object.name)) {
            if (c.object.name === 'Math') return 'num';
            if (c.object.name === 'Object' && ['keys', 'values', 'entries'].includes(c.property.name)) return 'arr';
            if (c.object.name === 'Array' && ['from', 'of'].includes(c.property.name)) return 'arr';
            if (c.object.name === 'JSON' && c.property.name === 'stringify') return 'str';
          }
          return this.retType(c, this.staticType(c.object));
        }
        return undefined;
      }
      case 'ConditionalExpression': { const a = this.staticType(n.consequent), b = this.staticType(n.alternate); return a === b ? a : undefined; }
      case 'LogicalExpression': { const a = this.staticType(n.left), b = this.staticType(n.right); return a === b && a !== undefined && (n.operator !== '??' || true) ? a : undefined; }
      case 'AssignmentExpression': return this.staticType(n.right);
      case 'SequenceExpression': return this.staticType(n.expressions[n.expressions.length - 1]);
    }
    return undefined;
  }
  // Type of a `let`: its initializer's, if every later assignment keeps it.
  letType(d, kind, scopeNode) {
    if (kind === 'const') return this.staticType(d.init);
    const t = d.init ? this.staticType(d.init) : undefined;
    if (!t || t === 'obj' || t === 'fn' || t === 'arr') return t === 'num' || t === 'str' || t === 'bool' ? t : undefined;
    const name = d.id.name;
    let ok = true;
    const root = scopeNode || this.currentBlockNode;
    if (!root) return undefined;
    walkAll(root, x => {
      if (!ok) return;
      if (x.type === 'UpdateExpression' && x.argument.type === 'Identifier' && x.argument.name === name) { if (t !== 'num') ok = false; }
      if (x.type === 'AssignmentExpression' && x.left.type === 'Identifier' && x.left.name === name) {
        if (x.operator === '=') { const rt = this.staticTypeAssume(x.right, name, t); if (rt !== t) ok = false; }
        else if (x.operator === '+=') { if (t === 'num' && this.staticTypeAssume(x.right, name, t) !== 'num') ok = false; }
        else if (['-=', '*=', '/=', '%=', '**=', '|=', '&=', '^=', '<<=', '>>=', '>>>='].includes(x.operator)) { if (t !== 'num') ok = false; }
        else ok = false;
      }
      if ((x.type === 'ForOfStatement' || x.type === 'ForInStatement') && x.left.type === 'Identifier' && x.left.name === name) ok = false;
    });
    return ok ? t : undefined;
  }
  staticTypeAssume(n, name, t) {
    const b = { name, t, code: name };
    this.scope = new Scope(this.scope, 'assume'); this.scope.vars.set(name, b);
    try { return this.staticType(n); } finally { this.scope = this.scope.parent; }
  }
}

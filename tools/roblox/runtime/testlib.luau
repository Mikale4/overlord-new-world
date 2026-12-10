-- node:test, node:assert/strict and node:fs for the translated tests (the Luau test runner only; not shipped to Roblox).
return function(R)
local G = R.G
local O, A, S, NEW, CLASS, ITER, inspect = R.O, R.A, R.S, R.NEW, R.CLASS, R.ITER, R.inspect
local ownKeys, keyStr, ArrMT = R.ownKeys, R.keyStr, R.ArrMT
local platform = R.platform

---------------------------------------------------------------- node:test
local tests = {}
R.tests = tests
local function test(_, name, a, b)
	local fn = if type(b) == "function" then b else a
	tests[#tests + 1] = { name = S(name), fn = fn }
	local p = R.newPromise()
	R.resolveP(p, nil)
	return p
end
local function describe(_, name, fn) fn(nil) end

---------------------------------------------------------------- node:assert/strict
local AssertionError = CLASS("AssertionError", G.Error)
AssertionError.prototype.name = "AssertionError"
AssertionError.__init = function(this, opts)
	G.Error.__init(this, opts.message)
	this.code = "ERR_ASSERTION"
	this.actual, this.expected, this.operator = opts.actual, opts.expected, opts.operator
end
local function fail(message, default, actual, expected, operator)
	local msg = message
	if msg == nil then msg = default end
	if type(msg) == "table" and R.INSTOF(msg, G.Error) then error(msg, 0) end
	local o = O()
	o.message = S(msg); o.actual = actual; o.expected = expected; o.operator = operator
	error(NEW(AssertionError, o), 0)
end
local function show(v) return inspect(v, 1) end

local function is(a, b)
	if a ~= a and b ~= b then return true end
	if a == 0 and b == 0 and type(a) == "number" and type(b) == "number" then return 1 / a == 1 / b end
	return a == b
end

local function classOf(v)
	local mt = getmetatable(v)
	if mt == ArrMT then return "Array" end
	if mt == nil or mt == R.ObjMT then return "Object" end
	if mt.__class then return mt.__class end
	return mt
end
local deepEq
local function keysEqual(a, b, seen)
	local ka, kb = ownKeys(a), ownKeys(b)
	if #ka ~= #kb then return false end
	local set = {}
	for _, k in kb do set[keyStr(k)] = k end
	for _, k in ka do
		local k2 = set[keyStr(k)]
		if k2 == nil then return false end
		if not deepEq(a[k], b[k2], seen) then return false end
	end
	return true
end
function deepEq(a, b, seen)
	if is(a, b) then return true end
	if type(a) ~= "table" or type(b) ~= "table" then return false end
	if classOf(a) ~= classOf(b) then return false end
	seen = seen or {}
	local pair = seen[a]
	if pair and pair[b] then return true end
	if not pair then pair = {}; seen[a] = pair end
	pair[b] = true
	local mt = getmetatable(a)
	if mt == ArrMT then
		if a.length ~= b.length then return false end
		for i = 0, a.length - 1 do if not deepEq(rawget(a, i), rawget(b, i), seen) then return false end end
		return true
	end
	if mt and mt.__class == G.Map then
		if a.size ~= b.size then return false end
		for _, k, v in R.mapWalk(a) do
			local key = R.unkey(k)
			if not R.ISTRUE(b:has(key)) then return false end
			if not deepEq(v, b:get(key), seen) then return false end
		end
		return true
	end
	if mt and mt.__class == G.Set then
		if a.size ~= b.size then return false end
		for _, k in R.mapWalk(a) do if not b:has(R.unkey(k)) then return false end end
		return true
	end
	if mt and mt.__class == G.Date then return rawget(a, "_t") == rawget(b, "_t") end
	if R.isRegExp(a) then return a.source == b.source and a.flags == b.flags end
	if R.INSTOF(a, G.Error) and (a.message ~= b.message or a.name ~= b.name) then return false end
	return keysEqual(a, b, seen)
end
R.ISTRUE = function(x) return x == true end
R.deepEqual = deepEq

local function testRe(re, s)
	if not R.isRegExp(re) then error(R.typeError("The \"regexp\" argument must be an instance of RegExp"), 0) end
	re.lastIndex = 0
	return re:test(s)
end
local function matchesExpected(err, expected)
	if expected == nil then return true end
	if R.isRegExp(expected) then return testRe(expected, S(if type(err) == "table" and err.message ~= nil then (if R.INSTOF(err, G.Error) then S(err) else err.message) else err)) end
	if R.isClass(expected) then return R.INSTOF(err, expected) end
	if type(expected) == "function" then return R.T(expected(nil, err)) end
	if type(expected) == "table" then
		for _, k in ownKeys(expected) do
			local want, got = expected[k], (if type(err) == "table" then err[k] else nil)
			if R.isRegExp(want) and type(got) == "string" then
				if not testRe(want, got) then return false end
			elseif not deepEq(got, want) then return false end
		end
		return true
	end
	return false
end

local assert = O()
local function okFn(_, v, msg)
	if not R.T(v) then fail(msg, if select("#", v) == 0 then "No value argument passed to `assert.ok()`" else "The expression evaluated to a falsy value:\n\n  assert.ok(" .. show(v) .. ")\n", v, true, "==") end
end
R.callable(assert, function(_, _, v, msg) okFn(nil, v, msg) end)
assert.ok = okFn
assert.equal = function(_, a, b, msg)
	if not is(a, b) then fail(msg, "Expected values to be strictly equal:\n\n" .. show(a) .. " !== " .. show(b) .. "\n", a, b, "strictEqual") end
end
assert.strictEqual = assert.equal
assert.notEqual = function(_, a, b, msg)
	if is(a, b) then fail(msg, "Expected \"actual\" to be strictly unequal to: " .. show(b), a, b, "notStrictEqual") end
end
assert.notStrictEqual = assert.notEqual
assert.deepEqual = function(_, a, b, msg)
	if not deepEq(a, b) then fail(msg, "Expected values to be strictly deep-equal:\n+ actual - expected\n\n+ " .. show(a) .. "\n- " .. show(b) .. "\n", a, b, "deepStrictEqual") end
end
assert.deepStrictEqual = assert.deepEqual
assert.notDeepEqual = function(_, a, b, msg)
	if deepEq(a, b) then fail(msg, "Expected \"actual\" not to be strictly deep-equal to: " .. show(b), a, b, "notDeepStrictEqual") end
end
assert.notDeepStrictEqual = assert.notDeepEqual
assert.match = function(_, s, re, msg)
	if type(s) ~= "string" then fail(msg, "The \"string\" argument must be of type string. Received " .. show(s), s, re, "match") end
	if not testRe(re, s) then fail(msg, "The input did not match the regular expression " .. S(re) .. ". Input:\n\n" .. show(s) .. "\n", s, re, "match") end
end
assert.doesNotMatch = function(_, s, re, msg)
	if type(s) ~= "string" then fail(msg, "The \"string\" argument must be of type string. Received " .. show(s), s, re, "doesNotMatch") end
	if testRe(re, s) then fail(msg, "The input was expected to not match the regular expression " .. S(re) .. ". Input:\n\n" .. show(s) .. "\n", s, re, "doesNotMatch") end
end
assert.fail = function(_, msg) fail(msg, "Failed", nil, nil, "fail") end
assert.throws = function(_, fn, expected, msg)
	if type(expected) == "string" then msg, expected = expected, nil end
	local ok, err = pcall(fn, nil)
	if ok then fail(msg, "Missing expected exception.", nil, expected, "throws") end
	err = R.CATCH(err)
	if not matchesExpected(err, expected) then
		fail(msg, "The error is expected to match: " .. show(expected) .. "\nActual: " .. show(if type(err) == "table" and err.message ~= nil then err.message else err), err, expected, "throws")
	end
end
assert.doesNotThrow = function(_, fn, msg)
	local ok, err = pcall(fn, nil)
	if not ok then fail(msg, "Got unwanted exception.\nActual message: \"" .. S(if type(err) == "table" then err.message else err) .. "\"", err, nil, "doesNotThrow") end
end
assert.rejects = function(_, p, expected, msg)
	if type(expected) == "string" then msg, expected = expected, nil end
	return R.ASYNC(function()
		local promise = p
		if type(p) == "function" then promise = p(nil) end
		local ok, err = pcall(R.AWAIT, promise)
		if ok then fail(msg, "Missing expected rejection.", nil, expected, "rejects") end
		err = R.CATCH(err)
		if not matchesExpected(err, expected) then
			fail(msg, "The error is expected to match: " .. show(expected) .. "\nActual: " .. show(if type(err) == "table" and err.message ~= nil then err.message else err), err, expected, "rejects")
		end
	end)
end
assert.doesNotReject = function(_, p, msg)
	return R.ASYNC(function()
		local promise = if type(p) == "function" then p(nil) else p
		local ok, err = pcall(R.AWAIT, promise)
		if not ok then fail(msg, "Got unwanted rejection.\nActual message: \"" .. S(if type(err) == "table" then err.message else err) .. "\"", err, nil, "doesNotReject") end
	end)
end
assert.AssertionError = AssertionError

---------------------------------------------------------------- node:fs
local function pathOf(p)
	if type(p) == "table" then p = p.pathname end
	p = S(p)
	if string.sub(p, 1, 7) == "file://" then p = string.sub(p, 8) end
	return (string.gsub(p, "%%(%x%x)", function(h) return string.char(tonumber(h, 16)) end))
end
local function enoent(p)
	local e = NEW(G.Error, "ENOENT: no such file or directory, open '" .. p .. "'")
	e.code = "ENOENT"
	return e
end
local fs = O()
fs.readFileSync = function(_, p, enc)
	local path = pathOf(p)
	local s = platform.readFile(path)
	if s == nil then error(enoent(path), 0) end
	return s
end
fs.existsSync = function(_, p) return platform.exists(pathOf(p)) end
fs.readdirSync = function(_, p, opts)
	local path = pathOf(p)
	local list = platform.listDir(path)
	if list == nil then error(enoent(path), 0) end
	table.sort(list, function(a, b) return a.name < b.name end)
	local out = {}
	local withTypes = type(opts) == "table" and R.T(opts.withFileTypes)
	for i, e in list do
		if withTypes then
			local d = O()
			d.name = e.name
			local isDir = e.dir
			d.isDirectory = function() return isDir end
			d.isFile = function() return not isDir end
			out[i - 1] = d
		else
			out[i - 1] = e.name
		end
	end
	return A(out, #list)
end

R.builtins["node:test"] = function()
	local m = O()
	m.default = test; m.test = test; m.it = test; m.describe = describe
	return m
end
R.builtins["node:assert/strict"] = function()
	local m = O()
	m.default = assert
	for _, k in ownKeys(assert) do m[k] = assert[k] end
	return m
end
R.builtins["node:assert"] = R.builtins["node:assert/strict"]
R.builtins["node:fs"] = function()
	local m = O()
	m.default = fs
	for _, k in ownKeys(fs) do m[k] = fs[k] end
	return m
end

---------------------------------------------------------------- running the registered tests
function R.runTests(report)
	local pass, failed = 0, 0
	for _, t in tests do
		local started = platform.clock()
		local ok, err = xpcall(function()
			local r = t.fn(nil)
			if R.isPromise(r) then R.AWAIT(r) end
		end, R.traced)
		local ms = (platform.clock() - started) * 1000
		if ok then pass += 1; report(true, t.name, nil, ms)
		else
			failed += 1
			local e = R.CATCH(err)
			local text
			if type(e) == "table" and R.INSTOF(e, G.Error) then
				text = S(e)
				if not R.INSTOF(e, AssertionError) and rawget(e, "stack") then text ..= "\n" .. rawget(e, "stack") end
			else text = inspect(e) end
			report(false, t.name, text, ms)
		end
	end
	return pass, failed
end
end

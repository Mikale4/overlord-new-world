-- JS semantics for translated code: objects, arrays, classes, operators, errors, strings, numbers, iteration, Map/Set.
-- Part of the Roblox port runtime (see docs/ROBLOX.md). Every JS function value takes `this` as its first argument.
return function(R)
local G = R.G
local type, rawget, rawset, setmetatable, getmetatable, select, tostring, tonumber, error, pcall =
	type, rawget, rawset, setmetatable, getmetatable, select, tostring, tonumber, error, pcall
local floor, huge, fmod, abs = math.floor, math.huge, math.fmod, math.abs
local sbyte, ssub, sfind, sformat, sgsub, srep, slower, supper, schar =
	string.byte, string.sub, string.find, string.format, string.gsub, string.rep, string.lower, string.upper, string.char
local tmove, tclone, tclear, tconcat, tunpack, tremove, tsort = table.move, table.clone, table.clear, table.concat, table.unpack, table.remove, table.sort
local band, bor, bxor, bnot, lshift, rshift, arshift = bit32.band, bit32.bor, bit32.bxor, bit32.bnot, bit32.lshift, bit32.rshift, bit32.arshift
local NaN = 0 / 0

local KEYS = setmetatable({}, { __tostring = function() return "<keys>" end }) -- hidden: insertion-ordered keys of an object
local CLASSOF = setmetatable({}, { __tostring = function() return "<classof>" end }) -- hidden on class prototypes
local SHARED = setmetatable({}, { __mode = "k" }) -- key lists shared by objects made from one literal (copied on first change)
local SP = setmetatable({}, { __tostring = function() return "<spread>" end })
local PROXY = setmetatable({}, { __mode = "k" }) -- proxy -> {target, handler}
R.KEYS, R.CLASSOF, R.SHARED, R.SP, R.PROXY = KEYS, CLASSOF, SHARED, SP, PROXY

---------------------------------------------------------------- numbers
local function numToStr(n)
	if n == floor(n) and n > -1e15 and n < 1e15 then
		if n == 0 then return "0" end
		return sformat("%d", n)
	end
	if n ~= n then return "NaN" end
	if n == huge then return "Infinity" end
	if n == -huge then return "-Infinity" end
	local s = tostring(n)
	local i = sfind(s, "e-0", 1, true)
	if i then s = ssub(s, 1, i + 1) .. ssub(s, i + 3) end
	return s
end
R.numToStr = numToStr

local WS = "[ \t\n\r\v\f]"
local function jsTrim(s)
	if sfind(s, "^[ \t\n\r\v\f]") or sfind(s, "[ \t\n\r\v\f]$") then s = sgsub(sgsub(s, "^[ \t\n\r\v\f]+", ""), "[ \t\n\r\v\f]+$", "") end
	-- no-break space, BOM, line/paragraph separators
	while true do
		local a = ssub(s, 1, 2); local b = ssub(s, 1, 3)
		if a == "\194\160" then s = ssub(s, 3) elseif b == "\239\187\191" or b == "\226\128\168" or b == "\226\128\169" then s = ssub(s, 4)
		elseif sfind(s, "^[ \t\n\r\v\f]") then s = sgsub(s, "^[ \t\n\r\v\f]+", "") else break end
	end
	while true do
		local a = ssub(s, -2); local b = ssub(s, -3)
		if a == "\194\160" then s = ssub(s, 1, -3) elseif b == "\239\187\191" or b == "\226\128\168" or b == "\226\128\169" then s = ssub(s, 1, -4)
		elseif sfind(s, "[ \t\n\r\v\f]$") then s = sgsub(s, "[ \t\n\r\v\f]+$", "") else break end
	end
	return s
end
R.jsTrim = jsTrim

local function strToNum(s)
	s = jsTrim(s)
	if s == "" then return 0 end
	local n = tonumber(s)
	if n == nil then
		if s == "Infinity" or s == "+Infinity" then return huge elseif s == "-Infinity" then return -huge end
		return NaN
	end
	if n ~= n or n == huge or n == -huge then
		local l = slower(s)
		if sfind(l, "inf", 1, true) or sfind(l, "nan", 1, true) then return NaN end
	end
	if sfind(s, "^[+-]0[xXbBoO]") then return NaN end
	return n
end

local toPrim
local function NUM(x)
	local t = type(x)
	if t == "number" then return x end
	if t == "string" then return strToNum(x) end
	if t == "boolean" then return x and 1 or 0 end
	if x == nil then return NaN end
	if t == "table" then
		local p = toPrim(x)
		if type(p) == "table" then return NaN end
		return NUM(p)
	end
	return NaN
end
R.NUM = NUM

---------------------------------------------------------------- objects
local ObjectProto = {}
local ArrayProto = setmetatable({}, { __index = ObjectProto })
R.ObjectProto, R.ArrayProto = ObjectProto, ArrayProto

local function canon(k)
	if type(k) == "string" then
		local b = sbyte(k, 1)
		if b and ((b >= 48 and b <= 57) or b == 45 or b == 73) then
			local n = tonumber(k)
			if n and n == n and numToStr(n) == k then return n end
		end
	end
	return k
end
R.canon = canon

local S
local function keyOf(k)
	local tk = type(k)
	if tk == "string" then return canon(k) end
	if tk == "number" then return k end
	if tk == "boolean" then return k and "true" or "false" end
	if k == nil then return "undefined" end
	return S(k)
end
R.keyOf = keyOf

-- A key list longer than a dozen gets a lookup set (KIDX), kept in step by addKey and DEL, so listing a key stays cheap.
local KIDX = setmetatable({}, { __mode = "k" })
local function listed(ks, k)
	local n = #ks
	if n <= 12 then
		for i = 1, n do if ks[i] == k then return true end end
		return false
	end
	local ix = KIDX[ks]
	if ix == nil then
		ix = {}
		for i = 1, n do ix[ks[i]] = true end
		KIDX[ks] = ix
	end
	return ix[k] == true
end
-- Adds k to t's own keys unless it is there already (a key set to null or undefined stays an own key, as in JS).
local function addKey(t, k)
	local ks = rawget(t, KEYS)
	if ks == nil then rawset(t, KEYS, { k }) return end
	if listed(ks, k) then return end
	if SHARED[ks] then ks = tclone(ks); rawset(t, KEYS, ks) end
	ks[#ks + 1] = k
	local ix = KIDX[ks]
	if ix then ix[k] = true end
end
R.addKey = addKey
function R.keyListed(o, k)
	local ks = rawget(o, KEYS)
	return ks ~= nil and listed(ks, k)
end
local function objNewindex(t, k, v)
	local tk = type(k)
	if tk == "string" then
		local b = sbyte(k, 1)
		if b and ((b >= 48 and b <= 57) or b == 45 or b == 73) then
			local n = canon(k)
			if n ~= k then
				k = n
				if rawget(t, k) ~= nil then rawset(t, k, v) return end
			end
		end
	elseif tk ~= "number" then
		k = keyOf(k)
		if rawget(t, k) ~= nil then rawset(t, k, v) return end
	elseif k ~= k then
		k = "NaN"
	end
	addKey(t, k)
	if v ~= nil then rawset(t, k, v) end
end
R.objNewindex = objNewindex

local function objIndex(t, k)
	if type(k) == "string" then
		local b = sbyte(k, 1)
		if b and ((b >= 48 and b <= 57) or b == 45 or b == 73) then
			local n = canon(k)
			if n ~= k then return rawget(t, n) end
		end
	end
	return ObjectProto[k]
end
local ObjMT = { __index = objIndex, __newindex = objNewindex }
R.ObjMT = ObjMT

local function O() return setmetatable({}, ObjMT) end
R.O = O
function R.OL(t, ks) rawset(t, KEYS, ks); return setmetatable(t, ObjMT) end
function R.keys_shared(list) SHARED[list] = true; return list end

---------------------------------------------------------------- arrays
local function arrNewindex(t, k, v)
	if type(k) == "number" then
		if k >= rawget(t, "length") and k % 1 == 0 then rawset(t, "length", k + 1) end
	elseif type(k) == "string" then
		local n = canon(k)
		if type(n) == "number" then
			if n >= rawget(t, "length") and n % 1 == 0 then rawset(t, "length", n + 1) end
			k = n
		end
	end
	rawset(t, k, v)
end
local ArrMT = { __index = ArrayProto, __newindex = arrNewindex }
R.ArrMT = ArrMT
local function A(t, n) rawset(t, "length", n); return setmetatable(t, ArrMT) end
R.A = A
local function newArr(n) return setmetatable({ length = n or 0 }, ArrMT) end
R.newArr = newArr
local function isArr(x) return type(x) == "table" and getmetatable(x) == ArrMT end
R.ISARR = isArr

-- Own enumerable keys in JS order (integer keys ascending, then insertion order), raw form.
local SEEN = {}
local function ownKeys(o)
	local mt = getmetatable(o)
	if mt == ArrMT then
		local out, n = {}, 0
		for i = 0, rawget(o, "length") - 1 do if rawget(o, i) ~= nil then n += 1; out[n] = i end end
		return out
	end
	local px = PROXY[o]
	if px then return ownKeys(px.target) end
	if mt and rawget(mt, "__ta") then
		local out = {}
		for i = 0, rawget(o, "_n") - 1 do out[i + 1] = i end
		return out
	end
	local ks = rawget(o, KEYS)
	if ks == nil then
		if mt and (mt.__class or mt == ObjMT) then return {} end
		local out = {}
		for k, v in pairs(o) do
			if type(k) == "string" or type(k) == "number" then out[#out + 1] = k end
		end
		tsort(out, function(a, b) return tostring(a) < tostring(b) end)
		return out
	end
	local out, n, ints = {}, 0, nil
	for i = 1, #ks do
		local k = ks[i]
		if not SEEN[k] then
			SEEN[k] = true
			if type(k) == "number" and k >= 0 and k % 1 == 0 and k < 4294967295 then
				if ints == nil then ints = { k } else ints[#ints + 1] = k end
			else
				n += 1; out[n] = k
			end
		end
	end
	tclear(SEEN)
	if ints then
		tsort(ints)
		local m = #ints
		for i = 1, n do ints[m + i] = out[i] end
		return ints
	end
	return out
end
R.ownKeys = ownKeys
local function keyStr(k) if type(k) == "number" then return numToStr(k) end return k end
R.keyStr = keyStr

---------------------------------------------------------------- classes
local function noop() end
local function enableAccessors(C)
	local getters, setters, proto = C.__getters, C.__setters, C.prototype
	rawset(C, "__hasAcc", true)
	local imt = C.__imt
	imt.__index = function(t, k)
		local g = getters[k]
		if g then return g(t) end
		return proto[k]
	end
	imt.__newindex = function(t, k, v)
		local s = setters[k]
		if s then s(t, v) return end
		objNewindex(t, k, v)
	end
end
local function CLASS(name, parent)
	local C, proto = {}, {}
	C.name = name
	C.prototype = proto
	C.__parent = parent
	proto.constructor = C
	proto[CLASSOF] = C
	local imt = { __class = C, __index = proto, __newindex = objNewindex }
	C.__imt = imt
	if parent then
		C.__getters = setmetatable({}, { __index = parent.__getters })
		C.__setters = setmetatable({}, { __index = parent.__setters })
		setmetatable(proto, { __index = parent.prototype })
		setmetatable(C, { __index = parent })
		if parent.__hasAcc then enableAccessors(C) end
	else
		C.__getters, C.__setters = {}, {}
		setmetatable(proto, { __index = ObjectProto })
		C.__init = noop
	end
	return C
end
R.CLASS = CLASS
function R.ACCESSOR(C, key, get, set, isStatic)
	if isStatic then
		local mt = getmetatable(C) or {}
		local sg, ss = rawget(mt, "__sg") or {}, rawget(mt, "__ss") or {}
		mt.__sg, mt.__ss = sg, ss
		if get then sg[key] = get end
		if set then ss[key] = set end
		local parent = C.__parent
		mt.__index = function(t, k) local g = sg[k]; if g then return g(t) end; if parent then return parent[k] end; return nil end
		mt.__newindex = function(t, k, v) local s = ss[k]; if s then s(t, v) return end; rawset(t, k, v) end
		setmetatable(C, mt)
		return
	end
	if get then C.__getters[key] = get end
	if set then C.__setters[key] = set end
	if not rawget(C, "__hasAcc") then enableAccessors(C) end
end
local function NEW(C, ...)
	if type(C) == "function" then
		-- `new f()` on a plain function: f runs with a fresh object; an object it returns replaces it
		local o = setmetatable({}, ObjMT)
		local r = C(o, ...)
		if type(r) == "table" then return r end
		return o
	end
	if C == nil then error(R.typeError("is not a constructor"), 0) end
	local nw = C.__new
	if nw then return nw(C, ...) end
	local o = setmetatable({}, C.__imt)
	C.__init(o, ...)
	return o
end
R.NEW = NEW
function R.INSTOF(o, C)
	if type(o) ~= "table" then return false end
	local mt = getmetatable(o)
	if mt == nil then return false end
	if C == G.Array then return mt == ArrMT end
	if C == G.Object then return true end
	local c = mt.__class
	while c do
		if c == C then return true end
		c = rawget(c, "__parent")
	end
	return false
end
local function isClass(x) return type(x) == "table" and rawget(x, "__imt") ~= nil and rawget(x, "prototype") ~= nil end
R.isClass = isClass

-- Builtin constructors can be called without `new` (and passed as callbacks, e.g. .filter(Boolean)).
local function callable(C, f)
	-- copy the metatable: plain objects share ObjMT, which must never become callable
	local mt = {}
	for k, v in getmetatable(C) or {} do mt[k] = v end
	mt.__call = f
	return setmetatable(C, mt)
end
R.callable = callable

---------------------------------------------------------------- errors
local Error = CLASS("Error")
G.Error = Error
Error.prototype.name = "Error"
Error.__init = function(this, msg, opts)
	this.message = if msg == nil then "" else S(msg)
	rawset(this, "stack", debug.traceback("", 3))
	if type(opts) == "table" and opts.cause ~= nil then this.cause = opts.cause end
end
Error.prototype.toString = function(this)
	local name, msg = S(this.name), S(this.message)
	if msg == "" then return name end
	if name == "" then return msg end
	return name .. ": " .. msg
end
callable(Error, function(C, _, ...) return NEW(C, ...) end)
for _, nm in { "TypeError", "RangeError", "SyntaxError", "ReferenceError", "EvalError", "URIError" } do
	local E = CLASS(nm, Error)
	E.prototype.name = nm
	G[nm] = E
	callable(E, function(C, _, ...) return NEW(C, ...) end)
end
local function typeError(msg) return NEW(G.TypeError, msg) end
R.typeError = typeError
function R.THROW(v) error(v, 0) end
function R.CATCH(e)
	if type(e) == "table" then return e end
	if type(e) == "string" then
		local err = NEW(G.TypeError, e)
		rawset(err, "luaError", true)
		return err
	end
	return e
end

---------------------------------------------------------------- strings (UTF-16 indexing over UTF-8 text)
local asciiCache, asciiCount = {}, 0
local function isAscii(s)
	if #s < 32 then return not sfind(s, "[\128-\255]") end
	local r = asciiCache[s]
	if r == nil then
		r = not sfind(s, "[\128-\255]")
		asciiCount += 1
		if asciiCount > 4096 then tclear(asciiCache); asciiCount = 0 end
		asciiCache[s] = r
	end
	return r
end
R.isAscii = isAscii
local mapCache, mapCount = {}, 0
-- m[i] = byte position of UTF-16 unit i (negative for the low half of a surrogate pair); m.len = UTF-16 length
local function u16map(s)
	local m = mapCache[s]
	if m then return m end
	m = {}
	local pos, n, i = 1, #s, 0
	while pos <= n do
		local c = sbyte(s, pos)
		local l = if c < 0x80 then 1 elseif c < 0xE0 then 2 elseif c < 0xF0 then 3 else 4
		m[i] = pos; i += 1
		if l == 4 then m[i] = -pos; i += 1 end
		pos += l
	end
	m[i] = n + 1
	m.len = i
	mapCount += 1
	if mapCount > 1024 then tclear(mapCache); mapCount = 0 end
	mapCache[s] = m
	return m
end
local function slen(s) if isAscii(s) then return #s end return u16map(s).len end
R.SLEN = slen
-- byte position for a UTF-16 index (0..len)
local function bpos(s, i)
	if isAscii(s) then return i + 1 end
	local m = u16map(s)
	if i >= m.len then return #s + 1 end
	local p = m[i]
	if p < 0 then p = -p end
	return p
end
-- UTF-16 index of a byte position
local function u16at(s, b)
	if isAscii(s) then return b - 1 end
	local m = u16map(s)
	local lo, hi = 0, m.len
	while lo < hi do
		local mid = (lo + hi) // 2
		local p = m[mid]; if p < 0 then p = -p end
		if p < b then lo = mid + 1 else hi = mid end
	end
	return lo
end
R.bpos, R.u16at = bpos, u16at
local function utf8len(c) return if c < 0x80 then 1 elseif c < 0xE0 then 2 elseif c < 0xF0 then 3 else 4 end
R.utf8len = utf8len
local function decodeAt(s, p)
	local c = sbyte(s, p)
	if c == nil then return nil, p end
	if c < 0x80 then return c, p + 1 end
	if c < 0xE0 then return (c - 0xC0) * 64 + (sbyte(s, p + 1) or 0x80) - 0x80, p + 2 end
	if c < 0xF0 then return ((c - 0xE0) * 64 + (sbyte(s, p + 1) or 0x80) - 0x80) * 64 + (sbyte(s, p + 2) or 0x80) - 0x80, p + 3 end
	return (((c - 0xF0) * 64 + (sbyte(s, p + 1) or 0x80) - 0x80) * 64 + (sbyte(s, p + 2) or 0x80) - 0x80) * 64 + (sbyte(s, p + 3) or 0x80) - 0x80, p + 4
end
R.decodeAt = decodeAt

local function toInt(x)
	if x == nil then return 0 end
	if type(x) ~= "number" then x = NUM(x) end
	if x ~= x then return 0 end
	if x >= 0 then return floor(x) end
	return -floor(-x)
end
R.toInt = toInt

local StringProto = setmetatable({}, { __index = ObjectProto })
R.SM = StringProto
local SM = StringProto
-- the character (whole code point) at UTF-16 index i, or ""
local function charAt(s, i)
	if isAscii(s) then
		if i < 0 or i >= #s then return "" end
		return ssub(s, i + 1, i + 1)
	end
	local m = u16map(s)
	if i < 0 or i >= m.len then return "" end
	local p = m[i]
	if p < 0 then return "" end
	local c = sbyte(s, p)
	return ssub(s, p, p + utf8len(c) - 1)
end
function SM.charAt(s, i) return charAt(s, toInt(i)) end
function SM.at(s, i)
	i = toInt(i)
	local n = slen(s)
	if i < 0 then i += n end
	if i < 0 or i >= n then return nil end
	return charAt(s, i)
end
function SM.charCodeAt(s, i)
	i = toInt(i)
	if isAscii(s) then return sbyte(s, i + 1) or NaN end
	local m = u16map(s)
	if i < 0 or i >= m.len then return NaN end
	local p = m[i]
	local low = p < 0
	if low then p = -p end
	local cp = decodeAt(s, p)
	if cp >= 0x10000 then
		cp -= 0x10000
		if low then return 0xDC00 + cp % 0x400 end
		return 0xD800 + cp // 0x400
	end
	return cp
end
function SM.codePointAt(s, i)
	i = toInt(i)
	if isAscii(s) then return sbyte(s, i + 1) end
	local m = u16map(s)
	if i < 0 or i >= m.len then return nil end
	local p = m[i]
	if p < 0 then return SM.charCodeAt(s, i) end
	return (decodeAt(s, p))
end
local function relIndex(x, n, dflt)
	if x == nil then return dflt end
	x = toInt(x)
	if x < 0 then x = math.max(n + x, 0) elseif x > n then x = n end
	return x
end
function SM.slice(s, a, b)
	local n = slen(s)
	a = relIndex(a, n, 0); b = relIndex(b, n, n)
	if a >= b then return "" end
	if isAscii(s) then return ssub(s, a + 1, b) end
	return ssub(s, bpos(s, a), bpos(s, b) - 1)
end
function SM.substring(s, a, b)
	local n = slen(s)
	a = math.min(math.max(toInt(a), 0), n)
	b = if b == nil then n else math.min(math.max(toInt(b), 0), n)
	if a > b then a, b = b, a end
	if a == b then return "" end
	if isAscii(s) then return ssub(s, a + 1, b) end
	return ssub(s, bpos(s, a), bpos(s, b) - 1)
end
function SM.substr(s, a, len)
	local n = slen(s)
	a = relIndex(a, n, 0)
	local b = if len == nil then n else math.min(a + math.max(toInt(len), 0), n)
	return SM.substring(s, a, b)
end
function SM.indexOf(s, sub, from)
	sub = S(sub)
	local n = slen(s)
	from = math.min(math.max(toInt(from), 0), n)
	local r = sfind(s, sub, bpos(s, from), true)
	if r == nil then return -1 end
	return u16at(s, r)
end
function SM.lastIndexOf(s, sub, from)
	sub = S(sub)
	local n = slen(s)
	local limit = if from == nil then n else math.min(math.max(toInt(from), 0), n)
	local best, p = -1, 1
	while true do
		local r = sfind(s, sub, p, true)
		if r == nil then break end
		local u = u16at(s, r)
		if u > limit then break end
		best = u
		p = r + 1
		if p > #s + 1 then break end
	end
	return best
end
function SM.includes(s, sub, from)
	if type(sub) == "table" and sub.exec then error(typeError("First argument to String.prototype.includes must not be a regular expression"), 0) end
	return SM.indexOf(s, sub, from) ~= -1
end
function SM.startsWith(s, sub, pos)
	sub = S(sub)
	local p = if pos == nil then 1 else bpos(s, math.max(toInt(pos), 0))
	return ssub(s, p, p + #sub - 1) == sub
end
function SM.endsWith(s, sub, e)
	sub = S(sub)
	local b = if e == nil then #s + 1 else bpos(s, math.min(math.max(toInt(e), 0), slen(s)))
	return #sub <= b - 1 and ssub(s, b - #sub, b - 1) == sub
end
function SM.toLowerCase(s) return slower(s) end
function SM.toUpperCase(s) return supper(s) end
SM.toLocaleLowerCase, SM.toLocaleUpperCase = SM.toLowerCase, SM.toUpperCase
function SM.trim(s) return jsTrim(s) end
function SM.trimStart(s)
	local t = jsTrim(s .. "x")
	return ssub(t, 1, -2)
end
function SM.trimEnd(s)
	local t = jsTrim("x" .. s)
	return ssub(t, 2)
end
local function padding(fill, need)
	if need <= 0 or fill == "" then return "" end
	local fl = slen(fill)
	local reps = need // fl + 1
	local p = srep(fill, reps)
	return SM.slice(p, 0, need)
end
function SM.padStart(s, len, fill)
	fill = if fill == nil then " " else S(fill)
	return padding(fill, toInt(len) - slen(s)) .. s
end
function SM.padEnd(s, len, fill)
	fill = if fill == nil then " " else S(fill)
	return s .. padding(fill, toInt(len) - slen(s))
end
SM["repeat"] = function(s, n)
	n = toInt(n)
	if n < 0 or n == huge then error(NEW(G.RangeError, "Invalid count value: " .. numToStr(n)), 0) end
	return srep(s, n)
end
function SM.concat(s, ...)
	local parts = { s }
	for i = 1, select("#", ...) do parts[i + 1] = S((select(i, ...))) end
	return tconcat(parts)
end
function SM.localeCompare(a, b)
	b = S(b)
	local la, lb = slower(a), slower(b)
	if la < lb then return -1 elseif la > lb then return 1 end
	if a == b then return 0 end
	if a > b then return -1 end
	return 1
end
function SM.normalize(s) return s end
function SM.toString(s) return s end
function SM.valueOf(s) return s end
function SM.split(s, sep, limit)
	local lim = if limit == nil then 4294967295 else toInt(limit)
	local out, n = {}, 0
	if lim == 0 then return A(out, 0) end
	if sep == nil then out[0] = s; return A(out, 1) end
	if type(sep) == "table" and sep.exec then return R.regexSplit(s, sep, lim) end
	sep = S(sep)
	if sep == "" then
		if isAscii(s) then
			for i = 1, math.min(#s, lim) do out[i - 1] = ssub(s, i, i) end
			return A(out, math.min(#s, lim))
		end
		local p = 1
		while p <= #s and n < lim do
			local l = utf8len(sbyte(s, p))
			out[n] = ssub(s, p, p + l - 1); n += 1; p += l
		end
		return A(out, n)
	end
	local p = 1
	while n < lim do
		local a, b = sfind(s, sep, p, true)
		if a == nil then out[n] = ssub(s, p); n += 1; break end
		out[n] = ssub(s, p, a - 1); n += 1
		p = b + 1
	end
	return A(out, n)
end

---------------------------------------------------------------- number, function and boolean methods
local NumberProto = setmetatable({}, { __index = ObjectProto })
R.NM = NumberProto
local NM = NumberProto
function NM.toFixed(x, d)
	d = toInt(d)
	if x ~= x then return "NaN" end
	if x >= 1e21 or x <= -1e21 then return numToStr(x) end
	if x == 0 then x = 0 end
	local m = abs(x) * 10 ^ d
	local fr = m - floor(m)
	if fr == 0.5 then
		local r = (floor(m) + 1) / 10 ^ d
		local s = sformat("%." .. d .. "f", r)
		if x < 0 then s = "-" .. s end
		return s
	end
	local s = sformat("%." .. d .. "f", x)
	return s
end
local DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz"
function NM.toString(x, radix)
	radix = if radix == nil then 10 else toInt(radix)
	if radix == 10 or x ~= x or x == huge or x == -huge then return numToStr(x) end
	local neg = x < 0
	if neg then x = -x end
	local ip, fp = floor(x), x - floor(x)
	local digits = {}
	if ip == 0 then digits[1] = "0" end
	while ip > 0 do
		local d = fmod(ip, radix)
		table.insert(digits, 1, ssub(DIGITS, d + 1, d + 1))
		ip = (ip - d) / radix
	end
	local s = tconcat(digits)
	if fp > 0 then
		local f = {}
		for _ = 1, 20 do
			fp *= radix
			local d = floor(fp)
			f[#f + 1] = ssub(DIGITS, d + 1, d + 1)
			fp -= d
			if fp == 0 then break end
		end
		s = s .. "." .. tconcat(f)
	end
	return if neg then "-" .. s else s
end
function NM.toPrecision(x, p)
	if p == nil then return numToStr(x) end
	p = toInt(p)
	if x ~= x or x == huge or x == -huge then return numToStr(x) end
	if x == 0 then return if p > 1 then "0." .. srep("0", p - 1) else "0" end
	local e = floor(math.log10(abs(x)))
	local s = sformat("%." .. (p - 1) .. "e", x)
	local mant, ex = string.match(s, "^(.-)e([-+]%d+)$")
	e = tonumber(ex)
	if e < -6 or e >= p then
		return mant .. "e" .. (if e >= 0 then "+" else "-") .. tostring(abs(e))
	end
	return sformat("%." .. math.max(p - 1 - e, 0) .. "f", x)
end
function NM.toLocaleString(x, locale, opts)
	if x ~= x then return "NaN" end
	local maxF = 3
	local minF = 0
	if type(opts) == "table" then
		if opts.maximumFractionDigits ~= nil then maxF = opts.maximumFractionDigits end
		if opts.minimumFractionDigits ~= nil then minF = opts.minimumFractionDigits; if maxF < minF then maxF = minF end end
	end
	local s = NM.toFixed(x, maxF)
	local neg = ssub(s, 1, 1) == "-"
	if neg then s = ssub(s, 2) end
	local ip, fp = string.match(s, "^(%d+)%.?(%d*)$")
	if ip == nil then return s end
	while #fp > minF and ssub(fp, -1) == "0" do fp = ssub(fp, 1, -2) end
	local out = sgsub(ip, "^(%d+)(%d%d%d)$", "%1,%2")
	local k
	repeat out, k = sgsub(out, "^(%d+)(%d%d%d)", "%1,%2") until k == 0
	if fp ~= "" then out = out .. "." .. fp end
	if neg and out ~= "0" then out = "-" .. out end
	return out
end
function NM.valueOf(x) return x end

local FunctionProto = setmetatable({}, { __index = ObjectProto })
R.FM = FunctionProto
local function callf(f, thisArg, ...)
	if type(f) == "function" then return f(thisArg, ...) end
	local mt = getmetatable(f)
	if mt and mt.__call then return f(thisArg, ...) end
	error(typeError(S(f) .. " is not a function"), 0)
end
R.callf = callf
FunctionProto.call = function(f, thisArg, ...) return callf(f, thisArg, ...) end
local UNPACK
FunctionProto.apply = function(f, thisArg, args)
	if args == nil then return callf(f, thisArg) end
	return callf(f, thisArg, UNPACK(args))
end
FunctionProto.bind = function(f, thisArg, ...)
	local n = select("#", ...)
	if n == 0 then return function(_, ...) return callf(f, thisArg, ...) end end
	local bound = { ... }
	return function(_, ...)
		local args = tclone(bound)
		local m = select("#", ...)
		for i = 1, m do args[n + i] = (select(i, ...)) end
		return callf(f, thisArg, tunpack(args, 1, n + m))
	end
end
FunctionProto.toString = function() return "function () { [native code] }" end
local BoolProto = setmetatable({ toString = function(b) return if b then "true" else "false" end, valueOf = function(b) return b end }, { __index = ObjectProto })
R.BoolProto = BoolProto

function R.M(o, name, ...)
	local t = type(o)
	if t == "table" then
		local f = o[name]
		if f == nil then error(typeError((if isClass(o) then o.name else "object") .. "." .. tostring(name) .. " is not a function"), 0) end
		return f(o, ...)
	elseif t == "string" then
		return StringProto[name](o, ...)
	elseif t == "number" then
		local f = NumberProto[name]
		if f == nil then error(typeError("number." .. tostring(name) .. " is not a function"), 0) end
		return f(o, ...)
	elseif t == "function" then
		return FunctionProto[name](o, ...)
	elseif t == "boolean" then
		return BoolProto[name](o, ...)
	end
	error(typeError("Cannot read properties of undefined (reading '" .. tostring(name) .. "')"), 0)
end

---------------------------------------------------------------- conversions and operators
function toPrim(x)
	local mt = getmetatable(x)
	if mt == ArrMT then return S(x) end
	local v = x.valueOf
	if v ~= nil and v ~= ObjectProto.valueOf then
		local r = v(x)
		if type(r) ~= "table" then return r end
	end
	return S(x)
end
R.toPrim = toPrim

function S(x)
	local t = type(x)
	if t == "string" then return x end
	if t == "number" then return numToStr(x) end
	if x == nil then return "undefined" end
	if t == "boolean" then return if x then "true" else "false" end
	if t == "table" then
		if isClass(x) then return "class " .. tostring(x.name) end
		local f = x.toString
		if type(f) == "function" then
			local r = f(x)
			if type(r) == "string" then return r end
			return S(r)
		end
		return "[object Object]"
	end
	if t == "function" then return "function () { [native code] }" end
	return tostring(x)
end
R.S = S

function R.T(x) return x ~= nil and x ~= false and x ~= 0 and x ~= "" and x == x end
function R.ADD(a, b)
	local ta, tb = type(a), type(b)
	if ta == "number" and tb == "number" then return a + b end
	if ta == "string" then
		if tb == "string" then return a .. b end
		if tb == "table" then b = toPrim(b) end
		return a .. S(b)
	end
	if tb == "string" then
		if ta == "table" then a = toPrim(a) end
		return S(a) .. b
	end
	if ta == "table" then a = toPrim(a); ta = type(a) end
	if tb == "table" then b = toPrim(b); tb = type(b) end
	if ta == "string" or tb == "string" then return S(a) .. S(b) end
	return NUM(a) + NUM(b)
end
local function prim(x) if type(x) == "table" then return toPrim(x) end return x end
function R.LT(a, b)
	local ta, tb = type(a), type(b)
	if ta == tb and (ta == "number" or ta == "string") then return a < b end
	a, b = prim(a), prim(b)
	if type(a) == "string" and type(b) == "string" then return a < b end
	return NUM(a) < NUM(b)
end
function R.GT(a, b)
	local ta, tb = type(a), type(b)
	if ta == tb and (ta == "number" or ta == "string") then return a > b end
	a, b = prim(a), prim(b)
	if type(a) == "string" and type(b) == "string" then return a > b end
	return NUM(a) > NUM(b)
end
function R.LE(a, b)
	local ta, tb = type(a), type(b)
	if ta == tb and (ta == "number" or ta == "string") then return a <= b end
	a, b = prim(a), prim(b)
	if type(a) == "string" and type(b) == "string" then return a <= b end
	return NUM(a) <= NUM(b)
end
function R.GE(a, b)
	local ta, tb = type(a), type(b)
	if ta == tb and (ta == "number" or ta == "string") then return a >= b end
	a, b = prim(a), prim(b)
	if type(a) == "string" and type(b) == "string" then return a >= b end
	return NUM(a) >= NUM(b)
end
local function si(u) if u >= 2147483648 then return u - 4294967296 end return u end
local function n32(x) if type(x) ~= "number" then x = NUM(x) end return x end
R.n32 = n32
-- (each checks its own arguments rather than call n32: these run millions of times in the world's noise and hashes)
function R.I32(x) if type(x) ~= "number" then x = NUM(x) end local r = band(x) if r >= 2147483648 then return r - 4294967296 end return r end
function R.U32(x) if type(x) ~= "number" then x = NUM(x) end return band(x) end
function R.BOR(a, b)
	if type(a) ~= "number" then a = NUM(a) end
	if type(b) ~= "number" then b = NUM(b) end
	local r = bor(a, b)
	if r >= 2147483648 then return r - 4294967296 end
	return r
end
function R.BAND(a, b)
	if type(a) ~= "number" then a = NUM(a) end
	if type(b) ~= "number" then b = NUM(b) end
	local r = band(a, b)
	if r >= 2147483648 then return r - 4294967296 end
	return r
end
function R.BXOR(a, b)
	if type(a) ~= "number" then a = NUM(a) end
	if type(b) ~= "number" then b = NUM(b) end
	local r = bxor(a, b)
	if r >= 2147483648 then return r - 4294967296 end
	return r
end
function R.BNOT(a) return si(bnot(n32(a))) end
function R.SHL(a, b)
	if type(a) ~= "number" then a = NUM(a) end
	if type(b) ~= "number" then b = NUM(b) end
	local r = lshift(a, band(b, 31))
	if r >= 2147483648 then return r - 4294967296 end
	return r
end
function R.SHR(a, b)
	if type(a) ~= "number" then a = NUM(a) end
	if type(b) ~= "number" then b = NUM(b) end
	local r = arshift(a, band(b, 31))
	if r >= 2147483648 then return r - 4294967296 end
	return r
end
function R.USHR(a, b)
	if type(a) ~= "number" then a = NUM(a) end
	if type(b) ~= "number" then b = NUM(b) end
	return rshift(a, band(b, 31))
end
-- Math.imul: the low 32 bits of the product, in plain arithmetic on 16-bit halves (every step is exact in a double)
function R.IMUL(a, b)
	if type(a) ~= "number" then a = NUM(a) end
	if type(b) ~= "number" then b = NUM(b) end
	a, b = band(a), band(b)
	local al, bl = a % 65536, b % 65536
	local r = (al * bl + ((a - al) / 65536 * bl + al * ((b - bl) / 65536)) % 65536 * 65536) % 4294967296
	if r >= 2147483648 then return r - 4294967296 end
	return r
end
function R.ROUND(x) return floor(x + 0.5) end
function R.TRUNC(x) if x >= 0 then return floor(x) end return -floor(-x) end
function R.ISNAN(x) x = NUM(x); return x ~= x end
function R.ISFINITE(x) return type(x) == "number" and x == x and x ~= huge and x ~= -huge end
function R.TYPEOF(x)
	local t = type(x)
	if t == "nil" then return "undefined" end
	if t == "table" then if isClass(x) or (getmetatable(x) and getmetatable(x).__call and not PROXY[x]) then return "function" end return "object" end
	return t
end
function R.ISFN(x) return type(x) == "function" or (type(x) == "table" and (isClass(x) or ((getmetatable(x) or {}).__call ~= nil and not PROXY[x]))) end
function R.ISOBJ(x) return type(x) == "table" and not R.ISFN(x) end

local function strIndex(s, k)
	if type(k) == "number" then
		if k % 1 ~= 0 then return nil end
		local c = charAt(s, k)
		return if c == "" then nil else c
	end
	if k == "length" then return slen(s) end
	local n = canon(k)
	if type(n) == "number" then return strIndex(s, n) end
	return StringProto[k]
end
function R.IDX(o, k)
	local t = type(o)
	if t == "table" then return o[k] end
	if t == "string" then return strIndex(o, k) end
	if t == "number" then return NumberProto[k] end
	if t == "boolean" then return BoolProto[k] end
	if t == "function" then return FunctionProto[k] end
	return o[k]
end
function R.LEN(x)
	local t = type(x)
	if t == "string" then return slen(x) end
	if t == "table" then return x.length end
	if t == "function" then return 0 end
	error(typeError("Cannot read properties of " .. (if x == nil then "undefined" else S(x)) .. " (reading 'length')"), 0)
end
function R.SETLEN(o, n)
	if getmetatable(o) == ArrMT then
		local len = rawget(o, "length")
		for i = n, len - 1 do rawset(o, i, nil) end
		rawset(o, "length", n)
	else
		o.length = n
	end
end
function R.IN(k, o)
	if type(o) ~= "table" then error(typeError("Cannot use 'in' operator to search for '" .. S(k) .. "' in " .. S(o)), 0) end
	local px = PROXY[o]
	if px then
		local h = px.handler
		local has = h.has
		if has then return R.T(has(h, px.target, k)) end
		return R.IN(k, px.target)
	end
	k = keyOf(k)
	if rawget(o, k) ~= nil then return true end
	if getmetatable(o) == ArrMT then return type(k) == "string" and ArrayProto[k] ~= nil end
	if o[k] ~= nil then return true end
	return R.keyListed(o, k)
end
function R.DEL(o, k)
	if type(o) ~= "table" then return true end
	local px = PROXY[o]
	if px then
		local h = px.handler
		if h.deleteProperty then return R.T(h.deleteProperty(h, px.target, k)) end
		o = px.target
	end
	k = keyOf(k)
	if rawget(o, k) == nil and not R.keyListed(o, k) then return true end
	rawset(o, k, nil)
	local ks = rawget(o, KEYS)
	if ks then
		if SHARED[ks] then ks = tclone(ks); rawset(o, KEYS, ks) end
		for i = #ks, 1, -1 do if ks[i] == k then tremove(ks, i) end end
		local ix = KIDX[ks]
		if ix then ix[k] = nil end
	end
	return true
end

---------------------------------------------------------------- iteration
local function arrNext(a, i)
	i += 1
	if i < rawget(a, "length") then return i, rawget(a, i) end
	return nil
end
R.arrNext = arrNext
local function ITER(o)
	local t = type(o)
	if t == "table" then
		local mt = getmetatable(o)
		if mt == ArrMT then return arrNext, o, -1 end
		local it = o.__iter
		if it then return it(o) end
		local js = o["@@iterator"] -- JS [Symbol.iterator]() returning an iterator object
		if js then o = js(o); if R.isGen(o) then return R.genIter(o) end end
		local nx = o.next
		if type(nx) == "function" then
			local i = 0
			return function()
				local r = nx(o)
				if r == nil or R.T(r.done) then return nil end
				i += 1
				return i, r.value
			end
		end
		error(typeError("object is not iterable"), 0)
	elseif t == "string" then
		local pos, n, i = 1, #o, 0
		return function()
			if pos > n then return nil end
			local l = utf8len(sbyte(o, pos))
			local ch = ssub(o, pos, pos + l - 1)
			pos += l; i += 1
			return i, ch
		end
	end
	error(typeError(S(o) .. " is not iterable"), 0)
end
R.ITER = ITER
function R.ENTRIES(o)
	if o == nil then error(typeError("Cannot convert undefined or null to object"), 0) end
	if type(o) == "string" then
		local arr = SM.split(o, "")
		local i = -1
		return function() i += 1; if i < arr.length then return numToStr(i), arr[i] end; return nil end
	end
	local ks = ownKeys(o)
	local i = 0
	return function()
		i += 1
		local k = ks[i]
		if k == nil then return nil end
		return keyStr(k), o[k]
	end
end
function R.KEYSIT(o)
	if o == nil then error(typeError("Cannot convert undefined or null to object"), 0) end
	local ks = if type(o) == "string" then {} else ownKeys(o)
	if type(o) == "string" then for i = 0, slen(o) - 1 do ks[i + 1] = i end end
	local i = 0
	return function()
		i += 1
		local k = ks[i]
		if k == nil then return nil end
		return i, keyStr(k)
	end
end
function R.VALUESIT(o)
	if o == nil then error(typeError("Cannot convert undefined or null to object"), 0) end
	if type(o) == "string" then return ITER(o) end
	local ks = ownKeys(o)
	local i = 0
	return function()
		i += 1
		local k = ks[i]
		if k == nil then return nil end
		return i, o[k]
	end
end
function R.FORIN(o)
	if o == nil or type(o) == "boolean" or type(o) == "number" then return function() return nil end end
	if type(o) == "string" then
		local n, i = slen(o), -1
		return function() i += 1; if i < n then return i, numToStr(i) end; return nil end
	end
	local ks = ownKeys(o)
	local i = 0
	return function()
		i += 1
		local k = ks[i]
		if k == nil then return nil end
		return i, keyStr(k)
	end
end
-- Roblox's Luau passes at most 7999 values to a call (LUAI_MAXCSTACK); a longer spread would fail there with "too many
-- results to unpack", so say what happened instead.
local MAXSPREAD = 7000
function UNPACK(a)
	if getmetatable(a) ~= ArrMT then a = G.Array.from(nil, a) end
	local n = rawget(a, "length")
	if n > MAXSPREAD then error(NEW(G.RangeError, "spreading " .. n .. " values into a call: Roblox passes at most 7999"), 0) end
	return tunpack(a, 0, n - 1)
end
R.UNPACK = UNPACK
-- f(...list) for functions that can take a long list in pieces: "fold" calls f on each piece and then on the results
-- (Math.max, min, hypot), "concat" joins the strings it returns for each piece (String.fromCharCode).
function R.LISTCALL(kind, f, thisArg, list)
	if getmetatable(list) ~= ArrMT then list = G.Array.from(nil, list) end
	local n = rawget(list, "length")
	if n <= MAXSPREAD then return f(thisArg, tunpack(list, 0, n - 1)) end
	local parts = {}
	for i = 0, n - 1, MAXSPREAD do parts[#parts + 1] = f(thisArg, tunpack(list, i, math.min(i + MAXSPREAD, n) - 1)) end
	if kind == "concat" then return tconcat(parts) end
	return f(thisArg, tunpack(parts))
end
-- o.push(...list), in pieces
function R.PUSHLIST(o, list)
	if getmetatable(list) ~= ArrMT then list = G.Array.from(nil, list) end
	local push = R.IDX(o, "push")
	local n = rawget(list, "length")
	if n <= MAXSPREAD then return callf(push, o, tunpack(list, 0, n - 1)) end
	local len
	for i = 0, n - 1, MAXSPREAD do len = callf(push, o, tunpack(list, i, math.min(i + MAXSPREAD, n) - 1)) end
	return len
end
function R.PACK(...)
	local n = select("#", ...)
	local a = { length = n }
	if n > 0 then tmove({ ... }, 1, n, 0, a) end
	return setmetatable(a, ArrMT)
end
function R.ARRCAT(flags, ...)
	local args = { ... }
	local out, n = {}, 0
	for i = 1, #flags do
		local v = args[i]
		if sbyte(flags, i) == 115 then
			if type(v) == "table" and getmetatable(v) == ArrMT then
				local len = rawget(v, "length")
				if len > 0 then tmove(v, 0, len - 1, n, out) end
				n += len
			elseif v ~= nil then
				for _, x in ITER(v) do out[n] = x; n += 1 end
			else
				error(typeError("undefined is not iterable"), 0)
			end
		else
			out[n] = v; n += 1
		end
	end
	out.length = n
	return setmetatable(out, ArrMT)
end
function R.OB(...)
	local o = setmetatable({}, ObjMT)
	local n = select("#", ...)
	local args = { ... }
	for i = 1, n, 2 do
		local k, v = args[i], args[i + 1]
		if k == SP then
			if type(v) == "table" then
				local ks = ownKeys(v)
				local px = PROXY[v]
				for j = 1, #ks do
					local kk = ks[j]
					local val = if px then v[kk] else rawget(v, kk)
					if rawget(o, kk) ~= nil then rawset(o, kk, val) else objNewindex(o, kk, val) end
				end
			elseif type(v) == "string" then
				local arr = SM.split(v, "")
				for j = 0, arr.length - 1 do objNewindex(o, j, arr[j]) end
			end
		else
			k = keyOf(k)
			if rawget(o, k) ~= nil then rawset(o, k, v) else objNewindex(o, k, v) end
		end
	end
	return o
end
function R.OREST(src, excluded)
	local ex = {}
	for _, k in excluded do ex[keyOf(k)] = true end
	local o = setmetatable({}, ObjMT)
	if src == nil then return o end
	local ks = ownKeys(src)
	for i = 1, #ks do
		local k = ks[i]
		if not ex[k] then objNewindex(o, k, src[k]) end
	end
	return o
end

---------------------------------------------------------------- Object.prototype
function ObjectProto.hasOwnProperty(o, k)
	if type(o) == "string" then return k == "length" or (type(canon(k)) == "number" and canon(k) < slen(o)) end
	local px = PROXY[o]
	if px then o = px.target end
	k = keyOf(k)
	return rawget(o, k) ~= nil or R.keyListed(o, k)
end
function ObjectProto.toString(o) return "[object Object]" end
function ObjectProto.toLocaleString(o) return S(o) end
function ObjectProto.valueOf(o) return o end
function ObjectProto.isPrototypeOf(p, o)
	if type(o) ~= "table" then return false end
	local mt = getmetatable(o)
	local c = mt and mt.__class
	while c do if c.prototype == p then return true end c = rawget(c, "__parent") end
	return false
end
function ObjectProto.propertyIsEnumerable(o, k) return rawget(o, keyOf(k)) ~= nil end

---------------------------------------------------------------- Array.prototype
local AP = ArrayProto
local function truthy(r) return r ~= nil and r ~= false and r ~= 0 and r ~= "" and r == r end
function AP.push(a, ...)
	local n = select("#", ...)
	local len = rawget(a, "length")
	if n == 1 then
		rawset(a, len, (...)); rawset(a, "length", len + 1)
		return len + 1
	end
	for i = 1, n do rawset(a, len + i - 1, (select(i, ...))) end
	rawset(a, "length", len + n)
	return len + n
end
function AP.pop(a)
	local len = rawget(a, "length")
	if len == 0 then return nil end
	local v = rawget(a, len - 1)
	rawset(a, len - 1, nil); rawset(a, "length", len - 1)
	return v
end
function AP.shift(a)
	local len = rawget(a, "length")
	if len == 0 then return nil end
	local v = rawget(a, 0)
	if len > 1 then tmove(a, 1, len - 1, 0) end
	rawset(a, len - 1, nil); rawset(a, "length", len - 1)
	return v
end
function AP.unshift(a, ...)
	local n = select("#", ...)
	local len = rawget(a, "length")
	if n == 0 then return len end
	if len > 0 then tmove(a, 0, len - 1, n) end
	for i = 1, n do rawset(a, i - 1, (select(i, ...))) end
	rawset(a, "length", len + n)
	return len + n
end
function AP.slice(a, s, e)
	local len = rawget(a, "length")
	s = relIndex(s, len, 0); e = relIndex(e, len, len)
	local out = { length = math.max(e - s, 0) }
	if e > s then tmove(a, s, e - 1, 0, out) end
	return setmetatable(out, ArrMT)
end
function AP.splice(a, start, ...)
	local len = rawget(a, "length")
	start = relIndex(start, len, 0)
	local nargs = select("#", ...)
	local del
	if nargs == 0 then del = len - start else del = math.min(math.max(toInt((...)), 0), len - start) end
	local ins = math.max(nargs - 1, 0)
	local removed = { length = del }
	if del > 0 then tmove(a, start, start + del - 1, 0, removed) end
	setmetatable(removed, ArrMT)
	local shift = ins - del
	if shift ~= 0 and start + del < len then tmove(a, start + del, len - 1, start + ins) end
	if shift < 0 then for i = len + shift, len - 1 do rawset(a, i, nil) end end
	for i = 1, ins do rawset(a, start + i - 1, (select(i + 1, ...))) end
	rawset(a, "length", len + shift)
	return removed
end
function AP.concat(a, ...)
	local len = rawget(a, "length")
	local out = {}
	if len > 0 then tmove(a, 0, len - 1, 0, out) end
	local n = len
	for i = 1, select("#", ...) do
		local v = select(i, ...)
		if type(v) == "table" and getmetatable(v) == ArrMT then
			local l = rawget(v, "length")
			if l > 0 then tmove(v, 0, l - 1, n, out) end
			n += l
		else
			out[n] = v; n += 1
		end
	end
	out.length = n
	return setmetatable(out, ArrMT)
end
function AP.join(a, sep)
	sep = if sep == nil then "," else S(sep)
	local len = rawget(a, "length")
	local parts = table.create(len)
	for i = 0, len - 1 do
		local v = rawget(a, i)
		parts[i + 1] = if v == nil then "" elseif type(v) == "string" then v else S(v)
	end
	return tconcat(parts, sep)
end
function AP.toString(a) return AP.join(a, ",") end
AP.toLocaleString = AP.toString
function AP.indexOf(a, x, from)
	local len = rawget(a, "length")
	from = relIndex(from, len, 0)
	for i = from, len - 1 do if rawget(a, i) == x then return i end end
	return -1
end
function AP.lastIndexOf(a, x, from)
	local len = rawget(a, "length")
	local start = if from == nil then len - 1 else relIndex(from, len, len - 1)
	if start >= len then start = len - 1 end
	for i = start, 0, -1 do if rawget(a, i) == x then return i end end
	return -1
end
function AP.includes(a, x, from)
	local len = rawget(a, "length")
	from = relIndex(from, len, 0)
	if x ~= x then
		for i = from, len - 1 do local v = rawget(a, i); if v ~= v then return true end end
		return false
	end
	for i = from, len - 1 do if rawget(a, i) == x then return true end end
	return false
end
function AP.find(a, fn, thisArg)
	for i = 0, rawget(a, "length") - 1 do
		local v = rawget(a, i)
		if truthy(fn(thisArg, v, i, a)) then return v end
	end
	return nil
end
function AP.findIndex(a, fn, thisArg)
	for i = 0, rawget(a, "length") - 1 do if truthy(fn(thisArg, rawget(a, i), i, a)) then return i end end
	return -1
end
function AP.findLast(a, fn, thisArg)
	for i = rawget(a, "length") - 1, 0, -1 do local v = rawget(a, i); if truthy(fn(thisArg, v, i, a)) then return v end end
	return nil
end
function AP.findLastIndex(a, fn, thisArg)
	for i = rawget(a, "length") - 1, 0, -1 do if truthy(fn(thisArg, rawget(a, i), i, a)) then return i end end
	return -1
end
function AP.filter(a, fn, thisArg)
	local out, n = {}, 0
	for i = 0, rawget(a, "length") - 1 do
		local v = rawget(a, i)
		if truthy(fn(thisArg, v, i, a)) then out[n] = v; n += 1 end
	end
	out.length = n
	return setmetatable(out, ArrMT)
end
function AP.map(a, fn, thisArg)
	local len = rawget(a, "length")
	local out = { length = len }
	for i = 0, len - 1 do out[i] = fn(thisArg, rawget(a, i), i, a) end
	return setmetatable(out, ArrMT)
end
function AP.forEach(a, fn, thisArg)
	for i = 0, rawget(a, "length") - 1 do fn(thisArg, rawget(a, i), i, a) end
end
function AP.some(a, fn, thisArg)
	for i = 0, rawget(a, "length") - 1 do if truthy(fn(thisArg, rawget(a, i), i, a)) then return true end end
	return false
end
function AP.every(a, fn, thisArg)
	for i = 0, rawget(a, "length") - 1 do if not truthy(fn(thisArg, rawget(a, i), i, a)) then return false end end
	return true
end
function AP.reduce(a, fn, ...)
	local len = rawget(a, "length")
	local i, acc = 0, nil
	if select("#", ...) == 0 then
		if len == 0 then error(typeError("Reduce of empty array with no initial value"), 0) end
		acc = rawget(a, 0); i = 1
	else
		acc = (...)
	end
	while i < len do acc = fn(nil, acc, rawget(a, i), i, a); i += 1 end
	return acc
end
function AP.reduceRight(a, fn, ...)
	local len = rawget(a, "length")
	local i, acc = len - 1, nil
	if select("#", ...) == 0 then
		if len == 0 then error(typeError("Reduce of empty array with no initial value"), 0) end
		acc = rawget(a, len - 1); i = len - 2
	else
		acc = (...)
	end
	while i >= 0 do acc = fn(nil, acc, rawget(a, i), i, a); i -= 1 end
	return acc
end
function AP.reverse(a)
	local len = rawget(a, "length")
	local i, j = 0, len - 1
	while i < j do
		local x, y = rawget(a, i), rawget(a, j)
		rawset(a, i, y); rawset(a, j, x)
		i += 1; j -= 1
	end
	return a
end
function AP.fill(a, v, s, e)
	local len = rawget(a, "length")
	s = relIndex(s, len, 0); e = relIndex(e, len, len)
	for i = s, e - 1 do rawset(a, i, v) end
	return a
end
local function flatInto(out, n, a, depth)
	for i = 0, rawget(a, "length") - 1 do
		local v = rawget(a, i)
		if depth > 0 and type(v) == "table" and getmetatable(v) == ArrMT then n = flatInto(out, n, v, depth - 1)
		elseif v ~= nil or i < rawget(a, "length") then out[n] = v; n += 1 end
	end
	return n
end
function AP.flat(a, depth)
	depth = if depth == nil then 1 else toInt(depth)
	local out = {}
	local n = flatInto(out, 0, a, depth)
	out.length = n
	return setmetatable(out, ArrMT)
end
function AP.flatMap(a, fn, thisArg) return AP.flat(AP.map(a, fn, thisArg), 1) end
function AP.at(a, i)
	local len = rawget(a, "length")
	i = toInt(i)
	if i < 0 then i += len end
	if i < 0 or i >= len then return nil end
	return rawget(a, i)
end
-- stable merge sort
local function insertion(t, lo, hi, c)
	for i = lo + 1, hi do
		local v = t[i]
		local j = i - 1
		while j >= lo and c(t[j], v) > 0 do t[j + 1] = t[j]; j -= 1 end
		t[j + 1] = v
	end
end
local function msort(t, buf, lo, hi, c)
	if hi - lo < 12 then insertion(t, lo, hi, c) return end
	local mid = (lo + hi) // 2
	msort(t, buf, lo, mid, c)
	msort(t, buf, mid + 1, hi, c)
	if not (c(t[mid], t[mid + 1]) > 0) then return end
	for i = lo, mid do buf[i] = t[i] end
	local i, j, k = lo, mid + 1, lo
	while i <= mid and j <= hi do
		if c(buf[i], t[j]) > 0 then t[k] = t[j]; j += 1 else t[k] = buf[i]; i += 1 end
		k += 1
	end
	while i <= mid do t[k] = buf[i]; i += 1; k += 1 end
end
local function defaultCmp(x, y)
	local sx, sy = S(x), S(y)
	if sx < sy then return -1 elseif sx > sy then return 1 end
	return 0
end
function AP.sort(a, cmp)
	local n = rawget(a, "length")
	if n < 2 then return a end
	local t, m = {}, 0
	for i = 0, n - 1 do local v = rawget(a, i); if v ~= nil then m += 1; t[m] = v end end
	local c
	if cmp == nil then c = defaultCmp
	else
		c = function(x, y)
			local r = cmp(nil, x, y)
			if type(r) ~= "number" then r = NUM(r) end
			return r
		end
	end
	msort(t, {}, 1, m, c)
	for i = 1, m do rawset(a, i - 1, t[i]) end
	for i = m, n - 1 do rawset(a, i, nil) end
	return a
end
function AP.toSorted(a, cmp) return AP.sort(AP.slice(a), cmp) end
function AP.toReversed(a) return AP.reverse(AP.slice(a)) end
AP["with"] = function(a, i, v)
	local b = AP.slice(a)
	i = toInt(i)
	if i < 0 then i += rawget(a, "length") end
	rawset(b, i, v)
	return b
end
function AP.set(a, src, offset)
	offset = toInt(offset)
	local len = src.length
	for i = 0, len - 1 do rawset(a, offset + i, src[i]) end
	if offset + len > rawget(a, "length") then rawset(a, "length", offset + len) end
end
AP.subarray = AP.slice
local function arrayIterator(a, kind)
	local i = -1
	local it = setmetatable({}, ObjMT)
	local function nextv()
		i += 1
		if i >= rawget(a, "length") then return nil end
		if kind == "k" then return i end
		if kind == "v" then return rawget(a, i) end
		return A({ [0] = i, rawget(a, i) }, 2)
	end
	rawset(it, "next", function()
		local done = i + 1 >= rawget(a, "length")
		local v = nextv()
		return R.OL({ value = v, done = done }, R.keys_shared({ "value", "done" }))
	end)
	rawset(it, "__iter", function() return function() if i + 1 >= rawget(a, "length") then return nil end local v = nextv(); return i, v end end)
	return it
end
function AP.keys(a) return arrayIterator(a, "k") end
function AP.values(a) return arrayIterator(a, "v") end
function AP.entries(a) return arrayIterator(a, "e") end

---------------------------------------------------------------- Map, Set, WeakMap, WeakSet
local HOLE = setmetatable({}, { __tostring = function() return "<hole>" end })
local NILK = setmetatable({}, { __tostring = function() return "<undefined>" end })
local NANK = setmetatable({}, { __tostring = function() return "<NaN>" end })
local function mkey(k) if k == nil then return NILK end if k ~= k then return NANK end return k end
local function unkey(k) if k == NILK then return nil end if k == NANK then return NaN end return k end

local Map = CLASS("Map")
G.Map = Map
local function mapInit(m)
	rawset(m, "_k", {}); rawset(m, "_v", {}); rawset(m, "_i", {}); rawset(m, "_n", 0); rawset(m, "size", 0); rawset(m, "_gen", 0)
end
local MP = Map.prototype
local function mapCompact(m)
	local k, v, idx, n = rawget(m, "_k"), rawget(m, "_v"), {}, 0
	local nk, nv = {}, {}
	for i = 1, rawget(m, "_n") do
		local key = k[i]
		if key ~= HOLE then n += 1; nk[n] = key; nv[n] = v[i]; idx[key] = n end
	end
	rawset(m, "_k", nk); rawset(m, "_v", nv); rawset(m, "_i", idx); rawset(m, "_n", n)
	rawset(m, "_gen", rawget(m, "_gen") + 1)
end
function MP.get(m, k)
	local i = rawget(m, "_i")[mkey(k)]
	if i then return rawget(m, "_v")[i] end
	return nil
end
function MP.set(m, k, v)
	local kk = mkey(k)
	local idx = rawget(m, "_i")
	local i = idx[kk]
	if i then rawget(m, "_v")[i] = v; return m end
	local n, size = rawget(m, "_n"), rawget(m, "size")
	if n - size > 64 and n - size > size then mapCompact(m); n = rawget(m, "_n"); idx = rawget(m, "_i") end
	n += 1
	rawset(m, "_n", n)
	rawget(m, "_k")[n] = kk
	rawget(m, "_v")[n] = v
	idx[kk] = n
	rawset(m, "size", size + 1)
	return m
end
function MP.has(m, k) return rawget(m, "_i")[mkey(k)] ~= nil end
MP["delete"] = function(m, k)
	local kk = mkey(k)
	local idx = rawget(m, "_i")
	local i = idx[kk]
	if not i then return false end
	idx[kk] = nil
	rawget(m, "_k")[i] = HOLE
	rawget(m, "_v")[i] = nil
	rawset(m, "size", rawget(m, "size") - 1)
	return true
end
function MP.clear(m) mapInit(m) end
local function mapWalk(m)
	local i, gen = 0, rawget(m, "_gen")
	local lastKey
	return function()
		if rawget(m, "_gen") ~= gen then
			gen = rawget(m, "_gen")
			i = if lastKey ~= nil then (rawget(m, "_i")[lastKey] or 0) else 0
		end
		local ks = rawget(m, "_k")
		while true do
			i += 1
			if i > rawget(m, "_n") then return nil end
			local k = ks[i]
			if k ~= HOLE then lastKey = k; return i, k, rawget(m, "_v")[i] end
		end
	end
end
function MP.forEach(m, fn, thisArg)
	for _, k, v in mapWalk(m) do fn(thisArg, v, unkey(k), m) end
end
local function makeIterator(walker, pick)
	local it = setmetatable({}, ObjMT)
	local w = walker()
	local done = false
	rawset(it, "next", function()
		if done then return R.OL({ done = true }, R.keys_shared({ "value", "done" })) end
		local i, a, b = w()
		if i == nil then done = true; return R.OL({ done = true }, R.keys_shared({ "value", "done" })) end
		return R.OL({ value = pick(a, b), done = false }, R.keys_shared({ "value", "done" }))
	end)
	rawset(it, "__iter", function()
		return function()
			if done then return nil end
			local i, a, b = w()
			if i == nil then done = true; return nil end
			return i, pick(a, b)
		end
	end)
	return it
end
function R.iterObject(fn) return makeIterator(function() return fn end, function(a) return a end) end
function MP.keys(m) return makeIterator(function() return mapWalk(m) end, function(k) return unkey(k) end) end
function MP.values(m) return makeIterator(function() return mapWalk(m) end, function(_, v) return v end) end
function MP.entries(m) return makeIterator(function() return mapWalk(m) end, function(k, v) return A({ [0] = unkey(k), v }, 2) end) end
function MP.__iter(m)
	local w = mapWalk(m)
	return function()
		local i, k, v = w()
		if i == nil then return nil end
		return i, A({ [0] = unkey(k), v }, 2)
	end
end
function MP.toString() return "[object Map]" end
Map.__new = function(C, iterable)
	local m = setmetatable({}, C.__imt)
	mapInit(m)
	if iterable ~= nil then
		for _, e in ITER(iterable) do MP.set(m, R.IDX(e, 0), R.IDX(e, 1)) end
	end
	return m
end
R.mapWalk, R.unkey = mapWalk, unkey

local Set = CLASS("Set")
G.Set = Set
local SetP = Set.prototype
function SetP.add(s, v) if rawget(s, "_i")[mkey(v)] == nil then MP.set(s, v, true) end return s end
function SetP.has(s, v) return rawget(s, "_i")[mkey(v)] ~= nil end
SetP["delete"] = MP["delete"]
SetP.clear = MP.clear
function SetP.forEach(s, fn, thisArg) for _, k in mapWalk(s) do local v = unkey(k); fn(thisArg, v, v, s) end end
function SetP.values(s) return makeIterator(function() return mapWalk(s) end, function(k) return unkey(k) end) end
SetP.keys = SetP.values
function SetP.entries(s) return makeIterator(function() return mapWalk(s) end, function(k) local v = unkey(k); return A({ [0] = v, v }, 2) end) end
function SetP.__iter(s)
	local w = mapWalk(s)
	return function()
		local i, k = w()
		if i == nil then return nil end
		return i, unkey(k)
	end
end
function SetP.toString() return "[object Set]" end
Set.__new = function(C, iterable)
	local s = setmetatable({}, C.__imt)
	mapInit(s)
	if iterable ~= nil then for _, v in ITER(iterable) do SetP.add(s, v) end end
	return s
end

local WeakMap = CLASS("WeakMap")
G.WeakMap = WeakMap
WeakMap.__new = function(C)
	local m = setmetatable({}, C.__imt)
	rawset(m, "_w", setmetatable({}, { __mode = "k" }))
	return m
end
WeakMap.prototype.get = function(m, k) return rawget(m, "_w")[k] end
WeakMap.prototype.set = function(m, k, v) rawget(m, "_w")[k] = v; return m end
WeakMap.prototype.has = function(m, k) return rawget(m, "_w")[k] ~= nil end
WeakMap.prototype["delete"] = function(m, k) local w = rawget(m, "_w"); local had = w[k] ~= nil; w[k] = nil; return had end
local WeakSet = CLASS("WeakSet")
G.WeakSet = WeakSet
WeakSet.__new = WeakMap.__new
WeakSet.prototype.add = function(m, k) rawget(m, "_w")[k] = true; return m end
WeakSet.prototype.has = WeakMap.prototype.has
WeakSet.prototype["delete"] = WeakMap.prototype["delete"]

-- the JS global object itself is an ordinary object
setmetatable(G, ObjMT)
end

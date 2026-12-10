-- JS globals for translated code: Object, Array, Number, String, Boolean, Math, console, Promise and async functions,
-- timers, Date, performance, Proxy, typed arrays, structuredClone, URL, and the module loader.
return function(R)
local G = R.G
local floor, huge = math.floor, math.huge
local sbyte, ssub, sfind, sformat = string.byte, string.sub, string.find, string.format
local tconcat = table.concat
local NEW, S, A, O, NUM, CLASS, ITER = R.NEW, R.S, R.A, R.O, R.NUM, R.CLASS, R.ITER
local ObjMT, ArrMT, KEYS, CLASSOF, PROXY = R.ObjMT, R.ArrMT, R.KEYS, R.CLASSOF, R.PROXY
local ownKeys, keyStr, keyOf, objNewindex, numToStr, toInt = R.ownKeys, R.keyStr, R.keyOf, R.objNewindex, R.numToStr, R.toInt
local NaN = 0 / 0
local typeError = R.typeError
local platform = R.platform

---------------------------------------------------------------- Object
local Object = CLASS("Object")
Object.prototype = R.ObjectProto
G.Object = Object
R.callable(Object, function(_, _, v) if v == nil then return O() end return v end)
Object.__new = function(_, v) if v == nil then return O() end return v end
local function needObj(o, what)
	if o == nil then error(typeError("Cannot convert undefined or null to object"), 0) end
end
function Object.keys(_, o)
	needObj(o)
	if type(o) == "string" then local out = {}; for i = 0, R.SLEN(o) - 1 do out[i] = numToStr(i) end; return A(out, R.SLEN(o)) end
	if type(o) ~= "table" then return A({}, 0) end
	local ks = ownKeys(o)
	local out = table.create(#ks)
	for i, k in ks do out[i - 1] = keyStr(k) end
	return A(out, #ks)
end
function Object.values(_, o)
	needObj(o)
	if type(o) == "string" then return R.SM.split(o, "") end
	if type(o) ~= "table" then return A({}, 0) end
	local ks = ownKeys(o)
	local out = table.create(#ks)
	for i, k in ks do out[i - 1] = o[k] end
	return A(out, #ks)
end
function Object.entries(_, o)
	needObj(o)
	if type(o) == "string" then
		local chars = R.SM.split(o, "")
		local out = {}
		for i = 0, chars.length - 1 do out[i] = A({ [0] = numToStr(i), chars[i] }, 2) end
		return A(out, chars.length)
	end
	if type(o) ~= "table" then return A({}, 0) end
	local ks = ownKeys(o)
	local out = table.create(#ks)
	for i, k in ks do out[i - 1] = A({ [0] = keyStr(k), o[k] }, 2) end
	return A(out, #ks)
end
function Object.assign(_, target, ...)
	for i = 1, select("#", ...) do
		local src = select(i, ...)
		if type(src) == "table" then
			local px = PROXY[src]
			for _, k in ownKeys(src) do
				local v = if px then src[k] else rawget(src, k)
				target[k] = v
			end
		elseif type(src) == "string" then
			local chars = R.SM.split(src, "")
			for j = 0, chars.length - 1 do target[j] = chars[j] end
		end
	end
	return target
end
function Object.fromEntries(_, it)
	local o = O()
	for _, e in ITER(it) do
		local k, v = R.IDX(e, 0), R.IDX(e, 1)
		k = keyOf(k)
		if rawget(o, k) ~= nil then rawset(o, k, v) else objNewindex(o, k, v) end
	end
	return o
end
function Object.freeze(_, o) return o end
function Object.isFrozen() return false end
Object.seal = Object.freeze
Object.preventExtensions = Object.freeze
function Object.isSealed() return false end
local protoMTs = setmetatable({}, { __mode = "k" })
function Object.create(_, proto, props)
	local o
	if proto == nil then o = O()
	else
		local C = rawget(proto, CLASSOF)
		if C then o = setmetatable({}, C.__imt)
		elseif proto == R.ObjectProto then o = O()
		else
			local mt = protoMTs[proto]
			if not mt then mt = { __index = proto, __newindex = objNewindex }; protoMTs[proto] = mt end
			o = setmetatable({}, mt)
		end
	end
	if props ~= nil then
		for _, k in ownKeys(props) do local d = props[k]; if type(d) == "table" then o[k] = d.value end end
	end
	return o
end
function Object.getPrototypeOf(_, o)
	if type(o) == "string" then return R.SM end
	if type(o) ~= "table" then return nil end
	local mt = getmetatable(o)
	if mt == ArrMT then return R.ArrayProto end
	if mt == ObjMT or mt == nil then return R.ObjectProto end
	if mt.__class then return mt.__class.prototype end
	if type(mt.__index) == "table" then return mt.__index end
	return nil
end
function Object.setPrototypeOf(_, o, proto)
	if type(o) == "table" and type(proto) == "table" then
		local C = rawget(proto, CLASSOF)
		if C then setmetatable(o, C.__imt) else setmetatable(o, { __index = proto, __newindex = objNewindex }) end
	end
	return o
end
function Object.getOwnPropertyNames(_, o) return Object.keys(nil, o) end
function Object.hasOwn(_, o, k) return R.ObjectProto.hasOwnProperty(o, k) end
function Object.is(_, a, b)
	if a ~= a and b ~= b then return true end
	if a == 0 and b == 0 then return 1 / a == 1 / b end
	return a == b
end
-- Per-object getters and setters (object-literal accessors, Object.defineProperty with get/set).
local function ownAccessors(o)
	local mt = getmetatable(o)
	if mt and rawget(mt, "__own") then return rawget(mt, "__own") end
	local own = { get = {}, set = {} }
	local base = mt or ObjMT
	local bi, bn = base.__index, base.__newindex
	local nmt = {}
	for k, v in base do nmt[k] = v end
	nmt.__own = own
	nmt.__index = function(t, k)
		local g = own.get[k]
		if g then return g(t) end
		if type(bi) == "function" then return bi(t, k) end
		if bi then return bi[k] end
		return nil
	end
	nmt.__newindex = function(t, k, v)
		local st = own.set[k]
		if st then st(t, v) return end
		if own.get[k] then return end
		if bn then bn(t, k, v) else rawset(t, k, v) end
	end
	setmetatable(o, nmt)
	return own
end
local function defineAccessor(o, k, get, set)
	k = keyOf(k)
	local own = ownAccessors(o)
	if rawget(o, k) ~= nil then rawset(o, k, nil) end
	own.get[k] = get; own.set[k] = set
	R.addKey(o, k)
end
R.defineAccessor = defineAccessor
function R.OACC(o, ...)
	for i = 1, select("#", ...), 3 do
		local k, g, st = select(i, ...)
		defineAccessor(o, k, g, st)
	end
	return o
end
function Object.defineProperty(_, o, k, desc)
	if type(desc) == "table" then
		local g, st = desc.get, desc.set
		if g ~= nil or st ~= nil then defineAccessor(o, k, g, st)
		else o[k] = desc.value end
	end
	return o
end
function Object.defineProperties(_, o, props)
	for _, k in ownKeys(props) do Object.defineProperty(nil, o, k, props[k]) end
	return o
end
function Object.getOwnPropertyDescriptor(_, o, k)
	if type(o) ~= "table" then return nil end
	k = keyOf(k)
	local mt = getmetatable(o)
	local own = mt and rawget(mt, "__own")
	local d = O()
	if own and (own.get[k] or own.set[k]) then
		d.get = own.get[k]; d.set = own.set[k]
	else
		local v = rawget(o, k)
		if v == nil then return nil end
		d.value = v; d.writable = true
	end
	d.enumerable = true; d.configurable = true
	return d
end

---------------------------------------------------------------- Symbol, generators
local Symbol = O()
local symCount = 0
R.callable(Symbol, function(_, _, desc) symCount += 1; return "@@sym" .. symCount .. ":" .. S(desc or "") end)
Symbol.iterator = "@@iterator"
Symbol.asyncIterator = "@@asyncIterator"
Symbol.toPrimitive = "@@toPrimitive"
Symbol.toStringTag = "@@toStringTag"
Symbol["for"] = function(_, key) return "@@for:" .. S(key) end
G.Symbol = Symbol
function R.KEY(k) return keyOf(k) end

local Generator = CLASS("Generator")
local GenProto = Generator.prototype
local GEN_YIELD, GEN_THROW, GEN_RETURN = {}, {}, {}
local function isGen(x) return type(x) == "table" and getmetatable(x) == Generator.__imt end
R.isGen = isGen
function R.GEN(body)
	local g = setmetatable({}, Generator.__imt)
	rawset(g, "_co", coroutine.create(body))
	return g
end
-- resume a generator; returns done, value
local function genResume(g, ...)
	local co = rawget(g, "_co")
	if co == nil then return true, nil end
	local ok, tag, v = coroutine.resume(co, ...)
	if not ok then
		rawset(g, "_co", nil)
		if type(tag) == "string" then tag ..= "\n" .. debug.traceback(co) end
		error(tag, 0)
	end
	if coroutine.status(co) == "dead" then rawset(g, "_co", nil); return true, tag end
	if tag == GEN_YIELD then return false, v end
	-- a yield that is not ours (an await inside a generator) is not supported
	error(typeError("unexpected yield inside a generator"), 0)
end
function R.YIELD(v)
	local mode, x = coroutine.yield(GEN_YIELD, v)
	if mode == GEN_THROW then error(x, 0) end
	if mode == GEN_RETURN then error(GEN_RETURN, 0) end
	return x
end
function R.YIELDS(it)
	for _, v in ITER(it) do R.YIELD(v) end
	return nil
end
local function result(done, v)
	local r = O()
	r.value = v
	r.done = done
	return r
end
GenProto.next = function(g, v) return result(genResume(g, nil, v)) end
GenProto["return"] = function(g, v)
	if rawget(g, "_co") and coroutine.status(rawget(g, "_co")) == "suspended" then
		local ok, err = pcall(genResume, g, GEN_RETURN)
		if not ok and err ~= GEN_RETURN then error(err, 0) end
	end
	rawset(g, "_co", nil)
	return result(true, v)
end
GenProto.throw = function(g, e) return result(genResume(g, GEN_THROW, e)) end
function R.genIter(g)
	local i = 0
	return function()
		local done, v = genResume(g)
		if done then return nil end
		i += 1
		return i, v
	end
end
GenProto.__iter = function(g) return R.genIter(g) end
GenProto["@@iterator"] = function(g) return g end

---------------------------------------------------------------- Array
local Array = CLASS("Array")
Array.prototype = R.ArrayProto
G.Array = Array
local function newArray(_, ...)
	local n = select("#", ...)
	if n == 1 and type((...)) == "number" then
		local len = ...
		if len < 0 or len % 1 ~= 0 then error(NEW(G.RangeError, "Invalid array length"), 0) end
		return setmetatable({ length = len }, ArrMT)
	end
	return R.PACK(...)
end
Array.__new = newArray
R.callable(Array, function(_, _, ...) return newArray(nil, ...) end)
function Array.isArray(_, x) return R.ISARR(x) end
function Array.from(_, src, fn, thisArg)
	if src == nil then error(typeError("undefined is not iterable"), 0) end
	local out, n = {}, 0
	if type(src) == "table" and getmetatable(src) ~= ArrMT and src.__iter == nil and src.next == nil then
		-- array-like {length: n}
		local len = toInt(src.length)
		for i = 0, len - 1 do
			local v = src[i]
			if fn then v = fn(thisArg, v, i) end
			out[i] = v
		end
		return A(out, len)
	end
	for _, v in ITER(src) do
		if fn then v = fn(thisArg, v, n) end
		out[n] = v; n += 1
	end
	return A(out, n)
end
function Array.of(_, ...) return R.PACK(...) end

---------------------------------------------------------------- ArrayBuffer and typed arrays (backed by Luau buffers)
local canon = R.canon
local ArrayBuffer = CLASS("ArrayBuffer")
G.ArrayBuffer = ArrayBuffer
local function newAB(n, b)
	local ab = setmetatable({}, ArrayBuffer.__imt)
	rawset(ab, "_b", b or buffer.create(n))
	rawset(ab, "byteLength", n)
	return ab
end
ArrayBuffer.__new = function(_, n) return newAB(toInt(n)) end
ArrayBuffer.prototype.slice = function(ab, s, e)
	local n = rawget(ab, "byteLength")
	s = toInt(s); e = if e == nil then n else toInt(e)
	if s < 0 then s = math.max(0, n + s) end
	if e < 0 then e = math.max(0, n + e) end
	e = math.min(e, n)
	local len = math.max(0, e - s)
	local out = newAB(len)
	if len > 0 then buffer.copy(rawget(out, "_b"), 0, rawget(ab, "_b"), s, len) end
	return out
end

-- Typed arrays come in three forms, all with the same behaviour:
--   direct  (new Int32Array(n), from a list...): the elements are the table's own entries 0..n-1, so reading one is a
--           plain table read, as fast as a list; every typed array of whole numbers, and Float64Array
--   view    over an ArrayBuffer (new Uint8Array(buf), Float32Array, Uint8ClampedArray, or once .buffer has been
--           asked for): the bytes live in a Luau buffer and each element is read and written through it
--   subview a.subarray() of a direct array: reads and writes go to its parent
-- A direct array coerces what is written to it (a Uint8Array keeps 0..255) when the write goes through the runtime:
-- a new element, fill(), set(), map(), from(). A plain `a[i] = v` over an element already there is a table write and
-- stores v as it is; the game only writes values in range, and the tests hold it to that.
local band = bit32.band
local function u32(v)
	if type(v) ~= "number" then v = NUM(v) end
	if v ~= v or v == huge or v == -huge then return 0 end
	return band(v)
end
local function toNum(v) if type(v) ~= "number" then return NUM(v) end return v end
local TA_KINDS = {
	{ "Int8Array", 1, buffer.readi8, buffer.writei8, function(v) local u = band(u32(v), 255) return if u >= 128 then u - 256 else u end },
	{ "Uint8Array", 1, buffer.readu8, buffer.writeu8, function(v) return band(u32(v), 255) end },
	{ "Uint8ClampedArray", 1, buffer.readu8, function(b, o, v)
		if v ~= v or v <= 0 then v = 0 elseif v >= 255 then v = 255 else
			local f = floor(v); local d = v - f
			v = if d > 0.5 or (d == 0.5 and f % 2 == 1) then f + 1 else f
		end
		buffer.writeu8(b, o, v)
	end },
	{ "Int16Array", 2, buffer.readi16, buffer.writei16, function(v) local u = band(u32(v), 65535) return if u >= 32768 then u - 65536 else u end },
	{ "Uint16Array", 2, buffer.readu16, buffer.writeu16, function(v) return band(u32(v), 65535) end },
	{ "Int32Array", 4, buffer.readi32, buffer.writei32, function(v) local u = u32(v) return if u >= 2147483648 then u - 4294967296 else u end },
	{ "Uint32Array", 4, buffer.readu32, buffer.writeu32, function(v) return u32(v) end },
	{ "Float32Array", 4, buffer.readf32, buffer.writef32 },
	{ "Float64Array", 8, buffer.readf64, buffer.writef64, toNum },
}
local TAProto = setmetatable({}, { __index = R.ObjectProto })
R.TAProto = TAProto
local function isTA(x) if type(x) ~= "table" then return false end local mt = getmetatable(x) return mt ~= nil and rawget(mt, "__ta") ~= nil end
R.isTA = isTA
ArrayBuffer.isView = function(_, x) return isTA(x) end
local function taKind(t) return rawget(getmetatable(t), "__ta") end
local function newTA(C, len, ab, off)
	local kind = C.__kind
	if ab == nil and kind.direct then
		local t = if len > 1 then table.create(len - 1, 0) else {}
		if len > 0 then t[0] = 0 end
		rawset(t, "_n", len)
		return setmetatable(t, kind.dmt)
	end
	if ab == nil then ab = newAB(len * kind.size) end
	local t = setmetatable({}, C.__imt)
	rawset(t, "_b", rawget(ab, "_b")); rawset(t, "_ab", ab); rawset(t, "_o", off or 0); rawset(t, "_n", len)
	return t
end
-- Turns a direct array or a subview into a view over an ArrayBuffer (when its bytes are wanted), in place.
local function toView(t)
	if rawget(t, "_b") then return t end
	local kind = taKind(t)
	local n, size = rawget(t, "_n"), kind.size
	local p = rawget(t, "_p")
	if p then
		toView(p)
		rawset(t, "_b", rawget(p, "_b")); rawset(t, "_ab", rawget(p, "_ab")); rawset(t, "_o", rawget(p, "_o") + rawget(t, "_e") * size)
		rawset(t, "_p", nil); rawset(t, "_e", nil)
		return setmetatable(t, kind.C.__imt)
	end
	local ab = newAB(n * size)
	local b, write = rawget(ab, "_b"), kind.write
	for i = 0, n - 1 do write(b, i * size, rawget(t, i)); rawset(t, i, nil) end
	rawset(t, "_b", b); rawset(t, "_ab", ab); rawset(t, "_o", 0)
	return setmetatable(t, kind.C.__imt)
end
R.taView = toView
local function writeNum(v) if type(v) == "number" then return v end return NUM(v) end
for _, k in TA_KINDS do
	local nm, size, read, write, coerce = k[1], k[2], k[3], k[4], k[5]
	local C = CLASS(nm)
	local proto = setmetatable({}, { __index = TAProto })
	proto.constructor = C
	proto[R.CLASSOF] = C
	C.prototype = proto
	local kind = { size = size, read = read, write = write, C = C, isFloat = sfind(nm, "Float") ~= nil, direct = coerce ~= nil, coerce = coerce or toNum }
	C.__kind = kind
	C.BYTES_PER_ELEMENT = size
	proto.BYTES_PER_ELEMENT = size
	local imt = C.__imt
	imt.__ta = kind
	local function get(t, i)
		if type(i) == "number" then
			if i >= 0 and i < rawget(t, "_n") and i % 1 == 0 then return read(rawget(t, "_b"), rawget(t, "_o") + i * size) end
			return nil
		end
		if i == "length" then return rawget(t, "_n") end
		if type(i) == "string" then
			local n = canon(i)
			if type(n) == "number" then return get(t, n) end
			if i == "buffer" then return rawget(t, "_ab") end
			if i == "byteOffset" then return rawget(t, "_o") end
			if i == "byteLength" then return rawget(t, "_n") * size end
		end
		return proto[i]
	end
	imt.__index = get
	imt.__newindex = function(t, i, v)
		if type(i) == "string" then local n = canon(i); if type(n) == "number" then i = n end end
		if type(i) == "number" then
			if i >= 0 and i < rawget(t, "_n") and i % 1 == 0 then write(rawget(t, "_b"), rawget(t, "_o") + i * size, writeNum(v)) end
			return
		end
		rawset(t, i, v)
	end
	if coerce then
		-- direct: only reads of what is not there (out of range, a name) come here
		local dmt = { __class = C, __ta = kind }
		kind.dmt = dmt
		dmt.__index = function(t, i)
			if type(i) == "number" then return nil end
			if i == "length" then return rawget(t, "_n") end
			if type(i) == "string" then
				local n = canon(i)
				if type(n) == "number" then return rawget(t, n) end
				if i == "buffer" then return rawget(toView(t), "_ab") end
				if i == "byteOffset" then return 0 end
				if i == "byteLength" then return rawget(t, "_n") * size end
			end
			return proto[i]
		end
		dmt.__newindex = function(t, i, v)
			if type(i) == "string" then local n = canon(i); if type(n) == "number" then i = n end end
			if type(i) == "number" then
				if i >= 0 and i < rawget(t, "_n") and i % 1 == 0 then rawset(t, i, coerce(v)) end
				return
			end
			rawset(t, i, v)
		end
		-- subview: _p the direct array it looks into, _e where it starts there
		local vmt = { __class = C, __ta = kind }
		kind.vmt = vmt
		local function vget(t, i)
			if type(i) == "number" then
				if i >= 0 and i < rawget(t, "_n") and i % 1 == 0 then return rawget(t, "_p")[rawget(t, "_e") + i] end
				return nil
			end
			if i == "length" then return rawget(t, "_n") end
			if type(i) == "string" then
				local n = canon(i)
				if type(n) == "number" then return vget(t, n) end
				if i == "buffer" then return rawget(toView(t), "_ab") end
				if i == "byteOffset" then return rawget(t, "_e") * size end
				if i == "byteLength" then return rawget(t, "_n") * size end
			end
			return proto[i]
		end
		vmt.__index = vget
		vmt.__newindex = function(t, i, v)
			if type(i) == "string" then local n = canon(i); if type(n) == "number" then i = n end end
			if type(i) == "number" then
				if i >= 0 and i < rawget(t, "_n") and i % 1 == 0 then rawget(t, "_p")[rawget(t, "_e") + i] = coerce(v) end
				return
			end
			rawset(t, i, v)
		end
	end
	C.__new = function(C2, arg, byteOffset, length)
		if arg == nil then return newTA(C2, 0) end
		if type(arg) == "number" then
			if arg < 0 or arg % 1 ~= 0 then error(NEW(G.RangeError, "Invalid typed array length: " .. numToStr(arg)), 0) end
			return newTA(C2, arg)
		end
		if type(arg) == "table" and getmetatable(arg) == ArrayBuffer.__imt then
			local off = toInt(byteOffset)
			if off % size ~= 0 then error(NEW(G.RangeError, "start offset of " .. nm .. " should be a multiple of " .. size), 0) end
			local len = if length == nil then (rawget(arg, "byteLength") - off) / size else toInt(length)
			if len % 1 ~= 0 then error(NEW(G.RangeError, "byte length of " .. nm .. " should be a multiple of " .. size), 0) end
			return newTA(C2, len, arg, off)
		end
		local src
		if isTA(arg) or R.ISARR(arg) then src = arg else src = Array.from(nil, arg) end
		local n = src.length
		local t = newTA(C2, n)
		if rawget(t, "_b") then
			local b = rawget(t, "_b")
			for i = 0, n - 1 do write(b, i * size, writeNum(src[i])) end
		else
			for i = 0, n - 1 do rawset(t, i, coerce(src[i])) end
		end
		return t
	end
	C.from = function(_, src, fn, thisArg)
		local arr = Array.from(nil, src, fn, thisArg)
		return C.__new(C, arr)
	end
	C.of = function(_, ...) return C.__new(C, R.PACK(...)) end
	G[nm] = C
end

local function relIndex(v, n, dflt)
	if v == nil then return dflt end
	v = toInt(v)
	if v < 0 then return math.max(0, n + v) end
	return math.min(v, n)
end
local function sameKind(t, n) return newTA(taKind(t).C, n) end
-- the direct array (or nil) whose entries t's elements are, and where t starts in it
local function store(t)
	local p = rawget(t, "_p")
	if p then return p, rawget(t, "_e") end
	if rawget(t, "_b") == nil then return t, 0 end
	return nil
end
function TAProto.fill(t, v, s, e)
	local n = rawget(t, "_n")
	s, e = relIndex(s, n, 0), relIndex(e, n, n)
	v = taKind(t).coerce(v)
	for i = s, e - 1 do t[i] = v end
	return t
end
function TAProto.set(t, src, offset)
	offset = toInt(offset)
	local n = src.length
	if offset + n > rawget(t, "_n") then error(NEW(G.RangeError, "offset is out of bounds"), 0) end
	if isTA(src) then
		-- the same memory: copy it first
		local b = rawget(src, "_b")
		local sp = store(src)
		if (b ~= nil and b == rawget(t, "_b")) or (sp ~= nil and sp == store(t)) then src = TAProto.slice(src) end
	end
	local co = taKind(t).coerce
	for i = 0, n - 1 do t[offset + i] = co(src[i]) end
end
function TAProto.subarray(t, s, e)
	local n = rawget(t, "_n")
	s, e = relIndex(s, n, 0), relIndex(e, n, n)
	local kind = taKind(t)
	local p, base = store(t)
	if p then
		local v = setmetatable({}, kind.vmt)
		rawset(v, "_p", p); rawset(v, "_e", base + s); rawset(v, "_n", math.max(0, e - s))
		return v
	end
	return newTA(kind.C, math.max(0, e - s), rawget(t, "_ab"), rawget(t, "_o") + s * kind.size)
end
function TAProto.slice(t, s, e)
	local n = rawget(t, "_n")
	s, e = relIndex(s, n, 0), relIndex(e, n, n)
	local len = math.max(0, e - s)
	local out = sameKind(t, len)
	local size = taKind(t).size
	if rawget(t, "_b") and rawget(out, "_b") then
		if len > 0 then buffer.copy(rawget(out, "_b"), 0, rawget(t, "_b"), rawget(t, "_o") + s * size, len * size) end
	else
		for i = 0, len - 1 do out[i] = t[s + i] end
	end
	return out
end
function TAProto.copyWithin(t, target, s, e)
	local n = rawget(t, "_n")
	target, s, e = relIndex(target, n, 0), relIndex(s, n, 0), relIndex(e, n, n)
	local count = math.min(e - s, n - target)
	if count > 0 then
		local size = taKind(t).size
		if rawget(t, "_b") then
			buffer.copy(rawget(t, "_b"), rawget(t, "_o") + target * size, rawget(t, "_b"), rawget(t, "_o") + s * size, count * size)
		else
			local tmp = table.create(count)
			for i = 0, count - 1 do tmp[i + 1] = t[s + i] end
			for i = 0, count - 1 do t[target + i] = tmp[i + 1] end
		end
	end
	return t
end
function TAProto.at(t, i) i = toInt(i); if i < 0 then i += rawget(t, "_n") end return t[i] end
function TAProto.forEach(t, fn, thisArg) for i = 0, rawget(t, "_n") - 1 do fn(thisArg, t[i], i, t) end end
function TAProto.map(t, fn, thisArg)
	local n = rawget(t, "_n")
	local out = sameKind(t, n)
	local co = taKind(t).coerce
	for i = 0, n - 1 do out[i] = co(fn(thisArg, t[i], i, t)) end
	return out
end
function TAProto.filter(t, fn, thisArg)
	local keep, m = {}, 0
	for i = 0, rawget(t, "_n") - 1 do local v = t[i]; if R.T(fn(thisArg, v, i, t)) then keep[m] = v; m += 1 end end
	local out = sameKind(t, m)
	for i = 0, m - 1 do out[i] = keep[i] end
	return out
end
function TAProto.reduce(t, fn, ...)
	local n = rawget(t, "_n")
	local i, acc = 0, nil
	if select("#", ...) > 0 then acc = ... else
		if n == 0 then error(typeError("Reduce of empty array with no initial value"), 0) end
		acc = t[0]; i = 1
	end
	for j = i, n - 1 do acc = fn(nil, acc, t[j], j, t) end
	return acc
end
function TAProto.indexOf(t, v, from)
	local n = rawget(t, "_n")
	for i = relIndex(from, n, 0), n - 1 do if t[i] == v then return i end end
	return -1
end
function TAProto.lastIndexOf(t, v) for i = rawget(t, "_n") - 1, 0, -1 do if t[i] == v then return i end end return -1 end
function TAProto.includes(t, v)
	for i = 0, rawget(t, "_n") - 1 do local x = t[i]; if x == v or (x ~= x and v ~= v) then return true end end
	return false
end
function TAProto.every(t, fn, thisArg) for i = 0, rawget(t, "_n") - 1 do if not R.T(fn(thisArg, t[i], i, t)) then return false end end return true end
function TAProto.some(t, fn, thisArg) for i = 0, rawget(t, "_n") - 1 do if R.T(fn(thisArg, t[i], i, t)) then return true end end return false end
function TAProto.find(t, fn, thisArg) for i = 0, rawget(t, "_n") - 1 do local v = t[i]; if R.T(fn(thisArg, v, i, t)) then return v end end return nil end
function TAProto.findIndex(t, fn, thisArg) for i = 0, rawget(t, "_n") - 1 do if R.T(fn(thisArg, t[i], i, t)) then return i end end return -1 end
function TAProto.join(t, sep)
	sep = if sep == nil then "," else S(sep)
	local parts = {}
	for i = 0, rawget(t, "_n") - 1 do parts[i + 1] = numToStr(t[i]) end
	return tconcat(parts, sep)
end
TAProto.toString = function(t) return TAProto.join(t, ",") end
function TAProto.reverse(t)
	local n = rawget(t, "_n")
	for i = 0, floor(n / 2) - 1 do local a = t[i]; t[i] = t[n - 1 - i]; t[n - 1 - i] = a end
	return t
end
function TAProto.sort(t, cmp)
	local n = rawget(t, "_n")
	local vals = table.create(n)
	for i = 0, n - 1 do vals[i + 1] = t[i] end
	local arr = A({}, 0)
	for i = 1, n do arr[i - 1] = vals[i] end
	if cmp == nil then
		cmp = function(_, a, b)
			if a ~= a then return if b ~= b then 0 else 1 end
			if b ~= b then return -1 end
			if a < b then return -1 elseif a > b then return 1 end
			if a == 0 and b == 0 then return (if 1 / a < 0 then -1 else 0) - (if 1 / b < 0 then -1 else 0) end
			return 0
		end
	end
	R.ArrayProto.sort(arr, cmp)
	for i = 0, n - 1 do t[i] = arr[i] end
	return t
end
function TAProto.__iter(t)
	local i, n = -1, rawget(t, "_n")
	return function()
		i += 1
		if i < n then return i, t[i] end
		return nil
	end
end
TAProto.values = function(t) return R.iterObject(TAProto.__iter(t)) end
TAProto.keys = function(t)
	local i, n = -1, rawget(t, "_n")
	return R.iterObject(function() i += 1; if i < n then return i, i end return nil end)
end
TAProto.entries = function(t)
	local i, n = -1, rawget(t, "_n")
	return R.iterObject(function() i += 1; if i < n then return i, A({ [0] = i, t[i] }, 2) end return nil end)
end
TAProto["@@iterator"] = TAProto.values

---------------------------------------------------------------- Number, String, Boolean
local Number = CLASS("Number")
Number.prototype = R.NM
G.Number = Number
R.callable(Number, function(_, _, ...) if select("#", ...) == 0 then return 0 end return NUM((...)) end)
Number.__new = function(_, v) return NUM(v) end
Number.MAX_SAFE_INTEGER = 9007199254740991
Number.MIN_SAFE_INTEGER = -9007199254740991
Number.EPSILON = 2.220446049250313e-16
Number.MAX_VALUE = 1.7976931348623157e308
Number.MIN_VALUE = 5e-324
Number.POSITIVE_INFINITY = huge
Number.NEGATIVE_INFINITY = -huge
Number.NaN = NaN
function Number.isFinite(_, x) return R.ISFINITE(x) end
function Number.isInteger(_, x) return R.ISFINITE(x) and x % 1 == 0 end
function Number.isSafeInteger(_, x) return R.ISFINITE(x) and x % 1 == 0 and math.abs(x) <= 9007199254740991 end
function Number.isNaN(_, x) return type(x) == "number" and x ~= x end
local function parseFloat(_, s)
	s = R.jsTrim(S(s))
	local m = string.match(s, "^[+-]?%d+%.?%d*[eE][+-]?%d+") or string.match(s, "^[+-]?%.%d+[eE][+-]?%d+")
		or string.match(s, "^[+-]?%d+%.?%d*") or string.match(s, "^[+-]?%.%d+")
	if m then return tonumber(m) end
	if ssub(s, 1, 8) == "Infinity" or ssub(s, 1, 9) == "+Infinity" then return huge end
	if ssub(s, 1, 9) == "-Infinity" then return -huge end
	return NaN
end
local DIG = {}
for i = 0, 9 do DIG[48 + i] = i end
for i = 0, 25 do DIG[65 + i] = 10 + i; DIG[97 + i] = 10 + i end
local function parseInt(_, s, radix)
	s = R.jsTrim(S(s))
	local sign = 1
	local c = ssub(s, 1, 1)
	if c == "-" then sign = -1; s = ssub(s, 2) elseif c == "+" then s = ssub(s, 2) end
	radix = toInt(radix)
	if radix == 0 then
		radix = 10
		if ssub(s, 1, 2) == "0x" or ssub(s, 1, 2) == "0X" then radix = 16; s = ssub(s, 3) end
	elseif radix == 16 and (ssub(s, 1, 2) == "0x" or ssub(s, 1, 2) == "0X") then
		s = ssub(s, 3)
	end
	if radix < 2 or radix > 36 then return NaN end
	local v, any = 0, false
	for i = 1, #s do
		local d = DIG[sbyte(s, i)]
		if d == nil or d >= radix then break end
		v = v * radix + d; any = true
	end
	if not any then return NaN end
	return sign * v
end
Number.parseFloat, Number.parseInt = parseFloat, parseInt
G.parseFloat, G.parseInt = parseFloat, parseInt
G.isNaN = function(_, x) local n = NUM(x); return n ~= n end
G.isFinite = function(_, x) local n = NUM(x); return n == n and n ~= huge and n ~= -huge end
G.NaN, G.Infinity = NaN, huge

local String = CLASS("String")
String.prototype = R.SM
G.String = String
R.callable(String, function(_, _, ...) if select("#", ...) == 0 then return "" end return S((...)) end)
String.__new = function(_, v) return if v == nil then "" else S(v) end
function String.fromCharCode(_, ...)
	local out = {}
	local n = select("#", ...)
	local i = 1
	while i <= n do
		local c = R.band and 0 or 0
		c = bit32.band(toInt((select(i, ...))), 0xFFFF)
		if c >= 0xD800 and c <= 0xDBFF and i < n then
			local lo = bit32.band(toInt((select(i + 1, ...))), 0xFFFF)
			if lo >= 0xDC00 and lo <= 0xDFFF then
				c = 0x10000 + (c - 0xD800) * 0x400 + (lo - 0xDC00)
				i += 1
			end
		end
		if c >= 0xD800 and c <= 0xDFFF then c = 0xFFFD end
		out[#out + 1] = utf8.char(c)
		i += 1
	end
	return tconcat(out)
end
function String.fromCodePoint(_, ...)
	local out = {}
	for i = 1, select("#", ...) do out[i] = utf8.char(toInt((select(i, ...)))) end
	return tconcat(out)
end
function String.raw(_, strs, ...)
	local raw = strs.raw or strs
	local out = {}
	for i = 0, raw.length - 1 do
		out[#out + 1] = raw[i]
		if i < raw.length - 1 then out[#out + 1] = S((select(i + 1, ...))) end
	end
	return tconcat(out)
end

local Boolean = CLASS("Boolean")
Boolean.prototype = R.BoolProto
G.Boolean = Boolean
R.callable(Boolean, function(_, _, v) return R.T(v) end)
Boolean.__new = function(_, v) return R.T(v) end

---------------------------------------------------------------- Math
local Math = O()
G.Math = Math
local function mathFn(f) return function(_, ...) return f(...) end end
for _, nm in { "floor", "ceil", "abs", "sqrt", "sin", "cos", "tan", "asin", "acos", "exp", "sign" } do Math[nm] = mathFn(math[nm]) end
Math.atan = function(_, x) return math.atan(x) end
Math.atan2 = function(_, y, x) return math.atan2(y, x) end
Math.log = function(_, x) return math.log(x) end
Math.log2 = function(_, x) return math.log(x, 2) end
Math.log10 = function(_, x) return math.log10(x) end
Math.log1p = function(_, x) return math.log(1 + x) end
Math.expm1 = function(_, x) return math.exp(x) - 1 end
Math.pow = function(_, a, b) return NUM(a) ^ NUM(b) end
Math.random = function() return math.random() end
Math.round = function(_, x) return floor(NUM(x) + 0.5) end
Math.trunc = function(_, x) x = NUM(x); if x >= 0 then return floor(x) end return -floor(-x) end
Math.cbrt = function(_, x) x = NUM(x); if x < 0 then return -((-x) ^ (1 / 3)) end return x ^ (1 / 3) end
Math.hypot = function(_, ...) local s = 0; for i = 1, select("#", ...) do local v = NUM((select(i, ...))); s += v * v end; return math.sqrt(s) end
Math.fround = function(_, x) return NUM(x) end
Math.imul = function(_, a, b) return R.IMUL(a, b) end
Math.clz32 = function(_, x)
	x = bit32.band(NUM(x))
	if x == 0 then return 32 end
	return 31 - floor(math.log(x, 2) + 1e-12)
end
Math.max = function(_, ...)
	local n = select("#", ...)
	local m = -huge
	for i = 1, n do
		local v = NUM((select(i, ...)))
		if v ~= v then return NaN end
		if v > m then m = v end
	end
	return m
end
Math.min = function(_, ...)
	local n = select("#", ...)
	local m = huge
	for i = 1, n do
		local v = NUM((select(i, ...)))
		if v ~= v then return NaN end
		if v < m then m = v end
	end
	return m
end
Math.PI, Math.E, Math.LN2, Math.LN10 = math.pi, math.exp(1), math.log(2), math.log(10)
Math.LOG2E, Math.LOG10E, Math.SQRT2, Math.SQRT1_2 = 1 / math.log(2), 1 / math.log(10), math.sqrt(2), math.sqrt(0.5)

---------------------------------------------------------------- console
local function inspect(v, depth, seen)
	depth = depth or 0
	local t = type(v)
	if t == "string" then return if depth == 0 then v else R.jsonQuote(v) end
	if t ~= "table" then return S(v) end
	if R.isClass(v) then return "[class " .. tostring(v.name) .. "]" end
	seen = seen or {}
	if seen[v] then return "[Circular]" end
	if depth > 3 then return if R.ISARR(v) then "[Array]" else "[Object]" end
	seen[v] = true
	local parts = {}
	local mt = getmetatable(v)
	if mt == ArrMT then
		for i = 0, math.min(v.length, 100) - 1 do parts[#parts + 1] = inspect(v[i], depth + 1, seen) end
		if v.length > 100 then parts[#parts + 1] = "... " .. (v.length - 100) .. " more items" end
		seen[v] = nil
		return "[ " .. tconcat(parts, ", ") .. " ]"
	end
	if rawget(v, "_prog") then seen[v] = nil; return S(v) end
	if mt and mt.__class == G.Map then
		for _, k, val in R.mapWalk(v) do parts[#parts + 1] = inspect(R.unkey(k), depth + 1, seen) .. " => " .. inspect(val, depth + 1, seen) end
		seen[v] = nil
		return "Map(" .. v.size .. ") { " .. tconcat(parts, ", ") .. " }"
	end
	if mt and mt.__class == G.Set then
		for _, k in R.mapWalk(v) do parts[#parts + 1] = inspect(R.unkey(k), depth + 1, seen) end
		seen[v] = nil
		return "Set(" .. v.size .. ") { " .. tconcat(parts, ", ") .. " }"
	end
	if mt and mt.__class and R.INSTOF(v, G.Error) then seen[v] = nil; return S(v) end
	for _, k in ownKeys(v) do
		local ks = keyStr(k)
		if not sfind(ks, "^[%a_$][%w_$]*$") then ks = R.jsonQuote(ks) end
		parts[#parts + 1] = ks .. ": " .. inspect(v[k], depth + 1, seen)
		if #parts > 50 then parts[#parts + 1] = "..."; break end
	end
	seen[v] = nil
	local prefix = if mt and mt.__class and mt.__class ~= Object then tostring(mt.__class.name) .. " " else ""
	if #parts == 0 then return prefix .. "{}" end
	return prefix .. "{ " .. tconcat(parts, ", ") .. " }"
end
R.inspect = inspect
local function logger(level)
	return function(_, ...)
		local parts = {}
		for i = 1, select("#", ...) do parts[i] = inspect((select(i, ...)), 0) end
		platform.print(level, tconcat(parts, " "))
	end
end
local console = O()
console.log, console.info, console.debug = logger("log"), logger("info"), logger("debug")
console.warn, console.error = logger("warn"), logger("error")
console.trace = logger("trace")
console.table = logger("log")
console.group, console.groupEnd, console.time, console.timeEnd = function() end, function() end, function() end, function() end
G.console = console

---------------------------------------------------------------- Promise, async functions, microtasks, timers
local queue, qhead, qtail = {}, 1, 0
local function queueMicrotask(fn)
	qtail += 1
	queue[qtail] = fn
	if qtail == qhead and platform.scheduleDrain then platform.scheduleDrain() end
end
R.queueMicrotask = queueMicrotask
function R.runMicrotasks()
	local count = 0
	while qhead <= qtail do
		local fn = queue[qhead]
		queue[qhead] = nil
		qhead += 1
		fn()
		count += 1
	end
	queue, qhead, qtail = {}, 1, 0
	return count
end
function R.pendingMicrotasks() return qtail - qhead + 1 end
G.queueMicrotask = function(_, fn) queueMicrotask(function() fn(nil) end) end

local Promise = CLASS("Promise")
G.Promise = Promise
local PP = Promise.prototype
local unhandled = {}
R.unhandledRejections = unhandled
local function settle(p, state, value)
	if rawget(p, "_state") ~= "pending" then return end
	rawset(p, "_state", state)
	rawset(p, "_value", value)
	local cbs = rawget(p, "_cbs")
	rawset(p, "_cbs", nil)
	if state == "rejected" and #cbs == 0 then unhandled[p] = true end
	for _, cb in cbs do queueMicrotask(function() cb(state, value) end) end
end
local function newPromise()
	local p = setmetatable({}, Promise.__imt)
	rawset(p, "_state", "pending")
	rawset(p, "_cbs", {})
	return p
end
local function isPromise(x) return type(x) == "table" and rawget(x, "_state") ~= nil end
R.isPromise = isPromise
local resolveP
local function rejectP(p, e) settle(p, "rejected", e) end
function resolveP(p, v)
	if rawget(p, "_state") ~= "pending" then return end
	if v == p then rejectP(p, typeError("Chaining cycle detected for promise")); return end
	if isPromise(v) then
		local function adopt(state, value) if state == "fulfilled" then resolveP(p, value) else rejectP(p, value) end end
		unhandled[v] = nil
		if rawget(v, "_state") == "pending" then table.insert(rawget(v, "_cbs"), adopt)
		else local st, val = rawget(v, "_state"), rawget(v, "_value"); queueMicrotask(function() adopt(st, val) end) end
		return
	end
	if type(v) == "table" and not R.ISARR(v) then
		local ok, th = pcall(function() return v["then"] end)
		if ok and R.ISFN(th) then
			queueMicrotask(function()
				local done = false
				local ok2, err = pcall(R.callf, th, v,
					function(_, x) if not done then done = true; resolveP(p, x) end end,
					function(_, e) if not done then done = true; rejectP(p, e) end end)
				if not ok2 and not done then done = true; rejectP(p, err) end
			end)
			return
		end
	end
	settle(p, "fulfilled", v)
end
R.newPromise, R.resolveP, R.rejectP = newPromise, resolveP, rejectP
local function subscribe(p, cb)
	unhandled[p] = nil
	local st = rawget(p, "_state")
	if st == "pending" then table.insert(rawget(p, "_cbs"), cb)
	else local val = rawget(p, "_value"); queueMicrotask(function() cb(st, val) end) end
end
R.subscribe = subscribe
PP["then"] = function(p, onF, onR)
	local q = newPromise()
	subscribe(p, function(state, value)
		local h = if state == "fulfilled" then onF else onR
		if not R.ISFN(h) then
			if state == "fulfilled" then resolveP(q, value) else rejectP(q, value) end
			return
		end
		local ok, r = pcall(R.callf, h, nil, value)
		if ok then resolveP(q, r) else rejectP(q, r) end
	end)
	return q
end
PP["catch"] = function(p, onR) return PP["then"](p, nil, onR) end
PP["finally"] = function(p, f)
	return PP["then"](p,
		function(_, v) local r = R.callf(f, nil); if isPromise(r) then return PP["then"](r, function() return v end) end; return v end,
		function(_, e) local r = R.callf(f, nil); if isPromise(r) then return PP["then"](r, function() error(e, 0) end) end; error(e, 0) end)
end
Promise.__new = function(_, executor)
	local p = newPromise()
	local ok, err = pcall(R.callf, executor, nil, function(_, v) resolveP(p, v) end, function(_, e) rejectP(p, e) end)
	if not ok then rejectP(p, err) end
	return p
end
function Promise.resolve(_, v) if isPromise(v) then return v end local p = newPromise(); resolveP(p, v); return p end
function Promise.reject(_, e) local p = newPromise(); rejectP(p, e); return p end
R.Promise_resolve = function(v) return Promise.resolve(nil, v) end
function Promise.all(_, it)
	local p = newPromise()
	local items = Array.from(nil, it)
	local n = items.length
	local out = { length = n }
	setmetatable(out, ArrMT)
	if n == 0 then resolveP(p, out); return p end
	local left = n
	for i = 0, n - 1 do
		subscribe(Promise.resolve(nil, items[i]), function(state, value)
			if state == "rejected" then rejectP(p, value); return end
			out[i] = value
			left -= 1
			if left == 0 then resolveP(p, out) end
		end)
	end
	return p
end
function Promise.allSettled(_, it)
	local p = newPromise()
	local items = Array.from(nil, it)
	local n = items.length
	local out = setmetatable({ length = n }, ArrMT)
	if n == 0 then resolveP(p, out); return p end
	local left = n
	for i = 0, n - 1 do
		subscribe(Promise.resolve(nil, items[i]), function(state, value)
			local r = O()
			r.status = state
			if state == "fulfilled" then r.value = value else r.reason = value end
			out[i] = r
			left -= 1
			if left == 0 then resolveP(p, out) end
		end)
	end
	return p
end
function Promise.race(_, it)
	local p = newPromise()
	for _, v in ITER(it) do
		subscribe(Promise.resolve(nil, v), function(state, value) if state == "fulfilled" then resolveP(p, value) else rejectP(p, value) end end)
	end
	return p
end

-- error handler for xpcall: keep a Lua error's traceback (JS errors carry their own stack)
function R.traced(e)
	if type(e) == "string" then return e .. "\n" .. debug.traceback() end
	return e
end
local ASYNC_COS = setmetatable({}, { __mode = "k" })
function R.ASYNC(fn)
	local p = newPromise()
	local co = coroutine.create(fn)
	ASYNC_COS[co] = true
	local function step(ok, val)
		local s, r = coroutine.resume(co, ok, val)
		if not s then
			if type(r) == "string" then r ..= "\n" .. debug.traceback(co) end
			rejectP(p, r); return
		end
		if coroutine.status(co) == "dead" then resolveP(p, r); return end
		subscribe(Promise.resolve(nil, r), function(state, value) step(state == "fulfilled", value) end)
	end
	step()
	return p
end
function R.AWAIT(x)
	local co = coroutine.running()
	if co == nil or not ASYNC_COS[co] then
		-- top-level await: settle what can be settled now
		if isPromise(x) then
			if platform.drain then platform.drain(function() return rawget(x, "_state") ~= "pending" end) else R.runMicrotasks() end
			local st = rawget(x, "_state")
			if st == "fulfilled" then return rawget(x, "_value") end
			if st == "rejected" then unhandled[x] = nil; error(rawget(x, "_value"), 0) end
			error(typeError("await of a promise that never settled"), 0)
		end
		return x
	end
	local ok, v = coroutine.yield(x)
	if ok then return v end
	error(v, 0)
end

local timerId = 0
G.setTimeout = function(_, fn, ms, ...)
	local args = table.pack(...)
	timerId += 1
	local id = timerId
	platform.setTimeout(id, function() R.callf(fn, nil, table.unpack(args, 1, args.n)) end, NUM(ms or 0))
	return id
end
G.setInterval = function(_, fn, ms, ...)
	local args = table.pack(...)
	timerId += 1
	local id = timerId
	platform.setInterval(id, function() R.callf(fn, nil, table.unpack(args, 1, args.n)) end, NUM(ms or 0))
	return id
end
G.clearTimeout = function(_, id) if id ~= nil then platform.clearTimeout(id) end end
G.clearInterval = G.clearTimeout
G.requestAnimationFrame = function(_, fn) return G.setTimeout(nil, function() fn(nil, platform.clock() * 1000) end, 16) end
G.cancelAnimationFrame = G.clearTimeout

---------------------------------------------------------------- Date, performance
local Date = CLASS("Date")
G.Date = Date
function Date.now() return floor(platform.now()) end
local function civil(ms)
	local days = floor(ms / 86400000)
	local rem = ms - days * 86400000
	-- days since 1970-01-01 to civil date (Howard Hinnant's algorithm)
	local z = days + 719468
	local era = floor(z / 146097)
	local doe = z - era * 146097
	local yoe = floor((doe - floor(doe / 1460) + floor(doe / 36524) - floor(doe / 146096)) / 365)
	local y = yoe + era * 400
	local doy = doe - (365 * yoe + floor(yoe / 4) - floor(yoe / 100))
	local mp = floor((5 * doy + 2) / 153)
	local d = doy - floor((153 * mp + 2) / 5) + 1
	local m = if mp < 10 then mp + 3 else mp - 9
	if m <= 2 then y += 1 end
	return y, m, d, floor(rem / 3600000), floor(rem / 60000) % 60, floor(rem / 1000) % 60, rem % 1000, (days + 4) % 7
end
local function fromCivil(y, mo, d, h, mi, s, ms)
	y += floor(mo / 12); mo = mo % 12
	local m = mo + 1
	y = if m <= 2 then y - 1 else y
	local era = floor(y / 400)
	local yoe = y - era * 400
	local mp = (m + 9) % 12
	local doy = floor((153 * mp + 2) / 5) + d - 1
	local doe = yoe * 365 + floor(yoe / 4) - floor(yoe / 100) + doy
	local days = era * 146097 + doe - 719468
	return days * 86400000 + (h or 0) * 3600000 + (mi or 0) * 60000 + (s or 0) * 1000 + (ms or 0)
end
Date.__new = function(C, ...)
	local d = setmetatable({}, C.__imt)
	local n = select("#", ...)
	local t
	if n == 0 then t = floor(platform.now())
	elseif n == 1 then
		local v = ...
		if type(v) == "number" then t = v
		elseif type(v) == "table" and rawget(v, "_t") then t = rawget(v, "_t")
		else
			local y, mo, dd, h, mi, s = string.match(S(v), "^(%d+)-(%d+)-(%d+)T?(%d*):?(%d*):?(%d*)")
			if y then t = fromCivil(tonumber(y), tonumber(mo) - 1, tonumber(dd), tonumber(h) or 0, tonumber(mi) or 0, tonumber(s) or 0, 0) else t = NaN end
		end
	else
		local y, mo, dd, h, mi, s, ms = ...
		t = fromCivil(y, mo, dd or 1, h, mi, s, ms)
	end
	rawset(d, "_t", t)
	return d
end
local DP = Date.prototype
function DP.getTime(d) return rawget(d, "_t") end
DP.valueOf = DP.getTime
local function part(i) return function(d) return (select(i, civil(rawget(d, "_t")))) end end
DP.getFullYear, DP.getUTCFullYear = part(1), part(1)
DP.getMonth = function(d) return part(2)(d) - 1 end
DP.getUTCMonth = DP.getMonth
DP.getDate, DP.getUTCDate = part(3), part(3)
DP.getHours, DP.getUTCHours = part(4), part(4)
DP.getMinutes, DP.getUTCMinutes = part(5), part(5)
DP.getSeconds, DP.getUTCSeconds = part(6), part(6)
DP.getMilliseconds = part(7)
DP.getDay, DP.getUTCDay = part(8), part(8)
DP.getTimezoneOffset = function() return 0 end
function DP.toISOString(d)
	local y, m, dd, h, mi, s, ms = civil(rawget(d, "_t"))
	return sformat("%04d-%02d-%02dT%02d:%02d:%02d.%03dZ", y, m, dd, h, mi, s, ms)
end
DP.toJSON = DP.toISOString
DP.toString = DP.toISOString
function DP.toLocaleDateString(d)
	local y, m, dd = civil(rawget(d, "_t"))
	return sformat("%d/%d/%d", m, dd, y)
end
function DP.toLocaleTimeString(d)
	local _, _, _, h, mi, s = civil(rawget(d, "_t"))
	local ap = if h >= 12 then "PM" else "AM"
	local hh = h % 12; if hh == 0 then hh = 12 end
	return sformat("%d:%02d:%02d %s", hh, mi, s, ap)
end
function DP.toLocaleString(d) return DP.toLocaleDateString(d) .. ", " .. DP.toLocaleTimeString(d) end
local performance = O()
performance.now = function() return platform.clock() * 1000 end
G.performance = performance

---------------------------------------------------------------- Proxy
local Proxy = CLASS("Proxy")
G.Proxy = Proxy
Proxy.__new = function(_, target, handler)
	local p
	p = setmetatable({}, {
		__index = function(_, k)
			local g = handler.get
			if g then return g(handler, target, k, p) end
			return target[k]
		end,
		__newindex = function(_, k, v)
			local st = handler.set
			if st then st(handler, target, k, v, p) else target[k] = v end
		end,
	})
	PROXY[p] = { target = target, handler = handler }
	return p
end

---------------------------------------------------------------- structuredClone, URL, misc
local function clone(v, seen)
	if type(v) ~= "table" then return v end
	if seen[v] then return seen[v] end
	local mt = getmetatable(v)
	if mt == ArrMT then
		local out = setmetatable({ length = v.length }, ArrMT)
		seen[v] = out
		for i = 0, v.length - 1 do rawset(out, i, clone(rawget(v, i), seen)) end
		return out
	end
	if mt and mt.__class == G.Map then
		local m = NEW(G.Map)
		seen[v] = m
		for _, k, val in R.mapWalk(v) do m:set(clone(R.unkey(k), seen), clone(val, seen)) end
		return m
	end
	if mt and mt.__class == G.Set then
		local s = NEW(G.Set)
		seen[v] = s
		for _, k in R.mapWalk(v) do s:add(clone(R.unkey(k), seen)) end
		return s
	end
	if mt and mt.__class == G.Date then return NEW(G.Date, rawget(v, "_t")) end
	local o = O()
	seen[v] = o
	for _, k in ownKeys(v) do objNewindex(o, k, clone(v[k], seen)) end
	return o
end
G.structuredClone = function(_, v) return clone(v, {}) end

local URL = CLASS("URL")
G.URL = URL
URL.__new = function(C, rel, base)
	local u = setmetatable({}, C.__imt)
	rel = S(rel)
	local href = rel
	if base ~= nil and not sfind(rel, "^%a[%w+.-]*:") then
		local b = if type(base) == "table" then base.href else S(base)
		local scheme, path = string.match(b, "^(%a[%w+.-]*://[^/]*)(.*)$")
		if not scheme then scheme, path = "", b end
		local dir = if ssub(rel, 1, 1) == "/" then "" else string.match(path, "^(.*/)") or "/"
		local parts = {}
		for seg in string.gmatch(dir .. rel, "[^/]+") do
			if seg == ".." then table.remove(parts) elseif seg ~= "." then parts[#parts + 1] = seg end
		end
		href = scheme .. "/" .. tconcat(parts, "/")
		if ssub(rel, -1) == "/" then href ..= "/" end
	end
	u.href = href
	local scheme, rest = string.match(href, "^(%a[%w+.-]*):(.*)$")
	u.protocol = if scheme then scheme .. ":" else ""
	local path = string.match(href, "^%a[%w+.-]*://[^/]*(/[^?#]*)") or string.match(href, "^[^?#]*")
	u.pathname = path
	u.search = string.match(href, "(%?[^#]*)") or ""
	u.hash = string.match(href, "(#.*)$") or ""
	return u
end
URL.prototype.toString = function(u) return u.href end

G.encodeURIComponent = function(_, s)
	return (string.gsub(S(s), "[^%w%-_%.!~%*'%(%)]", function(c) return sformat("%%%02X", sbyte(c)) end))
end
G.decodeURIComponent = function(_, s)
	return (string.gsub(S(s), "%%(%x%x)", function(h) return string.char(tonumber(h, 16)) end))
end
G.encodeURI = G.encodeURIComponent
local B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
G.btoa = function(_, s)
	s = S(s)
	local out = {}
	for i = 1, #s, 3 do
		local a, b, c = sbyte(s, i, i + 2)
		local n = a * 65536 + (b or 0) * 256 + (c or 0)
		local c1, c2, c3, c4 = floor(n / 262144) % 64, floor(n / 4096) % 64, floor(n / 64) % 64, n % 64
		out[#out + 1] = ssub(B64, c1 + 1, c1 + 1) .. ssub(B64, c2 + 1, c2 + 1) .. (if b then ssub(B64, c3 + 1, c3 + 1) else "=") .. (if c then ssub(B64, c4 + 1, c4 + 1) else "=")
	end
	return tconcat(out)
end
G.atob = function(_, s)
	s = string.gsub(S(s), "[^%w%+/]", "")
	local out = {}
	local bits, nbits = 0, 0
	for i = 1, #s do
		local v = sfind(B64, ssub(s, i, i), 1, true) - 1
		bits = bits * 64 + v; nbits += 6
		if nbits >= 8 then
			nbits -= 8
			local byte = floor(bits / 2 ^ nbits) % 256
			out[#out + 1] = string.char(byte)
			bits = bits % 2 ^ nbits
		end
	end
	return tconcat(out)
end

local TextEncoder = CLASS("TextEncoder")
G.TextEncoder = TextEncoder
TextEncoder.prototype.encode = function(_, s)
	s = S(s or "")
	local t = NEW(G.Uint8Array, NEW(G.ArrayBuffer, #s))
	local b = rawget(t, "_b")
	for i = 1, #s do buffer.writeu8(b, i - 1, sbyte(s, i)) end
	return t
end
TextEncoder.prototype.encoding = "utf-8"
local TextDecoder = CLASS("TextDecoder")
G.TextDecoder = TextDecoder
TextDecoder.prototype.decode = function(_, bytes)
	if bytes == nil then return "" end
	if type(bytes) == "table" and getmetatable(bytes) == ArrayBuffer.__imt then return buffer.tostring(rawget(bytes, "_b")) end
	if R.isTA(bytes) then
		R.taView(bytes)
		local n = bytes.byteLength
		local out = buffer.create(n)
		buffer.copy(out, 0, rawget(bytes, "_b"), rawget(bytes, "_o"), n)
		return buffer.tostring(out)
	end
	local parts = {}
	for i = 0, bytes.length - 1 do parts[#parts + 1] = string.char(bytes[i]) end
	return tconcat(parts)
end

-- minimal DOM events and AbortController (three.js's loaders create one when the library loads)
local Event = CLASS("Event")
G.Event = Event
Event.__init = function(this, typ, opts)
	this.type = S(typ)
	if type(opts) == "table" then this.detail = opts.detail; this.bubbles = R.T(opts.bubbles) end
	this.defaultPrevented = false
end
Event.prototype.preventDefault = function(this) this.defaultPrevented = true end
Event.prototype.stopPropagation = function() end
local CustomEvent = CLASS("CustomEvent", Event)
G.CustomEvent = CustomEvent
CustomEvent.__init = function(this, typ, opts) Event.__init(this, typ, opts) end
local AbortSignal = CLASS("AbortSignal")
G.AbortSignal = AbortSignal
AbortSignal.__init = function(this) this.aborted = false end
AbortSignal.prototype.addEventListener = function(this, typ, fn)
	local ls = rawget(this, "_ls") or {}
	rawset(this, "_ls", ls)
	ls[#ls + 1] = fn
end
AbortSignal.prototype.removeEventListener = function() end
AbortSignal.prototype.throwIfAborted = function(this) if R.T(this.aborted) then error(this.reason, 0) end end
local AbortController = CLASS("AbortController")
G.AbortController = AbortController
AbortController.__init = function(this) this.signal = NEW(AbortSignal) end
AbortController.prototype.abort = function(this, reason)
	local sig = this.signal
	if R.T(sig.aborted) then return end
	sig.aborted = true
	sig.reason = if reason == nil then NEW(G.Error, "This operation was aborted") else reason
	for _, fn in rawget(sig, "_ls") or {} do R.callf(fn, sig, NEW(Event, "abort")) end
end

G.globalThis = G
G.undefined = nil

---------------------------------------------------------------- modules
local cache = {}
R.modules = cache
R.builtins = R.builtins or {}
function R.import(id)
	local m = cache[id]
	if m then return m end
	local b = R.builtins[id]
	if b then m = b(); cache[id] = m; return m end
	local exports = O()
	cache[id] = exports
	local fn = platform.loadModule(id)
	fn(R, exports)
	return exports
end
function R.dynimport(id)
	local p = newPromise()
	local ok, m = xpcall(R.import, R.traced, id)
	if ok then resolveP(p, m) else rejectP(p, m) end
	return p
end
function R.import_meta(file)
	local m = O()
	m.url = platform.fileUrl(file)
	return m
end
end

-- JSON.parse / JSON.stringify with JS semantics: key order kept, integer-like keys canonical, numbers written as JS writes them.
return function(R)
local G = R.G
local sbyte, ssub, sfind, sformat, sgsub, schar = string.byte, string.sub, string.find, string.format, string.gsub, string.char
local tconcat = table.concat
local NEW, S, A, O, KEYS, ObjMT, ArrMT = R.NEW, R.S, R.A, R.O, R.KEYS, R.ObjMT, R.ArrMT
local numToStr, ownKeys, keyStr, canon = R.numToStr, R.ownKeys, R.keyStr, R.canon

local function syntax(msg, pos) error(NEW(G.SyntaxError, msg .. " in JSON at position " .. tostring((pos or 1) - 1)), 0) end

---------------------------------------------------------------- parse
local ESC = { [34] = '"', [92] = "\\", [47] = "/", [98] = "\b", [102] = "\f", [110] = "\n", [114] = "\r", [116] = "\t" }
local function parse(str)
	local pos = 1
	local len = #str
	local value
	local function skip()
		local p = sfind(str, "[^ \t\r\n]", pos)
		pos = p or (len + 1)
	end
	local function parseString()
		-- pos at opening quote
		local start = pos + 1
		local parts
		local p = start
		while true do
			local q = sfind(str, '["\\%c]', p)
			if q == nil then syntax("Unterminated string", pos) end
			local c = sbyte(str, q)
			if c == 34 then
				local piece = ssub(str, p, q - 1)
				pos = q + 1
				if parts then parts[#parts + 1] = piece; return tconcat(parts) end
				return piece
			elseif c == 92 then
				parts = parts or {}
				parts[#parts + 1] = ssub(str, p, q - 1)
				local e = sbyte(str, q + 1)
				if e == 117 then
					local h = tonumber(ssub(str, q + 2, q + 5), 16)
					if h == nil then syntax("Bad Unicode escape", q) end
					local nextp = q + 6
					if h >= 0xD800 and h <= 0xDBFF and ssub(str, nextp, nextp + 1) == "\\u" then
						local lo = tonumber(ssub(str, nextp + 2, nextp + 5), 16)
						if lo and lo >= 0xDC00 and lo <= 0xDFFF then
							h = 0x10000 + (h - 0xD800) * 0x400 + (lo - 0xDC00)
							nextp += 6
						end
					end
					if h >= 0xD800 and h <= 0xDFFF then h = 0xFFFD end
					parts[#parts + 1] = utf8.char(h)
					p = nextp
				else
					local r = ESC[e]
					if r == nil then syntax("Bad escaped character", q) end
					parts[#parts + 1] = r
					p = q + 2
				end
			else
				syntax("Bad control character in string literal", q)
			end
		end
	end
	function value()
		skip()
		local c = sbyte(str, pos)
		if c == 123 then
			pos += 1
			local o, ks, n, seen = {}, {}, 0, {}
			skip()
			if sbyte(str, pos) == 125 then pos += 1; return setmetatable(o, ObjMT) end
			while true do
				skip()
				if sbyte(str, pos) ~= 34 then syntax("Expected property name", pos) end
				local k = canon(parseString())
				skip()
				if sbyte(str, pos) ~= 58 then syntax("Expected ':'", pos) end
				pos += 1
				local v = value()
				if not seen[k] then seen[k] = true; n += 1; ks[n] = k end
				rawset(o, k, v)
				skip()
				c = sbyte(str, pos)
				if c == 44 then pos += 1
				elseif c == 125 then pos += 1; break
				else syntax("Expected ',' or '}'", pos) end
			end
			rawset(o, KEYS, ks)
			return setmetatable(o, ObjMT)
		elseif c == 91 then
			pos += 1
			local a, n = {}, 0
			skip()
			if sbyte(str, pos) == 93 then pos += 1; return A(a, 0) end
			while true do
				a[n] = value(); n += 1
				skip()
				c = sbyte(str, pos)
				if c == 44 then pos += 1
				elseif c == 93 then pos += 1; break
				else syntax("Expected ',' or ']'", pos) end
			end
			return A(a, n)
		elseif c == 34 then
			return parseString()
		elseif c == 116 then
			if ssub(str, pos, pos + 3) ~= "true" then syntax("Unexpected token", pos) end
			pos += 4; return true
		elseif c == 102 then
			if ssub(str, pos, pos + 4) ~= "false" then syntax("Unexpected token", pos) end
			pos += 5; return false
		elseif c == 110 then
			if ssub(str, pos, pos + 3) ~= "null" then syntax("Unexpected token", pos) end
			pos += 4; return nil
		else
			local s, e = sfind(str, "^-?%d+%.?%d*[eE]?[-+]?%d*", pos)
			if s == nil then
				if c == nil then syntax("Unexpected end of JSON input", pos) end
				syntax("Unexpected token " .. schar(c), pos)
			end
			local num = tonumber(ssub(str, s, e))
			if num == nil then syntax("Bad number", pos) end
			pos = e + 1
			return num
		end
	end
	local v = value()
	skip()
	if pos <= len then syntax("Unexpected non-whitespace character after JSON", pos) end
	return v
end

local function revive(holder, key, reviver)
	local val = holder[key]
	if type(val) == "table" then
		if getmetatable(val) == ArrMT then
			for i = 0, val.length - 1 do
				local nv = revive(val, i, reviver)
				val[i] = nv
			end
		else
			for _, k in ownKeys(val) do
				local nv = revive(val, k, reviver)
				if nv == nil then R.DEL(val, k) else val[k] = nv end
			end
		end
	end
	return reviver(holder, keyStr(key), val)
end

---------------------------------------------------------------- stringify
local QESC = { ['"'] = '\\"', ["\\"] = "\\\\", ["\b"] = "\\b", ["\f"] = "\\f", ["\n"] = "\\n", ["\r"] = "\\r", ["\t"] = "\\t", ["\127"] = "\127" }
for c = 0, 31 do local ch = schar(c); if not QESC[ch] then QESC[ch] = sformat("\\u%04x", c) end end
local function quote(s)
	if not sfind(s, '[%c"\\]') then return '"' .. s .. '"' end
	return '"' .. sgsub(s, '[%c"\\]', QESC) .. '"'
end
R.jsonQuote = quote

local function stringify(value, replacer, space)
	local indent = ""
	if type(space) == "number" then indent = string.rep(" ", math.min(10, math.max(0, math.floor(space))))
	elseif type(space) == "string" then indent = ssub(space, 1, 10) end
	local replacerFn = if R.ISFN(replacer) then replacer else nil
	local allow
	if type(replacer) == "table" and getmetatable(replacer) == ArrMT then
		allow = {}
		for i = 0, replacer.length - 1 do allow[#allow + 1] = canon(S(replacer[i])) end
	end
	local stack = {}
	local buf, n = {}, 0
	local function put(s) n += 1; buf[n] = s end
	local ser
	-- returns false when the value is skipped (undefined, functions)
	function ser(holder, key, v, curIndent)
		if type(v) == "table" then
			local tj = v.toJSON
			if type(tj) == "function" then v = tj(v, keyStr(key)) end
		end
		if replacerFn then v = R.callf(replacerFn, holder, keyStr(key), v) end
		local t = type(v)
		if t == "string" then put(quote(v)); return true end
		if t == "number" then
			if v ~= v or v == math.huge or v == -math.huge then put("null") else put(numToStr(v)) end
			return true
		end
		if t == "boolean" then put(if v then "true" else "false"); return true end
		if v == nil or t == "function" or R.ISFN(v) then return false end
		if stack[v] then error(R.typeError("Converting circular structure to JSON"), 0) end
		stack[v] = true
		local inner = curIndent .. indent
		if getmetatable(v) == ArrMT then
			local len = v.length
			if len == 0 then put("[]") else
				put("[")
				for i = 0, len - 1 do
					if i > 0 then put(",") end
					if indent ~= "" then put("\n" .. inner) end
					if not ser(v, i, v[i], inner) then put("null") end
				end
				if indent ~= "" then put("\n" .. curIndent) end
				put("]")
			end
		else
			local ks = if allow then allow else ownKeys(v)
			local first = true
			put("{")
			for _, k in ks do
				local val = v[k]
				if type(val) ~= "function" then
					local mark = n
					if not first then put(",") end
					if indent ~= "" then put("\n" .. inner) end
					put(quote(keyStr(k)))
					put(if indent ~= "" then ": " else ":")
					if ser(v, k, val, inner) then first = false
					-- an own key holding nil was null or undefined in JS; null keeps the key through a round trip
					elseif val == nil and not replacerFn then put("null"); first = false
					else for _ = mark + 1, n do buf[n] = nil; n -= 1 end end
				end
			end
			if not first and indent ~= "" then put("\n" .. curIndent) end
			put("}")
		end
		stack[v] = nil
		return true
	end
	local wrapper = O()
	wrapper[""] = value
	if not ser(wrapper, "", value, "") then return nil end
	return tconcat(buf, "", 1, n)
end

local JSON = O()
JSON.parse = function(_, text, reviver)
	local v = parse(S(text))
	if R.ISFN(reviver) then
		local root = O()
		root[""] = v
		return revive(root, "", function(holder, k, val) return R.callf(reviver, holder, k, val) end)
	end
	return v
end
JSON.stringify = function(_, value, replacer, space) return stringify(value, replacer, space) end
G.JSON = JSON
R.jsonParse, R.jsonStringify = parse, stringify
end

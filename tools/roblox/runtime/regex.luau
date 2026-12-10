-- A backtracking regular-expression engine with JS syntax and semantics, for the translated game code.
-- Supports alternation, groups (capturing, non-capturing, named), lookahead, classes with ranges, \d \w \s \b \p{L} \p{N},
-- greedy and lazy quantifiers, back-references, and the g i m s u y flags. Works on UTF-8 text; indices reported in UTF-16.
return function(R)
local G = R.G
local sbyte, ssub, sfind, slower, schar = string.byte, string.sub, string.find, string.lower, string.char
local tconcat = table.concat
local NEW, S, A, CLASS, OL = R.NEW, R.S, R.A, R.CLASS, R.OL
local decodeAt, utf8len, isAscii, u16at, bpos, slen, toInt = R.decodeAt, R.utf8len, R.isAscii, R.u16at, R.bpos, R.SLEN, R.toInt

local function syntax(msg) error(NEW(G.SyntaxError, "Invalid regular expression: " .. msg), 0) end

-- character class predicates
local function isDigit(c) return c >= 48 and c <= 57 end
local function isWord(c) return c and ((c >= 48 and c <= 57) or (c >= 65 and c <= 90) or (c >= 97 and c <= 122) or c == 95) end
local function isSpace(c)
	return c == 32 or (c >= 9 and c <= 13) or c == 160 or c == 0x1680 or (c >= 0x2000 and c <= 0x200A) or c == 0x2028 or c == 0x2029
		or c == 0x202F or c == 0x205F or c == 0x3000 or c == 0xFEFF
end
local function isLetter(c)
	if c < 128 then return (c >= 65 and c <= 90) or (c >= 97 and c <= 122) end
	if c == 0xAA or c == 0xB5 or c == 0xBA then return true end
	if c < 0xC0 or c == 0xD7 or c == 0xF7 then return false end
	if c >= 0x2000 and c <= 0x2BFF then return false end -- punctuation, symbols, arrows, shapes
	if c >= 0x3000 and c <= 0x303F then return false end
	if c >= 0xFE00 and c <= 0xFE6F then return false end
	if c >= 0x1F000 then return false end -- emoji and symbols
	return true
end
local function isNumber(c)
	if c < 128 then return c >= 48 and c <= 57 end
	return c == 0xB2 or c == 0xB3 or c == 0xB9 or (c >= 0xBC and c <= 0xBE) or (c >= 0x660 and c <= 0x669) or (c >= 0xFF10 and c <= 0xFF19)
end
local CLASSES = {
	d = isDigit, w = isWord, s = isSpace, L = isLetter, N = isNumber,
	D = function(c) return not isDigit(c) end, W = function(c) return not isWord(c) end, S = function(c) return not isSpace(c) end,
	NL = function(c) return not isLetter(c) end, NN = function(c) return not isNumber(c) end,
}
local function fold(c) -- simple case folding for ASCII and Latin-1
	if (c >= 65 and c <= 90) or (c >= 0xC0 and c <= 0xDE and c ~= 0xD7) then return c + 32 end
	return c
end

---------------------------------------------------------------- parser
-- The pattern arrives as UTF-8; it is decoded to code points first.
local function parse(src, flags)
	local cps, n = {}, 0
	local p = 1
	while p <= #src do local c; c, p = decodeAt(src, p); n += 1; cps[n] = c end
	local i = 1
	local ngroups = 0
	local names = {}
	local unicode = sfind(flags, "u", 1, true) ~= nil
	local function peek(o) return cps[i + (o or 0)] end
	local parseAlt
	local function hex(count)
		local v = 0
		for _ = 1, count do
			local c = cps[i]
			if not c then return nil end
			local d = if c >= 48 and c <= 57 then c - 48 elseif c >= 65 and c <= 70 then c - 55 elseif c >= 97 and c <= 102 then c - 87 else nil
			if d == nil then return nil end
			v = v * 16 + d; i += 1
		end
		return v
	end
	-- escape after a backslash; returns either {cp=...} or {cls=fn} or a special node
	local function escape(inClass)
		local c = cps[i]; i += 1
		if c == nil then syntax("\\ at end of pattern") end
		local ch = utf8.char(c)
		if ch == "d" or ch == "D" or ch == "w" or ch == "W" or ch == "s" or ch == "S" then return { cls = CLASSES[ch] } end
		if ch == "p" or ch == "P" then
			if cps[i] == 123 then
				local j = i + 1; local name = {}
				while cps[j] and cps[j] ~= 125 do name[#name + 1] = utf8.char(cps[j]); j += 1 end
				i = j + 1
				local nm = tconcat(name)
				nm = string.gsub(nm, "^General_Category=", "")
				local key = if nm == "L" or nm == "Letter" or nm == "Alphabetic" or nm == "Lu" or nm == "Ll" then "L" elseif nm == "N" or nm == "Nd" or nm == "Number" then "N" else nil
				if not key then syntax("unsupported property \\p{" .. nm .. "}") end
				if ch == "P" then key = "N" .. key end
				return { cls = CLASSES[key] }
			end
			return { cp = c }
		end
		if not inClass and (ch == "b" or ch == "B") then return { node = { k = "wb", neg = ch == "B" } } end
		if inClass and ch == "b" then return { cp = 8 } end
		if ch == "n" then return { cp = 10 } elseif ch == "r" then return { cp = 13 } elseif ch == "t" then return { cp = 9 }
		elseif ch == "v" then return { cp = 11 } elseif ch == "f" then return { cp = 12 } end
		if ch == "0" and not (cps[i] and isDigit(cps[i])) then return { cp = 0 } end
		if ch == "x" then local save = i; local v = hex(2); if v then return { cp = v } end; i = save; return { cp = c } end
		if ch == "u" then
			if cps[i] == 123 and unicode then
				i += 1; local v = 0
				while cps[i] and cps[i] ~= 125 do
					local d = cps[i]
					d = if d >= 48 and d <= 57 then d - 48 elseif d >= 65 and d <= 70 then d - 55 elseif d >= 97 and d <= 102 then d - 87 else 0
					v = v * 16 + d; i += 1
				end
				i += 1
				return { cp = v }
			end
			local save = i; local v = hex(4)
			if v then
				if v >= 0xD800 and v <= 0xDBFF and cps[i] == 92 and cps[i + 1] == 117 then
					local s2 = i; i += 2
					local lo = hex(4)
					if lo and lo >= 0xDC00 and lo <= 0xDFFF then return { cp = 0x10000 + (v - 0xD800) * 0x400 + (lo - 0xDC00) } end
					i = s2
				end
				return { cp = v }
			end
			i = save; return { cp = c }
		end
		if ch == "c" then local l = cps[i]; if l then i += 1; return { cp = l % 32 } end; return { cp = c } end
		if not inClass and c >= 49 and c <= 57 then
			local v = c - 48
			while cps[i] and isDigit(cps[i]) do v = v * 10 + cps[i] - 48; i += 1 end
			return { node = { k = "bref", n = v } }
		end
		if not inClass and ch == "k" and cps[i] == 60 then
			local j = i + 1; local nm = {}
			while cps[j] and cps[j] ~= 62 do nm[#nm + 1] = utf8.char(cps[j]); j += 1 end
			i = j + 1
			return { node = { k = "bref", name = tconcat(nm) } }
		end
		return { cp = c }
	end
	local function parseClass()
		-- after '['
		local neg = false
		if cps[i] == 94 then neg = true; i += 1 end
		local ranges, fns = {}, {}
		local first = true
		while true do
			local c = cps[i]
			if c == nil then syntax("missing ]") end
			if c == 93 and not first then i += 1; break end
			if c == 93 and first then i += 1; break end
			first = false
			local lo
			if c == 92 then
				i += 1
				local e = escape(true)
				if e.cls then fns[#fns + 1] = e.cls; continue end
				lo = e.cp
			else
				lo = c; i += 1
			end
			if cps[i] == 45 and cps[i + 1] and cps[i + 1] ~= 93 then
				i += 1
				local hi
				if cps[i] == 92 then
					i += 1
					local e = escape(true)
					if e.cls then ranges[#ranges + 1] = { lo, lo }; ranges[#ranges + 1] = { 45, 45 }; fns[#fns + 1] = e.cls; continue end
					hi = e.cp
				else
					hi = cps[i]; i += 1
				end
				ranges[#ranges + 1] = { lo, hi }
			else
				ranges[#ranges + 1] = { lo, lo }
			end
		end
		return { k = "set", neg = neg, ranges = ranges, fns = fns }
	end
	local function parseAtom()
		local c = cps[i]
		if c == 40 then -- (
			i += 1
			if cps[i] == 63 then -- ?
				local d = cps[i + 1]
				if d == 58 then i += 2; local body = parseAlt(); if cps[i] ~= 41 then syntax("missing )") end; i += 1; return { k = "group", body = body } end
				if d == 61 or d == 33 then i += 2; local body = parseAlt(); if cps[i] ~= 41 then syntax("missing )") end; i += 1; return { k = "look", neg = d == 33, body = body } end
				if d == 60 and (cps[i + 2] == 61 or cps[i + 2] == 33) then syntax("lookbehind is not supported") end
				if d == 60 then
					local j = i + 2; local nm = {}
					while cps[j] and cps[j] ~= 62 do nm[#nm + 1] = utf8.char(cps[j]); j += 1 end
					i = j + 1
					ngroups += 1
					local idx = ngroups
					names[tconcat(nm)] = idx
					local body = parseAlt()
					if cps[i] ~= 41 then syntax("missing )") end
					i += 1
					return { k = "group", cap = idx, body = body }
				end
				syntax("invalid group")
			end
			ngroups += 1
			local idx = ngroups
			local body = parseAlt()
			if cps[i] ~= 41 then syntax("missing )") end
			i += 1
			return { k = "group", cap = idx, body = body }
		end
		if c == 91 then i += 1; return parseClass() end
		if c == 46 then i += 1; return { k = "any" } end
		if c == 94 then i += 1; return { k = "bol" } end
		if c == 36 then i += 1; return { k = "eol" } end
		if c == 92 then
			i += 1
			local e = escape(false)
			if e.node then return e.node end
			if e.cls then return { k = "set", neg = false, ranges = {}, fns = { e.cls } } end
			return { k = "char", c = e.cp }
		end
		i += 1
		return { k = "char", c = c }
	end
	local function parseQuant()
		local c = cps[i]
		local min, max
		if c == 42 then min, max = 0, math.huge; i += 1
		elseif c == 43 then min, max = 1, math.huge; i += 1
		elseif c == 63 then min, max = 0, 1; i += 1
		elseif c == 123 then
			local j = i + 1; local a, b = 0, nil; local hasA = false
			while cps[j] and isDigit(cps[j]) do a = a * 10 + cps[j] - 48; j += 1; hasA = true end
			if not hasA then return nil end
			if cps[j] == 44 then
				j += 1
				if cps[j] and isDigit(cps[j]) then b = 0; while cps[j] and isDigit(cps[j]) do b = b * 10 + cps[j] - 48; j += 1 end else b = math.huge end
			else b = a end
			if cps[j] ~= 125 then return nil end
			i = j + 1
			min, max = a, b
		else return nil end
		local lazy = false
		if cps[i] == 63 then lazy = true; i += 1 end
		return min, max, lazy
	end
	local function parseSeq()
		local list = {}
		while true do
			local c = cps[i]
			if c == nil or c == 124 or c == 41 then break end
			local atom = parseAtom()
			local min, max, lazy = parseQuant()
			if min then
				if atom.k == "bol" or atom.k == "eol" or atom.k == "wb" then syntax("nothing to repeat") end
				atom = { k = "rep", body = atom, min = min, max = max, lazy = lazy }
			end
			list[#list + 1] = atom
		end
		return { k = "seq", list = list }
	end
	function parseAlt()
		local alts = { parseSeq() }
		while cps[i] == 124 do i += 1; alts[#alts + 1] = parseSeq() end
		if #alts == 1 then return alts[1] end
		return { k = "alt", list = alts }
	end
	local root = parseAlt()
	if i <= n then syntax("unmatched )") end
	return root, ngroups, names
end

---------------------------------------------------------------- compiler
-- Matching state for the current exec (matching never runs user code, so this is safe).
local SUB, LEN, CAPS = "", 0, {}

local function compile(root, flags)
	local icase = sfind(flags, "i", 1, true) ~= nil
	local multiline = sfind(flags, "m", 1, true) ~= nil
	local dotall = sfind(flags, "s", 1, true) ~= nil
	local comp
	-- step nodes: function(p) -> new position or nil (no backtracking inside)
	local function stepOf(node)
		local k = node.k
		if k == "char" then
			local c = node.c
			if icase and ((c >= 65 and c <= 90) or (c >= 97 and c <= 122)) then
				local lo, up = fold(c), fold(c) - 32
				return function(p) local b = sbyte(SUB, p); if b == lo or b == up then return p + 1 end return nil end
			end
			if c < 128 then return function(p) if sbyte(SUB, p) == c then return p + 1 end return nil end end
			local enc = utf8.char(c); local l = #enc
			if icase then
				return function(p)
					local cp, np = decodeAt(SUB, p)
					if cp and fold(cp) == fold(c) then return np end
					return nil
				end
			end
			return function(p) if ssub(SUB, p, p + l - 1) == enc then return p + l end return nil end
		elseif k == "lit" then
			local lit = node.s; local l = #lit
			if icase then
				local low = slower(lit)
				return function(p) if slower(ssub(SUB, p, p + l - 1)) == low then return p + l end return nil end
			end
			return function(p) if ssub(SUB, p, p + l - 1) == lit then return p + l end return nil end
		elseif k == "any" then
			return function(p)
				local b = sbyte(SUB, p)
				if b == nil then return nil end
				if not dotall and (b == 10 or b == 13) then return nil end
				if b < 128 then return p + 1 end
				local cp, np = decodeAt(SUB, p)
				if not dotall and (cp == 0x2028 or cp == 0x2029) then return nil end
				return np
			end
		elseif k == "set" then
			local ranges, fns, neg = node.ranges, node.fns, node.neg
			local nr, nf = #ranges, #fns
			-- ASCII lookup table for speed
			local ascii = {}
			for c = 0, 127 do
				local hit = false
				for r = 1, nr do local rg = ranges[r]; if c >= rg[1] and c <= rg[2] then hit = true break end end
				if not hit then for f = 1, nf do if fns[f](c) then hit = true break end end end
				if not hit and icase then
					local alt = if c >= 65 and c <= 90 then c + 32 elseif c >= 97 and c <= 122 then c - 32 else nil
					if alt then
						for r = 1, nr do local rg = ranges[r]; if alt >= rg[1] and alt <= rg[2] then hit = true break end end
					end
				end
				ascii[c] = hit ~= neg
			end
			local function test(cp)
				local hit = false
				for r = 1, nr do local rg = ranges[r]; if cp >= rg[1] and cp <= rg[2] then hit = true break end end
				if not hit then for f = 1, nf do if fns[f](cp) then hit = true break end end end
				if not hit and icase then
					local f2 = fold(cp)
					for r = 1, nr do local rg = ranges[r]; if f2 >= fold(rg[1]) and f2 <= fold(rg[2]) then hit = true break end end
				end
				return hit ~= neg
			end
			return function(p)
				local b = sbyte(SUB, p)
				if b == nil then return nil end
				if b < 128 then if ascii[b] then return p + 1 end return nil end
				local cp, np = decodeAt(SUB, p)
				if test(cp) then return np end
				return nil
			end
		elseif k == "bol" then
			return function(p) if p == 1 or (multiline and (sbyte(SUB, p - 1) == 10 or sbyte(SUB, p - 1) == 13)) then return p end return nil end
		elseif k == "eol" then
			return function(p) if p == LEN + 1 or (multiline and (sbyte(SUB, p) == 10 or sbyte(SUB, p) == 13)) then return p end return nil end
		elseif k == "wb" then
			local neg = node.neg
			return function(p)
				local a = p > 1 and isWord(sbyte(SUB, p - 1)) or false
				local b = isWord(sbyte(SUB, p)) or false
				if (a ~= b) ~= neg then return p end
				return nil
			end
		end
		return nil
	end
	local function isStep(node) return node.k == "char" or node.k == "lit" or node.k == "any" or node.k == "set" or node.k == "bol" or node.k == "eol" or node.k == "wb" end
	-- matchers: function(p, k) -> end position or nil
	function comp(node)
		local k = node.k
		if k == "seq" then
			-- merge runs of plain characters into literals
			local list, merged = node.list, {}
			local run = {}
			local function flush()
				if #run == 1 then merged[#merged + 1] = { k = "char", c = run[1] }
				elseif #run > 1 then
					local parts = {}
					for j, c in run do parts[j] = utf8.char(c) end
					merged[#merged + 1] = { k = "lit", s = tconcat(parts) }
				end
				run = {}
			end
			for _, it in list do
				if it.k == "char" and not (icase and it.c >= 128) then run[#run + 1] = it.c else flush(); merged[#merged + 1] = it end
			end
			flush()
			local items = {}
			for j, it in merged do
				if isStep(it) then items[j] = { step = stepOf(it) } else items[j] = { m = comp(it) } end
			end
			local count = #items
			if count == 0 then return function(p, kk) return kk(p) end end
			local allSteps = true
			for _, it in items do if not it.step then allSteps = false end end
			if allSteps then
				local steps = {}
				for j, it in items do steps[j] = it.step end
				return function(p, kk)
					for j = 1, count do p = steps[j](p); if p == nil then return nil end end
					return kk(p)
				end
			end
			local function run2(j, p, kk)
				while true do
					local it = items[j]
					if it == nil then return kk(p) end
					if it.step then
						p = it.step(p)
						if p == nil then return nil end
						j += 1
					else
						local nj = j + 1
						return it.m(p, function(q) return run2(nj, q, kk) end)
					end
				end
			end
			return function(p, kk) return run2(1, p, kk) end
		elseif k == "alt" then
			local alts = {}
			for j, a in node.list do alts[j] = comp(a) end
			local na = #alts
			return function(p, kk)
				for j = 1, na do
					local r = alts[j](p, kk)
					if r then return r end
				end
				return nil
			end
		elseif k == "group" then
			local body = comp(node.body)
			local cap = node.cap
			if not cap then return body end
			local a, b = cap * 2 - 1, cap * 2
			return function(p, kk)
				return body(p, function(e)
					local os, oe = CAPS[a], CAPS[b]
					CAPS[a], CAPS[b] = p, e
					local r = kk(e)
					if r == nil then CAPS[a], CAPS[b] = os, oe end
					return r
				end)
			end
		elseif k == "look" then
			local body = comp(node.body)
			local neg = node.neg
			local function id(e) return e end
			return function(p, kk)
				local r = body(p, id)
				if (r ~= nil) ~= neg then return kk(p) end
				return nil
			end
		elseif k == "bref" then
			return function(p, kk)
				local n = node.n
				if node.name then n = node.resolved end
				local s, e = CAPS[n * 2 - 1], CAPS[n * 2]
				if s == nil then return kk(p) end
				local piece = ssub(SUB, s, e - 1)
				local l = #piece
				local got = ssub(SUB, p, p + l - 1)
				if got == piece or (icase and slower(got) == slower(piece)) then return kk(p + l) end
				return nil
			end
		elseif k == "rep" then
			local min, max, lazy = node.min, node.max, node.lazy
			if isStep(node.body) then
				local step = stepOf(node.body)
				return function(p, kk)
					local ps = {}
					local q, cnt = p, 0
					while cnt < max do
						local nq = step(q)
						if nq == nil or nq == q then break end
						cnt += 1; ps[cnt] = nq; q = nq
					end
					if cnt < min then return nil end
					if lazy then
						for c = min, cnt do local r = kk(if c == 0 then p else ps[c]); if r then return r end end
					else
						for c = cnt, min, -1 do local r = kk(if c == 0 then p else ps[c]); if r then return r end end
					end
					return nil
				end
			end
			local body = comp(node.body)
			return function(p, kk)
				local function try(q, cnt)
					if lazy then
						if cnt >= min then local r = kk(q); if r then return r end end
						if cnt < max then
							return body(q, function(e) if e == q and cnt >= min then return nil end return try(e, cnt + 1) end)
						end
						return nil
					end
					if cnt < max then
						local r = body(q, function(e) if e == q and cnt >= min then return nil end return try(e, cnt + 1) end)
						if r then return r end
					end
					if cnt >= min then return kk(q) end
					return nil
				end
				return try(p, 0)
			end
		end
		local step = stepOf(node)
		return function(p, kk) local q = step(p); if q == nil then return nil end return kk(q) end
	end
	return comp(root)
end

-- literal prefix (for fast scanning) and anchoring
local function analyze(root, flags)
	local first = root
	if first.k == "seq" then first = first.list[1] end
	if first == nil then return false, nil end
	if first.k == "bol" and not sfind(flags, "m", 1, true) then return true, nil end
	if sfind(flags, "i", 1, true) then return false, nil end
	if first.k == "char" then return false, utf8.char(first.c) end
	return false, nil
end

local cache = {}
local function program(src, flags)
	local key = flags .. "/" .. src
	local prog = cache[key]
	if prog then return prog end
	local root, ngroups, names = parse(src, flags)
	-- resolve named back-references
	local function fix(n)
		if type(n) ~= "table" then return end
		if n.k == "bref" and n.name then n.resolved = names[n.name] or 0 end
		if n.body then fix(n.body) end
		if n.list then for _, x in n.list do fix(x) end end
	end
	fix(root)
	local anchored, prefix = analyze(root, flags)
	prog = { m = compile(root, flags), ngroups = ngroups, names = names, anchored = anchored, prefix = prefix }
	cache[key] = prog
	return prog
end

---------------------------------------------------------------- RegExp objects
local RegExp = CLASS("RegExp")
G.RegExp = RegExp
local RP = RegExp.prototype
local function finish(e) return e end
local function makeRe(C, src, flags)
	if type(src) == "table" and rawget(src, "_prog") then
		if flags == nil then flags = src.flags end
		src = src.source
	end
	src = if src == nil then "(?:)" else S(src)
	flags = if flags == nil then "" else S(flags)
	local re = setmetatable({}, (C or RegExp).__imt)
	rawset(re, "_prog", program(src, flags))
	rawset(re, "source", src)
	rawset(re, "flags", flags)
	rawset(re, "global", sfind(flags, "g", 1, true) ~= nil)
	rawset(re, "ignoreCase", sfind(flags, "i", 1, true) ~= nil)
	rawset(re, "multiline", sfind(flags, "m", 1, true) ~= nil)
	rawset(re, "sticky", sfind(flags, "y", 1, true) ~= nil)
	rawset(re, "unicode", sfind(flags, "u", 1, true) ~= nil)
	rawset(re, "lastIndex", 0)
	return re
end
RegExp.__new = makeRe
R.callable(RegExp, function(C, _, src, flags) return makeRe(C, src, flags) end)
function R.RE(src, flags) return makeRe(RegExp, src, flags) end
R.isRegExp = function(x) return type(x) == "table" and rawget(x, "_prog") ~= nil end

-- Raw match from byte position `from`: returns start, end (exclusive) byte positions and the capture table.
local function rawExec(prog, s, from, sticky)
	SUB, LEN = s, #s
	local m, anchored, prefix = prog.m, prog.anchored, prog.prefix
	local p = from
	while p <= LEN + 1 do
		if anchored and p > 1 then return nil end
		if prefix and not sticky then
			local f = sfind(s, prefix, p, true)
			if f == nil then return nil end
			p = f
		end
		CAPS = {}
		local e = m(p, finish)
		if e then return p, e, CAPS end
		if sticky then return nil end
		local b = sbyte(s, p)
		p += if b and b >= 0xC0 then utf8len(b) else 1
	end
	return nil
end
R.rawExec = rawExec

local function buildResult(re, prog, s, st, e, caps)
	local out = { [0] = ssub(s, st, e - 1) }
	for g = 1, prog.ngroups do
		local a, b = caps[g * 2 - 1], caps[g * 2]
		out[g] = if a then ssub(s, a, b - 1) else nil
	end
	local arr = A(out, prog.ngroups + 1)
	rawset(arr, "index", u16at(s, st))
	rawset(arr, "input", s)
	if next(prog.names) then
		local groups = R.O()
		local list = {}
		for name, idx in prog.names do list[#list + 1] = { name, idx } end
		table.sort(list, function(x, y) return x[2] < y[2] end)
		for _, ni in list do groups[ni[1]] = out[ni[2]] end
		rawset(arr, "groups", groups)
	end
	return arr
end

function RP.exec(re, s)
	s = S(s)
	local prog = rawget(re, "_prog")
	local global, sticky = rawget(re, "global"), rawget(re, "sticky")
	local from = 1
	if global or sticky then
		local li = toInt(re.lastIndex)
		if li > slen(s) then re.lastIndex = 0; return nil end
		from = bpos(s, li)
	end
	local st, e, caps = rawExec(prog, s, from, sticky)
	if st == nil then
		if global or sticky then re.lastIndex = 0 end
		return nil
	end
	if global or sticky then re.lastIndex = u16at(s, e) end
	return buildResult(re, prog, s, st, e, caps)
end
function RP.test(re, s) return RP.exec(re, s) ~= nil end
function RP.toString(re) return "/" .. re.source .. "/" .. re.flags end

---------------------------------------------------------------- string methods that take patterns
local SM = R.SM
local function expand(repl, s, st, e, caps, ngroups, names)
	if not sfind(repl, "$", 1, true) then return repl end
	local out = {}
	local i, n = 1, #repl
	while i <= n do
		local c = ssub(repl, i, i)
		if c == "$" and i < n then
			local d = ssub(repl, i + 1, i + 1)
			if d == "$" then out[#out + 1] = "$"; i += 2
			elseif d == "&" then out[#out + 1] = ssub(s, st, e - 1); i += 2
			elseif d == "`" then out[#out + 1] = ssub(s, 1, st - 1); i += 2
			elseif d == "'" then out[#out + 1] = ssub(s, e); i += 2
			elseif d == "<" and names then
				local close = sfind(repl, ">", i + 2, true)
				if close then
					local idx = names[ssub(repl, i + 2, close - 1)]
					if idx and caps[idx * 2 - 1] then out[#out + 1] = ssub(s, caps[idx * 2 - 1], caps[idx * 2] - 1) end
					i = close + 1
				else out[#out + 1] = "$<"; i += 2 end
			elseif sfind(d, "%d") then
				local two = tonumber(ssub(repl, i + 1, i + 2))
				local g, used
				if two and ssub(repl, i + 2, i + 2):match("%d") and two >= 1 and two <= ngroups then g, used = two, 3
				else g, used = tonumber(d), 2 end
				if g >= 1 and g <= ngroups then
					local a = caps[g * 2 - 1]
					if a then out[#out + 1] = ssub(s, a, caps[g * 2] - 1) end
					i += used
				else out[#out + 1] = "$" .. d; i += 2 end
			else out[#out + 1] = "$"; i += 1 end
		else
			local nx = sfind(repl, "$", i + 1, true) or (n + 1)
			out[#out + 1] = ssub(repl, i, nx - 1)
			i = nx
		end
	end
	return tconcat(out)
end
local function callReplacer(fn, s, st, e, caps, ngroups, names)
	local args = { ssub(s, st, e - 1) }
	for g = 1, ngroups do
		local a = caps[g * 2 - 1]
		args[g + 1] = if a then ssub(s, a, caps[g * 2] - 1) else nil
	end
	args[ngroups + 2] = u16at(s, st)
	args[ngroups + 3] = s
	local count = ngroups + 3
	if names and next(names) then
		local groups = R.O()
		for name, idx in names do local a = caps[idx * 2 - 1]; if a then groups[name] = ssub(s, a, caps[idx * 2] - 1) end end
		args[ngroups + 4] = groups
		count += 1
	end
	return S(R.callf(fn, nil, table.unpack(args, 1, count)))
end
local function replaceRegex(s, re, repl, all)
	local prog = rawget(re, "_prog")
	local isFn = R.ISFN(repl)
	if not isFn then repl = S(repl) end
	local out = {}
	local pos = 1
	local from = 1
	local global = all or rawget(re, "global")
	if not global and rawget(re, "sticky") then from = bpos(s, toInt(re.lastIndex)) end
	while from <= #s + 1 do
		local st, e, caps = rawExec(prog, s, from, rawget(re, "sticky"))
		if st == nil then break end
		caps = table.clone(caps)
		out[#out + 1] = ssub(s, pos, st - 1)
		if isFn then out[#out + 1] = callReplacer(repl, s, st, e, caps, prog.ngroups, prog.names)
		else out[#out + 1] = expand(repl, s, st, e, caps, prog.ngroups, prog.names) end
		pos = e
		if not global then break end
		if e == st then
			local b = sbyte(s, e)
			if b == nil then from = e + 1; break end
			from = e + (if b >= 0xC0 then utf8len(b) else 1)
		else
			from = e
		end
	end
	if global then re.lastIndex = 0 end
	out[#out + 1] = ssub(s, pos)
	return tconcat(out)
end
function SM.replace(s, pat, repl)
	if R.isRegExp(pat) then return replaceRegex(s, pat, repl, false) end
	pat = S(pat)
	local st, e = sfind(s, pat, 1, true)
	if st == nil then return s end
	local r
	if R.ISFN(repl) then r = S(R.callf(repl, nil, pat, u16at(s, st), s))
	else r = expand(S(repl), s, st, e + 1, {}, 0, nil) end
	return ssub(s, 1, st - 1) .. r .. ssub(s, e + 1)
end
function SM.replaceAll(s, pat, repl)
	if R.isRegExp(pat) then
		if not rawget(pat, "global") then error(R.typeError("replaceAll must be called with a global RegExp"), 0) end
		return replaceRegex(s, pat, repl, true)
	end
	pat = S(pat)
	local isFn = R.ISFN(repl)
	if not isFn then repl = S(repl) end
	if pat == "" then
		local chars = SM.split(s, "")
		local out = {}
		for i = 0, chars.length - 1 do
			out[#out + 1] = if isFn then S(R.callf(repl, nil, "", i, s)) else repl
			out[#out + 1] = chars[i]
		end
		out[#out + 1] = if isFn then S(R.callf(repl, nil, "", chars.length, s)) else repl
		return tconcat(out)
	end
	local out, pos = {}, 1
	while true do
		local st, e = sfind(s, pat, pos, true)
		if st == nil then break end
		out[#out + 1] = ssub(s, pos, st - 1)
		out[#out + 1] = if isFn then S(R.callf(repl, nil, pat, u16at(s, st), s)) else expand(repl, s, st, e + 1, {}, 0, nil)
		pos = e + 1
	end
	out[#out + 1] = ssub(s, pos)
	return tconcat(out)
end
local function toRe(x) if R.isRegExp(x) then return x end return makeRe(RegExp, if x == nil then "(?:)" else x, "") end
function SM.match(s, re)
	re = toRe(re)
	if not rawget(re, "global") then return RP.exec(re, s) end
	local prog = rawget(re, "_prog")
	local out, n = {}, 0
	local from = 1
	while from <= #s + 1 do
		local st, e = rawExec(prog, s, from, false)
		if st == nil then break end
		out[n] = ssub(s, st, e - 1); n += 1
		if e == st then local b = sbyte(s, e); from = e + (if b and b >= 0xC0 then utf8len(b) else 1) else from = e end
	end
	re.lastIndex = 0
	if n == 0 then return nil end
	return A(out, n)
end
function SM.matchAll(s, re)
	re = toRe(re)
	if not rawget(re, "global") then error(R.typeError("matchAll must be called with a global RegExp"), 0) end
	local prog = rawget(re, "_prog")
	local results, n = {}, 0
	local from = 1
	while from <= #s + 1 do
		local st, e, caps = rawExec(prog, s, from, false)
		if st == nil then break end
		results[n] = buildResult(re, prog, s, st, e, table.clone(caps)); n += 1
		if e == st then local b = sbyte(s, e); from = e + (if b and b >= 0xC0 then utf8len(b) else 1) else from = e end
	end
	return R.ArrayProto.values(A(results, n))
end
function SM.search(s, re)
	re = toRe(re)
	local st = rawExec(rawget(re, "_prog"), s, 1, false)
	if st == nil then return -1 end
	return u16at(s, st)
end
function R.regexSplit(s, re, lim)
	local prog = rawget(re, "_prog")
	local out, n = {}, 0
	if #s == 0 then
		if rawExec(prog, s, 1, true) then return A({}, 0) end
		out[0] = s; return A(out, 1)
	end
	local p, q = 1, 1
	while q <= #s do
		local st, e, caps = rawExec(prog, s, q, true)
		if st == nil or e == p or (e == st and e > #s) then
			local b = sbyte(s, q)
			q += if b and b >= 0xC0 then utf8len(b) else 1
		else
			out[n] = ssub(s, p, st - 1); n += 1
			if n >= lim then return A(out, n) end
			for g = 1, prog.ngroups do
				local a = caps[g * 2 - 1]
				out[n] = if a then ssub(s, a, caps[g * 2] - 1) else nil
				n += 1
				if n >= lim then return A(out, n) end
			end
			p = e
			q = if e == st then e + 1 else e
		end
	end
	out[n] = ssub(s, p); n += 1
	return A(out, n)
end
end

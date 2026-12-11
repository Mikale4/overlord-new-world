-- Browser APIs the game relies on beyond the language itself:
--   crypto.getRandomValues, crypto.randomUUID and crypto.subtle (SHA-256 digest, PBKDF2-SHA-256 deriveBits), which the
--     web build's accounts use;
--   CompressionStream and DecompressionStream ("gzip", "deflate", "deflate-raw"), with the parts of Blob, ReadableStream
--     and Response the save code needs to pack a save into text and back (js/game/saveio.js): new Blob(parts),
--     blob.stream(), blob.text(), blob.arrayBuffer(), stream.pipeThrough(transform), new Response(stream or blob or
--     string) and its arrayBuffer(), text() and json(). A stream here is read whole when a Response consumes it.
return function(R)
local G = R.G
local band, bor, bxor, bnot, rrotate, rshift = bit32.band, bit32.bor, bit32.bxor, bit32.bnot, bit32.rrotate, bit32.rshift
local NEW, O, S, CLASS = R.NEW, R.O, R.S, R.CLASS

local K = {
	0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
	0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
	0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
	0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
	0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
	0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
	0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
	0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
}
local W = table.create(64, 0)
-- one block whose 16 words are already in W[1..16], into state h[1..8]
local function compressW(h)
	for i = 17, 64 do
		local w15, w2 = W[i - 15], W[i - 2]
		local s0 = bxor(rrotate(w15, 7), rrotate(w15, 18), rshift(w15, 3))
		local s1 = bxor(rrotate(w2, 17), rrotate(w2, 19), rshift(w2, 10))
		W[i] = band(W[i - 16] + s0 + W[i - 7] + s1, 0xffffffff)
	end
	local a, b, c, d, e, f, g, hh = h[1], h[2], h[3], h[4], h[5], h[6], h[7], h[8]
	for i = 1, 64 do
		local S1 = bxor(rrotate(e, 6), rrotate(e, 11), rrotate(e, 25))
		local ch = bxor(band(e, f), band(bnot(e), g))
		local t1 = hh + S1 + ch + K[i] + W[i]
		local S0 = bxor(rrotate(a, 2), rrotate(a, 13), rrotate(a, 22))
		local maj = bxor(band(a, b), band(a, c), band(b, c))
		local t2 = S0 + maj
		hh, g, f, e, d, c, b, a = g, f, e, band(d + t1, 0xffffffff), c, b, a, band(t1 + t2, 0xffffffff)
	end
	h[1] = band(h[1] + a, 0xffffffff); h[2] = band(h[2] + b, 0xffffffff); h[3] = band(h[3] + c, 0xffffffff); h[4] = band(h[4] + d, 0xffffffff)
	h[5] = band(h[5] + e, 0xffffffff); h[6] = band(h[6] + f, 0xffffffff); h[7] = band(h[7] + g, 0xffffffff); h[8] = band(h[8] + hh, 0xffffffff)
end
-- one 64-byte block of `s` at byte offset `off` (1-based)
local function compress(h, s, off)
	for i = 1, 16 do
		local a, b, c, d = string.byte(s, off + (i - 1) * 4, off + (i - 1) * 4 + 3)
		W[i] = ((a * 256 + b) * 256 + c) * 256 + d
	end
	compressW(h)
end
-- HMAC-SHA-256 of a 32-byte message given as 8 words, from precomputed inner/outer states; result into out[1..8]
local function hmac32(hi, ho, words, out)
	local h = table.clone(hi)
	for i = 1, 8 do W[i] = words[i] end
	W[9] = 0x80000000; for i = 10, 15 do W[i] = 0 end; W[16] = (64 + 32) * 8
	compressW(h)
	local g = table.clone(ho)
	for i = 1, 8 do W[i] = h[i] end
	W[9] = 0x80000000; for i = 10, 15 do W[i] = 0 end; W[16] = (64 + 32) * 8
	compressW(g)
	for i = 1, 8 do out[i] = g[i] end
end
local H0 = { 0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19 }
local function stateBytes(h) return string.pack(">I4I4I4I4I4I4I4I4", h[1], h[2], h[3], h[4], h[5], h[6], h[7], h[8]) end
-- SHA-256 of `msg`, continuing from state `h` after `prefixLen` bytes were already absorbed
local function sha256(msg, h, prefixLen)
	h = table.clone(h or H0)
	local total = #msg + (prefixLen or 0)
	local padded = msg .. "\128" .. string.rep("\0", (55 - total) % 64) .. string.pack(">I4I4", math.floor(total * 8 / 4294967296), (total * 8) % 4294967296)
	for off = 1, #padded, 64 do compress(h, padded, off) end
	return stateBytes(h)
end
R.sha256 = function(msg) return sha256(msg) end
local function hmacKeyStates(key)
	if #key > 64 then key = sha256(key) end
	key ..= string.rep("\0", 64 - #key)
	local ipad, opad = {}, {}
	for i = 1, 64 do local b = string.byte(key, i); ipad[i] = string.char(bxor(b, 0x36)); opad[i] = string.char(bxor(b, 0x5c)) end
	local hi, ho = table.clone(H0), table.clone(H0)
	compress(hi, table.concat(ipad), 1); compress(ho, table.concat(opad), 1)
	return hi, ho
end
local function pbkdf2(pw, salt, iterations, bytes)
	local hi, ho = hmacKeyStates(pw)
	local out = {}
	local block = 1
	while #table.concat(out) < bytes do
		local u = sha256(sha256(salt .. string.pack(">I4", block), hi, 64), ho, 64)
		local acc = { string.unpack(">I4I4I4I4I4I4I4I4", u) }
		acc[9] = nil
		local w = table.clone(acc)
		for _ = 2, iterations do
			hmac32(hi, ho, w, w)
			for j = 1, 8 do acc[j] = bxor(acc[j], w[j]) end
		end
		out[#out + 1] = stateBytes(acc)
		block += 1
	end
	return string.sub(table.concat(out), 1, bytes)
end
R.pbkdf2 = pbkdf2

local function bytesOf(x)
	if type(x) == "string" then return x end
	if R.isTA(x) then R.taView(x) end
	if type(x) == "table" and rawget(x, "_b") then
		if R.isTA(x) then
			local n = x.byteLength
			local b = buffer.create(n)
			buffer.copy(b, 0, rawget(x, "_b"), rawget(x, "_o"), n)
			return buffer.tostring(b)
		end
		return buffer.tostring(rawget(x, "_b"))
	end
	local parts = {}
	for i = 0, x.length - 1 do parts[i + 1] = string.char(x[i]) end
	return table.concat(parts)
end
local function arrayBufferOf(s)
	local ab = NEW(G.ArrayBuffer, #s)
	buffer.writestring(rawget(ab, "_b"), 0, s)
	return ab
end
local function resolved(v) local p = R.newPromise(); R.resolveP(p, v); return p end
local function rejected(e) local p = R.newPromise(); R.rejectP(p, e); return p end

local crypto = O()
crypto.getRandomValues = function(_, t)
	local co = rawget(getmetatable(t), "__ta").coerce
	for i = 0, t.length - 1 do t[i] = co(math.floor(math.random() * 4294967296)) end
	return t
end
crypto.randomUUID = function()
	local b = {}
	for i = 1, 16 do b[i] = math.random(0, 255) end
	b[7] = bor(band(b[7], 0x0f), 0x40); b[9] = bor(band(b[9], 0x3f), 0x80)
	local hex = string.format(string.rep("%02x", 16), table.unpack(b))
	return string.sub(hex, 1, 8) .. "-" .. string.sub(hex, 9, 12) .. "-" .. string.sub(hex, 13, 16) .. "-" .. string.sub(hex, 17, 20) .. "-" .. string.sub(hex, 21)
end
local subtle = O()
subtle.digest = function(_, algo, data)
	local name = if type(algo) == "table" then algo.name else algo
	if S(name) ~= "SHA-256" then return rejected(NEW(G.Error, "Unsupported digest " .. S(name))) end
	return resolved(arrayBufferOf(sha256(bytesOf(data))))
end
subtle.importKey = function(_, format, keyData, algo)
	local key = O()
	key.type = "secret"; key.algorithm = algo
	rawset(key, "_raw", bytesOf(keyData))
	return resolved(key)
end
subtle.deriveBits = function(_, params, key, bits)
	if S(params.name) ~= "PBKDF2" then return rejected(NEW(G.Error, "Unsupported deriveBits " .. S(params.name))) end
	local hash = if type(params.hash) == "table" then params.hash.name else params.hash
	if S(hash) ~= "SHA-256" then return rejected(NEW(G.Error, "Unsupported PBKDF2 hash " .. S(hash))) end
	return resolved(arrayBufferOf(pbkdf2(rawget(key, "_raw"), bytesOf(params.salt), params.iterations, bits / 8)))
end
crypto.subtle = subtle
G.crypto = crypto

---------------------------------------------------------------- deflate, inflate, gzip and zlib (RFC 1951, 1952, 1950)
local lshift, readu8, writeu8 = bit32.lshift, buffer.readu8, buffer.writeu8
-- Long work must let Roblox breathe (Boot.breathe yields when it may); the test runner has no such hook.
local function breathe() local b = R.platform and R.platform.breathe; if b then b() end end
-- Translated loops call R.BR every few hundred turns; it returns how many turns until the next call. The
-- platform's slice() may pause long work there for a frame (in Roblox: only work started with leave to, see Boot.heavy).
local slice = R.platform and R.platform.slice
function R.BR()
	if slice then slice() end
	return 256
end
local function corrupt(what) error(NEW(G.TypeError, "The compressed data is damaged: " .. what), 0) end

local LBASE = { 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258 }
local LEXT = { 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0 }
local DBASE = { 1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577 }
local DEXT = { 0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13 }
local CLORDER = { 16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15 }

local CRC = table.create(256, 0)
for i = 0, 255 do
	local c = i
	for _ = 1, 8 do c = if band(c, 1) ~= 0 then bxor(0xEDB88320, rshift(c, 1)) else rshift(c, 1) end
	CRC[i + 1] = c
end
local function crc32(b, from, to)
	local c = 0xFFFFFFFF
	for i = from, to - 1 do c = bxor(CRC[band(bxor(c, readu8(b, i)), 0xFF) + 1], rshift(c, 8)) end
	return bxor(c, 0xFFFFFFFF)
end
local function adler32(b, from, to)
	local a, d = 1, 0
	local i = from
	while i < to do
		local stop = math.min(i + 3800, to) -- sums stay below 2^53 between reductions
		for j = i, stop - 1 do a += readu8(b, j); d += a end
		a %= 65521; d %= 65521
		i = stop
	end
	return d * 65536 + a
end
local function rev(code, len)
	local r = 0
	for _ = 1, len do r = bor(lshift(r, 1), band(code, 1)); code = rshift(code, 1) end
	return r
end
-- canonical codes for code lengths lens[0..n-1]: returns codes already bit-reversed for LSB-first writing
local function canonical(lens, n)
	local count = table.create(16, 0)
	for s = 0, n - 1 do local l = lens[s]; if l > 0 then count[l] += 1 end end
	local nextCode, code = {}, 0
	for bits = 1, 15 do code = lshift(code + (count[bits - 1] or 0), 1); nextCode[bits] = code end
	local codes = {}
	for s = 0, n - 1 do
		local l = lens[s]
		if l > 0 then
			local c = nextCode[l]
			if c >= lshift(1, l) then corrupt("a code table is over-full") end
			nextCode[l] = c + 1
			codes[s] = rev(c, l)
		end
	end
	return codes
end

-- inflate: a lookup table of 2^maxLen entries for each code, entry = symbol * 16 + length (0: no such code)
local function decodeTable(lens, n)
	local maxLen = 0
	for s = 0, n - 1 do if lens[s] > maxLen then maxLen = lens[s] end end
	if maxLen == 0 then return {}, 0 end
	local codes = canonical(lens, n)
	local size = lshift(1, maxLen)
	local tbl = table.create(size, 0)
	for s = 0, n - 1 do
		local l = lens[s]
		if l > 0 then
			local e = s * 16 + l
			for i = codes[s], size - 1, lshift(1, l) do tbl[i + 1] = e end
		end
	end
	return tbl, maxLen
end
local FIXED_L, FIXED_LMAX, FIXED_D, FIXED_DMAX
do
	local l = {}
	for s = 0, 287 do l[s] = if s < 144 then 8 elseif s < 256 then 9 elseif s < 280 then 7 else 8 end
	FIXED_L, FIXED_LMAX = decodeTable(l, 288)
	local d = {}
	for s = 0, 29 do d[s] = 5 end
	FIXED_D, FIXED_DMAX = decodeTable(d, 30)
end

-- inflates the raw deflate data in src from byte `pos` up to `n`; returns the bytes and where the data ended
local function inflate(src, pos, n)
	local cap = math.max(1024, (n - pos) * 4)
	local out, olen = buffer.create(cap), 0
	local bitbuf, bitcnt = 0, 0
	local function grow(k)
		if olen + k <= cap then return end
		while cap < olen + k do cap *= 2 end
		local nb = buffer.create(cap)
		buffer.copy(nb, 0, out, 0, olen)
		out = nb
	end
	local function bits(k)
		while bitcnt < k do
			if pos >= n then corrupt("it ends too soon") end
			bitbuf = bor(bitbuf, lshift(readu8(src, pos), bitcnt)); pos += 1; bitcnt += 8
		end
		local v = band(bitbuf, lshift(1, k) - 1)
		bitbuf = rshift(bitbuf, k); bitcnt -= k
		return v
	end
	local function sym(tbl, maxLen)
		while bitcnt < maxLen and pos < n do bitbuf = bor(bitbuf, lshift(readu8(src, pos), bitcnt)); pos += 1; bitcnt += 8 end
		local e = tbl[band(bitbuf, lshift(1, maxLen) - 1) + 1]
		local l = band(e, 15)
		if e == 0 then corrupt("a code that means nothing") end
		if l > bitcnt then corrupt("it ends too soon") end
		bitbuf = rshift(bitbuf, l); bitcnt -= l
		return rshift(e, 4)
	end
	local blocks = 0
	repeat
		local final = bits(1)
		local kind = bits(2)
		if kind == 0 then
			bits(bitcnt % 8)
			local len, nlen = bits(16), bits(16)
			if bxor(len, nlen) ~= 0xFFFF then corrupt("a stored block's length") end
			pos -= bitcnt // 8; bitbuf, bitcnt = 0, 0
			if pos + len > n then corrupt("it ends too soon") end
			grow(len)
			buffer.copy(out, olen, src, pos, len)
			olen += len; pos += len
		elseif kind == 3 then
			corrupt("an unknown block type")
		else
			local lt, lmax, dt, dmax
			if kind == 1 then
				lt, lmax, dt, dmax = FIXED_L, FIXED_LMAX, FIXED_D, FIXED_DMAX
			else
				local hlit, hdist, hclen = bits(5) + 257, bits(5) + 1, bits(4) + 4
				local cl = {}
				for i = 0, 18 do cl[i] = 0 end
				for i = 1, hclen do cl[CLORDER[i]] = bits(3) end
				local ct, cmax = decodeTable(cl, 19)
				if cmax == 0 then corrupt("an empty code table") end
				local lens, i = {}, 0
				while i < hlit + hdist do
					local s = sym(ct, cmax)
					if s < 16 then lens[i] = s; i += 1
					else
						local rep, v
						if s == 16 then
							if i == 0 then corrupt("a repeat with nothing before it") end
							rep, v = 3 + bits(2), lens[i - 1]
						elseif s == 17 then rep, v = 3 + bits(3), 0
						else rep, v = 11 + bits(7), 0 end
						if i + rep > hlit + hdist then corrupt("too many code lengths") end
						for _ = 1, rep do lens[i] = v; i += 1 end
					end
				end
				if lens[256] == 0 then corrupt("no end-of-block code") end
				local ll, dl = {}, {}
				for k = 0, hlit - 1 do ll[k] = lens[k] end
				for k = 0, hdist - 1 do dl[k] = lens[hlit + k] end
				lt, lmax = decodeTable(ll, hlit)
				dt, dmax = decodeTable(dl, hdist)
			end
			while true do
				local s = sym(lt, lmax)
				if s < 256 then
					if olen >= cap then grow(1) end
					writeu8(out, olen, s); olen += 1
				elseif s == 256 then
					break
				else
					s -= 257
					if s >= 29 then corrupt("a length code out of range") end
					local len = LBASE[s + 1] + bits(LEXT[s + 1])
					if dmax == 0 then corrupt("a distance with no distance codes") end
					local d = sym(dt, dmax)
					if d >= 30 then corrupt("a distance code out of range") end
					local dist = DBASE[d + 1] + bits(DEXT[d + 1])
					if dist > olen then corrupt("a distance before the start") end
					grow(len)
					local from = olen - dist
					if dist >= len then
						buffer.copy(out, olen, out, from, len)
					else
						for k = 0, len - 1 do writeu8(out, olen + k, readu8(out, from + k)) end
					end
					olen += len
				end
			end
		end
		blocks += 1
		if blocks % 8 == 0 then breathe() end
	until final == 1
	pos -= bitcnt // 8 -- whole bytes read ahead belong to what follows
	local res = buffer.create(olen)
	buffer.copy(res, 0, out, 0, olen)
	return res, pos
end

-- deflate: LZ77 over a 32 KB window with hash chains and one-step lazy matching, then dynamic Huffman blocks
local WSIZE, WMASK, HBITS = 32768, 32767, 15
local LCODE, DCODE = {}, {}
for c = 0, 28 do
	for l = LBASE[c + 1], (if c < 28 then LBASE[c + 2] - 1 else 258) do LCODE[l] = c end
end
LCODE[258] = 28
for c = 0, 29 do
	for d = DBASE[c + 1], (if c < 29 then DBASE[c + 2] - 1 else 32768) do DCODE[d] = c end
end
-- code lengths for frequencies freq[0..n-1], none longer than `limit`
local function huffLengths(freq, n, limit)
	local f = table.clone(freq)
	while true do
		local lens = {}
		for s = 0, n - 1 do lens[s] = 0 end
		local leaves = {}
		for s = 0, n - 1 do if f[s] > 0 then leaves[#leaves + 1] = s end end
		if #leaves == 0 then return lens end
		if #leaves == 1 then lens[leaves[1]] = 1; return lens end
		table.sort(leaves, function(a, b) return f[a] < f[b] or (f[a] == f[b] and a < b) end)
		-- two queues: the sorted leaves, and the merged nodes (which come out already sorted)
		local weight, parent = {}, {}
		for i, s in leaves do weight[i] = f[s] end
		local nl, li, ni, nextNode = #leaves, 1, nil, #leaves + 1
		local nodesStart = nextNode
		ni = nodesStart
		local function take()
			if li <= nl and (ni >= nextNode or weight[li] <= weight[ni]) then li += 1; return li - 1 end
			ni += 1; return ni - 1
		end
		for _ = 1, nl - 1 do
			local a, b = take(), take()
			weight[nextNode] = weight[a] + weight[b]
			parent[a], parent[b] = nextNode, nextNode
			nextNode += 1
		end
		local root = nextNode - 1
		local depth = { [root] = 0 }
		for k = root - 1, nodesStart, -1 do depth[k] = depth[parent[k]] + 1 end
		local maxLen = 0
		for i, s in leaves do
			local d = depth[parent[i]] + 1
			lens[s] = d
			if d > maxLen then maxLen = d end
		end
		if maxLen <= limit then return lens end
		for s = 0, n - 1 do if f[s] > 0 then f[s] = (f[s] + 1) // 2 end end
	end
end

local function deflate(src, n)
	local cap = math.max(1024, n // 2)
	local out, olen = buffer.create(cap), 0
	local bitbuf, bitcnt = 0, 0
	local function put(v, k)
		bitbuf = bor(bitbuf, lshift(v, bitcnt)); bitcnt += k
		while bitcnt >= 8 do
			if olen >= cap then
				cap *= 2
				local nb = buffer.create(cap); buffer.copy(nb, 0, out, 0, olen); out = nb
			end
			writeu8(out, olen, band(bitbuf, 255)); olen += 1
			bitbuf = rshift(bitbuf, 8); bitcnt -= 8
		end
	end
	-- tokens of the current block: lit[i] is a literal byte or 256 + length; dist[i] is 0 for a literal
	local lit, dist, ntok = {}, {}, 0
	local function flush(final)
		local lf, df = {}, {}
		for s = 0, 285 do lf[s] = 0 end
		for s = 0, 29 do df[s] = 0 end
		for i = 1, ntok do
			local v = lit[i]
			if v < 256 then lf[v] += 1 else lf[257 + LCODE[v - 256]] += 1; df[DCODE[dist[i]]] += 1 end
		end
		lf[256] = 1
		-- keep both codes complete: a code needs at least two symbols
		local used = 0
		for s = 0, 29 do if df[s] > 0 then used += 1 end end
		if used < 2 then df[0] = math.max(df[0], 1); df[1] = math.max(df[1], 1) end
		used = 0
		for s = 0, 285 do if lf[s] > 0 then used += 1 end end
		if used < 2 then lf[0] = math.max(lf[0], 1) end
		local ll, dl = huffLengths(lf, 286, 15), huffLengths(df, 30, 15)
		local lc, dc = canonical(ll, 286), canonical(dl, 30)
		local hlit, hdist = 286, 30
		while hlit > 257 and ll[hlit - 1] == 0 do hlit -= 1 end
		while hdist > 1 and dl[hdist - 1] == 0 do hdist -= 1 end
		-- the code lengths, run-length coded
		local seq = {}
		for s = 0, hlit - 1 do seq[#seq + 1] = ll[s] end
		for s = 0, hdist - 1 do seq[#seq + 1] = dl[s] end
		local rle, rlx = {}, {}
		local i = 1
		while i <= #seq do
			local v, run = seq[i], 1
			while i + run <= #seq and seq[i + run] == v do run += 1 end
			if v == 0 and run >= 3 then
				local r = math.min(run, 138)
				if r >= 11 then rle[#rle + 1] = 18; rlx[#rle] = r - 11 else rle[#rle + 1] = 17; rlx[#rle] = r - 3 end
				i += r
			elseif v ~= 0 and run >= 4 then
				rle[#rle + 1] = v; i += 1
				local r = math.min(run - 1, 6)
				rle[#rle + 1] = 16; rlx[#rle] = r - 3
				i += r
			else
				rle[#rle + 1] = v; i += 1
			end
		end
		local cf = {}
		for s = 0, 18 do cf[s] = 0 end
		for _, s in rle do cf[s] += 1 end
		local cll = huffLengths(cf, 19, 7)
		local used2 = 0
		for s = 0, 18 do if cll[s] > 0 then used2 += 1 end end
		if used2 < 2 then for s = 0, 18 do if cll[s] == 0 then cll[s] = 1; break end end end -- a lone code gets a partner
		local cc = canonical(cll, 19)
		local hclen = 19
		while hclen > 4 and cll[CLORDER[hclen]] == 0 do hclen -= 1 end
		put(if final then 1 else 0, 1); put(2, 2)
		put(hlit - 257, 5); put(hdist - 1, 5); put(hclen - 4, 4)
		for k = 1, hclen do put(cll[CLORDER[k]], 3) end
		for k, s in rle do
			put(cc[s], cll[s])
			if s == 16 then put(rlx[k], 2) elseif s == 17 then put(rlx[k], 3) elseif s == 18 then put(rlx[k], 7) end
		end
		for k = 1, ntok do
			local v = lit[k]
			if v < 256 then
				put(lc[v], ll[v])
			else
				local len = v - 256
				local c = LCODE[len]
				put(lc[257 + c], ll[257 + c])
				if LEXT[c + 1] > 0 then put(len - LBASE[c + 1], LEXT[c + 1]) end
				local d = dist[k]
				local dcode = DCODE[d]
				put(dc[dcode], dl[dcode])
				if DEXT[dcode + 1] > 0 then put(d - DBASE[dcode + 1], DEXT[dcode + 1]) end
			end
		end
		put(lc[256], ll[256])
		ntok = 0
		breathe()
	end
	local head = buffer.create(lshift(1, HBITS) * 4)
	buffer.fill(head, 0, 255)
	local prev = buffer.create(WSIZE * 4)
	buffer.fill(prev, 0, 255)
	local readi32, writei32 = buffer.readi32, buffer.writei32
	local HMASK = lshift(1, HBITS) - 1
	local function hashAt(p) return band(bxor(lshift(readu8(src, p), 10), lshift(readu8(src, p + 1), 5), readu8(src, p + 2)), HMASK) end
	local function insert(p)
		local h = hashAt(p) * 4
		writei32(prev, band(p, WMASK) * 4, readi32(head, h))
		writei32(head, h, p)
	end
	-- the longest earlier match for position p, searching at most `chain` links
	local function longest(p, chain)
		local bestLen, bestDist = 0, 0
		local maxl = math.min(258, n - p)
		if maxl < 3 then return 0, 0 end
		local cand = readi32(head, hashAt(p) * 4)
		while cand >= 0 and p - cand <= WSIZE and chain > 0 do
			if readu8(src, cand + bestLen) == readu8(src, p + bestLen) and readu8(src, cand) == readu8(src, p) then
				local l = 1
				while l < maxl and readu8(src, cand + l) == readu8(src, p + l) do l += 1 end
				if l > bestLen then
					bestLen, bestDist = l, p - cand
					if l >= maxl then break end
				end
			end
			local nxt = readi32(prev, band(cand, WMASK) * 4)
			if nxt >= cand then break end -- the ring slot was reused by a newer position
			cand = nxt
			chain -= 1
		end
		if bestLen < 3 then return 0, 0 end
		return bestLen, bestDist
	end
	local p = 0
	local CHAIN = 96
	while p < n do
		local len, d = longest(p, CHAIN)
		if len >= 3 and len < 32 and p + 1 < n then
			-- lazy matching: if the next byte starts a longer match, send this one as a literal
			if p + 3 <= n then insert(p) end
			local len2, d2 = longest(p + 1, CHAIN // 2)
			if len2 > len then
				ntok += 1; lit[ntok] = readu8(src, p); dist[ntok] = 0
				p += 1
				len, d = len2, d2
			else
				-- p is already in the hash chains
				ntok += 1; lit[ntok] = 256 + len; dist[ntok] = d
				for q = p + 1, p + len - 1 do if q + 3 <= n then insert(q) end end
				p += len
				if ntok >= 32768 then flush(false) end
				continue
			end
		end
		if len >= 3 then
			ntok += 1; lit[ntok] = 256 + len; dist[ntok] = d
			for q = p, p + len - 1 do if q + 3 <= n then insert(q) end end
			p += len
		else
			ntok += 1; lit[ntok] = readu8(src, p); dist[ntok] = 0
			if p + 3 <= n then insert(p) end
			p += 1
		end
		if ntok >= 32768 then flush(false) end
	end
	flush(true)
	if bitcnt > 0 then put(0, 8 - bitcnt) end
	local res = buffer.create(olen)
	buffer.copy(res, 0, out, 0, olen)
	return res
end

local function cat(...)
	local parts = { ... }
	local size = 0
	for _, b in parts do size += buffer.len(b) end
	local res, at = buffer.create(size), 0
	for _, b in parts do buffer.copy(res, at, b); at += buffer.len(b) end
	return res
end
local function u32le(v) local b = buffer.create(4); buffer.writeu32(b, 0, v); return b end
local CODECS = {}
CODECS["deflate-raw"] = {
	pack = function(b) return deflate(b, buffer.len(b)) end,
	unpack = function(b)
		local res, at = inflate(b, 0, buffer.len(b))
		if at ~= buffer.len(b) then corrupt("there is more after the end") end
		return res
	end,
}
CODECS.deflate = {
	pack = function(b)
		local n = buffer.len(b)
		local trailer = buffer.create(4)
		buffer.writeu32(trailer, 0, adler32(b, 0, n))
		local hdr = buffer.fromstring("\x78\x9c")
		-- the checksum is big-endian
		local be = buffer.create(4)
		for i = 0, 3 do writeu8(be, i, readu8(trailer, 3 - i)) end
		return cat(hdr, deflate(b, n), be)
	end,
	unpack = function(b)
		local n = buffer.len(b)
		if n < 6 then corrupt("it ends too soon") end
		local cmf, flg = readu8(b, 0), readu8(b, 1)
		if band(cmf, 15) ~= 8 or (cmf * 256 + flg) % 31 ~= 0 or band(flg, 0x20) ~= 0 then corrupt("not zlib data") end
		local res, at = inflate(b, 2, n)
		if at + 4 > n then corrupt("it ends too soon") end
		local want = ((readu8(b, at) * 256 + readu8(b, at + 1)) * 256 + readu8(b, at + 2)) * 256 + readu8(b, at + 3)
		if want ~= adler32(res, 0, buffer.len(res)) then corrupt("the checksum does not match") end
		if at + 4 ~= n then corrupt("there is more after the end") end
		return res
	end,
}
CODECS.gzip = {
	pack = function(b)
		local n = buffer.len(b)
		local hdr = buffer.fromstring("\x1f\x8b\x08\x00\x00\x00\x00\x00\x00\xff")
		return cat(hdr, deflate(b, n), u32le(crc32(b, 0, n)), u32le(n % 4294967296))
	end,
	unpack = function(b)
		local n = buffer.len(b)
		if n < 18 then corrupt("it ends too soon") end
		if readu8(b, 0) ~= 0x1f or readu8(b, 1) ~= 0x8b or readu8(b, 2) ~= 8 then corrupt("not gzip data") end
		local flg = readu8(b, 3)
		local at = 10
		if band(flg, 4) ~= 0 then at += 2 + readu8(b, at) + readu8(b, at + 1) * 256 end
		if band(flg, 8) ~= 0 then while at < n and readu8(b, at) ~= 0 do at += 1 end; at += 1 end
		if band(flg, 16) ~= 0 then while at < n and readu8(b, at) ~= 0 do at += 1 end; at += 1 end
		if band(flg, 2) ~= 0 then at += 2 end
		if at >= n then corrupt("it ends too soon") end
		local res, stop = inflate(b, at, n)
		if stop + 8 > n then corrupt("it ends too soon") end
		if buffer.readu32(b, stop) ~= crc32(res, 0, buffer.len(res)) then corrupt("the checksum does not match") end
		if buffer.readu32(b, stop + 4) ~= buffer.len(res) % 4294967296 then corrupt("the length does not match") end
		if stop + 8 ~= n then corrupt("there is more after the end") end
		return res
	end,
}
R.compress = function(format, b) return CODECS[format].pack(b) end
R.decompress = function(format, b) return CODECS[format].unpack(b) end

---------------------------------------------------------------- Blob, ReadableStream, Response, (De)CompressionStream
-- the bytes of a Blob part or a body: strings are UTF-8, typed arrays and ArrayBuffers their bytes, Blobs their contents
local Blob = CLASS("Blob")
G.Blob = Blob
local ReadableStream = CLASS("ReadableStream")
G.ReadableStream = ReadableStream
local function bufOf(x)
	if type(x) == "table" and getmetatable(x) == Blob.__imt then return rawget(x, "_b") end
	return buffer.fromstring(bytesOf(x))
end
local function newBlob(b, mime)
	local blob = setmetatable({}, Blob.__imt)
	rawset(blob, "_b", b)
	rawset(blob, "size", buffer.len(b))
	rawset(blob, "type", mime or "")
	return blob
end
Blob.__new = function(_, parts, opts)
	local list = {}
	if parts ~= nil then for _, p in R.ITER(parts) do list[#list + 1] = bufOf(p) end end
	return newBlob(cat(table.unpack(list)), if opts ~= nil and opts.type ~= nil then string.lower(S(opts.type)) else "")
end
local function abOf(b)
	local ab = NEW(G.ArrayBuffer, buffer.len(b))
	buffer.copy(rawget(ab, "_b"), 0, b)
	return ab
end
Blob.prototype.text = function(blob) return resolved(buffer.tostring(rawget(blob, "_b"))) end
Blob.prototype.arrayBuffer = function(blob) return resolved(abOf(rawget(blob, "_b"))) end
Blob.prototype.slice = function(blob, s, e, mime)
	local b = rawget(blob, "_b")
	local n = buffer.len(b)
	local function at(i, d) i = if i == nil then d else math.floor(R.NUM(i)); if i < 0 then i = math.max(0, n + i) end; return math.min(i, n) end
	local from, to = at(s, 0), at(e, n)
	local out = buffer.create(math.max(0, to - from))
	if to > from then buffer.copy(out, 0, b, from, to - from) end
	return newBlob(out, if mime ~= nil then S(mime) else "")
end
-- A stream holds a function that makes all of its bytes when read; a transform's work runs then.
local function newStream(pull)
	local st = setmetatable({}, ReadableStream.__imt)
	rawset(st, "_pull", pull)
	rawset(st, "locked", false)
	return st
end
Blob.prototype.stream = function(blob)
	local b = rawget(blob, "_b")
	return newStream(function() return b end)
end
ReadableStream.prototype.pipeThrough = function(st, transform)
	if rawget(st, "locked") then error(NEW(G.TypeError, "The stream is locked"), 0) end
	rawset(st, "locked", true)
	local work = rawget(transform, "_work")
	if work == nil then error(NEW(G.TypeError, "pipeThrough needs a CompressionStream or DecompressionStream"), 0) end
	local pull = rawget(st, "_pull")
	return newStream(function() return work(pull()) end)
end
local function codecStream(name, kind)
	local C = CLASS(name)
	G[name] = C
	C.__new = function(_, format)
		local codec = CODECS[S(format)]
		if codec == nil then error(NEW(G.TypeError, "Unsupported compression format: '" .. S(format) .. "'"), 0) end
		local t = setmetatable({}, C.__imt)
		rawset(t, "_work", codec[kind])
		return t
	end
end
codecStream("CompressionStream", "pack")
codecStream("DecompressionStream", "unpack")

local Response = CLASS("Response")
G.Response = Response
Response.__new = function(_, body, init)
	local r = setmetatable({}, Response.__imt)
	local pull
	if body == nil then pull = function() return buffer.create(0) end
	elseif type(body) == "table" and getmetatable(body) == ReadableStream.__imt then
		if rawget(body, "locked") then error(NEW(G.TypeError, "The stream is locked"), 0) end
		rawset(body, "locked", true)
		pull = rawget(body, "_pull")
	else
		local b = bufOf(body)
		pull = function() return b end
	end
	rawset(r, "_pull", pull)
	rawset(r, "bodyUsed", false)
	rawset(r, "status", if init ~= nil and init.status ~= nil then init.status else 200)
	rawset(r, "ok", r.status >= 200 and r.status < 300)
	return r
end
local function consume(r, finish)
	if rawget(r, "bodyUsed") then return rejected(NEW(G.TypeError, "Body has already been consumed.")) end
	rawset(r, "bodyUsed", true)
	local ok, res = pcall(function() return finish(rawget(r, "_pull")()) end)
	if ok then return resolved(res) end
	return rejected(R.CATCH(res))
end
Response.prototype.arrayBuffer = function(r) return consume(r, abOf) end
Response.prototype.text = function(r) return consume(r, buffer.tostring) end
Response.prototype.json = function(r) return consume(r, function(b) return G.JSON.parse(nil, buffer.tostring(b)) end) end
Response.prototype.blob = function(r) return consume(r, function(b) return newBlob(b, "") end) end
end

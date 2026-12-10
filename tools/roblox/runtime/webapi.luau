-- Browser APIs the web build relies on that the Roblox build does not use (accounts' password hashing, random ids):
-- crypto.getRandomValues, crypto.randomUUID and crypto.subtle (SHA-256 digest, PBKDF2-SHA-256 deriveBits).
return function(R)
local G = R.G
local band, bor, bxor, bnot, rrotate, rshift = bit32.band, bit32.bor, bit32.bxor, bit32.bnot, bit32.rrotate, bit32.rshift
local NEW, O, S = R.NEW, R.O, R.S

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
	for i = 0, t.length - 1 do t[i] = math.floor(math.random() * 4294967296) end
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
end

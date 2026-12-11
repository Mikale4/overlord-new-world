-- Rules of Coin Rush, the loading-screen game (tools/roblox/roblox/CoinRush.luau).
-- Run with the rest (node tools/roblox/run_tests.mjs coinrush), or alone from the repo root:
--   tools/roblox/bin/luaurun tools/roblox/test/coinrush.test.luau .
local root = (...) or "."
local CoinRush = __loadfile(root .. "/tools/roblox/roblox/CoinRush.luau")()
local failures, count = 0, 0
local function test(name, fn)
	count += 1
	local ok, err = pcall(fn)
	if ok then print("ok - " .. name) else failures += 1; print("FAIL - " .. name .. ": " .. tostring(err)) end
end
local function eq(a, b, what)
	if a ~= b then error(string.format("%s: expected %s, got %s", what or "value", tostring(b), tostring(a)), 2) end
end
-- drop one thing of a kind straight onto (or past) the purse
local function drop(g, kind, x)
	local k = CoinRush.KINDS[kind]
	g.nextId += 1
	table.insert(g.things, { id = g.nextId, kind = kind, r = k.r, x = x or g.x, y = CoinRush.PURSE_Y - 0.05, vy = 1, vx = 0, spin = 0, turn = 0 })
	g.spawnIn = 99 -- nothing else falls
end

test("money is written as the game writes it", function()
	eq(CoinRush.coins(0), "0c")
	eq(CoinRush.coins(7), "7c")
	eq(CoinRush.coins(10), "1s")
	eq(CoinRush.coins(125), "1g 2s 5c")
	eq(CoinRush.coins(10000), "1p")
	eq(CoinRush.coins(1234567), "123p 45g 6s 7c")
end)

test("nothing moves before the start", function()
	local g = CoinRush.new(5)
	eq(g.state, "ready")
	eq(#g:step(0.5, { move = 1 }), 0)
	eq(g.x, 0.5, "purse")
	g:start()
	eq(g.state, "playing")
end)

test("catching coins scores their worth, and every fifth catch in a row raises the multiplier", function()
	local g = CoinRush.new(1)
	g:start()
	for i = 1, 4 do drop(g, "copper"); g:step(0.05, {}) end
	eq(g.score, 4, "four copper")
	eq(g.mult, 1, "multiplier after four")
	drop(g, "silver"); local ev = g:step(0.05, {})
	eq(ev[1].what, "catch")
	eq(ev[1].points, 20, "fifth catch at x2")
	eq(g.mult, 2, "multiplier after five")
	drop(g, "gold"); g:step(0.05, {})
	eq(g.score, 4 + 20 + 200, "gold at x2")
end)

test("a dropped coin resets the multiplier", function()
	local g = CoinRush.new(1)
	g:start()
	for _ = 1, 6 do drop(g, "copper"); g:step(0.05, {}) end
	eq(g.mult, 2)
	drop(g, "copper", 0.05)
	g.x = 0.9
	g.things[#g.things].y = 1.1
	local ev = g:step(0.05, {})
	eq(ev[1].what, "miss")
	eq(g.mult, 1)
	eq(g.combo, 0)
end)

test("a knife costs a heart, then the purse is safe for a moment", function()
	local g = CoinRush.new(1)
	g:start()
	drop(g, "knife"); local ev = g:step(0.05, {})
	eq(ev[1].what, "hit")
	eq(g.hearts, CoinRush.HEARTS - 1)
	drop(g, "knife"); g:step(0.05, {})
	eq(g.hearts, CoinRush.HEARTS - 1, "second knife inside the safe moment")
	for _ = 1, 25 do g:step(0.05, {}) end
	drop(g, "knife"); g:step(0.05, {})
	eq(g.hearts, CoinRush.HEARTS - 2, "a knife after the safe moment")
end)

test("a draught heals up to the most hearts; the charm draws coins in", function()
	local g = CoinRush.new(1)
	g:start()
	for _ = 1, 4 do drop(g, "draught"); g:step(0.05, {}) end
	eq(g.hearts, CoinRush.MAX_HEARTS)
	drop(g, "charm"); g:step(0.05, {})
	eq(g.charm > 5.9, true, "charm time")
	-- a coin far to the side is pulled to the purse while the charm lasts
	drop(g, "copper", 0.05)
	local c = g.things[#g.things]
	c.y = 0.3; c.vy = 0.4
	local before = g.score
	for _ = 1, 30 do g:step(0.05, {}) end
	eq(g.score, before + 1, "charmed coin caught")
end)

test("losing every heart ends the run and keeps the best score", function()
	local g = CoinRush.new(1)
	g:start()
	drop(g, "gold"); g:step(0.05, {})
	local over
	for _ = 1, CoinRush.HEARTS do
		drop(g, "knife")
		for _, e in g:step(0.05, {}) do if e.what == "over" then over = e end end
		g.hurt = 0
	end
	eq(g.state, "over")
	eq(#g.things, 0, "the field is cleared")
	eq(over and over.score, 100, "final score")
	eq(over.record, true)
	eq(g.best, 100)
	g:start()
	eq(g.score, 0)
	eq(g.hearts, CoinRush.HEARTS)
	eq(g.best, 100, "best kept over a new run")
end)

test("the purse stays in the field, by keys and by pointer", function()
	local g = CoinRush.new(1)
	g:start()
	for _ = 1, 60 do g:step(0.05, { move = -1 }) end
	eq(g.x, CoinRush.PURSE_W / 2, "left edge")
	for _ = 1, 60 do g:step(0.05, { aim = 2 }) end
	eq(math.abs(g.x - (1 - CoinRush.PURSE_W / 2)) < 1e-6, true, "right edge by pointer")
end)

test("a played run stays fair: things fall, it gets faster, knives never outnumber coins", function()
	local g = CoinRush.new(42)
	g:start()
	local kinds, t = {}, 0
	local seen = {}
	while g.state == "playing" and t < 600 do
		for _, o in g.things do
			if not seen[o.id] then seen[o.id] = true; kinds[o.kind] = (kinds[o.kind] or 0) + 1 end
		end
		g:step(1 / 60, { move = 0 })
		t += 1 / 60
	end
	local coins = (kinds.copper or 0) + (kinds.silver or 0) + (kinds.gold or 0)
	eq(coins > 0 and (kinds.knife or 0) > 0, true, "coins and knives both fall")
	eq((kinds.knife or 0) < coins, true, "fewer knives than coins")
	local gap0, speed0 = CoinRush.new(1):pace()
	g.t = 100
	local gap1, speed1 = g:pace()
	eq(gap1 < gap0 and speed1 > speed0, true, "faster later")
	-- a purse that never moves loses in the end
	eq(g.state, "over", "standing still ends the run")
end)

test("the same seed plays the same run", function()
	local function run(seed)
		local g = CoinRush.new(seed)
		g:start()
		local trace = {}
		for i = 1, 600 do
			for _, e in g:step(1 / 30, { move = math.sin(i / 20) }) do table.insert(trace, e.what) end
		end
		return table.concat(trace, ","), g.score
	end
	local a, sa = run(9)
	local b, sb = run(9)
	eq(a, b, "events")
	eq(sa, sb, "score")
end)

print(string.format("# pass %d fail %d", count - failures, failures))
if failures > 0 then __exit(1) end

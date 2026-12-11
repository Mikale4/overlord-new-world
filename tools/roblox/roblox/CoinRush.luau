-- Coin Rush, the little game on the loading screen (its rules only; tools/roblox/roblox/Loading.luau draws it and
-- reads the controls). Coins fall from above: catch them in your purse. They count as the game's money does (a silver
-- is 10 copper, a gold 100: js/core/math.js fmtCoins), and
-- every fifth catch in a row raises the multiplier (up to x5); letting a coin drop resets it. Thrown knives cost a
-- heart (three to start); a healing draught gives one back, a lucky charm draws coins to the purse for a while.
-- It speeds up as it goes. Everything is in a field 1 wide and 1 tall, y downward.
local CoinRush = {}
CoinRush.__index = CoinRush

CoinRush.KINDS = {
	copper = { r = 0.026, points = 1, coin = true },
	silver = { r = 0.026, points = 10, coin = true },
	gold = { r = 0.03, points = 100, coin = true },
	knife = { r = 0.022 },
	draught = { r = 0.028 },
	charm = { r = 0.028 },
}
CoinRush.PURSE_Y = 0.9 -- the purse's centre
CoinRush.PURSE_W = 0.15
CoinRush.PURSE_H = 0.06
CoinRush.HEARTS = 3
CoinRush.MAX_HEARTS = 5
CoinRush.CHARM_TIME = 6

-- a small random number source of its own, so a run can be replayed from its seed
local function rng(seed)
	local s = seed % 2147483646 + 1
	return function()
		s = s * 16807 % 2147483647
		return (s - 1) / 2147483646
	end
end

function CoinRush.new(seed)
	local g = setmetatable({}, CoinRush)
	g.seed = seed or 1
	g.best = 0
	g:reset()
	g.state = "ready" -- ready (waiting to start), playing, over
	return g
end

function CoinRush:reset()
	self.rand = rng(self.seed)
	self.seed += 1
	self.t = 0
	self.score = 0
	self.hearts = CoinRush.HEARTS
	self.combo = 0
	self.mult = 1
	self.caught = 0
	self.x = 0.5
	self.vx = 0
	self.things = {}
	self.nextId = 0
	self.spawnIn = 0.6
	self.charm = 0
	self.hurt = 0 -- seconds left of the purse's flash after a knife
end

function CoinRush:start()
	self:reset()
	self.state = "playing"
end

-- how hard it is t seconds in: spawn gap, fall speed, share of knives
function CoinRush:pace()
	local t = self.t
	return math.max(0.26, 0.85 - t * 0.012), 0.32 + math.min(t, 120) * 0.0065, math.min(0.34, 0.14 + t * 0.003)
end

function CoinRush:spawn()
	local _, speed, knives = self:pace()
	local r = self.rand()
	local kind
	if r < knives then kind = "knife"
	elseif r < knives + 0.025 and self.hearts < CoinRush.MAX_HEARTS then kind = "draught"
	elseif r < knives + 0.045 and self.charm <= 0 then kind = "charm"
	else
		local c = self.rand()
		kind = if c < 0.08 then "gold" elseif c < 0.35 then "silver" else "copper"
	end
	self.nextId += 1
	local k = CoinRush.KINDS[kind]
	table.insert(self.things, {
		id = self.nextId, kind = kind, r = k.r,
		x = k.r + self.rand() * (1 - 2 * k.r), y = -k.r,
		vy = speed * (0.85 + self.rand() * 0.35) * (if kind == "knife" then 1.15 else 1),
		vx = if kind == "knife" then (self.rand() - 0.5) * 0.12 else 0,
		spin = (self.rand() - 0.5) * 8, turn = self.rand() * 360,
	})
end

-- One step. input = { move = -1..1 (keys or stick), aim = x 0..1 or nil (pointer or finger) }.
-- Returns what happened: a list of { what = "catch" | "miss" | "hit" | "heal" | "charm" | "over", ... }.
function CoinRush:step(dt, input)
	local events = {}
	if self.state ~= "playing" then return events end
	dt = math.min(dt, 0.1)
	self.t += dt
	if self.hurt > 0 then self.hurt = math.max(0, self.hurt - dt) end
	if self.charm > 0 then self.charm = math.max(0, self.charm - dt) end
	-- the purse: follows the pointer quickly, or the keys at a steady pace
	local half = CoinRush.PURSE_W / 2
	if input and input.aim then
		local want = math.clamp(input.aim, half, 1 - half)
		local nx = self.x + (want - self.x) * math.min(1, dt * 18)
		self.vx = (nx - self.x) / math.max(dt, 1e-3)
		self.x = nx
	else
		local move = input and input.move or 0
		self.vx = move * 0.95
		self.x = math.clamp(self.x + self.vx * dt, half, 1 - half)
	end
	-- new things
	self.spawnIn -= dt
	while self.spawnIn <= 0 do
		local gap = self:pace()
		self.spawnIn += gap * (0.7 + self.rand() * 0.6)
		self:spawn()
	end
	-- falling, and what reaches the purse
	local top, bottom = CoinRush.PURSE_Y - CoinRush.PURSE_H / 2, CoinRush.PURSE_Y + CoinRush.PURSE_H / 2
	local keep = {}
	for _, o in self.things do
		local k = CoinRush.KINDS[o.kind]
		if self.charm > 0 and k.coin and o.y > 0.25 then
			-- the charm pulls coins toward the purse
			o.x += (self.x - o.x) * math.min(1, dt * 3.5)
		end
		o.x = math.clamp(o.x + o.vx * dt, o.r, 1 - o.r)
		o.y += o.vy * dt
		o.turn += o.spin * dt * 60
		local inside = o.y + o.r >= top and o.y - o.r <= bottom and math.abs(o.x - self.x) <= half + o.r * 0.6
		if inside then
			if k.coin then
				self.combo += 1
				self.caught += 1
				self.mult = math.min(5, 1 + self.combo // 5)
				local gain = k.points * self.mult
				self.score += gain
				table.insert(events, { what = "catch", kind = o.kind, points = gain, x = o.x, mult = self.mult })
			elseif o.kind == "knife" then
				if self.hurt <= 0 then
					self.hearts -= 1
					self.combo = 0
					self.mult = 1
					self.hurt = 1
					table.insert(events, { what = "hit", x = o.x })
				end
			elseif o.kind == "draught" then
				self.hearts = math.min(CoinRush.MAX_HEARTS, self.hearts + 1)
				table.insert(events, { what = "heal", x = o.x })
			elseif o.kind == "charm" then
				self.charm = CoinRush.CHARM_TIME
				table.insert(events, { what = "charm", x = o.x })
			end
		elseif o.y - o.r > 1 then
			if k.coin then
				if self.combo > 0 then table.insert(events, { what = "miss", x = o.x }) end
				self.combo = 0
				self.mult = 1
			end
		else
			table.insert(keep, o)
		end
	end
	self.things = keep
	if self.hearts <= 0 then
		self.state = "over"
		self.things = {} -- the field clears for the card
		local record = self.score > self.best
		if record then self.best = self.score end
		table.insert(events, { what = "over", score = self.score, best = self.best, record = record })
	end
	return events
end

-- copper as the game writes money: 1g 2s 5c (and platinum past 100 gold)
function CoinRush.coins(copper)
	copper = math.max(0, math.floor(copper + 0.5))
	local p, g, s, c = copper // 10000, copper % 10000 // 100, copper % 100 // 10, copper % 10
	local parts = {}
	if p > 0 then table.insert(parts, p .. "p") end
	if g > 0 then table.insert(parts, g .. "g") end
	if s > 0 then table.insert(parts, s .. "s") end
	if c > 0 or #parts == 0 then table.insert(parts, c .. "c") end
	return table.concat(parts, " ")
end

return CoinRush

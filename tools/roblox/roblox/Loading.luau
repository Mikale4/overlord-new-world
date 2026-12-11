-- The loading screen (ReplicatedFirst.Loading): shown at once by ReplicatedFirst.LoadingScreen, while the game starts
-- and builds the world behind it. It has a bar with what is being done, and Coin Rush (./CoinRush.luau) to play
-- meanwhile. The player's script reports progress and says when the world is ready:
--   Loading.progress(0.4, "Building the world")   -- a fraction 0..1 and what is happening
--   Loading.ready()                                -- the world is ready: the screen leaves (at once if no one is
--                                                     playing, else when the player chooses to go in)
--   Loading.onLeave(fn)                            -- fn runs when the screen has gone
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")

local CoinRush = require(script:WaitForChild("CoinRush"))

local Loading = {}
local shown = false
local state = { fraction = 0, text = "Downloading the game", ready = false, gone = false, left = false, leaveFns = {} }
local view -- the screen's parts, once shown

-- the web build's colours (css/game.css)
local C = {
	bg = Color3.fromRGB(11, 10, 14), panel = Color3.fromRGB(22, 18, 24), line = Color3.fromRGB(74, 61, 44),
	gold = Color3.fromRGB(216, 180, 106), gold2 = Color3.fromRGB(240, 216, 152), text = Color3.fromRGB(236, 228, 212),
	muted = Color3.fromRGB(164, 154, 136), red = Color3.fromRGB(208, 80, 58), green = Color3.fromRGB(122, 192, 112),
	sky0 = Color3.fromRGB(16, 14, 34), sky1 = Color3.fromRGB(58, 38, 62),
}
local COIN = {
	copper = { Color3.fromRGB(196, 116, 62), Color3.fromRGB(120, 62, 30) },
	silver = { Color3.fromRGB(214, 220, 228), Color3.fromRGB(120, 128, 140) },
	gold = { Color3.fromRGB(246, 204, 84), Color3.fromRGB(160, 112, 24) },
}
-- fonts by name, falling back if a name is not one Roblox has
local function font(...)
	for _, name in { ... } do
		local ok, f = pcall(function() return Enum.Font[name] end)
		if ok and f then return f end
	end
	return Enum.Font.SourceSans
end
local DISPLAY = font("Fondamento", "Garamond", "SourceSansBold")
local SERIF = font("Merriweather", "Garamond", "SourceSans")
local UI = font("GothamMedium", "SourceSansSemibold", "SourceSans")
local UIBOLD = font("GothamBold", "SourceSansBold", "SourceSans")

local TIPS = {
	"Money runs copper, silver, gold and platinum: ten copper make a silver, ten silver a gold, a hundred gold a platinum.",
	"Felling a tree with an axe brings the whole tree down; it grows back in an hour.",
	"A pickaxe quarries stone from the hills.",
	"Wanted posters in town name dangerous monsters and felons, and what they are worth.",
	"Forcing a chest open can smash it and what is inside.",
	"Smiths melt down weapons you no longer want, and make better ones.",
	"Nearby fights draw in other monsters.",
	"Horses are for sale, and the coach runs between the towns of the borderlands.",
	"Every big city has an arena, and you can wager on any match.",
}

local function new(class, props, parent)
	local o = Instance.new(class)
	for k, v in props do o[k] = v end
	if parent then o.Parent = parent end
	return o
end
local function corner(parent, r) return new("UICorner", { CornerRadius = r or UDim.new(1, 0) }, parent) end
local function stroke(parent, color, thick) return new("UIStroke", { Color = color, Thickness = thick or 1, ApplyStrokeMode = Enum.ApplyStrokeMode.Border }, parent) end
local function label(props, parent)
	local base = { BackgroundTransparency = 1, TextColor3 = C.text, Font = UI, TextSize = 16, Text = "" }
	for k, v in props do base[k] = v end
	return new("TextLabel", base, parent)
end

------------------------------------------------------------------------------------------------- the falling things
-- each thing is a Frame sized by the field's width (SizeConstraint RelativeXX), so circles stay round
local function thingFrame(kind, r, field)
	local f = new("Frame", {
		Size = UDim2.fromScale(2 * r, 2 * r), SizeConstraint = Enum.SizeConstraint.RelativeXX, AnchorPoint = Vector2.new(0.5, 0.5),
		BackgroundTransparency = 1, ZIndex = 3,
	}, field)
	if COIN[kind] then
		local face, rim = COIN[kind][1], COIN[kind][2]
		local disc = new("Frame", { Size = UDim2.fromScale(1, 1), BackgroundColor3 = face, ZIndex = 3 }, f)
		corner(disc)
		stroke(disc, rim, 2)
		local inner = new("Frame", { Size = UDim2.fromScale(0.56, 0.56), Position = UDim2.fromScale(0.5, 0.5), AnchorPoint = Vector2.new(0.5, 0.5),
			BackgroundTransparency = 1, ZIndex = 4 }, disc)
		corner(inner)
		stroke(inner, rim, 1).Transparency = 0.35
		local shine = new("Frame", { Size = UDim2.fromScale(0.22, 0.22), Position = UDim2.fromScale(0.3, 0.28), AnchorPoint = Vector2.new(0.5, 0.5),
			BackgroundColor3 = Color3.new(1, 1, 1), BackgroundTransparency = 0.35, ZIndex = 5 }, disc)
		corner(shine)
	elseif kind == "knife" then
		local blade = new("Frame", { Size = UDim2.fromScale(0.34, 1.6), Position = UDim2.fromScale(0.5, 0.75), AnchorPoint = Vector2.new(0.5, 1),
			BackgroundColor3 = Color3.fromRGB(206, 212, 222), BorderSizePixel = 0, ZIndex = 3 }, f)
		corner(blade, UDim.new(0.5, 0))
		new("Frame", { Size = UDim2.fromScale(1.1, 0.2), Position = UDim2.fromScale(0.5, 0.75), AnchorPoint = Vector2.new(0.5, 0.5),
			BackgroundColor3 = Color3.fromRGB(150, 120, 60), BorderSizePixel = 0, ZIndex = 4 }, f)
		new("Frame", { Size = UDim2.fromScale(0.3, 0.6), Position = UDim2.fromScale(0.5, 0.82), AnchorPoint = Vector2.new(0.5, 0),
			BackgroundColor3 = Color3.fromRGB(84, 52, 32), BorderSizePixel = 0, ZIndex = 4 }, f)
	elseif kind == "draught" then
		local flask = new("Frame", { Size = UDim2.fromScale(1, 1), Position = UDim2.fromScale(0.5, 0.58), AnchorPoint = Vector2.new(0.5, 0.5),
			BackgroundColor3 = Color3.fromRGB(210, 52, 70), ZIndex = 3 }, f)
		corner(flask)
		stroke(flask, Color3.fromRGB(255, 190, 200), 1.5)
		new("Frame", { Size = UDim2.fromScale(0.34, 0.42), Position = UDim2.fromScale(0.5, 0.02), AnchorPoint = Vector2.new(0.5, 0.5),
			BackgroundColor3 = Color3.fromRGB(200, 220, 230), BorderSizePixel = 0, ZIndex = 4 }, f)
	else -- the lucky charm: a green-gold diamond
		local gem = new("Frame", { Size = UDim2.fromScale(0.8, 0.8), Position = UDim2.fromScale(0.5, 0.5), AnchorPoint = Vector2.new(0.5, 0.5),
			Rotation = 45, BackgroundColor3 = Color3.fromRGB(92, 214, 150), ZIndex = 3 }, f)
		corner(gem, UDim.new(0.2, 0))
		stroke(gem, C.gold2, 2)
	end
	return f
end

------------------------------------------------------------------------------------------------------- the screen
local function build()
	local gui = new("ScreenGui", { Name = "OverlordLoading", IgnoreGuiInset = true, ResetOnSpawn = false, DisplayOrder = 100,
		ZIndexBehavior = Enum.ZIndexBehavior.Sibling })
	-- (a UIGradient multiplies the object's own colour, so frames with one are white underneath)
	local WHITE = Color3.new(1, 1, 1)
	local root = new("Frame", { Name = "Root", Size = UDim2.fromScale(1, 1), BackgroundColor3 = WHITE, BorderSizePixel = 0 }, gui)
	new("UIGradient", { Rotation = 90, Color = ColorSequence.new(Color3.fromRGB(30, 24, 40), C.bg) }, root)

	-- the title
	local head = new("Frame", { Size = UDim2.new(1, 0, 0.17, 0), BackgroundTransparency = 1 }, root)
	label({ Size = UDim2.fromScale(1, 0.62), Position = UDim2.fromScale(0, 0.12), Text = "OVERLORD", Font = DISPLAY, TextScaled = true,
		TextColor3 = C.gold2 }, head)
	new("UITextSizeConstraint", { MaxTextSize = 64 }, head:FindFirstChildOfClass("TextLabel"))
	local sub = label({ Size = UDim2.fromScale(1, 0.26), Position = UDim2.fromScale(0, 0.72), Text = "THE NEW WORLD", Font = SERIF, TextScaled = true,
		TextColor3 = C.gold }, head)
	new("UITextSizeConstraint", { MaxTextSize = 22 }, sub)

	-- the game's field: 5:4, as large as fits between the title and the bar
	local holder = new("Frame", { Name = "Holder", Size = UDim2.new(1, -24, 0.62, 0), Position = UDim2.fromScale(0.5, 0.18), AnchorPoint = Vector2.new(0.5, 0),
		BackgroundTransparency = 1 }, root)
	local field = new("TextButton", { Name = "CoinRush", Size = UDim2.fromScale(1, 1), Position = UDim2.fromScale(0.5, 0.5), AnchorPoint = Vector2.new(0.5, 0.5),
		Text = "", AutoButtonColor = false, BackgroundColor3 = WHITE, ClipsDescendants = true, BorderSizePixel = 0 }, holder)
	new("UIAspectRatioConstraint", { AspectRatio = 1.25 }, field)
	new("UIGradient", { Rotation = 90, Color = ColorSequence.new(C.sky0, C.sky1) }, field)
	corner(field, UDim.new(0, 10))
	stroke(field, C.line, 2)
	-- a few stars, and the town wall along the bottom
	local seed = 7
	for _ = 1, 26 do
		seed = seed * 16807 % 2147483647
		local x = seed % 1000 / 1000
		seed = seed * 16807 % 2147483647
		local y = seed % 1000 / 1000 * 0.6
		local s = new("Frame", { Size = UDim2.fromScale(0.005, 0.005), SizeConstraint = Enum.SizeConstraint.RelativeXX, Position = UDim2.fromScale(x, y),
			BackgroundColor3 = C.gold2, BackgroundTransparency = 0.3 + (seed % 5) / 10, BorderSizePixel = 0, ZIndex = 1 }, field)
		corner(s)
	end
	local wall = new("Frame", { Size = UDim2.fromScale(1, 0.07), Position = UDim2.fromScale(0, 0.93), BackgroundColor3 = Color3.fromRGB(20, 16, 26),
		BorderSizePixel = 0, ZIndex = 1 }, field)
	for i = 0, 15 do
		new("Frame", { Size = UDim2.fromScale(1 / 32, 0.5), Position = UDim2.fromScale(i / 16, -0.5), BackgroundColor3 = Color3.fromRGB(20, 16, 26),
			BorderSizePixel = 0, ZIndex = 1 }, wall)
	end

	-- the purse
	local purse = new("Frame", { Size = UDim2.fromScale(CoinRush.PURSE_W, CoinRush.PURSE_H * 1.5), AnchorPoint = Vector2.new(0.5, 0.5),
		Position = UDim2.fromScale(0.5, CoinRush.PURSE_Y), BackgroundColor3 = Color3.fromRGB(122, 78, 44), ZIndex = 5 }, field)
	corner(purse, UDim.new(0.45, 0))
	local purseRim = stroke(purse, C.gold, 2)
	new("Frame", { Size = UDim2.fromScale(1.08, 0.24), Position = UDim2.fromScale(0.5, 0.08), AnchorPoint = Vector2.new(0.5, 0.5),
		BackgroundColor3 = Color3.fromRGB(92, 56, 30), ZIndex = 6 }, purse)
	new("Frame", { Size = UDim2.fromScale(0.16, 0.3), Position = UDim2.fromScale(0.5, 0.55), AnchorPoint = Vector2.new(0.5, 0.5),
		BackgroundColor3 = C.gold, ZIndex = 6 }, purse)

	-- the score and hearts
	local score = label({ Name = "Score", Size = UDim2.fromScale(0.6, 0.07), Position = UDim2.fromScale(0.03, 0.025), TextXAlignment = Enum.TextXAlignment.Left,
		Font = UIBOLD, TextScaled = true, TextColor3 = C.gold2, ZIndex = 8, Text = "" }, field)
	local mult = label({ Size = UDim2.fromScale(0.3, 0.055), Position = UDim2.fromScale(0.03, 0.1), TextXAlignment = Enum.TextXAlignment.Left,
		Font = UIBOLD, TextScaled = true, TextColor3 = C.green, ZIndex = 8, Text = "" }, field)
	local hearts = label({ Size = UDim2.fromScale(0.35, 0.07), Position = UDim2.fromScale(0.97, 0.025), AnchorPoint = Vector2.new(1, 0),
		TextXAlignment = Enum.TextXAlignment.Right, Font = UIBOLD, TextScaled = true, TextColor3 = C.red, ZIndex = 8, Text = "" }, field)
	local charmBar = new("Frame", { Size = UDim2.fromScale(0, 0.012), Position = UDim2.fromScale(0.5, 0.115), AnchorPoint = Vector2.new(0.5, 0),
		BackgroundColor3 = Color3.fromRGB(92, 214, 150), BorderSizePixel = 0, ZIndex = 8, Visible = false }, field)

	-- the card over the field when no run is going
	local card = new("Frame", { Name = "Card", Size = UDim2.fromScale(0.78, 0.6), Position = UDim2.fromScale(0.5, 0.45), AnchorPoint = Vector2.new(0.5, 0.5),
		BackgroundColor3 = C.panel, BackgroundTransparency = 0.08, ZIndex = 10 }, field)
	corner(card, UDim.new(0, 10))
	stroke(card, C.line, 1.5)
	new("UIPadding", { PaddingLeft = UDim.new(0.05, 0), PaddingRight = UDim.new(0.05, 0), PaddingTop = UDim.new(0.05, 0), PaddingBottom = UDim.new(0.05, 0) }, card)
	local cardTitle = label({ Name = "Title", Size = UDim2.fromScale(1, 0.24), Text = "COIN RUSH", Font = DISPLAY, TextScaled = true, TextColor3 = C.gold2, ZIndex = 11 }, card)
	local cardText = label({ Size = UDim2.fromScale(1, 0.48), Position = UDim2.fromScale(0, 0.26), TextWrapped = true, TextScaled = true,
		Font = SERIF, TextColor3 = C.text, ZIndex = 11,
		Text = "Catch the coins in your purse while the world is built. Every fifth catch in a row raises your multiplier. Dodge the knives; a red draught heals, a green charm draws coins to you." }, card)
	new("UITextSizeConstraint", { MaxTextSize = 20 }, cardText)
	local cardHint = label({ Size = UDim2.fromScale(1, 0.16), Position = UDim2.fromScale(0, 0.82), TextScaled = true, Font = UIBOLD,
		TextColor3 = C.gold, ZIndex = 11, Text = "" }, card)
	new("UITextSizeConstraint", { MaxTextSize = 18 }, cardHint)

	-- the bar along the bottom
	local foot = new("Frame", { Name = "Foot", Size = UDim2.new(1, -40, 0.16, 0), Position = UDim2.new(0.5, 0, 0.82, 0), AnchorPoint = Vector2.new(0.5, 0),
		BackgroundTransparency = 1 }, root)
	local status = label({ Name = "Status", Size = UDim2.fromScale(0.75, 0.24), TextXAlignment = Enum.TextXAlignment.Left, TextScaled = true, Font = SERIF,
		TextColor3 = C.text, Text = state.text }, foot)
	new("UITextSizeConstraint", { MaxTextSize = 20 }, status)
	local percent = label({ Size = UDim2.fromScale(0.25, 0.24), Position = UDim2.fromScale(1, 0), AnchorPoint = Vector2.new(1, 0),
		TextXAlignment = Enum.TextXAlignment.Right, TextScaled = true, Font = UIBOLD, TextColor3 = C.gold }, foot)
	new("UITextSizeConstraint", { MaxTextSize = 20 }, percent)
	local bar = new("Frame", { Size = UDim2.new(1, 0, 0, 10), Position = UDim2.fromScale(0, 0.3), BackgroundColor3 = Color3.fromRGB(34, 28, 34),
		BorderSizePixel = 0 }, foot)
	corner(bar)
	stroke(bar, C.line, 1)
	local fill = new("Frame", { Size = UDim2.fromScale(0, 1), BackgroundColor3 = WHITE, BorderSizePixel = 0 }, bar)
	corner(fill)
	new("UIGradient", { Color = ColorSequence.new(Color3.fromRGB(160, 120, 50), C.gold2) }, fill)
	local tip = label({ Size = UDim2.fromScale(1, 0.22), Position = UDim2.fromScale(0, 0.52), TextScaled = true, TextWrapped = true, Font = SERIF,
		TextColor3 = C.muted, Text = "" }, foot)
	new("UITextSizeConstraint", { MaxTextSize = 17 }, tip)
	local enter = new("TextButton", { Name = "Enter", Size = UDim2.fromScale(0.3, 0.36), Position = UDim2.fromScale(0.5, 0.6), AnchorPoint = Vector2.new(0.5, 0),
		BackgroundColor3 = Color3.fromRGB(58, 44, 30), Text = "Enter the world", Font = UIBOLD, TextScaled = true, TextColor3 = C.gold2,
		AutoButtonColor = true, Visible = false }, foot)
	corner(enter, UDim.new(0, 8))
	stroke(enter, C.gold, 1.5)
	new("UIPadding", { PaddingTop = UDim.new(0.18, 0), PaddingBottom = UDim.new(0.18, 0) }, enter)

	return { gui = gui, root = root, field = field, purse = purse, purseRim = purseRim, score = score, mult = mult, hearts = hearts,
		charmBar = charmBar, card = card, cardTitle = cardTitle, cardText = cardText, cardHint = cardHint,
		status = status, percent = percent, fill = fill, tip = tip, enter = enter, frames = {} }
end

-- a word that floats up from where something was caught, and fades
local function float(text, x, colour)
	x = math.clamp(x, 0.1, 0.9) -- whole words, not cut off at the field's edge
	local l = label({ Size = UDim2.fromScale(0.2, 0.06), Position = UDim2.fromScale(x, CoinRush.PURSE_Y - 0.08), AnchorPoint = Vector2.new(0.5, 0.5),
		Text = text, Font = UIBOLD, TextScaled = true, TextColor3 = colour, ZIndex = 9 }, view.field)
	TweenService:Create(l, TweenInfo.new(0.7, Enum.EasingStyle.Quad, Enum.EasingDirection.Out),
		{ Position = UDim2.fromScale(x, CoinRush.PURSE_Y - 0.22), TextTransparency = 1 }):Play()
	task.delay(0.75, function() l:Destroy() end)
end

------------------------------------------------------------------------------------------------------ the controls
local keys = { left = false, right = false }
local aim = nil -- the pointer's x across the field (0..1), while the pointer steers
local stick = 0
local game_ = CoinRush.new(math.floor(os.clock() * 1000) % 100000 + 1)
local playedOnce = false

local function begin()
	if game_.state == "playing" then return end
	playedOnce = true
	for _, f in view.frames do f:Destroy() end
	table.clear(view.frames)
	game_:start()
end
local function leave()
	if state.gone or not state.ready then return end
	state.gone = true
	local out = TweenService:Create(view.root, TweenInfo.new(0.6, Enum.EasingStyle.Quad, Enum.EasingDirection.In), { Position = UDim2.fromScale(0, -1.05) })
	out:Play()
	out.Completed:Connect(function()
		view.gui:Destroy()
		state.left = true
		print("[Overlord] the loading screen has gone")
		for _, fn in state.leaveFns do task.spawn(fn) end
	end)
end
local function aimAt(x)
	local p, s = view.field.AbsolutePosition, view.field.AbsoluteSize
	if s.X <= 0 then return end
	aim = math.clamp((x - p.X) / s.X, 0, 1)
end

local function listen()
	UserInputService.InputBegan:Connect(function(input, processed)
		if state.gone then return end
		local k = input.KeyCode
		if input.UserInputType == Enum.UserInputType.Keyboard or input.UserInputType == Enum.UserInputType.Gamepad1 then
			if processed then return end
			if k == Enum.KeyCode.A or k == Enum.KeyCode.Left or k == Enum.KeyCode.DPadLeft then keys.left = true; aim = nil
			elseif k == Enum.KeyCode.D or k == Enum.KeyCode.Right or k == Enum.KeyCode.DPadRight then keys.right = true; aim = nil
			elseif k == Enum.KeyCode.Return or k == Enum.KeyCode.ButtonStart then
				if state.ready and game_.state ~= "playing" then leave() else begin() end
			elseif k == Enum.KeyCode.Space or k == Enum.KeyCode.ButtonA then begin() end
		elseif input.UserInputType == Enum.UserInputType.Touch then
			aimAt(input.Position.X)
		end
	end)
	UserInputService.InputEnded:Connect(function(input)
		local k = input.KeyCode
		if k == Enum.KeyCode.A or k == Enum.KeyCode.Left or k == Enum.KeyCode.DPadLeft then keys.left = false
		elseif k == Enum.KeyCode.D or k == Enum.KeyCode.Right or k == Enum.KeyCode.DPadRight then keys.right = false end
	end)
	UserInputService.InputChanged:Connect(function(input)
		if state.gone then return end
		local t = input.UserInputType
		if t == Enum.UserInputType.MouseMovement or t == Enum.UserInputType.Touch then
			aimAt(input.Position.X)
		elseif input.KeyCode == Enum.KeyCode.Thumbstick1 then
			stick = if math.abs(input.Position.X) > 0.2 then input.Position.X else 0
			if stick ~= 0 then aim = nil end
		end
	end)
	view.field.Activated:Connect(begin)
	view.enter.Activated:Connect(leave)
end

---------------------------------------------------------------------------------------------------- every frame
local tipAt, tipIndex = 0, math.random(1, #TIPS)
local function frame(dt)
	if state.gone then return end
	local move = (if keys.right then 1 else 0) - (if keys.left then 1 else 0) + stick
	local events = game_:step(dt, { move = math.clamp(move, -1, 1), aim = aim })
	for _, e in events do
		if e.what == "catch" then float("+" .. CoinRush.coins(e.points), e.x, COIN[e.kind][1])
		elseif e.what == "hit" then float("Ouch!", e.x, C.red)
		elseif e.what == "heal" then float("+1 heart", e.x, Color3.fromRGB(255, 140, 160))
		elseif e.what == "charm" then float("Lucky charm!", e.x, Color3.fromRGB(92, 214, 150))
		elseif e.what == "miss" then float("Dropped", e.x, C.muted) end
	end
	-- the things: a frame each, made when it appears and let go when it goes
	local alive = {}
	for _, o in game_.things do
		alive[o.id] = true
		local f = view.frames[o.id]
		if not f then f = thingFrame(o.kind, o.r, view.field); view.frames[o.id] = f end
		f.Position = UDim2.fromScale(o.x, o.y)
		if o.kind == "knife" then f.Rotation = 180 + o.vx * 200 elseif CoinRush.KINDS[o.kind].coin then f.Rotation = 0 else f.Rotation = o.turn * 0.2 end
	end
	for id, f in view.frames do if not alive[id] then f:Destroy(); view.frames[id] = nil end end
	view.purse.Position = UDim2.fromScale(game_.x, CoinRush.PURSE_Y)
	view.purseRim.Color = if game_.hurt > 0 and math.floor(game_.hurt * 10) % 2 == 0 then C.red elseif game_.charm > 0 then Color3.fromRGB(92, 214, 150) else C.gold
	local playing = game_.state == "playing"
	view.score.Text = if playing or game_.state == "over" then "Purse: " .. CoinRush.coins(game_.score) else (if game_.best > 0 then "Best: " .. CoinRush.coins(game_.best) else "")
	view.mult.Text = if playing and game_.mult > 1 then "x" .. game_.mult .. " multiplier" else ""
	view.hearts.Text = if playing then string.rep("♥", game_.hearts) else ""
	view.charmBar.Visible = playing and game_.charm > 0
	view.charmBar.Size = UDim2.fromScale(0.4 * game_.charm / CoinRush.CHARM_TIME, 0.012)
	-- the card
	view.card.Visible = not playing
	local touch = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled
	local go = if touch then "Tap to play" else "Press Space or click to play"
	if game_.state == "over" then
		view.cardTitle.Text = "THE PURSE IS LOST"
		local n = game_.caught
		view.cardText.Text = "You caught " .. n .. (if n == 1 then " coin" else " coins") .. ", worth " .. CoinRush.coins(game_.score)
			.. (if game_.score >= game_.best and game_.score > 0 then ": your best yet." else ". Your best is " .. CoinRush.coins(game_.best) .. ".")
		view.cardHint.Text = if touch then "Tap to play again" else "Space or click to play again"
	else
		view.cardHint.Text = go .. (if touch then " · drag to move" else " · A/D, arrows or the mouse to move")
	end
	-- the bar
	view.fill.Size = UDim2.fromScale(math.clamp(state.fraction, 0, 1), 1)
	view.percent.Text = math.floor(math.clamp(state.fraction, 0, 1) * 100 + 0.5) .. "%"
	view.status.Text = state.text
	view.enter.Visible = state.ready
	view.tip.Visible = not state.ready
	tipAt -= dt
	if tipAt <= 0 then
		tipAt = 7
		tipIndex = tipIndex % #TIPS + 1
		view.tip.Text = "Tip: " .. TIPS[tipIndex]
	end
end

-------------------------------------------------------------------------------------------------------- the calls
function Loading.show()
	if shown then return end
	shown = true
	local player = Players.LocalPlayer
	view = build()
	view.gui.Parent = player:WaitForChild("PlayerGui")
	listen()
	RunService.RenderStepped:Connect(frame)
end
function Loading.progress(fraction, text)
	state.fraction = math.max(state.fraction, fraction or 0)
	if text then state.text = text end
end
function Loading.ready()
	if state.ready then return end
	state.ready = true
	state.fraction = 1
	state.text = "The world is ready."
	-- if no one has played, go in after a moment (enough to see the bar full); a player goes in when they choose
	if not playedOnce then task.delay(0.8, function() if not playedOnce then leave() end end) end
end
function Loading.onLeave(fn)
	if state.left then task.spawn(fn) else table.insert(state.leaveFns, fn) end
end
Loading.CoinRush = CoinRush
-- (for the tests) the game's state
function Loading._game() return game_ end

return Loading

-- The page's GUI bridge over real Instances: the same calls as tools/roblox/js/webgui.js (read that file, and
-- tools/roblox/js/web/gui.js, for what each one means), which the place puts in place of that module (R.builtins), so
-- the web engine's screens (tools/roblox/js/web/page.js) become Roblox GUI objects in the player's PlayerGui, and the
-- player's mouse, touches, keys and typing go back to the page.
--
-- Fonts: the page's three faces are set in Roblox's own nearest ones (the display face in Accanthis, the reading face
-- in Guru, Roblox's Garamond, and the plain one in Builder Sans), and text is measured in those faces with
-- TextService, letter by letter (each letter once, at 100 px), so the page's lines break where Roblox draws them.
local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")
local TextService = game:GetService("TextService")
local GuiService = game:GetService("GuiService")

local WebGui = {}

-- CSS family names (lower case) -> a Roblox family and the legacy Enum.Font used to measure it (by weight)
local FAMILIES = {
	cinzel = { "rbxasset://fonts/families/AccanthisADFStd.json", { Enum.Font.Bodoni } },
	["trajan pro"] = "cinzel",
	["eb garamond"] = { "rbxasset://fonts/families/Guru.json", { Enum.Font.Garamond } },
	georgia = "eb garamond",
	["times new roman"] = "eb garamond",
	serif = "eb garamond",
	["system-ui"] = { "rbxasset://fonts/families/BuilderSans.json", { Enum.Font.BuilderSans, Enum.Font.BuilderSansMedium, Enum.Font.BuilderSansBold } },
	["-apple-system"] = "system-ui",
	["segoe ui"] = "system-ui",
	roboto = "system-ui",
	arial = "system-ui",
	helvetica = "system-ui",
	["sans-serif"] = "system-ui",
	monospace = { "rbxasset://fonts/families/RobotoMono.json", { Enum.Font.RobotoMono } },
	["courier new"] = "monospace",
}
local function family(css)
	css = tostring(css or "")
	for part in string.gmatch(css, "[^,]+") do
		local name = string.lower((string.gsub(part, "^%s*[\"']?(.-)[\"']?%s*$", "%1")))
		local f = FAMILIES[name]
		while type(f) == "string" do f = FAMILIES[f] end
		if f then return f end
	end
	return FAMILIES["system-ui"]
end
local WEIGHTS = { [100] = Enum.FontWeight.Thin, [200] = Enum.FontWeight.ExtraLight, [300] = Enum.FontWeight.Light,
	[400] = Enum.FontWeight.Regular, [500] = Enum.FontWeight.Medium, [600] = Enum.FontWeight.SemiBold,
	[700] = Enum.FontWeight.Bold, [800] = Enum.FontWeight.ExtraBold, [900] = Enum.FontWeight.Heavy }
local function weightOf(w)
	w = tonumber(w) or (w == "bold" and 700) or 400
	w = math.clamp(math.floor(w / 100 + 0.5) * 100, 100, 900)
	return w
end
local faceCache = {}
local function fontFace(css, weight, style)
	local w = weightOf(weight)
	local key = tostring(css) .. "|" .. w .. "|" .. tostring(style)
	local f = faceCache[key]
	if f then return f end
	local fam = family(css)
	f = Font.new(fam[1], WEIGHTS[w], if style == "italic" or style == "oblique" then Enum.FontStyle.Italic else Enum.FontStyle.Normal)
	faceCache[key] = f
	return f
end
-- the legacy font that measures a face: the family's by weight (regular, medium, bold)
local function measureFont(css, weight)
	local list = family(css)[2]
	local w = weightOf(weight)
	return list[if w >= 650 then 3 elseif w >= 500 then 2 else 1] or list[#list] or list[1]
end

function WebGui.exports(R, Boot)
	local O, A = R.O, R.A
	local player = Players.LocalPlayer
	local playerGui = player:WaitForChild("PlayerGui")
	local old = playerGui:FindFirstChild("OverlordPage")
	if old then old:Destroy() end
	local screen = Instance.new("ScreenGui")
	screen.Name = "OverlordPage"
	screen.ResetOnSpawn = false
	screen.IgnoreGuiInset = false -- the page starts below Roblox's top bar (its menu button stays clear)
	screen.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	screen.DisplayOrder = 10
	screen.Parent = playerGui

	local objs = {} -- id -> Instance
	local ids = {} -- Instance -> id
	local nextId = 0
	local queue = {} -- input events (JS arrays)
	local quiet = {} -- Instance -> true while this side sets a property the player can also change (Text, CanvasPosition)
	local conns = {}
	local function arr(t) local n = #t; local a = {}; for i = 1, n do a[i - 1] = t[i] end; return A(a, n) end
	local function push(...) table.insert(queue, arr({ ... })) end

	-- page values -> Roblox values, by property (paint.js describes them)
	local UDIM2 = { Position = true, Size = true, CanvasSize = true }
	local COLOR3 = { BackgroundColor3 = true, TextColor3 = true, BorderColor3 = true, TextStrokeColor3 = true, PlaceholderColor3 = true, ScrollBarImageColor3 = true, ImageColor3 = true }
	local VEC2 = { AnchorPoint = true, CanvasPosition = true }
	local UDIM = { CornerRadius = true, PaddingLeft = true, PaddingRight = true, PaddingTop = true, PaddingBottom = true }
	local ENUMS = { TextXAlignment = true, TextYAlignment = true, ApplyStrokeMode = true, LineJoinMode = true, ScrollingDirection = true,
		ElasticBehavior = true, TextTruncate = true, SizeConstraint = true, AutomaticSize = true, VerticalScrollBarInset = true,
		HorizontalScrollBarInset = true, ScaleType = true }
	local function seq(v, color)
		local n = v.length
		local keys = table.create(n)
		for i = 0, n - 1 do
			local k = v[i]
			if color then table.insert(keys, ColorSequenceKeypoint.new(k[0], Color3.new(k[1], k[2], k[3])))
			else table.insert(keys, NumberSequenceKeypoint.new(k[0], math.clamp(k[1], 0, 1))) end
		end
		if color then return ColorSequence.new(keys) end
		return NumberSequence.new(keys)
	end
	local function value(inst, prop, v)
		if type(v) ~= "table" then
			if ENUMS[prop] then return (Enum :: any)[prop][v] end
			return v
		end
		if UDIM2[prop] then return UDim2.new(v[0], v[1], v[2], v[3]) end
		if COLOR3[prop] then return Color3.new(v[0], v[1], v[2]) end
		if VEC2[prop] then return Vector2.new(v[0], v[1]) end
		if UDIM[prop] then return UDim.new(v[0], v[1]) end
		if prop == "FontFace" then return fontFace(v[0], v[1], v[2]) end
		if prop == "Color" then
			if type(v[0]) == "table" then return seq(v, true) end
			return Color3.new(v[0], v[1], v[2])
		end
		if prop == "Transparency" and type(v[0]) == "table" then return seq(v, false) end
		error("webgui: no way to set " .. prop .. " from a list")
	end

	local E = O()
	E.make = function(_, cls, parent, name)
		local inst = Instance.new(cls)
		inst.Name = tostring(name)
		if inst:IsA("GuiObject") then
			inst.BorderSizePixel = 0
			if inst:IsA("TextLabel") or inst:IsA("TextBox") or inst:IsA("TextButton") then inst.RichText = false end
		end
		nextId += 1
		local id = nextId
		objs[id] = inst
		ids[inst] = id
		if cls == "TextBox" then
			table.insert(conns, inst.Focused:Connect(function() push("focus", id) end))
			table.insert(conns, inst:GetPropertyChangedSignal("Text"):Connect(function()
				if not quiet[inst] then push("text", id, inst.Text) end
			end))
			table.insert(conns, inst.FocusLost:Connect(function(enter) push("blur", id, enter and true or false) end))
		elseif cls == "ScrollingFrame" then
			table.insert(conns, inst:GetPropertyChangedSignal("CanvasPosition"):Connect(function()
				if not quiet[inst] then local p = inst.CanvasPosition; push("scroll", id, p.X, p.Y) end
			end))
		end
		inst.Parent = if parent == 0 then screen else objs[parent]
		return id
	end
	E.set = function(_, id, prop, v)
		local inst = objs[id]
		if not inst then return end
		local rv = value(inst, prop, v)
		if prop == "Text" or prop == "CanvasPosition" then
			quiet[inst] = true
			inst[prop] = rv
			quiet[inst] = nil
		else
			inst[prop] = rv
		end
	end
	E.kill = function(_, id)
		local inst = objs[id]
		if not inst then return end
		objs[id] = nil
		ids[inst] = nil
		inst:Destroy()
	end
	E.screen = function()
		local s = screen.AbsoluteSize
		local w, h = s.X, s.Y
		if w <= 0 or h <= 0 then
			local cam = workspace.CurrentCamera
			local vp = cam and cam.ViewportSize or Vector2.new(1280, 720)
			local inset = GuiService:GetGuiInset()
			w, h = vp.X, vp.Y - inset.Y
		end
		return arr({ math.floor(w), math.floor(h) })
	end
	E.poll = function()
		local q = queue
		queue = {}
		local out = {}
		for i, ev in q do out[i - 1] = ev end
		return A(out, #q)
	end
	E.flush = function() end

	-- ------------------------------------------------------------------------------------------- fonts
	local widths = {} -- Enum.Font -> char -> width at 100 px
	local function charW(enum, ch)
		local t = widths[enum]
		if not t then t = {}; widths[enum] = t end
		local w = t[ch]
		if w then return w end
		if ch == " " then
			-- a space alone measures nothing: the gap it makes between two letters
			w = TextService:GetTextSize("i i", 100, enum, Vector2.new(1e5, 1e5)).X - 2 * TextService:GetTextSize("i", 100, enum, Vector2.new(1e5, 1e5)).X
		else
			w = TextService:GetTextSize(ch, 100, enum, Vector2.new(1e5, 1e5)).X
		end
		t[ch] = w
		return w
	end
	local fonts = O()
	fonts.width = function(_, cs, s)
		s = tostring(s)
		local enum = measureFont(cs.fontFamily, cs.fontWeight)
		local sum = 0
		for _, c in utf8.codes(s) do sum += charW(enum, utf8.char(c)) end
		return sum * (tonumber(cs.fontSize) or 14) / 100
	end
	fonts.metrics = function(_, cs)
		local z = tonumber(cs.fontSize) or 14
		local m = O()
		m.ascent = z * 0.92
		m.descent = z * 0.24
		m.normal = z * 1.2
		m.xh = z * 0.5
		return m
	end
	E.fonts = function() return fonts end

	-- ------------------------------------------------------------------------------------------- input
	-- a point on the screen -> the page's coordinates (its top left is the ScreenGui's)
	local function at(pos)
		local p = screen.AbsolutePosition
		return pos.X - p.X, pos.Y - p.Y
	end
	local KEYS = {
		Space = { " ", "Space" }, Return = { "Enter", "Enter" }, KeypadEnter = { "Enter", "NumpadEnter" }, Escape = { "Escape", "Escape" },
		Tab = { "Tab", "Tab" }, Backspace = { "Backspace", "Backspace" }, Delete = { "Delete", "Delete" },
		Left = { "ArrowLeft", "ArrowLeft" }, Right = { "ArrowRight", "ArrowRight" }, Up = { "ArrowUp", "ArrowUp" }, Down = { "ArrowDown", "ArrowDown" },
		LeftShift = { "Shift", "ShiftLeft" }, RightShift = { "Shift", "ShiftRight" }, LeftControl = { "Control", "ControlLeft" },
		RightControl = { "Control", "ControlRight" }, LeftAlt = { "Alt", "AltLeft" }, RightAlt = { "Alt", "AltRight" },
		Home = { "Home", "Home" }, End = { "End", "End" }, PageUp = { "PageUp", "PageUp" }, PageDown = { "PageDown", "PageDown" },
		Minus = { "-", "Minus" }, Equals = { "=", "Equal" }, Comma = { ",", "Comma" }, Period = { ".", "Period" }, Slash = { "/", "Slash" },
		Semicolon = { ";", "Semicolon" }, Quote = { "'", "Quote" }, LeftBracket = { "[", "BracketLeft" }, RightBracket = { "]", "BracketRight" },
		BackSlash = { "\\", "Backslash" }, Backquote = { "`", "Backquote" },
	}
	local DIGITS = { Zero = "0", One = "1", Two = "2", Three = "3", Four = "4", Five = "5", Six = "6", Seven = "7", Eight = "8", Nine = "9" }
	local SHIFTED = { ["1"] = "!", ["2"] = "@", ["3"] = "#", ["4"] = "$", ["5"] = "%", ["6"] = "^", ["7"] = "&", ["8"] = "*", ["9"] = "(", ["0"] = ")",
		["-"] = "_", ["="] = "+", [","] = "<", ["."] = ">", ["/"] = "?", [";"] = ":", ["'"] = "\"", ["["] = "{", ["]"] = "}", ["\\"] = "|", ["`"] = "~" }
	local function keyOf(code)
		local name = code.Name
		local shift = UserInputService:IsKeyDown(Enum.KeyCode.LeftShift) or UserInputService:IsKeyDown(Enum.KeyCode.RightShift)
		if #name == 1 and name:match("%u") then
			return if shift then name else string.lower(name), "Key" .. name
		end
		local d = DIGITS[name]
		if d then return if shift then SHIFTED[d] else d, "Digit" .. d end
		local f = name:match("^F(%d+)$")
		if f then return name, name end
		local k = KEYS[name]
		if k then
			if shift and SHIFTED[k[1]] then return SHIFTED[k[1]], k[2] end
			return k[1], k[2]
		end
		return nil
	end
	local function ours(box) return box ~= nil and ids[box] ~= nil end
	local function keyEvent(input, down)
		local key, code = keyOf(input.KeyCode)
		if not key then return end
		-- typing in Roblox's own boxes (the chat) is not the page's
		local focused = UserInputService:GetFocusedTextBox()
		if focused and not ours(focused) then return end
		local shift = UserInputService:IsKeyDown(Enum.KeyCode.LeftShift) or UserInputService:IsKeyDown(Enum.KeyCode.RightShift)
		local ctrl = UserInputService:IsKeyDown(Enum.KeyCode.LeftControl) or UserInputService:IsKeyDown(Enum.KeyCode.RightControl)
		local alt = UserInputService:IsKeyDown(Enum.KeyCode.LeftAlt) or UserInputService:IsKeyDown(Enum.KeyCode.RightAlt)
		push("key", down, key, code, shift, ctrl, alt, false)
	end
	local touches = {} -- InputObject -> id
	local nextTouch = 0
	local BUTTON = { [Enum.UserInputType.MouseButton1] = 0, [Enum.UserInputType.MouseButton3] = 1, [Enum.UserInputType.MouseButton2] = 2 }
	table.insert(conns, UserInputService.InputBegan:Connect(function(input)
		local t = input.UserInputType
		if BUTTON[t] then
			local x, y = at(input.Position)
			push("down", x, y, BUTTON[t])
		elseif t == Enum.UserInputType.Touch then
			nextTouch += 1
			touches[input] = nextTouch
			local x, y = at(input.Position)
			push("touch", "start", nextTouch, x, y)
		elseif t == Enum.UserInputType.Keyboard then
			keyEvent(input, true)
		end
	end))
	table.insert(conns, UserInputService.InputChanged:Connect(function(input)
		local t = input.UserInputType
		if t == Enum.UserInputType.MouseMovement then
			local x, y = at(input.Position)
			push("move", x, y)
		elseif t == Enum.UserInputType.MouseWheel then
			local x, y = at(input.Position)
			push("wheel", x, y, -input.Position.Z * 100)
		elseif t == Enum.UserInputType.Touch then
			local id = touches[input]
			if id then local x, y = at(input.Position); push("touch", "move", id, x, y) end
		end
	end))
	table.insert(conns, UserInputService.InputEnded:Connect(function(input)
		local t = input.UserInputType
		if BUTTON[t] then
			local x, y = at(input.Position)
			push("up", x, y, BUTTON[t])
		elseif t == Enum.UserInputType.Touch then
			local id = touches[input]
			if id then
				touches[input] = nil
				local x, y = at(input.Position)
				push("touch", if input.UserInputState == Enum.UserInputState.Cancel then "cancel" else "end", id, x, y)
			end
		elseif t == Enum.UserInputType.Keyboard then
			keyEvent(input, false)
		end
	end))
	table.insert(conns, screen:GetPropertyChangedSignal("AbsoluteSize"):Connect(function()
		local s = screen.AbsoluteSize
		push("size", math.floor(s.X), math.floor(s.Y))
	end))

	E.count = function() local n = 0; for _ in objs do n += 1 end; return n end
	E.screenGui = screen
	return E
end

return WebGui

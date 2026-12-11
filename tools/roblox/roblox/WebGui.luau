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
	-- what this side last set of a property the player can also change (a TextBox's Text, a ScrollingFrame's
	-- CanvasPosition): its changed signal runs later (Roblox's signals are deferred), and bringing back that value is
	-- not the player's doing
	local mine = {} -- Instance -> value
	local conns = {}
	local listening = true -- (off while the loading screen is up: its game's keys and clicks are not the page's)
	local function arr(t) local n = #t; local a = {}; for i = 1, n do a[i - 1] = t[i] end; return A(a, n) end
	local function push(kind, ...)
		if not listening and kind ~= "size" then return end
		table.insert(queue, arr({ kind, ... }))
	end

	-- page values -> Roblox values, by property (paint.js describes them)
	local UDIM2 = { Position = true, Size = true, CanvasSize = true }
	local COLOR3 = { BackgroundColor3 = true, TextColor3 = true, BorderColor3 = true, TextStrokeColor3 = true, PlaceholderColor3 = true, ScrollBarImageColor3 = true, ImageColor3 = true }
	local VEC2 = { AnchorPoint = true, CanvasPosition = true }
	local UDIM = { CornerRadius = true, PaddingLeft = true, PaddingRight = true, PaddingTop = true, PaddingBottom = true }
	-- property -> its enum type
	local ENUMS = { TextXAlignment = "TextXAlignment", TextYAlignment = "TextYAlignment", ApplyStrokeMode = "ApplyStrokeMode",
		LineJoinMode = "LineJoinMode", ScrollingDirection = "ScrollingDirection", ElasticBehavior = "ElasticBehavior",
		TextTruncate = "TextTruncate", SizeConstraint = "SizeConstraint", AutomaticSize = "AutomaticSize",
		VerticalScrollBarInset = "ScrollBarInset", HorizontalScrollBarInset = "ScrollBarInset", ScaleType = "ScaleType" }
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
			if ENUMS[prop] then return (Enum :: any)[ENUMS[prop]][v] end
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
			mine[inst] = inst.Text
			table.insert(conns, inst:GetPropertyChangedSignal("Text"):Connect(function()
				local t = inst.Text
				if t ~= mine[inst] then mine[inst] = t; push("text", id, t) end
			end))
			table.insert(conns, inst.FocusLost:Connect(function(enter) push("blur", id, enter and true or false) end))
		elseif cls == "ScrollingFrame" then
			mine[inst] = inst.CanvasPosition
			table.insert(conns, inst:GetPropertyChangedSignal("CanvasPosition"):Connect(function()
				local p = inst.CanvasPosition
				if p ~= mine[inst] then mine[inst] = p; push("scroll", id, p.X, p.Y) end
			end))
		end
		inst.Parent = if parent == 0 then screen else objs[parent]
		return id
	end
	E.set = function(_, id, prop, v)
		local inst = objs[id]
		if not inst then return end
		local rv = value(inst, prop, v)
		if mine[inst] ~= nil and (prop == "Text" or prop == "CanvasPosition") then mine[inst] = rv end
		inst[prop] = rv
	end
	E.kill = function(_, id)
		local inst = objs[id]
		if not inst then return end
		objs[id] = nil
		ids[inst] = nil
		mine[inst] = nil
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

	-- ------------------------------------------------------------------------------------------- questions
	-- confirm(), alert() and prompt(): a box on top of the page, and the game's code waits for the answer, as it does in
	-- a browser (it runs in a thread that may wait). The page takes no input while the box is up.
	local PANEL, LINE, INK, GOLD = Color3.fromRGB(18, 14, 20), Color3.fromRGB(216, 180, 106), Color3.fromRGB(236, 228, 212), Color3.fromRGB(240, 216, 152)
	local SANS = "rbxasset://fonts/families/BuilderSans.json"
	local function corner(p, r) local c = Instance.new("UICorner"); c.CornerRadius = UDim.new(0, r); c.Parent = p end
	local function stroke(p, tr)
		local s = Instance.new("UIStroke")
		s.Color = LINE
		s.Transparency = tr
		s.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
		s.Parent = p
	end
	E.ask = function(_, kind, message, dflt)
		if not coroutine.isyieldable() then return nil end
		local was = listening
		listening = false
		local gui = Instance.new("ScreenGui")
		gui.Name = "OverlordQuestion"
		gui.ResetOnSpawn = false
		gui.IgnoreGuiInset = true
		gui.DisplayOrder = 50
		local shade = Instance.new("Frame")
		shade.Name = "Shade"
		shade.Size = UDim2.fromScale(1, 1)
		shade.BackgroundColor3 = Color3.new(0, 0, 0)
		shade.BackgroundTransparency = 0.45
		shade.BorderSizePixel = 0
		shade.Active = true
		shade.Parent = gui
		local view = screen.AbsoluteSize
		local w = math.clamp(view.X - 32, 260, 440)
		local text = tostring(message or "")
		local face = Font.new(SANS, Enum.FontWeight.Regular, Enum.FontStyle.Normal)
		local th = math.ceil(TextService:GetTextSize(text, 18, Enum.Font.BuilderSans, Vector2.new(w - 40, 1e5)).Y)
		local box = Instance.new("Frame")
		box.Name = "Box"
		box.AnchorPoint = Vector2.new(0.5, 0.5)
		box.Position = UDim2.fromScale(0.5, 0.5)
		box.Size = UDim2.fromOffset(w, 20 + th + 16 + (if kind == "prompt" then 48 else 0) + 58)
		box.BackgroundColor3 = PANEL
		box.BorderSizePixel = 0
		box.Parent = shade
		corner(box, 10)
		stroke(box, 0.4)
		local msg = Instance.new("TextLabel")
		msg.Name = "Message"
		msg.BackgroundTransparency = 1
		msg.Position = UDim2.fromOffset(20, 20)
		msg.Size = UDim2.new(1, -40, 0, th)
		msg.FontFace = face
		msg.TextSize = 18
		msg.TextColor3 = INK
		msg.TextWrapped = true
		msg.TextXAlignment = Enum.TextXAlignment.Left
		msg.TextYAlignment = Enum.TextYAlignment.Top
		msg.Text = text
		msg.Parent = box
		local answer, done = nil, false
		local input
		if kind == "prompt" then
			input = Instance.new("TextBox")
			input.Name = "Answer"
			input.Position = UDim2.fromOffset(20, 20 + th + 12)
			input.Size = UDim2.new(1, -40, 0, 36)
			input.BackgroundColor3 = Color3.fromRGB(8, 6, 10)
			input.BorderSizePixel = 0
			input.FontFace = face
			input.TextSize = 18
			input.TextColor3 = INK
			input.ClearTextOnFocus = false
			input.TextXAlignment = Enum.TextXAlignment.Left
			input.Text = tostring(dflt or "")
			input.Parent = box
			corner(input, 6)
			stroke(input, 0.6)
			local pad = Instance.new("UIPadding")
			pad.PaddingLeft = UDim.new(0, 8)
			pad.PaddingRight = UDim.new(0, 8)
			pad.Parent = input
			input.FocusLost:Connect(function(enter)
				if enter and not done then done = true; answer = input.Text end
			end)
		end
		local function button(name, label, primary, x, value)
			local b = Instance.new("TextButton")
			b.Name = name
			b.AnchorPoint = Vector2.new(1, 1)
			b.Position = UDim2.new(1, x, 1, -20)
			b.Size = UDim2.fromOffset(110, 38)
			b.BackgroundColor3 = if primary then Color3.fromRGB(92, 70, 34) else Color3.fromRGB(40, 32, 30)
			b.BorderSizePixel = 0
			b.FontFace = Font.new(SANS, Enum.FontWeight.SemiBold, Enum.FontStyle.Normal)
			b.TextSize = 18
			b.TextColor3 = if primary then GOLD else INK
			b.Text = label
			b.Parent = box
			corner(b, 6)
			stroke(b, if primary then 0.2 else 0.6)
			b.Activated:Connect(function()
				if done then return end
				done = true
				answer = value()
			end)
		end
		if kind == "alert" then
			button("OK", "OK", true, -20, function() return true end)
		else
			button("OK", "OK", true, -20, function() if kind == "prompt" then return input.Text end return true end)
			button("Cancel", "Cancel", false, -142, function() if kind == "prompt" then return nil end return false end)
		end
		gui.Parent = playerGui
		if input then input:CaptureFocus() end
		while not done and gui.Parent ~= nil do task.wait() end
		gui:Destroy()
		queue = {} -- (the clicks on the box are not the page's)
		listening = was
		return answer
	end

	E.count = function() local n = 0; for _ in objs do n += 1 end; return n end
	E.listen = function(_, on) listening = on and true or false end
	E.screenGui = screen
	return E
end

return WebGui

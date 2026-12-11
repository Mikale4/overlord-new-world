-- A small stand-in for Roblox Studio's Play button, to run the place's scripts outside Roblox:
--   luaurun studio.luau <manifest.luau> <server|client> [seconds]
-- The manifest (written by tools/roblox/playtest.mjs from the .rbxlx) is the place's instance tree with each script's
-- source in a file. This runs the Scripts (server) or the LocalScripts in StarterPlayerScripts (client) the way Roblox
-- does: each script in its own thread with its own globals, ModuleScripts loaded once by require, task.* and
-- RunService.Heartbeat on a frame loop. It also measures the longest run between yields, since Roblox stops a script
-- that runs too long without yielding. Exits 1 if a script errored or ran too long.
local manifestPath, side, limit = __args[1], __args[2] or "server", tonumber(__args[3] or "600")
local endless = __args[4] == "endless" -- scripts that run on for good (a client's frame loop): stopping at the limit is fine
local TIMEOUT = 10 -- seconds Roblox lets a script run without yielding (Studio's default)

local clock0 = os.clock()
local failed = false
local function out(s) __write(s .. "\n") end
local function argsText(...)
	local n, parts = select("#", ...), {}
	for i = 1, n do parts[i] = tostring((select(i, ...))) end
	return table.concat(parts, " ")
end
local function stamp() return string.format("%7.2f", os.clock() - clock0) end

-- instances ------------------------------------------------------------------------------------------------------
local data = setmetatable({}, { __mode = "k" })
local Inst = {}
local methods = {}
local function new(class, name, parent)
	local inst = setmetatable({}, Inst)
	data[inst] = { ClassName = class, Name = name or class, children = {}, props = {} }
	if parent then data[inst].Parent = parent; table.insert(data[parent].children, inst) end
	return inst
end
local BASE = {
	Script = { "BaseScript", "LuaSourceContainer" }, LocalScript = { "Script", "BaseScript", "LuaSourceContainer" },
	ModuleScript = { "LuaSourceContainer" }, Part = { "BasePart", "PVInstance" }, Model = { "PVInstance" },
	ColorCorrectionEffect = { "PostEffect" },
}
local PROPS = {} -- class -> property -> its type and default (filled in with the data types below)
function methods.IsA(self, class)
	local c = data[self].ClassName
	if c == class or class == "Instance" then return true end
	for _, b in BASE[c] or {} do if b == class then return true end end
	return false
end
function methods.FindFirstChild(self, name)
	for _, c in data[self].children do if data[c].Name == name then return c end end
	return nil
end
function methods.FindFirstChildOfClass(self, class)
	for _, c in data[self].children do if data[c].ClassName == class then return c end end
	return nil
end
function methods.GetChildren(self) return table.clone(data[self].children) end
function methods.GetDescendants(self)
	local all = {}
	local function walk(i) for _, c in data[i].children do table.insert(all, c); walk(c) end end
	walk(self)
	return all
end
function methods.GetFullName(self)
	local d = data[self]
	if d.Parent == nil or data[d.Parent].ClassName == "DataModel" then return d.Name end
	return methods.GetFullName(d.Parent) .. "." .. d.Name
end
function methods.WaitForChild(self, name, timeout)
	local waited, warned = 0, false
	while true do
		local c = methods.FindFirstChild(self, name)
		if c then return c end
		if timeout and waited >= timeout then return nil end
		if not warned and waited >= 5 then
			warned = true
			out("WARN  Infinite yield possible on '" .. methods.GetFullName(self) .. ":WaitForChild(\"" .. name .. "\")'")
		end
		waited += task.wait()
	end
end
local typeOf -- Roblox's typeof (below)
local computed -- a read-only property worked out when read (AbsolutePosition, AbsoluteSize; below)
local signal -- a new RBXScriptSignal (below)
local focusedBox = nil -- the TextBox the player is typing in
local keysDown = {} -- KeyCode name -> true while held (the input plan's presses)
Inst.__index = function(self, k)
	local m = methods[k]
	if m then return m end
	local d = data[self]
	if k == "Name" or k == "ClassName" or k == "Parent" then return d[k] end
	if d.props[k] ~= nil then return d.props[k] end
	local spec = PROPS[d.ClassName] and PROPS[d.ClassName][k]
	if spec and spec.readOnly then return computed(self, k) end
	if spec then return spec[2] end
	local c = methods.FindFirstChild(self, k)
	if c then return c end
	error(tostring(k) .. " is not a valid member of " .. d.ClassName .. " \"" .. methods.GetFullName(self) .. "\"", 2)
end
local function unparent(self)
	local d = data[self]
	if d.Parent then
		local sib = data[d.Parent].children
		for i = #sib, 1, -1 do if sib[i] == self then table.remove(sib, i) break end end
	end
	d.Parent = nil
end
Inst.__newindex = function(self, k, v)
	local d = data[self]
	if d.destroyed and k == "Parent" and v ~= nil then error("The Parent property of " .. d.Name .. " is locked, current parent: NULL, new parent " .. tostring(v), 2) end
	if k == "Name" then d.Name = tostring(v) return end
	if k == "Parent" then
		if v ~= nil and data[v] == nil then error("Unable to assign property Parent. Instance expected, got " .. typeOf(v), 2) end
		unparent(self)
		if v then d.Parent = v; table.insert(data[v].children, self) end
		return
	end
	local spec = PROPS[d.ClassName] and PROPS[d.ClassName][k]
	if PROPS[d.ClassName] and not spec then error(tostring(k) .. " is not a valid member of " .. d.ClassName, 2) end
	if spec and spec.readOnly then error("Unable to assign property " .. k .. ". Property is read only", 2) end
	if spec and typeOf(v) ~= spec[1] and not (spec[1] == "number" and type(v) == "number") then
		error("Unable to assign property " .. k .. ". " .. spec[1] .. " expected, got " .. typeOf(v), 2)
	end
	if spec and spec[3] and typeOf(v) == "EnumItem" and v.EnumType ~= spec[3] then
		error("Unable to assign property " .. k .. ". Enum." .. spec[3] .. " expected, got Enum." .. v.EnumType, 2)
	end
	local old = d.props[k]
	if old == nil and spec then old = spec[2] end
	d.props[k] = v
	-- as Roblox (with deferred signals, the default): changed handlers run later, and only for a new value
	if d.changed and d.changed[k] and old ~= v then d.changed[k]._defer() end
end
function methods.GetPropertyChangedSignal(self, k)
	local d = data[self]
	if PROPS[d.ClassName] and not PROPS[d.ClassName][k] then error(tostring(k) .. " is not a valid property name.", 2) end
	d.changed = d.changed or {}
	local s = d.changed[k]
	if not s then s = signal("a " .. d.ClassName .. "." .. tostring(k) .. " changed handler"); d.changed[k] = s end
	return s
end
function methods.CaptureFocus(self)
	if focusedBox == self then return end
	if focusedBox then methods.ReleaseFocus(focusedBox, false) end
	focusedBox = self
	data[self].props.Focused._defer()
end
function methods.ReleaseFocus(self, submitted)
	if focusedBox ~= self then return end
	focusedBox = nil
	data[self].props.FocusLost._defer(submitted and true or false)
end
function methods.IsFocused(self) return focusedBox == self end
function methods.Destroy(self)
	for _, c in table.clone(data[self].children) do methods.Destroy(c) end
	unparent(self)
	data[self].destroyed = true
end
function methods.ClearAllChildren(self) for _, c in table.clone(data[self].children) do methods.Destroy(c) end end
Inst.__tostring = function(self) return data[self].Name end

local task = {} -- filled in below
local threadName = setmetatable({}, { __mode = "k" }) -- for messages: which script a thread belongs to
-- signals
signal = function(name)
	local conns = {}
	local sig = {}
	function sig:Connect(fn)
		local c = { fn = fn, Connected = true }
		function c:Disconnect() self.Connected = false end
		table.insert(conns, c)
		return c
	end
	function sig:Once(fn)
		local c; c = sig:Connect(function(...) c:Disconnect(); fn(...) end)
		return c
	end
	function sig:Wait()
		local co = coroutine.running()
		sig:Once(function(...) task.spawn(co, ...) end)
		return coroutine.yield()
	end
	sig._defer = function(...)
		for _, c in table.clone(conns) do
			if c.Connected then
				local co = coroutine.create(c.fn)
				threadName[co] = name
				task.defer(co, ...)
			end
		end
	end
	sig._fire = function(...)
		for _, c in table.clone(conns) do
			if c.Connected then
				local co = coroutine.create(c.fn)
				threadName[co] = name
				task.spawn(co, ...)
			end
		end
	end
	return sig
end


-- Roblox's data types (only what the place's scripts use) ---------------------------------------------------------
local function dtype(name, fields)
	local mt = { __type = name }
	mt.__index = function(v, k)
		local f = fields[k]
		if f then return f(v) end
		error(tostring(k) .. " is not a valid member of " .. name, 2)
	end
	mt.__newindex = function(_, k) error(tostring(k) .. " cannot be assigned to", 2) end
	-- values of a data type are equal when their parts are (Vector2.new(1, 2) == Vector2.new(1, 2))
	mt.__eq = function(a, b)
		for i = 1, math.max(#a, #b) do if rawget(a, i) ~= rawget(b, i) then return false end end
		return true
	end
	return mt
end
local V3MT = dtype("Vector3", { X = function(v) return rawget(v, 1) end, Y = function(v) return rawget(v, 2) end, Z = function(v) return rawget(v, 3) end,
	Magnitude = function(v) return math.sqrt(rawget(v, 1) ^ 2 + rawget(v, 2) ^ 2 + rawget(v, 3) ^ 2) end })
local function v3(x, y, z)
	assert(type(x) == "number" and type(y) == "number" and type(z) == "number", "Vector3.new takes numbers")
	return setmetatable({ x, y, z }, V3MT)
end
local Vector3 = { new = function(x, y, z) return v3(x or 0, y or 0, z or 0) end }
Vector3.zero = v3(0, 0, 0)
local V2MT = dtype("Vector2", { X = function(v) return rawget(v, 1) end, Y = function(v) return rawget(v, 2) end })
local Vector2 = { new = function(x, y) return setmetatable({ x or 0, y or 0 }, V2MT) end }
local C3MT = dtype("Color3", { R = function(c) return rawget(c, 1) end, G = function(c) return rawget(c, 2) end, B = function(c) return rawget(c, 3) end })
local Color3 = {}
function Color3.new(r, g, b) return setmetatable({ r or 0, g or 0, b or 0 }, C3MT) end
function Color3.fromRGB(r, g, b)
	assert(type(r) == "number" and type(g) == "number" and type(b) == "number", "Color3.fromRGB takes numbers")
	return Color3.new(r / 255, g / 255, b / 255)
end
-- CFrame: position and a 3x3 turn (rows)
local CFMT
local function cf(x, y, z, r00, r01, r02, r10, r11, r12, r20, r21, r22)
	return setmetatable({ x, y, z, r00, r01, r02, r10, r11, r12, r20, r21, r22 }, CFMT)
end
local function col(c, j) return v3(rawget(c, 4 + j), rawget(c, 7 + j), rawget(c, 10 + j)) end
CFMT = dtype("CFrame", { X = function(c) return rawget(c, 1) end, Y = function(c) return rawget(c, 2) end, Z = function(c) return rawget(c, 3) end,
	Position = function(c) return v3(rawget(c, 1), rawget(c, 2), rawget(c, 3)) end,
	XVector = function(c) return col(c, 0) end, YVector = function(c) return col(c, 1) end, ZVector = function(c) return col(c, 2) end,
	Rotation = function(c) local t = table.clone(c); t[1], t[2], t[3] = 0, 0, 0; return setmetatable(t, CFMT) end,
	GetComponents = function(c) return function() return table.unpack(c) end end })
CFMT.__mul = function(a, b)
	assert(getmetatable(a) == CFMT, "CFrame * : a CFrame first")
	local A = a
	if getmetatable(b) == V3MT then
		local x, y, z = rawget(b, 1), rawget(b, 2), rawget(b, 3)
		return v3(A[1] + A[4] * x + A[5] * y + A[6] * z, A[2] + A[7] * x + A[8] * y + A[9] * z, A[3] + A[10] * x + A[11] * y + A[12] * z)
	end
	assert(getmetatable(b) == CFMT, "CFrame * : a CFrame or Vector3 second")
	local B = b
	local function r(i, j) return A[4 + i * 3] * B[4 + j] + A[5 + i * 3] * B[7 + j] + A[6 + i * 3] * B[10 + j] end
	local p = { A[1] + A[4] * B[1] + A[5] * B[2] + A[6] * B[3], A[2] + A[7] * B[1] + A[8] * B[2] + A[9] * B[3], A[3] + A[10] * B[1] + A[11] * B[2] + A[12] * B[3] }
	return cf(p[1], p[2], p[3], r(0, 0), r(0, 1), r(0, 2), r(1, 0), r(1, 1), r(1, 2), r(2, 0), r(2, 1), r(2, 2))
end
local CFrame = {}
function CFrame.new(x, y, z, ...)
	if select("#", ...) == 9 then return cf(x, y, z, ...) end
	if getmetatable(x) == V3MT then x, y, z = rawget(x, 1), rawget(x, 2), rawget(x, 3) end
	return cf(x or 0, y or 0, z or 0, 1, 0, 0, 0, 1, 0, 0, 0, 1)
end
function CFrame.Angles(rx, ry, rz)
	-- Rx * Ry * Rz, as Roblox's CFrame.Angles (fromEulerAnglesXYZ)
	local a, b, c, d, e, f = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
	return cf(0, 0, 0, c * e, -c * f, d, a * f + b * e * d, a * e - b * f * d, -b * c, b * f - a * e * d, b * e + a * f * d, a * c)
end
CFrame.fromEulerAnglesXYZ = CFrame.Angles
CFrame.identity = CFrame.new()

-- enums, by name: Enum.Material.Brick. Only real names are accepted.
local ENUMS = {
	Material = { "Plastic", "SmoothPlastic", "Neon", "Wood", "WoodPlanks", "Marble", "Basalt", "Slate", "CrackedLava", "Concrete",
		"Limestone", "Granite", "Pavement", "Brick", "Pebble", "Cobblestone", "Rock", "Sandstone", "CorrodedMetal", "DiamondPlate",
		"Foil", "Metal", "Grass", "LeafyGrass", "Sand", "Fabric", "Snow", "Mud", "Ground", "Asphalt", "Salt", "Ice", "Glacier",
		"Glass", "ForceField", "Air", "Water", "Cardboard", "Carpet", "CeramicTiles", "ClayRoofTiles", "RoofShingles", "Leather",
		"Plaster", "Rubber" },
	PartType = { "Ball", "Block", "Cylinder", "Wedge", "CornerWedge" },
	SurfaceType = { "Smooth", "Glue", "Weld", "Studs", "Inlet", "Universal", "Hinge", "Motor", "SteppingMotor", "SmoothNoOutlines" },
	CameraType = { "Fixed", "Attach", "Watch", "Track", "Follow", "Custom", "Scriptable", "Orbital" },
	BulkMoveMode = { "FireAllEvents", "FireCFrameChanged" },
	Font = { "Legacy", "Arial", "ArialBold", "SourceSans", "SourceSansBold", "SourceSansSemibold", "SourceSansLight", "SourceSansItalic",
		"Bodoni", "Garamond", "Cartoon", "Code", "Highway", "SciFi", "Arcade", "Fantasy", "Antique", "Gotham", "GothamMedium",
		"GothamBold", "GothamBlack", "AmaticSC", "Bangers", "Creepster", "DenkOne", "Fondamento", "FredokaOne", "GrenzeGotisch",
		"IndieFlower", "JosefinSans", "Jura", "Kalam", "LuckiestGuy", "Merriweather", "Michroma", "Nunito", "Oswald", "PatrickHand",
		"PermanentMarker", "Roboto", "RobotoCondensed", "RobotoMono", "Sarpanch", "SpecialElite", "TitilliumWeb", "Ubuntu", "BuilderSans",
		"BuilderSansMedium", "BuilderSansBold", "BuilderSansExtraBold" },
	SizeConstraint = { "RelativeXY", "RelativeXX", "RelativeYY" },
	ApplyStrokeMode = { "Contextual", "Border" },
	ZIndexBehavior = { "Global", "Sibling" },
	TextXAlignment = { "Left", "Right", "Center" },
	TextYAlignment = { "Top", "Center", "Bottom" },
	EasingStyle = { "Linear", "Sine", "Back", "Quad", "Quart", "Quint", "Bounce", "Elastic", "Exponential", "Circular", "Cubic" },
	EasingDirection = { "In", "Out", "InOut" },
	KeyCode = { "Unknown", "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V",
		"W", "X", "Y", "Z", "Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "F1", "F2", "F3", "F4", "F5",
		"F6", "F7", "F8", "F9", "F10", "F11", "F12", "Left", "Right", "Up", "Down", "Space", "Return", "KeypadEnter", "Escape", "Tab",
		"Backspace", "Delete", "Home", "End", "PageUp", "PageDown", "LeftShift", "RightShift", "LeftControl", "RightControl", "LeftAlt",
		"RightAlt", "Minus", "Equals", "Comma", "Period", "Slash", "Semicolon", "Quote", "LeftBracket", "RightBracket", "BackSlash",
		"Backquote", "ButtonA", "ButtonB", "ButtonX", "ButtonY", "ButtonStart", "ButtonSelect", "DPadLeft", "DPadRight", "DPadUp",
		"DPadDown", "Thumbstick1", "Thumbstick2" },
	FontWeight = { "Thin", "ExtraLight", "Light", "Regular", "Medium", "SemiBold", "Bold", "ExtraBold", "Heavy" },
	FontStyle = { "Normal", "Italic" },
	LineJoinMode = { "Round", "Bevel", "Miter" },
	ScrollingDirection = { "X", "Y", "XY" },
	ElasticBehavior = { "WhenScrollable", "Always", "Never" },
	TextTruncate = { "None", "AtEnd", "SplitWord" },
	AutomaticSize = { "None", "X", "Y", "XY" },
	ScrollBarInset = { "None", "ScrollBar", "Always" },
	ScaleType = { "Stretch", "Slice", "Tile", "Fit", "Crop" },
	CoreGuiType = { "PlayerList", "Health", "Backpack", "Chat", "All", "EmotesMenu", "SelfView", "Captures" },
	UserInputType = { "MouseButton1", "MouseButton2", "MouseButton3", "MouseWheel", "MouseMovement", "Touch", "Keyboard", "Focus",
		"Accelerometer", "Gyro", "Gamepad1", "Gamepad2", "TextInput", "InputMethod", "None" },
	UserInputState = { "Begin", "Change", "End", "Cancel", "None" },
}
local Enum = {}
for ename, names in ENUMS do
	local items = {}
	for i, n in names do items[n] = setmetatable({ Name = n, EnumType = ename, Value = if ename == "FontWeight" then i * 100 else i - 1 }, { __type = "EnumItem", __tostring = function() return "Enum." .. ename .. "." .. n end }) end
	Enum[ename] = setmetatable({}, { __index = function(_, k)
		local it = items[k]
		if it == nil then error(tostring(k) .. " is not a valid member of \"Enum." .. ename .. "\"", 2) end
		return it
	end })
end
setmetatable(Enum, { __index = function(_, k) error(tostring(k) .. " is not a valid member of \"Enum\"", 2) end })

typeOf = function(v)
	if data[v] then return "Instance" end
	local mt = getmetatable(v)
	if type(mt) == "table" and rawget(mt, "__type") then return mt.__type end
	return typeof(v)
end

-- the classes the place makes, with their properties' types and defaults
local partProps = {
	Anchored = { "boolean", false }, CanCollide = { "boolean", true }, CanTouch = { "boolean", true }, CanQuery = { "boolean", true },
	CastShadow = { "boolean", true }, Transparency = { "number", 0 }, Reflectance = { "number", 0 },
	Size = { "Vector3", v3(4, 1.2, 2) }, CFrame = { "CFrame", CFrame.identity }, Color = { "Color3", Color3.new(0.64, 0.64, 0.64) },
	Material = { "EnumItem", Enum.Material.Plastic, "Material" }, Shape = { "EnumItem", Enum.PartType.Block, "PartType" },
	TopSurface = { "EnumItem", Enum.SurfaceType.Smooth, "SurfaceType" }, BottomSurface = { "EnumItem", Enum.SurfaceType.Smooth, "SurfaceType" },
}
PROPS.Part = partProps
PROPS.Folder = {}
PROPS.Model = {}
PROPS.Clouds = { Cover = { "number", 0.5 }, Density = { "number", 0.7 }, Color = { "Color3", Color3.new(1, 1, 1) } }
PROPS.ColorCorrectionEffect = { Enabled = { "boolean", true }, Contrast = { "number", 0 }, Saturation = { "number", 0 }, Brightness = { "number", 0 },
	TintColor = { "Color3", Color3.new(1, 1, 1) } }
PROPS.Lighting = { ClockTime = { "number", 14 }, FogColor = { "Color3", Color3.new(0.75, 0.75, 0.75) }, FogStart = { "number", 0 },
	FogEnd = { "number", 100000 }, Ambient = { "Color3", Color3.new(0, 0, 0) }, OutdoorAmbient = { "Color3", Color3.new(0.5, 0.5, 0.5) },
	ColorShift_Top = { "Color3", Color3.new(0, 0, 0) }, ColorShift_Bottom = { "Color3", Color3.new(0, 0, 0) }, Brightness = { "number", 2 },
	ExposureCompensation = { "number", 0 }, GlobalShadows = { "boolean", true } }
PROPS.Camera = { CameraType = { "EnumItem", Enum.CameraType.Custom, "CameraType" }, CFrame = { "CFrame", CFrame.new(0, 20, 20) },
	FieldOfView = { "number", 70 }, ViewportSize = { "Vector2", Vector2.new(1280, 720) } }
-- the GUI: what the loading screen uses
local UDMT = dtype("UDim", { Scale = function(u) return rawget(u, 1) end, Offset = function(u) return rawget(u, 2) end })
local UDim = { new = function(sc, off) return setmetatable({ sc or 0, off or 0 }, UDMT) end }
local UD2MT = dtype("UDim2", { X = function(u) return rawget(u, 1) end, Y = function(u) return rawget(u, 2) end,
	Width = function(u) return rawget(u, 1) end, Height = function(u) return rawget(u, 2) end })
local UDim2 = {}
function UDim2.new(xs, xo, ys, yo)
	for _, v in { xs or 0, xo or 0, ys or 0, yo or 0 } do assert(type(v) == "number", "UDim2.new takes numbers") end
	return setmetatable({ UDim.new(xs, xo), UDim.new(ys, yo) }, UD2MT)
end
function UDim2.fromScale(x, y) return UDim2.new(x, 0, y, 0) end
function UDim2.fromOffset(x, y) return UDim2.new(0, x, 0, y) end
-- sequences: kept as their keypoints; a list of keypoints is checked as Roblox checks it (2 to 20, from time 0 to 1, in order)
local CSKMT = dtype("ColorSequenceKeypoint", { Time = function(k) return rawget(k, 1) end, Value = function(k) return rawget(k, 2) end })
local ColorSequenceKeypoint = { new = function(t, c)
	assert(type(t) == "number" and typeOf(c) == "Color3", "ColorSequenceKeypoint.new(time, Color3)")
	return setmetatable({ t, c }, CSKMT)
end }
local NSKMT = dtype("NumberSequenceKeypoint", { Time = function(k) return rawget(k, 1) end, Value = function(k) return rawget(k, 2) end })
local NumberSequenceKeypoint = { new = function(t, v, e)
	assert(type(t) == "number" and type(v) == "number", "NumberSequenceKeypoint.new(time, value)")
	return setmetatable({ t, v, e or 0 }, NSKMT)
end }
local function checkKeys(name, keys, kmt)
	assert(#keys >= 2, name .. ": requires at least 2 keypoints")
	assert(#keys <= 20, name .. ": requires at most 20 keypoints")
	for i, k in keys do
		assert(getmetatable(k) == kmt, name .. ": keypoints expected")
		if i > 1 then assert(rawget(k, 1) > rawget(keys[i - 1], 1), name .. ": all keypoints must be ordered by time") end
	end
	assert(rawget(keys[1], 1) == 0, name .. ": the first keypoint must be at time 0")
	assert(rawget(keys[#keys], 1) == 1, name .. ": the last keypoint must be at time 1")
end
local CSMT = dtype("ColorSequence", { Keypoints = function(s) return table.clone(rawget(s, 1)) end })
local ColorSequence = { new = function(a, b)
	if typeOf(a) == "Color3" then
		if b ~= nil then assert(typeOf(b) == "Color3", "ColorSequence.new: two Color3s") end
		return setmetatable({ { ColorSequenceKeypoint.new(0, a), ColorSequenceKeypoint.new(1, b or a) } }, CSMT)
	end
	assert(type(a) == "table", "ColorSequence.new: Color3s or keypoints")
	checkKeys("ColorSequence.new", a, CSKMT)
	return setmetatable({ table.clone(a) }, CSMT)
end }
local NSMT = dtype("NumberSequence", { Keypoints = function(s) return table.clone(rawget(s, 1)) end })
local NumberSequence = { new = function(a, b)
	if type(a) == "number" then
		if b ~= nil then assert(type(b) == "number", "NumberSequence.new: two numbers") end
		return setmetatable({ { NumberSequenceKeypoint.new(0, a), NumberSequenceKeypoint.new(1, b or a) } }, NSMT)
	end
	assert(type(a) == "table", "NumberSequence.new: numbers or keypoints")
	checkKeys("NumberSequence.new", a, NSKMT)
	return setmetatable({ table.clone(a) }, NSMT)
end }
-- Font: a family (an rbxasset path to its .json), a weight and a style
local FONTMT = dtype("Font", { Family = function(f) return rawget(f, 1) end, Weight = function(f) return rawget(f, 2) end,
	Style = function(f) return rawget(f, 3) end, Bold = function(f) return rawget(f, 2).Value >= 600 end })
local Font = { new = function(fam, w, st)
	assert(type(fam) == "string" and string.find(fam, "^rbxasset://fonts/families/.+%.json$"), "Font.new: a family such as rbxasset://fonts/families/BuilderSans.json")
	if w ~= nil then assert(typeOf(w) == "EnumItem" and w.EnumType == "FontWeight", "Font.new: an Enum.FontWeight") end
	if st ~= nil then assert(typeOf(st) == "EnumItem" and st.EnumType == "FontStyle", "Font.new: an Enum.FontStyle") end
	return setmetatable({ fam, w or Enum.FontWeight.Regular, st or Enum.FontStyle.Normal }, FONTMT)
end }
local TIMT = dtype("TweenInfo", { Time = function(t) return rawget(t, 1) end })
local TweenInfo = { new = function(t, style, dir)
	if style ~= nil then assert(typeOf(style) == "EnumItem" and style.EnumType == "EasingStyle", "TweenInfo: an EasingStyle") end
	if dir ~= nil then assert(typeOf(dir) == "EnumItem" and dir.EnumType == "EasingDirection", "TweenInfo: an EasingDirection") end
	return setmetatable({ t or 1, style, dir }, TIMT)
end }
local guiObject = {
	Size = { "UDim2", UDim2.new(0, 100, 0, 100) }, Position = { "UDim2", UDim2.new() }, AnchorPoint = { "Vector2", Vector2.new(0, 0) },
	BackgroundColor3 = { "Color3", Color3.new(1, 1, 1) }, BackgroundTransparency = { "number", 0 }, BorderSizePixel = { "number", 1 },
	BorderColor3 = { "Color3", Color3.new(0, 0, 0) }, Visible = { "boolean", true }, ZIndex = { "number", 1 }, Rotation = { "number", 0 },
	ClipsDescendants = { "boolean", false }, LayoutOrder = { "number", 0 }, Active = { "boolean", false },
	SizeConstraint = { "EnumItem", Enum.SizeConstraint.RelativeXY, "SizeConstraint" },
	AutomaticSize = { "EnumItem", Enum.AutomaticSize.None, "AutomaticSize" },
	-- read only: worked out from the layout (absOf, below)
	AbsolutePosition = { "Vector2", nil, readOnly = true }, AbsoluteSize = { "Vector2", nil, readOnly = true },
}
local textProps = {
	Text = { "string", "Label" }, TextColor3 = { "Color3", Color3.new(0, 0, 0) }, TextSize = { "number", 14 },
	Font = { "EnumItem", Enum.Font.Legacy, "Font" }, TextScaled = { "boolean", false }, TextWrapped = { "boolean", false },
	TextXAlignment = { "EnumItem", Enum.TextXAlignment.Center, "TextXAlignment" }, TextYAlignment = { "EnumItem", Enum.TextYAlignment.Center, "TextYAlignment" },
	TextTransparency = { "number", 0 }, TextStrokeTransparency = { "number", 1 }, TextStrokeColor3 = { "Color3", Color3.new(0, 0, 0) },
	RichText = { "boolean", false }, FontFace = { "Font", Font.new("rbxasset://fonts/families/LegacyArial.json") },
	TextTruncate = { "EnumItem", Enum.TextTruncate.None, "TextTruncate" }, LineHeight = { "number", 1 },
}
local function merge(...) local t = {} for _, p in { ... } do for k, v in p do t[k] = v end end return t end
PROPS.Frame = merge(guiObject)
PROPS.TextLabel = merge(guiObject, textProps)
PROPS.TextButton = merge(guiObject, textProps, { AutoButtonColor = { "boolean", true }, Activated = { "RBXScriptSignal" }, MouseButton1Click = { "RBXScriptSignal" } })
PROPS.TextBox = merge(guiObject, textProps, { PlaceholderText = { "string", "" }, PlaceholderColor3 = { "Color3", Color3.new(0.7, 0.7, 0.7) },
	ClearTextOnFocus = { "boolean", true }, MultiLine = { "boolean", false }, TextEditable = { "boolean", true }, CursorPosition = { "number", 1 },
	Focused = { "RBXScriptSignal" }, FocusLost = { "RBXScriptSignal" } })
PROPS.ScrollingFrame = merge(guiObject, { CanvasSize = { "UDim2", UDim2.new(0, 0, 2, 0) }, CanvasPosition = { "Vector2", Vector2.new(0, 0) },
	ScrollBarThickness = { "number", 12 }, ScrollBarImageColor3 = { "Color3", Color3.new(1, 1, 1) }, ScrollBarImageTransparency = { "number", 0 },
	ScrollingDirection = { "EnumItem", Enum.ScrollingDirection.XY, "ScrollingDirection" }, ScrollingEnabled = { "boolean", true },
	ElasticBehavior = { "EnumItem", Enum.ElasticBehavior.WhenScrollable, "ElasticBehavior" },
	VerticalScrollBarInset = { "EnumItem", Enum.ScrollBarInset.None, "ScrollBarInset" }, HorizontalScrollBarInset = { "EnumItem", Enum.ScrollBarInset.None, "ScrollBarInset" } })
PROPS.ScreenGui = { IgnoreGuiInset = { "boolean", false }, ResetOnSpawn = { "boolean", true }, DisplayOrder = { "number", 0 },
	ZIndexBehavior = { "EnumItem", Enum.ZIndexBehavior.Sibling, "ZIndexBehavior" }, Enabled = { "boolean", true },
	AbsolutePosition = { "Vector2", nil, readOnly = true }, AbsoluteSize = { "Vector2", nil, readOnly = true } }
PROPS.UICorner = { CornerRadius = { "UDim", UDim.new(0, 8) } }
PROPS.UIScale = { Scale = { "number", 1 } }
PROPS.UIStroke = { Color = { "Color3", Color3.new(0, 0, 0) }, Thickness = { "number", 1 }, Transparency = { "number", 0 },
	ApplyStrokeMode = { "EnumItem", Enum.ApplyStrokeMode.Contextual, "ApplyStrokeMode" }, Enabled = { "boolean", true },
	LineJoinMode = { "EnumItem", Enum.LineJoinMode.Round, "LineJoinMode" } }
PROPS.UIGradient = { Color = { "ColorSequence", ColorSequence.new(Color3.new(1, 1, 1)) }, Rotation = { "number", 0 },
	Transparency = { "NumberSequence", NumberSequence.new(0) }, Offset = { "Vector2", Vector2.new(0, 0) }, Enabled = { "boolean", true } }
PROPS.UIAspectRatioConstraint = { AspectRatio = { "number", 1 } }
PROPS.UITextSizeConstraint = { MaxTextSize = { "number", 100 }, MinTextSize = { "number", 1 } }
PROPS.UIPadding = { PaddingLeft = { "UDim", UDim.new() }, PaddingRight = { "UDim", UDim.new() }, PaddingTop = { "UDim", UDim.new() }, PaddingBottom = { "UDim", UDim.new() } }
for _, c in { "Frame", "TextLabel", "TextButton", "TextBox", "ScrollingFrame" } do BASE[c] = { "GuiObject", "GuiBase2d" } end
BASE.ScreenGui = { "LayerCollector", "GuiBase2d" }
local CREATABLE = { Part = true, Folder = true, Model = true, Clouds = true, ColorCorrectionEffect = true, Atmosphere = true,
	ScreenGui = true, Frame = true, TextLabel = true, TextButton = true, TextBox = true, ScrollingFrame = true, UICorner = true,
	UIStroke = true, UIGradient = true, UIScale = true, UIAspectRatioConstraint = true, UITextSizeConstraint = true, UIPadding = true }

-- the screen: Roblox's top bar takes INSET pixels; a ScreenGui that does not ignore it starts below it, at (0, 0) of the
-- GUI's coordinates (where the mouse and touches are given too), and one that ignores it starts at (0, -INSET)
local INSET = 58
local viewW, viewH = 1280, 720
-- where a GUI object is and how big, as Roblox lays it out: UDim2 against the parent's box (its UIPadding taken off),
-- SizeConstraint, a UIAspectRatioConstraint (fitting within the size), AnchorPoint, a ScrollingFrame's canvas
local absOf
absOf = function(inst)
	local d = data[inst]
	if d.ClassName == "ScreenGui" then
		if d.props.IgnoreGuiInset then return 0, -INSET, viewW, viewH end
		return 0, 0, viewW, viewH - INSET
	end
	local parent = d.Parent
	if parent == nil or not methods.IsA(parent, "GuiBase2d") then return 0, 0, 0, 0 end
	local px, py, pw, ph = absOf(parent)
	local pd = data[parent]
	if pd.ClassName == "ScrollingFrame" then
		local cs = pd.props.CanvasSize or UDim2.new(0, 0, 2, 0)
		local cp = pd.props.CanvasPosition or Vector2.new(0, 0)
		px, py = px - cp.X, py - cp.Y
		pw, ph = cs.X.Scale * pw + cs.X.Offset, cs.Y.Scale * ph + cs.Y.Offset
	end
	local pad = methods.FindFirstChildOfClass(parent, "UIPadding")
	if pad then
		local function u(name, of) local v = data[pad].props[name]; return if v then v.Scale * of + v.Offset else 0 end
		local l, r, t, b = u("PaddingLeft", pw), u("PaddingRight", pw), u("PaddingTop", ph), u("PaddingBottom", ph)
		px, py, pw, ph = px + l, py + t, pw - l - r, ph - t - b
	end
	local size = d.props.Size or UDim2.new(0, 100, 0, 100)
	local sc = d.props.SizeConstraint and d.props.SizeConstraint.Name or "RelativeXY"
	local bw, bh = if sc == "RelativeYY" then ph else pw, if sc == "RelativeXX" then pw else ph
	local w, h = size.X.Scale * bw + size.X.Offset, size.Y.Scale * bh + size.Y.Offset
	local ar = methods.FindFirstChildOfClass(inst, "UIAspectRatioConstraint")
	if ar then
		local a = data[ar].props.AspectRatio or 1
		if h > 0 and w / h > a then w = h * a elseif a > 0 then h = w / a end
	end
	local pos = d.props.Position or UDim2.new()
	local ap = d.props.AnchorPoint or Vector2.new(0, 0)
	return px + pos.X.Scale * pw + pos.X.Offset - ap.X * w, py + pos.Y.Scale * ph + pos.Y.Offset - ap.Y * h, w, h
end

computed = function(inst, k)
	local x, y, w, h = absOf(inst)
	if k == "AbsolutePosition" then return Vector2.new(x, y) end
	return Vector2.new(w, h)
end

local Instance = {}
function Instance.new(class, parent)
	if not CREATABLE[class] then error("Unable to create an Instance of type \"" .. tostring(class) .. "\" (the playtest stand-in knows only the classes in its CREATABLE list)", 2) end
	local inst = new(class, class)
	if class == "TextButton" then
		data[inst].props.Activated = signal("a TextButton.Activated handler")
		data[inst].props.MouseButton1Click = signal("a TextButton.MouseButton1Click handler")
	elseif class == "TextBox" then
		data[inst].props.Focused = signal("a TextBox.Focused handler")
		data[inst].props.FocusLost = signal("a TextBox.FocusLost handler")
	end
	if parent then inst.Parent = parent end
	return inst
end
-- tweens: the goal is reached when the time is up
local function tweenCreate(_, inst, info, goals)
	assert(data[inst], "TweenService:Create: an Instance")
	assert(typeOf(info) == "TweenInfo", "TweenService:Create: a TweenInfo")
	for k, v in goals do
		local spec = PROPS[data[inst].ClassName] and PROPS[data[inst].ClassName][k]
		assert(spec, "TweenService:Create: " .. k .. " is not a property of " .. data[inst].ClassName)
		assert(typeOf(v) == spec[1], "TweenService:Create: " .. k .. " wants a " .. spec[1])
	end
	local tw = { Completed = signal("a Tween.Completed handler") }
	function tw.Play()
		task.delay(info.Time, function()
			if data[inst].destroyed then return end
			for k, v in goals do inst[k] = v end
			tw.Completed._fire()
		end)
	end
	function tw.Cancel() end
	return tw
end
local function bulkMoveTo(self, parts, cframes, mode)
	assert(typeOf(mode) == "EnumItem" and mode.EnumType == "BulkMoveMode", "BulkMoveTo: a BulkMoveMode")
	assert(#parts == #cframes, "BulkMoveTo: as many CFrames as parts")
	for i, p in parts do
		assert(typeOf(cframes[i]) == "CFrame", "BulkMoveTo: CFrames")
		data[p].props.CFrame = cframes[i]
	end
end

-- the place ------------------------------------------------------------------------------------------------------
local chunk, err = __loadfile(manifestPath)
if not chunk then error(err, 0) end
local tree = chunk()
local game = new("DataModel", "Game")
local sources = {} -- script instance -> source file
local function build(node, parent)
	local inst = new(node.class, node.name, parent)
	if node.source then sources[inst] = node.source end
	if node.disabled then data[inst].props.Disabled = true end
	for _, c in node.children or {} do build(c, inst) end
	return inst
end
for _, c in tree do build(c, game) end

local frameDt = 1 / 60
local RunService = new("RunService", "Run Service", game)
local heartbeat, stepped = signal("a RunService.Heartbeat handler"), signal("a RunService.Stepped handler")
data[RunService].props.Heartbeat = heartbeat
data[RunService].props.Stepped = stepped
data[RunService].props.RenderStepped = signal()
data[RunService].props.IsServer = function() return side == "server" end
data[RunService].props.IsClient = function() return side == "client" end
data[RunService].props.IsStudio = function() return true end
local Players = methods.FindFirstChildOfClass(game, "Players") or new("Players", "Players", game)
local playerAdded = signal()
data[Players].props.PlayerAdded = playerAdded
data[Players].props.PlayerRemoving = signal()
data[Players].props.GetPlayers = function() return {} end
function methods.GetService(self, name)
	local s = methods.FindFirstChildOfClass(self, name)
	if s then return s end
	if name == "Workspace" or name == "ReplicatedStorage" or name == "ServerScriptService" or name == "StarterPlayer"
		or name == "ServerStorage" or name == "Lighting" or name == "UserInputService" or name == "TweenService"
		or name == "HttpService" or name == "DataStoreService" or name == "StarterGui" or name == "ReplicatedFirst" or name == "GuiService"
		or name == "TextService" then
		local svc = new(name, name, self)
		local P = data[svc].props
		if name == "UserInputService" then
			P.InputBegan, P.InputEnded, P.InputChanged = signal("an InputBegan handler"), signal("an InputEnded handler"), signal("an InputChanged handler")
			P.TouchEnabled, P.KeyboardEnabled, P.MouseEnabled, P.GamepadEnabled = false, true, true, false
			P.IsKeyDown = function(_, k)
				assert(typeOf(k) == "EnumItem" and k.EnumType == "KeyCode", "IsKeyDown: an Enum.KeyCode")
				return keysDown[k.Name] == true
			end
			P.GetFocusedTextBox = function() return focusedBox end
		elseif name == "TweenService" then
			P.Create = tweenCreate
		elseif name == "ReplicatedFirst" then
			P.RemoveDefaultLoadingScreen = function() end
		elseif name == "GuiService" then
			P.GetGuiInset = function() return Vector2.new(0, INSET), Vector2.new(0, 0) end
		elseif name == "StarterGui" then
			local core = {}
			P.SetCoreGuiEnabled = function(_, t, on)
				assert(typeOf(t) == "EnumItem" and t.EnumType == "CoreGuiType", "SetCoreGuiEnabled: an Enum.CoreGuiType")
				assert(type(on) == "boolean", "SetCoreGuiEnabled: true or false")
				core[t.Name] = on
			end
			P.GetCoreGuiEnabled = function(_, t) return core[t.Name] ~= false end
		elseif name == "TextService" then
			-- text measured roughly (narrow, wide and capital letters), enough for the page to lay out lines
			P.GetTextSize = function(_, text, size, font, frame)
				assert(type(text) == "string" and type(size) == "number", "GetTextSize(string, number, Enum.Font, Vector2)")
				assert(typeOf(font) == "EnumItem" and font.EnumType == "Font", "GetTextSize: an Enum.Font")
				assert(typeOf(frame) == "Vector2", "GetTextSize: a Vector2 frame size")
				local w = 0
				for _, c in utf8.codes(text) do
					local ch = utf8.char(c)
					if ch == " " then w += 0.28
					elseif string.find("il.,'|!:;", ch, 1, true) then w += 0.25
					elseif string.find("mwMW", ch, 1, true) then w += 0.8
					elseif string.find(ch, "^%u$") then w += 0.65
					else w += 0.5 end
				end
				return Vector2.new(math.min(w * size, frame.X), size)
			end
		end
		return svc
	end
	error("'" .. tostring(name) .. "' is not a valid Service name", 2)
end
if side == "client" then
	local player = new("Player", "Player1", Players)
	new("PlayerGui", "PlayerGui", player)
	data[Players].props.LocalPlayer = player
end
-- services the place holds are set up as GetService would make them
for _, c in table.clone(data[game].children) do
	local cls = data[c].ClassName
	if cls == "ReplicatedFirst" then data[c].props.RemoveDefaultLoadingScreen = function() end end
end
data[game].props.Workspace = methods.GetService(game, "Workspace")
do
	local ws = data[game].props.Workspace
	data[ws].props.CurrentCamera = new("Camera", "Camera", ws)
	data[ws].props.Terrain = new("Terrain", "Terrain", ws)
	data[ws].props.BulkMoveTo = bulkMoveTo
	methods.GetService(game, "Lighting")
end

-- the task scheduler ---------------------------------------------------------------------------------------------
local now = 0 -- virtual seconds since Play
local seq = 0
local sleeping = {} -- thread -> { wake, seq, since, args }
local deferred = {}
local longest, longestWhere = 0, "?"

local function resume(co, ...)
	if coroutine.status(co) ~= "suspended" then return end
	local t0 = os.clock()
	local ok, e = coroutine.resume(co, ...)
	local dt = os.clock() - t0
	if dt > longest then longest, longestWhere = dt, threadName[co] or "a thread" end
	if dt > TIMEOUT then
		failed = true
		out(string.format("ERROR %s ran %.1f s without yielding: Roblox stops a script after %d s", threadName[co] or "a thread", dt, TIMEOUT))
	end
	if not ok then
		failed = true
		out("ERROR " .. tostring(e) .. "\n" .. debug.traceback(co))
	end
end
local function thread(fn)
	if type(fn) == "thread" then return fn end
	local parent = coroutine.running()
	local co = coroutine.create(fn)
	threadName[co] = parent and threadName[parent]
	return co
end
function task.spawn(fn, ...)
	local co = thread(fn)
	resume(co, ...)
	return co
end
function task.defer(fn, ...)
	local co = thread(fn)
	table.insert(deferred, { co = co, args = table.pack(...) })
	return co
end
function task.delay(t, fn, ...)
	local co = thread(fn)
	seq += 1
	sleeping[co] = { wake = now + math.max(t or 0, 0), seq = seq, since = now, args = table.pack(...) }
	return co
end
function task.wait(t)
	local co = coroutine.running()
	if not coroutine.isyieldable() then error("attempt to yield from a thread that cannot yield", 2) end
	seq += 1
	sleeping[co] = { wake = now + math.max(t or 0, frameDt), seq = seq, since = now }
	return coroutine.yield()
end
function task.cancel(co)
	sleeping[co] = nil
	for i = #deferred, 1, -1 do if deferred[i].co == co then table.remove(deferred, i) end end
	if coroutine.status(co) == "suspended" then coroutine.close(co) end
end
function task.synchronize() end
function task.desynchronize() end

-- the globals every script sees -----------------------------------------------------------------------------------
-- Roblox's own globals: the standard libraries without io, files or loading code, and only part of os and debug
local G = {}
for _, k in { "assert", "error", "getmetatable", "ipairs", "next", "pairs", "pcall", "print", "rawequal", "rawget", "rawlen",
	"rawset", "select", "setmetatable", "tonumber", "tostring", "type", "typeof", "unpack", "xpcall", "newproxy", "gcinfo",
	"math", "string", "table", "coroutine", "bit32", "utf8", "buffer" } do G[k] = _G[k] end
G.os = { clock = os.clock, time = os.time, date = os.date, difftime = os.difftime }
G.debug = { traceback = debug.traceback, info = debug.info }
G.collectgarbage = function(what) if what == "count" then return collectgarbage("count") end error("collectgarbage must be called with 'count'", 2) end
local shared = { _G = {}, shared = {} }
G.game, G.workspace, G.task = game, data[game].props.Workspace, task
G.Instance, G.Vector3, G.Vector2, G.Color3, G.CFrame, G.Enum, G.typeof = Instance, Vector3, Vector2, Color3, CFrame, Enum, typeOf
G.UDim, G.UDim2, G.ColorSequence, G.NumberSequence, G.TweenInfo = UDim, UDim2, ColorSequence, NumberSequence, TweenInfo
G.ColorSequenceKeypoint, G.NumberSequenceKeypoint, G.Font = ColorSequenceKeypoint, NumberSequenceKeypoint, Font
G.print = function(...) out(stamp() .. "  " .. argsText(...)) end
G.warn = function(...) out(stamp() .. "  WARN  " .. argsText(...)) end
G.wait, G.spawn, G.delay = task.wait, function(f) task.defer(f) end, task.delay
G.tick = function() return os.time() + (os.clock() - clock0) % 1 end
G.time = function() return now end
G.DateTime = { now = function() return { UnixTimestampMillis = math.floor(os.time() * 1000 + ((os.clock() - clock0) % 1) * 1000) } end }
G._G, G.shared = shared._G, shared.shared

local modules = {} -- ModuleScript -> { state, value }
local function run(inst, ...)
	local src = __readfile(sources[inst])
	local fn, e = __loadstring(src, "@" .. methods.GetFullName(inst))
	if not fn then error(methods.GetFullName(inst) .. ": " .. tostring(e), 0) end
	local env = setmetatable({ script = inst }, { __index = G })
	setfenv(fn, env)
	return fn(...)
end
G.require = function(m)
	if type(m) ~= "table" or data[m] == nil or data[m].ClassName ~= "ModuleScript" then error("Attempted to call require with invalid argument(s).", 2) end
	local rec = modules[m]
	if rec then
		if rec.state == "loading" then
			while rec.state == "loading" do task.wait() end -- Roblox makes a second require wait for the first
		end
		if rec.state == "failed" then error("Requested module experienced an error while loading", 2) end
		return rec.value
	end
	rec = { state = "loading" }
	modules[m] = rec
	local res = table.pack(pcall(run, m))
	if not res[1] then
		rec.state = "failed"
		out("ERROR " .. tostring(res[2]))
		error("Requested module experienced an error while loading", 2)
	end
	if res.n ~= 2 then
		rec.state = "failed"
		error("Module code did not return exactly one value", 2)
	end
	rec.state, rec.value = "done", res[2]
	return rec.value
end

-- Play -----------------------------------------------------------------------------------------------------------
local scripts = {}
local function collect(root, class)
	if root == nil then return end
	for _, d in methods.GetDescendants(root) do
		if data[d].ClassName == class and not data[d].props.Disabled then table.insert(scripts, d) end
	end
end
if side == "server" then
	collect(methods.FindFirstChildOfClass(game, "Workspace"), "Script")
	collect(methods.FindFirstChildOfClass(game, "ServerScriptService"), "Script")
else
	local sp = methods.FindFirstChildOfClass(game, "StarterPlayer")
	collect(methods.FindFirstChildOfClass(game, "ReplicatedFirst"), "LocalScript")
	collect(sp and methods.FindFirstChildOfClass(sp, "StarterPlayerScripts"), "LocalScript")
end
out(string.format("%s  Play (%s): %d script(s)", stamp(), side, #scripts))
local mains = {}
for _, s in scripts do
	local co = coroutine.create(function() run(s) end)
	threadName[co] = methods.GetFullName(s)
	table.insert(mains, co)
	resume(co)
end

-- an input plan (a file returning function(api)), run as its own thread: presses keys and moves the pointer
if __args[5] and side == "client" then
	local plan = assert(__loadfile(__args[5]))()
	local UIS = methods.GetService(game, "UserInputService")
	local function inputObject(keyName, typeName, x, y, stateName)
		return setmetatable({ KeyCode = Enum.KeyCode[keyName or "Unknown"], UserInputType = Enum.UserInputType[typeName],
			Position = v3(x or 0, y or 0, 0), Delta = v3(0, 0, 0), UserInputState = Enum.UserInputState[stateName] }, { __type = "InputObject" })
	end
	local api = {
		wait = function(t) return task.wait(t) end,
		press = function(k) keysDown[k] = true; data[UIS].props.InputBegan._fire(inputObject(k, "Keyboard", 0, 0, "Begin"), false) end,
		release = function(k) keysDown[k] = nil; data[UIS].props.InputEnded._fire(inputObject(k, "Keyboard", 0, 0, "End"), false) end,
		move = function(x, y) data[UIS].props.InputChanged._fire(inputObject(nil, "MouseMovement", x, y, "Change"), false) end,
		click = function(button) data[button].props.Activated._fire() end,
		-- the mouse pressed and let go at a point of the GUI's coordinates (below the top bar)
		pointer = function(x, y, buttonName)
			local t = buttonName or "MouseButton1"
			data[UIS].props.InputChanged._fire(inputObject(nil, "MouseMovement", x, y, "Change"), false)
			data[UIS].props.InputBegan._fire(inputObject(nil, t, x, y, "Begin"), false)
			task.wait()
			data[UIS].props.InputEnded._fire(inputObject(nil, t, x, y, "End"), false)
		end,
		-- the GUI object showing this text (the first, visible, under the PlayerGui), and its middle
		findText = function(text)
			local gui = methods.FindFirstChild(data[Players].props.LocalPlayer, "PlayerGui")
			local function shown(i)
				while i and i ~= gui do
					local d = data[i]
					if d.props.Visible == false or d.props.Enabled == false then return false end
					i = d.Parent
				end
				return true
			end
			for _, d in methods.GetDescendants(gui) do
				local dd = data[d]
				if (dd.ClassName == "TextLabel" or dd.ClassName == "TextButton" or dd.ClassName == "TextBox") and dd.props.Text == text and shown(d) then
					local x, y, w, h = absOf(d)
					return d, x + w / 2, y + h / 2
				end
			end
			-- letter-spaced text is drawn a letter to a label (named <run>_<n>): a run of labels that spells it
			local want = string.gsub(text, "%s", "")
			for _, d in methods.GetDescendants(gui) do
				local runs, order = {}, {}
				for _, c in data[d].children do
					local cd = data[c]
					local run = cd.ClassName == "TextLabel" and string.match(cd.Name, "^(.+)_%d+$")
					if run and shown(c) then
						if not runs[run] then runs[run] = {}; table.insert(order, run) end
						table.insert(runs[run], c)
					end
				end
				for _, run in order do
					local s = ""
					for _, c in runs[run] do s ..= data[c].props.Text or "" end
					if string.gsub(s, "%s", "") == want then
						local x0, y0, x1, y1 = math.huge, math.huge, -math.huge, -math.huge
						for _, c in runs[run] do
							local x, y, w, h = absOf(c)
							x0, y0, x1, y1 = math.min(x0, x), math.min(y0, y), math.max(x1, x + w), math.max(y1, y + h)
						end
						return runs[run][1], (x0 + x1) / 2, (y0 + y1) / 2
					end
				end
			end
			return nil
		end,
		-- the first GUI object of a class under the PlayerGui (a TextBox to type in)
		findClass = function(cls)
			for _, d in methods.GetDescendants(methods.FindFirstChild(data[Players].props.LocalPlayer, "PlayerGui")) do
				if data[d].ClassName == cls then return d end
			end
			return nil
		end,
		-- typing into a TextBox: it takes the focus, its text changes, and it lets go (Enter when `enter`)
		type = function(box, text, enter)
			methods.CaptureFocus(box)
			task.wait()
			box.Text = text
			task.wait()
			methods.ReleaseFocus(box, enter)
			task.wait()
		end,
		-- the window resized: the camera's viewport and every ScreenGui's AbsoluteSize change
		resize = function(w, h)
			viewW, viewH = w, h
			local cam = data[data[game].props.Workspace].props.CurrentCamera
			data[cam].props.ViewportSize = Vector2.new(w, h)
			for _, d in methods.GetDescendants(methods.FindFirstChild(data[Players].props.LocalPlayer, "PlayerGui")) do
				local dd = data[d]
				if dd.ClassName == "ScreenGui" and dd.changed and dd.changed.AbsoluteSize then dd.changed.AbsoluteSize._defer() end
			end
		end,
		absolute = function(inst) return absOf(inst) end,
		find = function(path)
			local inst = data[Players].props.LocalPlayer
			for name in string.gmatch(path, "[^.]+") do
				inst = inst and methods.FindFirstChild(inst, name)
			end
			return inst
		end,
		get = function(inst, k) return inst[k] end,
		now = function() return now end,
		-- the player's screens as they stand, one line of JSON (tools/roblox/guiview.mjs draws it): every GUI object
		-- with all its properties, those left alone at their defaults
		snapshot = function(name)
			local function enc(v)
				local t = typeOf(v)
				if t == "number" then return if v ~= v or math.abs(v) == math.huge then "0" else string.format("%.6g", v) end
				if t == "boolean" then return tostring(v) end
				if t == "string" then
					return '"' .. string.gsub(v, '[%c"\\]', function(c)
						return if c == '"' then '\\"' elseif c == "\\" then "\\\\" elseif c == "\n" then "\\n" else string.format("\\u%04x", string.byte(c))
					end) .. '"'
				end
				if t == "UDim" then return "[" .. enc(v.Scale) .. "," .. enc(v.Offset) .. "]" end
				if t == "UDim2" then return "[" .. enc(v.X.Scale) .. "," .. enc(v.X.Offset) .. "," .. enc(v.Y.Scale) .. "," .. enc(v.Y.Offset) .. "]" end
				if t == "Color3" then return "[" .. enc(v.R) .. "," .. enc(v.G) .. "," .. enc(v.B) .. "]" end
				if t == "Vector2" then return "[" .. enc(v.X) .. "," .. enc(v.Y) .. "]" end
				if t == "EnumItem" then return enc(v.Name) end
				-- sequences as their keypoints: [[t, r, g, b]...] and [[t, v]...]
				if t == "ColorSequence" or t == "NumberSequence" then
					local ks = {}
					for _, k in rawget(v, 1) do
						local val = rawget(k, 2)
						table.insert(ks, if t == "ColorSequence" then "[" .. enc(rawget(k, 1)) .. "," .. enc(val.R) .. "," .. enc(val.G) .. "," .. enc(val.B) .. "]"
							else "[" .. enc(rawget(k, 1)) .. "," .. enc(val) .. "]")
					end
					return "[" .. table.concat(ks, ",") .. "]"
				end
				-- a Font as [CSS families, weight, style] (guidraw draws it in the nearest browser face)
				if t == "Font" then
					local fam = string.match(v.Family, "families/(.-)%.json$") or "Arial"
					local css = ({ AccanthisADFStd = "Cinzel, Georgia, serif", Guru = "'EB Garamond', Georgia, serif", BuilderSans = "system-ui, sans-serif",
						RobotoMono = "monospace", LegacyArial = "Arial, sans-serif" })[fam] or (fam .. ", sans-serif")
					return "[" .. enc(css) .. "," .. enc(v.Weight.Value) .. "," .. enc(string.lower(v.Style.Name)) .. "]"
				end
				return nil
			end
			local function node(inst)
				local d = data[inst]
				local parts = { '"ClassName":' .. enc(d.ClassName), '"Name":' .. enc(d.Name) }
				local seen = {}
				for k, v in d.props do
					local e = enc(v)
					if e then seen[k] = true; table.insert(parts, enc(k) .. ":" .. e) end
				end
				for k, spec in PROPS[d.ClassName] or {} do
					if not seen[k] and spec[2] ~= nil then
						local e = enc(spec[2])
						if e then table.insert(parts, enc(k) .. ":" .. e) end
					end
				end
				local kids = {}
				for _, c in d.children do table.insert(kids, node(c)) end
				table.insert(parts, '"children":[' .. table.concat(kids, ",") .. "]")
				return "{" .. table.concat(parts, ",") .. "}"
			end
			local gui = methods.FindFirstChild(data[Players].props.LocalPlayer, "PlayerGui")
			out("@@GUI " .. enc(tostring(name or "")) .. " " .. string.format("%.2f", now) .. " " .. node(gui))
		end,
		print = function(...) out(stamp() .. "  [input plan] " .. argsText(...)) end,
		fail = function(msg) failed = true; out("ERROR [input plan] " .. msg) end,
	}
	local co = coroutine.create(function() plan(api) end)
	threadName[co] = "the input plan"
	table.insert(mains, co)
	resume(co)
end

local function flushDeferred()
	for _ = 1, 1000 do
		if #deferred == 0 then return end
		local q = deferred
		deferred = {}
		for _, d in q do resume(d.co, table.unpack(d.args, 1, d.args.n)) end
	end
end
local idle = 0
while os.clock() - clock0 < limit do
	now += frameDt
	flushDeferred()
	local woke = {}
	for co, s in sleeping do if s.wake <= now then table.insert(woke, co) end end
	table.sort(woke, function(a, b) local x, y = sleeping[a], sleeping[b]; return x.wake < y.wake or (x.wake == y.wake and x.seq < y.seq) end)
	for _, co in woke do
		local s = sleeping[co]
		sleeping[co] = nil
		if s.args then resume(co, table.unpack(s.args, 1, s.args.n)) else resume(co, now - s.since) end
	end
	flushDeferred()
	if side == "client" then data[RunService].props.RenderStepped._fire(frameDt) end
	stepped._fire(now, frameDt)
	heartbeat._fire(frameDt)
	flushDeferred()
	-- stop a second after every script's threads have finished and nothing is waiting
	local busy = next(sleeping) ~= nil or #deferred > 0
	if not busy then for _, co in mains do if coroutine.status(co) ~= "dead" then busy = true end end end
	if busy then idle = 0 else idle += 1 end
	if idle > 60 then break end
end
if os.clock() - clock0 >= limit then
	if endless then out(string.format("%s  Stopped after %d s", stamp(), limit))
	else
		failed = true
		out(string.format("ERROR still running after %d s", limit))
	end
end
out(string.format("%s  Stop: longest run without yielding %.2f s (%s)", stamp(), longest, longestWhere))
__exit(failed and 1 or 0)

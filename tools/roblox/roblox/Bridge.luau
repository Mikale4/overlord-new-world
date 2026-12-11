-- The Roblox renderer's way to the screen, over real Instances: the same calls as tools/roblox/js/bridge.js (read that
-- file for what each one means), which the place puts in place of that module (R.builtins), so the translated
-- renderer (tools/roblox/js/renderer.js) draws with Parts, Roblox's camera and Roblox's Lighting.
--
-- The game works in metres; Roblox in studs. STUDS studs to the metre (a person of 1.8 m is 5.4 studs, near a Roblox
-- character's height). Axes are the same as three.js's (y up, the camera looking down -z), so nothing is mirrored.
local Workspace = game:GetService("Workspace")
local Lighting = game:GetService("Lighting")

local Bridge = {}
local STUDS = 3
Bridge.STUDS = STUDS
local MIN = 0.001 -- Roblox's smallest part size
local PART = 13
local KIND = { SOLID = 0, GLASS = 1, WATER = 2, GLOW = 3 }
local SHAPE = { BLOCK = 0, BALL = 1, CYLINDER = 2 }
-- a Roblox cylinder's axis is its own x; ours is the part's own y: turn it a quarter about z (its x becomes our y)
local CYL = CFrame.Angles(0, 0, math.pi / 2)

local function colour3(c) return Color3.fromRGB(c // 65536 % 256, c // 256 % 256, c % 256) end

function Bridge.exports(R, Boot)
	local O, A = R.O, R.A
	local MAT = {} -- index (render/boxes.js MATERIALS) -> Enum.Material
	do
		local names = R.import("js/render/boxes").MATERIALS
		for i = 0, names.length - 1 do
			local ok, m = pcall(function() return Enum.Material[names[i]] end)
			MAT[i] = if ok and m then m else Enum.Material.SmoothPlastic
		end
	end

	local root = Workspace:FindFirstChild("OverlordWorld")
	if root then root:Destroy() end
	root = Instance.new("Folder")
	root.Name = "OverlordWorld"
	root.Parent = Workspace

	local objs = {} -- id -> Folder | template | instance record
	local nextId = 0
	local function newId(v) nextId += 1; objs[nextId] = v; return nextId end
	local function folderOf(id) local f = id and id ~= 0 and objs[id]; return if typeof(f) == "Instance" then f else root end

	-- one part of a list (i: its first number's index), in the list's own space (no scale)
	local function partOf(l, i)
		local sx, sy, sz = l[i + 3], l[i + 4], l[i + 5]
		local rx, ry, rz = l[i + 6], l[i + 7], l[i + 8]
		local col, mat, kind, shape = l[i + 9], l[i + 10], l[i + 11], l[i + 12]
		local p = Instance.new("Part")
		p.Anchored = true
		p.CanCollide = false
		p.CanTouch = false
		p.CanQuery = false
		p.TopSurface = Enum.SurfaceType.Smooth
		p.BottomSurface = Enum.SurfaceType.Smooth
		local rot = if rx ~= 0 or ry ~= 0 or rz ~= 0 then CFrame.Angles(rx, ry, rz) else CFrame.identity
		if shape == SHAPE.BALL then
			p.Shape = Enum.PartType.Ball
		elseif shape == SHAPE.CYLINDER then
			p.Shape = Enum.PartType.Cylinder
			rot = rot * CYL
			sx, sy = sy, sx
		end
		p.Size = Vector3.new(math.max(sx * STUDS, MIN), math.max(sy * STUDS, MIN), math.max(sz * STUDS, MIN))
		p.Color = colour3(col)
		p.Material = if kind == KIND.GLOW then Enum.Material.Neon else (MAT[mat] or Enum.Material.SmoothPlastic)
		if kind == KIND.GLASS then
			p.Transparency = 0.55
			p.CastShadow = false
		elseif kind == KIND.WATER then
			p.Transparency = 0.3
			p.Reflectance = 0.08
			p.CastShadow = false
		elseif kind == KIND.GLOW then
			p.CastShadow = false
		end
		return p, rot, sx, sy, sz, col, kind
	end

	local E = O()
	E.PART = PART
	local S = O(); S.BLOCK = 0; S.BALL = 1; S.CYLINDER = 2
	E.SHAPE = S

	E.folder = function(_, name, parent)
		local f = Instance.new("Folder")
		f.Name = tostring(name)
		f.Parent = folderOf(parent)
		return newId(f)
	end

	-- parts that never move: made in the world's place at once, then put in their folder together
	E.parts = function(_, f, list)
		local into = folderOf(f)
		local n = list.length
		local made = {}
		for i = 0, n - 1, PART do
			local p, rot = partOf(list, i)
			p.CFrame = CFrame.new(list[i] * STUDS, list[i + 1] * STUDS, list[i + 2] * STUDS) * rot
			made[#made + 1] = p
			if #made % 64 == 0 then E.breathe() end
		end
		for _, p in made do p.Parent = into end
	end

	E.template = function(_, list)
		local t = table.create(list.length)
		for i = 0, list.length - 1 do t[i + 1] = list[i] end
		return newId({ list = t, n = list.length // PART })
	end

	-- a copy of a template: its parts made now, out of the world until it is moved and shown
	E.instance = function(_, tid, parent)
		local t = objs[tid]
		local rec = { parent = folderOf(parent), parts = {}, rot = {}, pos = {}, size = {}, axes = {}, col = {}, kind = {},
			m = nil, scale = nil, on = true, dirty = false, model = Instance.new("Model") }
		rec.model.Name = "Thing"
		local l = t.list
		-- (the template's list is 1-based here: number j of part k is l[(k - 1) * PART + j + 1])
		local view = setmetatable({}, { __index = function(_, i) return l[i + 1] end })
		for k = 1, t.n do
			local i = (k - 1) * PART
			local p, rot, sx, sy, sz, col, kind = partOf(view, i)
			p.Parent = rec.model
			rec.parts[k] = p
			rec.rot[k] = rot
			rec.pos[k] = Vector3.new(l[i + 1], l[i + 2], l[i + 3])
			rec.size[k] = Vector3.new(sx, sy, sz)
			-- the part's own axes in the model's space, to scale its size by the model's scale along them
			rec.axes[k] = { rot.XVector, rot.YVector, rot.ZVector }
			rec.col[k] = col
			rec.kind[k] = kind
		end
		return newId(rec)
	end

	local moving, moveTo = {}, {} -- this frame's parts and where they go (sent together by flush)
	local function place(rec)
		local m = rec.m
		local a, b, c, d, e, f, g, h, i, x, y, z = m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8], m[9], m[10], m[11], m[12]
		local lx, ly, lz = math.sqrt(a * a + b * b + c * c), math.sqrt(d * d + e * e + f * f), math.sqrt(g * g + h * h + i * i)
		if lx < 1e-9 or ly < 1e-9 or lz < 1e-9 then rec.model.Parent = nil; return end
		-- a mirrored matrix cannot be a part's turn: mirror its first axis back (its parts' places stay right)
		local sx = lx
		if a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e) < 0 then sx = -lx end
		local turn = CFrame.new(0, 0, 0, a / sx, d / ly, g / lz, b / sx, e / ly, h / lz, c / sx, f / ly, i / lz)
		local rescale = not rec.scale or rec.scale.X ~= lx or rec.scale.Y ~= ly or rec.scale.Z ~= lz
		if rescale then rec.scale = Vector3.new(lx, ly, lz) end
		for k, p in rec.parts do
			local q = rec.pos[k]
			local px, py, pz = q.X, q.Y, q.Z
			local wx, wy, wz = a * px + d * py + g * pz + x, b * px + e * py + h * pz + y, c * px + f * py + i * pz + z
			moving[#moving + 1] = p
			moveTo[#moveTo + 1] = CFrame.new(wx * STUDS, wy * STUDS, wz * STUDS) * turn * rec.rot[k]
			if rescale then
				local s, ax = rec.size[k], rec.axes[k]
				local function along(v) return math.sqrt((lx * v.X) ^ 2 + (ly * v.Y) ^ 2 + (lz * v.Z) ^ 2) end
				p.Size = Vector3.new(math.max(s.X * along(ax[1]) * STUDS, MIN), math.max(s.Y * along(ax[2]) * STUDS, MIN), math.max(s.Z * along(ax[3]) * STUDS, MIN))
			end
		end
		rec.model.Parent = rec.parent
	end

	E.move = function(_, id, a, b, c, d, e, f, g, h, i, x, y, z)
		local rec = objs[id]
		if not rec then return end
		rec.m = { a, b, c, d, e, f, g, h, i, x, y, z }
		rec.dirty = true
	end
	E.tint = function(_, id, r, g, b, er, eg, eb, opacity)
		local rec = objs[id]
		if not rec then return end
		local clear = 1 - opacity
		for k, p in rec.parts do
			local c = rec.col[k]
			local cr, cg, cb = c // 65536 % 256, c // 256 % 256, c % 256
			p.Color = Color3.fromRGB(math.clamp(cr * r + er * 255, 0, 255), math.clamp(cg * g + eg * 255, 0, 255), math.clamp(cb * b + eb * 255, 0, 255))
			local kind = rec.kind[k]
			p.Transparency = if kind == KIND.GLASS then 1 - (1 - 0.55) * opacity elseif kind == KIND.WATER then 1 - 0.7 * opacity else clear
		end
	end
	E.show = function(_, id, on)
		local rec = objs[id]
		if not rec or typeof(rec) ~= "table" or not rec.parts then return end
		on = R.T(on)
		if rec.on == on then return end
		rec.on = on
		if on then rec.dirty = true else rec.model.Parent = nil end
	end
	E.destroy = function(_, id)
		local v = objs[id]
		if v == nil then return end
		objs[id] = nil
		if typeof(v) == "Instance" then v:Destroy() elseif v.model then v.model:Destroy() end
	end
	-- sends this frame's moves to Roblox together
	E.flush = function()
		for id, rec in objs do
			if typeof(rec) == "table" and rec.dirty and rec.on and rec.m then rec.dirty = false; place(rec) end
		end
		if #moving > 0 then
			Workspace:BulkMoveTo(moving, moveTo, Enum.BulkMoveMode.FireCFrameChanged)
			table.clear(moving)
			table.clear(moveTo)
		end
	end

	local cam = Workspace.CurrentCamera
	E.camera = function(_, a, b, c, d, e, f, g, h, i, x, y, z, fov)
		cam = Workspace.CurrentCamera
		if cam.CameraType ~= Enum.CameraType.Scriptable then cam.CameraType = Enum.CameraType.Scriptable end
		cam.CFrame = CFrame.new(x * STUDS, y * STUDS, z * STUDS, a, d, g, b, e, h, c, f, i)
		if cam.FieldOfView ~= fov then cam.FieldOfView = fov end
	end

	-- the light: Roblox's own sun and sky, set by the hour; the game's fog, ambient light and sun colour on top
	local clouds, grade, last = nil, nil, {}
	local function set(inst, k, v) if last[k] ~= v then last[k] = v; inst[k] = v end end
	E.light = function(_, hour, fog, near, far, amb, sun, bright, cloud, rain, flash, film)
		for _, a in Lighting:GetChildren() do if a:IsA("Atmosphere") then a:Destroy() end end -- (it would take over the fog)
		set(Lighting, "ClockTime", hour)
		set(Lighting, "FogColor", colour3(fog))
		set(Lighting, "FogStart", near * STUDS)
		set(Lighting, "FogEnd", far * STUDS)
		local ac = colour3(amb)
		set(Lighting, "OutdoorAmbient", ac)
		set(Lighting, "Ambient", Color3.new(ac.R * 0.6, ac.G * 0.6, ac.B * 0.6))
		set(Lighting, "ColorShift_Top", colour3(sun))
		set(Lighting, "Brightness", 2.2 * bright)
		set(Lighting, "ExposureCompensation", flash * 1.5)
		if not clouds then
			clouds = Workspace.Terrain:FindFirstChildOfClass("Clouds") or Instance.new("Clouds")
			clouds.Parent = Workspace.Terrain
		end
		set(clouds, "Cover", 0.35 + cloud * 0.6)
		set(clouds, "Density", 0.3 + cloud * 0.5)
		if not grade then
			grade = Instance.new("ColorCorrectionEffect")
			grade.Name = "FilmLook"
			grade.Parent = Lighting
		end
		set(grade, "Enabled", film ~= 0)
		set(grade, "Contrast", 0.08)
		set(grade, "Saturation", 0.12)
	end
	E.viewport = function()
		local v = Workspace.CurrentCamera.ViewportSize
		return A({ [0] = math.max(v.X, 1), math.max(v.Y, 1) }, 2)
	end
	E.breathe = function() Boot.breathe() end
	E.heavy = function(_, fn) return Boot.heavy(fn, nil) end
	E.dump = function() return nil end
	E.reset = function()
		for id, v in objs do if typeof(v) == "Instance" then v:Destroy() elseif v.model then v.model:Destroy() end end
		table.clear(objs)
	end
	-- how many Parts are in the world now (for the Output window)
	E.count = function()
		local n = 0
		for _, d in root:GetDescendants() do if d:IsA("BasePart") then n += 1 end end
		return n
	end
	return E
end

return Bridge

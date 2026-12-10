-- Starts the JavaScript runtime inside Roblox and loads the translated game's modules from ModuleScripts.
-- The place (tools/roblox/place.mjs) puts this at ReplicatedStorage.Overlord.Boot, next to:
--   Runtime  the runtime's parts (core, regex, json, globals, webapi, init)
--   Modules  the translated modules, one folder per directory: "js/rpg/combat" is Modules.js.rpg.combat
-- Boot.start() returns R, the runtime; R.import("js/rpg/combat") loads a module and returns its exports.
local RunService = game:GetService("RunService")

local Overlord = script.Parent
local Boot = {}

local R -- the runtime, once started

-- Long work in Roblox must yield now and then, or the script is stopped for running too long. Module loading and
-- other heavy steps call Boot.breathe(), which yields for a frame when the last yield was over 0.1 s ago, but only
-- inside a coroutine that may yield (task.spawn, a script's main thread).
local lastYield = os.clock()
function Boot.breathe()
	if os.clock() - lastYield > 0.1 and coroutine.isyieldable() then
		task.wait()
		lastYield = os.clock()
	end
end

local function findModule(id)
	local inst = Overlord.Modules
	for part in string.gmatch(id, "[^/]+") do
		inst = inst:FindFirstChild(part)
		if inst == nil then return nil end
	end
	if not inst:IsA("ModuleScript") then return nil end
	return inst
end

function Boot.start()
	if R then return R end
	local platform = {}
	function platform.print(level, s)
		if level == "error" or level == "warn" or level == "trace" then warn(s) else print(s) end
	end
	function platform.clock() return os.clock() end
	platform.breathe = Boot.breathe
	function platform.now() return DateTime.now().UnixTimestampMillis end
	-- timers: run from Heartbeat, in due order
	local timers, seq = {}, 0
	local function nowMs() return os.clock() * 1000 end
	function platform.setTimeout(id, fn, ms) seq += 1; timers[id] = { due = nowMs() + math.max(0, ms), fn = fn, seq = seq } end
	function platform.setInterval(id, fn, ms) seq += 1; timers[id] = { due = nowMs() + math.max(1, ms), fn = fn, seq = seq, every = math.max(1, ms) } end
	function platform.clearTimeout(id) timers[id] = nil end
	local drainQueued = false
	function platform.scheduleDrain()
		if drainQueued then return end
		drainQueued = true
		task.defer(function()
			drainQueued = false
			R.runMicrotasks()
		end)
	end
	function platform.fileUrl(file) return "rbxmodule://" .. file end
	function platform.loadModule(id)
		local m = findModule(id)
		if m == nil then error("cannot load module " .. id .. ": no ModuleScript at ReplicatedStorage.Overlord.Modules." .. string.gsub(id, "/", "."), 0) end
		Boot.breathe()
		return require(m)
	end
	local runtime = Overlord.Runtime
	local function load(name) return require(runtime:FindFirstChild(name)) end
	R = require(runtime.init)(platform, load, { "core", "regex", "json", "globals", "webapi" })

	RunService.Heartbeat:Connect(function()
		local now = nowMs()
		for _ = 1, 1000 do
			local bestId, best = nil, nil
			for id, t in timers do
				if t.due <= now and (best == nil or t.due < best.due or (t.due == best.due and t.seq < best.seq)) then bestId, best = id, t end
			end
			if best == nil then break end
			if best.every then best.due += best.every else timers[bestId] = nil end
			local ok, err = xpcall(best.fn, R.traced)
			if not ok then warn("[Overlord] error in a timer: " .. R.S(R.CATCH(err))) end
			R.runMicrotasks()
		end
		R.runMicrotasks()
	end)
	return R
end

-- Turns a Luau table into the runtime's JavaScript form: a list becomes an array, a table with string keys an object.
function Boot.js(v)
	if type(v) ~= "table" then return v end
	if #v > 0 or next(v) == nil then
		local a = R.newArr(0)
		for i, x in ipairs(v) do a[i - 1] = Boot.js(x) end
		return a
	end
	local o = R.O()
	for k, x in v do o[k] = Boot.js(x) end
	return o
end

return Boot

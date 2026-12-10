-- A small stand-in for Roblox Studio's Play button, to run the place's scripts outside Roblox:
--   luaurun studio.luau <manifest.luau> <server|client> [seconds]
-- The manifest (written by tools/roblox/playtest.mjs from the .rbxlx) is the place's instance tree with each script's
-- source in a file. This runs the Scripts (server) or the LocalScripts in StarterPlayerScripts (client) the way Roblox
-- does: each script in its own thread with its own globals, ModuleScripts loaded once by require, task.* and
-- RunService.Heartbeat on a frame loop. It also measures the longest run between yields, since Roblox stops a script
-- that runs too long without yielding. Exits 1 if a script errored or ran too long.
local manifestPath, side, limit = __args[1], __args[2] or "server", tonumber(__args[3] or "600")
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
	ModuleScript = { "LuaSourceContainer" },
}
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
Inst.__index = function(self, k)
	local m = methods[k]
	if m then return m end
	local d = data[self]
	if k == "Name" or k == "ClassName" or k == "Parent" then return d[k] end
	if d.props[k] ~= nil then return d.props[k] end
	local c = methods.FindFirstChild(self, k)
	if c then return c end
	error(tostring(k) .. " is not a valid member of " .. d.ClassName .. " \"" .. methods.GetFullName(self) .. "\"", 2)
end
Inst.__newindex = function(self, k, v)
	local d = data[self]
	if k == "Name" then d.Name = v return end
	if k == "Parent" then error("the playtest stand-in cannot move instances yet", 2) end
	d.props[k] = v
end
Inst.__tostring = function(self) return data[self].Name end

local task = {} -- filled in below
local threadName = setmetatable({}, { __mode = "k" }) -- for messages: which script a thread belongs to
-- signals
local function signal(name)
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
local Players = new("Players", "Players", game)
local playerAdded = signal()
data[Players].props.PlayerAdded = playerAdded
data[Players].props.PlayerRemoving = signal()
data[Players].props.GetPlayers = function() return {} end
function methods.GetService(self, name)
	local s = methods.FindFirstChildOfClass(self, name)
	if s then return s end
	if name == "Workspace" or name == "ReplicatedStorage" or name == "ServerScriptService" or name == "StarterPlayer"
		or name == "ServerStorage" or name == "Lighting" or name == "UserInputService" or name == "TweenService"
		or name == "HttpService" or name == "DataStoreService" or name == "StarterGui" then
		return new(name, name, self)
	end
	error("'" .. tostring(name) .. "' is not a valid Service name", 2)
end
data[game].props.Workspace = methods.GetService(game, "Workspace")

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
	failed = true
	out(string.format("ERROR still running after %d s", limit))
end
out(string.format("%s  Stop: longest run without yielding %.2f s (%s)", stamp(), longest, longestWhere))
__exit(failed and 1 or 0)

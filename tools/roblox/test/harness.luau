-- Runs one translated test file under luaurun (tools/roblox/luaurun.cpp): luaurun harness.luau <runtimeDir> <buildDir> <repoRoot> <testId>
-- Prints "ok <ms> <name>" / "not ok <ms> <name>" lines, indented failure text, and a final "# pass N fail M".
local runtimeDir, buildDir, repoRoot, testId = __args[1], __args[2], __args[3], __args[4]

local clock0 = __clock()
local base = os.time() * 1000
local vt = 0 -- virtual milliseconds added when the event loop skips ahead to a timer
local timers, timerSeq = {}, 0

local function out(s) __write(s .. "\n") end
local platform = {}
function platform.print(_, s) out(s) end
function platform.clock() return __clock() - clock0 + vt / 1000 end
function platform.now() return base + (__clock() - clock0) * 1000 + vt end
function platform.setTimeout(id, fn, ms) timerSeq += 1; timers[id] = { due = platform.now() + math.max(0, ms), fn = fn, seq = timerSeq } end
function platform.setInterval(id, fn, ms) timerSeq += 1; timers[id] = { due = platform.now() + math.max(1, ms), fn = fn, seq = timerSeq, every = math.max(1, ms) } end
function platform.clearTimeout(id) timers[id] = nil end
function platform.readFile(p) return __readfile(p) end
function platform.exists(p) return __exists(p) end
function platform.listDir(p) return __listdir(p) end
function platform.fileUrl(file) return "file://" .. repoRoot .. "/" .. file end
function platform.loadModule(id)
	local chunk, err = __loadfile(buildDir .. "/" .. id .. ".luau")
	if not chunk then error("cannot load module " .. id .. ": " .. tostring(err), 0) end
	return chunk()
end

local function load(name)
	local chunk, err = __loadfile(runtimeDir .. "/" .. name .. ".luau")
	if not chunk then error(err, 0) end
	return chunk()
end
local R = load("init")(platform, load, { "core", "regex", "json", "globals", "webapi", "testlib" })

local uncaught = {}
-- Run microtasks and timers (skipping ahead in virtual time) until `cond()` holds or nothing is left to do.
function platform.drain(cond)
	for _ = 1, 1000000 do
		R.runMicrotasks()
		if cond and cond() then return end
		local bestId, best = nil, nil
		for id, t in timers do
			if best == nil or t.due < best.due or (t.due == best.due and t.seq < best.seq) then bestId, best = id, t end
		end
		if not best then return end
		local now = platform.now()
		if best.due > now then vt += best.due - now end
		if best.every then best.due += best.every else timers[bestId] = nil end
		local ok, err = pcall(best.fn)
		if not ok then uncaught[#uncaught + 1] = err end
	end
end

local loadOk, loadErr = xpcall(function() R.import(testId) end, function(e)
	if type(e) == "string" then return e .. "\n" .. debug.traceback() end
	return e
end)
if not loadOk then
	local e = R.CATCH(loadErr)
	out("not ok 0 (loading " .. testId .. ")")
	out("  " .. string.gsub(R.S(e) .. (if type(e) == "table" and rawget(e, "stack") then "\n" .. rawget(e, "stack") else ""), "\n", "\n  "))
	out("# pass 0 fail 1")
	__exit(1)
end
local pass, fail = R.runTests(function(ok, name, text, ms)
	out(string.format("%s %d %s", if ok then "ok" else "not ok", math.floor(ms + 0.5), name))
	if text then out("  " .. (string.gsub(text, "\n", "\n  "))) end
end)
R.runMicrotasks()
for _, e in uncaught do
	fail += 1
	out("not ok 0 (uncaught error in a timer)")
	out("  " .. (string.gsub(R.S(R.CATCH(e)), "\n", "\n  ")))
end
out(string.format("# pass %d fail %d", pass, fail))
__exit(if fail > 0 then 1 else 0)

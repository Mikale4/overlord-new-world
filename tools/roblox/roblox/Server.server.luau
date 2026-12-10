-- The server's script (ServerScriptService.Overlord). For now it proves the translated game runs on Roblox: it starts
-- the runtime, loads the game's rules and runs tools/roblox/smoke/smoke.mjs, printing each step to the Output window.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Boot = require(ReplicatedStorage:WaitForChild("Overlord"):WaitForChild("Boot"))

task.spawn(function()
	local t0 = os.clock()
	local R = Boot.start()
	print(string.format("[Overlord] runtime started (%d ms)", math.floor((os.clock() - t0) * 1000 + 0.5)))
	local function failed(err)
		local e = R.CATCH(err)
		warn("[Overlord] smoke test failed: " .. R.S(e) .. (if type(e) == "table" and rawget(e, "stack") then "\n" .. rawget(e, "stack") else ""))
	end
	local ok, err = xpcall(function()
		local smoke = R.import("tools/roblox/smoke/smoke")
		print(string.format("[Overlord] the game's rules loaded (%d ms)", math.floor((os.clock() - t0) * 1000 + 0.5)))
		-- smoke() returns a promise: it waits a frame between battle turns and between chunks
		local done = smoke.smoke(nil, function(_, line) print("[Overlord] " .. R.S(line)) end)
		R.M(done, "then", function(_, won) print("[Overlord] smoke test " .. (if R.T(won) then "passed" else "ran, but the party lost")) end, function(_, e) failed(e) end)
	end, R.traced)
	if not ok then failed(err) end
end)

-- The player's script (StarterPlayerScripts.Overlord). It starts the runtime on the device and, for now, shows the
-- title view (tools/roblox/js/title.js): the game's world drawn with Parts, the camera circling E-Rantel at dusk.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Overlord = ReplicatedStorage:WaitForChild("Overlord")
local Boot = require(Overlord:WaitForChild("Boot"))
local Bridge = require(Overlord:WaitForChild("Bridge"))

task.spawn(function()
	local t0 = os.clock()
	local R = Boot.start()
	local function ms() return math.floor((os.clock() - t0) * 1000 + 0.5) end
	print(string.format("[Overlord] runtime started on this device (%d ms)", ms()))
	-- the renderer draws through the bridge: here, the one over Roblox's Instances
	local B
	R.builtins["tools/roblox/js/bridge"] = function() B = Bridge.exports(R, Boot); return B end
	R.builtins["js/render/renderer"] = function() return R.import("tools/roblox/js/renderer") end
	local ok, err = xpcall(function()
		local T = R.import("tools/roblox/js/title")
		print(string.format("[Overlord] the world and renderer loaded (%d ms)", ms()))
		local settings = R.O()
		settings.viewDistance = 3
		local frame = T.title(nil, settings, function(_, line) print("[Overlord] " .. R.S(line)) end)
		local last, reported = os.clock(), false
		while true do
			local now = os.clock()
			local left = frame(nil, math.min(now - last, 0.1))
			last = now
			if left == 0 and not reported then
				reported = true
				print(string.format("[Overlord] %d Parts in the world (%d ms)", B.count(), ms()))
			end
			task.wait()
		end
	end, R.traced)
	if not ok then
		local e = R.CATCH(err)
		warn("[Overlord] the title view failed: " .. R.S(e) .. (if type(e) == "table" and rawget(e, "stack") then "\n" .. rawget(e, "stack") else ""))
	end
end)

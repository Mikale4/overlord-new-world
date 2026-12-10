-- The player's script (StarterPlayerScripts.Overlord). For now it only checks that the runtime starts on the device.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Boot = require(ReplicatedStorage:WaitForChild("Overlord"):WaitForChild("Boot"))

task.spawn(function()
	local t0 = os.clock()
	local R = Boot.start()
	local M = R.import("js/core/math")
	print(string.format("[Overlord] runtime started on this device (%d ms); 1234567 copper is %s", math.floor((os.clock() - t0) * 1000 + 0.5), R.S(M.fmtCoins(nil, 1234567))))
end)

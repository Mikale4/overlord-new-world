-- The player's script (StarterPlayerScripts.Overlord). It starts the runtime on the device and then the game itself, as
-- the web build starts it: the web build's page (index.html and css/game.css, kept in ReplicatedStorage.Overlord.PageFiles)
-- on the web engine (tools/roblox/js/webmain.js), its screens drawn as Roblox GUI objects (WebGui.luau) and its world as
-- Parts (Bridge.luau). The loading screen stays up (with its game) until the world around the title screen is built;
-- until it has gone, the keys and clicks are its game's, not the page's.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ReplicatedFirst = game:GetService("ReplicatedFirst")
local UserInputService = game:GetService("UserInputService")
local StarterGui = game:GetService("StarterGui")
-- the loading screen (put up by ReplicatedFirst.LoadingScreen): told how far along the game is, and when it is ready
local Loading = require(ReplicatedFirst:WaitForChild("Loading"))
Loading.progress(0.04, "Starting the game")
local Overlord = ReplicatedStorage:WaitForChild("Overlord")
local Boot = require(Overlord:WaitForChild("Boot"))
local Bridge = require(Overlord:WaitForChild("Bridge"))
local WebGui = require(Overlord:WaitForChild("WebGui"))
local PageFiles = require(Overlord:WaitForChild("PageFiles"))

-- Tab opens the game's menu, not Roblox's player list
pcall(function() StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.PlayerList, false) end)

task.spawn(function()
	local t0 = os.clock()
	local R = Boot.start()
	local function ms() return math.floor((os.clock() - t0) * 1000 + 0.5) end
	print(string.format("[Overlord] runtime started on this device (%d ms)", ms()))
	Loading.progress(0.08, "Loading the game's code")
	-- the game draws its world through the renderer bridge and its screens through the GUI bridge: here, the ones over
	-- Roblox's Instances
	local B, W
	R.builtins["tools/roblox/js/bridge"] = function() B = Bridge.exports(R, Boot); return B end
	R.builtins["js/render/renderer"] = function() return R.import("tools/roblox/js/renderer") end
	R.builtins["tools/roblox/js/webgui"] = function() W = WebGui.exports(R, Boot); return W end
	local ok, err = xpcall(function()
		-- (long work: its loops wait a frame now and then, so the loading screen's game keeps playing)
		local M = Boot.heavy(function() return R.import("tools/roblox/js/webmain") end)
		print(string.format("[Overlord] the game's code loaded (%d ms)", ms()))
		Loading.progress(0.15, "Starting the game")
		W.listen(nil, false)
		Loading.onLeave(function() W.listen(nil, true) end)
		local opts = R.O()
		opts.touch = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled
		opts.log = function(_, line) warn("[Overlord] " .. R.S(line)) end
		opts.say = function(_, line) print("[Overlord] " .. R.S(line)) end
		local run = Boot.heavy(function() return M.boot(nil, PageFiles.html, PageFiles.css, R.G, opts) end)
		print(string.format("[Overlord] the game started on its title screen (%d ms, %d GUI objects)", ms(), W.count()))
		Loading.progress(0.2, "Building the world")
		local last, reported = os.clock(), false
		while true do
			local now = os.clock()
			run.frame(nil, now - last)
			last = now
			if not reported then
				local r = run.game.r
				local built, left = r.chunks.size, r.left or 1
				Loading.progress(0.2 + 0.8 * built / math.max(1, built + left), string.format("Building the world: %d of %d places", built, built + left))
				if left == 0 then
					reported = true
					print(string.format("[Overlord] %d Parts in the world, %d GUI objects (%d ms)", B.count(), W.count(), ms()))
					Loading.ready()
				end
			end
			task.wait()
		end
	end, R.traced)
	if not ok then
		local e = R.CATCH(err)
		Loading.progress(0, "Something went wrong: see the Output window")
		warn("[Overlord] the game failed: " .. R.S(e) .. (if type(e) == "table" and rawget(e, "stack") then "\n" .. rawget(e, "stack") else ""))
	end
end)

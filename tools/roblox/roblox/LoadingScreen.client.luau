-- ReplicatedFirst.LoadingScreen: runs before the rest of the game has arrived on the device, and puts up the loading
-- screen (ReplicatedFirst.Loading) in place of Roblox's own, until the player's script says the world is ready.
local ReplicatedFirst = game:GetService("ReplicatedFirst")
ReplicatedFirst:RemoveDefaultLoadingScreen()
require(ReplicatedFirst:WaitForChild("Loading")).show()

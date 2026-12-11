-- Snapshots of the loading screen at its moments, for tools/roblox/guiview.mjs to draw:
--   node tools/roblox/playtest.mjs <place> --side client --seconds 120 --endless --inputs tools/roblox/test/loading_shots.luau > out.txt
--   node tools/roblox/guiview.mjs out.txt <dir>
return function(api)
	api.wait(1)
	api.snapshot("1 before playing")
	local field = api.find("PlayerGui.OverlordLoading.Root.Holder.CoinRush")
	if not field then return api.fail("the loading screen is not up") end
	api.click(field)
	-- play for a while, following the nearest coin with the mouse
	local view = field
	for _ = 1, 40 do
		api.move(view.AbsolutePosition.X + view.AbsoluteSize.X * (0.3 + math.random() * 0.4), 300)
		api.wait(0.1)
	end
	api.snapshot("2 playing")
	-- stand still until the purse is lost
	api.move(view.AbsolutePosition.X + view.AbsoluteSize.X * 0.02, 300)
	local over = false
	for _ = 1, 600 do
		api.wait(0.1)
		local card = api.find("PlayerGui.OverlordLoading.Root.Holder.CoinRush.Card")
		if card and card.Visible then over = true break end
	end
	if not over then return api.fail("the run never ended") end
	api.snapshot("3 game over")
	for _ = 1, 1200 do
		local enter = api.find("PlayerGui.OverlordLoading.Root.Foot.Enter")
		if enter and enter.Visible then break end
		api.wait(0.1)
	end
	api.wait(0.2)
	api.snapshot("4 world ready")
end

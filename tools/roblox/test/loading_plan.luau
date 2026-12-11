-- An input plan for the client play-test (playtest.mjs --inputs): plays Coin Rush on the loading screen while the
-- world is built, then goes in when the screen offers it, and checks that the screen leaves.
return function(api)
	api.wait(0.5)
	local root = api.find("PlayerGui.OverlordLoading.Root")
	if not root then return api.fail("the loading screen is not up") end
	api.print("the loading screen is up")
	local field = api.find("PlayerGui.OverlordLoading.Root.Holder.CoinRush")
	local score = api.find("PlayerGui.OverlordLoading.Root.Holder.CoinRush.Score")
	local card = api.find("PlayerGui.OverlordLoading.Root.Holder.CoinRush.Card")
	local enter = api.find("PlayerGui.OverlordLoading.Root.Foot.Enter")
	local status = api.find("PlayerGui.OverlordLoading.Root.Foot.Status")
	api.click(field) -- a click on the field starts a run
	local runs, lastStatus = 1, nil
	for i = 1, 100000 do
		api.press("Left"); api.wait(0.35); api.release("Left")
		api.press("Right"); api.wait(0.35); api.release("Right")
		api.move(140 + (i * 137 % 800), 500); api.wait(0.3)
		local st = api.get(status, "Text")
		if st ~= lastStatus and i % 5 == 0 then api.print(st .. " | " .. api.get(score, "Text")); lastStatus = st end
		if api.get(card, "Visible") then
			api.print("a run ended: " .. api.get(score, "Text"))
			if api.get(enter, "Visible") then break end
			runs += 1
			api.press("Space"); api.wait(0.05); api.release("Space")
		elseif api.get(enter, "Visible") and runs >= 1 and i > 20 then
			api.print("the world is ready mid-run: " .. api.get(score, "Text"))
			break
		end
	end
	api.press("Return"); api.wait(0.05); api.release("Return")
	if api.get(card, "Visible") == false then
		-- mid-run, Return does not leave: the button does
		api.click(enter)
	end
	api.wait(1.5)
	if api.find("PlayerGui.OverlordLoading") then return api.fail("the loading screen did not leave") end
	api.print(string.format("done: %d run(s); the loading screen left", runs))
end

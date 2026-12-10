-- Builds the runtime for translated JavaScript. `load(name)` returns one runtime part (core, regex, json, globals,
-- testlib); `platform` supplies printing, timers, the clock and module loading (see tools/roblox/run_tests.mjs and the
-- Roblox loader).
return function(platform, load, parts)
	local R = { G = {}, platform = platform, builtins = {} }
	for _, name in parts or { "core", "regex", "json", "globals" } do load(name)(R) end
	return R
end

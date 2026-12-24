// The Cleric's advancements and awakenings.
export default `
# ja_priest school:divine dtype:holy
m
prayer_of_mending
Hands on the Wound|h x1.6 r2 regen1:2|They are warm. They are always warm
Stay With Me|h x1.1 r5 shield1:2|He is not asking
Keeps Them Standing|P heal%14|He has a word with each of them, afterwards
Bread and Bandages|P regen%2 hp%7 cover%6|Nobody has ever left his house hungry
Up at Every Bell|P mpregen%4 tenacity%20|Midnight, three, six, nine
mass_protection
Circle of Candles|p a2 regen:4:.05 mdef_up:4|He lights the last one off the first
Not Your Time|h x1.7 r5 fortress1:1|He looked at his list. He looked at you. He crossed something out
sanctuary_of_life
greater_heal
All of You, Hold Hands|h x1.4 a2 r5 cleanse|It is a little embarrassing, and it works
f
Wake, Little One|h x1.3 r5 @haste:1|She blows on your eyelids
White Feather Falls|h x.9 a1 r6|Somebody up there heard
Lift Them|a r5 cleanall regen1:2|Under the arms, and up
Heard in Heaven|P heal%10 mpregen%3|She does not have to raise her voice
battle_hymn
Second Chances|P healed%10 heal%8 fort+4|She believes in them. It is contagious
breath_of_life
Come Back Here|h r4 revive.4|She used your whole name
Light Through the Shutters|s x1.4 a1 holy blind.5:2 @regen:2|Morning, and somebody has put the kettle on
Three Knocks on the Coffin|h r3 revive.7 uses1|She waited. There were four
The Whole Ward Gets Up|h x1.5 a3 r6|And they want their breakfast
Halo Lent|a r5 shield1:3 regen1:3 def_up1:3 mdef_up1:3|She will want it back
# jw_saint school:divine dtype:holy
m
Holds Up the Roof|P heal%20 cover%18|The church was hit twice. He was in it
Wounds on Both Hands|P hardy%30 regen%3 undying|He does not explain them
Nobody Else Today|P heal%14 thrift%20 mpregen%4|He said it to somebody we could not see
Miracle of the Long Night|h x2.4 a4 r7 cleanall|He stood there from dusk till dawn, and nobody died
Heaven's Own Shield|p a5 shield:4 fortress:1 def_up:4:.3|It is as wide as he can stretch his arms
Lay Down Your Swords|d everyone r9 charm.3:1 atk_down1:3:.4|And a number of them do
f
She Has Been There and Back|P undying heal%20|She brought a flower out with her. It has not wilted
Light Leaks Out|P regen%3 inspire%8 dtype:holy:20|Between her fingers, when she sleeps
Bells Without Ropes|P heal%16 mpregen%5|All of them, at once, whenever she comes to town
Rise, All of You|h r6 a2 revive.5 uses1|The birds stopped. And then the ground did
Tears of the Morning|h x1.6 a3 r7 regen1:4 def_up1:3|They fall up
First Light of the World|s x2.6 a3 holy blind.7:2 vs:undead:1.6|It has been on its way since then
# ja_spiritualist school:divine dtype:holy
m
sp_smite
sp_mending
sp_lance
sp_kneeling_ward
sp_patient_faith
sp_hallowed_ground
sp_pillar
sp_sanctuary
sp_binding
sp_wrath
sp_return
sp_sun_verdict
f
sp_courage
sp_rest
sp_quicken
sp_ecstatic_dance
sp_rhythm
sp_joyful_noise
sp_thunder
sp_choral_shelter
sp_discord
sp_anthem
sp_exaltation
sp_battle_psalm
# jw_spirit_sage school:divine dtype:holy
m
sp_fulfilment
sp_unbroken
sp_hallowed
sp_last_judgement
sp_miracle
sp_descent
f
sp_rapture
sp_chorus
sp_swelling
sp_choir
sp_two_edges
sp_exultation
# ja_exorcist school:divine dtype:holy need:hammer
m
Out|m x1.4 holy vs:undead:1.4 vs:demon:1.4|One word, and the mace
Salt Line|g r3 ground:holy:3 def_up:2|He never travels without a sack of it
Name It|d r6 mark.9:3 silence.5:2|They hate that
Iron and Holy Water|P dtype:holy:22 atk%6|He keeps the one in the other
Heard Worse|P tenacity%30 immune:fear fort+4|It told him what his mother is doing now. He told it what its mother did
Broad-Shouldered Faith|P def+3 hp%8 resist:negative:35|Something is generally trying to throw him down the stairs
Bind to the Chair|d r5 root.8:2 atk_down.6:2|There is always a chair
Mace of the Seventh Day|m x1.9 holy def_down.6:3|He is supposed to be resting
Smoke It Out|s x1 a2 r4 holy blind.4:2 burn.4:2|Hyssop, rue and a very long evening
Break the Possession|m x2.6 holy dispel vs:undead:1.3 vs:demon:1.3|There is a noise like a wet sheet tearing
Stand Between|p a2 mdef_up:4:.4 mindward:4 shield:2|It goes through him first. It has never got through him
Drag It Into the Light|m x2 holy r3 pull2 stun.35:1|By the horns, if it has horns
f
The Small Bell|s x1.1 a1 self holy sonic silence.4:1|A small one. They can hear it three valleys away
Candle and Name|d r7 mark.8:2 mdef_down.7:3|She writes it on the wax and lets it burn down
Chalk Circle|p a1 shield:2 mdef_up:3|It has to be all one line
Sees Who Is Standing Behind You|P acc+8 crit+5 mdef+4|She has seen the one that is standing behind you
The Kinder Way|P heal%10 exploit%15|She does ask them first
Silver Under the Tongue|P resist:negative:40 tenacity%25 eva+4|It tastes of thunder
Lullaby for the Unquiet|d r6 sleep.55:2 atk_down.6:2|It was somebody's child, once
Peal|s x1.4 a2 self sonic stun.25:1 vs:undead:1.4|All the way up, and let go of the rope
Burn the Letter|s x1.6 holy burst fester.5:3|That was all that was holding it here
By Bell, by Book|s x2.5 holy vs:undead:1.4 vs:demon:1.4 silence.5:2|She shuts it, and she puts it out
Leave Her Be|h x1.7 r5 cleanall mindward1:3|She did not shout it. The window broke anyway
Long Funeral|s x1.5 a3 holy slow.6:2 def_down.5:3|They follow her out of the house, all of them, quite quietly
# jw_inquisitor school:divine dtype:holy need:hammer
m
The Question|P exploit%28 atk%12|He only ever asks it once
Iron Conscience|P taken%8 tenacity%50 immune:charm immune:fear|It does not bend. He has hung his coat on it
Knows a Lie|P crit+9 ign%18|There is a smell
Verdict and Sentence|m x3.6 holy exec.2 vs:demon:1.4 vs:undead:1.4|He does both, to save everybody's time
Burn the Nest|s x2 a3 holy burn.8:3:12 ground:holy:3|He counts them out. None. Good
Hammer of the Assembly|m x2.4 a2 holy stun.4:1 def_down.6:3|It has forty names on the handle
f
Every Shadow Answers Her|P first+1 acc+10 exploit%22|Yours has just told her everything
White Gloves|P atk%10 heal%14 crit+8|She takes them off beforehand
Nothing Follows Her Home|P resist:negative:75 mpregen%4 eva+6|There is a line at the gate, and they all stop there
Trial of a Thousand Bells|s x1.9 a3 self sonic stun.35:1 silence.5:2|Not one of them is in this world
She Reads Your Heart|s x3 holy perill.18 silence.6:2|It does not take her long
Absolved|p a4 cleanall regen:4 def_up:3 mindward:4|All right. All of you. Up you get
`;

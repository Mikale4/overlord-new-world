// The Cleric's advancements and awakenings.
export default `
# ja_priest school:divine dtype:holy
m
prayer_of_mending
Hands on the Wound|h x1.6 r2 regen1:2|They are warm. They are always warm
Stay With Me|h x1.1 r5 shield1:2 me>~def_up:2|He is not asking
Keeps Them Standing|P heal%14|He has a word with each of them, afterwards
Bread and Bandages|P regen%2 hp%7 cover%6|Nobody has ever left his house hungry
Up at Every Bell|P mpregen%4 tenacity%20 every3>free|Midnight, three, six, nine
mass_protection
Circle of Candles|p a2 regen:4:.05 mdef_up:4 then>&ward_negative:2|He lights the last one off the first
Not Your Time|h x1.7 r5 fortress1:1|He looked at his list. He looked at you. He crossed something out
sanctuary_of_life
greater_heal
All of You, Hold Hands|h x1.4 a2 r5 cleanse crowd>&shield:1|It is a little embarrassing, and it works
Broad Back, Low Voice|P hp%7 matelow>~shield:2|You can hear it through a door
Soup on the Stove|P mend.5>~regen:2|He has never once made it for one
Seven Hundred Names|P matefall>empower:3,&hp10|He says them all, before he sleeps
f
Wake, Little One|h x1.3 r5 @haste:1 then>~cool1|She blows on your eyelids
White Feather Falls|h x.9 a1 r6 then>&mindward:2|Somebody up there heard
Lift Them|a r5 cleanall regen1:2|Under the arms, and up
Heard in Heaven|P heal%10 mpregen%3 mend>mp3|She does not have to raise her voice
battle_hymn
Second Chances|P healed%10 heal%8 fort+4|She believes in them. It is contagious
breath_of_life
Come Back Here|h r4 revive.4 then>~bless:3|She used your whole name
Light Through the Shutters|s x1.4 a1 holy blind.5:2 @regen:2|Morning, and somebody has put the kettle on
Three Knocks on the Coffin|h r3 revive.7 uses1 then>~soon50|She waited. There were four
The Whole Ward Gets Up|h x1.5 a3 r6 then>&atk_up:2|And they want their breakfast
Halo Lent|a r5 shield1:3 regen1:3 def_up1:3 mdef_up1:3|She will want it back
Leaves a Candle|P heal%6 full>&hp3|It is for whoever is late
Warm Milk and Honey|P mend.4>~cleanse|You are nine years old again, for a moment
Sings While She Folds|P every3>&bless:1|The sheets come out whiter
# jw_saint school:divine dtype:holy
m
Holds Up the Roof|P heal%20 cover%18 matelow>~purge,~shield:2|The church was hit twice. He was in it
Wounds on Both Hands|P hardy%30 regen%3 undying|He does not explain them
Nobody Else Today|P heal%14 thrift%20 mpregen%4|He said it to somebody we could not see
Miracle of the Long Night|h x2.4 a4 r7 cleanall then>&shield:3 night>&regen:4|He stood there from dusk till dawn, and nobody died
Heaven's Own Shield|p a5 shield:4 fortress:1 def_up:4:.3|It is as wide as he can stretch his arms
Lay Down Your Swords|d everyone r9 charm.3:1 atk_down1:3:.4|And a number of them do
Carries You All|p a4 shield:3 guarded:1 then>&hp10|He did put one of you down, to open the gate
Bread, Broken|h x1.7 a3 r6 then>&sp15,&mp10|There was a great deal of it, in the end
Stands in the Doorway|b fortress:2 then>!root:1,&shield:2|The night looked at him, and went round
f
She Has Been There and Back|P undying heal%20|She brought a flower out with her. It has not wilted
Light Leaks Out|P regen%3 inspire%8 dtype:holy:20|Between her fingers, when she sleeps
Bells Without Ropes|P heal%16 mpregen%5 mend>&mp3|All of them, at once, whenever she comes to town
Rise, All of You|h r6 a2 revive.5 uses1 then>&bless:3|The birds stopped. And then the ground did
Tears of the Morning|h x1.6 a3 r7 regen1:4 def_up1:3 then>&mdef_up:3|They fall up
First Light of the World|s x2.6 a3 holy blind.7:2 vs:undead:1.6 night>x1.25|It has been on its way since then
Snow, in the Shape of Wings|p a4 regen:4:.08 then>&ward_fire:3,&ward_negative:3|It did not melt, and it was not cold
The Bell Rings Itself|s x1.8 a3 self holy hit>!atk_down:3 many>&hp8|Nobody had touched the rope since autumn
Kissed on the Forehead|a r6 shield1:4 atk_up1:4:.35 then>~purge,~haste:1|You will be told about it all your life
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
Beads Worn Flat|P mend.4>&mindward:1 heal%4|He has been round them nine thousand times. He could not tell you what for. They could
Eats With the Dead|P callfall>&sp5 matefall>&regen:3|There is always a bowl more than there are people. It is always empty after
Answers Before the Bell|P start>&ward_negative:3|He was already on the step, with his sleeves rolled up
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
Ribbon Round the Bell-Rope|P bless>&sp3|A new one for every wedding. It is nearly all ribbon now
Foot Will Not Keep Still|P moved3>&acc_up:1,&mp2|She has been asked to stop. She has been asked again, more nicely, to go on
Laughs in the Graveyard|P foefall>&hp3 night%4|She says that they are glad of the company, and you do wonder who is she looking at
# jw_spirit_sage school:divine dtype:holy
m
sp_fulfilment
sp_unbroken
sp_hallowed
sp_last_judgement
sp_miracle
sp_descent
Walks Out Onto the Water|b mindward:5 regen:5:.08 then>&cleanse,!slow:2|There was a boat. He had forgotten about the boat
Ten Thousand Candles, One Breath|s x2.5 a3 r9 holy grave>x1.35 many>&hp10|He blew, and every one of them lit
Bows to What You Were|s x3 r9 holy half>x1.35 hit>strip,!atk_down:3|It went out of you with a sigh. It had not been a good tenant
f
sp_rapture
sp_chorus
sp_swelling
sp_choir
sp_two_edges
sp_exultation
Dances the Rain In|p a6 regen:4 haste:2 then>&cleanse,!wet:3|It took her all the morning, and four villages came out to help
Hymn With No Words Left|h x1.9 a5 r8 cleanall then>&empower:3,&mp12|They had worn off. It was still a very good tune
Shouts the Roof Off|s x2.6 a3 self sonic crowd>x1.3 hit>!silence:2,!def_down:2|For joy. It came down in the next parish, the right way up
# ja_exorcist school:divine dtype:holy need:hammer
m
Out|m x1.4 holy vs:undead:1.4 vs:demon:1.4 night>x1.3|One word, and the mace
Salt Line|g r3 ground:holy:3 def_up:2|He never travels without a sack of it
Name It|d r6 mark.9:3 silence.5:2|They hate that
Iron and Holy Water|P dtype:holy:22 atk%6 hit.4>dmg30:holy|He keeps the one in the other
Heard Worse|P tenacity%30 immune:fear fort+4|It told him what his mother is doing now. He told it what its mother did
Broad-Shouldered Faith|P def+3 hp%8 resist:negative:35|Something is generally trying to throw him down the stairs
Bind to the Chair|d r5 root.8:2 atk_down.6:2|There is always a chair
Mace of the Seventh Day|m x1.9 holy def_down.6:3|He is supposed to be resting
Smoke It Out|s x1 a2 r4 holy blind.4:2 burn.4:2|Hyssop, rue and a very long evening
Break the Possession|m x2.6 holy dispel vs:undead:1.3 vs:demon:1.3|There is a noise like a wet sheet tearing
Stand Between|p a2 mdef_up:4:.4 mindward:4 shield:2|It goes through him first. It has never got through him
Drag It Into the Light|m x2 holy r3 pull2 stun.35:1|By the horns, if it has horns
Salt in Every Pocket|P near.35>!root:1 resist:negative:15|His coat hangs badly
Coughs in Church|P bane:undead:10 kill>nova35:holy|It frightens them more than the hymn
Holds the Lantern Low|P night%8 step>!blind:1|That is where they put their feet
f
The Small Bell|s x1.1 a1 self holy sonic silence.4:1|A small one. They can hear it three valleys away
Candle and Name|d r7 mark.8:2 mdef_down.7:3|She writes it on the wax and lets it burn down
Chalk Circle|p a1 shield:2 mdef_up:3|It has to be all one line
Sees Who Is Standing Behind You|P acc+8 mdef+4 cursed>dmg40:holy|She has seen the one that is standing behind you
The Kinder Way|P heal%10 exploit%15|She does ask them first
Silver Under the Tongue|P resist:negative:40 tenacity%25 cursed.4>pass|It tastes of thunder
Lullaby for the Unquiet|d r6 sleep.55:2 atk_down.6:2|It was somebody's child, once
Peal|s x1.4 a2 self sonic stun.25:1 vs:undead:1.4|All the way up, and let go of the rope
Burn the Letter|s x1.6 holy burst fester.5:3|That was all that was holding it here
By Bell, by Book|s x2.5 holy vs:undead:1.4 vs:demon:1.4 silence.5:2|She shuts it, and she puts it out
Leave Her Be|h x1.7 r5 cleanall mindward1:3|She did not shout it. The window broke anyway
Long Funeral|s x1.5 a3 holy slow.6:2 def_down.5:3|They follow her out of the house, all of them, quite quietly
Asks Its Name|P start>!mdef_down:3,!mark:3|It told her. They always do
Red Thread on the Wrist|P tenacity%14 cursed>shield:1|The knot is on the inside
Talks to the Empty Chair|P kill>mp8,&mindward:2|It is only fair to hear both sides
# jw_inquisitor school:divine dtype:holy need:hammer
m
The Question|P exploit%28 atk%12 cursed>next40|He only ever asks it once
Iron Conscience|P taken%8 tenacity%50 immune:charm immune:fear|It does not bend. He has hung his coat on it
Knows a Lie|P ign%18 foebuff>strip|There is a smell
Verdict and Sentence|m x3.6 holy exec.2 vs:demon:1.4 vs:undead:1.4|He does both, to save everybody's time
Burn the Nest|s x2 a3 holy burn.8:3:12 ground:holy:3|He counts them out. None. Good
Hammer of the Assembly|m x2.4 a2 holy stun.4:1 def_down.6:3|It has forty names on the handle
Nailed to the Church Door|m x2.4 holy root1:1 ill>x1.3 hit>!silence:1|There were ninety-four of them. He had brought ninety-five nails
Confess|d a2 r6 fear.6:2 then>strip,!def_down:3|He did not raise his voice
Cold Iron, Hot Iron|m x1.3 *2 fire vs:demon:1.4 burn>x1.3 kill>&next30|He lets you choose the order
f
Every Shadow Answers Her|P first+1 acc+10 exploit%22|Yours has just told her everything
White Gloves|P atk%10 heal%14 bless>dmg50:holy|She takes them off beforehand
Nothing Follows Her Home|P resist:negative:75 mpregen%4 spelled>&mindward:2,mp6|There is a line at the gate, and they all stop there
Trial of a Thousand Bells|s x1.9 a3 self sonic stun.35:1 silence.5:2|Not one of them is in this world
She Reads Your Heart|s x3 holy perill.18 silence.6:2|It does not take her long
Absolved|p a4 cleanall regen:4 def_up:3 mindward:4|All right. All of you. Up you get
Little Silver Hammer|m x2.6 holy hit>wither8:def:3 vs:undead:1.4|It is the one from the vestry
Closes the Book on You|s x2.5 r7 holy half>x1.4 kill>&cleanse|Softly. She is not cross
Veil Down|b mdef_up:4:.5 mindward:4 empower:3 then>ward_negative:4,pass|She would rather not be recognised
`;

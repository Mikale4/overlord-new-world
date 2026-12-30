// The Knight's advancements and awakenings.
export default `
# ja_paladin
m
smite_evil
Shield of the Faithful|p a2 def_up:3:.3 mdef_up:3:.3 then>&ward_negative:3|He says the words quietly. The light is not quiet
Consecrated Ground|m x1.1 a1 self holy need:melee @regen:2|He plants the sword, and the ground remembers something
aura_courage
Oath of the Wall|P cover%15 def+3 when:armoured|Whoever is behind him may sit down
Blessed Plate|P resist:negative:35 resist:holy:20 hp%6|A priest wrote on the inside of it
lay_on_hands
Wrath Kept Waiting|m x1.9 holy vs:undead:1.4 vs:demon:1.4 still>x1.25|He has been patient. That was the warning
Stand Behind Me|p a3 shield1:2 taunt:1 me>&regen:2|He says it to all of them at once
judgement
Pillar of Dawn|m x1.8 a2 self holy blind.4:2|Morning, wherever he is standing
Not While I Stand|b fortress:2 taunt1:2 regen:3 then>!atk_down:2|He has said it before. It has always been true
Polishes It Nightly|P mdef+5 spelled>dmg40:holy|You can see your face in it. That is part of the lesson
Two Hours on His Knees|P heal%8 still>&hp3|The stone has two dips in it
Will Not Be Hurried|P tenacity%20 every3>&cleanse|You may shout
f
oathstrike
Bright Edge|m x1.3 holy @flameblade:3|A white line down the length of the blade
Charge of the First Light|m x1.5 c5 holy blind.4:2 run>&bless:2|She rides the sunrise in
Zeal|P atk%9 dtype:holy:15|She has not slept since the vow, and does not miss it
Blade Blessing|P heal%8 when:melee hit.35>&hp3|Kissed once on the crossguard each morning
aura_of_resolve
divine_favor
Sword of Mercy|m x1.7 holy steal.35|It closes one wound as it opens another
Sing the Charge|p a3 atk_up:3 haste:1 open>&mindward:3|A hymn, at a gallop
Radiant Cleave|m x2.2 a1 holy|One stroke, three shadows
Sentence Passed|m x2.7 holy vs:undead:1.4 vs:demon:1.4 crit15|She reads it out, and then she carries it out
martyrs_ward
Hair in a Braid, Sword in a Hand|P atk%6 mate.35>next30|There was a time for ribbons
Answered Prayer|P healed%10 matelow>~hp15|She did say please
First Through the Breach|P opener%12 kill>&bless:2|The saint on her banner was, too
# jw_crusader
m
Bastion of Heaven|P hp%14 cover%20 taken%6|There is a wall in him, and somebody painted angels on it
Vow Unbroken|P undying immune:fear fort+8|He promised he would get up. So he does
Relic Bearer|P resist:negative:50 heal%15 thorns%15|There is a fingerbone in the pommel
Kingdom Come|m x2.6 a2 self holy stun.35:1|The gates are only open for a moment
Shield the World Hides Behind|p a4 fortress:2 regen:3|It was never meant for one man
Hammer of the Last Prayer|m x3.4 holy vs:undead:1.5 vs:demon:1.5 stun.4:1|Amen
Tower With a Heartbeat|b def_up:4:.5 mdef_up:4:.5 then>&regen:3|They thought it was a building
Bring Him Here|m x2 r3 holy pull2 hit>!taunt:2 pack>x1.3|He only wants a word
Hands Laid on All of You|h x1.6 a2 r4 cleanse then>&ward_negative:3|One at a time. He has the patience
f
Wings on Her Back|P move+1 dtype:holy:25 moved4>next30|Only when the light is behind her
Heaven's Own Edge|P atk%16 finisher%20|It has not needed a whetstone since the vow
The Song Does Not Stop|P killheal%12 regen%2 inspire%8|She started it at the gate. It is a long hymn
Lance of the Morning Host|m x2.9 l7 holy ign.4|A road of light, and she is already at the end of it
Seven Bright Strokes|m x.55 *7 holy|One for every gate of heaven
Holy War|p a5 atk_up:4:.35 haste:2 mindward:4|She lifts the banner, and they forget to be afraid
Gold on the Wind|m x2.4 c8 holy blind.5:2 kill>&haste:1|You will hear the hooves first
Vow, Spoken Aloud|b atk_up:4:.4 haste:2 then>&mindward:4|It gets shorter every year
Clean Cut Through Shadow|m x2.6 holy dispel vs:undead:1.4 ill>x1.2|There was nothing behind it after all
# ja_dark_knight
m
drain_strike
Blood Toll|m x1.9 hp.08 slash|He pays first. You pay more
Open Vein|b hp.12 atk_up:4:.4 then>nova50:negative|Black, and slow, and down the length of the blade
blood_price
Armour That Drinks|P when:armoured drain%8 def+2|It was dry when he bought it
Scarred Within|P hardy%35 fort+4 hurt.25>atk_up:2:.2|The worst of them do not show
soul_rend
Leech Cleave|m x1.4 a1 steal.4|A red arc, and it runs uphill
Black Communion|h self x2 @atk_up:2:.25 grave>empower:3|He drinks from the cut in his own hand
Pound of Flesh|m x2.8 hp.1 steal.3 kill>grow5:atk:3|He knows exactly what it weighs
Grave Between Us|m x1.8 a1 self negative @shield:2|The first of you is standing in it
blood_frenzy
Teeth in the Gauntlet|P dmg+3 hit.3>leech3|It is his glove. It eats what it likes
Sleeps in the Saddle|P tenacity%18 half>regen:2|The horse does not sleep at all
Debt Never Closed|P avenge%25 matefall>nova60:negative|It is written on the inside of the breastplate
f
dread
Walk Slowly|d a1 r4 fear.45:2 slow.7:2 then>stretch1|She does not hurry. She has never had to
Cold Iron Smile|m x1.4 atk_down.7:3 fear>x1.5|It is the last polite thing she does
dark_presence
Fear Has Weight|P exploit%22 pres%12|They all bow a little. They do not know they are doing it
Widow's Plate|P thorns%25 def+3 when:armoured|Everything about her has an edge
terrorize
Harvest of Knees|m x1.5 a1 root.5:1 bleed.5:3|Down here, where she can hear you
Whisper to the Brave|d r5 fear.7:2 def_down1:3:.3 then>rob|One sentence. Nobody ever repeats it
Kneel|m x2.3 a1 fear.5:2|It is not a request
Nightmare Stroke|m x2.6 perill.2|It lands where you were already afraid
Pale Procession|d everyone r8 atk_down1:3:.25 fear.2:1|Behind her, slowly, everybody you ever wronged
Black Veil, Black Mail|P mdef+5 foecast>!atk_down:1|She dressed for yours
Enjoys the Quiet|P finisher%16 kill>!silence:2|It came on quite suddenly
Nails Down the Slate|P curse>!slow:1 ail%8|Everybody in the row sat up
# jw_executioner
m
Paid in Full|P drain%12 killheal%15|The ledger is red on both sides
Block and Axe|P finisher%40 crit+6|He carries his own block. It is worn in the middle
Blood Runs Uphill|P laststand%50 regen%2|It is on its way back to him already
The Red Hour|m x3 hp.15 a1 steal.35 kill>rise:skeleton:3|He opens the hour with his own arm
Off With It|m x2.6 exec.35 vs:human:1.2|He asks you to lift your chin
Everything He Has Left|b hp.25 atk_up:3:.7 regen:4:.08|He turns out his pockets. It is all blood
The Long Queue|m x1.7 l6 bleed.7:3 kill>ready|You may take a number
Hold Out Your Neck|d r5 root1:1 def_down1:3:.4 then>surecrit|He asks everybody nicely, once
Cup Under the Drip|h self x2.4 atk_up:3:.35 grave>next40|Waste is a sin
f
Her Shadow Arrives First|P pres%25 inspire%6 exploit%25|It comes round the corner and waits for her
Queen of the Scaffold|P finisher%35 tenacity%30|She has never once looked away
Nobody Screams Twice|P crit+9 critdmg+40|She is quick. That is the only kindness in her
Field of Bent Heads|m x2.2 a2 self fear.6:2 fear>x1.4|The wheat does it too
Last Thing You See|m x3.4 blind1:2 perill.15|Black gauntlet, grey sky
Death Reads the Names|d everyone r9 fear.4:2 mark.8:3 atk_down.8:3|She has the list. You are on it
Procession of One|b def_up:3:.45 then>!taunt:2,!fear:1|The street was empty before she turned into it
Unlace the Collar|m x2.5 silence.6:2 bleed>leech8|It is easier for both of you
Bell at the Wrong Hour|d a2 r7 slow1:2 atk_down.7:3 grave>late30|You counted thirteen. So did she
# ja_defender
m
Hit Me Instead|b taunt:2 def_up:3:.4 guard:2:.4|He knocks on his own shield
Shield Like a Door|m x1.6 push2 stun.35:1 need:shield blunt @def_up:1|It opens outward
Spiked Rim|m x1.2 a1 bleed.6:3 need:shield @def_up:1|He filed it himself
Unhurt, Thank You|P taken%8 def+4|He looks down to check, out of politeness
Every Blow Costs|P thorns%30 counter%12|Yours, he means
Wide Shoulders|P hp%12 trait:zoc|The corridor is full. It is full of him
Anvil and You|m x1.9 def_down.7:2:.3 @def_up:2|The anvil is the shield. You can work out the rest
Dig the Heels In|b fortress:2 regen:2 then>steady|There are two grooves where he was standing
Shove the Line|m x1.3 a2 self push2 crowd>def_up:2|All of you. One step. No, further
Broken Upon Him|b fortress:2 guard:3:.8 taunt1:2 then>ward_pierce:2|Waves do this, too, against rocks
Falling Portcullis|m x2.5 root1:1 slow.7:2|Down it comes. You are on the wrong side
The Counterweight|m x2.2 a1 self stun.35:1 @shield:2|What went into the shield comes out of it
Dents, With Dates|P hardy%18 hurt>grow1:def:8|Ask him about the big one
Eats Standing Up|P regen%2 still>sp6|He has not turned his back since spring
Elbow Behind It|P when:shield near.35>push1,dmg30|It is not only for hiding behind
f
Cover Them All|p a2 def_up:3:.35 @taunt:1|She counts heads first
My Shield, Your Back|a r3 shield1:3 def_up1:3:.3|She walks backwards so she can watch you
Intercept|a r4 guarded1:3 again|She is already there
Everyone Goes Home|P cover%22 hp%5|She says it before every battle, by name
Medic's Mail|P heal%15 regen%2 when:armoured|There are bandages behind the breastplate
Steady Voice|P inspire%7 tenacity%30|It never goes up at the end
Bind and Hold|h x1.7 r2 cleanse @def_up:2|Teeth, a strip of cloth, a knot
Ring of Shields|p a2 shield1:3 then>&cleanse|One shield. It goes all the way round
Not This One|m x1.5 taunt1:3 atk_down.7:2|She steps on the end of your spear
Nobody Falls Today|p a3 fortress:1 regen:3 cleanall|She has decided
Shelter|p a2 regen:4:.08 def_up:4 mdef_up:4|It is raining arrows. It is dry in here
Wall That Walks|m x2 c4 push2 @shield:3|She took it with her
Counts Heads|P cover%7 mate.3>~shield:1|She gets the same number every night. She counts again
Sensible Boots|P tenacity%16 moved3>&def_up:1|You would be amazed what loses a war
Blankets for Everybody|P resist:cold:25 start>&shield:2|One of them is on fire. It is that sort of war
# jw_aegis
m
Older Than Siege|P hp%20 def+10 when:armoured|Three armies have tried. He remembers their flags
Return to Sender|P thorns%50 counter%15 far>dmg50|Everything gets sent back, with interest
Heart of the Fortress|P undying taken%10|There is a small lamp in it that nobody has put out
Collapse the Gate|m x3.2 a1 stun.5:1 push1 many>&atk_up:2|He was holding it up
Immovable|b fortress:3 guard:4:1 taunt1:3 then>!root:1|You may begin
Weight of the Whole Wall|m x3 a2 self blunt def_down.7:3:.35 gilt>x1.35|He sets it down
Lean|m x2 c4 push3 hit>!def_down:3 gilt>push2|He put his shoulder to you, and thought of home
Rust Is Just the Outside|h self x2.5 cleanall then>grow6:def:4|There is a very great deal of him under it
The Gap Is Closed|p a3 def_up:4:.4 guard:2:.6 crowd>&fortress:1|He is standing in it
f
Mother of Shields|P cover%30 heal%15|She has carried everybody here at least once
Where War Walks Round|P regen%3 inspire%10 tenacity%40|There is a circle around her that war walks round
The Vow of the Gate|P undying hp%14|She said they would not get past. They heard her
Roof Against the Sky|p a5 fortress:2 shield1:4|It was going to fall. Let it
Take My Strength|p a4 regen:4:.1 atk_up:4:.25 cleanall|She gives it away. There is always more
Closed Is the Way|m x2.4 a2 self root1:2 atk_down.8:3 many>shield:2|She draws a line with her heel
Here Is My Shield|a r5 fortress1:2 regen1:3 then>~swap|She has another. She does not have another you
Hush, I Have You|h x1.8 a2 r5 cleanall then>&shield:1|The arrows went on for some time
Doorstep|m x2.2 blunt push2 @shield:3 live>!root:1|You are on the wrong side of it
`;

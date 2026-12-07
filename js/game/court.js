// An audience at court, walked into (rpg/court.js has the rules). When the King or the Emperor agrees to receive you,
// the gates open: the castle's portcullis, the doors behind it and the palace doors in Re-Estize; the garden gate and
// the pavilion doors in Arwintar (world/reestize.js, world/arwintar.js courtMeta). A guard waiting outside leads you
// in, through the grounds, to the throne room's doors; the ruler sits on the throne with the court about him, and when
// you come up the carpet to the foot of the dais he speaks to you. Afterwards you can speak to the people of the
// court, and go: walk out of the grounds, or ask the guard to see you out, or stay too long and be seen out, and the
// gates shut behind you.
//
// Nothing is saved while an audience is on (Game.save refuses). The gates are opened in the world's edits only for as
// long as it lasts, and when it ends they are shut again and those edits forgotten, so no save ever holds them open.
import { presetModel } from '../render/models.js';
import * as CT from '../rpg/court.js';
import * as NZ from '../rpg/nazarick.js';
import * as CAR from '../rpg/careers.js';
import { HOUR } from '../sim/time.js';
import { moveBody } from './physics.js';
import * as CV from './convo.js';

const C = (v) => (Number.isInteger(v) ? v + 0.5 : v); // a spot on a block stands in its middle
const STAY = 2 * HOUR; // how long you may linger at court after the audience
const NOBLE_COLS = [0x5a1a2a, 0x2a3a5a, 0x3a4a2a, 0x5a3a1a, 0x4a2a4a, 0x6a5a3a];

// What the court says to you, if you go up to them. [name, before the audience, after it]
const FOLK = {
  capital: {
    gazef: ['Gazef Stronoff', 'Gazef Stronoff watches your hands, and says nothing until the King has spoken.', '"His Majesty is a good man," Gazef says quietly, without looking away from the room. "Better than this court deserves. If you serve anyone here, serve him."'],
    renner: ['Princess Renner', 'The princess smiles at you, and puts a finger to her lips: not before her father has spoken.', null],
    climb: ['Climb', 'The young soldier behind the princess stands very straight and stares at nothing.', '"I am only Her Highness\'s guard." He flushes. "Please, speak to her, not to me."'],
    guard: ['Royal Guard', 'The guardsman stares straight ahead through the slit of his helm.', 'The guardsman stares straight ahead through the slit of his helm.'],
    noble: ['A noble', 'A noble in a fur collar looks you up and down, and murmurs something to the man beside him that makes him laugh.', null],
  },
  arwintar: {
    baziwood: ['Baziwood Peshmel', 'The big knight at the foot of the dais grins at you, and shakes his head: wait.', '"His Majesty liked you," the big knight says. "Or he didn\'t. You never know with him until later." He grins. "That\'s what makes it fun. Baziwood Peshmel. No long name, like the others: I was a commoner before His Majesty made me a knight, and I\'m still one, really."'],
    nimble: ['Nimble Arc Dale Anoch', 'The slim knight at the foot of the dais does not take his eyes off you.', '"Nimble Arc Dale Anoch, of the Four Imperial Knights." A precise little bow. "His Majesty raised my family from barons to counts. I would do anything he asked of me. Do remember that, if you ever think of doing something he would not like."'],
    fluder: ['Fluder Paradyne', 'The old man in the blue robe looks at you as if you were a book he has already read.', '"Tell me," the old man says, leaning on his staff, "have you ever seen a spell of the sixth tier? Of the seventh?" He watches your face. "No. Nobody alive has, but me, and I have never seen anything higher." For a moment he looks very old indeed. "Two hundred years, and I have never seen anything higher."'],
    guard: ['Imperial Knight', 'The knight stares straight ahead.', 'The knight stares straight ahead.'],
    noble: ['An official', 'An Imperial official in sober blue glances up from a sheaf of papers, and back down.', null],
  },
};

export class CourtAudience {
  constructor(g, region) {
    this.g = g; this.region = region; this.M = g.world.plan.meta.court;
    this.ents = []; this.opened = []; this.stage = 'usher'; this.doneAt = null;
  }
  get S() { return this.g.S; }
  get capital() { return this.region === 'capital'; }

  // ------------------------------------------------------------------ the gates
  open() {
    const w = this.g.world;
    for (const c of this.M.gates) { if (w.getBlock(c.x, c.y, c.z) !== c.b) continue; w.setBlock(c.x, c.y, c.z, 0, true); this.opened.push(c); }
    this.g.sfx?.('door');
  }
  shut() {
    const w = this.g.world;
    for (const c of this.opened) { w.setBlock(c.x, c.y, c.z, c.b, false); w.edits.delete(c.x + c.z * w.X + c.y * w.X * w.Z); }
    this.opened = [];
  }

  // ------------------------------------------------------------------ the court
  put(preset, at, o = {}) {
    const g = this.g, model = presetModel(preset, { seed: o.seed || 'court_' + preset, look: o.look });
    const e = g.entities.makeEnt('scene', model, C(at.x), at.y + (o.dy || 0), C(at.z), {
      yaw: at.yaw ?? 0, name: o.name || preset, talkable: true, reach: o.reach || 3.2,
      court: { id: o.id || preset, label: o.talk || `Speak to ${o.name || preset}` }, update: (e, dt) => this.tick(e, dt),
    });
    e.state = o.state || 'idle'; e.cid = o.id || preset; e.kind2 = o.kind || o.id || preset;
    this.ents.push(e);
    return e;
  }
  find(id) { return this.ents.find((e) => e.cid === id); }
  clear() { for (const e of this.ents) this.g.entities.remove(e); this.ents = []; }
  spawn() {
    this.clear();
    const S = this.S, M = this.M, sp = M.spots;
    if (this.capital) {
      this.put('ramposa', M.throne, { id: 'ruler', name: 'King Ramposa III', state: 'sit', dy: 1.47, reach: 5.5 });
      if (CT.gazefAlive(S)) this.put('gazef', sp.gazef, { id: 'gazef', name: 'Gazef Stronoff' });
      this.put('renner', sp.renner, { id: 'renner', name: 'Princess Renner' });
      this.put('climb', sp.climb, { id: 'climb', name: 'Climb' });
      sp.guards.forEach((s, i) => this.put('royal_guard', s, { id: 'guard' + i, kind: 'guard', name: 'Royal Guard', seed: 'court_rg' + i }));
      sp.nobles.forEach((s, i) => this.put('courtier', s, { id: 'noble' + i, kind: 'noble', name: 'A noble', talk: 'Speak to the noble', seed: 'court_cap_noble' + i, look: { sex: i % 3 === 2 ? 'f' : 'm', armorCol: NOBLE_COLS[i % NOBLE_COLS.length] } }));
      this.put('royal_guard', M.usher, { id: 'usher', name: 'Royal Guard', talk: 'Speak to the Royal Guard', seed: 'court_usher' });
    } else {
      this.put('jircniv', M.throne, { id: 'ruler', name: 'Emperor Jircniv', state: 'sit', dy: 1.47, reach: 5.5 });
      this.put('baziwood', sp.baziwood, { id: 'baziwood', name: 'Baziwood Peshmel' });
      this.put('nimble', sp.nimble, { id: 'nimble', name: 'Nimble Arc Dale Anoch' });
      if (CT.fluderAtCourt(S)) this.put('fluder', sp.fluder, { id: 'fluder', name: 'Fluder Paradyne' });
      sp.guards.forEach((s, i) => this.put('imperial', s, { id: 'guard' + i, kind: 'guard', name: 'Imperial Knight', seed: 'court_ik' + i }));
      sp.nobles.forEach((s, i) => this.put('courtier', s, { id: 'noble' + i, kind: 'noble', name: 'An official', talk: 'Speak to the official', seed: 'court_arw_noble' + i, look: { sex: i % 2 ? 'f' : 'm', armorCol: [0x26306e, 0x2a2a34, 0x3a3a4a, 0x1a2250][i % 4] } }));
      this.put('imperial', M.usher, { id: 'usher', name: 'Imperial Knight', talk: 'Speak to the Imperial Knight', seed: 'court_usher' });
    }
  }

  // ------------------------------------------------------------------ talk
  say(title, text, opts = [{ label: 'Continue' }]) {
    const g = this.g;
    g.mode = 'scene';
    g.input?.clearMove?.();
    g.ui.openScene({ title, text, opts: opts.map((o) => ({ ...o, fn: () => { g.ui.closeScene(); if (g.mode === 'scene') g.mode = 'explore'; o.fn?.(); } })) });
  }

  // ------------------------------------------------------------------ the audience, from the gate to the throne
  start() {
    const P = this.g.player.body.pos;
    this.from = { x: P.x, z: P.z }; // where you were when you were granted it
    this.open();
    this.spawn();
    this.lead(this.M.path);
    const C2 = CT.COURTS[this.region];
    this.say(this.capital ? 'Ro-Lente Castle' : 'The Imperial Palace', this.capital
      ? `${C2.clerk[0].toUpperCase() + C2.clerk.slice(1)} takes your gifts and your name, and writes both down. Before long the portcullis of Ro-Lente Castle grinds up into the gatehouse, the doors behind it swing open, and a guardsman of the Royal Guard comes out over the bridge for you.\n\n"His Majesty will receive you. Follow me, and keep your hands where I can see them."`
      : `The Palace Secretary writes your name on a list, looks at it for a moment, and sends a page running. A little later the gilt gate of the palace garden swings open, and an Imperial Knight in gold armour comes down the avenue for you.\n\n"His Majesty the Emperor will see you now. This way, please. Do not keep him waiting."`);
  }
  lead(path) { const e = this.find('usher'); if (e) { e.path = path.map((q) => ({ ...q })); e.state = 'walk'; } }
  tick(e, dt) {
    if (e.path) return this.walk(e, dt);
    // the guards and the court turn their heads to follow you as you come up the carpet
    if (e.kind2 === 'guard' || e.kind2 === 'noble' || e.cid === 'climb') return;
    if (e.cid === 'ruler') return;
    const P = this.g.player.body.pos, d = Math.hypot(P.x - e.body.pos.x, P.z - e.body.pos.z);
    if (d < 7) { let dy = Math.atan2(P.x - e.body.pos.x, P.z - e.body.pos.z) - e.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); e.yaw += dy * Math.min(1, dt * 2); }
  }
  walk(e, dt) {
    const g = this.g, P = g.player.body.pos, q = e.path[0], p = e.body.pos;
    const dx = C(q.x) - p.x, dz = C(q.z) - p.z, d = Math.hypot(dx, dz);
    if (d < 0.35) { e.path.shift(); if (!e.path.length) { e.path = null; e.state = 'idle'; e.yaw = Math.atan2(P.x - p.x, P.z - p.z); this.arrived(); } return; }
    if (Math.hypot(P.x - p.x, P.z - p.z) > 7) { e.state = 'idle'; e.yaw = Math.atan2(P.x - p.x, P.z - p.z); moveBody(g.world, e.body, { x: 0, z: 0 }, dt, {}); return; } // waits for you
    e.state = 'walk'; e.yaw = Math.atan2(dx, dz);
    moveBody(g.world, e.body, { x: (dx / d) * 2.4, z: (dz / d) * 2.4 }, dt, {});
  }
  arrived() {
    if (this.stage === 'usher') { this.stage = 'hall'; this.g.ui.toast(this.capital ? 'The guardsman steps aside. "Up the carpet. Stop at the foot of the dais, kneel, and wait until His Majesty speaks to you."' : 'The knight steps aside. "Up the carpet, to the foot of the dais. His Majesty will speak first."', 7000); }
  }
  // each frame you walk (Game.update): where you have come to
  check() {
    const g = this.g, S = this.S, M = this.M, P = g.player.body.pos;
    if (g.mode !== 'explore') return;
    if (this.ents.some((e) => !g.entities.list.includes(e))) this.spawn(); // something cleared the scene (a rest)
    const inGrounds = P.x >= M.grounds.x0 && P.x <= M.grounds.x1 + 1 && P.z >= M.grounds.z0 && P.z <= M.grounds.z1 + 1;
    const inRoom = P.x >= M.room.x0 && P.x <= M.room.x1 + 1 && P.z >= M.room.z0 && P.z <= M.room.z1 + 1;
    if ((this.stage === 'usher' || this.stage === 'hall') && inRoom && P.z <= M.foot.z + 1.6 && Math.abs(P.x - C(M.foot.x)) < 4) return this.audience();
    // nobody climbs the dais uninvited
    if (inRoom && P.z < M.stepZ + 2 && this.stage !== 'audience') {
      g.placePlayer({ x: M.foot.x, y: M.foot.y, z: M.foot.z }, Math.PI);
      const who = this.capital ? (this.find('gazef') ? 'Gazef Stronoff' : 'A Royal Guard') : 'Baziwood Peshmel';
      return this.say(who, `${who} is in front of you before you have taken the second step, one hand on your chest. "That is close enough."\n\nYou step back down.`);
    }
    if (this.stage === 'after') {
      if (!inGrounds) return this.end();
      if (S.t - this.doneAt > STAY) return this.showOut('The day\'s audiences are long over. The guard is at your elbow, polite and immovable, and sees you out to the gate.');
    }
    // gone off before you were received: the gate shuts behind you, and the gifts stay given
    if (this.stage === 'usher' && !inGrounds && Math.hypot(P.x - C(M.usher.x), P.z - C(M.usher.z)) > 40 && Math.hypot(P.x - this.from.x, P.z - this.from.z) > 24) {
      g.journal(`You walked away from the ${this.capital ? 'castle' : 'palace'} without being received.`, true);
      return this.end();
    }
  }

  // At the foot of the dais: the ruler speaks.
  audience() {
    const g = this.g, S = this.S, region = this.region;
    this.stage = 'audience';
    g.player.yaw = Math.PI; if (g.camera) g.camera.yaw = 0;
    const ctx = g.careerCtx?.() || {}, friendly = NZ.friendly(S);
    const asks = CT.petitions(S, region, ctx).filter((a) => a.id !== 'title' || a.ready);
    const done = (id) => {
      const res = CT.answer(S, region, id, { ctx, friendly });
      CT.settle(S, res);
      for (const [f, n] of Object.entries(res.rep || {})) g.factionRep(f, n);
      if (res.naz) { const N = NZ.naz(S); N.favor = Math.max(0, (N.favor || 0) - 30); }
      if (res.journal) g.journal(res.journal, true);
      if (res.title) g.journal(`King Ramposa III made you ${CAR.titleName(S)} in the throne room of the Valencia Palace. You are now ${CAR.styledName(S)}.`, true);
      g.sfx?.(res.title || res.coin > 0 ? 'levelup' : 'coin');
      this.stage = 'after'; this.doneAt = S.t;
      this.say(this.rulerName(), this.reply(id, res) + (res.writ ? `\n\n${CT.WRIT_TEXT[region]}` : ''), [{ label: 'Bow, and step back', fn: () => this.dismissed() }]);
    };
    this.say(this.rulerName(), `${this.roomText()}\n\n${this.greeting()}`, asks.map((a) => ({ label: a.id === 'reward' ? `${a.label} (${a.coin}c)` : a.label, fn: () => done(a.id) })));
  }
  rulerName() { return this.capital ? 'King Ramposa III' : 'Emperor Jircniv'; }
  roomText() {
    const S = this.S;
    if (this.capital) {
      const katze = S.arcsDone?.massacre != null;
      return `The throne room runs the length of the palace: white marble, two rows of pillars gilt at foot and head, the Kingdom's red banners between tall windows, and a red carpet from the doors to the dais. Nobles stand about in knots along the walls, and stop talking to watch you come up it.\n\nOn the throne of gold and red velvet sits King Ramposa III, a crown on his white head. ${katze ? 'He is thinner than the King on the coins, and older than his years; something has gone out of him since the Katze Plains. The place beside the throne where Gazef Stronoff stood is empty, and nobody has taken it.' : 'He is an old man, thin, with a tired, kind face, and the crown looks heavy on him.'}${this.find('gazef') ? ' Beside the throne stands Gazef Stronoff, the Warrior-Captain, in plain armour, watching your hands.' : ''} On the other side, a girl with golden hair smiles down at you as if she is glad you came: Princess Renner. A young soldier in white armour stands below the dais behind her.`;
    }
    return `The throne hall rises three storeys: white marble and gold, the Empire's blue banners down the walls, and a blue carpet between two rows of Imperial Knights in gilt armour. At the foot of the dais stand two knights without helmets, one big and grinning, one slim and watchful.${this.find('fluder') ? ' On the dais beside the throne an old man in a blue robe leans on a staff, his white beard falling almost to his knees, and watches you with eyes that are very much awake.' : ''}\n\nOn the throne sits Emperor Jircniv Rune Farlord El Nix: a young man, golden-haired and handsome, with eyes of clear purple like amethysts. He smiles at you as if you were the most interesting thing he has seen all week, and you have the feeling he is adding you up.`;
  }
  greeting() {
    const S = this.S, name = CAR.styledName(S);
    if (this.capital) return S.arcsDone?.massacre != null
      ? `"Rise," the King says. His voice is very tired. "${name}. The Chamberlain says you have come a long way to see us. There are fewer of us to see than there were. What would you ask of the Crown?"`
      : `"Rise," the King says. His voice is tired, but kind. "${name}. The Chamberlain tells me you have come a long way. What would you ask of us?"`;
    return S.arcsDone?.ultimatum != null
      ? `"${name}." The Emperor's smile is as warm as ever, and does not quite reach his eyes; there are shadows under them that were not in his portraits. "My secretary thought you were worth an hour. Let us find out. What do you want from the Empire?"`
      : `"So you are ${name}," the Emperor says pleasantly. "My secretary thought you were worth an hour of my day, and he is seldom wrong. What do you want from the Empire?"`;
  }
  reply(id, res) {
    const S = this.S, gz = !!this.find('gazef'), katze = S.arcsDone?.massacre != null, ult = S.arcsDone?.ultimatum != null;
    if (this.capital) {
      if (id === 'swear') return katze ? '"The Kingdom has need of swords," the King says quietly. "It had two hundred thousand of them at the Katze Plains." He is silent a moment. "Thank you. We accept, and we will remember it."' : `"The Kingdom has need of swords," the King says, "and of people who offer them freely. We accept, and we will remember it."${gz ? ' Beside him, Gazef Stronoff gives you a short nod.' : ''}`;
      if (id === 'title') return `"Kneel." ${gz ? 'Gazef Stronoff draws his sword and hands it, hilt first, to the King.' : 'A guardsman draws his sword and hands it, hilt first, to the King.'} The blade touches your right shoulder, then your left; the King's hand is not quite steady. "Rise, ${CAR.styledName(S)}."\n\nThe nobles along the walls applaud politely. One or two of them do not.${res.coin ? `\n\nThe patent fee (${-res.coin}c) goes to the Chancery.` : ''}`;
      if (id === 'tomb') return ult || katze ? `The King listens to all of it. When you finish he closes his eyes. "We know," he says. "We know now." The Chamberlain brings you a purse (${res.coin}c) for your trouble.` : `The King listens. Before you are halfway through, the nobles along the walls are smiling; one laughs aloud. A tomb full of monsters in the grasslands? E-Rantel's adventurers can deal with it.${gz && S.arcsDone?.sunlight != null ? '\n\nGazef Stronoff does not smile. "Your Majesty," he says, "I have met the magic caster who calls himself Ainz Ooal Gown, at Carne Village. I would not laugh."\n\nThe room goes quiet.' : ''} The King thanks you gravely, and the Chamberlain brings you a purse (${res.coin}c).`;
      if (id === 'reward') return `The King nods to the Chamberlain, who looks pained, and brings you a purse: ${res.coin}c. "The Crown pays its debts," the King says. "Slowly, I am told. But it pays them."`;
      return '"Then you are welcome here," the King says, and for a moment he looks less tired. "It is not often anyone comes to this room wanting nothing."';
    }
    if (id === 'serve') return `"Good. The Empire always has use for ability." He glances at the big knight at the foot of the dais, who grins. "If you are ever in need of work, the Empire pays better than the Kingdom, and on time. My secretary will know where to find you."`;
    if (id === 'tomb') return ult ? `He listens without interrupting, and his smile does not move once. When you finish he is quiet for a moment, turning a ring on his finger.\n\n"Thank you," he says at last. "You will tell nobody else that you told me this." The purse the secretary brings you is very heavy: ${res.coin}c.` : `The charm goes out of his face like a lamp turned down, and he leans forward. For an hour he asks questions, short and exact: how big, how many, what kind of undead, what the master wore, what he said, in what words.${this.find('fluder') ? ' Whenever you mention magic, the old man beside the throne leans forward too.' : ''} At the end he sits back and smiles again.\n\n"Thank you. That was worth a great deal more than an hour." The secretary brings you a purse: ${res.coin}c.`;
    if (id === 'reward') return `"Of course." He lifts one finger, and a secretary is at your side with a purse: ${res.coin}c. "I pay for what I value. Do keep being valuable."`;
    return '"The Bloody Emperor." He laughs, delighted. "Do I disappoint? I am told I look like a portrait of myself." He waves a hand. "Go and see the city, then. Tell them in the Kingdom what you saw."';
  }
  // Back from the foot of the dais: the court comes back to life, and the guard waits by the doors to see you out.
  dismissed() {
    const M = this.M;
    this.lead([{ x: M.foot.x - 3, z: M.room.z1 - 1 }]);
    this.g.ui.toast('The audience is over. You can speak to the court before you go; the guard by the doors will see you out.', 6500);
  }
  showOut(text) {
    const g = this.g, M = this.M;
    const go = () => { g.placePlayer(M.out, 0); this.end(); };
    if (text) return this.say(this.capital ? 'Royal Guard' : 'Imperial Knight', text, [{ label: 'Go', fn: go }]);
    go();
  }
  // The audience is over: the court goes back to its business, the gates shut, and you are outside them.
  end(quiet = false) {
    const g = this.g, M = this.M, P = g.player.body.pos;
    if (!quiet && P.x >= M.grounds.x0 && P.x <= M.grounds.x1 + 1 && P.z >= M.grounds.z0 && P.z <= M.grounds.z1 + 1) g.placePlayer(M.out, 0);
    this.clear();
    this.shut();
    if (g.court === this) g.court = null;
    if (!quiet) g.ui.toast(this.capital ? 'Behind you the portcullis of Ro-Lente Castle comes down again.' : 'Behind you the gate of the palace garden swings shut.', 4500);
  }

  // ------------------------------------------------------------------ someone spoken to
  use(e) {
    const id = e.cid, S = this.S, after = this.stage === 'after', F = FOLK[this.region];
    if (id === 'usher') {
      if (this.stage === 'usher' || this.stage === 'hall') return this.say(e.name, this.capital ? '"Up the carpet. Go on. His Majesty does not like to be kept waiting, and the Chamberlain likes it even less."' : '"To the foot of the dais. His Majesty will speak first."');
      return this.say(e.name, '"Shall I see you out?"', [{ label: 'Yes', fn: () => this.showOut() }, { label: 'Not yet', fn: () => null }]);
    }
    if (id === 'ruler') return this.say(e.name, after
      ? (this.capital ? 'The King is listening to a noble who has come up to the dais with a scroll. The audience is over.' : 'The Emperor is reading a letter a secretary has brought him. Without looking up, he lifts a hand an inch: the audience is over.')
      : (this.capital ? 'Come up the carpet to the foot of the dais. The King will speak to you there.' : 'Come up the carpet to the foot of the dais. The Emperor will speak to you there.'));
    if (id === 'renner' && after) {
      const t = CV.talkOption(this.g, CV.talkRec(S, 'renner', 'Princess Renner', 'Third Princess of Re-Estize'), (a, b, c) => this.say(a, b, c), { label: 'Take your leave', fn: () => null });
      return this.say('Princess Renner', S.arcsDone?.momon_hero != null
        ? '"Thank you for coming so far," the princess says, and smiles as if she means it. "You came from the borderlands? Then you must have seen E-Rantel. Is it true what they say about the adventurer Momon? That he drove off a demon emperor?" Her eyes are very bright, and very interested.'
        : '"Thank you for coming so far," the princess says, and smiles as if she means it. "Is it very hard in the borderlands? The villages, I mean. Nobody here ever tells me." Her eyes are very bright, and very interested.',
      t ? [t, { label: 'Take your leave' }] : undefined);
    }
    const line = F[e.kind2] || F[id];
    if (!line) return null;
    return this.say(line[0], (after ? line[2] : null) || line[1]);
  }
}

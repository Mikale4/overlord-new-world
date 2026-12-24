// What each mentor says and asks (sim/mentors.js reads it): gathered from data/mentors/*.js, { class id: words }.
//   hint    how other people speak of them (the first you hear)
//   hi      [the first meeting, once you are known, as a friend] · no: turned away · cold: not trusted yet
//   about, how (what the class is), talk: [...] · story: told to a friend (60)
//   values, hates: [a deed (c.deeds), how many of it to a point of trust, what they say of it]
//   like: ['item+item', what they let slip, what they say to it] · race: { race or kind: trust at first sight } · karma: ±1
//   ties: [[another mentor's class, trust, line]] · chore: [label, hours, how it went]
//   quests: [[spec, title, ask, done, extra]] (specs: sim/mentors.js "What they ask") · test: [ask, passed, failed] · taught
//   wake: { title, steps: [[spec, ask, done, extra]], test, taught }
import base from './mentors/base.js';
import fighters from './mentors/fighters.js';
import schemers from './mentors/schemers.js';
import listeners from './mentors/listeners.js';
import makers from './mentors/makers.js';
import kindred1 from './mentors/kindred1.js';
import kindred2 from './mentors/kindred2.js';
import kindred3 from './mentors/kindred3.js';
import guests from './mentors/guests.js';

export const WORDS = { ...base, ...fighters, ...schemers, ...listeners, ...makers, ...kindred1, ...kindred2, ...kindred3, ...guests };

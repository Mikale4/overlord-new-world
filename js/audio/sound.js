// Web Audio effects, weather ambience, and music that follows what the player is doing.
// The local soundtrack shares the music volume bus with the default generative score.
// Browsers only allow audio after a user gesture, so nothing plays until the first tap or key press.

import { Soundtrack, fadeGain } from './soundtrack.js';
import { ScorePlayer } from './scoreplayer.js';

const AEOLIAN = [0, 2, 3, 5, 7, 8, 10], DORIAN = [0, 2, 3, 5, 7, 9, 10], IONIAN = [0, 2, 4, 5, 7, 9, 11], PHRYGIAN = [0, 1, 3, 5, 7, 8, 10];
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];

// Music moods. prog lists chord roots as scale degrees; each chord lasts `bars` bars of 8 eighth notes.
export const MOODS = {
  title: { bpm: 64, root: 50, scale: AEOLIAN, prog: [0, 5, 2, 6], bars: 2, pad: 0.05, bass: [0], lead: 'bell', leadP: 0.3, leadOct: 72 },
  day: { bpm: 76, root: 50, scale: DORIAN, prog: [0, 3, 0, 6], bars: 2, pad: 0.035, bass: [0, 4], lead: 'pluck', leadP: 0.38, leadOct: 67 },
  night: { bpm: 56, root: 45, scale: AEOLIAN, prog: [0, 5, 3, 4], bars: 2, pad: 0.03, bass: [0], lead: 'bell', leadP: 0.16, leadOct: 69 },
  town: { bpm: 96, root: 55, scale: IONIAN, prog: [0, 3, 4, 0, 5, 3, 4, 4], bars: 1, pad: 0.03, bass: [0, 3, 4], lead: 'pluck', leadP: 0.55, leadOct: 67, perc: 'light' },
  battle: { bpm: 128, root: 40, scale: AEOLIAN, prog: [0, 5, 6, 0], bars: 1, pad: 0.03, bass: [0, 1, 2, 3, 4, 5, 6, 7], lead: 'lead', leadP: 0.28, leadOct: 64, perc: 'battle' },
  boss: { bpm: 112, root: 37, scale: PHRYGIAN, prog: [0, 1, 0, 6], bars: 1, pad: 0.04, bass: [0, 2, 3, 4, 6, 7], lead: 'choir', leadP: 0.2, leadOct: 61, perc: 'heavy' },
  nazarick: { bpm: 50, root: 37, scale: PHRYGIAN, prog: [0, 1], bars: 4, pad: 0.04, bass: [0], lead: 'bell', leadP: 0.12, leadOct: 61, drone: true },
  // the Throne Room the first time (game/thronescene.js): slow, vast, a choir over a deep drone
  throne: { bpm: 42, root: 38, scale: PHRYGIAN, prog: [0, 5, 1, 0], bars: 2, pad: 0.07, bass: [0], lead: 'choir', leadP: 0.3, leadOct: 62, drone: true },
};

// what the ground under a footstep sounds like, by block id
const SURFACE = { 1: 'grass', 16: 'grass', 18: 'grass', 7: 'grass', 34: 'grass', 36: 'mud', 2: 'dirt', 27: 'dirt', 29: 'dirt', 4: 'sand', 23: 'gravel', 22: 'snow', 6: 'wood', 8: 'wood', 35: 'wood', 30: 'soft', 31: 'soft', 28: 'bone' };

export class Sound {
  constructor(settings = {}) {
    this.ctx = null;
    this.soundtrack = new Soundtrack();
    this.score = new ScorePlayer(this); // the recorded score (audio/score.js); the generative one plays where it has nothing
    this.last = {};
    this.amb = null;
    this.mood = null; this.moodName = null; this.want = null;
    this.ev = { bird: 3, cricket: 1, owl: 25, thunder: 20, clink: 6, drip: 4 };
    this.set(settings);
  }
  // volumes come straight from the game settings
  set(s) {
    this.vol = { master: s.vol ?? 0.8, sfx: s.sfxVol ?? 0.9, amb: s.ambVol ?? 0.7, music: s.musVol ?? 0.45 };
    this.scoreOn = s.musicStyle !== 'generative';
    if (this.ctx) this.applyVol();
  }
  // Hook the first gesture. Called once with the page's window.
  attach(win) {
    const go = () => this.unlock();
    for (const ev of ['pointerdown', 'keydown', 'touchend']) win.addEventListener(ev, go, { capture: true, passive: true });
    win.document?.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (win.document.hidden) this.ctx.suspend().catch(() => {}); else this.ctx.resume().catch(() => {});
      this.score.pause(win.document.hidden);
    });
  }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume().catch(() => {}); return; }
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return;
    try { this.ctx = new AC(); this.build(); } catch (e) { console.warn('audio unavailable', e); this.ctx = null; }
  }
  ok() { return this.ctx && this.ctx.state === 'running'; }
  build() {
    const c = this.ctx;
    this.comp = c.createDynamicsCompressor();
    this.comp.threshold.value = -16; this.comp.knee.value = 12; this.comp.ratio.value = 4; this.comp.attack.value = 0.004; this.comp.release.value = 0.2;
    this.out = c.createGain();
    this.out.connect(this.comp); this.comp.connect(c.destination);
    this.bus = {};
    for (const k of ['sfx', 'amb', 'music']) { this.bus[k] = c.createGain(); this.bus[k].connect(this.out); }
    // a shared room reverb for effects and music
    this.verb = c.createConvolver();
    this.verb.buffer = this.impulse(2.2, 2.6);
    this.verbIn = c.createGain(); this.verbIn.gain.value = 1;
    this.verbIn.connect(this.verb); this.verb.connect(this.out);
    this.noiseBuf = this.makeNoise(2);
    this.applyVol();
    this.buildAmbient();
    this.soundtrack.load().catch(() => {});
    this.soundtrack.loadShared().catch(() => {});
    this.score.load().catch(() => {});
    this.timer = setInterval(() => { try { this.tick(); } catch (e) { console.warn(e); } }, 50);
  }
  applyVol() {
    const t = this.ctx.currentTime, v = this.vol;
    this.out.gain.setTargetAtTime(v.master, t, 0.05);
    this.bus.sfx.gain.setTargetAtTime(v.sfx, t, 0.05);
    this.bus.amb.gain.setTargetAtTime(v.amb, t, 0.05);
    this.bus.music.gain.setTargetAtTime(v.music * 0.8, t, 0.05);
  }
  makeNoise(sec) {
    const c = this.ctx, n = c.sampleRate * sec, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  impulse(sec, decay) {
    const c = this.ctx, n = (c.sampleRate * sec) | 0, b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
    return b;
  }

  // ---------------------------------------------------------------- building blocks
  // route a node to a bus with optional pan and reverb send; returns the gain to shape
  chain(src, o, t, end) {
    const c = this.ctx;
    let node = src;
    if (o.filter) {
      const f = c.createBiquadFilter();
      f.type = o.filter; f.frequency.setValueAtTime(o.f, t); f.Q.value = o.q ?? 1;
      if (o.f2) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), end);
      node.connect(f); node = f;
    }
    const g = c.createGain();
    node.connect(g);
    let outN = g;
    if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); g.connect(p); outN = p; }
    outN.connect(o.dest || this.bus[o.bus || 'sfx']);
    if (o.verb) { const s = c.createGain(); s.gain.value = o.verb; outN.connect(s); s.connect(this.verbIn); }
    return g;
  }
  env(g, t, a, peak, d, hold = 0) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    if (hold) g.gain.setValueAtTime(peak, t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + d);
  }
  // an oscillator note. f2 glides the pitch; fm adds a modulator (ratio, depth)
  tone(o) {
    const c = this.ctx, t = (o.t ?? c.currentTime + 0.02) + (o.at || 0); // a little lookahead: the audio clock runs ahead of currentTime
    const a = o.a ?? 0.005, d = o.d ?? 0.2, end = t + a + (o.hold || 0) + d;
    const s = c.createOscillator();
    s.type = o.type || 'sine';
    s.frequency.setValueAtTime(o.f, t);
    if (o.f2) s.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + (o.glide ?? (a + d)));
    if (o.detune) s.detune.value = o.detune;
    if (o.fm) {
      const m = c.createOscillator(), mg = c.createGain();
      m.frequency.value = o.f * o.fm[0]; mg.gain.value = o.f * o.fm[1];
      m.connect(mg); mg.connect(s.frequency); m.start(t); m.stop(end + 0.05);
    }
    if (o.vib) {
      const m = c.createOscillator(), mg = c.createGain();
      m.frequency.value = o.vib[0]; mg.gain.value = o.vib[1];
      m.connect(mg); mg.connect(s.frequency); m.start(t); m.stop(end + 0.05);
    }
    // for a tone, f/f2 are the pitch; ff/ff2 set the filter
    const g = this.chain(s, { ...o, f: o.ff, f2: o.ff2 }, t, end);
    this.env(g, t, a, o.g ?? 0.2, d, o.hold || 0);
    s.start(t); s.stop(end + 0.05);
  }
  // filtered noise burst
  noise(o) {
    const c = this.ctx, t = (o.t ?? c.currentTime + 0.02) + (o.at || 0); // a little lookahead: the audio clock runs ahead of currentTime
    const a = o.a ?? 0.002, d = o.d ?? 0.12, end = t + a + (o.hold || 0) + d;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf; s.loop = true;
    s.playbackRate.value = o.rate || 1;
    const g = this.chain(s, { filter: o.filter || 'bandpass', ...o }, t, end);
    this.env(g, t, a, o.g ?? 0.2, d, o.hold || 0);
    s.start(t, Math.random() * 1.5); s.stop(end + 0.05);
  }
  // don't stack the same sound many times in one instant
  gate(name, gap) {
    const now = this.ctx.currentTime;
    if (this.last[name] && now - this.last[name] < gap) return false;
    this.last[name] = now; return true;
  }

  // ---------------------------------------------------------------- effects
  play(name, o = {}) {
    if (!this.ok()) return;
    const fn = SFX[name];
    if (!fn) return;
    try { fn.call(this, o); } catch (e) { console.warn('sfx', name, e); }
  }
  step(blockId, o = {}) { this.play('step', { surface: o.water ? 'water' : SURFACE[blockId] || 'stone', ...o }); }

  // ---------------------------------------------------------------- ambience
  buildAmbient() {
    const c = this.ctx;
    const loop = (filter, f, q) => {
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
      const fl = c.createBiquadFilter(); fl.type = filter; fl.frequency.value = f; fl.Q.value = q;
      const g = c.createGain(); g.gain.value = 0;
      s.connect(fl); fl.connect(g); g.connect(this.bus.amb); s.start();
      return { s, fl, g };
    };
    const wind = loop('bandpass', 420, 0.7);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 220; lfo.connect(lg); lg.connect(wind.fl.frequency); lfo.start();
    const rain = loop('highpass', 900, 0.5);
    const rainLp = c.createBiquadFilter(); rainLp.type = 'lowpass'; rainLp.frequency.value = 7000;
    rain.fl.disconnect(); rain.fl.connect(rainLp); rainLp.connect(rain.g);
    const murmur = loop('bandpass', 520, 0.9);
    const ml = c.createOscillator(), mg = c.createGain(); ml.frequency.value = 0.31; mg.gain.value = 120; ml.connect(mg); mg.connect(murmur.fl.frequency); ml.start();
    // a low hum for crypts and the Tomb
    const drone = c.createOscillator(); drone.type = 'sine'; drone.frequency.value = 55;
    const drone2 = c.createOscillator(); drone2.type = 'triangle'; drone2.frequency.value = 82.6;
    const dg = c.createGain(); dg.gain.value = 0;
    drone.connect(dg); drone2.connect(dg); dg.connect(this.bus.amb); drone.start(); drone2.start();
    this.amb = { wind, rain, rainLp, murmur, drone: dg, st: {} };
  }
  // ctx: { scene, outdoors, hour, rain, storm, snow, town, under, nazarick, alt, battle, boss }
  update(dt, ctx) {
    if (!this.ctx) return;
    this.ctxNow = ctx;
    if (!this.ok() || !this.amb) return;
    const A = this.amb, t = this.ctx.currentTime;
    const title = ctx.scene === 'title';
    const out = !title && ctx.outdoors, inside = !title && !ctx.outdoors;
    const night = ctx.hour < 5.5 || ctx.hour >= 20;
    const target = {
      wind: title ? 0.05 : (out ? 0.05 + Math.min(0.12, Math.max(0, (ctx.alt || 0) - 34) * 0.004) + (ctx.storm ? 0.14 : ctx.rain * 0.05) + (ctx.snow ? 0.04 : 0) : 0.012),
      rain: title ? 0 : (ctx.rain > 0.1 && !ctx.snow ? (0.05 + ctx.rain * 0.14) * (out ? 1 : 0.5) : 0),
      rainLp: out ? 7000 : 900,
      murmur: !title && ctx.town && !night && out ? 0.035 : !title && ctx.town && inside && !night ? 0.012 : 0,
      drone: !title && (ctx.nazarick || ctx.under) ? 0.05 : 0,
    };
    const sm = (p, v) => p.setTargetAtTime(v, t, 0.6);
    sm(A.wind.g.gain, target.wind); sm(A.rain.g.gain, target.rain); sm(A.murmur.g.gain, target.murmur); sm(A.drone.gain, target.drone);
    A.rainLp.frequency.setTargetAtTime(target.rainLp, t, 0.3);
    // occasional living sounds
    const E = this.ev;
    for (const k in E) E[k] -= dt;
    if (!title && out && !ctx.battle) {
      if (!night && ctx.hour > 5 && ctx.rain < 0.3 && !ctx.snow && !ctx.nazarick && E.bird <= 0) { E.bird = rand(2.5, 8); this.play('bird'); }
      if (night && ctx.rain < 0.3 && !ctx.snow && !ctx.nazarick && E.cricket <= 0) { E.cricket = rand(0.6, 1.8); this.play('cricket'); }
      if (night && E.owl <= 0) { E.owl = rand(30, 70); if (!ctx.town) this.play('owl'); }
      if (ctx.town && !night && E.clink <= 0) { E.clink = rand(5, 14); this.play('clink'); }
    }
    if (!title && ctx.storm && E.thunder <= 0) { E.thunder = rand(14, 40); this.play('thunder', { dist: rand(0.3, 1), muffled: !out }); }
    if (!title && (ctx.under || ctx.nazarick) && E.drip <= 0) { E.drip = rand(2, 7); this.play('drip'); }
    // music follows the mood
    const mood = ctx.mood ? ctx.mood : ctx.battle ? (ctx.boss ? 'boss' : 'battle') : title ? 'title' : ctx.nazarick ? 'nazarick' : ctx.town && !night ? 'town' : night || ctx.under ? 'night' : 'day';
    const custom = this.soundtrack.update(this, ctx);
    if (custom) this.score.stop(this.soundtrack.wanted?.fade ?? 2);
    const scored = !custom && this.score.update(ctx, this.scoreOn);
    const wanted = custom || scored ? null : mood;
    if (wanted !== this.want) this.setMood(wanted, this.soundtrack.wanted?.fade);
  }

  // ---------------------------------------------------------------- music
  setMood(name, fade) {
    this.want = name;
    if (!this.ok()) return;
    const c = this.ctx, t = c.currentTime;
    if (this.moodGain) {
      const g = this.moodGain, seconds = fade ?? 1.5;
      fadeGain(g.gain, 0, t, seconds);
      setTimeout(() => g.disconnect(), seconds * 1000 + 100);
    }
    this.moodName = name;
    this.mood = MOODS[name] || null;
    if (!this.mood) { this.moodGain = null; return; }
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + (fade ?? (name === 'battle' || name === 'boss' ? 0.6 : 2.5)));
    g.connect(this.bus.music);
    const s = c.createGain(); s.gain.value = 0.35; g.connect(s); s.connect(this.verbIn);
    this.moodGain = g;
    this.stepN = 0; this.nextT = t + 0.1; this.mel = 2;
  }
  // stingers (victory, defeat) hush the music for a moment
  duck(sec) { if (!this.moodGain) return; const t = this.ctx.currentTime, g = this.moodGain.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0.0001, t, 0.08); g.setTargetAtTime(1, t + sec, 1); }
  tick() {
    if (!this.ok() || !this.mood) return;
    const c = this.ctx, M = this.mood, spb = 60 / M.bpm / 2;
    if (this.nextT < c.currentTime) this.nextT = c.currentTime + 0.05;
    while (this.nextT < c.currentTime + 0.25) { this.musicStep(M, this.stepN, this.nextT, spb); this.nextT += spb; this.stepN++; }
  }
  musicStep(M, n, t, spb) {
    const dest = this.moodGain, sc = M.scale;
    const bar = Math.floor(n / 8), s = n % 8;
    const chord = M.prog[Math.floor(bar / M.bars) % M.prog.length];
    const note = (deg, base) => base + sc[((deg % 7) + 7) % 7] + 12 * Math.floor(deg / 7);
    const barLen = spb * 8 * M.bars;
    // pad: a soft triad held for the chord
    if (s === 0 && bar % M.bars === 0) {
      for (const k of [0, 2, 4]) {
        const f = mtof(note(chord + k, M.root + 12));
        this.tone({ t, f, type: 'triangle', a: Math.min(1.2, barLen * 0.3), hold: barLen * 0.5, d: barLen * 0.45, g: M.pad, dest, filter: 'lowpass', ff: 900, q: 0.3, detune: rand(-6, 6) });
        this.tone({ t, f: f * 1.002, type: 'sine', a: Math.min(1.4, barLen * 0.35), hold: barLen * 0.45, d: barLen * 0.5, g: M.pad * 0.8, dest });
      }
      if (M.drone) this.tone({ t, f: mtof(M.root - 12), type: 'sawtooth', a: 2, hold: barLen - 2, d: 1.5, g: 0.03, dest, filter: 'lowpass', ff: 220, q: 0.5 });
    }
    // bass
    if (M.bass.includes(s)) {
      const f = mtof(note(chord, M.root - (M.perc === 'battle' || M.perc === 'heavy' ? 0 : 12)) + (M.perc === 'battle' && s % 2 ? 12 : 0));
      const battle = !!M.perc && M.perc !== 'light';
      this.tone({ t, f, type: battle ? 'sawtooth' : 'triangle', a: 0.01, d: battle ? spb * 0.9 : spb * 3, g: battle ? 0.07 : 0.09, dest, filter: 'lowpass', ff: battle ? 700 : 500, ff2: battle ? 200 : undefined, q: battle ? 4 : 0.5 });
    }
    // melody: a gentle random walk through the scale, landing on chord tones on strong beats
    if (Math.random() < M.leadP * (s % 2 ? 0.7 : 1.2)) {
      this.mel += pick([-2, -1, -1, 1, 1, 2, 0]);
      this.mel = Math.max(-2, Math.min(9, this.mel));
      if (s % 4 === 0) { const ct = [chord, chord + 2, chord + 4, chord + 7]; this.mel = ct.reduce((a, b) => Math.abs(b - this.mel) < Math.abs(a - this.mel) ? b : a); }
      const f = mtof(note(this.mel, M.leadOct - (M.leadOct % 12) + (M.root % 12)));
      if (M.lead === 'pluck') { this.tone({ t, f, type: 'triangle', a: 0.004, d: 0.7, g: 0.07, dest }); this.tone({ t, f: f * 2, type: 'sine', a: 0.002, d: 0.25, g: 0.025, dest }); }
      else if (M.lead === 'bell') { this.tone({ t, f, type: 'sine', a: 0.004, d: 2.2, g: 0.055, dest }); this.tone({ t, f: f * 2.76, type: 'sine', a: 0.002, d: 0.6, g: 0.015, dest }); }
      else if (M.lead === 'lead') this.tone({ t, f, type: 'square', a: 0.01, d: spb * 1.6, g: 0.03, dest, filter: 'lowpass', ff: 1800, q: 1 });
      else if (M.lead === 'choir') for (const dt of [-8, 8]) this.tone({ t, f, type: 'sawtooth', a: 0.25, hold: spb * 2, d: 0.6, g: 0.025, dest, filter: 'bandpass', ff: 900, q: 2, detune: dt, vib: [5, 3] });
    }
    // percussion
    if (M.perc === 'battle' || M.perc === 'heavy') {
      if (s === 0 || s === 3 || (s === 5 && M.perc === 'battle')) this.tone({ t, f: 120, f2: 42, glide: 0.12, type: 'sine', a: 0.002, d: 0.25, g: 0.22, dest });
      if (s === 2 || s === 6) this.noise({ t, filter: 'bandpass', f: 1800, q: 0.7, d: 0.12, g: 0.07, dest });
      if (M.perc === 'battle' && s % 2) this.noise({ t, filter: 'highpass', f: 7000, d: 0.03, g: 0.025, dest });
      if (M.perc === 'heavy' && s === 7 && bar % 2) this.tone({ t, f: 90, f2: 60, type: 'sine', d: 0.4, g: 0.15, dest });
    } else if (M.perc === 'light' && (s === 2 || s === 6)) this.noise({ t, filter: 'highpass', f: 6000, d: 0.05, g: 0.018, dest });
  }
}

// ---------------------------------------------------------------- the effect library
// Each entry is called with `this` = Sound and an options object. o.pan (-1..1) places it left/right.
const SFX = {
  // interface
  click(o) { if (!this.gate('click', 0.03)) return; this.tone({ f: 1500, f2: 1100, type: 'triangle', d: 0.05, g: 0.06, bus: 'sfx' }); this.noise({ filter: 'highpass', f: 5000, d: 0.015, g: 0.03 }); },
  open() { if (!this.gate('open', 0.1)) return; this.noise({ filter: 'bandpass', f: 600, f2: 2200, q: 1.2, a: 0.04, d: 0.12, g: 0.06 }); this.tone({ f: 660, type: 'sine', at: 0.03, d: 0.18, g: 0.04 }); this.tone({ f: 990, type: 'sine', at: 0.07, d: 0.22, g: 0.035 }); },
  close() { if (!this.gate('close', 0.1)) return; this.noise({ filter: 'bandpass', f: 1800, f2: 500, q: 1.2, a: 0.02, d: 0.12, g: 0.05 }); this.tone({ f: 740, f2: 520, type: 'sine', d: 0.14, g: 0.03 }); },
  toast() { if (!this.gate('toast', 0.5)) return; this.tone({ f: 1320, type: 'sine', d: 0.35, g: 0.03, verb: 0.3 }); this.tone({ f: 1980, type: 'sine', at: 0.05, d: 0.3, g: 0.015 }); },
  // a monster group grows suspicious (it stops and turns your way), and when it spots you
  suspect() { if (!this.gate('suspect', 1.5)) return; this.tone({ f: 520, f2: 700, type: 'sine', d: 0.22, g: 0.03, verb: 0.3 }); },
  alert() { if (!this.gate('alert', 1)) return; this.tone({ f: 330, f2: 660, type: 'sawtooth', d: 0.16, g: 0.04, filter: 'lowpass', ff: 2200 }); this.tone({ f: 880, type: 'triangle', at: 0.12, d: 0.28, g: 0.05, verb: 0.3 }); },
  confirm() { this.tone({ f: 784, type: 'triangle', d: 0.12, g: 0.06 }); this.tone({ f: 1175, type: 'triangle', at: 0.08, d: 0.22, g: 0.06, verb: 0.2 }); },
  error() { if (!this.gate('error', 0.2)) return; this.tone({ f: 220, type: 'square', d: 0.1, g: 0.035, filter: 'lowpass', ff: 900 }); this.tone({ f: 165, type: 'square', at: 0.09, d: 0.16, g: 0.035, filter: 'lowpass', ff: 900 }); },
  coin() { if (!this.gate('coin', 0.06)) return; for (const [at, f] of [[0, 2637], [0.07, 3520]]) { this.tone({ at, f, type: 'sine', d: 0.35, g: 0.06, verb: 0.2 }); this.tone({ at, f: f * 1.5, type: 'sine', d: 0.12, g: 0.02 }); } },
  pickup() { this.tone({ f: 520, f2: 1040, type: 'triangle', d: 0.12, g: 0.07 }); this.noise({ filter: 'bandpass', f: 2400, d: 0.05, g: 0.04 }); },
  equip() { this.noise({ filter: 'bandpass', f: 1400, q: 0.8, a: 0.01, d: 0.12, g: 0.08 }); this.tone({ f: 1800, at: 0.06, type: 'triangle', d: 0.15, g: 0.04, fm: [2.4, 0.4] }); },
  levelup() { if (this.score.sting('sting_levelup')) return; [523, 659, 784, 1047, 1319].forEach((f, i) => { this.tone({ at: i * 0.09, f, type: 'triangle', d: 0.5, g: 0.07, verb: 0.4 }); this.tone({ at: i * 0.09, f: f * 2, type: 'sine', d: 0.3, g: 0.02 }); }); this.noise({ filter: 'highpass', f: 6000, at: 0.35, a: 0.2, d: 0.8, g: 0.03 }); },
  quest() { [[0, 587], [0.12, 784], [0.24, 988], [0.36, 1175]].forEach(([at, f]) => this.tone({ at, f, type: 'triangle', d: 0.4, g: 0.06, verb: 0.35 })); },
  heart() { this.tone({ f: 880, type: 'sine', d: 0.6, g: 0.05, verb: 0.5, vib: [6, 4] }); this.tone({ f: 1109, at: 0.12, type: 'sine', d: 0.8, g: 0.045, verb: 0.5, vib: [6, 4] }); },
  page() { if (!this.gate('page', 0.08)) return; this.noise({ filter: 'bandpass', f: 3000, f2: 1500, q: 0.6, a: 0.02, d: 0.1, g: 0.05 }); },

  // world
  step(o) {
    const g = (o.run ? 1 : 0.7) * (o.g ?? 1), pan = o.pan;
    switch (o.surface) {
      case 'grass': this.noise({ filter: 'bandpass', f: rand(700, 1100), q: 0.8, d: 0.08, g: 0.07 * g, pan }); break;
      case 'mud': this.noise({ filter: 'lowpass', f: 500, q: 2, d: 0.12, g: 0.09 * g, pan }); this.tone({ f: rand(150, 220), f2: 90, d: 0.06, g: 0.03 * g, pan }); break;
      case 'dirt': this.noise({ filter: 'bandpass', f: rand(450, 700), q: 1, d: 0.07, g: 0.08 * g, pan }); break;
      case 'sand': this.noise({ filter: 'lowpass', f: rand(1400, 2000), d: 0.11, a: 0.02, g: 0.05 * g, pan }); break;
      case 'gravel': this.noise({ filter: 'bandpass', f: rand(1800, 2600), q: 1.5, d: 0.09, g: 0.045 * g, pan }); this.noise({ filter: 'highpass', f: 4000, at: 0.03, d: 0.04, g: 0.03 * g, pan }); break;
      case 'snow': this.noise({ filter: 'bandpass', f: rand(2600, 3600), q: 2.5, a: 0.02, d: 0.13, g: 0.06 * g, pan }); break;
      case 'wood': this.tone({ f: rand(160, 210), f2: 110, d: 0.07, g: 0.08 * g, pan }); this.noise({ filter: 'bandpass', f: 1100, q: 2, d: 0.05, g: 0.05 * g, pan }); break;
      case 'water': this.noise({ filter: 'bandpass', f: rand(900, 1500), f2: 400, q: 1.5, a: 0.01, d: 0.16, g: 0.07 * g, pan }); this.tone({ f: rand(350, 600), f2: 900, d: 0.06, g: 0.02 * g, pan }); break;
      case 'soft': this.noise({ filter: 'lowpass', f: 700, d: 0.07, g: 0.05 * g, pan }); break;
      case 'bone': this.tone({ f: rand(700, 900), type: 'triangle', d: 0.04, g: 0.04 * g, pan }); this.noise({ filter: 'bandpass', f: 2000, q: 3, d: 0.04, g: 0.05 * g, pan }); break;
      default: this.noise({ filter: 'bandpass', f: rand(1700, 2300), q: 2.2, d: 0.05, g: 0.08 * g, pan }); this.tone({ f: rand(260, 330), f2: 180, d: 0.03, g: 0.03 * g, pan });
    }
  },
  jump() { this.noise({ filter: 'bandpass', f: 700, f2: 1500, q: 0.8, a: 0.01, d: 0.1, g: 0.05 }); },
  land(o) { const k = Math.min(1, (o.speed || 8) / 18); this.tone({ f: 110, f2: 50, d: 0.12 + k * 0.1, g: 0.1 + k * 0.15 }); this.noise({ filter: 'lowpass', f: 800, d: 0.1, g: 0.06 + k * 0.08 }); },
  splash() { this.noise({ filter: 'bandpass', f: 1200, f2: 500, q: 0.8, a: 0.01, d: 0.4, g: 0.12 }); for (let i = 0; i < 4; i++) this.tone({ at: 0.05 + i * 0.05, f: rand(500, 900), f2: rand(1100, 1600), d: 0.05, g: 0.03 }); },
  chop() { this.tone({ f: 260, f2: 140, d: 0.08, g: 0.12 }); this.noise({ filter: 'bandpass', f: 1400, q: 1.2, d: 0.08, g: 0.1 }); },
  mine() { this.tone({ f: 1900, type: 'triangle', d: 0.18, g: 0.06, fm: [2.7, 0.6] }); this.noise({ filter: 'bandpass', f: 2600, q: 2, d: 0.07, g: 0.1 }); },
  gather() { this.noise({ filter: 'bandpass', f: 2200, f2: 1200, q: 0.8, a: 0.02, d: 0.15, g: 0.06 }); },
  chest() { this.tone({ f: 140, f2: 210, type: 'sawtooth', a: 0.05, d: 0.2, g: 0.04, filter: 'lowpass', ff: 600 }); this.tone({ at: 0.22, f: 120, f2: 70, d: 0.1, g: 0.1 }); },
  door() { this.tone({ f: 380, f2: 300, type: 'sawtooth', a: 0.08, d: 0.25, g: 0.03, filter: 'bandpass', ff: 900, q: 6, vib: [11, 12] }); this.tone({ at: 0.3, f: 110, f2: 60, d: 0.12, g: 0.1 }); },
  eat() { for (let i = 0; i < 3; i++) this.noise({ at: i * 0.16, filter: 'bandpass', f: rand(1200, 2000), q: 1, d: 0.06, g: 0.06 }); },
  drink() { for (let i = 0; i < 4; i++) this.tone({ at: i * 0.11, f: rand(300, 420), f2: rand(600, 800), d: 0.07, g: 0.05 }); },
  forge() { this.tone({ f: 1400, type: 'triangle', d: 0.6, g: 0.07, fm: [2.76, 0.5], verb: 0.3 }); this.noise({ filter: 'bandpass', f: 3000, q: 2, d: 0.06, g: 0.08 }); },
  bird() {
    const base = rand(2200, 3800), n = 2 + ((Math.random() * 4) | 0), pan = rand(-0.8, 0.8), kind = Math.random();
    for (let i = 0; i < n; i++) {
      const at = i * rand(0.08, 0.16);
      if (kind < 0.5) this.tone({ at, f: base, f2: base * rand(1.2, 1.5), type: 'sine', a: 0.01, d: 0.07, g: 0.02, pan, verb: 0.3 });
      else this.tone({ at, f: base * 1.3, f2: base * 0.8, type: 'sine', a: 0.005, d: 0.09, g: 0.018, pan, verb: 0.3, vib: [30, 200] });
    }
  },
  cricket() {
    const pan = rand(-0.9, 0.9), f = rand(4200, 4700), n = 2 + ((Math.random() * 3) | 0);
    for (let k = 0; k < n; k++) for (let i = 0; i < 3; i++) this.tone({ at: k * 0.22 + i * 0.035, f, type: 'sine', a: 0.004, d: 0.02, g: 0.012, pan });
  },
  owl() { const pan = rand(-0.7, 0.7); this.tone({ f: 390, f2: 360, a: 0.06, d: 0.35, g: 0.03, pan, verb: 0.6 }); this.tone({ at: 0.55, f: 380, f2: 340, a: 0.06, hold: 0.25, d: 0.4, g: 0.03, pan, verb: 0.6 }); },
  clink() { const pan = rand(-0.8, 0.8); this.tone({ f: rand(1500, 2100), type: 'triangle', d: 0.5, g: 0.015, fm: [2.76, 0.5], pan, verb: 0.4 }); },
  drip() { const pan = rand(-0.8, 0.8), f = rand(900, 1500); this.tone({ f, f2: f * 1.6, d: 0.08, g: 0.03, pan, verb: 0.8 }); },
  thunder(o) {
    const k = o.dist ?? 0.6, lp = o.muffled ? 220 : 500;
    this.noise({ filter: 'lowpass', f: lp, q: 0.5, a: 0.05 + k * 0.4, hold: 0.3, d: 2.5 + k * 2, g: 0.2 * (1.2 - k), bus: 'amb' });
    if (k < 0.5) this.noise({ filter: 'highpass', f: 1200, d: 0.3, g: 0.12, bus: 'amb' });
  },
  rest() { [392, 330, 262].forEach((f, i) => this.tone({ at: i * 0.25, f, type: 'sine', d: 1.2, g: 0.05, verb: 0.5 })); },

  // ---------------------------------------------------------------- combat
  start() { this.tone({ f: 98, f2: 92, type: 'sawtooth', a: 0.05, hold: 0.3, d: 0.6, g: 0.07, filter: 'lowpass', ff: 700, verb: 0.4 }); this.tone({ f: 147, type: 'sawtooth', a: 0.08, hold: 0.25, d: 0.6, g: 0.05, filter: 'lowpass', ff: 900, verb: 0.4 }); this.tone({ at: 0.02, f: 70, f2: 40, d: 0.5, g: 0.25 }); },
  turn() { if (!this.gate('turn', 0.3)) return; this.tone({ f: 988, type: 'triangle', d: 0.18, g: 0.05 }); this.tone({ f: 1319, at: 0.07, type: 'triangle', d: 0.3, g: 0.05, verb: 0.3 }); },
  swing(o) {
    const heavy = o.heavy, pan = o.pan;
    this.noise({ filter: 'bandpass', f: heavy ? 500 : 900, f2: heavy ? 1600 : 3200, q: 1.4, a: heavy ? 0.06 : 0.03, d: heavy ? 0.18 : 0.12, g: heavy ? 0.12 : 0.09, pan });
  },
  bow(o) { this.tone({ f: 190, f2: 150, type: 'triangle', d: 0.18, g: 0.08, pan: o.pan }); this.noise({ filter: 'highpass', f: 2500, d: 0.06, g: 0.05, pan: o.pan }); },
  arrow(o) { this.noise({ filter: 'bandpass', f: 2600, f2: 1400, q: 3, a: 0.02, d: 0.22, g: 0.05, pan: o.pan }); },
  // black powder: the crack of the charge, a low boom rolling after it, and the hiss of the pan
  // kind: the newer guns' own voices (data/guns.js)
  gunshot(o) {
    const pan = o.pan, k = o.pistol ? 0.7 : 1;
    if (o.kind === 'assault_rifle' || o.kind === 'repeater') {
      const r = o.kind === 'repeater';
      this.noise({ filter: 'highpass', f: r ? 1800 : 2600, d: 0.035, g: 0.18, pan });
      this.noise({ filter: 'lowpass', f: 1800, f2: 260, a: 0.002, d: r ? 0.3 : 0.16, g: 0.24, pan, verb: r ? 0.3 : 0.18 });
      this.tone({ f: r ? 120 : 150, f2: 52, d: 0.12, g: 0.18, pan });
      if (r) { this.noise({ at: 0.12, filter: 'bandpass', f: 2400, q: 4, d: 0.03, g: 0.06, pan }); this.noise({ at: 0.17, filter: 'bandpass', f: 3200, q: 4, d: 0.03, g: 0.06, pan }); } // the lever, down and up
      return;
    }
    if (o.kind === 'shotgun' || o.kind === 'hand_cannon') {
      const c = o.kind === 'hand_cannon';
      this.noise({ filter: 'highpass', f: 1600, d: 0.06, g: 0.2, pan });
      this.noise({ filter: 'lowpass', f: c ? 700 : 1100, f2: 90, a: 0.004, d: c ? 1 : 0.65, g: 0.42, pan, verb: 0.45 });
      this.tone({ f: c ? 62 : 80, f2: 26, d: c ? 0.6 : 0.4, g: 0.32, pan });
      if (!c) this.noise({ at: 0.34, filter: 'bandpass', f: 1500, q: 3, d: 0.05, g: 0.05, pan });
      return;
    }
    if (o.kind === 'rifle') { this.noise({ filter: 'highpass', f: 3000, d: 0.04, g: 0.26, pan }); this.noise({ at: 0.05, filter: 'lowpass', f: 900, f2: 140, a: 0.02, d: 1.1, g: 0.16, pan, verb: 0.6 }); this.tone({ f: 110, f2: 40, d: 0.25, g: 0.2, pan }); return; }
    this.noise({ filter: 'highpass', f: 2200, d: 0.05, g: 0.22 * k, pan });
    this.noise({ filter: 'lowpass', f: 1400, f2: 180, a: 0.003, d: 0.55 * k, g: 0.32 * k, pan, verb: 0.35 });
    this.tone({ f: 95, f2: 38, d: 0.3, g: 0.22 * k, pan });
    this.noise({ at: 0.03, filter: 'bandpass', f: 4200, q: 1.2, d: 0.12, g: 0.03, pan });
  },
  // a bard's phrase: a plucked lute arpeggio, rising for a song of help and falling for a cutting verse
  song(o) {
    const up = o.down ? [784, 659, 523, 392] : [392, 494, 587, 784], pan = o.pan;
    up.forEach((f, i) => { this.tone({ at: i * 0.09, f, type: 'triangle', d: 0.38, g: 0.07, pan }); this.tone({ at: i * 0.09, f: f * 2, type: 'sine', d: 0.18, g: 0.02, pan }); });
  },
  // a shaman's call: a low drone and a breathy rattle
  chant(o) { this.tone({ f: 110, f2: 98, type: 'sawtooth', d: 0.7, g: 0.05, pan: o.pan }); this.tone({ f: 165, type: 'sine', d: 0.7, g: 0.04, pan: o.pan }); for (let i = 0; i < 5; i++) this.noise({ at: i * 0.07, filter: 'bandpass', f: 3000, q: 4, d: 0.05, g: 0.04, pan: o.pan }); },
  // a glass flask breaking where it lands
  shatter(o) { for (let i = 0; i < 6; i++) this.tone({ at: i * rand(0.008, 0.02), f: rand(2400, 4200), type: 'triangle', d: rand(0.05, 0.12), g: 0.035, pan: o.pan }); this.noise({ filter: 'highpass', f: 3500, d: 0.08, g: 0.08, pan: o.pan }); },
  hit(o) {
    const pan = o.pan, crit = o.crit, k = crit ? 1.4 : 1;
    switch (o.dtype) {
      case 'fire': this.noise({ filter: 'lowpass', f: 700, f2: 3000, a: 0.02, d: 0.4, g: 0.14 * k, pan }); for (let i = 0; i < 5; i++) this.noise({ at: rand(0.02, 0.3), filter: 'highpass', f: 3000, d: 0.015, g: 0.05, pan }); break;
      case 'cold': for (const f of [2200, 2930, 3520]) this.tone({ f: f * rand(0.98, 1.02), type: 'sine', d: 0.5, g: 0.035 * k, pan, verb: 0.4 }); this.noise({ filter: 'highpass', f: 5000, d: 0.2, g: 0.06, pan }); break;
      case 'lightning': this.noise({ filter: 'highpass', f: 1500, d: 0.09, g: 0.2 * k, pan }); this.tone({ f: rand(60, 90), type: 'sawtooth', d: 0.2, g: 0.06, pan, filter: 'lowpass', ff: 400 }); this.noise({ at: 0.05, filter: 'lowpass', f: 180, d: 0.7, g: 0.12, pan }); break;
      case 'acid': case 'poison': for (let i = 0; i < 6; i++) this.tone({ at: i * rand(0.03, 0.06), f: rand(300, 700), f2: rand(800, 1300), d: 0.05, g: 0.04, pan }); this.noise({ filter: 'bandpass', f: 1500, d: 0.25, a: 0.02, g: 0.05, pan }); break;
      case 'holy': for (const f of [880, 1320, 1760]) this.tone({ f, type: 'sine', d: 1.1, g: 0.04 * k, pan, verb: 0.6 }); this.noise({ filter: 'highpass', f: 6000, d: 0.4, a: 0.05, g: 0.04, pan }); break;
      case 'negative': this.tone({ f: 70, f2: 45, type: 'sawtooth', a: 0.04, d: 0.5, g: 0.08 * k, pan, filter: 'lowpass', ff: 400 }); this.tone({ f: 73, type: 'sawtooth', a: 0.04, d: 0.5, g: 0.06, pan, filter: 'lowpass', ff: 400 }); this.noise({ filter: 'bandpass', f: 300, q: 3, d: 0.4, g: 0.06, pan }); break;
      case 'force': case 'arcane': this.tone({ f: 700, f2: 180, type: 'sine', d: 0.25, g: 0.1 * k, pan, fm: [1.5, 1.2] }); this.noise({ filter: 'bandpass', f: 1200, d: 0.08, g: 0.06, pan }); break;
      case 'sonic': this.tone({ f: 420, type: 'square', d: 0.3, g: 0.04, pan, vib: [24, 60], filter: 'lowpass', ff: 2000 }); break;
      case 'pierce': this.noise({ filter: 'highpass', f: 2500, d: 0.05, g: 0.1 * k, pan }); this.tone({ f: 160, f2: 60, d: 0.1, g: 0.14 * k, pan }); break;
      case 'blunt': this.tone({ f: 120, f2: 45, d: 0.2, g: 0.24 * k, pan }); this.noise({ filter: 'lowpass', f: 700, d: 0.12, g: 0.12 * k, pan }); break;
      default: this.noise({ filter: 'bandpass', f: 2400, f2: 900, q: 1, d: 0.12, g: 0.13 * k, pan }); this.tone({ f: 180, f2: 70, type: 'triangle', d: 0.12, g: 0.13 * k, pan });
    }
    if (crit) { this.tone({ f: 2400, type: 'triangle', d: 0.4, g: 0.05, fm: [2.76, 0.6], pan, verb: 0.3 }); this.tone({ f: 80, f2: 35, d: 0.3, g: 0.2, pan }); }
    if (o.kill) this.tone({ at: 0.04, f: 90, f2: 40, d: 0.35, g: 0.16, pan });
  },
  block(o) { this.tone({ f: 1250, type: 'triangle', d: 0.35, g: 0.08, fm: [2.4, 0.7], pan: o.pan, verb: 0.2 }); this.noise({ filter: 'bandpass', f: 3000, q: 1.5, d: 0.06, g: 0.1, pan: o.pan }); this.tone({ f: 140, f2: 80, d: 0.1, g: 0.1, pan: o.pan }); },
  deflect(o) { this.tone({ f: 2100, f2: 1700, type: 'triangle', d: 0.25, g: 0.06, fm: [2.1, 0.5], pan: o.pan }); this.noise({ filter: 'highpass', f: 3500, d: 0.05, g: 0.06, pan: o.pan }); },
  miss(o) { this.noise({ filter: 'bandpass', f: 1600, f2: 600, q: 2, a: 0.02, d: 0.14, g: 0.06, pan: o.pan }); },
  cast(o) {
    const pan = o.pan, col = { fire: 300, cold: 900, lightning: 600, holy: 660, negative: 110, acid: 400, poison: 350, sonic: 500, heal: 523, force: 440 }[o.dtype] || 440;
    this.tone({ f: col, f2: col * 2, type: 'sine', a: 0.25, d: 0.12, g: 0.05, pan, vib: [7, col * 0.02], verb: 0.4 });
    this.tone({ f: col * 1.5, f2: col * 3, type: 'triangle', a: 0.25, d: 0.1, g: 0.025, pan });
    this.noise({ filter: 'bandpass', f: 800, f2: 4000, q: 2, a: 0.28, d: 0.05, g: 0.04, pan });
  },
  release(o) {
    const pan = o.pan;
    if (o.dtype === 'lightning') { this.noise({ filter: 'highpass', f: 2000, d: 0.12, g: 0.18, pan }); this.tone({ f: 1200, f2: 200, type: 'sawtooth', d: 0.1, g: 0.03, pan }); }
    else if (o.dtype === 'fire') this.noise({ filter: 'lowpass', f: 400, f2: 2400, a: 0.02, d: 0.3, g: 0.12, pan });
    else if (o.dtype === 'cold') this.noise({ filter: 'highpass', f: 3000, f2: 6000, a: 0.02, d: 0.25, g: 0.07, pan });
    else this.noise({ filter: 'bandpass', f: 600, f2: 2500, q: 1, a: 0.02, d: 0.22, g: 0.07, pan });
  },
  explode(o) {
    const pan = o.pan, big = (o.size || 1) > 1;
    this.tone({ f: 90, f2: 30, d: 0.7, g: big ? 0.35 : 0.25, pan });
    this.noise({ filter: 'lowpass', f: 2200, f2: 200, a: 0.005, d: big ? 1.1 : 0.8, g: big ? 0.25 : 0.18, pan, verb: 0.3 });
    if (o.dtype === 'fire') for (let i = 0; i < 8; i++) this.noise({ at: rand(0.1, 0.7), filter: 'highpass', f: 3000, d: 0.02, g: 0.05, pan });
  },
  heal(o) { [659, 880, 1109, 1319].forEach((f, i) => this.tone({ at: i * 0.06, f, type: 'sine', d: 0.5, g: 0.04, pan: o.pan, verb: 0.5 })); },
  buff(o) { this.tone({ f: 523, f2: 1046, type: 'triangle', a: 0.05, d: 0.35, g: 0.05, pan: o.pan, verb: 0.4 }); this.tone({ f: 784, f2: 1568, type: 'sine', at: 0.05, a: 0.05, d: 0.35, g: 0.03, pan: o.pan }); },
  debuff(o) { this.tone({ f: 600, f2: 300, type: 'triangle', a: 0.02, d: 0.35, g: 0.05, pan: o.pan, vib: [9, 15] }); },
  freeze(o) { this.noise({ filter: 'highpass', f: 4000, a: 0.05, d: 0.35, g: 0.08, pan: o.pan }); for (let i = 0; i < 4; i++) this.tone({ at: i * 0.05, f: rand(2500, 4200), type: 'sine', d: 0.2, g: 0.025, pan: o.pan }); },
  steam(o) { this.noise({ filter: 'highpass', f: 2500, a: 0.03, d: 0.6, g: 0.09, pan: o.pan }); },
  slam(o) { this.tone({ f: 70, f2: 30, d: 0.5, g: 0.3, pan: o.pan }); this.noise({ filter: 'lowpass', f: 900, d: 0.3, g: 0.15, pan: o.pan }); },
  shield(o) { this.tone({ f: 330, type: 'triangle', a: 0.02, d: 0.4, g: 0.05, pan: o.pan, fm: [2, 0.3] }); },
  death(o) {
    if (o.undead) { this.tone({ f: 300, f2: 60, type: 'sawtooth', a: 0.02, d: 0.8, g: 0.05, pan: o.pan, filter: 'lowpass', ff: 1200, vib: [8, 20] }); this.noise({ filter: 'bandpass', f: 600, f2: 150, a: 0.05, d: 0.8, g: 0.07, pan: o.pan, verb: 0.4 }); return; }
    this.tone({ f: 100, f2: 50, d: 0.3, g: 0.18, pan: o.pan }); this.noise({ at: 0.18, filter: 'lowpass', f: 600, d: 0.2, g: 0.1, pan: o.pan });
  },
  summon(o) { this.tone({ f: 200, f2: 800, type: 'sine', a: 0.3, d: 0.3, g: 0.06, pan: o.pan, verb: 0.5, vib: [6, 10] }); this.noise({ filter: 'bandpass', f: 400, f2: 3000, q: 2, a: 0.3, d: 0.2, g: 0.05, pan: o.pan }); },
  // a deck riffled: Trap Trick's cards in the air (game/ttnight.js)
  riffle() { if (!this.gate('riffle', 0.15)) return; for (let i = 0; i < 8; i++) this.noise({ at: i * 0.022 + rand(0, 0.006), filter: 'bandpass', f: rand(2600, 4400), q: 1.4, d: 0.025, g: 0.04 }); this.noise({ at: 0.19, filter: 'bandpass', f: 1800, q: 0.9, d: 0.06, g: 0.05 }); },
  // great skills (game/spectacle.js): a heart held and beating, a bell overhead, a clock that runs and stops
  heartbeat(o) { for (const at of [0, 0.17, 0.42, 0.59]) this.tone({ at, f: at === 0.17 || at === 0.59 ? 58 : 72, f2: 38, d: 0.16, g: 0.32, pan: o.pan }); },
  bell(o) { [220, 442, 663, 1190].forEach((f, i) => this.tone({ f, type: 'sine', a: 0.004, d: 1.9 - i * 0.35, g: [0.13, 0.08, 0.05, 0.025][i], pan: o.pan, verb: 0.6, fm: [1.41, 0.02] })); },
  clock(o) { for (let i = 0; i < 6; i++) this.noise({ at: i * 0.12, filter: 'bandpass', f: i % 2 ? 2100 : 3000, q: 8, d: 0.03, g: 0.16, pan: o.pan }); this.tone({ at: 0.74, f: 196, f2: 60, type: 'triangle', d: 0.9, g: 0.12, pan: o.pan, verb: 0.6 }); },
  vanish(o) { this.noise({ filter: 'bandpass', f: 2500, f2: 500, q: 1, a: 0.02, d: 0.3, g: 0.06, pan: o.pan }); },
  // the arena's stands (rpg/crowd.js): a roar that swells with the size of what happened, a gasp, a groan, boos
  crowd(o) {
    if (!this.gate('crowd', 0.3)) return;
    const k = (o.size || 1) * (0.6 + 0.5 * (o.full ?? 0.8)); // (the fuller the stands, the more of them there are to hear)
    if (o.kind === 'roar') {
      this.noise({ filter: 'bandpass', f: 700, f2: 1100, q: 0.6, a: 0.12, hold: 0.15 * k, d: 0.7 + 0.35 * k, g: 0.04 + 0.025 * k, verb: 0.5 });
      this.noise({ filter: 'bandpass', f: 2200, f2: 1600, q: 1.2, a: 0.08, hold: 0.1 * k, d: 0.5 + 0.3 * k, g: 0.015 + 0.01 * k, verb: 0.4 });
      for (let i = 0; i < 2 + k; i++) this.tone({ at: 0.05 + i * 0.07, f: rand(260, 420), f2: rand(380, 560), type: 'sawtooth', a: 0.06, d: 0.45, g: 0.008, filter: 'lowpass', ff: 1400, vib: [5, 8], verb: 0.5 });
    } else if (o.kind === 'gasp') this.noise({ filter: 'bandpass', f: 1500, f2: 900, q: 0.9, a: 0.05, d: 0.45, g: 0.035, verb: 0.4 });
    else if (o.kind === 'groan') { this.noise({ filter: 'lowpass', f: 600, f2: 350, q: 0.7, a: 0.1, d: 0.6, g: 0.035, verb: 0.4 }); this.tone({ f: 180, f2: 130, type: 'sawtooth', a: 0.1, d: 0.6, g: 0.008, filter: 'lowpass', ff: 700, verb: 0.4 }); }
    else if (o.kind === 'boo') for (let i = 0; i < 3; i++) this.tone({ at: i * 0.05, f: rand(140, 190), f2: rand(110, 140), type: 'sawtooth', a: 0.08, hold: 0.25 * k, d: 0.5, g: 0.012, filter: 'lowpass', ff: 600, vib: [4, 6], verb: 0.4 });
  },
  victory() { if (this.score.sting('sting_victory')) return; this.duck(4); [[0, 523], [0.14, 659], [0.28, 784], [0.42, 1047]].forEach(([at, f]) => { this.tone({ at, f, type: 'triangle', d: at > 0.4 ? 1.3 : 0.25, g: 0.08, verb: 0.4 }); this.tone({ at, f: f / 2, type: 'sine', d: at > 0.4 ? 1.3 : 0.25, g: 0.05 }); }); },
  defeat() { if (this.score.sting('sting_defeat')) return; this.duck(5); [[0, 392], [0.3, 349], [0.6, 311], [0.9, 262]].forEach(([at, f]) => this.tone({ at, f, type: 'triangle', a: 0.03, d: at > 0.8 ? 1.8 : 0.4, g: 0.07, verb: 0.5, filter: 'lowpass', ff: 1500 })); },
  // the doors of the Throne Room: a deep boom that rolls away down the hall
  throne_doors() { this.duck(1.2); this.tone({ f: 62, f2: 38, type: 'sine', a: 0.01, d: 2.2, g: 0.26, verb: 0.9 }); this.noise({ filter: 'lowpass', f: 220, a: 0.01, d: 1.4, g: 0.2, verb: 0.9 }); this.tone({ at: 0.05, f: 124, f2: 70, type: 'triangle', d: 0.9, g: 0.06, verb: 0.8 }); },
  // Ainz rising from the throne: a boom, and a dissonant swell under it that does not resolve
  aura() {
    this.tone({ f: 55, f2: 31, type: 'sawtooth', a: 0.02, d: 3, g: 0.15, filter: 'lowpass', ff: 320, verb: 0.7 });
    this.tone({ f: 58.3, f2: 32, type: 'sawtooth', a: 0.05, d: 2.8, g: 0.1, filter: 'lowpass', ff: 280, verb: 0.7 });
    this.noise({ filter: 'lowpass', f: 160, a: 0.01, d: 1.8, g: 0.24, verb: 0.6 });
    for (const [f, at] of [[146.8, 0.1], [155.6, 0.35], [207.7, 0.6], [220, 0.85]]) this.tone({ at, f, type: 'triangle', a: 0.7, d: 2.8, g: 0.032, verb: 0.9, vib: [5, 4] });
  },
  fled() { this.noise({ filter: 'bandpass', f: 800, f2: 2400, q: 1, a: 0.05, d: 0.3, g: 0.06 }); for (let i = 0; i < 4; i++) this.noise({ at: 0.1 + i * 0.13, filter: 'bandpass', f: rand(450, 700), d: 0.07, g: 0.07 * (1 - i * 0.2) }); },
};

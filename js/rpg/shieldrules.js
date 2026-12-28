// The rule of the guardian who keeps the World shield (data/shieldlegends.js SHIELD_BOSSES), in the same shape as the rest
// (rpg/bossrules.js, which takes it in and lists what each hook is for). All of it is this game's own.
const cheb = (ax, az, bx, bz) => Math.max(Math.abs(ax - bx), Math.abs(az - bz));
const pct = (u, f) => Math.max(1, Math.round(u.maxHp * f));
const show = (u, id, value) => { u.statuses = u.statuses.filter((s) => s.id !== id); if (value) u.statuses.push({ id, turns: 99, bq: 1 }); };
const blow = (o) => !o.env && !o.dot;
const N = {};

// ---------------------------------------------------------------- Grandfather Underhouse: three knocks he can put up with
export const KNOCKS = 3, SHELL = 0.15, NECK = 1.6;
N.into_the_shell = {
  init(B) {
    const M = this.bq.mods, D = B.bqd;
    D.knocks = 0;
    if (M.patient) { D.neck = 2; show(B, 'neck_out', true); }
    if (M.startled) N.into_the_shell.tuck.call(this, B, 'He has gone in already. It was all a bit sudden.');
  },
  tuck(B, text) { B.bqd.tucked = true; B.bqd.neck = 0; show(B, 'neck_out', false); show(B, 'in_shell', true); this.emit({ type: 'callout', uid: B.uid, label: 'Into the shell', text }); },
  turn(B) {
    const D = B.bqd, quiet = !D.knocks && !D.tucked && D.turns > 1;
    D.knocks = 0; D.key = null;
    if (D.tucked) {
      D.tucked = false; show(B, 'in_shell', false);
      this.emit({ type: 'callout', uid: B.uid, label: 'Out again', text: `${B.name} puts his head out, and looks about. He can put up with ${KNOCKS} more attacks.` });
      return;
    }
    if (D.neck > 0 && !--D.neck) { show(B, 'neck_out', false); this.emit({ type: 'text', uid: B.uid, text: `${B.name} draws his neck in a little.` }); }
    if (quiet && !D.neck) {
      D.neck = 1; show(B, 'neck_out', true);
      this.emit({ type: 'callout', uid: B.uid, label: 'Neck out', text: `Nobody has knocked. ${B.name} puts his neck right out to see what is the matter: everything does him 60% more until his next turn.` });
      this.bqSay(B, this.rng.pick(['Is anybody... there?', 'It has gone very... quiet.', 'Is it the washing?']));
    }
  },
  dmg(B, t, n, dtype, src, o) {
    if (t !== B || !src || src.side === B.side || !blow(o)) return n;
    const D = B.bqd, key = `${this.turnKey}:${src.uid}`;
    if (!D.tucked && D.key !== key) { // one knock for an attack, however many blows it lands
      if (D.knocks >= KNOCKS) {
        N.into_the_shell.tuck.call(this, B, `That is one knock too many. ${B.name} goes into his shell until his next turn, and attacks do him 85% less.`);
        (this.bqPending ||= []).push(() => { for (const v of this.bqFoes(B)) if (cheb(v.x, v.z, B.x, B.z) <= 1) this.bqStep(v, Math.sign(v.x - B.x), Math.sign(v.z - B.z)); });
      } else {
        D.knocks++;
        this.emit({ type: 'callout', uid: B.uid, label: `${D.knocks} of ${KNOCKS}`, text: D.knocks < KNOCKS ? `${B.name} can put up with ${KNOCKS - D.knocks} more before his next turn.` : `${B.name} has had enough for now. One more attack before his next turn and he goes into his shell.` });
      }
    }
    D.key = key;
    return n * (D.tucked ? SHELL : D.neck > 0 ? NECK : 1);
  },
  marks(B) {
    const out = [];
    if (B.bqd.knocks >= KNOCKS && !B.bqd.tucked) for (let z = -1; z <= 1; z++) for (let x = -1; x <= 1; x++) if (x || z) out.push({ x: B.x + x, z: B.z + z, type: 'bmark' });
    return out;
  },
  // Auto: the three knocks go to blows worth one, and nobody is the fourth
  aiBlow(B, u, t, ab, e) {
    if (t !== B) return e;
    const D = B.bqd, k = D.neck > 0 ? NECK : 1;
    if (D.tucked) return e * SHELL * 0.5;
    if (D.key !== `${this.turnKey}:${u.uid}` && D.knocks >= KNOCKS) return Math.min(0, e * SHELL - pct(B, 0.02));
    return e * k;
  },
};

export const SHIELD_RULES = N;

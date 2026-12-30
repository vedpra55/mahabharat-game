import { Contender } from './contender'; import type { Ranga } from '../src/sim/ranga'; import { idle, type Input } from '../src/sim/sim'; import { wrap } from '../src/sim/rng'; import { sweet } from '../src/sim/grip'; import { Wrestler } from './wrestler';
/** The test player for Chapter 4. Same reaction time and care as before. */
export class Champion extends Contender {
  private grip4: Wrestler | null = null;
  constructor(public a: Ranga, skill = 1, rnd = () => 0.5) { super(a, skill, rnd); }
  private since = 0; private was: unknown = null; private blank = false; private err = 0; private pick4 = 0; private roll = 0; private steer = 0;
  private ready(what: unknown, base: number) { if (what !== this.was) { this.was = what; this.since = 0; this.blank = this.rnd() > 0.88 + this.skill * 0.11; } return (this.since += 1 / 60) > base + (1 - this.skill) * 0.55 && !this.blank; }
  step(): Input {
    const g = this.a, s = g.sim, p = s.player; if (g.chapter !== 4) return super.step(); const i = idle(); this.t++; if (g.talk) { i.dodge = g.talk.t > 1.8; return i; } if (g.cutT >= 0 || !g.busy || g.failT >= 0) return i;
    if (g.bout) return (this.grip4 ??= new Wrestler(this.skill, this.rnd)).step(g.bout, i);
    if (g.part === 'archery') { const b = g.boards[g.marks.length]; if (!b || b.st !== 'up') return i; if (p.st !== 'draw') this.err = (this.rnd() + this.rnd() - 1) * (0.45 + (1 - this.skill) * 1.7); const T = (p.z - b.z) / 40, x = b.x0 + Math.sin(b.ph + b.w * T) * b.amp + this.err - 0.5 * s.gust * T * T * this.skill; i.ax = x; i.az = b.z; i.attack = b.up > 0.9 && !(p.st === 'draw' && sweet(s.bow.over) && s.bow.over > 0.05 + (1 - this.skill) * 0.5 * this.rnd()) && !(s.bow.over > 0.6); i.press = i.attack && p.st === 'move' && this.t % 20 === 0; return i; }
    if (g.rath && !g.run) {
      const R = g.rath, L = R.targets(); if (this.t % 30 === 0) { this.err = (this.rnd() + this.rnd() - 1) * (0.05 + (1 - this.skill) * 0.22); this.pick4 = this.rnd(); } const w = L.filter((q) => q.g || R.phase).sort((a, b) => Math.hypot(a.x - R.x, a.z - R.z) - Math.hypot(b.x - R.x, b.z - R.z))[0]; if (w) { const a = Math.atan2(w.x - R.x, w.z - R.z) + this.err; i.ax = R.x + Math.sin(a) * 20; i.az = R.z + Math.cos(a) * 20; i.attack = !(R.pull.on && R.pull.k >= 1 && R.pull.over > 0.05 + (1 - this.skill) * 0.4); } i.mz = R.breath.v > 0.3 && R.gap > 9 ? -1 : 0; if (R.phase && Math.abs(R.gap) < 4 && !this.steer) i.mx = Math.sign(R.foe.u - R.u);
      const m = R.spears.find((q) => q.t < q.full && Math.abs(q.u - R.u) < 1.5); if (m && this.ready(m, 0.3)) { if (this.t % 20 === 0 || !this.steer) this.steer = m.u > 3 ? -1 : m.u < -3 ? 1 : R.u >= m.u ? 1 : -1; i.mx = this.steer; } else this.steer = 0; return i;
    }
    if (g.duel && g.armed) {
      const f = s.foes().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (!f) return i; const d = Math.hypot(f.x - p.x, f.z - p.z); i.ax = f.x; i.az = f.z; const fire = g.burns.find((b) => b.t > 0.7 && Math.hypot(b.x - p.x, b.z - p.z) < 1.6); if (fire) { i.mx = p.x - fire.x; i.mz = p.z - fire.z; if (this.t % 24 === 0) i.dodge = true; return i; }
      const T = s.foes().find((q) => q.st === 'wind' && Math.hypot(q.x - p.x, q.z - p.z) < 4.6); if (T && T.dur - T.t < 0.26 - (1 - this.skill) * 0.1) { if (this.was !== T.atk || this.since > 2) { this.was = T.atk; this.since = 0; this.roll = this.rnd(); } if (this.roll < this.skill * 0.85) { i.ax = T.x; i.az = T.z; if (p.stam > 40 && !T.atk?.red) i.block = true; else if (p.st !== 'dodge' && this.t % 6 === 0) { i.dodge = true; i.mx = -(T.x - p.x); i.mz = -(T.z - p.z); } return i; } } this.since += 1 / 60; if (p.st === 'block') { i.block = f.st === 'wind' || f.st === 'strike'; }
      if (f.ai!.def.guard && f.st === 'block' && d < 3) { const c = this.t % 80; i.press = c === 0; i.attack = c < 45; return i; } const open = f.st === 'recover' || f.st === 'stagger'; if (d > 2.4) { i.mx = (f.x - p.x) / d; i.mz = (f.z - p.z) / d; } else if (p.stam > 16 && (open ? this.t % 8 === 0 : this.t % Math.round(34 + (1 - this.skill) * 10) === 0) && Math.abs(wrap(Math.atan2(f.x - p.x, f.z - p.z) - p.face)) < 1.4) i.press = true; return i;
    }
    const near = g.near; if (near && near.k !== 'bless' && this.t % 12 === 0) { i.go = true; return i; } const G = g.goal(), at = G?.at[0]; if (at && (!near || near.k === 'bless')) { const m = g.me; if (g.run) { i.mx = Math.max(-1, Math.min(1, at[0] - m.x)); i.mz = Math.max(-1, Math.min(1, at[1] - m.z)); } else if (Math.hypot(at[0] - m.x, at[1] - m.z) > 0.9) this.walk(i, ...at); } return i;
  }
}

import { Champion } from './champion'; import type { Gohar } from '../src/sim/gohar'; import { idle, type Fighter, type Input } from '../src/sim/sim'; import { wrap } from '../src/sim/rng'; import { YUDDH } from '../src/sim/yuddhmap';
/** The test player for Chapter 5. Same reaction time and care as before. */
export class Warrior extends Champion {
  constructor(public w: Gohar, skill = 1, rnd = () => 0.5, public kill = false) { super(w, skill, rnd); }
  private err5 = 0; private way5 = 0; private seen5: unknown = null; private late5 = 0; private roll5 = 0; private old: unknown = null; plan = 0;
  protected spot(what: unknown, base: number) { if (what !== this.seen5) { this.seen5 = what; this.late5 = 0; } return (this.late5 += 1 / 60) > base + (1 - this.skill) * 0.5; }
  protected brawl(i: Input, f: Fighter) {
    const s = this.w.sim, p = s.player, d = Math.hypot(f.x - p.x, f.z - p.z); i.ax = f.x; i.az = f.z; const T = s.foes().find((q) => (q.st === 'wind' && q.kind !== 'archer') && q.ai!.mark === p.id && Math.hypot(q.x - p.x, q.z - p.z) < 4.6);
    if (T && T.dur - T.t < 0.26 - (1 - this.skill) * 0.1) { if (this.old !== T.atk) { this.old = T.atk; this.roll5 = this.rnd(); } if (this.roll5 < this.skill * 0.85) { i.ax = T.x; i.az = T.z; if (p.stam > 40 && !T.atk?.red) i.block = true; else if (p.st !== 'dodge' && this.t % 6 === 0) { i.dodge = true; i.mx = p.x - T.x; i.mz = p.z - T.z; } return; } } else if (!T) this.old = null;
    if (f.ai!.def.guard && f.st === 'block' && d < 3) { const c = this.t % 80; i.press = c === 0; i.attack = c < 45; return; }
    if (d > 2.3) this.walk(i, f.x, f.z); else { const open = f.st === 'recover' || f.st === 'stagger' || f.ai!.mark !== p.id; if (p.stam > 16 && this.t % (open ? 9 : Math.round(20 + (1 - this.skill) * 12)) === 0 && Math.abs(wrap(Math.atan2(f.x - p.x, f.z - p.z) - p.face)) < 1.6) { i.press = i.attack = true; } }
  }
  step(): Input {
    const g = this.w, s = g.sim, p = s.player; if (g.chapter !== 5) return super.step(); const i = idle(); this.t++; if (g.wait === 'choice') { if (this.spot('choice', 1)) g.choose(this.kill); return i; } if (g.talk) { i.dodge = g.talk.t > 1.8; return i; } if (g.cutT >= 0 || !g.busy || g.failT >= 0) return i;
    if (g.charge && !g.run) {
      const R = g.charge; if (this.t % 30 === 0) this.err5 = (this.rnd() + this.rnd() - 1) * (0.03 + (1 - this.skill) * 0.1); const L = R.targets().filter((q) => !q.m || !q.m.hid || this.skill < 0.6), near = L.sort((a, b) => Math.hypot(a.x - R.x, a.z - R.z) - Math.hypot(b.x - R.x, b.z - R.z)), w = near.find((q) => q.m) ?? near[0]; if (w && this.spot(w.g ?? w.m, 0.3)) { const a = Math.atan2(w.x - R.x, w.z - R.z) + this.err5; i.ax = R.x + Math.sin(a) * 30; i.az = R.z + Math.cos(a) * 30; i.attack = !(R.pull.on && R.pull.k >= 1 && R.pull.over > 0.05 + (1 - this.skill) * 0.3); }
      const m = R.spears.find((q) => q.t < q.full && q.t > 0.25 + (1 - this.skill) * 0.4 && Math.abs(q.u - R.u) < 1.6); if (m) i.mx = m.u > 6 ? -1 : m.u < -6 ? 1 : R.u >= m.u ? 1 : -1; else if (R.gaj) i.mx = R.gaj.u > R.u ? -1 : 1; return i;
    }
    if (g.run && g.course) { const r = g.run, w = g.course; i.mz = -1; let u = r.u; for (const q of w.posts) if (q.d > r.d - 0.5 && q.d < r.d + 9 && Math.abs(q.u - r.u) < q.r + 0.8) u = q.u + (q.u > 0 ? -1 : 1) * (q.r + 1.3); i.mx = Math.max(-1, Math.min(1, (u - r.u) * 2)); const o = w.low.find((q) => q.d - r.d > 0 && q.d - r.d < 1.9 && Math.abs(q.u - r.u) < q.w + 0.3); i.dodge = !!o && this.skill > 0.3; return i; }
    const v = g.volleys.find((q) => q.t < q.full && q.t > 0.2 + (1 - this.skill) * 0.4 && Math.hypot(q.x - p.x, q.z - p.z) < 2.4); if (v && !g.covered(p.x, p.z)) { const dx = p.x - v.x || 0.3, dz = p.z - v.z || 0.3; i.mx = dx; i.mz = dz; if (this.t % 20 === 0) i.dodge = true; return i; }
    if (g.near) { if (this.t % 12 === 0) i.go = true; return i; }
    const G = g.goal(), foes = s.foes().filter((f) => !f.ai!.leave && !f.ai!.wait).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); if (g.armed && foes.length) {
      if (g.part === 'king5' && g.stage === 3) { const f = foes.filter((q) => q.ai!.prey).sort((a, b) => Math.hypot(a.x - YUDDH.rath[0], a.z - YUDDH.rath[1]) - Math.hypot(b.x - YUDDH.rath[0], b.z - YUDDH.rath[1]))[0]; if (f && Math.hypot(f.x - YUDDH.rath[0], f.z - YUDDH.rath[1]) < 12) { this.brawl(i, f); return i; } }
      const f = foes[0], d = Math.hypot(f.x - p.x, f.z - p.z); if (d < (g.part === 'battle' ? 3.6 : 7) || g.part === 'duel5') { this.brawl(i, f); return i; }
      const tag = g.part === 'battle' ? (['hill', 'ring', 'pen'] as const).find((q) => foes.some((x) => x.tag === q)) : null; if (tag) { this.brawl(i, foes.find((x) => x.tag === tag)!); return i; }
    }
    if (G?.at.length) { const at = g.part === 'battle' ? G.at[this.plan % G.at.length] : G.at[0]; if (Math.hypot(at[0] - p.x, at[1] - p.z) > 0.9) this.walk(i, ...at); } return i;
  }
}

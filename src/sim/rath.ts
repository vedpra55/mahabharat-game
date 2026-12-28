import { Rng, clamp, wrap } from './rng';
import { DT, type Arrow, type Input } from './sim';
import { Helm, cross, type Course, type RoadEv } from './road';
import { Breath, Pull } from './grip';
/** The chase in the rain: two chariots, a dark road. Your horses run by themselves and go round what they can. You steer, you call for more speed, you pull the bow, and beside him you can ram his wheel. At the end of the road a boat waits for him. Pure rules, no drawing. */
export const RATH = { run: 15.4, side: 6.6, /** more speed when you call the horses, and less when you hold them back */ urge: 3.1, hold: 6, /** so far, and he is gone */ far: 78, start: 44, near: 7, wheel: 18, arrow: 52, /** this close, an arrow hits harder */ close: 17, /** he is at the boat this far before the end of the road */ quay: 34 };
export interface Rath2 { id: number; d: number; u: number; v: number; vu: number; hp: number; st: 'come' | 'ride' | 'aim' | 'fall' | 'off'; t: number; side: 1 | -1; at: number; cool: number; flash: number; back: number }
/** A spear on its way: the place on the road where it will strike. */ export interface Spear { d: number; u: number; t: number; full: number; from: [number, number]; hit: boolean }
export class Rath {
  d: number; u = 0; v = 12; vu = 0; face = Math.PI; lean = 0; spin = 0; st: 'wait' | 'go' | 'lost' | 'won' = 'wait'; t = 0; time = 0; hurt = 0; aim = Math.PI; shotT = 9; cool = 0; arrows: Arrow[] = []; spears: Spear[] = []; guards: Rath2[] = []; events: RoadEv[] = []; hits = 0; bumps = 0; down = 0; pull = new Pull(0.55); breath = new Breath(0.21, 0.1); urging = false; /** how the chase was lost */ why: 'far' | 'boat' = 'far'; /** the two chariots touch: time until the next blow counts */ private ramT = 0; rams = 0; /** the last arrow: 1 weak, 2 full, 3 at the best moment */ best = 0;
  /** His chariot. `hp` is the wheel. */ foe = { d: 0, u: 0, v: 13, vu: 0, hp: RATH.wheel, st: 'run' as 'run' | 'broke', t: 0, flash: 0, face: Math.PI, spin: 0, cool: 3, tip: 0, wind: 0 }; private helm = new Helm(); private helm2 = new Helm(); private r: Rng; private id = 1; private bump = 0; private wet = 0; private sent = 0; private lineT = 0; private line = 0;
  constructor(public c: Course, seed: number, /** 0 his guards first, 1 only the wheel is left */ public phase: 0 | 1 = 0, /** below 1: he drives slower and his men are slower to throw */ public ease = 1, /** how far off the arrow finds its man by itself, in radians */ public help = 0.12) { this.r = new Rng(seed * 3 + 11); this.d = phase ? 720 : 24; for (const o of c.low) if (o.d < this.d + 30) o.hit = true; for (const m of c.movers) if (m.d < this.d + 40) m.st = 'gone'; this.foe.d = this.d + RATH.start; if (phase) { this.sent = MEN.length; this.down = MEN.length; } }
  get x() { return this.c.X(this.d) + this.u; } get z() { return -this.d; } get gap() { return this.foe.d - this.d; } get fx() { return this.c.X(this.foe.d) + this.foe.u; }
  /** Where he reaches his boat, and the seconds he needs to get there. */ get quay() { return this.c.len - RATH.quay; } get left4() { return Math.max(0, (this.quay - this.foe.d) / 14.95); }
  /** Men who still ride for him. */ get left() { return MEN.length - this.down; }
  private ev(k: Exclude<RoadEv['k'], 'fall'>, x = this.x, z = this.z) { this.events.push({ k, x, z }); }
  private slow(k: number) { this.v *= k; this.hurt = 1; this.bumps++; }
  private blocks() { const c = this.c; return [...c.posts.map((p) => ({ d: p.d, u: p.u, w: p.r + 1.35 })), ...c.low.filter((o) => !o.hit && o.t > 0.3).map((o) => ({ d: o.d, u: o.u, w: o.w + 0.9 })), ...c.movers.filter((m) => m.st === 'go' && !m.hit).map((m) => ({ d: m.d, u: m.u + m.vu * clamp((m.d - this.d) / Math.max(5, this.v), 0, 2), w: m.r + 1.3 }))]; }
  step(i: Input) {
    const c = this.c, F = this.foe; this.t += DT; this.hurt = Math.max(0, this.hurt - DT * 2); this.cool -= DT; this.shotT += DT; this.bump -= DT; F.t += DT; F.flash = Math.max(0, F.flash - DT * 4); this.fly(); if (this.st === 'wait') return;
    const on = this.st === 'go'; if (on) this.time += DT; cross(c, this.d);
    // my chariot
    this.urging = this.breath.step(on && i.mz < -0.3); const near = clamp(1 - Math.abs(this.gap - 1.4) / 9, 0, 1), base = RATH.run + clamp((this.gap - 40) * 0.05, 0, 1.4), beside = F.v + clamp((this.gap - 0.6) * 0.9, -3, 3.2), want = this.st === 'won' ? 0 : on && i.mz > 0.3 ? base - RATH.hold : this.gap < 3 ? Math.min(base + (this.urging ? RATH.urge : 0), beside) : base + (this.urging ? RATH.urge * (this.gap < 24 ? 1.15 : 1) : 0); void near; const mud = c.mud.some(([d, u, w]) => Math.hypot((this.d - d) * 0.8, this.u - u) < w), B = this.blocks(), lim = c.half - 1.1; this.v += (Math.min(want, mud ? 10 : 99) - this.v) * (1 - Math.exp(-DT * (this.st === 'won' ? 0.95 : mud ? 2 : this.gap < 4 || i.mz > 0.3 ? 2 : 0.85))); if (this.st === 'won') this.v = Math.max(0, this.v - 1.2 * DT);
    if (mud && (this.wet -= DT) < 0) { this.wet = 0.22; this.ev('splash'); } this.vu = this.helm.turn(on ? i.mx : 0, this.vu, RATH.side * clamp(this.v / 8, 0.3, 1), false, this.d, this.u, this.v, lim, B); this.d += this.v * DT; this.u = clamp(this.u + this.vu * DT, -lim, lim); if (Math.abs(this.u) >= lim) this.vu = 0; this.spin += (this.v * DT) / 0.62; this.lean += (clamp(-this.vu * 0.02, -0.12, 0.12) - this.lean) * 6 * DT; this.face = Math.atan2((c.X(this.d + 2) - c.X(this.d - 2)) / 4 + this.vu / Math.max(6, this.v), -1);
    if (on && this.bump <= 0) for (const p of [...c.posts.map((q) => ({ d: q.d, u: q.u, w: q.r + 0.75, o: null as any })), ...c.low.filter((o) => !o.hit && o.t >= 0.9).map((o) => ({ d: o.d, u: o.u, w: o.w + 0.5, o })), ...c.movers.filter((m) => m.st === 'go' && !m.hit).map((m) => ({ d: m.d, u: m.u, w: m.r + 0.8, o: m }))]) if (Math.abs(p.d - this.d) < 1.1 && Math.abs(p.u - this.u) < p.w) { this.bump = 1.2; if (p.o) p.o.hit = true; this.slow(0.5); this.vu = (this.u < p.u ? -1 : 1) * 4; this.ev('ram'); this.ev('bump'); break; }
    // trees that fall across the road, struck by lightning
    for (const o of c.low) { if (o.t < 0 && o.d - this.d < 38 && o.d > this.d) { o.t = 0; this.ev('bolt', c.X(o.d) + o.u, -o.d); this.ev('creak', c.X(o.d) + o.u, -o.d); } else if (o.t >= 0 && o.t < 1.1) o.t += DT * 1.1; }
    this.his(on); if (on) { this.beside(i); this.men(); this.shoot(i); } this.rain();
    if (on && this.st === 'go' && (this.gap > RATH.far || F.d > this.quay)) { this.why = F.d > this.quay ? 'boat' : 'far'; this.st = 'lost'; this.t = 0; this.pull.on = false; }
  }
  /** Side by side: steer into him and his wheel takes the blow. */
  private beside(i: Input) {
    const F = this.foe, c = this.c, du = F.u - this.u, s = Math.sign(du) || 1; this.ramT -= DT; if (F.st !== 'run' || this.gap < -3.4 || this.gap > 4.2 || Math.abs(du) > 2.25) return;
    const lim = c.half - 1.1, into = this.vu * s; if (this.ramT <= 0 && (into > 1.6 || i.mx * s > 0.3)) { this.ramT = 1; this.rams++; F.vu = s * 5.4; F.v *= 0.93; this.vu = -s * 3.4; F.flash = 1; this.hurt = Math.max(this.hurt, 0.4); this.ev('ram', (this.x + this.fx) / 2, -F.d); this.wheel(4); }
    const gap = 2.25 - Math.abs(F.u - this.u); if (gap > 0) { F.u = clamp(F.u + s * gap * 0.6, -lim, lim); this.u = clamp(this.u - s * gap * 0.4, -lim, lim); }
  }
  /** The wheel takes a blow. When it breaks, the chase is over. */
  private wheel(n: number) { const F = this.foe; F.flash = 1; F.hp = Math.max(0, F.hp - n); this.ev(F.hp > 0 ? 'good' : 'tip', this.fx, -F.d); if (F.hp > 0) return; F.st = 'broke'; F.t = 0; this.st = 'won'; this.t = 0; for (const g of this.guards) if (g.st !== 'fall') { g.st = 'fall'; g.t = 0; } }
  /** His chariot weaves over the road and keeps its distance. */
  private his(on: boolean) {
    const F = this.foe, c = this.c; if (F.st === 'broke') { F.v = Math.max(0, F.v - 7.5 * DT); F.tip = Math.min(1, F.tip + DT * 1.8); F.d = Math.min(c.len - 6, F.d + F.v * DT); F.u += (Math.sign(F.u || 1) * 2.4 - F.u) * 0.8 * DT; F.spin += (F.v * DT) / 0.62; return; } if ((this.lineT -= DT) < 0) { this.lineT = this.r.range(1.6, 3.2); this.line = this.r.range(-4, 4); }
    const g = this.gap, want = (this.phase || this.left < 3 ? 14.95 : 15.2) * (0.5 + 0.5 * this.ease) + (g < RATH.near ? clamp((RATH.near - g) * 0.22, 0, 1.5) : 0) + (g > 60 ? -0.25 : 0); F.v += (want - F.v) * 1.4 * DT; const mx = clamp((this.line - F.u) * 0.5, -0.7, 0.7), near = c.posts.some((p) => p.d > F.d && p.d < F.d + 16 && Math.abs(p.u - F.u) < p.r + 1.6);
    F.vu = this.helm2.turn(near ? 0 : mx, F.vu, 4.4, false, F.d, F.u, F.v, c.half - 1.1, c.posts.map((p) => ({ d: p.d, u: p.u, w: p.r + 1.6 }))); if (this.why === 'boat' && this.st === 'lost') { if (this.t < DT * 2) F.d = Math.max(F.d, c.len - 16); F.v = Math.min(F.v, Math.max(0, (c.len + 1 - F.d) * 1.1)); F.u += (1 - F.u) * DT; } F.d += F.v * DT; F.d = Math.min(F.d, c.len + 2); F.u = clamp(F.u + F.vu * DT, -c.half + 1.2, c.half - 1.2); F.spin += (F.v * DT) / 0.62; F.face = Math.atan2((c.X(F.d + 2) - c.X(F.d - 2)) / 4 + F.vu / 14, -1);
    if (!on) return; if (this.phase || this.left <= 1) { if ((F.cool -= DT * this.ease) < 0.8 && F.wind <= 0) F.wind = 0.8; F.wind = Math.max(0, F.wind - DT); if (g < 5) F.cool = Math.max(F.cool, 0.9); if (F.cool < 0 && g < 52) { F.cool = this.r.range(2.3, 3.4); F.wind = 0; this.throwAt(this.fx, -F.d); } }
  }
  /** Marks a place on the road just ahead of you; the spear lands there after a moment. */
  private throwAt(x: number, z: number) { const T = 1.25 / Math.max(0.7, this.ease), wide = this.r.next() < 0.25 ? this.r.range(-2.4, 2.4) : 0; this.spears.push({ d: this.d + this.v * T, u: clamp(this.u + this.vu * 0.25 + wide, -this.c.half + 1, this.c.half - 1), t: 0, full: T, from: [x, z], hit: false }); this.ev('swing', x, z); }
  private rain() { for (const s of this.spears) { const w = s.t; s.t += DT; if (w < s.full && s.t >= s.full) { this.ev('thud', this.c.X(s.d) + s.u, -s.d); if (this.st === 'go' && Math.abs(s.u - this.u) < 1.15 && Math.abs(s.d - this.d) < 2.6) { s.hit = true; this.slow(0.55); this.ev('ouch'); } } } this.spears = this.spears.filter((s) => s.t < s.full + 1.2); }
  /** His riders fall back to you one or two at a time. */
  private men() {
    if (!this.phase) while (this.sent < MEN.length && (this.time > MEN[this.sent][0] || (this.guards.length === 0 && this.time > 2 && MEN[this.sent][0] - this.time < 40 && this.sent > 0 && this.time > MEN[this.sent - 1][0] + 2))) { const [, side, at] = MEN[this.sent++]; this.guards.push({ id: this.id++, d: this.foe.d - 6, u: side * 3.4, v: 12, vu: 0, hp: 4, st: 'come', t: 0, side, at, cool: this.r.range(1.2, 2.2), flash: 0, back: 0 }); }
    const c = this.c; for (const g of this.guards) {
      g.t += DT; g.flash = Math.max(0, g.flash - DT * 5); if (g.st === 'fall') { g.v = Math.max(5, g.v - 6 * DT); g.d += g.v * DT; if (g.t > 2.2) g.st = 'off'; continue; } const goal = this.d + g.at + 2.5 * Math.sin(this.time * 0.8 + g.id * 2), want = this.v + clamp((goal - g.d) * 0.55, -5.5, 4.5); g.v += (want - g.v) * 2.4 * DT; const lane = clamp(this.u + g.side * 3.6, -c.half + 0.8, c.half - 0.8), post = c.posts.find((p) => p.d > g.d - 1 && p.d < g.d + 11 && Math.abs(p.u - g.u) < p.r + 1.1); const tu = post ? post.u + (g.u < post.u ? -1 : 1) * (post.r + 1.7) : lane; g.vu += (clamp((tu - g.u) * 1.6, -5, 5) - g.vu) * 5 * DT; g.d += g.v * DT; g.u = clamp(g.u + g.vu * DT, -c.half + 0.6, c.half - 0.6);
      if (g.st === 'come' && Math.abs(goal - g.d) < 5) { g.st = 'ride'; g.t = 0; } if (g.st === 'ride' && (g.cool -= DT * this.ease) < 0 && this.spears.filter((s) => s.t < s.full).length < 1 && !this.guards.some((o) => o.st === 'aim')) { g.st = 'aim'; g.t = 0; } if (g.st === 'aim' && g.t > 0.55) { g.st = 'ride'; g.cool = this.r.range(2, 3.2); this.throwAt(c.X(g.d) + g.u, -g.d); }
    } this.guards = this.guards.filter((g) => g.st !== 'off');
    if (!this.phase && this.left === 0) { this.phase = 1; this.ev('lap'); }
  }
  /** Everything an arrow may strike, and where it will be. */
  targets() { const c = this.c, L: { x: number; z: number; vx: number; vz: number; g: Rath2 | null; r: number }[] = this.guards.filter((g) => g.st !== 'fall').map((g) => ({ x: c.X(g.d) + g.u, z: -g.d, vx: g.vu, vz: -g.v, g, r: 0.95 })); if (this.foe.st === 'run') L.push({ x: this.fx, z: -this.foe.d, vx: this.foe.vu, vz: -this.foe.v, g: null, r: 1.25 }); return L; }
  private shoot(i: Input) {
    this.aim = Math.atan2(i.ax - this.x, i.az - this.z); const pw = this.pull.step(i.attack, i.press); if (!pw) return; this.best = pw; this.shotT = 0; let a = this.aim + this.pull.shake, best = this.help * (pw === 3 ? 1.5 : pw === 1 ? 0.6 : 1); for (const q of this.targets()) { const D = Math.hypot(q.x - this.x, q.z - this.z), T = D / RATH.arrow, x = q.x + q.vx * T, z = q.z + (q.vz + this.v) * T; if (D > 62) continue; const now = Math.abs(wrap(Math.atan2(q.x - this.x, q.z - this.z) - this.aim)); if (now < Math.max(best, 1.3 / D)) { best = now; a = Math.atan2(x - this.x, z - this.z); } }
    const S = RATH.arrow; if (pw === 3) this.ev('flag'); this.arrows.push({ id: this.id++, x: this.x + Math.sin(a) * 1.4, z: this.z + Math.cos(a) * 1.4, vx: Math.sin(a) * S, vz: Math.cos(a) * S - this.v, h: 2.1, vh: 1.2, left: 1.25, dmg: pw, team: 0, from: 0, power: 1 }); this.ev('swing');
  }
  private fly() {
    this.arrows = this.arrows.filter((a) => {
      a.left -= DT; for (let n = 0; n < 3; n++) { a.x += (a.vx * DT) / 3; a.z += (a.vz * DT) / 3; a.vh -= (4 * DT) / 3; a.h = Math.max(0.1, a.h + (a.vh * DT) / 3); if (this.st !== 'go') continue; for (const q of this.targets()) if (Math.hypot(q.x - a.x, q.z - a.z) < q.r) { this.hits++; if (q.g) { q.g.flash = 1; q.g.t = 0; if ((q.g.hp -= a.dmg) <= 0) { q.g.st = 'fall'; this.down++; this.ev('down', q.x, q.z); } else this.ev('pat', q.x, q.z); } else if (this.phase || this.left <= 1) this.wheel(a.dmg + (this.gap < RATH.close ? 1 : 0)); else this.ev('miss', q.x, q.z); return false; } } return a.left > 0;
    });
  }
}
/** When each rider falls back, on which side, and how far ahead he likes to ride. */
const MEN: [number, 1 | -1, number][] = [[2, 1, 12], [14, -1, 11], [17, 1, 15], [34, 1, 12], [36, -1, 14]];

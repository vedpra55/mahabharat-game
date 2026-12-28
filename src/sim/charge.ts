import { Rng, clamp, wrap } from './rng';
import { DT, type Arrow, type Input } from './sim';
import { Pull } from './grip';
import { Helm, WALLS, WAR_LEN, type Course, type RoadEv } from './road';
import type { Rath2, Spear } from './rath';
/** The charge: your chariot runs by itself at the lines of Trigart. Three walls of shields; behind each stand drummers. No drum, no wall. Pure rules, no drawing. */
export const CHARGE = { run: 15.6, side: 7.4, arrow: 56, /** how far you see a wall */ see: 108, hp: 6, /** how long a drummer stands open, and how long he hides */ open: 1.5, hide: 0.95 };
export interface Drummer { u: number; hp: number; t: number; /** a shield is in front of him */ hid: boolean; st: 'up' | 'down'; flash: number; amp: number; w: number; x0: number }
export interface Wall { d: number; st: 'shut' | 'open' | 'burst'; t: number; men: Drummer[]; told: boolean }
export class Charge {
  d: number; u = 0; v = 10; vu = 0; face = Math.PI; lean = 0; spin = 0; st: 'wait' | 'go' | 'lost' | 'won' = 'wait'; t = 0; time = 0; hurt = 0; aim = Math.PI; shotT = 9; cool = 0; hp: number; arrows: Arrow[] = []; spears: Spear[] = []; guards: Rath2[] = []; walls: Wall[]; events: RoadEv[] = []; hits = 0; bumps = 0; /** the elephant that ends it: where it is on the road */ gaj: { d: number; u: number; v: number } | null = null; safe = 0;
  pull = new Pull(0.4); /** the last arrow: 1 weak, 2 full, 3 at the best moment */ best = 0; private helm = new Helm(); private r: Rng; private id = 1; private bump = 0; private volley = 3; private sent: number; private men5: [number, 1 | -1, number][];
  constructor(public c: Course, seed: number, /** how many walls are already behind you */ public from = 0, /** below 1: fewer spears, longer open drummers */ public ease = 1, /** how much the aim is helped, in radians */ public help = 0.14) {
    this.r = new Rng(seed * 7 + 5); const r = this.r; this.d = from ? WALLS[from - 1][0] + 24 : 10; this.hp = CHARGE.hp; for (const p of c.posts) if (p.d < this.d + 34) p.r = -9;
    this.walls = WALLS.map(([d, n], i) => ({ d, st: i < from ? 'open' : 'shut', t: 9, told: false, men: Array.from({ length: n }, (_, k) => { const x0 = n === 1 ? 0 : (k - (n - 1) / 2) * (n === 2 ? 8 : 6.2); return { u: x0, x0, hp: 2, t: r.range(0, 1.4) + k * 0.8, hid: false, st: i < from ? 'down' : 'up', flash: 0, amp: n === 1 ? 4.2 : n === 2 ? 2.4 : 1.3, w: r.range(0.7, 1) } as Drummer; }) }));
    // riders come at you between the walls
    this.men5 = ([[60, 1, 13], [128, -1, 14], [330, 1, 12], [400, -1, 13], [440, 1, 15], [640, -1, 12], [690, 1, 13], [735, -1, 15], [770, 1, 12]] as [number, 1 | -1, number][]).filter(([d]) => d > this.d + 10); this.sent = 0;
  }
  get x() { return this.c.X(this.d) + this.u; } get z() { return -this.d; }
  /** The wall in front of you. */ get wall() { return this.walls.findIndex((w) => w.st === 'shut' && w.d > this.d - 2); } get left() { return this.walls.filter((w) => w.st === 'shut').length; } get end() { return WAR_LEN - 110; }
  private ev(k: Exclude<RoadEv['k'], 'fall'>, x = this.x, z = this.z) { this.events.push({ k, x, z }); }
  private hit(n: number, slow: number) { this.v *= slow; this.hurt = 1; this.bumps++; if (this.safe > 0) return; this.safe = 1.1; this.hp -= n; this.ev('ouch'); if (this.hp <= 0) { this.hp = 0; this.st = 'lost'; this.t = 0; this.ev('tip'); } }
  step(i: Input) {
    const c = this.c; this.t += DT; this.hurt = Math.max(0, this.hurt - DT * 2); this.cool -= DT; this.shotT += DT; this.bump -= DT; this.safe -= DT; this.fly(); if (this.st === 'wait') return; const on = this.st === 'go'; if (on) this.time += DT;
    const B = c.posts.filter((p) => p.r > 0).map((p) => ({ d: p.d, u: p.u, w: p.r + 1.35 })), lim = c.half - 1.1, want = on ? CHARGE.run : 0; this.v += (want - this.v) * (1 - Math.exp(-DT * (on ? 0.8 : 0.95))); if (!on) this.v = Math.max(0, this.v - 2.4 * DT); this.vu = this.helm.turn(on ? i.mx : 0, this.vu, CHARGE.side * clamp(this.v / 8, 0.3, 1), false, this.d, this.u, this.v, lim, B); this.d += this.v * DT; this.u = clamp(this.u + this.vu * DT, -lim, lim); if (Math.abs(this.u) >= lim) this.vu = 0; this.spin += (this.v * DT) / 0.62; this.lean += (clamp(-this.vu * 0.02, -0.12, 0.12) - this.lean) * 6 * DT; this.face = Math.atan2((c.X(this.d + 2) - c.X(this.d - 2)) / 4 + this.vu / Math.max(6, this.v), -1);
    if (on && this.bump <= 0) for (const p of c.posts) if (p.r > 0 && Math.abs(p.d - this.d) < 1.2 && Math.abs(p.u - this.u) < p.r + 0.7) { this.bump = 1.2; this.vu = (this.u < p.u ? -1 : 1) * 5; this.ev('ram'); this.ev('bump'); this.hit(1, 0.55); break; }
    this.line(on); this.riders(on); if (on) { this.shoot(i); this.rainOn(); } this.rain();
    if (on && this.d > this.end && !this.gaj) { this.gaj = { d: this.d + 46, u: clamp(this.u + (this.u > 0 ? -5 : 5), -7, 7), v: 6 }; this.ev('creak'); } const G = this.gaj; if (G) { if (on) { G.d -= G.v * DT; G.u += clamp(this.u - G.u, -1, 1) * 4.6 * DT; if (G.d - this.d < 4.4) { this.st = 'won'; this.t = 0; this.v *= 0.35; this.hurt = 1; this.vu = this.u < G.u ? -5 : 5; this.ev('ram'); this.ev('tip'); } } }
  }
  /** The walls: a drummer beats, then a shield covers him. When the last of them falls, the men run. */
  private line(on: boolean) {
    for (const w of this.walls) { w.t += DT; const gap = w.d - this.d; for (const m of w.men) { m.flash = Math.max(0, m.flash - DT * 5); if (m.st === 'down') { m.t += DT; continue; } if (gap > CHARGE.see + 10) continue; m.t += DT; const T = CHARGE.open / Math.max(0.7, this.ease) + CHARGE.hide * this.ease; m.hid = m.t % T > CHARGE.open / Math.max(0.7, this.ease); m.u = m.x0 + m.amp * Math.sin(m.t * m.w); }
      if (on && w.st === 'shut' && gap < 1.4) { w.st = 'burst'; w.t = 0; this.ev('ram'); this.ev('thud'); this.hit(2, 0.4); } }
  }
  /** Spears and arrows from the lines: a mark on the road shows where they fall. */
  private rainOn() { const k = this.wall, gap = k < 0 ? 999 : this.walls[k].d - this.d; if ((this.volley -= DT) > 0 || (gap < 34)) return; const n = this.from + k; this.volley = this.r.range(1.7, 2.7) / this.ease - 0.12 * Math.max(0, n); const T = 1.25 / Math.max(0.75, this.ease), m = gap < CHARGE.see ? 1 : this.r.next() < 0.5 ? 1 : 2; for (let j = 0; j < m; j++) { const u = clamp(this.u + this.vu * 0.3 + (j ? this.r.range(3, 5) * (this.r.next() < 0.5 ? -1 : 1) : this.r.range(-0.8, 0.8)), -this.c.half + 1, this.c.half - 1), d = this.d + this.v * T; this.spears.push({ d, u, t: 0, full: T, from: [this.c.X(d + 40) + u * 0.4, -(d + 40)], hit: false }); } this.ev('swing'); }
  private rain() { for (const s of this.spears) { const w = s.t; s.t += DT; if (w < s.full && s.t >= s.full) { this.ev('thud', this.c.X(s.d) + s.u, -s.d); if (this.st === 'go' && Math.abs(s.u - this.u) < 1.2 && Math.abs(s.d - this.d) < 2.6) { s.hit = true; this.hit(1, 0.7); } } } this.spears = this.spears.filter((s) => s.t < s.full + 1.2); }
  /** Horsemen: they ride beside you and throw. Three arrows, or one ram with the chariot. */
  private riders(on: boolean) {
    const c = this.c; while (on && this.sent < this.men5.length && this.d > this.men5[this.sent][0]) { const [, side, at] = this.men5[this.sent++]; this.guards.push({ id: this.id++, d: this.d + 58, u: side * 5, v: 9, vu: 0, hp: 2, st: 'come', t: 0, side, at, cool: this.r.range(0.9, 1.7), flash: 0, back: 0 }); }
    for (const g of this.guards) {
      g.t += DT; g.flash = Math.max(0, g.flash - DT * 5); if (g.st === 'fall') { g.v = Math.max(4, g.v - 7 * DT); g.d += g.v * DT; if (g.t > 2.2) g.st = 'off'; continue; } const k = this.wall, shut = k >= 0 && this.walls[k].d - this.d < 62; if (shut || !on) { g.u += g.side * 7 * DT; g.v += (13 - g.v) * DT; g.d += g.v * DT; if (Math.abs(g.u) > c.half + 9) g.st = 'off'; continue; }
      const goal = this.d + g.at + 2 * Math.sin(this.time * 0.8 + g.id * 2), want = this.v + clamp((goal - g.d) * 0.55, -9, 4.5); g.v += (want - g.v) * 2.4 * DT; const lane = clamp(this.u + g.side * 3.8, -c.half + 0.8, c.half - 0.8), post = c.posts.find((p) => p.r > 0 && p.d > g.d && p.d < g.d + 15 && Math.abs(p.u - g.u) < p.r + 1.1), to = post ? post.u + (g.u < post.u ? -1 : 1) * (post.r + 1.6) : lane; g.vu += (clamp((to - g.u) * 1.6, -5, 5) - g.vu) * 5 * DT; g.u = clamp(g.u + g.vu * DT, -c.half + 0.6, c.half - 0.6); g.d += g.v * DT;
      if (g.st === 'come' && Math.abs(goal - g.d) < 6) { g.st = 'ride'; g.t = 0; } if (g.st === 'ride' && (g.cool -= DT * this.ease) < 0 && this.spears.filter((s) => s.t < s.full).length < 2 && !this.guards.some((o) => o.st === 'aim')) { g.st = 'aim'; g.t = 0; } if (g.st === 'aim' && g.t > 0.55) { g.st = 'ride'; g.cool = this.r.range(1.9, 3); const T = 1.25 / Math.max(0.75, this.ease); this.spears.push({ d: this.d + this.v * T, u: clamp(this.u + this.vu * 0.25, -c.half + 1, c.half - 1), t: 0, full: T, from: [c.X(g.d) + g.u, -g.d], hit: false }); this.ev('swing', c.X(g.d) + g.u, -g.d); }
      if (Math.abs(g.d - this.d) < 2 && Math.abs(g.u - this.u) < 1.4 && g.t > 0.3) { g.st = 'fall'; g.t = 0; this.ev('ram'); this.ev('down', c.X(g.d) + g.u, -g.d); }
    } this.guards = this.guards.filter((g) => g.st !== 'off');
  }
  /** Everything an arrow may strike. */
  targets() { const c = this.c, L: { x: number; z: number; vx: number; vz: number; g: Rath2 | null; m: Drummer | null; r: number }[] = this.guards.filter((g) => g.st !== 'fall').map((g) => ({ x: c.X(g.d) + g.u, z: -g.d, vx: g.vu, vz: -g.v, g, m: null, r: 1.05 })); const w = this.walls[this.wall]; if (w && w.d - this.d < CHARGE.see) for (const m of w.men) if (m.st === 'up') L.push({ x: c.X(w.d + 2) + m.u, z: -(w.d + 2), vx: m.amp * m.w * Math.cos(m.t * m.w), vz: 0, g: null, m, r: 1.15 }); return L; }
  private shoot(i: Input) {
    this.aim = Math.atan2(i.ax - this.x, i.az - this.z); const pw = this.pull.step(i.attack, i.press); if (!pw) return; this.best = pw; this.shotT = 0; const S = CHARGE.arrow; let a = this.aim + this.pull.shake, best = this.help * (pw === 3 ? 1.4 : pw === 1 ? 0.6 : 1); for (const q of this.targets()) { const D = Math.hypot(q.x - this.x, q.z - this.z), T = D / S, x = q.x + q.vx * T, z = q.z + (q.vz + this.v) * T; if (D > CHARGE.see) continue; const now = Math.abs(wrap(Math.atan2(q.x - this.x, q.z - this.z) - this.aim)); if (now < Math.max(best, 1.3 / D)) { best = now; a = Math.atan2(x - this.x, z - this.z); } }
    this.arrows.push({ id: this.id++, x: this.x + Math.sin(a) * 1.4, z: this.z + Math.cos(a) * 1.4, vx: Math.sin(a) * S, vz: Math.cos(a) * S - this.v, h: 2.1, vh: 2.2, left: 1.7, dmg: pw === 3 ? 2 : 1, team: 0, from: 0, power: pw / 3 }); if (pw === 3) this.ev('good'); this.ev('swing');
  }
  private fly() {
    this.arrows = this.arrows.filter((a) => {
      a.left -= DT; for (let n = 0; n < 4; n++) { a.x += (a.vx * DT) / 4; a.z += (a.vz * DT) / 4; a.vh -= DT; a.h = Math.max(0.5, a.h + (a.vh * DT) / 4); if (this.st !== 'go') continue;
        for (const q of this.targets()) if (Math.hypot(q.x - a.x, q.z - a.z) < q.r) { this.hits++; if (q.g) { q.g.flash = 1; if ((q.g.hp -= a.dmg) <= 0) { q.g.st = 'fall'; q.g.t = 0; this.ev('down', q.x, q.z); } else this.ev('pat', q.x, q.z); } else if (q.m) { if (q.m.hid) this.ev('miss', q.x, q.z); else { q.m.flash = 1; if ((q.m.hp -= a.dmg) <= 0) { q.m.st = 'down'; q.m.t = 0; this.ev('down', q.x, q.z); const w = this.walls[this.wall]; if (w && w.men.every((m) => m.st === 'down')) { w.st = 'open'; w.t = 0; this.ev('lap', q.x, q.z); } } else this.ev('good', q.x, q.z); } } return false; } }
      return a.left > 0;
    });
  }
}

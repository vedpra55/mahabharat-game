import { Rng, clamp, smooth, turn } from './rng';
import { DT, type Input } from './sim';
import { Helm, LAP, LAPS, Leap, bend, cross, hurdle, place, type Course, type RoadEv } from './road';
/** The king's horse race of Chapter 3, and holding on to an animal that wants you off. Pure rules, no drawing. */
export type Coat = 'black' | 'brown' | 'white' | 'grey' | 'red';
/** Speeds in metres a second. The horse gallops by itself and goes where you point it. Flags and great jumps make it faster. */
export const DERBY = { run: 13.4, slow: 7, side: 7.8, jump: 6.4, grav: 13.5, /** a flag passed: more speed for a while */ boost: 4, boostT: 3, leapT: 1.5 };
export interface Rival { id: number; who: string; col: Coat; d: number; u: number; v: number; vu: number; y: number; vy: number; st: 'ride' | 'warn' | 'shove' | 'off'; t: number; /** his usual speed */ pace: number; /** how rough he is: 0 never pushes */ rough: number; side: number; cool: number; line: number; lineT: number; burst: number; done: number; /** how far ahead of you he likes to be in the first two rounds */ lead: number }
const FIELD: [string, Coat, number, number][] = [['ugra', 'black', 14.05, 1], ['r1', 'white', 13.8, 0.4], ['r2', 'grey', 13.5, 0.3], ['r3', 'red', 13.2, 0.5], ['r4', 'brown', 12.9, 0.25]];
export class Derby {
  d: number; u = 0; v = 0; vu = 0; y = 0; vy = 0; private helm = new Helm(); private leap = new Leap(); st: 'wait' | 'ride' | 'done' = 'wait'; t = 0; time = 0; face = Math.PI; swing = 0; side: 1 | -1 = 1; missed = 0; passed = 0; events: RoadEv[] = []; rivals: Rival[] = []; hurt = 0; /** seconds of extra speed left */ fast = 0; private cool = 0; private bump = 0; private wet = 0; /** seconds before the next rider may try to push */ private calmT = 6; done = 0; r: Rng; falls = 0; shoved = 0;
  constructor(public c: Course, seed: number, /** the round to start in */ public from = 0, /** below 1: the others ride slower */ public ease = 1, /** a good saddle: the extra speed lasts longer */ public saddle = false) {
    this.r = new Rng(seed * 7 + 5); this.d = from * LAP + 6; const lanes = [-6, -3.6, -1.2, 3.6, 6]; FIELD.forEach(([who, col, pace, rough], i) => this.rivals.push({ id: i, who, col, d: this.d + 2.5 + (i % 2 ? 0 : 1.2) + (from ? 12 - i * 3 : 0), u: lanes[i], v: 0, vu: 0, y: 0, vy: 0, st: 'ride', t: 0, pace: pace + this.r.range(-0.15, 0.15), rough, side: 1, cool: 5 + i, line: lanes[i], lineT: this.r.range(1, 4), burst: 0, done: 0, lead: [6, 4.5, 2, 0, -3][i] })); this.u = 1.2; for (const o of c.low) o.hit = o.d < this.d; for (const f of c.flags) if (f.d < this.d) f.st = 'ok'; for (const m of c.movers) if (m.d < this.d + 20) m.st = 'gone';
  }
  get x() { return this.c.X(this.d) + this.u; } get z() { return -this.d; } get lap() { return clamp(Math.floor(this.d / LAP), 0, LAPS - 1); }
  /** 1 is first. */ get rank() { return this.done || 1 + this.rivals.filter((q) => (q.done ? !this.done : q.d > this.d)).length; }
  curve(d: number) { return (this.c.X(d + 4) - 2 * this.c.X(d) + this.c.X(d - 4)) / 16; }
  private ev(k: Exclude<RoadEv['k'], 'fall'>, x = this.x, z = this.z) { this.events.push({ k, x, z }); }
  private hit(k: number) { this.v *= k; this.fast = 0; this.hurt = 1; }
  go() { this.st = 'ride'; this.t = 0; }
  step(i: Input) {
    const c = this.c, H = DERBY; this.t += DT; this.hurt = Math.max(0, this.hurt - DT * 2.4); this.swing = Math.max(0, this.swing - DT); this.fast = Math.max(0, this.fast - DT); this.cool -= DT; this.bump -= DT;
    if (this.st === 'wait') return; this.time += DT; cross(c, this.d); this.others(); if (this.st === 'done') { this.v = Math.max(0, this.v - 5 * DT); this.d = Math.min(c.len + 24, this.d + this.v * DT); this.look(); return; }
    const air = this.y > 0; let want = i.mz > 0.3 ? H.slow : H.run + (this.fast > 0 ? H.boost : 0);
    if (!air && c.mud.some(([d, u, w]) => Math.hypot((this.d - d) * 0.8, this.u - u) < w)) { want = Math.min(want, 10.5); if ((this.wet -= DT) < 0) { this.wet = 0.24; this.ev('splash'); } }
    this.v += (want - this.v) * (1 - Math.exp(-DT * (air ? 0.4 : want > this.v ? 2.4 : 1.6)));
    // left and right are yours; with free hands the horse goes round what is in the way
    this.vu = this.helm.turn(i.mx, this.vu, H.side * clamp(this.v / 6, 0.3, 1), air, this.d, this.u, this.v, c.half, [...c.posts.map((p) => ({ d: p.d, u: p.u, w: p.r + 0.9 })), ...c.movers.filter((m) => m.st === 'go' && !m.hit).map((m) => ({ d: m.d, u: m.u + m.vu * clamp((m.d - this.d) / Math.max(5, this.v), 0, 2), w: m.r + 1 }))]);
    if (!air) { const n = this.ahead(this.d, this.u, 24), j = this.leap.ask(i.dodge, n === null ? 99 : (n - this.d) / Math.max(5, this.v)); if (j) { this.vy = H.jump; this.y = 0.001; this.ev('jump'); if (j === 2) { this.fast = Math.max(this.fast, H.leapT * (this.saddle ? 1.3 : 1)); this.ev('good'); } } } else { this.vy -= H.grav * DT; this.y += this.vy * DT; if (this.y <= 0) { this.y = 0; this.vy = 0; this.ev('land'); } }
    const was = this.d, lim = c.half - 0.5; this.d += this.v * DT; this.u += this.vu * DT; if (Math.abs(this.u) > lim) { this.u = clamp(this.u, -lim, lim); this.vu = 0; }
    for (const o of c.low) if (!o.hit && was < o.d && this.d >= o.d && Math.abs(this.u - o.u) < o.w - 0.25 && this.y < o.h * 0.5) { o.hit = true; this.falls++; this.hit(0.78); this.ev('stumble'); }
    for (const [a, b] of c.pools) if (this.y <= 0 && this.d > a + 0.3 && was <= b && this.d < b && this.bump <= 0) { this.bump = 1; this.falls++; this.hit(0.78); this.ev('splash'); this.ev('stumble'); }
    for (const p of c.posts) { const dd = this.d - p.d, du = this.u - p.u, m = p.r + 0.45; if (Math.hypot(dd, du) < m && this.y < 0.9) { this.u = p.u + (du < 0 ? -1 : 1) * Math.sqrt(Math.max(0, m * m - dd * dd)); if (this.bump <= 0) { this.bump = 0.8; this.falls++; this.hit(0.8); this.ev('bump'); } } }
    for (const m of c.movers) { const dd = Math.abs(m.d - this.d), du = Math.abs(m.u - this.u); if (m.st !== 'go' || m.hit || this.y > 1.1) continue; if (dd < m.r + 0.8 && du < m.r + 0.1) { m.hit = true; this.falls++; this.hit(0.72); this.ev('bump'); this.ev('stumble'); } }
    // the flags are a gift, never a punishment
    for (const f of c.flags) if (f.st === 'wait' && was < f.d && this.d >= f.d) { const ok = Math.abs(this.u - f.u) < f.w + 0.5; f.st = ok ? 'ok' : 'miss'; if (ok) { this.passed++; this.fast = H.boostT * (this.saddle ? 1.3 : 1); this.ev('flag'); } else this.missed++; }
    // left hand: push the nearest rider away
    if (i.press && this.cool <= 0) { this.cool = 1.1; this.swing = 0.3; this.ev('swing'); const o = this.rivals.filter((a) => a.st !== 'off' && Math.abs(a.d - this.d) < 3.6 && Math.abs(a.u - this.u) < 3.6).sort((a, b) => Math.abs(a.u - this.u) - Math.abs(b.u - this.u))[0]; if (o) { this.side = o.u > this.u ? 1 : -1; o.st = 'off'; o.t = 0; o.vu = this.side * 6; o.v *= 0.62; o.cool = 6; this.shoved++; this.ev('ram', c.X(o.d) + o.u, -o.d); } }
    if (Math.floor(was / LAP) < Math.floor(this.d / LAP)) { if (this.d >= LAP * LAPS) { this.done = 1 + this.rivals.filter((a) => a.done).length; this.st = 'done'; this.t = 0; } else this.ev('lap'); } this.look();
  }
  private look() { const b = Math.atan(bend(this.c, this.d)); this.face = Math.atan2(this.vu * 0.7 + this.v * Math.tan(b), -Math.max(3, this.v)); }
  /** Where the next thing to jump over stands, in this lane. */
  ahead(d = this.d, u = this.u, far = 16): number | null { return hurdle(this.c, d, u, far); }
  private others() {
    const c = this.c, r = this.r; this.calmT -= DT; for (const q of this.rivals) {
      q.t += DT; q.cool -= DT; q.lineT -= DT; q.burst -= DT; const gap = q.d - this.d, hope = q.lead * (1 - smooth(LAP * 1.2, LAP * 2.3, this.d)), last = q.d > LAP * (LAPS - 1); if (q.d >= LAP * LAPS && !q.done) q.done = 1 + this.rivals.filter((a) => a.done).length + (this.done ? 1 : 0); if (q.done) { q.v = Math.max(0, q.v - 4 * DT); q.d = Math.min(c.len + 20 - q.id * 3, q.d + q.v * DT); continue; }
      if (q.lineT < 0) { q.lineT = r.range(2.5, 6); q.line = r.range(-c.half + 1.6, c.half - 1.6); if (r.next() < 0.3) q.burst = 1.8; } let want = q.pace * this.ease + (q.burst > 0 ? 1.7 : 0) + clamp(-(gap - hope) * (gap > hope ? (gap > 9 ? 0.16 : 0.08) : 0.13), last ? -1.2 : -2.6, last ? 1.1 : 2.3) + (last ? 0.42 : 0); want -= clamp(Math.abs(this.curve(q.d + 6)) * want * want - 4.2, 0, 3) * 0.55; let line = q.line;
      // keep clear of what stands or walks on the road
      for (const p of [...c.posts.map((p) => ({ d: p.d, u: p.u, r: p.r })), ...c.movers.filter((m) => m.st === 'go').map((m) => ({ d: m.d, u: m.u + m.vu * 0.7, r: m.r + 0.5 }))]) if (p.d > q.d - 1 && p.d < q.d + 14 && Math.abs(p.u - line) < p.r + 1.4) line = p.u + (p.u > 0 ? -1 : 1) * (p.r + 1.6); for (const o of this.rivals) if (o !== q && Math.abs(o.d - q.d) < 2.6 && Math.abs(o.u - q.u) < 1.7) line = q.u + (q.u >= o.u ? 2 : -2);
      const near = Math.abs(gap) < 4.5 && !this.done && this.d > 40;
      if (q.st === 'ride') { if (near && q.cool < 0 && this.calmT < 0 && r.next() < q.rough * DT * 2.4) { q.st = 'warn'; q.t = 0; this.calmT = 5; q.side = q.u > this.u ? 1 : -1; } if (near && q.rough > 0.9 && q.cool < 0.6) line = this.u + (q.u > this.u ? 1.9 : -1.9); }
      else if (q.st === 'warn') { line = this.u + q.side * 1.9; want = this.v - gap * 2; if (q.t > 1.05) { q.st = 'shove'; q.t = 0; if (Math.abs(q.d - this.d) < 2.6 && Math.abs(q.u - this.u) < 2.4 && this.y <= 0.2) { this.vu -= q.side * 6; this.hit(0.95); this.ev('shove'); } } }
      else if (q.st === 'shove') { if (q.t > 0.35) { q.st = 'ride'; q.cool = r.range(6, 11) / (0.4 + q.rough); } } else if (q.st === 'off') { want = 7; line = q.u + Math.sign(q.vu) * 0.5; if (q.t > 1.7) q.st = 'ride'; }
      q.v += clamp(want - q.v, -6 * DT, 5.4 * DT); q.vu += (clamp((line - q.u) * 1.6, -4.5, 4.5) - q.vu) * (1 - Math.exp(-DT * 5)); if (Math.abs(q.vu) > 0) q.u = clamp(q.u + q.vu * DT, -c.half + 0.6, c.half - 0.6); const was = q.d; q.d += q.v * DT;
      const o = this.ahead2(q.d, q.u, q.v * 0.24); if (o && q.y <= 0) { if (r.next() < 0.04) { q.v *= 0.62; } q.vy = 6.2; q.y = 0.001; } if (q.y > 0) { q.vy -= 14 * DT; q.y = Math.max(0, q.y + q.vy * DT); } for (const m of c.movers) if (m.st === 'go' && Math.abs(m.d - q.d) < m.r + 0.8 && Math.abs(m.u - q.u) < m.r + 0.5) q.v = Math.min(q.v, 6.5); void was;
      // two horses cannot be in one place
      const dd = q.d - this.d, du = q.u - this.u; if (Math.abs(dd) < 2.1 && Math.abs(du) < 1.15 && !this.done) { const s = du >= 0 ? 1 : -1; q.u = clamp(this.u + s * 1.15, -c.half + 0.6, c.half - 0.6); if (Math.abs(q.u - this.u) < 1.1) this.u = clamp(q.u - s * 1.15, -c.half + 0.5, c.half - 0.5); }
    }
  }
  private ahead2(d: number, u: number, far: number) { return this.c.low.some((o) => o.d > d && o.d < d + far && Math.abs(o.u - u) < o.w + 0.3) || this.c.pools.some(([a]) => a > d && a < d + far); }
  at(q: { d: number; u: number }) { return place(this.c, q.d, q.u); }
}
// ---------- holding on ----------
/** You sit on something wild. It shows where it will throw you, and you press the key you see. Nothing else to do: no key is ever wrong, only late. Three misses and you fall. */
export class Hold {
  tilt = 0; tv = 0; t = 0; /** seconds held so far */ on = 0; kick: { dir: -1 | 0 | 1; t: number; hit: boolean; ok: boolean } | null = null; next = 1.4; thrown = 0; /** misses that still count, of three */ slips = 0; private clean = 0; st: 'on' | 'thrown' | 'done' = 'on'; rear = 0; events: ('warn' | 'kick' | 'good' | 'slip' | 'thrown')[] = [];
  constructor(private r: Rng, public need: number, public hard = 1) {}
  /** Seconds to press the key. */ warn = 1.6;
  step(i: Input) {
    this.t += DT; this.rear = Math.max(0, this.rear - DT * 1.1); if (this.st !== 'on') return; this.on += DT; if (this.on >= this.need) { this.st = 'done'; this.t = 0; return; }
    const k = this.kick; if (k) {
      k.t += DT; if (!k.hit && !k.ok && (k.dir ? i.mx * k.dir < -0.3 : i.mz < -0.3)) { k.ok = true; k.t = Math.max(k.t, this.warn - 0.22); this.events.push('good'); }
      if (!k.hit && k.t >= this.warn) { k.hit = true; if (!k.dir) this.rear = 1; const s = k.dir || (this.r.next() < 0.5 ? -1 : 1); this.events.push('kick'); this.tv += s * (k.ok ? 1.1 : 4.6); if (k.ok) { if (++this.clean >= 3) { this.clean = 0; this.slips = Math.max(0, this.slips - 1); } } else { this.clean = 0; this.events.push('slip'); if (++this.slips >= 3) { this.tilt = s; this.st = 'thrown'; this.t = 0; this.thrown++; this.kick = null; this.events.push('thrown'); return; } } }
      if (k.t > this.warn + 0.3) this.kick = null;
    } else if ((this.next -= DT) < 0) { const q = this.r.next(); this.warn = (this.r.range(1.5, 1.75) - (0.25 * this.on) / this.need) / this.hard; this.kick = { dir: q < 0.4 ? -1 : q < 0.8 ? 1 : 0, t: 0, hit: false, ok: false }; this.events.push('warn'); this.next = this.r.range(0.5, 1) / this.hard; }
    this.tv += ((k && !k.hit ? k.dir * (k.ok ? -2.4 : 1.6) : 0) - 13 * this.tilt - 4.2 * this.tv) * DT; this.tilt = clamp(this.tilt + this.tv * DT, -0.95, 0.95);
  }
  /** Up again after a fall, with half of the time held. */
  again() { this.st = 'on'; this.on *= 0.5; this.tilt = this.tv = 0; this.t = 0; this.kick = null; this.next = 1.4; this.slips = 0; this.clean = 0; }
}
// ---------- the elephant ----------
/** The king's elephant, out of its mind with fear. It turns to you, stamps, then runs straight. */
export class Tusker {
  v = 0; st: 'wait' | 'walk' | 'aim' | 'charge' | 'rest' | 'stun' | 'ridden' | 'calm' = 'wait'; t = 0; ran = 0; far = 0; way: [number, number][] = []; wayT = 0; phase = 0; aimFor = 1.15; crashed = 0; /** it only pretends this time */ feint = false; /** how long it has been held up by a corner, and how long it may squeeze past */ held = 0; thin = 0; /** seconds it only walks, after running straight into a wall */ jam = 0; /** where it was last seen getting on, and for how long it has not */ mark: [number, number] = [0, 0]; still = 0;
  constructor(public x: number, public z: number, public face: number) {}
  set(s: Tusker['st']) { this.st = s; this.t = 0; this.v = s === 'charge' ? 3 : 0; this.ran = 0; }
  turnTo(x: number, z: number, k: number) { this.face = turn(this.face, Math.atan2(x - this.x, z - this.z), k * DT); }
}

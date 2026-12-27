import { Rng, clamp, smooth, turn } from './rng';
import { DT, type Input } from './sim';
import { LAP, LAPS, bend, cross, place, type Course, type RoadEv } from './road';
/** The king's horse race of Chapter 3, and holding on to an animal that wants you off. Pure rules, no drawing. */
export type Coat = 'black' | 'brown' | 'white' | 'grey' | 'red';
/** Speeds in metres a second. The horse goes where you point it, follows the bends by itself, and never runs off with you. */
export const DERBY = { gallop: 14.8, canter: 11.8, slow: 6, use: 9.5, rest: 14, side: 8.2, jump: 6.4, grav: 13.5, /** a flag passed: more speed for a while */ boost: 2.4, boostT: 1.5 };
export interface Rival { id: number; who: string; col: Coat; d: number; u: number; v: number; vu: number; y: number; vy: number; st: 'ride' | 'warn' | 'shove' | 'off'; t: number; /** his usual speed */ pace: number; /** how rough he is: 0 never pushes */ rough: number; side: number; cool: number; line: number; lineT: number; burst: number; done: number; /** how far ahead of you he likes to be in the first two rounds */ lead: number }
const FIELD: [string, Coat, number, number][] = [['ugra', 'black', 14.05, 1], ['r1', 'white', 13.8, 0.4], ['r2', 'grey', 13.5, 0.3], ['r3', 'red', 13.2, 0.5], ['r4', 'brown', 12.9, 0.25]];
export class Derby {
  d: number; u = 0; v = 0; vu = 0; y = 0; vy = 0; breath = 100; tired = false; st: 'wait' | 'ride' | 'done' = 'wait'; t = 0; time = 0; face = Math.PI; swing = 0; side: 1 | -1 = 1; missed = 0; passed = 0; events: RoadEv[] = []; rivals: Rival[] = []; hurt = 0; /** seconds of extra speed left */ fast = 0; private cool = 0; private bump = 0; private buf = 0; private wet = 0; /** seconds before the next rider may try to push */ private calmT = 6; done = 0; r: Rng; falls = 0; shoved = 0;
  constructor(public c: Course, seed: number, /** the round to start in */ public from = 0, /** below 1: the others ride slower */ public ease = 1, /** a good saddle saves breath */ public saddle = false) {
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
    // breath: a gallop spends it, a canter gives it back
    const air = this.y > 0, push = i.mz < -0.3 && !this.tired; let want = push ? H.gallop : i.mz > 0.3 ? H.slow : H.canter; if (this.fast > 0) want = Math.max(want, H.canter) + H.boost;
    if (!air && c.mud.some(([d, u, w]) => Math.hypot((this.d - d) * 0.8, this.u - u) < w)) { want = Math.min(want, 9); if ((this.wet -= DT) < 0) { this.wet = 0.24; this.ev('splash'); } }
    this.breath = clamp(this.breath + (push ? (this.fast > 0 ? 0 : -H.use * (this.saddle ? 0.8 : 1)) : H.rest) * DT, 0, 100); if (this.breath <= 0 && !this.tired) { this.tired = true; this.ev('creak'); } if (this.tired && this.breath > 25) this.tired = false;
    this.v += (want - this.v) * (1 - Math.exp(-DT * (air ? 0.4 : want > this.v ? 2.1 : i.mz > 0.3 ? 2.6 : 1)));
    // left and right: at once, and it stops when you let go
    const steer = clamp(i.mx, -1, 1) * H.side * clamp(this.v / 6, 0.3, 1); this.vu += (steer - this.vu) * (1 - Math.exp(-DT * (air ? 5 : steer ? 10 : 13)));
    if (i.dodge) this.buf = 0.28; else this.buf -= DT; if (this.buf > 0 && !air) { const next = this.ahead(); this.vy = H.jump; this.y = 0.001; this.buf = 0; this.ev('jump'); if (next !== null) { const t = (next - this.d) / Math.max(4, this.v); if (t > 0.06 && t < 0.42) { this.fast = Math.max(this.fast, 0.9); this.breath = Math.min(100, this.breath + 8); this.ev('good'); } } } if (this.y > 0) { this.vy -= H.grav * DT; this.y += this.vy * DT; if (this.y <= 0) { this.y = 0; this.vy = 0; this.ev('land'); } }
    const was = this.d, lim = c.half - 0.5; this.d += this.v * DT; this.u += this.vu * DT; if (Math.abs(this.u) > lim) { this.u = clamp(this.u, -lim, lim); this.vu = 0; }
    for (const o of c.low) if (!o.hit && was < o.d && this.d >= o.d && Math.abs(this.u - o.u) < o.w - 0.25 && this.y < o.h * 0.5) { o.hit = true; this.falls++; this.hit(0.62); this.ev('stumble'); }
    for (const [a, b] of c.pools) if (this.y <= 0 && this.d > a + 0.3 && was <= b && this.d < b && this.bump <= 0) { this.bump = 1; this.falls++; this.hit(0.66); this.ev('splash'); this.ev('stumble'); }
    for (const p of c.posts) { const dd = this.d - p.d, du = this.u - p.u, m = p.r + 0.45; if (Math.hypot(dd, du) < m && this.y < 0.9) { this.u = p.u + (du < 0 ? -1 : 1) * Math.sqrt(Math.max(0, m * m - dd * dd)); if (this.bump <= 0) { this.bump = 0.8; this.falls++; this.hit(0.7); this.ev('bump'); } } }
    for (const m of c.movers) { const dd = Math.abs(m.d - this.d), du = Math.abs(m.u - this.u); if (m.st !== 'go' || m.hit || this.y > 1.1) continue; if (dd < m.r + 0.8 && du < m.r + 0.35) { m.hit = true; this.falls++; this.hit(0.55); this.ev('bump'); this.ev('stumble'); } }
    // the flags are a gift, never a punishment
    for (const f of c.flags) if (f.st === 'wait' && was < f.d && this.d >= f.d) { const ok = Math.abs(this.u - f.u) < f.w + 0.5; f.st = ok ? 'ok' : 'miss'; if (ok) { this.passed++; this.breath = Math.min(100, this.breath + 22); this.fast = H.boostT; if (this.breath > 25) this.tired = false; this.ev('flag'); } else this.missed++; }
    // left hand: push the nearest rider away
    if (i.press && this.cool <= 0) { this.cool = 1.1; this.swing = 0.3; this.ev('swing'); const o = this.rivals.filter((a) => a.st !== 'off' && Math.abs(a.d - this.d) < 3.6 && Math.abs(a.u - this.u) < 3.6).sort((a, b) => Math.abs(a.u - this.u) - Math.abs(b.u - this.u))[0]; if (o) { this.side = o.u > this.u ? 1 : -1; o.st = 'off'; o.t = 0; o.vu = this.side * 6; o.v *= 0.62; o.cool = 6; this.shoved++; this.ev('ram', c.X(o.d) + o.u, -o.d); } }
    if (Math.floor(was / LAP) < Math.floor(this.d / LAP)) { if (this.d >= LAP * LAPS) { this.done = 1 + this.rivals.filter((a) => a.done).length; this.st = 'done'; this.t = 0; } else this.ev('lap'); } this.look();
  }
  private look() { const b = Math.atan(bend(this.c, this.d)); this.face = Math.atan2(this.vu * 0.7 + this.v * Math.tan(b), -Math.max(3, this.v)); }
  /** Where the next thing to jump over stands, in this lane. */
  ahead(d = this.d, u = this.u, far = 16): number | null { let m: number | null = null; for (const o of this.c.low) if (!o.hit && o.d > d && o.d < d + far && Math.abs(o.u - u) < o.w) { m = o.d; break; } for (const [a] of this.c.pools) if (a > d && a < d + far && (m === null || a < m)) m = a; return m; }
  private others() {
    const c = this.c, r = this.r; this.calmT -= DT; for (const q of this.rivals) {
      q.t += DT; q.cool -= DT; q.lineT -= DT; q.burst -= DT; const gap = q.d - this.d, hope = q.lead * (1 - smooth(LAP * 1.2, LAP * 2.3, this.d)), last = q.d > LAP * (LAPS - 1); if (q.d >= LAP * LAPS && !q.done) q.done = 1 + this.rivals.filter((a) => a.done).length + (this.done ? 1 : 0); if (q.done) { q.v = Math.max(0, q.v - 4 * DT); q.d = Math.min(c.len + 20 - q.id * 3, q.d + q.v * DT); continue; }
      if (q.lineT < 0) { q.lineT = r.range(2.5, 6); q.line = r.range(-c.half + 1.6, c.half - 1.6); if (r.next() < 0.3) q.burst = 1.8; } let want = q.pace * this.ease + (q.burst > 0 ? 1.7 : 0) + clamp(-(gap - hope) * (gap > hope ? (gap > 9 ? 0.16 : 0.08) : 0.13), last ? -1.2 : -2.6, last ? 1.1 : 2.3) + (last ? 0.42 : 0); want -= clamp(Math.abs(this.curve(q.d + 6)) * want * want - 4.2, 0, 3) * 0.55; let line = q.line;
      // keep clear of what stands or walks on the road
      for (const p of [...c.posts.map((p) => ({ d: p.d, u: p.u, r: p.r })), ...c.movers.filter((m) => m.st === 'go').map((m) => ({ d: m.d, u: m.u + m.vu * 0.7, r: m.r + 0.5 }))]) if (p.d > q.d - 1 && p.d < q.d + 14 && Math.abs(p.u - line) < p.r + 1.4) line = p.u + (p.u > 0 ? -1 : 1) * (p.r + 1.6); for (const o of this.rivals) if (o !== q && Math.abs(o.d - q.d) < 2.6 && Math.abs(o.u - q.u) < 1.7) line = q.u + (q.u >= o.u ? 2 : -2);
      const near = Math.abs(gap) < 4.5 && !this.done && this.d > 40;
      if (q.st === 'ride') { if (near && q.cool < 0 && this.calmT < 0 && r.next() < q.rough * DT * 2.4) { q.st = 'warn'; q.t = 0; this.calmT = 5; q.side = q.u > this.u ? 1 : -1; } if (near && q.rough > 0.9 && q.cool < 0.6) line = this.u + (q.u > this.u ? 1.9 : -1.9); }
      else if (q.st === 'warn') { line = this.u + q.side * 1.9; want = this.v - gap * 2; if (q.t > 1.05) { q.st = 'shove'; q.t = 0; if (Math.abs(q.d - this.d) < 2.6 && Math.abs(q.u - this.u) < 2.4 && this.y <= 0.2) { this.vu -= q.side * 9; this.hit(0.9); this.ev('shove'); } } }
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
/** You sit on something wild. It throws itself left or right, or stands up. Lean the other way in time, or forward when it stands up. */
export class Hold {
  tilt = 0; tv = 0; t = 0; /** seconds held so far */ on = 0; kick: { dir: -1 | 0 | 1; t: number; hit: boolean } | null = null; next = 1.6; thrown = 0; st: 'on' | 'thrown' | 'done' = 'on'; rear = 0; events: ('warn' | 'kick' | 'good' | 'thrown')[] = [];
  constructor(private r: Rng, public need: number, public hard = 1) {}
  /** Seconds between the sign and the kick. A little shorter as it gets angrier. One mistake is not a fall; two in a row are. */ warn = 1; private twice = false;
  step(i: Input) {
    this.t += DT; this.rear = Math.max(0, this.rear - DT * 1.1); if (this.st !== 'on') return; this.on += DT; if (this.on >= this.need) { this.st = 'done'; this.t = 0; return; }
    if (this.kick) { const k = this.kick; k.t += DT; if (!k.hit && k.t >= this.warn) { k.hit = true; const ok = k.dir ? i.mx * k.dir < -0.3 : i.mz < -0.3, s = k.dir || (this.r.next() < 0.5 ? -1 : 1); if (!k.dir) this.rear = 1; this.tv += s * (ok ? 0.5 : 4.3) * (0.8 + 0.2 * this.hard); this.events.push('kick'); if (ok) this.events.push('good'); } if (k.t > this.warn + 0.26) { this.kick = null; if (this.twice) this.next = 0.05; } }
    else if ((this.next -= DT) < 0) { const q = this.r.next(), f = this.on / this.need; this.warn = (this.r.range(0.85, 1.1) - 0.15 * f) / this.hard; this.kick = { dir: q < 0.4 ? -1 : q < 0.8 ? 1 : 0, t: 0, hit: false }; this.twice = !this.twice && this.r.next() < 0.12 * f; this.events.push('warn'); this.next = this.r.range(0.6, 1.4) * (1.25 - 0.35 * (this.on / this.need)) / this.hard; }
    const early = this.kick && !this.kick.hit && this.kick.dir && i.mx * this.kick.dir < 0 && this.tilt * this.kick.dir < 0.1 ? 0.12 : 1; this.tv += (1.9 * this.tilt + clamp(i.mx, -1, 1) * 5.2 * early + 0.9 * Math.sin(this.t * 2.3) * Math.sin(this.t * 1.1 + 2) - 3.4 * this.tv) * DT; this.tilt += this.tv * DT; if (Math.abs(this.tilt) >= 1) { this.st = 'thrown'; this.t = 0; this.thrown++; this.kick = null; this.events.push('thrown'); }
  }
  /** Up again after a fall. */
  again() { this.st = 'on'; this.tilt = this.tv = 0; this.t = 0; this.kick = null; this.next = 1.4; }
}
// ---------- the elephant ----------
/** The king's elephant, out of its mind with fear. It turns to you, stamps, then runs straight. */
export class Tusker {
  v = 0; st: 'wait' | 'walk' | 'aim' | 'charge' | 'rest' | 'stun' | 'ridden' | 'calm' = 'wait'; t = 0; ran = 0; far = 0; way: [number, number][] = []; wayT = 0; phase = 0; aimFor = 1.15; crashed = 0; /** it only pretends this time */ feint = false; /** how long it has been held up by a corner, and how long it may squeeze past */ held = 0; thin = 0;
  constructor(public x: number, public z: number, public face: number) {}
  set(s: Tusker['st']) { this.st = s; this.t = 0; this.v = s === 'charge' ? 3 : 0; this.ran = 0; }
  turnTo(x: number, z: number, k: number) { this.face = turn(this.face, Math.atan2(x - this.x, z - this.z), k * DT); }
}

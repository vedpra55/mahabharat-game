import { Rng, clamp, smooth, turn } from './rng';
import { DT, type Input } from './sim';
import { LAP, LAPS, bend, cross, place, type Course, type RoadEv } from './road';
/** The king's horse race of Chapter 3, and holding on to an animal that wants you off. Pure rules, no drawing. */
export type Coat = 'black' | 'brown' | 'white' | 'grey' | 'red';
/** Speeds in metres a second. A horse has a breath, and a temper: `calm` runs down when it is frightened. */
export const DERBY = { gallop: 14.6, canter: 11, slow: 7, tired: 7.8, reins: 12.2, use: 12, rest: 9.5, jump: 6.3, grav: 14, /** how hard a bend it can take, let loose and held tight */ grip: 4.4, held: 8, /** flags you may miss */ miss: 4, pat: 24, patEvery: 2.6 };
export interface Rival { id: number; who: string; col: Coat; d: number; u: number; v: number; vu: number; y: number; vy: number; st: 'ride' | 'warn' | 'shove' | 'off'; t: number; /** his usual speed */ pace: number; /** how rough he is: 0 never pushes */ rough: number; side: number; cool: number; line: number; lineT: number; burst: number; done: number; /** how far ahead of you he likes to be in the first two rounds */ lead: number }
const FIELD: [string, Coat, number, number][] = [['ugra', 'black', 12.95, 1], ['r1', 'white', 12.8, 0.4], ['r2', 'grey', 12.5, 0.3], ['r3', 'red', 12.3, 0.5], ['r4', 'brown', 12.0, 0.25]];
export class Derby {
  d: number; u = 0; v = 0; vu = 0; y = 0; vy = 0; breath = 100; calm = 100; tired = false; st: 'wait' | 'ride' | 'bolt' | 'done' | 'out' = 'wait'; t = 0; time = 0; face = Math.PI; swing = 0; side: 1 | -1 = 1; missed = 0; passed = 0; events: RoadEv[] = []; rivals: Rival[] = []; /** which way the frightened horse pulls, and for how long */ pull = 0; pullT = 0; hurt = 0; held = false; private cool = 0; patT = 0; private bump = 0; private buf = 0; private wet = 0; private jerk = 2; /** seconds before the next rider may try to push */ private calmT = 6; done = 0; r: Rng; falls = 0; shoved = 0;
  constructor(public c: Course, seed: number, /** the round to start in */ public from = 0, /** below 1: the others ride slower */ public ease = 1, /** a good saddle saves breath */ public saddle = false) {
    this.r = new Rng(seed * 7 + 5); this.d = from * LAP + 6; const lanes = [-6, -3.6, -1.2, 3.6, 6]; FIELD.forEach(([who, col, pace, rough], i) => this.rivals.push({ id: i, who, col, d: this.d + 2.5 + (i % 2 ? 0 : 1.2) + (from ? 12 - i * 3 : 0), u: lanes[i], v: 0, vu: 0, y: 0, vy: 0, st: 'ride', t: 0, pace: pace + this.r.range(-0.15, 0.15), rough, side: 1, cool: 5 + i, line: lanes[i], lineT: this.r.range(1, 4), burst: 0, done: 0, lead: [6, 4.5, 2, 0, -3][i] })); this.u = 1.2; for (const o of c.low) o.hit = o.d < this.d; for (const f of c.flags) if (f.d < this.d) f.st = 'ok'; for (const m of c.movers) if (m.d < this.d + 20) m.st = 'gone';
  }
  get x() { return this.c.X(this.d) + this.u; } get z() { return -this.d; } get lap() { return clamp(Math.floor(this.d / LAP), 0, LAPS - 1); }
  /** 1 is first. */ get rank() { return this.done || 1 + this.rivals.filter((q) => (q.done ? !this.done : q.d > this.d)).length; }
  /** How hard the road turns here: metres a second squared for each (m/s)². Positive is to the right. */
  curve(d: number) { return (this.c.X(d + 4) - 2 * this.c.X(d) + this.c.X(d - 4)) / 16; }
  /** The sharpest bend just ahead, taken at this speed, against what the horse can hold: above 1 it slides. */
  get risk() { let m = 0; for (let q = 4; q < 26; q += 4) m = Math.max(m, Math.abs(this.curve(this.d + q))); return (m * this.v * this.v) / (this.held ? DERBY.held : DERBY.grip); }
  private ev(k: Exclude<RoadEv['k'], 'fall'>, x = this.x, z = this.z) { this.events.push({ k, x, z }); }
  private scare(calm: number, k = 1) { this.calm = clamp(this.calm - calm, 0, 100); this.v *= k; if (k < 0.99) this.hurt = 1; }
  go() { this.st = 'ride'; this.t = 0; }
  step(i: Input) {
    const c = this.c, H = DERBY, r = this.r; this.t += DT; this.hurt = Math.max(0, this.hurt - DT * 2.4); this.swing = Math.max(0, this.swing - DT); this.cool -= DT; this.bump -= DT; this.patT -= DT;
    if (this.st === 'wait') return; this.time += DT; cross(c, this.d); this.others(); if (this.st === 'done' || this.st === 'out') { this.v = Math.max(0, this.v - 5 * DT); this.d = Math.min(c.len + 24, this.d + this.v * DT); this.look(); return; }
    const air = this.y > 0, bolt = this.st === 'bolt', push = bolt || (i.mz < -0.3 && !this.tired); this.held = i.block && !bolt; let want = this.tired ? H.tired : push ? H.gallop : i.mz > 0.3 ? H.slow : H.canter; if (this.held) want = Math.min(want, H.reins);
    if (!air && c.mud.some(([d, u, w]) => Math.hypot((this.d - d) * 0.8, this.u - u) < w)) { want = Math.min(want, 7.6); if ((this.wet -= DT) < 0) { this.wet = 0.24; this.ev('splash'); } }
    this.breath = clamp(this.breath + (push ? -H.use * (this.saddle ? 0.82 : 1) * (bolt ? 1.3 : 1) : i.mz > 0.3 ? H.rest * 1.5 : H.rest * (this.held ? 0.5 : 1)) * DT, 0, 100); if (this.breath <= 0 && !this.tired) { this.tired = true; this.ev('creak'); } if (this.tired && this.breath > 32) this.tired = false;
    // the temper: noise and speed wear it down, an easy pace brings it back
    const q = ((this.d % LAP) + LAP) % LAP, noisy = q < 60 || q > 380 || (q > 150 && q < 250); this.calm = clamp(this.calm + (bolt ? 0 : (push ? -2.2 : i.mz > 0.3 ? 5 : 1.6) - (noisy ? 2.6 : 0)) * DT, 0, 100);
    if (i.go && this.patT <= 0 && !air) { this.patT = H.patEvery; this.calm = clamp(this.calm + H.pat, 0, 100); this.v *= 0.93; this.ev('pat'); if (bolt && this.calm > 20) { this.st = 'ride'; this.t = 0; } }
    if (this.calm <= 0 && !bolt) { this.st = 'bolt'; this.t = 0; this.ev('bolt'); } if (bolt && this.t > 2.4) { this.st = 'ride'; this.t = 0; this.calm = 34; }
    if (this.pullT > 0) this.pullT -= DT; else this.pull = 0; if ((this.jerk -= DT) < 0) { this.jerk = bolt ? 0.5 : r.range(1, 2.2); if (this.calm < 38 || bolt) { this.pull = r.next() < 0.5 ? -1 : 1; this.pullT = bolt ? 0.5 : 0.55; } }
    this.v += (want - this.v) * (1 - Math.exp(-DT * (air ? 0.4 : want > this.v ? 1.4 : i.mz > 0.3 ? 2 : 1.2)));
    const steer = clamp(i.mx, -1, 1) * 6.4 * (bolt ? 0.55 : 1) * (this.held ? 0.85 : 1) + this.pull * (this.held ? 2.4 : 5.2), k = this.curve(this.d), slip = Math.abs(k) * this.v * this.v - (this.held ? H.held : H.grip); this.vu += (steer - (slip > 0 && !air ? Math.sign(k) * slip * 1.5 : 0) - this.vu) * (1 - Math.exp(-DT * (air ? 2 : 6)));
    if (i.dodge) this.buf = 0.16; else this.buf -= DT; if (this.buf > 0 && !air) { const next = this.ahead(); this.vy = H.jump; this.y = 0.001; this.buf = 0; this.breath = Math.max(0, this.breath - 4); this.ev('jump'); if (next !== null) { const t = (next - this.d) / Math.max(4, this.v); if (t > 0.12 && t < 0.33) { this.v += 1.6; this.breath = Math.min(100, this.breath + 6); this.calm = Math.min(100, this.calm + 6); this.ev('good'); } } } if (this.y > 0) { this.vy -= H.grav * DT; this.y += this.vy * DT; if (this.y <= 0) { this.y = 0; this.vy = 0; this.ev('land'); } }
    const was = this.d, lim = c.half - 0.5; this.d += this.v * DT; this.u += this.vu * DT; if (Math.abs(this.u) > lim) { this.u = clamp(this.u, -lim, lim); if (this.bump <= 0 && Math.abs(this.vu) > 3) { this.bump = 0.9; this.scare(12, 0.72); this.ev('bump'); } this.vu *= -0.25; }
    for (const o of c.low) if (!o.hit && was < o.d && this.d >= o.d && Math.abs(this.u - o.u) < o.w && this.y < o.h) { o.hit = true; this.falls++; this.scare(16, 0.4); this.ev('stumble'); }
    for (const [a, b] of c.pools) if (this.y <= 0 && this.d > a && was <= b && this.d < b + 0.4 && this.bump <= 0) { this.bump = 1; this.falls++; this.scare(16, 0.45); this.ev('splash'); this.ev('stumble'); }
    for (const p of c.posts) { const dd = this.d - p.d, du = this.u - p.u, m = p.r + 0.6; if (Math.hypot(dd, du) < m && this.y < 0.9) { this.u = p.u + (du < 0 ? -1 : 1) * Math.sqrt(Math.max(0, m * m - dd * dd)); if (this.bump <= 0) { this.bump = 0.8; this.falls++; this.scare(12, 0.55); this.ev('bump'); } } }
    for (const m of c.movers) { const dd = Math.abs(m.d - this.d), du = Math.abs(m.u - this.u); if (m.st !== 'go' || m.hit || this.y > 1.2) continue; if (dd < m.r + 0.9 && du < m.r + 0.45) { m.hit = true; this.falls++; this.scare(24, 0.35); this.ev('bump'); this.ev('stumble'); } else if (dd < 3 && du < 3.2) this.calm = Math.max(0, this.calm - 14 * DT); }
    for (const f of c.flags) if (f.st === 'wait' && was < f.d && this.d >= f.d) { const ok = Math.abs(this.u - f.u) < f.w + 0.35; f.st = ok ? 'ok' : 'miss'; if (ok) { this.passed++; this.breath = Math.min(100, this.breath + 9); this.calm = Math.min(100, this.calm + 4); this.ev('flag'); } else { this.missed++; this.scare(6); this.ev('miss'); if (this.missed >= H.miss) { this.st = 'out'; this.t = 0; } } }
    // left hand: push the nearest rider away
    if (i.press && this.cool <= 0) { this.cool = 1.6; this.swing = 0.3; this.breath = Math.max(0, this.breath - 3); this.ev('swing'); const o = this.rivals.filter((a) => a.st !== 'off' && Math.abs(a.d - this.d) < 2.9 && Math.abs(a.u - this.u) < 3.1).sort((a, b) => Math.abs(a.u - this.u) - Math.abs(b.u - this.u))[0]; if (o) { this.side = o.u > this.u ? 1 : -1; o.st = 'off'; o.t = 0; o.vu = this.side * 6; o.v *= 0.62; o.cool = 6; this.shoved++; this.ev('ram', c.X(o.d) + o.u, -o.d); } }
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
      const near = Math.abs(gap) < 4.5 && !this.done && this.st !== 'out' && this.d > 40;
      if (q.st === 'ride') { if (near && q.cool < 0 && this.calmT < 0 && r.next() < q.rough * DT * 2.4) { q.st = 'warn'; q.t = 0; this.calmT = 2.8; q.side = q.u > this.u ? 1 : -1; } if (near && q.rough > 0.9 && q.cool < 0.6) line = this.u + (q.u > this.u ? 1.9 : -1.9); }
      else if (q.st === 'warn') { line = this.u + q.side * 1.9; want = this.v - gap * 2; if (q.t > 0.75) { q.st = 'shove'; q.t = 0; if (Math.abs(q.d - this.d) < 3 && Math.abs(q.u - this.u) < 2.9 && this.y <= 0.2) { const k = this.held ? 0.25 : 1; this.vu -= q.side * 13 * k; this.pull = -q.side; this.pullT = 0.3 * k; this.scare(18 * k, this.held ? 0.98 : 0.84); this.ev(this.held ? 'ram' : 'shove'); } } }
      else if (q.st === 'shove') { if (q.t > 0.35) { q.st = 'ride'; q.cool = r.range(4, 8) / (0.4 + q.rough); } } else if (q.st === 'off') { want = 7; line = q.u + Math.sign(q.vu) * 0.5; if (q.t > 1.7) q.st = 'ride'; }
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
  /** Seconds between the sign and the kick. Shorter as it gets angrier, and never quite the same. */ warn = 0.75; private twice = false;
  step(i: Input) {
    this.t += DT; this.rear = Math.max(0, this.rear - DT * 1.1); if (this.st !== 'on') return; this.on += DT; if (this.on >= this.need) { this.st = 'done'; this.t = 0; return; }
    if (this.kick) { const k = this.kick; k.t += DT; if (!k.hit && k.t >= this.warn) { k.hit = true; const ok = k.dir ? i.mx * k.dir < -0.3 : i.mz < -0.3, s = k.dir || (this.r.next() < 0.5 ? -1 : 1); if (!k.dir) this.rear = 1; this.tv += s * (ok ? 1.1 : 7) * (0.85 + 0.15 * this.hard); this.events.push('kick'); if (ok) this.events.push('good'); } if (k.t > this.warn + 0.26) { this.kick = null; if (this.twice) this.next = 0.05; } }
    else if ((this.next -= DT) < 0) { const q = this.r.next(), f = this.on / this.need; this.warn = (this.r.range(0.56, 0.84) - 0.14 * f) / this.hard; this.kick = { dir: q < 0.4 ? -1 : q < 0.8 ? 1 : 0, t: 0, hit: false }; this.twice = !this.twice && this.r.next() < 0.15 + 0.3 * f; this.events.push('warn'); this.next = this.r.range(0.35, 1.3) * (1.25 - 0.45 * (this.on / this.need)) / this.hard; }
    const early = this.kick && !this.kick.hit && this.kick.dir && i.mx * this.kick.dir < 0 && this.tilt * this.kick.dir < 0.1 ? 0.12 : 1; this.tv += (2.9 * this.tilt + clamp(i.mx, -1, 1) * 7 * early + 1.5 * Math.sin(this.t * 2.3) * Math.sin(this.t * 1.1 + 2) - 3.4 * this.tv) * DT; this.tilt += this.tv * DT; if (Math.abs(this.tilt) >= 1) { this.st = 'thrown'; this.t = 0; this.thrown++; this.kick = null; this.events.push('thrown'); }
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

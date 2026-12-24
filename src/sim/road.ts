import { Rng, clamp, smooth, wrap } from './rng';
import { DT, type Input } from './sim';
/** The three roads of Chapter 1: the race, the chase and the cart. A place on a road is d metres along it and u metres to its right. On the map, d runs north. */
export type RoadId = 'race' | 'chase' | 'cart';
export interface Low { k: 'log' | 'fence' | 'beam'; d: number; u: number; w: number; h: number; /** a beam's fall: -1 waiting, 0 to 1.05 falling, then lying */ t: number; hit: boolean }
export interface Post { m: string; d: number; u: number; r: number; ry: number; s: number }
export interface Foe { d: number; u: number; st: 'wait' | 'wind' | 'strike' | 'rest'; t: number; face: number }
export interface Decor { m: string; x: number; z: number; ry: number; s: number; y?: number }
export interface Course { id: RoadId; len: number; half: number; ox: number; X: (d: number) => number; h: (x: number, z: number) => number; low: Low[]; posts: Post[]; foes: Foe[]; decor: Decor[]; fires: [number, number, number, number][]; /** path mask for the painted ground */ mask: (x: number, z: number) => number; ravine: [number, number] | null; stream: [number, number] | null }
const low = (k: Low['k'], d: number, u: number, w: number): Low => ({ k, d, u, w, h: k === 'fence' ? 0.72 : 0.55, t: k === 'beam' ? -1 : 9, hit: false }), post = (m: string, d: number, u: number, r: number, s = 1, ry = d): Post => ({ m, d, u, r, ry, s }), foe = (d: number, u: number): Foe => ({ d, u, st: 'wait', t: 0, face: 0 });
const TREES = ['mango0', 'mango1', 'neem', 'palash', 'palm0', 'palm1', 'neem', 'mango0'], SMALL = ['bush0', 'bush1', 'rock0', 'rock1', 'rock2', 'bush0'];
/** Slope of the cart road: easy, then the stony hill down to the stream, then flat. */
const fall = (d: number) => -13 * smooth(150, 325, d), camber = (d: number) => 0.085 * (smooth(185, 205, d) * (1 - smooth(222, 240, d)) - smooth(255, 272, d) * (1 - smooth(290, 308, d)));
export const STREAM: [number, number] = [340, 362], CART_LEN = 660, RACE_LEN = 225, CHASE_LEN = 330;
export function makeCourse(id: RoadId): Course {
  const n = { race: 1, chase: 2, cart: 3 }[id], ox = n * 500, len = { race: RACE_LEN, chase: CHASE_LEN, cart: CART_LEN }[id], half = { race: 8.5, chase: 7, cart: 5.5 }[id];
  const X = id === 'race' ? (d: number) => ox + 9 * Math.sin(d / 38) + 3 * Math.sin(d / 17) : id === 'chase' ? (d: number) => ox + 8 * Math.sin(d / 44) * smooth(0, 30, d) : (d: number) => ox + (20 * Math.sin(d / 52) + 9 * Math.sin(d / 23 + 1)) * smooth(0, 50, d) * (1 - 0.75 * smooth(420, 470, d) * (1 - smooth(600, 640, d)));
  const ravine: Course['ravine'] = id === 'chase' ? [len + 3, len + 29] : null, stream = id === 'cart' ? STREAM : null;
  const mask = (x: number, z: number) => { const d = -z, u = Math.abs(x - X(d)); return 1 - smooth(half * 0.55, half * 0.95, u + 0.6 * Math.sin(d * 0.7) + 0.5 * Math.sin(x * 1.3)); };
  const h = (x: number, z: number) => { const d = -z, u = x - X(d), o = Math.abs(u) - half, wild = smooth(0, 7, o); let y = (0.5 * Math.sin(x * 0.17 + 1) * Math.cos(z * 0.13) + 0.3 * Math.sin(x * 0.37 + z * 0.21)) * wild + 6.5 * smooth(9, 40, o) + 0.05 * Math.sin(d * 0.9 + u);
    if (id === 'cart') { y += fall(d) - camber(d) * clamp(u, -half - 2, half + 2); y -= 1.0 * smooth(STREAM[0] - 6, STREAM[0] + 2, d) * (1 - smooth(STREAM[1] - 2, STREAM[1] + 6, d)); y -= 6.4 * smooth(9, 40, o) * smooth(STREAM[0] - 14, STREAM[0], d) * (1 - smooth(STREAM[1], STREAM[1] + 14, d)); }
    if (ravine) y -= 15 * smooth(ravine[0] - 1.5, ravine[0] + 1.5, d) * (1 - smooth(ravine[1] - 1.5, ravine[1] + 1.5, d)) + 6 * smooth(9, 40, o) * smooth(ravine[0] - 1.5, ravine[0] + 1.5, d) * (1 - smooth(ravine[1] - 1.5, ravine[1] + 1.5, d)); return y; };
  const c: Course = { id, len, half, ox, X, h, low: [], posts: [], foes: [], decor: [], fires: [], mask, ravine, stream }; const r = new Rng(40 + n), put = (m: string, d: number, u: number, s = 1, ry = 0, y?: number) => c.decor.push({ m, x: X(d) + u, z: -d, ry, s, y });
  if (id === 'race') {
    c.low.push(low('log', 30, 0, 9.2), low('fence', 62, -3.5, 5.4), low('log', 88, 3.5, 5.4), low('fence', 118, 0, 9.2), low('log', 146, -3, 6), low('fence', 170, 3, 6), low('log', 196, 0, 9.2)); c.posts.push(post('rock1', 48, 2.5, 1.0, 1.1), post('hay', 74, 5.2, 1.3), post('hay', 104, -4.6, 1.3), post('rock0', 132, 1, 1.1, 1.2), post('bush0', 158, 5, 0.9), post('rock2', 184, -5, 1.2, 1.1));
    put('banyan', len + 9, -6.5, 1); put('chabutra', len + 9, -6.5, 1); for (const [m, d, u, ry] of [['hut', 34, -13, 0.4], ['house', 40, 6, 0], ['hut', 46, -3, 0.1], ['hut', 52, 17, -0.3], ['hut', 58, 4, 0]] as const) { put(m, len + d, u, 1, ry); if (m === 'house') put('houseroof', len + d, u, 1, ry); c.fires.push([X(len + d) + u, 2.6, -(len + d), 3.4], [X(len + d) + u + 1.7, 1.5, -(len + d) + 1.6, 2.2]); }
  }
  if (id === 'chase') {
    c.low.push(low('fence', 26, 0, 7.6), low('beam', 48, -1.5, 3.4), low('fence', 70, 3, 5), low('beam', 90, 2, 3.4), low('log', 108, -2, 6), low('beam', 132, 0, 3.6), low('fence', 152, 0, 7.6), low('beam', 178, -2.5, 3.4), low('beam', 186, 3, 3.4), low('log', 212, 0, 7.6), low('fence', 240, -3, 5), low('log', 268, 2.5, 5.6), low('fence', 296, 0, 7.6));
    c.foes.push(foe(60, -2.5), foe(120, 3), foe(164, -1), foe(200, 2.5), foe(228, -2.5), foe(254, 1.5), foe(284, -2)); c.posts.push(post('cart', 38, 4.6, 1.9), post('goods', 80, -4.4, 1.1), post('cart', 142, -4.4, 1.9), post('rock0', 222, 3.6, 1.1, 1.2), post('rock1', 248, 4.5, 1.1), post('rock2', 276, -4.6, 1.2), post('pots', 100, -5, 0.8));
    for (const [m, d, u, ry] of [['hut', 14, -13, 1.2], ['house', 34, 14, 0], ['hut', 52, -13, 1.4], ['hut', 72, 12.5, -1.3], ['house', 92, -14, 0], ['hut', 112, 12.5, -1.4], ['hut', 134, -12.5, 1.5], ['hut', 156, 12.5, -1.5], ['hut', 182, -12.5, 1.4]] as const) { put(m, d, u, 1, ry); if (m === 'house') put('houseroof', d, u, 1, ry); c.fires.push([X(d) + u, 2.5, -d, 3.2]); if (d % 4) c.fires.push([X(d) + u - Math.sign(u) * 2.4, 0.5, -d + 1, 1.5]); }
  }
  if (id === 'cart') {
    for (const [d, u, s] of [[62, 2.6, 0.9], [84, -2.4, 0.9], [112, 2.2, 1], [158, -1.8, 1], [172, 2.6, 1.1], [190, -2.6, 1], [204, 1.4, 1], [218, -1.2, 1.1], [232, 2.8, 1], [246, -2.4, 1.1], [258, 0.8, 1], [274, -2.2, 1], [286, 2.4, 1.1], [300, -0.6, 1], [314, 2.8, 1], [348, -2.4, 1.3], [354, 2.2, 1.4], [392, 2.4, 1], [410, -2.2, 1]] as const) c.posts.push(post(`rock${d % 3}`, d, u, 0.62 * s, 0.62 * s));
    const e = len; for (const [m, d, u, s, ry] of [['hut', 4, -13, 1, 0.9], ['hut', 14, -5, 1, 0.2], ['hut', 12, 9, 1, -0.4], ['shrine', 1, 13, 1, -1.2], ['kund', 3, 3.5, 1, 0], ['banyan', 20, 17, 0.9, 0], ['pots', 8, -8, 1, 0], ['herb', -4, -9, 1.4, 0], ['herb', -2, -10.5, 1.3, 1], ['herb', -6, -10, 1.2, 2], ['lamp', 1, 6, 1.6, 0]] as const) put(m, e + d, u, s, ry); c.fires.push([X(e + 3) + 3.5, 0.5, -(e + 3), 1.1]);
  }
  // trees and stones on both sides, thicker further out
  for (let d = -34; d < len + 60; d += id === 'cart' ? 2.6 : 2.3) for (const s of [-1, 1]) { const o = half + 3.5 + Math.pow(r.next(), 1.6) * 30, u = s * o, small = r.next() < 0.5, m = r.pick(small ? SMALL : TREES); if (ravine && d > ravine[0] - 3 && d < ravine[1] + 3) continue; if (stream && d > stream[0] - 5 && d < stream[1] + 5) continue; const x = X(d) + u, z = -d; if (c.decor.some((q) => Math.hypot(q.x - x, q.z - z) < (/hut|house|banyan/.test(q.m) ? 7 : small ? 1.4 : 3))) continue; if (d > len - 8 && Math.abs(u) < 20 && id !== 'chase') continue; c.decor.push({ m, x, z, ry: r.range(0, 6.28), s: r.range(0.8, 1.25) }); }
  return c;
}
export const place = (c: Course, d: number, u: number) => ({ x: c.X(d) + u, z: -d }), bend = (c: Course, d: number) => (c.X(d + 1) - c.X(d - 1)) / 2;
// ---------- on foot ----------
export const RUN = { speed: 6.9, side: 5.2, jump: 5.5, grav: 15 };
export type RoadEv = { k: 'jump' | 'land' | 'stumble' | 'thud' | 'swing' | 'bump' | 'ouch' | 'ram' | 'pushed' | 'down' | 'tip' | 'creak'; x: number; z: number } | { k: 'fall'; x: number; z: number; w: number };
export class Runner {
  d = 3; u = 0; vd = 0; vu = 0; y = 0; vy = 0; st: 'run' | 'stumble' = 'run'; t = 0; buf = 0; face = Math.PI; falls = 0; events: RoadEv[] = []; done = false;
  constructor(public c: Course) {}
  get x() { return this.c.X(this.d) + this.u; } get z() { return -this.d; }
  private ev(k: Exclude<RoadEv['k'], 'fall'>) { this.events.push({ k, x: this.x, z: this.z }); }
  private trip() { this.falls++; this.st = 'stumble'; this.t = 0; this.vd = 1.1; this.vu *= 0.3; this.y = 0; this.vy = 0; this.ev('stumble'); }
  step(i: Input) {
    const c = this.c, len = Math.hypot(i.mx, i.mz) || 1, f = len > 0.01 ? -i.mz / Math.max(1, len) : 0, l = len > 0.01 ? i.mx / Math.max(1, len) : 0, air = this.y > 0; this.t += DT;
    if (i.dodge) this.buf = 0.14; else this.buf -= DT; if (this.st === 'stumble' && this.t > 0.6) this.st = 'run';
    const held = this.st === 'stumble', td = held ? 0.8 : f > 0 ? RUN.speed * f : 3 * f, tu = held ? 0 : l * RUN.side, k = 1 - Math.exp(-DT * (air ? 2.2 : 9)); this.vd += (td - this.vd) * k; this.vu += (tu - this.vu) * k;
    if (this.buf > 0 && !air && !held) { this.vy = RUN.jump; this.y = 0.001; this.buf = 0; this.ev('jump'); } if (this.y > 0) { this.vy -= RUN.grav * DT; this.y += this.vy * DT; if (this.y <= 0) { this.y = 0; this.vy = 0; this.ev('land'); } }
    const was = this.d; this.d = clamp(this.d + this.vd * DT, 0, c.len); this.u = clamp(this.u + this.vu * DT, -c.half - 0.6, c.half + 0.6);
    for (const p of c.posts) { const dd = this.d - p.d, du = this.u - p.u, m = p.r + 0.4, q = Math.hypot(dd, du); if (q < m && q > 1e-4) { this.d = p.d + (dd / q) * m; this.u = p.u + (du / q) * m; if (Math.abs(du) < 0.15) this.u += 0.03; } }
    for (const o of c.low) {
      if (o.k === 'beam') { if (o.t < 0 && this.d > o.d - 11.5 && this.d < o.d) { o.t = 0; this.events.push({ k: 'fall', ...place(c, o.d, o.u), w: o.w }); } else if (o.t >= 0 && o.t < 1.05) { o.t += DT; if (o.t >= 1.05) { this.events.push({ k: 'thud', ...place(c, o.d, o.u) }); if (Math.abs(this.d - o.d) < 0.9 && Math.abs(this.u - o.u) < o.w * 0.62) { this.ev('ouch'); this.trip(); this.d = o.d + 0.5; o.hit = true; } } } if (o.t < 1.05) continue; }
      if (!o.hit && was < o.d && this.d >= o.d && Math.abs(this.u - o.u) < o.w) { if (this.y < o.h) { o.hit = true; this.trip(); } }
    }
    for (const e of c.foes) { const du = this.u - e.u, dd = this.d - e.d; e.t += DT; if (Math.abs(dd) < 14) e.face = Math.atan2(du, -dd); if (e.st === 'wait') { if (dd > -7.5 && dd < 1) { e.st = 'wind'; e.t = 0; } } else if (e.st === 'wind') { e.u += clamp(du, -1, 1) * 2.1 * DT; if (e.t > 0.62) { e.st = 'strike'; e.t = 0; this.events.push({ k: 'swing', ...place(c, e.d, e.u) }); } } else if (e.st === 'strike') { if (e.t > 0.05 && e.t < 0.16 && Math.hypot(du, dd) < 1.95 && this.y < 0.95) { this.ev('ouch'); this.trip(); e.st = 'rest'; } if (e.t > 0.2) { e.st = 'rest'; e.t = 0; } } }
    const b = Math.atan(bend(c, this.d)), a = Math.hypot(this.vd, this.vu) > 0.4 ? Math.atan2(this.vu + this.vd * Math.tan(b), -this.vd) : this.face; this.face += wrap(a - this.face) * (1 - Math.exp(-DT * 12)); if (this.d >= c.len - 0.01) this.done = true;
  }
}
/** Someone the game moves along a road: Aruna in the race, or the black horse. */
export class Pacer {
  v = 0; y = 0; vy = 0; done = false; constructor(public c: Course, public d: number, public u: number, private jumps = true) {}
  get x() { return this.c.X(this.d) + this.u; } get z() { return -this.d; } get face() { const b = bend(this.c, this.d); return Math.atan2(b, -1); }
  step(want: number, end: number, line: number) { this.v += (want - this.v) * (1 - Math.exp(-DT * 4)); this.d = Math.min(end, this.d + this.v * DT); let tu = line; for (const p of this.c.posts) if (p.d > this.d - 1 && p.d < this.d + 11 && Math.abs(p.u - tu) < p.r + 1.3) tu = p.u + (p.u > 0 ? -1 : 1) * (p.r + 1.4); this.u += clamp(tu - this.u, -1, 1) * 3 * DT; const h = this.c.low.find((o) => o.k !== 'beam' && Math.abs(o.u - this.u) < o.w + 0.3 && o.d - this.d > 0 && o.d - this.d < this.v * 0.34); if (h && this.y <= 0 && this.jumps) { this.vy = 5.5; this.y = 0.001; } if (this.y > 0) { this.vy -= 15 * DT; this.y = Math.max(0, this.y + this.vy * DT); } if (this.d >= end) { this.done = true; this.v = 0; } }
}
// ---------- the cart ----------
export interface Rider { side: 1 | -1; d: number; off: number; hp: number; st: 'come' | 'along' | 'warn' | 'ram' | 'off' | 'down' | 'gone'; t: number; v: number; hit: boolean }
export const MARKS = [6, 78, 145, 212, 272, 328, 376, 424, 500, 575];
/** How lively the cart is. Tuned by trying drivers from careless to careful (test/agni.test.ts). */
export const K = { align: 0.24, turn: 0.13, camber: 1.6, bump: 7, ram: 8.6, ditch: 1.0 };
export class Cart {
  x: number; d: number; v = 0; h = 0; steer = 0; tilt = 0; tv = 0; st: 'go' | 'tip' | 'fallen' | 'there' = 'go'; t = 0; mark = 0; falls = 0; roll = 0; events: RoadEv[] = []; riders: Rider[] = []; sent = 0; wait = 0; won = 0; private struck = new Map<Post, number>();
  constructor(public c: Course, at = 0, /** below 1 after a few falls: the cart gets steadier */ public ease = 1) { this.mark = at; this.d = MARKS[at]; this.x = c.X(this.d); this.h = Math.atan(bend(c, this.d)); if (at >= 9) this.sent = 1; }
  get u() { return this.x - this.c.X(this.d); } get z() { return -this.d; } get face() { return Math.atan2(Math.sin(this.h), -Math.cos(this.h)); }
  /** How hard the road ahead bends: used for the "Slow down!" call. */
  get ahead() { let m = 0; for (let q = 6; q < 24; q += 3) m = Math.max(m, Math.abs(Math.atan(bend(this.c, this.d + q)) - Math.atan(bend(this.c, this.d + q - 6)))); return m; }
  get zone(): 'road' | 'stones' | 'stream' | 'riders' { const d = this.d; return d > 424 && this.won < 2 && d < 630 ? 'riders' : d > STREAM[0] - 14 && d < STREAM[1] + 2 ? 'stream' : d > 146 && d < STREAM[0] ? 'stones' : 'road'; }
  private ev(k: Exclude<RoadEv['k'], 'fall'>) { this.events.push({ k, x: this.x, z: this.z }); }
  step(i: Input) {
    const c = this.c; this.t += DT; if (this.st === 'fallen' || this.st === 'there') { this.v *= 0.9; return; }
    if (this.st === 'tip') { this.v *= 0.94; this.tilt += Math.sign(this.tilt) * DT * 2.4; this.d += this.v * Math.cos(this.h) * DT; if (this.t > 1.1) { this.st = 'fallen'; this.t = 0; } return; }
    const wet = d_in(this.d, STREAM), off = Math.max(0, Math.abs(this.u) - c.half), end = c.len - 4; let slope = (c.h(this.x, -(this.d + 1)) - c.h(this.x, -(this.d - 1))) / 2; slope = clamp(slope, -0.12, 0.12);
    const want = this.d > end - 12 ? Math.min(4, (end - this.d) * 0.7 + 0.4) : i.mz < -0.1 ? 7.6 : i.mz > 0.1 ? 0.9 : 4.2; let a = i.mz > 0.1 ? (want - this.v) * 2.1 : (want - this.v) * 0.9; a -= slope * 13; if (off > 0) a -= Math.max(0, this.v - 3.4) * 2.2; if (wet) a -= Math.max(0, this.v - 3) * 3; this.v = clamp(this.v + a * DT, 0, 11.5);
    this.steer += (i.mx - this.steer) * (1 - Math.exp(-DT * 7)); const road = Math.atan(bend(c, this.d)), rate = 0.95 * Math.min(1, this.v / 3.2); const held = this.riders.some((r) => (r.st === 'warn' || r.st === 'ram' || r.st === 'along') && Math.abs(r.d - this.d) < 3 && i.mx * r.side > 0.35); let w = this.steer * rate * (held ? 0.4 : 1); if (Math.abs(i.mx) < 0.1) w += clamp(road - this.h, -1, 1) * K.align * Math.min(1, this.v / 3); this.h = clamp(this.h + w * DT, road - 0.85, road + 0.85);
    this.d += this.v * Math.cos(this.h) * DT; this.x += this.v * Math.sin(this.h) * DT; if (wet) this.x += 1.25 * DT; const lim = c.half + 2.4; if (Math.abs(this.u) > lim) { this.x = c.X(this.d) + clamp(this.u, -lim, lim); this.h += clamp(road - this.h, -1, 1) * DT * 2; }
    this.roll += this.v * DT;
    for (const p of c.posts) { const dd = p.d - this.d, du = p.u - this.u, near = Math.abs(dd) < 1.5 && Math.abs(du) < 1.05 + p.r * 0.6; if (!near) continue; if ((this.struck.get(p) ?? -9) > this.t0) continue; this.struck.set(p, this.t0 + 1.4); const k = clamp(this.v / 7.5, 0.12, 1.25); this.tv += (du > 0 ? -1 : 1) * K.bump * this.ease * k * (p.r / 0.62); this.v *= 0.72; this.ev('bump'); }
    this.t0 += DT; if (off > 0 && this.v > 3) this.tv += Math.sin(this.roll * 2.1) * 9 * DT;
    this.ride(i);
    const target = -w * this.v * K.turn * (held ? 0.45 : 1) + (c.h(this.x - 1, this.z) - c.h(this.x + 1, this.z)) * K.camber * Math.min(1, 0.4 + this.v / 8) + Math.sign(this.u) * K.ditch * smooth(0, 2.4, off); this.tv += ((target * this.ease - this.tilt) * 26 - this.tv * 5.4) * DT; this.tilt += this.tv * DT;
    if (Math.abs(this.tilt) >= 1) { this.st = 'tip'; this.t = 0; this.falls++; this.ev('tip'); return; }
    while (this.mark < MARKS.length - 1 && this.d >= MARKS[this.mark + 1]) this.mark++; if (this.d >= end - 0.6) { this.st = 'there'; this.v = 0; }
  }
  private t0 = 0;
  /** Two horsemen come alongside, lean out, and ram. Steering into them first throws them off. */
  private ride(i: Input) {
    this.wait -= DT; const live = this.riders.filter((r) => r.st !== 'down' && r.st !== 'gone'); if (this.sent < 2 && this.d > (this.sent ? 0 : 430) && this.d < 590 && !live.length && this.wait <= 0) { this.riders.push({ side: this.sent ? -1 : 1, d: this.d - 16, off: 4.4, hp: 2, st: 'come', t: 0, v: this.v + 4, hit: false }); this.sent++; }
    for (const r of this.riders) {
      r.t += DT; if (r.st === 'gone') continue; if (r.st === 'down') { r.v *= 0.97; r.off += DT * 1.5; r.d += r.v * DT; continue; } if (this.d > 632 && r.st !== 'off') { r.st = 'off'; r.t = 0; }
      const gap = r.d - this.d, wantV = r.st === 'off' ? 2 : this.v + clamp(-gap * 2 + 1.2, -4, 5); r.v += clamp(wantV - r.v, -7 * DT, 9 * DT); r.d += r.v * DT; const to = (x: number, k: number) => { r.off += clamp(x - r.off, -k * DT, k * DT); };
      if (r.st === 'come') { to(3.7, 3); if (Math.abs(gap) < 2.6) { r.st = 'along'; r.t = 0; } } else if (r.st === 'along') { to(3.7, 3); if (r.t > 1.0) { r.st = 'warn'; r.t = 0; } } else if (r.st === 'warn') { to(3.9, 2); if (r.t > 0.75) { r.st = 'ram'; r.t = 0; r.hit = false; } } else if (r.st === 'ram') { to(1.4, 7); if (r.t > 0.55) { r.st = 'along'; r.t = -0.5; } } else if (r.st === 'off') { to(9, 4); if (r.t > 3) r.st = 'gone'; }
      const close = Math.abs(r.d - this.d) < 2.8, into = i.mx * r.side > 0.35 && this.v > 1.5; if (r.st === 'along' && into && r.t > 0) r.off -= 2.6 * DT;
      if (close && !r.hit && ((r.st === 'ram' && r.off < 2.35) || (into && r.off < 2.6 && r.st !== 'off'))) { if (into) { r.hp--; r.off = 3.2; this.ev('ram'); this.tv *= 0.4; this.h += (road0(this.c, this.d) - this.h) * 0.6; r.st = 'along'; r.t = -0.7; if (r.hp <= 0) { r.st = 'down'; r.t = 0; this.won++; this.wait = 1.6; this.ev('down'); } } else { r.hit = true; this.ev('pushed'); this.tv += -r.side * K.ram * this.ease; this.x -= r.side * 0.5; } }
    }
  }
}
const road0 = (c: Course, d: number) => Math.atan(bend(c, d));
const d_in = (d: number, r: [number, number]) => d > r[0] && d < r[1];

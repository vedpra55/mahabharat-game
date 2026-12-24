import { DT } from './sim';
import { resolve, route, isBlocked } from './nav';
import { Rng, clamp, turn } from './rng';
import { WELL } from './world';
/** The frightened village. People run, carry water, call out and help the hurt. They never push the player: they always step aside. */
export type Job = 'run' | 'water' | 'kid' | 'call' | 'help' | 'hurt' | 'gather';
export interface Folk { id: string; x: number; z: number; face: number; vx: number; vz: number; act: string; job: Job; pot: boolean; path: [number, number][]; v: number; wait: number; fall: number; t: number; lead: number; home: [number, number]; slow: number }
export interface Cow { id: number; x: number; z: number; face: number; v: number; path: [number, number][]; late: number }
/** Places people run to. All are open ground, away from the doors the player needs. */
export const SPOTS: [number, number][] = [[-24, -5], [-19, -4.5], [-13, -3], [-5, -6.5], [2, -5.5], [6, 1], [-3, 4], [-15, 6], [-28, 1], [-37, -7], [-2.5, -14.5], [1, -21], [-3, -28], [1.5, -34], [8, -36], [17, -34], [23, -30], [27, -23], [12, -26], [-12, -33], [-24, -35], [-28, -24], [-24, -21], [6, -14], [15, 1], [24, 1]];
/** Where water is thrown, and what burns there. */
const THROW: [number, number][] = [[-18.6, -23.4], [-6.4, -24.4], [-8.6, -30], [12.6, -27.4]];
/** Where people stand once they are with the others at the well. */
export const RING: [number, number][] = [[-7.2, -17.6], [-7.5, -20], [-9.6, -21.4], [-11.9, -21.9], [-6, -15.4], [-7.4, -11.4], [-9.6, -10.2], [-5.6, -13], [-5, -18.6], [-5.7, -21.4], [-14.4, -21.4], [-4.2, -16.4], [-8.4, -23], [-3.8, -13.8], [-6.4, -9.6], [-10.2, -23.4], [-3.4, -19.4], [-12.6, -23.6]];
const CAST: [string, Job, number, number, number?][] = [['farmer', 'water', -9, -18.4], ['mother', 'run', -21, -5], ['child', 'kid', -22, -5.6, 1], ['potter', 'help', -21.8, -8.4], ['vanik', 'hurt', -22.8, -7.6], ['boatman', 'water', -12.6, -19.4], ['yatri', 'run', -9, -6], ['trader', 'run', -4, -12], ['headman', 'call', -7.6, -13.6], ['child', 'call', -26.6, -8.2], ['student', 'run', -28, -9], ['farmer', 'run', 1, -20], ['potter', 'run', 5, -30], ['student', 'water', -8, -21], ['yatri', 'run', -17, -4.4], ['boatman', 'run', -3, -26], ['child', 'run', -13, -8], ['vanik', 'run', 7, -22]];
export const free = (x: number, z: number): [number, number] => { const p = { x, z }; resolve(p, 0.5); return [p.x, p.z]; };
export class Crowd {
  list: Folk[]; cows: Cow[] = []; private r: Rng; private turnOf = 0; calm = false; /** burning piles people walk around */ piles: { x: number; z: number; r: number }[] = [];
  /** Water thrown this tick, for the picture and the sound. */ thrown: [number, number][] = [];
  constructor(seed: number, calm = false) {
    this.r = new Rng(seed * 7 + 3); this.list = CAST.map(([k, job, x, z, lead], i) => { const [a, b] = calm ? free(...RING[i]) : free(x, z); return { id: k + i, x: a, z: b, face: this.r.range(-3, 3), vx: 0, vz: 0, act: 'idle', job, pot: job === 'water', path: [], v: this.r.range(4.3, 5.5), wait: this.r.range(0, 0.6), fall: 0, t: this.r.range(0, 5), lead: lead ?? -1, home: [x, z], slow: 0 }; }); if (calm) { this.calm = true; for (const f of this.list) { f.job = 'gather'; f.pot = false; } }
  }
  /** Someone was saved: one more frightened person takes a water pot, another comes to the well. */
  hope() { const run = this.list.filter((f) => f.job === 'run' && f.lead < 0 && !this.list.some((k) => this.list[k.lead] === f)); if (run[0]) { run[0].job = 'water'; run[0].path = []; run[0].pot = false; run[0].wait = 0.3; } if (run[2]) { run[2].job = 'gather'; run[2].path = []; run[2].wait = 0.2; } }
  /** Everyone is out: the whole village comes to the well. */
  settle() { this.calm = true; for (const f of this.list) if (f.job !== 'hurt' && f.job !== 'help') { f.job = 'gather'; f.pot = false; f.path = []; f.wait = this.r.range(0, 0.8); f.fall = 0; } }
  /** Cows that broke out of their shed, running through a list of places. */
  stampede(from: [number, number], via: [number, number][]) { this.cows = Array.from({ length: 5 }, (_, i) => { const [x, z] = free(from[0] - 2.1 * (i % 2), from[1] + 1.7 * i); const path: [number, number][] = []; let a = x, b = z; for (const [p, q] of via) { path.push(...route(a, b, p + (i % 3) - 1, q + (i % 2))); [a, b] = path[path.length - 1] ?? [a, b]; } return { id: i, x, z, face: 1.5, v: 0, path, late: i * 0.45 }; }); }
  step(p: { x: number; z: number }) {
    this.thrown.length = 0; this.turnOf = (this.turnOf + 1) % this.list.length; this.list.forEach((f, i) => this.one(f, i, p)); for (const c of this.cows) this.cow(c, p);
    // nobody stands inside anybody else, and everybody gives way to the player
    for (let i = 0; i < this.list.length; i++) { const f = this.list[i]; if (f.job === 'hurt') continue; for (let k = i + 1; k < this.list.length; k++) { const o = this.list[k]; if (o.job === 'hurt') continue; const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz); if (d < 0.7 && d > 1e-3) { const m = ((0.7 - d) / d) * 0.25; f.x -= dx * m; f.z -= dz * m; o.x += dx * m; o.z += dz * m; } } this.aside(f, p, f.job === 'help' ? 0.6 : 0.95, 0.35); for (const o of this.piles) this.aside(f, o, o.r + 0.3, 0.35); }
  }
  private aside(f: { x: number; z: number }, p: { x: number; z: number }, r: number, body: number) { const dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz); if (d >= r) return; const k = r / (d || 1); f.x = p.x + (d ? dx * k : r); f.z = p.z + dz * k; resolve(f, body); }
  private go(f: Folk, x: number, z: number) { f.path = route(f.x, f.z, x, z); if (!f.path.length) f.wait = 1; f.slow = 0; }
  private stand(f: Folk, act: string) { f.vx = f.vz = 0; f.act = act; }
  private one(f: Folk, i: number, p: { x: number; z: number }) {
    f.t += DT; const mine = this.turnOf === i, look = (x: number, z: number, k = 6) => { f.face = turn(f.face, Math.atan2(x - f.x, z - f.z), k * DT); };
    if (f.fall > 0) { f.fall -= DT; this.stand(f, 'fall'); return; }
    if (f.job === 'hurt') { this.stand(f, 'lie'); return; }
    if (f.job === 'help') { const h = this.list.find((q) => q.job === 'hurt')!; this.stand(f, 'tend'); look(h.x, h.z); return; }
    if (f.job === 'call') { this.stand(f, 'call'); if (Math.hypot(f.x - f.home[0], f.z - f.home[1]) > 2.4 && mine) { f.home = [f.x, f.z]; } look(p.x, p.z, 3); return; }
    if (f.job === 'kid') { const m = this.list[f.lead], d = Math.hypot(m.x - f.x, m.z - f.z); if (this.calm) f.job = 'gather'; else if (d > 14) { if (mine) this.go(f, m.x, m.z); } else if (d > 1.7) { f.path = [[m.x, m.z]]; f.v = clamp(d * 2.4, 2.4, 6); } else { f.path = []; this.stand(f, m.act === 'fall' ? 'call' : 'idle'); look(m.x, m.z); return; } }
    if (!f.path.length) {
      if (f.wait > 0) { f.wait -= DT; if (f.act === 'walk') this.stand(f, 'idle'); return; }
      if (!mine) return;
      if (f.job === 'run') { const near = SPOTS.filter(([x, z]) => { const a = Math.hypot(x - p.x, z - p.z), b = Math.hypot(x - f.x, z - f.z); return a > 3 && a < 21 && b > 7; }), s = (near.length ? near : SPOTS)[Math.floor(this.r.next() * (near.length || SPOTS.length))]; this.go(f, s[0] + this.r.range(-1, 1), s[1] + this.r.range(-1, 1)); }
      else if (f.job === 'water') { const s = f.pot ? THROW[(i + Math.floor(f.t / 9)) % THROW.length] : [WELL[0] + 2.4 * Math.sin(i * 2.4), WELL[1] + 2.4 * Math.cos(i * 2.4)]; if (Math.hypot(f.x - s[0], f.z - s[1]) < 1.6) { if (f.pot) { f.pot = false; this.stand(f, 'throw'); f.wait = 0.75; this.thrown.push([f.x + Math.sin(f.face) * 1.9, f.z + Math.cos(f.face) * 1.9]); } else { f.pot = true; f.wait = 0.5; this.stand(f, 'tend'); } } else this.go(f, s[0], s[1]); }
      else { const s = free(...RING[i]); if (Math.hypot(f.x - s[0], f.z - s[1]) < 1.6) { this.stand(f, i % 4 === 1 ? 'cower' : i % 4 === 3 && this.calm ? 'call' : 'idle'); look(p.x, p.z, 30); f.wait = 1.5 + (i % 3); } else this.go(f, s[0], s[1]); }
      if (!f.path.length) return;
    }
    // follow the path
    const [tx, tz] = f.path[0], dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz), v = f.v * (f.pot ? 0.72 : 1); if (d < (f.path.length > 1 ? 0.7 : 0.5)) { f.path.shift(); if (!f.path.length) { this.stand(f, 'idle'); f.wait = f.job === 'run' ? this.r.range(0.1, 0.9) : 0; if (f.job === 'run' && this.r.next() < 0.2) f.fall = this.r.range(1.1, 1.7); } return; }
    let ax = dx / d, az = dz / d; const px = f.x - p.x, pz = f.z - p.z, pd = Math.hypot(px, pz); if (pd < 3 && px * ax + pz * az < 0) { const side = Math.sign(ax * pz - az * px) || 1, k = 1.2 * (1 - pd / 3); ax += -az * side * k; az += ax * side * k; const l = Math.hypot(ax, az) || 1; ax /= l; az /= l; }
    const ox = f.x, oz = f.z; f.x += ax * v * DT; f.z += az * v * DT; resolve(f, 0.35); f.vx = (f.x - ox) / DT; f.vz = (f.z - oz) / DT; f.act = 'walk'; f.face = turn(f.face, Math.atan2(ax, az), 9 * DT);
    if (Math.hypot(f.vx, f.vz) < v * 0.35) { f.slow += DT; if (f.slow > 0.8) { f.path = []; f.slow = 0; f.wait = 0.1; } } else f.slow = Math.max(0, f.slow - DT); if (f.job === 'run' && this.r.next() < DT * 0.035) f.fall = this.r.range(1, 1.5);
  }
  private cow(c: Cow, p: { x: number; z: number }) {
    if (c.late > 0) { c.late -= DT; return; } const to = c.path[0]; if (!to) { c.v = Math.max(0, c.v - 4 * DT); } else { const dx = to[0] - c.x, dz = to[1] - c.z, d = Math.hypot(dx, dz); if (d < 1.3) c.path.shift(); c.v = Math.min(6.4 - 0.25 * c.id, c.v + 6 * DT); c.face = turn(c.face, Math.atan2(dx, dz), 3.6 * DT); }
    if (c.v > 0) { c.x += Math.sin(c.face) * c.v * DT; c.z += Math.cos(c.face) * c.v * DT; resolve(c, 0.75); } this.aside(c, p, 1.7, 0.7); for (const o of this.cows) if (o.id > c.id && o.late <= 0) { const d = Math.hypot(o.x - c.x, o.z - c.z); if (d < 1.5 && d > 1e-3) { o.x += ((o.x - c.x) / d) * (1.5 - d) * 0.3; o.z += ((o.z - c.z) / d) * (1.5 - d) * 0.3; } }
  }
}
export const openSpots = () => [...SPOTS, ...THROW, ...RING].filter(([x, z]) => isBlocked(x, z));

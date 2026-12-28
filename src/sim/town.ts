import { NAGAR } from './zones';
import { resolve } from './nav';
import { Rng, clamp, turn } from './rng';
import { DT } from './sim';
/** The people of Viratnagar: they walk the streets, stand at the stalls, and run when an elephant comes. */
export interface Citizen { id: string; body: string; x: number; z: number; face: number; vx: number; vz: number; act: string; gest: string; pot: boolean; /** never leaves the spot */ still: boolean; from: number; to: number; off: number; v: number; wait: number; base: number; ran: number; /** seconds left of a run across the street */ rush: number }
type P2 = [number, number];
const NODES: P2[] = [[0, 45], [0, 34], [0, 28], [0, 17], [0, 6], [-9, -2], [9, -2], [-6, -13], [6, -14], [0, -26], [0, -35], [-13, -34], [13, -34], [-20, 2], [-30, 2], [-14, 30], [-17, 17], [16, 35.4], [17.6, 16], [18, -13], [30, -16], [-18, -20]];
const EDGES: P2[] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [5, 7], [6, 8], [7, 8], [8, 9], [7, 9], [9, 10], [10, 11], [10, 12], [5, 13], [13, 14], [2, 15], [15, 16], [16, 13], [1, 17], [17, 18], [18, 19], [8, 19], [19, 20], [7, 21], [21, 11]];
/** A place to walk about in: points, the ways between them, and who stands where. */ export interface Streets { nodes: P2[]; edges: P2[]; stand: [string, number, number, number, string][] }
const BODIES = ['mother', 'farmer', 'yatri', 'vanik', 'potter', 'trader', 'priest', 'smith', 'cowherd', 'child', 'mother', 'vanik', 'yatri', 'healer', 'child', 'farmer'];
const STAND: [string, number, number, number, string][] = [['vanik', 7.7, 39, -1.57, 'sell'], ['trader', 7.7, 24, -1.57, 'sell'], ['farmer', -7.7, 39, 1.57, 'sell'], ['potter', -7.7, 19, 1.57, 'sell'], ['vanik', 7.7, 14, -1.57, 'sell'], ['yatri', 4.6, 40, 1.3, 'chat'], ['mother', -4.6, 38, -1.5, 'chat'], ['mother', 3.6, 14.6, 1.7, 'chat'], ['priest', 6, -8.6, -1.2, 'sit'], ['yatri', 7.4, -7.4, -2, 'sit'], ['vanik', -5.4, -9, 1, 'chat'], ['trader', -4.2, -8.2, -2.2, 'chat'], ['child', -3.6, 1, 0.6, 'play'], ['child', -2.6, 2, -2.6, 'play']];
const CITY: Streets = { nodes: NODES, edges: EDGES, stand: STAND };
export class Town {
  list: Citizen[] = []; private r: Rng; private next: number[][];
  constructor(seed: number, n = 26, private map: Streets = CITY) {
    this.next = map.nodes.map((_, i) => map.edges.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : []))); const NODES = map.nodes, EDGES = map.edges, STAND = map.stand;
    this.r = new Rng(seed * 13 + 3); const r = this.r; let k = 0; const mk = (body: string, x: number, z: number, face: number, act: string, still: boolean): Citizen => ({ id: `${body}${100 + k++}`, body, x, z, face, vx: 0, vz: 0, act, gest: '', pot: false, still, from: 0, to: 0, off: 0, v: 0, wait: 0, base: face, ran: 0, rush: 0 });
    for (const [b, x, z, f, a] of STAND) this.list.push(mk(b, x, z, f, a, true)); for (let i = 0; i < n; i++) { const [a, b] = EDGES[(i * 7 + Math.floor(r.next() * 3)) % EDGES.length], t = r.next(), c = mk(BODIES[i % BODIES.length], NODES[a][0] + (NODES[b][0] - NODES[a][0]) * t, NODES[a][1] + (NODES[b][1] - NODES[a][1]) * t, 0, 'walk', false); c.from = a; c.to = b; this.gait(c); this.list.push(c); }
  }
  private gait(c: Citizen) { const r = this.r; c.off = r.range(-2.2, 2.2); c.v = c.body === 'child' ? r.range(2.2, 3.2) : r.range(1.1, 1.7); c.pot = c.body === 'mother' && r.next() < 0.5; }
  /** `fear`: where the elephant is, if it is loose. `soft`: people make way for the hero. */
  step(me: { x: number; z: number }, soft: boolean, fear: { x: number; z: number } | null) {
    const r = this.r; for (const c of this.list) {
      if (fear) { const dx = c.x - fear.x, dz = c.z - fear.z, d = Math.hypot(dx, dz) || 1; if (d < 13) c.ran = 1.6; if ((c.ran -= DT) > 0) { c.pot = false; c.act = 'walk'; c.still = false; const side = c.off > 0 ? 0.6 : -0.6, a = Math.atan2(dx, dz) + side; c.face = turn(c.face, a, 7 * DT); this.move(c, 4.7); continue; } if (c.still) continue; c.vx *= 0.85; c.vz *= 0.85; c.act = d < 30 ? 'cower' : 'idle'; continue; }
      if (c.still) { c.act = c.act === 'walk' ? 'idle' : c.act; continue; }
      if (c.rush > 0) { c.rush -= DT; const x = c.x, z = c.z; this.move(c, 3.8); if (Math.hypot(c.x - x, c.z - z) < 0.02) c.rush = 0; continue; }
      const NODES = this.map.nodes, q = NODES[c.to], p = NODES[c.from], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / L, nz = (q[0] - p[0]) / L, tx = q[0] + nx * c.off, tz = q[1] + nz * c.off, dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz);
      if (c.wait > 0) { c.wait -= DT; c.vx *= 0.8; c.vz *= 0.8; c.act = 'idle'; continue; } if (d < 1.2) { const o = this.next[c.to].filter((n) => n !== c.from), n = o.length ? r.pick(o) : c.from; c.from = c.to; c.to = n; this.gait(c); if (r.next() < 0.2) c.wait = r.range(1, 3); continue; }
      c.act = 'walk'; c.face = turn(c.face, Math.atan2(dx, dz), 4 * DT); this.move(c, c.v); if (soft) { const ax = c.x - me.x, az = c.z - me.z, a = Math.hypot(ax, az); if (a < 0.95 && a > 1e-3) { c.x = me.x + (ax / a) * 0.95; c.z = me.z + (az / a) * 0.95; } }
    }
  }
  /** A child runs across the street just ahead of someone. */
  dash(p: { x: number; z: number; vx: number; vz: number }, side: number) { const v = Math.hypot(p.vx, p.vz); if (v < 1.5) return; const fx = p.vx / v, fz = p.vz / v, q = { x: p.x + fx * 6.5 - fz * side * 6, z: p.z + fz * 6.5 + fx * side * 6 }; resolve(q, 0.5); const c = this.list.filter((k) => k.body === 'child' && !k.still).sort((a, b) => Math.hypot(b.x - p.x, b.z - p.z) - Math.hypot(a.x - p.x, a.z - p.z))[0]; if (!c) return; c.x = q.x; c.z = q.z; c.face = Math.atan2(fz * side, -fx * side); c.vx = Math.sin(c.face) * 3.6; c.vz = Math.cos(c.face) * 3.6; c.ran = 0; c.wait = 0; c.rush = 3; c.act = 'walk'; }
  private move(c: Citizen, v: number) { const k = 1 - Math.exp(-DT * 6); c.vx += (Math.sin(c.face) * v - c.vx) * k; c.vz += (Math.cos(c.face) * v - c.vz) * k; c.x = clamp(c.x + c.vx * DT, -72, 72); c.z += c.vz * DT; resolve(c, 0.35); }
  /** Who the hero is touching. */
  touch(me: { x: number; z: number }, r: number) { return this.list.find((c) => Math.hypot(c.x - me.x, c.z - me.z) < r); }
}
void NAGAR;

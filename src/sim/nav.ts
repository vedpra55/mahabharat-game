import { PROPS, HALF, bank, GHAT, type Prop } from './world';
/** What stands where on one map. The village is always there; the forest and the camp are made when first needed. */
export interface Nav { solid: Prop[]; buckets: Map<number, Prop[]>; blocked: Uint8Array; river: boolean; /** from the middle to the edge */ half: number }
let cur: Nav;
export const solid = PROPS.filter((p) => p.r || p.box);
/** Pushes a circle out of every solid thing and keeps it inside the playable land. */
export function resolve(p: { x: number; z: number }, r: number) {
  for (let pass = 0; pass < 2; pass++) for (const o of near(p.x, p.z)) {
    const dx = p.x - o.x, dz = p.z - o.z;
    if (o.r) { const d = Math.hypot(dx, dz), m = o.r + r; if (d < m) { if (d < 1e-4) p.x += m; else { p.x = o.x + (dx / d) * m; p.z = o.z + (dz / d) * m; } } }
    else if (o.box) {
      const c = Math.cos(o.ry), s = Math.sin(o.ry), lx = dx * c - dz * s, lz = dx * s + dz * c, [w, h] = o.box;
      const qx = Math.max(-w, Math.min(w, lx)), qz = Math.max(-h, Math.min(h, lz)); let ox = lx - qx, oz = lz - qz; const d = Math.hypot(ox, oz);
      if (d >= r) continue;
      let nx: number, nz: number;
      if (d > 1e-4) { nx = qx + (ox / d) * r; nz = qz + (oz / d) * r; }
      else { const px = w - Math.abs(lx), pz = h - Math.abs(lz); if (px < pz) { nx = Math.sign(lx || 1) * (w + r); nz = lz; } else { nx = lx; nz = Math.sign(lz || 1) * (h + r); } }
      p.x = o.x + nx * c + nz * s; p.z = o.z - nx * s + nz * c;
    }
  }
  const H = cur.half; p.x = Math.max(-H + 1, Math.min(H - 1, p.x)); p.z = Math.max(-H + 1, Math.min(cur.river ? shore(p.x) - r : H - 1, p.z));
}
const shore = (x: number) => (Math.abs(x) < GHAT ? bank(0) + 0.4 : bank(x) - 0.9);
const CELL = 8, key = (x: number, z: number) => Math.floor((x + 240) / CELL) * 100 + Math.floor((z + 240) / CELL);
function sort(solid: Prop[]) { const buckets = new Map<number, Prop[]>(); for (const o of solid) { const R = (o.r ?? Math.hypot(...o.box!)) + 1; const seen = new Set<number>(); for (let x = o.x - R; ; x += CELL / 2) { for (let z = o.z - R; ; z += CELL / 2) { seen.add(key(Math.min(x, o.x + R), Math.min(z, o.z + R))); if (z >= o.z + R) break; } if (x >= o.x + R) break; } for (const k of seen) (buckets.get(k) ?? buckets.set(k, []).get(k)!).push(o); } return buckets; }
const none: Prop[] = []; const near = (x: number, z: number) => cur.buckets.get(key(x, z)) ?? none;
/** Does a point hit something tall enough to stop an arrow? */
export function hitsTall(x: number, z: number) {
  for (const o of near(x, z)) { if (o.low) continue; const dx = x - o.x, dz = z - o.z; if (o.r) { if (dx * dx + dz * dz < o.r * o.r) return true; } else { const c = Math.cos(o.ry), s = Math.sin(o.ry); if (Math.abs(dx * c - dz * s) < o.box![0] && Math.abs(dx * s + dz * c) < o.box![1]) return true; } }
  return false;
}
/** Works out a map: which props are solid and which square metres a body cannot stand on. */
export function makeNav(props: Prop[], river = false, half = HALF): Nav { const N = half * 2, HALF = half, solid = props.filter((p) => p.r || p.box), n: Nav = { solid, buckets: sort(solid), blocked: new Uint8Array(N * N), river, half }, was = cur; cur = n; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const p = { x: i - HALF + 0.5, z: j - HALF + 0.5 }, q = { ...p }; resolve(q, 0.55); if (Math.hypot(p.x - q.x, p.z - q.z) > 0.12) n.blocked[j * N + i] = 1; } cur = was; return n; }
/** Every question below is asked about this map. */
/** The solid things of this map. */ export const solids = () => cur.solid;
export function useNav(n?: Nav | null) { cur = n ?? village; }
const ci = (v: number) => Math.max(0, Math.min(cur.half * 2 - 1, Math.floor(v + cur.half)));
export const isBlocked = (x: number, z: number) => cur.blocked[ci(z) * cur.half * 2 + ci(x)] === 1;
/** Whether a body can walk straight there, with room for the shoulders. */
export function clear(ax: number, az: number, bx: number, bz: number) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.45), ox = d ? (-(bz - az) / d) * 0.3 : 0, oz = d ? ((bx - ax) / d) * 0.3 : 0; for (let i = 1; i < n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; if (isBlocked(x + ox, z + oz) || isBlocked(x - ox, z - oz)) return false; } return true; }
export function seeLine(ax: number, az: number, bx: number, bz: number) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.4); for (let i = 1; i < n; i++) if (hitsTall(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n)) return false; return true; }
let g = new Float32Array(4 * HALF * HALF), from = new Int32Array(4 * HALF * HALF), mark = new Int32Array(4 * HALF * HALF), stamp = 0;
function open(px: number, pz: number) { // the free cell nearest to where someone stands, so a thin fence is never jumped
  const HALF = cur.half, N = HALF * 2, blocked = cur.blocked, x = ci(px), y = ci(pz), c = y * N + x; if (!blocked[c]) return c; let best = c, d = 1e9;
  for (let r = 1; r < 8 && d > r - 0.5; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= N || b >= N || blocked[b * N + a]) continue; const k = Math.hypot(a - HALF + 0.5 - px, b - HALF + 0.5 - pz); if (k < d) { d = k; best = b * N + a; } }
  return best;
}
/** A* over one-metre cells, straightened afterwards. Empty means no route. */
export function route(ax: number, az: number, bx: number, bz: number, /** how much a place is worth walking round; the way is then left cell by cell */ dear?: (x: number, z: number) => number): [number, number][] {
  const HALF = cur.half, N = HALF * 2; if (g.length < N * N) { g = new Float32Array(N * N); from = new Int32Array(N * N); mark = new Int32Array(N * N); stamp = 0; }
  const blocked = cur.blocked, s = open(ax, az), e = open(bx, bz); if (s === e) return [[bx, bz]];
  stamp++; const heap: number[] = [], pri: number[] = [], ex = e % N, ey = (e / N) | 0;
  const h = (c: number) => { const dx = Math.abs((c % N) - ex), dy = Math.abs(((c / N) | 0) - ey); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
  const push = (c: number, p: number) => { let i = heap.length; heap.push(c); pri.push(p); while (i) { const q = (i - 1) >> 1; if (pri[q] <= p) break; heap[i] = heap[q]; pri[i] = pri[q]; i = q; } heap[i] = c; pri[i] = p; };
  const pop = () => { const top = heap[0], c = heap.pop()!, p = pri.pop()!, n = heap.length; if (n) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= n) break; if (k + 1 < n && pri[k + 1] < pri[k]) k++; if (pri[k] >= p) break; heap[i] = heap[k]; pri[i] = pri[k]; i = k; } heap[i] = c; pri[i] = p; } return top; };
  mark[s] = stamp; g[s] = 0; from[s] = -1; push(s, h(s)); let found = false;
  for (let it = 0; heap.length && it < 23000; it++) {
    const c = pop(); if (c === e) { found = true; break; } const x = c % N, y = (c / N) | 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if (!i && !j) continue; const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= N || b >= N) continue; const n = b * N + a; if (blocked[n] || (i && j && (blocked[y * N + a] || blocked[b * N + x]))) continue; const v = g[c] + (i && j ? 1.414 : 1) + (dear ? dear(a - HALF + 0.5, b - HALF + 0.5) : 0); if (mark[n] !== stamp || v < g[n] - 1e-4) { mark[n] = stamp; g[n] = v; from[n] = c; push(n, v + h(n)); } }
  }
  if (!found) return [];
  const path: [number, number][] = []; for (let c = e; c !== -1; c = from[c]) path.push([(c % N) - HALF + 0.5, ((c / N) | 0) - HALF + 0.5]); path.reverse(); if (!isBlocked(bx, bz)) path[path.length - 1] = [bx, bz]; if (dear) return path.slice(1);
  const out: [number, number][] = []; let i = 0; while (i < path.length - 1) { let k = path.length - 1; while (k > i + 1 && !clear(path[i][0], path[i][1], path[k][0], path[k][1])) k--; out.push(path[k]); i = k; }
  return out;
}
const village = makeNav(PROPS, true); cur = village;

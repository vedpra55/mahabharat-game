import { Rng, smooth } from './rng';
/** Everything placed in the world. The simulation collides with it and the renderer draws it, from this one list. */
export interface Prop { m: string; x: number; z: number; ry: number; s: number; r?: number; box?: [number, number]; low?: boolean }
export const HALF = 76;
export const bank = (x: number) => 36 + 2.2 * Math.sin(x * 0.07) + 1.2 * Math.sin(x * 0.19 + 1);
export const GHAT = 4.3;
/** Centre line of the dirt road, by z. */
export const roadX = (z: number) => 1.5 * Math.sin(z * 0.08) + (z < -12 ? 0.6 * Math.sin(z * 0.21) : 0);
type P2 = [number, number];
/** Footpaths: half width, then the points they pass through. */
export const LANES: [number, P2[]][] = [
  [1.5, [[-10, -5.5], [-20, -7.2], [-31, -10], [-35.5, -4], [-38, 6], [-40, 12]]], [1.1, [[-36, -2], [-46, -11], [-58, -24]]],
  [1.5, [[10, 1.5], [20, 3.4], [32, 2.6], [44, 0], [58, 2.4], [78, 4]]], [1.3, [[0, -36], [14, -36.5], [31, -31], [44, -26]]], [0.9, [[44, -26], [50, -38], [57, -50]]],
  [1.2, [[0, -38], [-10, -37], [-22, -36]]], [1.0, [[-3, -22], [-13, -22.4]]], [1.0, [[20, 3.4], [25, 10]]], [0.9, [[26, 20.5], [35, 21]]], [0.9, [[0, 24], [8.5, 24.5]]], [0.9, [[-3, 24], [-18, 21], [-25.5, 29.5]]], [1.0, [[1, -54], [8, -53.5]]],
];
/** Houses with an inside. The door is in the south wall, always on a half metre so paths run straight through it. */
export const HOUSE = { w: 3.3, d: 2.6 }, WELL: P2 = [-11, -17];
export const HOUSES: { id: string; name: string; x: number; z: number }[] = [
  { id: 'home', name: 'Tumhari kutiya', x: -18.5, z: -12.6 }, { id: 'healer', name: 'Rohini ka aushadhalaya', x: -31.5, z: -16 }, { id: 'trader', name: 'Vasuman ka ghar', x: 14.5, z: -41.4 }, { id: 'headman', name: 'Mukhiya ka ghar', x: 31.5, z: -35.6 },
];
export const SMITHY: P2 = [-12.5, -41.5];
/** Closed huts: owner, place and the way the door faces. */
export const HUTS: { id: string; x: number; z: number; ry: number; s: number }[] = [
  { id: 'farmer', x: 33, z: -11, ry: 0.25, s: 1.1 }, { id: 'potter', x: -20, z: -27.5, ry: 0.35, s: 1 }, { id: 'cowherd', x: -45, z: -4.6, ry: 0.5, s: 1 }, { id: 'smith', x: -25, z: -41.5, ry: 0.35, s: 1 }, { id: 'boatman', x: -28.5, z: 25.2, ry: 0.7, s: 0.95 },
  { id: 'priest', x: 37.5, z: 17.5, ry: -0.3, s: 0.95 }, { id: 'guard', x: 10.5, z: -57.5, ry: -0.35, s: 0.95 }, { id: 'guru', x: 17.5, z: -28.8, ry: -0.2, s: 0.95 },
];
export const doorOf = (id: string): P2 => { const h = HUTS.find((q) => q.id === id)!; return [h.x + Math.sin(h.ry) * 3.75 * h.s, h.z + Math.cos(h.ry) * 3.75 * h.s]; };
export const FIELDS: [number, number, number, number][] = [[52, -14, 9, 7], [54, 16, 8, 6]]; // centre and half size
export const PEN = { x: -50, z: 12, w: 8, d: 6 }, GATE: P2 = [-42, 12];
export const inPen = (x: number, z: number) => Math.abs(x - PEN.x) < PEN.w && Math.abs(z - PEN.z) < PEN.d;
export const PASTURE: P2 = [-60, -28], CAMP: P2 = [59, -56];
const seg = (x: number, z: number, a: P2, b: P2) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const rect = (x: number, z: number, cx: number, cz: number, w: number, d: number, e: number) => 1 - smooth(0, e, Math.max(Math.abs(x - cx) - w, Math.abs(z - cz) - d));
export function pathMask(x: number, z: number) { // 1 on bare earth
  const market = smooth(-19, -23, z) * smooth(-51, -46, z), w = 1.5 + 2.6 * market; let m = Math.max(1 - smooth(11.2, 12.8, Math.hypot(x, z)), 1 - smooth(w, w + 1.5, Math.abs(x - roadX(z))));
  for (const [r, pts] of LANES) for (let i = 1; i < pts.length; i++) { const d = seg(x, z, pts[i - 1], pts[i]); if (d < r + 1.4) m = Math.max(m, 1 - smooth(r - 0.4, r + 1.4, d)); }
  for (const h of HOUSES) m = Math.max(m, rect(x, z, h.x, h.z + 0.9, 3.5, 3.4, 1.2));
  m = Math.max(m, rect(x, z, SMITHY[0], SMITHY[1] + 0.4, 3.8, 3.2, 1.4), 0.9 * rect(x, z, PEN.x, PEN.z, PEN.w - 0.6, PEN.d - 0.6, 1.4), 1 - smooth(4.5, 7.5, Math.hypot(x - CAMP[0], z - CAMP[1])), rect(x, z, -14, -24, 2.4, 1.6, 1.4));
  for (const [a, b, c, d] of FIELDS) m = Math.max(m, 0.95 * rect(x, z, a, b, c, d, 0.9)); return m;
}
/** 1 where the ground is level, under everything that was built. */
const level = (x: number, z: number) => { let m = Math.max(rect(x, z, 0, -36, 9, 14, 9), rect(x, z, PEN.x, PEN.z, PEN.w, PEN.d, 6), rect(x, z, SMITHY[0], SMITHY[1], 4, 4, 6)); for (const h of HOUSES) m = Math.max(m, rect(x, z, h.x, h.z, 4.4, 4.6, 6)); for (const h of HUTS) m = Math.max(m, rect(x, z, h.x, h.z, 3, 3, 5)); return m; };
export function height(x: number, z: number) {
  const flat = Math.max(pathMask(x, z) * 0.85, 1 - smooth(13, 22, Math.hypot(x, z)), level(x, z));
  const hill = 0.55 * Math.sin(x * 0.13 + 1) * Math.cos(z * 0.11) + 0.3 * Math.sin(x * 0.31 + z * 0.23);
  const rim = 5 * smooth(67, 90, Math.max(Math.abs(x), -z));
  const d = z - bank(x), bed = -1.9 * smooth(-1.6, 3.2, d) + 1.7 * smooth(20, 27, d);
  return hill * (1 - flat) * (1 - smooth(-6, 0, d)) + rim * (1 - smooth(-8, 0, d)) + bed;
}
export const WATER = -0.62;
/** Open ground that people run over in the fire. */
export const SPOTS: [number, number][] = [[-24, -5], [-19, -4.5], [-13, -3], [-5, -6.5], [2, -5.5], [6, 1], [-3, 4], [-15, 6], [-28, 1], [-37, -7], [-2.5, -14.5], [1, -21], [-3, -28], [1.5, -34], [8, -36], [17, -34], [23, -30], [27, -23], [12, -26], [-12, -33], [-24, -35], [-28, -24], [-24, -21], [6, -14], [15, 1], [24, 1]];
const P: Prop[] = [];
export const SPAWNS: [number, number][] = [[47, 4], [2, -51], [44, -30], [-44, -34], [42, 25]];
const add = (m: string, x: number, z: number, ry = 0, s = 1, e: Partial<Prop> = {}) => P.push({ m, x, z, ry, s, ...e });
export const DUMMIES: [number, number][] = [[-5.5, -5.5], [0, -8], [5.5, -5.5]];
export const TARGETS: [number, number, number][] = [[17, -12, -2.2], [21, -8, -1.95], [13, -16, -2.45]];
export const GURU: [number, number] = [-7.2, 1.2];
for (const h of HUTS) add('hut', h.x, h.z, h.ry, h.s, { box: [2.6 * h.s, 2.35 * h.s] });
const wall = (x: number, z: number, w: number, d: number) => add('', x, z, 0, 1, { box: [w, d] });
for (const h of HOUSES) { // four walls with a gap for the door, then the furniture
  add('house', h.x, h.z); const { w, d } = HOUSE; wall(h.x, h.z - d + 0.15, w, 0.2); wall(h.x - w + 0.15, h.z, 0.2, d); wall(h.x + w - 0.15, h.z, 0.2, d); for (const s of [-1, 1]) wall(h.x + s * 2.1, h.z + d - 0.15, 1.2, 0.2);
  add('bed', h.x - 2.35, h.z - 1.05, 0, 1, { box: [0.52, 1.1], low: true });
  if (h.id === 'home') { add('chest', h.x + 2.2, h.z - 1.75, 0, 1, { box: [0.5, 0.32], low: true }); add('hearth', h.x + 2.3, h.z + 1.2, 0, 0.8, { r: 0.42, low: true }); }
  if (h.id === 'healer') { add('bed', h.x + 2.3, h.z - 1.05, 0, 1, { box: [0.52, 1.1], low: true }); add('hearth', h.x - 2.2, h.z + 1.3, 0.6, 0.85, { r: 0.45, low: true }); }
  if (h.id === 'trader') { add('goods', h.x + 2.0, h.z - 1.5, 0.2, 0.95, { r: 0.85, low: true }); add('chest', h.x + 2.45, h.z + 0.9, -Math.PI / 2, 0.9, { box: [0.45, 0.3], low: true }); }
  if (h.id === 'headman') { add('chest', h.x + 2.2, h.z - 1.75, 0, 1.05, { box: [0.52, 0.34], low: true }); add('pots', h.x + 2.45, h.z + 1.1, 1, 0.55, { r: 0.45, low: true }); }
}
{ const [x, z] = SMITHY; add('smithy', x, z); wall(x, z - 2.45, 3.5, 0.2); wall(x - 3.35, z - 0.6, 0.2, 1.85); add('', x - 1.7, z - 1.6, 0, 1, { box: [0.85, 0.62], low: true }); add('', x + 0.4, z - 0.2, 0, 1, { r: 0.3, low: true }); add('', x + 2.2, z - 1.25, 0, 1, { r: 0.26, low: true }); for (const [a, b] of [[3.3, 2.4], [-3.3, 2.4]]) add('', x + a, z + b, 0, 1, { r: 0.18 }); }
/** Market stalls: where the keeper stands, and where a buyer does. */
export const STALLS: Record<string, { x: number; z: number; ry: number }> = { stallfruit: { x: 5.6, z: -25.5, ry: -Math.PI / 2 }, stallcloth: { x: 5.6, z: -31.5, ry: -Math.PI / 2 }, stallpot: { x: -6.6, z: -26.5, ry: Math.PI / 2 }, stallgrain: { x: -6.6, z: -32, ry: Math.PI / 2 } };
for (const [m, q] of Object.entries(STALLS)) { add(m, q.x, q.z, q.ry); add('', q.x + Math.sin(q.ry) * 0.38, q.z + Math.cos(q.ry) * 0.38, q.ry, 1, { box: [1.42, 0.5], low: true }); }
add('chabutra', -19, 13, 0, 1.1, { r: 2.85, low: true }); add('banyan', -19, 13, 0.4, 1.15);
add('mandapa', 26, 16, -0.6, 1, { box: [2.9, 2.9] }); add('shrine', 10.5, 27.5, -0.35, 1.05, { box: [1.25, 1.25] });
add('torana', 1.5, -62, 0, 1); for (const s of [-1, 1]) add('', 1.5 + s * 2.9, -62, 0, 1, { r: 0.75 }); add('watch', -7.5, -58.5, 0.2, 1, { r: 1.6, low: true });
add('chariot', 13.2, -21.8, -0.7, 1.1, { r: 1.5, low: true }); add('chariot_broken', 65, -4, 2.2, 1.1, { r: 1.4, low: true });
add('rack', -9.2, -3.2, 1.25, 1, { box: [1.05, 0.4], low: true }); add('kund', 14, 9.5, 0.3, 1.15, { r: 1.3, low: true });
add('well', -11, -17, 0, 1, { r: 1.1, low: true }); add('ghat', 0, bank(0) - 2.6, 0, 1); for (const s of [-1, 1]) add('', s * 4.8, bank(0) - 1.6, 0, 1, { box: [0.45, 1.2], low: true });
add('boat', 9, bank(9) + 1.6, 1.3, 1.2); add('boat', -13, bank(-13) + 2.4, 1.9, 1.1); add('boat', -19, bank(-19) + 0.9, 1.2, 1.05);
add('hay', -38, 18, 0, 1.2, { r: 1.25, low: true }); add('hay', -39.5, 20.5, 1, 0.95, { r: 1, low: true }); add('hay', 39.5, -16.5, 2, 1.1, { r: 1.15, low: true }); add('hay', 41, 11.5, 0.5, 1, { r: 1.05, low: true });
add('pots', -24.4, -11.4, 0.4, 0.9, { r: 0.55, low: true }); add('pots', -27.4, -12.8, 1.4, 0.9, { r: 0.55, low: true }); add('pots', 11.3, 12.2, 2, 0.9, { r: 0.55, low: true }); add('pots', -10.4, -26.6, 0, 1.1, { r: 0.7, low: true }); add('pots', -17.2, -21.4, 2.2, 1, { r: 0.6, low: true });
add('kiln', -15.6, -24.2, 0.1, 1, { r: 1.15, low: true }); add('', -14, -23.6, 0, 1, { r: 0.45, low: true }); add('goods', 9.4, -44.4, 0.5, 1, { r: 0.95, low: true }); add('goods', -5.9, -36, 1.2, 0.9, { r: 0.8, low: true }); add('goods', 37.6, -34, 2, 1, { r: 0.95, low: true });
{ const { x, z, w, d } = PEN; const run = (ax: number, az: number, ry: number) => add('fence', ax, az, ry, 1, {}); // rails
  for (let i = 0; i < w; i++) for (const s of [-1, 1]) run(x - w + 1 + i * 2, z + s * d, 0); for (let i = 0; i < d; i++) { run(x - w, z - d + 1 + i * 2, Math.PI / 2); if (Math.abs(z - d + 1 + i * 2 - GATE[1]) > 1.6) run(x + w, z - d + 1 + i * 2, Math.PI / 2); }
  for (const s of [-1, 1]) add('', x, z + s * d, 0, 1, { box: [w, 0.14], low: true }); add('', x - w, z, 0, 1, { box: [0.14, d], low: true }); for (const s of [-1, 1]) add('', x + w, z + s * (d / 2 + 1), 0, 1, { box: [0.14, d / 2 - 1], low: true });
  add('trough', x - 3, z - d + 1.1, 0, 1.1, { box: [1.05, 0.4], low: true }); }
{ const [x, z] = CAMP; add('campfire', x, z, 0, 1.1, { r: 0.8, low: true }); add('tent', x - 4.4, z - 2.6, 0.9, 1.15, { box: [1.6, 2.1], low: true }); add('tent', x + 0.6, z - 5.6, 0.05, 1.15, { box: [1.6, 2.1], low: true }); add('tent', x + 5, z - 1.8, -1.0, 1.1, { box: [1.55, 2], low: true }); add('goods', x + 3.6, z + 3, 0.6, 1, { r: 0.95, low: true }); }
for (const [x, z] of [[50, -12], [55.5, 14.5]]) add('scarecrow', x, z, 0.2, 1.05, { r: 0.3, low: true });
for (const [x, z, r] of TARGETS) add('target', x, z, r);
for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, x = Math.sin(a) * 11.6, z = Math.cos(a) * 11.6; if (Math.abs(x) < 3.2 || (x > 0 && Math.abs(z - 2) < 3.2) || (x < 0 && Math.abs(z + 5) < 2.8)) continue; add('post', x, z, a, 1, { r: 0.18, low: true }); }
export const TORCHES: P2[] = [[-3.4, -11.9], [3.4, -11.9], [11.9, -2.2], [11.9, 5.4], [-3.6, 11.8], [3.6, 11.8], [-14, -9.4], [-25.8, -6.6], [-4.4, 30.5], [4.4, 30.5], [-4.9, -21.5], [3.4, -21.5], [3.6, -28.5], [-5.4, -29.3], [3.2, -35], [-6.2, -39], [9.6, -39], [-2.2, -47], [3.6, -47.5], [-2.2, -59.5], [5.2, -59.5], [-36.6, 9.4], [-40.6, 15.4], [-35.4, -12.6], [26.6, -31.6], [36.4, -31.8], [22.5, 6.2], [37, 5.4], [31.4, 12.6], [-14.4, 15.6], [-23.2, 9.2]];
for (const [x, z] of TORCHES) add('torch', x, z, 0, 1, { r: 0.22, low: true });
export const LOTUS: [number, number][] = [[-7, 2.6], [15, 2.8], [22, 4.4], [-21, 3.4], [-30, 5], [31, 2.6], [5.5, 6.5]];
for (const [x, d] of LOTUS) add('lotus', x, bank(x) + d, x, 1.25);
/** Where healing herbs grow, and where cattle stray to. */
export const HERBS: P2[] = [[-34, 30], [-46, 27], [-62, 24], [22, 29], [34, 31], [50, 28], [66, 20], [-66, -6], [-44, -30], [-36, -52], [-16, -56], [24, -52], [40, -46], [66, -30], [-68, -40], [-8, 21]];
export const LOST: P2[] = [[-66, -48], [-34, -62], [28, -60], [66, -24], [-68, 28], [44, -44], [66, 30], [-22, -52]];
{ // scattered nature, kept clear of paths, buildings and spawn lanes
  const r = new Rng(77), taken = P.filter((p) => p.m !== 'post' && p.m !== 'fence').map((p) => [p.x, p.z, p.m === 'banyan' ? 7 : p.m === 'house' || p.m === 'smithy' ? 6 : p.box ? 4.6 : 2.4]);
  for (const [x, z, w, d] of FIELDS) for (let a = -w; a <= w; a += 3) for (let b = -d; b <= d; b += 3) taken.push([x + a, z + b, 2.6]); for (let a = -9; a <= 9; a += 3) for (let b = -7; b <= 7; b += 3.5) taken.push([PEN.x + a, PEN.z + b, 2.6]);
  taken.push([PASTURE[0], PASTURE[1], 8], [CAMP[0], CAMP[1], 8.5], [0, -36, 9]); for (const [x, z] of [...HERBS, ...LOST]) taken.push([x, z, 1.2]);
  const free = (x: number, z: number, d: number) => z < bank(x) - 2.2 && pathMask(x, z) < 0.05 && Math.hypot(x, z) > 14.5 + d && taken.every(([a, b, c]) => Math.hypot(x - a, z - b) > c + d);
  const put = (n: number, d: number, ms: string[], f: (x: number, z: number) => number, col: number, s0: number, s1: number) => {
    for (let i = 0, t = 0; i < n && t < n * 40; t++) { const x = r.range(-90, 90), z = r.range(-90, 38); if (r.next() > f(x, z) || !free(x, z, d)) continue; const s = r.range(s0, s1); add(r.pick(ms), x, z, r.range(0, 6.28), s, col ? { r: col * s } : {}); taken.push([x, z, d]); i++; }
  };
  const edge = (x: number, z: number) => 0.045 + 0.95 * smooth(44, 70, Math.max(Math.abs(x), -z)) + 0.5 * (1 - smooth(10, 20, Math.hypot(x - CAMP[0], z - CAMP[1]))) + 0.35 * (1 - smooth(8, 18, Math.hypot(x + 36, z + 56)));
  put(20, 2.2, ['palm0', 'palm1'], (x, z) => (bank(x) - z < 9 ? 1 : 0.008), 0.3, 0.95, 1.3);
  put(17, 2.4, ['palash'], () => 0.6, 0.34, 1, 1.35);
  put(190, 2.3, ['mango0', 'mango1', 'neem', 'neem'], edge, 0.36, 1.05, 1.6);
  put(34, 1.4, ['rock0', 'rock1', 'rock2'], () => 0.7, 0.8, 0.5, 1.25);
  put(105, 1, ['bush0', 'bush0', 'bush1'], () => 0.8, 0, 0.7, 1.35);
}
{ // yards: what people keep around their homes, wherever there is room. `u` is to the right of the door, `v` in front of it.
  const near = (x: number, z: number, d: number) => P.some((q) => (q.r || q.box) && Math.hypot(q.x - x, q.z - z) < d + (q.box ? Math.min(3.1, Math.max(...q.box)) : q.r!)), clear = [...HERBS, ...LOST, ...SPAWNS, ...HUTS.map((h) => doorOf(h.id)), ...HOUSES.map((h): P2 => [h.x, h.z + 3.8]), ...SPOTS, /* hidden clothes, burning piles, story places */ ...([[-45, -10.5], [28, -3], [20.5, -36.4], [-33.4, -6.6], [-16.4, -1.6], [9.4, -19.2], [-9.9, -34.2], [21.6, -36.6], [7.6, -12.8], [24.5, -26.5]] as P2[])];
  const yard = (x: number, z: number, ry: number, s: number, L: [string, number, number, number, number, Partial<Prop>][]) => { for (const [m, u, v, a, d, e] of L) { const c = Math.cos(ry), n = Math.sin(ry), px = x + (u * c + v * n) * s, pz = z + (v * c - u * n) * s; if (pathMask(px, pz) > 0.35 || pz > bank(px) - 3 || Math.hypot(px, pz) < 14 + d || near(px, pz, d) || clear.some(([a, b]) => Math.hypot(a - px, b - pz) < d + 1.1)) continue; add(m, px, pz, ry + a, 1, e); } };
  const T = { r: 0.6, low: true }, C = { box: [0.5, 1], low: true } as Partial<Prop>, N = { box: [1.62, 0.12], low: true } as Partial<Prop>, K = { r: 0.32 }, W = { box: [1.5, 0.2], low: true } as Partial<Prop>, F = { box: [1.1, 0.4], low: true } as Partial<Prop>, B = { r: 0.8, low: true };
  [...HUTS, ...HOUSES.map((h) => ({ ...h, ry: 0, s: 1.08 }))].forEach((h, i) => { const k = i % 2 ? 1 : -1; yard(h.x, h.z, h.ry, h.s, [['tulsi', 2.7 * k, 4.9, 0, 0.7, T], ['cot', -3.3 * k, 4.6, 0.5 * k, 1, C], ['line' + (i % 2), 5.4 * k, -0.6, 1.57, 1.5, N], ['line' + ((i + 1) % 2), -5.6 * k, 0.8, 1.35, 1.5, N], ['kela', -4.1 * k, -2.9, i, 0.6, K], ['kela', 4.3 * k, -3.4, i + 2, 0.6, K], ['mitti', -3.1, -4.7, 0, 1.4, W], ['mitti', 0, -4.7, 0, 1.4, W], ['mitti', 3.1, -4.7, 0, 1.4, W], ['tokri', 4.1 * k, 2.6, i, 0.8, B], ['phool', -4.9 * k, 3.4, 1.2 * k, 1.1, F], ['phool', 4.6 * k, 4.4, -0.5 * k, 1.1, F]]); });
  yard(26, 16, -0.6, 1, [['deep', 5.2, 3.2, 0, 1, { r: 0.9 }], ['phool', -4.6, 2, 1.57, 1.1, F], ['phool', -4.6, -0.6, 1.57, 1.1, F], ['phool', 4.4, -1.6, 1.57, 1.1, F]]); yard(-19, 13, 0, 1, [['tokri', 3.4, 2.6, 0, 0.8, B], ['cot', -4.2, 1.6, 0.4, 1, C]]);
  for (const z of [-19.4, -34.2, -45]) { const x = roadX(z); add('gate', x, z, 0, 1.08); for (const s of [-1, 1]) if (!near(x + s * 4.43, z, 0.1)) add('', x + s * 4.43, z, 0, 1, { r: 0.14 }); }
}
export const PROPS = P;
/** Where raiders enter the land in the story. */
export const RAID_FROM: [number, number][] = [[73, 4], [1.5, -73], [69, -39], [-66, -45], [68, 27]];
export const LIFTED: string[] = ['house', 'smithy'];

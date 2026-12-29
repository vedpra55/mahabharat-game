import { makeNav, type Nav } from './nav';
import { Rng, clamp, smooth } from './rng';
import type { Prop } from './world';
import { ranga } from './rangmap';
import { dwar, yuddh } from './yuddhmap';
import { ghat6, sabha } from './vivahmap';
/** Viratnagar for Chapter 3, and the two maps of Chapter 2: the forest where Aruna left his signs, and the raiders' camp. Same rule as the village: the simulation collides with this list and the renderer draws it. */
export type ZoneId = 'van' | 'dera' | 'nagar' | 'ranga' | 'dwar' | 'yuddh' | /** Part 2 */ 'sabha' | 'ghat'; type P2 = [number, number];
export interface Zone { id: ZoneId; props: Prop[]; nav: Nav; /** height of the ground */ h: (x: number, z: number) => number; /** 1 on bare earth */ mask: (x: number, z: number) => number; /** tall grass to hide in: middle and radius */ reeds: [number, number, number][]; lamps: P2[]; /** camp fires on the ground */ hearths: P2[]; /** horses tied up: x, z and which way they look */ horses: [number, number, number][]; /** men asleep by the tents */ asleep: [number, number, number][]; flags: P2[]; /** the part people can walk in, drawn with a little margin */ box: [number, number, number, number] }
const seg = (x: number, z: number, a: P2, b: P2) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const near = (x: number, z: number, L: readonly P2[]) => { let d = 1e9; for (let i = 1; i < L.length; i++) d = Math.min(d, seg(x, z, L[i - 1], L[i])); return d; };
const TREES = ['mango0', 'mango1', 'neem', 'neem', 'mango1', 'palash', 'mango0', 'neem'], LOW = ['bush0', 'bush1', 'bush0', 'rock0', 'rock1', 'bush1', 'rock2'];
// ---------- the forest ----------
/** Where the hero starts, the five signs in order, and the clearing where Vanya is hunted. */
export const VAN = { start: [2, 58] as P2, signs: [[-7, 39], [15, 25], [-9, 9], [-33, -5], [-9, -19]] as P2[], glade: [12, -44] as P2, R: 13.5, /** the way the last raider runs */ flee: [[21, -40], [23, -53], [9, -60], [-10, -56], [-25, -64], [-42, -66]] as P2[] };
function van(): Zone {
  const r = new Rng(77), P: Prop[] = [], add = (m: string, x: number, z: number, ry = 0, s = 1, e: Partial<Prop> = {}) => P.push({ m, x, z, ry, s, ...e }), way = [VAN.start, ...VAN.signs, VAN.glade]; const [gx, gz] = VAN.glade;
  const keep = (x: number, z: number) => Math.min(near(x, z, way) - 1.5, near(x, z, VAN.flee) - 2.2, Math.hypot(x - gx, z - gz) - VAN.R, Math.hypot(x - 2, z - 58) - 5, ...VAN.signs.map(([a, b]) => Math.hypot(x - a, z - b) - 3.2));
  // two old banyans to steer by, and trunks across the way
  add('banyan', -22, 24, 0.4, 0.9, { r: 1.2 }); add('banyan', 30, 2, 2, 0.95, { r: 1.25 }); for (const [x, z, ry] of [[4, 47, 0.3], [6, 14, 1.2], [-22, 4, 0.7], [-20, -14, -0.4], [20, 34, 0.9], [2, -31, 0.2]] as const) add('log', x, z, ry, 1, { box: [2.1, 0.28], low: true });
  const free = (x: number, z: number, d: number) => P.every((q) => Math.hypot(q.x - x, q.z - z) > (q.m === 'banyan' ? 8 : q.m === 'log' ? 3 : d));
  for (let x = -73; x < 74; x += 4.9) for (let z = -73; z < 74; z += 4.9) { const a = x + r.range(-1.9, 1.9), b = z + r.range(-1.9, 1.9), k = keep(a, b); if (k < 0.7 || r.next() < 0.12 || !free(a, b, 3.6) || /* a crown here would hang between the camera and the path */ keep(a, b - 5) < 1.2) continue; add(r.pick(TREES), a, b, r.range(0, 6.28), r.range(0.85, 1.3), { r: 0.42 }); }
  for (let i = 0; i < 440; i++) { const a = r.range(-70, 70), b = r.range(-70, 70); if (keep(a, b) < -0.3 || !free(a, b, 1.9)) continue; const m = r.pick(LOW), s = r.range(0.6, 1.05), rock = m.startsWith('rock'); add(m, a, b, r.range(0, 6.28), s, rock ? { r: 0.8 * s, low: true } : { r: 0.35 * s, low: true }); }
  const h = (x: number, z: number) => { const o = Math.max(Math.abs(x), Math.abs(z)); return (0.42 * Math.sin(x * 0.12 + 1) * Math.cos(z * 0.1) + 0.22 * Math.sin(x * 0.29 + z * 0.21)) * smooth(8, 18, Math.hypot(x - gx, z - gz)) + 7 * smooth(66, 96, o); };
  const mask = (x: number, z: number) => clamp(1 - smooth(1.1, 3.4, near(x, z, way) + 0.9 * Math.sin(x * 0.7) * Math.cos(z * 0.6)), 0, 1) * 0.85;
  return { id: 'van', props: P, nav: makeNav(P), h, mask, reeds: [], lamps: [], hearths: [], horses: [], asleep: [], flags: [], box: [-74, 74, -74, 74] };
}
// ---------- the camp ----------
/** Three yards, one behind the other, then the field with the cages. Walls run east to west with gaps to walk through. */
export const DERA = {
  start: [22, 53] as P2, /** where the hero starts again in each yard */ marks: [[22, 50, 3.1], [-14.5, 15.6, 3.1], [16.5, -10.6, 3.1]] as [number, number, number][], walls: [44, 18, -8, -34, -66], side: 35,
  tent: [-8, -27.5] as P2, clothes: [27.5, 8.2] as P2, fire: [0, 5] as P2, cages: [[-20, -50, 0.35], [0, -57, 0], [20, -50, -0.35]] as [number, number, number][], bell: [8, -38.6] as P2, gate: [0, -66] as P2, burn: [[-28, -41], [28, -41], [-29, -60], [29, -60]] as P2[],
};
export const CAGE = { w: 1.9, d: 1.4 };
/** Ways through each wall, from west to east: a wall is built up to one gap and goes on after it. */ export const GAPS: Record<number, P2[]> = { 44: [[19.5, 25]], 18: [[-17, -12], [29, 33]], [-8]: [[-33, -29.5], [14, 19]], [-34]: [[-3, 3]], [-66]: [[-4.5, 4.5]] };
function dera(): Zone {
  const r = new Rng(31), P: Prop[] = [], add = (m: string, x: number, z: number, ry = 0, s = 1, e: Partial<Prop> = {}) => P.push({ m, x, z, ry, s, ...e }), S = DERA.side;
  const row = (a: P2, b: P2) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 3)), k = L / n / 3, ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; add('stakes', a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, ry, 1, { box: [1.5 * k + 0.05, 0.2] }); } };
  for (const z of DERA.walls) { let x = -S; for (const [a, b] of GAPS[z]) { row([x, z], [a, z]); x = b; } if (S - x > 1) row([x, z], [S, z]); } for (const s of [-S, S]) { row([s, 44], [s, -66]); row([s, 44], [s * 2.14, 44]); /* the front wall runs on into the trees, so nobody walks round the camp */ }
  const tent = (x: number, z: number, ry: number, s = 1) => add('tent', x, z, ry, s, { box: [1.5 * s, 1.7 * s] }), pile = (m: string, x: number, z: number, q: number, s = 1, ry = 0) => add(m, x, z, ry, s, { r: q * s, low: true });
  // yard 1: horses and carts
  for (const [x, z, a] of [[9, 38.5, 2.9], [-3, 23, 0.4], [26, 34, -1.9], [20, 21.6, 0.2]] as const) tent(x, z, a); pile('hay', -30, 40, 1.1); pile('hay', -30.5, 27, 1.1); pile('trough', -23, 38.6, 0.7); add('cart', 1, 34, 0.5, 1, { r: 1.7, low: true }); pile('goods', 14, 24, 0.9); pile('pots', -9, 38, 0.8); add('rack', -7.5, 20.4, 0, 1, { box: [1.1, 0.35], low: true });
  // yard 2: the big fire
  for (const [x, z, a] of [[-14, 9.4, 1.3], [-14.5, -1.6, 1.9], [13, 11, -1.4], [12.4, -2.6, -1.9], [-26, 1, 1.5], [2, 14.4, 2.9]] as const) tent(x, z, a); tent(27.5, 5, 0.1, 1.05); pile('goods', 22, 12, 0.9, 0.9); pile('pots', 6.5, 9.5, 0.7, 0.8); pile('hay', -32, 14, 1.1); pile('goods', -9, -5.6, 0.9);
  // yard 3: the leader's tents
  add('tent', DERA.tent[0], DERA.tent[1], 0, 1.35, { box: [2.0, 2.2] }); for (const [x, z, a] of [[20, -27, -0.9], [-22, -19, 1.2], [6.5, -30, 0.2], [2.5, -15.5, 1.8]] as const) tent(x, z, a); add('rack', 14.5, -31.6, 0, 1, { box: [1.1, 0.35], low: true }); pile('goods', -17, -31, 0.9); add('chariot', 28, -13, -2.2, 1, { r: 1.5, low: true });
  // the field with the cages
  for (const [x, z, a] of DERA.cages) add('', x, z, a, 1, { box: [CAGE.w, CAGE.d] }); for (const [x, z] of DERA.burn) tent(x, z, x < 0 ? 1.4 : -1.4); add('gong', DERA.bell[0], DERA.bell[1], 0.2, 1, { box: [0.9, 0.25] }); pile('hay', 13, -61.5, 1.1); pile('goods', -11, -62, 0.9); add('cart', -13, -40, -0.6, 1, { r: 1.6, low: true });
  // outside: dark trees all round
  for (let i = 0; i < 900; i++) { const x = r.range(-74, 74), z = r.range(-74, 74); if (Math.abs(x) < S + 3.5 && z > -69.5 && z < 47.5) continue; if (Math.abs(x) < 6 && z < -60) continue; if (Math.hypot(x - 22, z - 53) < 6 || seg(x, z, [22, 54], [22, 44]) < 3.5) continue; const big = r.next() < 0.6; if (P.some((q) => Math.hypot(q.x - x, q.z - z) < (big ? 4 : 2.2))) continue; add(r.pick(big ? TREES : LOW), x, z, r.range(0, 6.28), r.range(0.85, 1.25), { r: big ? 0.42 : 0.5, low: !big }); }
  const reeds: Zone['reeds'] = [[24, 40.5, 2.7], [15, 34, 2.7], [3.5, 29.4, 2.4], [-8.5, 32.6, 2.5], [-18.5, 24.4, 2.7], [22, 26.6, 2.6], [30.5, 21.4, 2.5], /* 2 */ [-9, 15.4, 2.1], [-21, 12.6, 2.4], [-29.5, 8, 2.5], [-21, -3.8, 2.4], [8, 15.6, 2.1], [19.6, 5, 2.5], [28, -2.6, 2.6], [8.2, -6, 2], [18, -4.6, 2.2], /* 3 */ [23.5, -11.4, 2.2], [24.5, -20.5, 2.7], [12.2, -21.2, 2.5], [-3, -12.6, 2.3], [-15.2, -23.6, 2.4], [-27.5, -26, 2.7], [-29, -13, 2.6], [12.4, -28, 2.2]];
  const lamps: P2[] = [[-10.5, 20], [8.5, 30.5], [-15.5, 34.5], /* 2 */ [-21, 4.6], [20.4, -0.6], [9.4, 1.5], /* 3 */ [-3.6, -22.6], [10, -13], [-20.6, -13.4], /* the cages */ [-10, -53.5], [10, -53.5], [-13.5, -45.5], [13.5, -45], [3.8, -36.5]]; for (const [x, z] of lamps) add('torch', x, z, 0, 1, { r: 0.25, low: true });
  const hearths: P2[] = [DERA.fire, [-9, -45]]; for (const [x, z] of hearths) add('campfire', x, z, 0, 1.15, { r: 0.9, low: true });
  const horses: Zone['horses'] = [[-28.6, 36.6, 2.2], [-27.4, 32.2, 1.5], [-28.4, 23.6, 1.2]]; for (const [x, z] of horses) add('', x, z, 0, 1, { r: 0.85, low: true }); const asleep: Zone['asleep'] = [[11.6, 36.4, 0], [-28.6, 3.6, 0], [22.6, -25.2, 0]]; for (const [x, z] of asleep) add('', x, z, 0, 1, { r: 0.8, low: true });
  const inside = (x: number, z: number) => Math.min(S - Math.abs(x), 44 - z, z + 66), h = (x: number, z: number) => (0.4 * Math.sin(x * 0.12 + 1) * Math.cos(z * 0.1) + 0.2 * Math.sin(x * 0.29 + z * 0.21)) * smooth(2, -10, inside(x, z)) + 7 * smooth(64, 96, Math.max(Math.abs(x), Math.abs(z)));
  const mask = (x: number, z: number) => { let g = smooth(-3, 1, inside(x, z)) * (0.72 + 0.28 * Math.sin(x * 0.31) * Math.sin(z * 0.27 + 1)); g = Math.max(g, 1 - smooth(2, 5, seg(x, z, [22, 56], [22, 44])), 1 - smooth(3, 7, seg(x, z, [0, -60], [0, -76]))); for (const [a, b, q] of reeds) g *= smooth(q * 0.6, q * 1.25, Math.hypot(x - a, z - b)); return g; };
  return { id: 'dera', props: P, nav: makeNav(P), h, mask, reeds, lamps, hearths, horses, asleep, flags: [[-18.5, 19], [-10.5, 19], [12.5, -7], [20.5, -7], [-4.5, -33], [4.5, -33], [-6, -65], [6, -65], [-11.6, -24.4], [-4.4, -24.4]], box: [-60, 60, -74, 64] };
}
// ---------- the city ----------
/** Viratnagar: the south gate, the market street, the square, the stables to the west, the elephant yard to the east, the palace to the north. */
export const NAGAR = {
  start: [0, 63] as P2, gate: [0, 50] as P2, guards: [[-2.6, 52.4], [2.6, 52.4]] as P2[], square: [0, -5] as P2, /** the stable yard: middle and half size */ stable: { x: -46, z: 2, w: 15, d: 15 }, /** its three doors */ doors: [[-31, 2], [-46, 17], [-46, -13]] as P2[], ring: [-44, 2] as P2, clerk: [-34.4, -1.6] as P2,
  range: { x: 38, z: 27, w: 15, d: 12.5 }, bettor: [27, 37] as P2, stand: [38, 36.6] as P2, kitchen: [-15.5, 30] as P2, palace: [0, -46] as P2, door: [9, -36.5] as P2, shop: [6, 23.5] as P2, king: [0, -39.4] as P2,
  /** the elephant yard */ yard: { x: 48, z: -18, w: 15, d: 16 }, mouth: [33, -16] as P2, posts: [[43, -10], [53, -14], [45, -27], [55, -26]] as P2[], cane: [[8.6, 7.4], [-11.5, -10], [12.5, -17.5]] as P2[],
};
/** The streets: half width, then the points they pass through. People walk here. */
export const STREETS: [number, P2[]][] = [[5.8, [[0, 74], [0, -8]]], [3.6, [[0, 2], [-32, 2]]], [4.6, [[4, -15], [34, -16]]], [3.2, [[0, 34], [25, 36.4]]], [3.2, [[0, 28], [-16, 30]]], [2.7, [[-16, 30], [-17.5, 3]]], [2.8, [[17, 36], [18, -14]]], [3, [[-10, -10], [-22, -24], [-10, -34]]], [6, [[0, -8], [0, -40]]]];
function nagar(): Zone {
  const r = new Rng(52), P: Prop[] = [], N = NAGAR, add = (m: string, x: number, z: number, ry = 0, s = 1, e: Partial<Prop> = {}) => P.push({ m, x, z, ry, s, ...e }), pile = (m: string, x: number, z: number, q: number, s = 1, ry = 0) => add(m, x, z, ry, s, { r: q * s, low: true });
  const yard = (q: { x: number; z: number; w: number; d: number }, x: number, z: number) => Math.max(Math.abs(x - q.x) - q.w, Math.abs(z - q.z) - q.d), open = (x: number, z: number) => Math.min(...STREETS.map(([w, L]) => near(x, z, L) - w), Math.hypot(x, z + 5) - 15, yard({ x: 0, z: -36, w: 19, d: 7 }, x, z), yard(N.stable, x, z), yard(N.range, x, z), yard(N.yard, x, z));
  // walls: a row of pieces between two points
  const row = (m: string, a: P2, b: P2, len: number, thick: number) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) return; const n = Math.max(1, Math.round(L / len)), k = L / n / len, ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; add(m, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, ry, 1, { box: [(len / 2) * k + 0.05, thick] }); } };
  for (const s of [-1, 1]) { row('kot', [s * 3.6, 50], [s * 66, 50], 6, 0.9); row('kot', [s * 66, 50], [s * 66, -60], 6, 0.9); } row('kot', [-66, -60], [66, -60], 6, 0.9); add('dwar', 0, 50, 0, 1); for (const s of [-1, 1]) add('', s * 4.6, 50, 0, 1, { box: [1.3, 1.5] });
  const fence = (q: { x: number; z: number; w: number; d: number }, gaps: [('n' | 's' | 'e' | 'w'), number, number][]) => { const { x, z, w, d } = q; for (const k of ['n', 's', 'e', 'w'] as const) { const g = gaps.filter((o) => o[0] === k).sort((a, b) => a[1] - b[1]), hor = k === 'n' || k === 's', lo = hor ? x - w : z - d, hi = hor ? x + w : z + d, at = k === 'n' ? z - d : k === 's' ? z + d : k === 'e' ? x + w : x - w; let p = lo; const put = (a: number, b: number) => (hor ? row('bhit', [a, at], [b, at], 3, 0.22) : row('bhit', [at, a], [at, b], 3, 0.22)); for (const [, a, b] of g) { put(p, a); p = b; } put(p, hi); } };
  fence(N.stable, [['e', -0.8, 4.8], ['s', -48.6, -43.4], ['n', -48.6, -43.4]]); fence(N.range, [['w', 33.4, 39]]); fence(N.yard, [['w', -20.5, -11.5]]);
  // the stables: stalls for horses along the west wall
  add('ashva', -57.4, 2, 0, 1, { box: [2.2, 8.4] }); pile('hay', -53.4, -9.6, 1.2); pile('hay', -53, 13.6, 1.2); pile('hay', -36, 13.2, 1.2); pile('trough', -37.4, -9.6, 0.8); pile('goods', -33.6, 9.8, 0.9);
  // the range, the kitchen, the elephant yard
  add('rack', 25.6, 26, 1.57, 1, { box: [1.1, 0.35], low: true }); for (const x of [30, 46]) pile('hay', x, 16.6, 1.1); for (const z of [28.4, 24.4, 20.6]) for (const x of [31.1, 45]) add('frame', x, z); add('stallpot', -17.6, 25.6, 0.3, 1, { box: [1.5, 0.9] }); add('hearth', -19.4, 31, 0, 1, { r: 0.8, low: true }); pile('pots', -12.4, 33.4, 0.8); pile('goods', -18.6, 34, 0.9); for (const [x, z] of N.posts) add('khamb', x, z, 0, 1, { r: 0.75 }); pile('hay', 60, -5, 1.1); pile('trough', 59.4, -31, 0.8);
  // the palace, with the king's seat in front of it
  add('mahal', 0, -52.6, 0, 1, { box: [17.5, 5.6] }); add('stand', 0, -41.6, 0, 1, { box: [4.2, 2.4] }); for (const s of [-1, 1]) { add('dwaja', s * 7.2, -38, 0, 1, { r: 0.4 }); add('dwaja', s * 13.6, -30.4, 0, 1, { r: 0.4 }); }
  // market stalls on both sides of the street
  const K = ['stallfruit', 'stallgrain', 'stallcloth', 'stallpot']; let n = 0; for (let z = 44; z > 9; z -= 5) for (const s of [-1, 1]) { if ((s > 0 && Math.abs(z - 34) < 4.6) || (s < 0 && Math.abs(z - 28.5) < 4.6)) continue; const shop = s > 0 && z === 24; add(shop ? 'stallcloth' : K[n++ % 4], s * 6.5, z, -s * 1.5708, 1, { box: [1.45, 0.8] }); }
  for (const [x, z, a] of [[10.6, 7.6, -2.4], [-13.2, -11.4, 1], [13.6, -19.6, -1.2], [-9.8, 6.4, 2.4], [12.4, -2.6, -1.57]] as const) add(x === -9.8 || x === 12.4 ? K[(n++) % 4] : 'ganna', x, z, a, 1, { box: [1.4, 0.8] }); add('pond', 0, -5, 0, 1.25, { r: 1.7, low: true }); for (const [x, z] of [[-9, -17], [-12.4, 0.6]] as const) add('neem', x, z, x, 0.8, { r: 0.4 });
  // houses fill whatever is left
  const H = 4; let k = 0; for (let z = 45.4; z > -58; z -= 7.9) for (let x = -61.6; x < 62; x += 8.05) { let ok = true; for (const a of [-1, -0.5, 0, 0.5, 1]) for (const b of [-1, -0.5, 0, 0.5, 1]) if (open(x + a * H, z + b * H) < 0.15) ok = false; if (!ok || Math.abs(x) < 20 && z < -42 || Math.abs(x - 38) < 15 && z > 38) continue; const m = `ghar${k++ % 3}`; add(m, x, z, r.next() < 0.5 ? 0 : Math.PI, 1, { box: [H, H - 0.05] }); }
  // whatever fits in the corners that are still open
  for (let i = 0; i < 260; i++) { const x = r.range(-64, 64), z = r.range(-58, 48), o = open(x, z); if (o < 0.9 || o > 6) continue; if (P.some((q) => (q.r || q.box) && Math.abs(q.x - x) < (q.box ? Math.max(...q.box) : q.r!) + 1 && Math.abs(q.z - z) < (q.box ? Math.max(...q.box) : q.r!) + 1)) continue; const m = r.pick(['pots', 'goods', 'bush0', 'hay', 'pots', 'neem']); add(m, x, z, r.range(0, 6.28), m === 'neem' ? 0.75 : 0.9, { r: m === 'neem' ? 0.45 : 0.85, low: m !== 'neem' }); }
  // outside the gate: trees
  for (let i = 0; i < 420; i++) { const x = r.range(-74, 74), z = r.range(-74, 74); if (Math.abs(x) < 69 && z > -63 && z < 53) continue; if (Math.abs(x) < 8.5) continue; const big = r.next() < 0.6; if (P.some((q) => Math.hypot(q.x - x, q.z - z) < (big ? 4 : 2.2))) continue; if (z > 53 && Math.abs(x) < 12 && big) continue; add(r.pick(big ? TREES : LOW), x, z, r.range(0, 6.28), r.range(0.85, 1.25), { r: big ? 0.42 : 0.5, low: !big }); }
  const lamps: P2[] = [[-5, 41.4], [5, 36.8], [-5, 21.4], [5, 26.8], [5, 16.4], [-5, 11.4], [-9.6, 5.6], [10, -0.6], [-8, -14.6], [9, -21], [-5.6, -34], [5.6, -34], [-22, -0.6], [-31.4, 6.4], [-49.6, 2], [24, -11.4]]; for (const [x, z] of lamps) add('torch', x, z, 0, 1, { r: 0.22, low: true });
  // flower gates over the street, holy plants, washing and baskets where the corners are free
  for (const [x, z, ry, s] of [[0, 46.2, 0, 1.12], [0, 31.4, 0, 1.12], [0, 14, 0, 1.12], [-20, 2, 1.5708, 0.8], [21.5, -15.4, 1.5708, 1.05]] as const) { add('gate', x, z, ry, s); for (const q of [-1, 1]) { const a = x + Math.cos(ry) * 4.1 * s * q, b = z - Math.sin(ry) * 4.1 * s * q; if (!P.some((o) => o.box && Math.abs(o.x - a) < o.box[0] + 0.1 && Math.abs(o.z - b) < o.box[1] + 0.1)) add('', a, b, 0, 1, { r: 0.14 }); } }
  for (let i = 0; i < 420; i++) { const x = r.range(-62, 62), z = r.range(-40, 47), o = open(x, z); if (o < 0.5 || o > 3) continue; const m = r.pick(['tulsi', 'kela', 'tokri', 'cot', 'phool', 'kela']), d = m === 'kela' ? 0.35 : m === 'cot' ? 1 : 0.8; if (P.some((q) => (q.r || q.box) && Math.abs(q.x - x) < (q.box ? q.box[0] : q.r!) + d && Math.abs(q.z - z) < (q.box ? q.box[1] : q.r!) + d)) continue; add(m, x, z, r.range(0, 6.28), 1, { r: d, low: m !== 'kela' }); }
  const h = (x: number, z: number) => 6 * smooth(70, 96, Math.max(Math.abs(x), Math.abs(z))) + (0.3 * Math.sin(x * 0.12) * Math.cos(z * 0.13)) * smooth(52, 60, z);
  const mask = (x: number, z: number) => (z > 52 || z < -62 || Math.abs(x) > 68 ? 1 - smooth(3, 6, Math.abs(x) + Math.sin(z)) : 0.86 + 0.14 * Math.sin(x * 0.6) * Math.sin(z * 0.5));
  return { id: 'nagar', props: P, nav: makeNav(P), h, mask, reeds: [], lamps, hearths: [], horses: [[-54.4, -3.6, 1.5], [-54.4, 0.2, 1.6], [-54.4, 7.6, 1.5]], asleep: [], flags: [[-4.6, 54.4], [4.6, 54.4], [-14.6, 4], [14.8, -4.6], [-5, -26], [5, -26], [31.6, -21.6], [31.6, -10.4], [-30, -2.4], [-30, 6.4]], box: [-74, 74, -74, 74] };
}
const made: Partial<Record<ZoneId, Zone>> = {}; export const zone = (id: ZoneId): Zone => (made[id] ??= id === 'van' ? van() : id === 'dera' ? dera() : id === 'ranga' ? ranga() : id === 'dwar' ? dwar() : id === 'yuddh' ? yuddh() : id === 'sabha' ? sabha() : id === 'ghat' ? ghat6() : nagar());

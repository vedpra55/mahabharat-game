import { Rng, clamp, smooth, wrap } from './rng';
import { DT, type Input } from './sim';
/** The roads: the race, the chase and the cart of Chapter 1, the ride and the hill of Chapter 2, the thief's roofs and the king's race of Chapter 3. A place on a road is d metres along it and u metres to its right. On the map, d runs north. */
export type RoadId = 'race' | 'chase' | 'cart' | 'ride' | 'hill' | 'thief' | 'derby' | 'rath' | 'yuddh';
export interface Low { k: 'log' | 'fence' | 'beam' | 'branch' | /** washing on a line: slide under it */ 'cloth' | 'jars' | /** a pole that tips over, like a beam without fire */ 'pole'; d: number; u: number; w: number; h: number; /** a beam's fall: -1 waiting, 0 to 1.05 falling, then lying */ t: number; hit: boolean }
export interface Post { m: string; d: number; u: number; r: number; ry: number; s: number }
export interface Foe { d: number; u: number; st: 'wait' | 'wind' | 'strike' | 'rest'; t: number; face: number }
export interface Decor { m: string; x: number; z: number; ry: number; s: number; y?: number }
/** Someone or something that crosses the road when you come near. Different every time. */
export interface Mover { k: 'cow' | 'cart' | 'child' | 'man'; d: number; u: number; to: number; v: number; r: number; /** how near you are when it sets off */ trig: number; st: 'wait' | 'go' | 'gone'; hit: boolean; vu: number }
/** Two flags to ride between. */ export interface Flag { d: number; u: number; w: number; st: 'wait' | 'ok' | 'miss' }
export interface Course { /** flat roofs to run over; between two of them is a gap */ roofs: [number, number][]; movers: Mover[]; flags: Flag[]; /** water to jump over */ pools: [number, number][]; /** mud: middle, side, size */ mud: [number, number, number][]; id: RoadId; len: number; half: number; ox: number; X: (d: number) => number; h: (x: number, z: number) => number; /** the bare ground, without roofs */ base: (x: number, z: number) => number; low: Low[]; posts: Post[]; foes: Foe[]; decor: Decor[]; fires: [number, number, number, number][]; /** path mask for the painted ground */ mask: (x: number, z: number) => number; ravine: [number, number] | null; stream: [number, number] | null }
const low = (k: Low['k'], d: number, u: number, w: number): Low => ({ k, d, u, w, h: k === 'fence' ? 0.72 : 0.55, t: k === 'beam' ? -1 : 9, hit: false }), post = (m: string, d: number, u: number, r: number, s = 1, ry = d): Post => ({ m, d, u, r, ry, s }), foe = (d: number, u: number): Foe => ({ d, u, st: 'wait', t: 0, face: 0 });
const TREES = ['mango0', 'mango1', 'neem', 'palash', 'palm0', 'palm1', 'neem', 'mango0'], SMALL = ['bush0', 'bush1', 'rock0', 'rock1', 'rock2', 'bush0'];
/** Slope of the cart road: easy, then the stony hill down to the stream, then flat. */
const fall = (d: number) => -13 * smooth(150, 325, d), camber = (d: number) => 0.085 * (smooth(185, 205, d) * (1 - smooth(222, 240, d)) - smooth(255, 272, d) * (1 - smooth(290, 308, d)));
export const STREAM: [number, number] = [340, 362], CART_LEN = 660, RACE_LEN = 225, CHASE_LEN = 330, RIDE_LEN = 1240, FORD: [number, number] = [566, 592], GAP: [number, number] = [1196, 1203.6], HILL_LEN = 48;
/** One round of the king's race, and how many. */ export const LAP = 430, LAPS = 3, THIEF_LEN = 428, ROOF = 4.4; /** the night road of Chapter 4, and the river it crosses */ export const RATH_LEN = 2700, RATH_FORD: [number, number] = [690, 712];
export function makeCourse(id: RoadId, seed = 0): Course {
  const n = { race: 1, chase: 2, cart: 3, ride: 4, hill: 5, thief: 6, derby: 7, rath: 8, yuddh: 9 }[id], ox = n * 500, len = { race: RACE_LEN, chase: CHASE_LEN, cart: CART_LEN, ride: RIDE_LEN, hill: HILL_LEN, thief: THIEF_LEN, derby: LAP * LAPS + 40, rath: RATH_LEN, yuddh: WAR_LEN }[id], half = { race: 8.5, chase: 7, cart: 5.5, ride: 6, hill: 4.5, thief: 5.6, derby: 8, rath: 7, yuddh: 10 }[id];
  const X = id === 'race' ? (d: number) => ox + 9 * Math.sin(d / 38) + 3 * Math.sin(d / 17) : id === 'chase' ? (d: number) => ox + 8 * Math.sin(d / 44) * smooth(0, 30, d) : id === 'ride' ? (d: number) => ox + (15 * Math.sin(d / 61) + 7 * Math.sin(d / 29 + 1)) * smooth(0, 60, d) * (1 - smooth(1130, 1185, d)) : id === 'hill' ? (d: number) => ox + 5 * Math.sin(d / 16) * (1 - smooth(30, 46, d)) : id === 'thief' ? (d: number) => ox + 5 * Math.sin(d / 50) * smooth(0, 40, d) : id === 'rath' ? (d: number) => ox + (17 * Math.sin(d / 74) + 6 * Math.sin(d / 33 + 1)) * smooth(0, 70, d) : id === 'yuddh' ? (d: number) => ox + 7 * Math.sin(d / 120) * smooth(0, 90, d) : id === 'derby' ? (d: number) => ox + 12 * Math.sin((d * 4 * Math.PI) / LAP) + 2.4 * Math.sin((d * 10 * Math.PI) / LAP + 1) : (d: number) => ox + (20 * Math.sin(d / 52) + 9 * Math.sin(d / 23 + 1)) * smooth(0, 50, d) * (1 - 0.75 * smooth(420, 470, d) * (1 - smooth(600, 640, d)));
  const ravine: Course['ravine'] = id === 'chase' ? [len + 3, len + 29] : id === 'ride' ? GAP : null, stream = id === 'cart' ? STREAM : id === 'ride' ? FORD : id === 'rath' ? RATH_FORD : id === 'thief' ? ([THIEF_LEN + 9, THIEF_LEN + 40] as [number, number]) : null; const roofs: [number, number][] = [], pools: [number, number][] = id === 'derby' ? Array.from({ length: LAPS }, (_, i) => [i * LAP + 200, i * LAP + 203.4] as [number, number]) : [];
  const mask = (x: number, z: number) => { const d = -z, u = Math.abs(x - X(d)); return Math.max(0, 1 - smooth(half * 0.55, half * 0.95, u + 0.6 * Math.sin(d * 0.7) + 0.5 * Math.sin(x * 1.3)) - (id === 'hill' ? 2 * smooth(len - 1, len + 5, d) : 0)); };
  const h = (x: number, z: number) => { const d = -z, u = x - X(d), o = Math.abs(u) - half, wild = smooth(0, 7, o); let y = (0.5 * Math.sin(x * 0.17 + 1) * Math.cos(z * 0.13) + 0.3 * Math.sin(x * 0.37 + z * 0.21)) * wild + (id === 'yuddh' ? 4.5 * smooth(26, 52, o) : 6.5 * smooth(9, 40, o)) + 0.05 * Math.sin(d * 0.9 + u);
    if (id === 'cart') { y += fall(d) - camber(d) * clamp(u, -half - 2, half + 2); y -= 1.0 * smooth(STREAM[0] - 6, STREAM[0] + 2, d) * (1 - smooth(STREAM[1] - 2, STREAM[1] + 6, d)); y -= 6.4 * smooth(9, 40, o) * smooth(STREAM[0] - 14, STREAM[0], d) * (1 - smooth(STREAM[1], STREAM[1] + 14, d)); }
    if (id === 'ride') y += 1.6 * Math.sin(d / 47) - 0.9 * smooth(FORD[0] - 6, FORD[0] + 2, d) * (1 - smooth(FORD[1] - 2, FORD[1] + 6, d)) - 6 * smooth(9, 40, o) * smooth(FORD[0] - 14, FORD[0], d) * (1 - smooth(FORD[1], FORD[1] + 14, d));
    if (id === 'rath') y += 1.4 * Math.sin(d / 58) * smooth(0, 60, d) - 0.9 * smooth(RATH_FORD[0] - 6, RATH_FORD[0] + 2, d) * (1 - smooth(RATH_FORD[1] - 2, RATH_FORD[1] + 6, d)) - 6 * smooth(9, 40, o) * smooth(RATH_FORD[0] - 14, RATH_FORD[0], d) * (1 - smooth(RATH_FORD[1], RATH_FORD[1] + 14, d));
    if (id === 'hill') y = y * (1 - 0.7 * smooth(24, 44, d)) + 11 * smooth(2, 44, d) - 34 * smooth(len + 3, len + 26, d) - 5 * smooth(6, 40, o) * smooth(20, 44, d);
    if (id === 'thief') { y = y * (1 - 0.9 * smooth(24, 2, Math.abs(u))) + ROOF * (smooth(108, 121, d) * (1 - smooth(124, 126, d)) + smooth(332, 334, d) * (1 - smooth(337, 352, d))) * (1 - smooth(half + 1, half + 3, Math.abs(u))) - 1.6 * smooth(THIEF_LEN + 7, THIEF_LEN + 13, d); }
    if (id === 'derby') { y = y * smooth(half + 6, half + 22, Math.abs(u)); for (const [a, b] of pools) y -= 0.7 * smooth(a - 0.4, a + 0.5, d) * (1 - smooth(b - 0.5, b + 0.4, d)) * (1 - smooth(half + 1, half + 3, Math.abs(u))); }
    if (ravine) y -= 15 * smooth(ravine[0] - 1.5, ravine[0] + 1.5, d) * (1 - smooth(ravine[1] - 1.5, ravine[1] + 1.5, d)) + 6 * smooth(9, 40, o) * smooth(ravine[0] - 1.5, ravine[0] + 1.5, d) * (1 - smooth(ravine[1] - 1.5, ravine[1] + 1.5, d)); return y; };
  const top = (x: number, z: number) => { const d = -z, y = h(x, z); return roofs.length && d > 123.5 && d < 334.5 && Math.abs(x - X(d)) < half + 1.4 && roofs.some(([a, b]) => d >= a - 0.05 && d <= b + 0.05) ? ROOF : y; }; const c: Course = { id, len, half, ox, X, h: id === 'thief' ? top : h, base: h, low: [], posts: [], foes: [], decor: [], fires: [], mask, ravine, stream, roofs, pools, movers: [], flags: [], mud: [] }; const r = new Rng(40 + n + seed * 17), put = (m: string, d: number, u: number, s = 1, ry = 0, y?: number) => c.decor.push({ m, x: X(d) + u, z: -d, ry, s, y });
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
  if (id === 'ride') {
    const L = (k: Low['k'], ...q: [number, number, number][]) => { for (const [d, u, w] of q) c.low.push(k === 'branch' ? { ...low(k, d, u, w), h: 9 } : low(k, d, u, w)); };
    L('log', [70, 0, 6.6], [185, -2, 4.6], [262, 0, 6.6], [398, 2, 4.8], [455, 0, 6.6], [640, 0, 6.6], [742, -2, 4.8], [806, 0, 6.6], [930, 1.6, 5], [1012, 0, 6.6], [1092, 0, 6.6]); L('fence', [345, 0, 6.4], [700, 0, 6.4], [968, 0, 6.4]); L('branch', [128, -3, 3.2], [222, 3.2, 3.2], [304, -2.8, 3.4], [430, 3, 3.3], [508, -3, 3.3], [668, 3, 3.3], [772, 3.2, 3.2], [850, -2.8, 3.4], [892, 3, 3.3], [1050, -3, 3.3], [1130, 3, 3.3]); c.low.sort((a, b) => a.d - b.d);
    for (const [d, u, k] of [[100, 2.4, 1], [156, -1.4, 1.1], [286, 2.6, 1], [324, 1.6, 1], [372, -3, 1.1], [484, 2.4, 1], [536, 0.2, 1.1], [612, -2.6, 1], [722, 2.6, 1], [832, 2.8, 1], [872, -0.4, 1.1], [990, 3, 1], [1032, -2.4, 1], [1072, 2.2, 1.1], [1112, -2.8, 1]] as const) c.posts.push(post(`rock${d % 3}`, d, u, 0.75 * k, 0.8 * k));
  }
  if (id === 'thief') bazaar(c, r, put); if (id === 'derby') track(c, r, put); if (id === 'rath') night(c, r, put); if (id === 'yuddh') war(c, r, put);
  if (id === 'thief') return c;
  // trees and stones on both sides, thicker further out
  for (let d = -34; d < (id === 'hill' ? 34 : len + 60); d += id === 'derby' ? 3.4 : id === 'cart' ? 2.6 : id === 'ride' ? 2.1 : id === 'rath' ? 2.9 : id === 'yuddh' ? 4.2 : 2.3) for (const s of [-1, 1]) { const o = half + (id === 'ride' ? 2.2 : id === 'derby' ? 12 : id === 'yuddh' ? 26 : 3.5) + Math.pow(r.next(), 1.6) * 30, u = s * o, small = r.next() < 0.5, m = r.pick(small ? SMALL : TREES); if (ravine && d > ravine[0] - 3 && d < ravine[1] + 3) continue; if (stream && d > stream[0] - 5 && d < stream[1] + 5) continue; const x = X(d) + u, z = -d; if (c.decor.some((q) => Math.hypot(q.x - x, q.z - z) < (/hut|house|banyan|ghar|shrine/.test(q.m) ? 7 : small ? 1.4 : 3))) continue; if (d > len - 8 && Math.abs(u) < 20 && id !== 'chase' && id !== 'ride' && id !== 'derby' && id !== 'rath' && id !== 'yuddh') continue; c.decor.push({ m, x, z, ry: r.range(0, 6.28), s: r.range(0.8, 1.25) }); }
  return c;
}
type Put = (m: string, d: number, u: number, s?: number, ry?: number, y?: number) => void;
const mover = (r: Rng, k: Mover['k'], d: number, half: number, speed: number): Mover => { const s = r.next() < 0.5 ? -1 : 1, v = k === 'cow' ? r.range(1.5, 2.1) : k === 'cart' ? r.range(1.8, 2.4) : k === 'child' ? r.range(3.4, 4.4) : r.range(1.7, 2.4), from = s * (half + 2.2); return { k, d, u: from, to: -s * (half + 3), v, r: k === 'cart' ? 1.7 : k === 'cow' ? 1.05 : 0.5, trig: (Math.abs(from) / v) * speed * r.range(0.8, 1.2), st: 'wait', hit: false, vu: 0 }; };
/** Moves everyone who crosses the road. */
export function cross(c: Course, d: number) { for (const m of c.movers) { m.vu = 0; if (m.st === 'wait' && d > m.d - m.trig) m.st = 'go'; if (m.st !== 'go') continue; m.vu = Math.sign(m.to - m.u) * m.v; m.u += m.vu * DT; if (Math.abs(m.to - m.u) < 0.1) m.st = 'gone'; } }
/** The thief's way: the market street, up to the roofs, down to the river. What stands where is dealt out again every time. */
function bazaar(c: Course, r: Rng, put: Put) {
  const H = c.half, W = H + 0.6; let was = -1; const thing = (d: number, roof: boolean) => { let k = Math.floor(r.next() * (roof ? 5 : 7)); if (k === was) k = (k + 1) % (roof ? 5 : 7); was = k; const s = r.next() < 0.5 ? -1 : 1; if (k === 0) c.low.push(low('jars', d, 0, W)); else if (k === 1) c.low.push(low('cloth', d, 0, W)); else if (k === 2) c.low.push({ ...low('pole', d, s * 1.8, 3.6), t: -1 }); else if (k === 3) { c.low.push(low('cloth', d, s * H * 0.5, H * 0.5)); c.posts.push(post(roof ? 'goods' : 'pots', d, -s * H * 0.52, roof ? 1.2 : 1, roof ? 1 : 1.2)); } else if (k === 4) { c.low.push(low('jars', d, s * H * 0.5, H * 0.52)); c.posts.push(post('goods', d + 0.4, -s * H * 0.55, 1.2)); } else c.movers.push(mover(r, k === 5 ? (r.next() < 0.5 ? 'cow' : 'cart') : r.next() < 0.5 ? 'child' : 'man', d, H, RUN.fast)); };
  for (let d = 24; d < 104; d += r.range(11.5, 14)) thing(d, false); let a = 124; while (a < 312) { const b = Math.min(334, a + r.range(19, 26)); const e = 334 - b < 16 ? 334 : b; c.roofs.push([a, e]); if (e - a > 17) thing(a + (e - a) * r.range(0.46, 0.58), true); if (e === 334) break; a = e + r.range(2.5, 3.4); } for (let d = 362; d < THIEF_LEN - 12; d += r.range(12, 15)) thing(d, false);
  c.low.sort((x, y) => x.d - y.d); const kinds = ['stallfruit', 'stallcloth', 'stallgrain', 'stallpot'];
  for (let d = -26, i = 0; d < THIEF_LEN - 4; d += 8.4, i++) for (const s of [-1, 1]) { const roof = d > 104 && d < 350; put(`ghar${(i * 2 + (s > 0 ? 1 : 0)) % 3}`, d, s * (H + (roof ? 6.4 : 8)), 1, (s > 0 ? -1 : 1) * 1.5708); if (!roof && i % 2 === (s > 0 ? 0 : 1) && d > 4) put(kinds[(i + (s > 0 ? 2 : 0)) % 4], d + 2, s * (H + 2), 1, -s * 1.5708); if (i % 3 === 1 && !roof) put(`fans${(i >> 1) % 2}`, d - 2, s * (H + 2.4), 1, -s * 1.5708); if (i % 4 === 2 && d < 100) put('dwaja', d + 5, s * (H + 1), 0.8, 0); }
}
/** One round is always the same road. Fences, water and flags stay; what gets in the way does not. */
function track(c: Course, r: Rng, put: Put) {
  const H = c.half; for (let l = 0; l < LAPS; l++) {
    const o = l * LAP; for (const d of [64, 306]) c.low.push(low('fence', o + d, 0, H + 0.6)); for (const d of [100, 168, 266, 398]) c.flags.push({ d: o + d, u: r.range(-4, 4), w: 2.7, st: 'wait' });
    const bag = [0, 1, 2, 3, 4, 5, 6]; for (const d of l ? [28, 134, 236, 336, 366] : [134, 236, 352]) { const k = bag.splice(Math.floor(r.next() * bag.length), 1)[0], s = r.next() < 0.5 ? -1 : 1, D = o + d + r.range(-5, 5); if (k === 0) c.movers.push(mover(r, 'cart', D, H, 12.5)); else if (k === 1) for (let i = 0; i < 3; i++) c.movers.push({ ...mover(r, 'cow', D + i * 3.2, H, 12.5) }); else if (k === 2) for (let i = 0; i < 3; i++) c.movers.push(mover(r, 'child', D + i * 2.4, H, 12.5)); else if (k === 3) c.mud.push([D, s * 2.6, 4.2], [D + 8, -s * 3.4, 3.6]); else if (k === 4) c.low.push(low('jars', D, s * H * 0.42, H * 0.62)); else if (k === 5) c.posts.push(post('hay', D, s * 1.6, 1.4, 1.2), post('hay', D + 6, -s * 4.2, 1.4, 1.2)); else c.low.push(low('log', D, -s * H * 0.36, H * 0.68)); }
  }
  c.low.sort((a, b) => a.d - b.d); for (let d = -20, i = 0; d < c.len + 30; d += 6, i++) for (const s of [-1, 1]) { const t = Math.atan2(bend(c, d), -1); put('rail', d, s * (H + 1.3), 1, t); const q = ((d % LAP) + LAP) % LAP, crowd = q < 60 || q > 380 || (q > 150 && q < 250); if (crowd || i % 5 === 0) put(`fans${(i + (s > 0 ? 1 : 0)) % 2}`, d + 2, s * (H + 3.6), 1, -s * 1.5708); if (crowd && i % 2 === 0) put(`fans${(i >> 1) % 2}`, d - 1, s * (H + 5.6), 1.05, -s * 1.5708); if (i % 4 === 0) put('dwaja', d, s * (H + 2.2), 0.95, 0); }
  for (let l = 0; l <= LAPS; l++) put('toran', l * LAP, 0, 1, Math.atan2(bend(c, l * LAP), -1) + Math.PI); for (let l = 0; l < LAPS; l++) { put('stand', l * LAP + 14, -(H + 10), 1, 1.5708); for (const [d, s] of [[90, 1], [120, -1], [280, 1], [330, -1], [372, 1]] as const) put(`ghar${d % 3}`, l * LAP + d, s * (H + 14), 1, -s * 1.5708); }
}
/** The road to the east at night: fields, a small village, the river, the old forest. Stones, broken carts, mud, cows in fear, and trees that the storm throws down. */
function night(c: Course, r: Rng, put: Put) {
  const H = c.half; let was = -1; for (let d = 78; d < c.len - 90; d += r.range(27, 38)) { if (d > RATH_FORD[0] - 16 && d < RATH_FORD[1] + 12) continue; let k = Math.floor(r.next() * 6); if (k === was) k = (k + 1) % 6; was = k; const s = r.next() < 0.5 ? -1 : 1; if (k === 0) c.posts.push(post(`rock${Math.floor(d) % 3}`, d, s * r.range(1, 3.4), 0.9, 1)); else if (k === 1) c.posts.push(post('cart', d, s * 3.2, 1.7)); else if (k === 2) c.mud.push([d, s * 2.2, 3.4], [d + 7, -s * 2.8, 2.8]); else if (k === 3) c.low.push({ ...low('pole', d, s * 3.4, 3.4), t: -1 }); else if (k === 4) for (let i = 0; i < 3; i++) c.movers.push(mover(r, 'cow', d + i * 3.4, H, 15.4)); else c.posts.push(post('goods', d, s * 1.6, 1.1), post(`rock${Math.floor(d) % 3}`, d + 9, -s * 3.6, 0.9, 1)); }
  for (const [at, n] of [[210, 6], [1180, 7], [2060, 6]] as const) for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, d = at + i * 9; put(i % 3 === 2 ? 'ghar1' : 'hut', d, s * (H + 6 + (i % 3)), 1, -s * 1.5708); if (i % 2) put('pots', d + 4, s * (H + 2.4), 1, 0); c.fires.push([c.X(d + 3) + s * (H + 1.8), 1.7, -(d + 3), 0.7]); put('torch', d + 3, s * (H + 1.8), 1, 0); }
  for (let d = 40; d < c.len; d += 128) { const s = (d / 128) & 1 ? 1 : -1; put('shrine', d, s * (H + 4.4), 0.9, -s * 1.5708); put('dwaja', d + 2.6, s * (H + 2.6), 0.9, 0); put('torch', d - 2.4, s * (H + 1.6), 1, 0); c.fires.push([c.X(d - 2.4) + s * (H + 1.6), 1.7, -(d - 2.4), 0.8]); }
}
/** The open plain between the two armies: broken chariots, stones, spiked beams; flags and torn things on both sides. */
export const WAR_LEN = 1180, WALLS: [number, number][] = [[270, 1], [575, 2], [900, 3]];
function war(c: Course, r: Rng, put: Put) {
  const H = c.half, far = (d: number) => WALLS.every(([w]) => d < w - 46 || d > w + 14); let s = 1; for (let d = 92; d < WAR_LEN - 60; d += r.range(24, 33)) { if (!far(d)) continue; s = r.next() < 0.7 ? -s : s; const k = r.next(); if (k < 0.4) c.posts.push(post(`toota${r.next() < 0.5 ? 0 : 1}`, d, s * r.range(1.5, 6), 1.5, 1)); else if (k < 0.7) c.posts.push(post('killi', d, s * r.range(1, 5.5), 1.5, 1)); else c.posts.push(post(`rock${Math.floor(d) % 3}`, d, s * r.range(0.5, 5), 0.9, 1), post('goods', d + 11, -s * r.range(2, 6), 1.1)); }
  for (let d = 8; d < WAR_LEN + 60; d += 13) { const q = Math.floor(d / 13) % 2 ? 1 : -1; put(d < 250 ? 'dhvaj0' : r.next() < 0.5 && d < 700 ? 'dhvaj0' : 'dhvaj1', d, q * (H + r.range(2, 5)), 1, r.range(-0.4, 0.4)); put(`bikhra${Math.floor(r.next() * 4)}`, d + 4, r.range(-H, H), 1, r.range(0, 6.28)); put(`bikhra${Math.floor(r.next() * 4)}`, d + 7, -q * (H + r.range(0, 9)), 1, r.range(0, 6.28)); if (r.next() < 0.4) put(r.next() < 0.6 ? 'toota1' : 'toota0', d + 2, -q * (H + r.range(3, 14)), 1, r.range(0, 6.28)); if (r.next() < 0.3) put('killi', d + 9, q * (H + r.range(5, 12)), 1, r.range(-0.6, 0.6)); }
}
export const place = (c: Course, d: number, u: number) => ({ x: c.X(d) + u, z: -d }), bend = (c: Course, d: number) => (c.X(d + 1) - c.X(d - 1)) / 2;
// ---------- on foot ----------
export const RUN = { speed: 6.9, /** after the thief */ fast: 7.6, side: 6.4, jump: 5.5, grav: 15, /** a clean jump or slide: a little quicker for a moment */ flow: 0.9, flowT: 1.4 };
export type RoadEv = { k: 'jump' | 'land' | 'stumble' | 'thud' | 'swing' | 'bump' | 'ouch' | 'ram' | 'pushed' | 'down' | 'tip' | 'creak' | 'splash' | 'slide' | 'good' | 'miss' | 'flag' | 'pat' | 'bolt' | 'lap' | 'shove'; x: number; z: number } | { k: 'fall'; x: number; z: number; w: number };
export class Runner {
  d = 3; u = 0; vd = 0; vu = 0; y = 0; vy = 0; st: 'run' | 'stumble' | /** fell between two roofs, climbing up again */ 'drop' = 'run'; t = 0; buf = 0; private sbuf = 0; /** time since the last roof ended: a late jump still counts */ private edge = 0; flow = 0; clean = 0; face = Math.PI; falls = 0; slide = 0; events: RoadEv[] = []; done = false;
  constructor(public c: Course) {}
  get x() { return this.c.X(this.d) + this.u; } get z() { return -this.d; }
  private ev(k: Exclude<RoadEv['k'], 'fall'>) { this.events.push({ k, x: this.x, z: this.z }); }
  private trip() { this.falls++; this.st = 'stumble'; this.t = 0; this.flow = 0; this.vd = Math.min(this.vd, 3); this.vu *= 0.3; this.y = 0; this.vy = 0; this.ev('stumble'); }
  step(i: Input) {
    const c = this.c; if (c.roofs.length) { cross(c, this.d); this.slide = Math.max(0, this.slide - DT); if (i.go) this.sbuf = 0.25; else this.sbuf -= DT; if (this.sbuf > 0 && this.st === 'run' && this.y <= 0 && this.slide <= 0) { this.slide = 0.8; this.sbuf = 0; this.ev('slide'); } if (this.st === 'drop') { this.t += DT; this.y = this.t < 0.3 ? -this.t * 7 : Math.min(0, -2.1 + (this.t - 0.36) * 3.6); if (this.t > 0.95) { this.st = 'run'; this.y = 0; this.vd = 4; } return; } } const len = Math.hypot(i.mx, i.mz) || 1, f = len > 0.01 ? -i.mz / Math.max(1, len) : 0, l = len > 0.01 ? i.mx / Math.max(1, len) : 0, air = this.y > 0; this.t += DT;
    if (i.dodge) this.buf = 0.2; else this.buf -= DT; this.flow = Math.max(0, this.flow - DT); if (this.st === 'stumble' && this.t > 0.45) this.st = 'run';
    const held = this.st === 'stumble', top = (c.id === 'thief' ? RUN.fast : RUN.speed) + (this.flow > 0 ? RUN.flow : 0), td = held ? 3 : f > 0 ? top * f : 3 * f, tu = l * RUN.side * (held ? 0.5 : 1); this.vd += (td - this.vd) * (1 - Math.exp(-DT * (air ? 2.2 : 7))); this.vu += (tu - this.vu) * (1 - Math.exp(-DT * (air ? 5 : 13)));
    if (this.buf > 0 && !air && !held && this.slide < 0.35) { this.vy = RUN.jump; this.y = 0.001; this.buf = 0; this.ev('jump'); } if (this.y > 0) { this.vy -= RUN.grav * DT; this.y += this.vy * DT; if (this.y <= 0) { this.y = 0; this.vy = 0; this.ev('land'); } }
    const was = this.d; this.d = clamp(this.d + this.vd * DT, 0, c.len); this.u = clamp(this.u + this.vu * DT, -c.half - 0.6, c.half + 0.6);
    for (const p of c.posts) { const dd = this.d - p.d, du = this.u - p.u, m = p.r + 0.4, q = Math.hypot(dd, du); if (q < m && q > 1e-4) { this.d = p.d + (dd / q) * m; this.u = p.u + (du / q) * m; if (Math.abs(du) < 0.15) this.u += 0.03; } }
    if (c.roofs.length && this.d > 124 && this.d < 334 && this.y <= 0) { const n = c.roofs.find(([a]) => a > this.d), on = c.roofs.some(([a, b]) => this.d >= a && this.d <= b); this.edge = on ? 0 : this.edge + DT; if (!on && n && this.edge > 0.1) { this.st = 'drop'; this.t = 0; this.falls++; this.ev('ouch'); this.d = n[0] + 0.5; this.vd = this.vu = 0; this.y = -0.01; this.edge = 0; return; } }
    for (const m of c.movers) if (m.st === 'go' && !m.hit && Math.abs(m.d - this.d) < m.r + 0.35 && Math.abs(m.u - this.u) < m.r + 0.35 && this.y < (m.k === 'child' ? 0.8 : 1.3)) { m.hit = true; this.ev('bump'); this.trip(); }
    for (const o of c.low) {
      if (o.k === 'beam' || o.k === 'pole') { if (o.t < 0 && this.d > o.d - 11.5 && this.d < o.d) { o.t = 0; this.events.push({ k: 'fall', ...place(c, o.d, o.u), w: o.w }); } else if (o.t >= 0 && o.t < 1.05) { o.t += DT; if (o.t >= 1.05) { this.events.push({ k: 'thud', ...place(c, o.d, o.u) }); if (Math.abs(this.d - o.d) < 0.9 && Math.abs(this.u - o.u) < o.w * 0.62) { this.ev('ouch'); this.trip(); this.d = o.d + 0.5; o.hit = true; } } } if (o.t < 1.05) continue; }
      if (!o.hit && was < o.d && this.d >= o.d && Math.abs(this.u - o.u) < o.w) { if (o.k === 'cloth' ? this.slide <= 0 : this.y < o.h * 0.7) { o.hit = true; this.trip(); } else { this.flow = RUN.flowT; this.clean++; this.ev('good'); } }
    }
    for (const e of c.foes) { const du = this.u - e.u, dd = this.d - e.d; e.t += DT; if (Math.abs(dd) < 14) e.face = Math.atan2(du, -dd); if (e.st === 'wait') { if (dd > -7.5 && dd < 1) { e.st = 'wind'; e.t = 0; } } else if (e.st === 'wind') { e.u += clamp(du, -1, 1) * 2.1 * DT; if (e.t > 0.62) { e.st = 'strike'; e.t = 0; this.events.push({ k: 'swing', ...place(c, e.d, e.u) }); } } else if (e.st === 'strike') { if (e.t > 0.05 && e.t < 0.16 && Math.hypot(du, dd) < 1.95 && this.y < 0.95) { this.ev('ouch'); this.trip(); e.st = 'rest'; } if (e.t > 0.2) { e.st = 'rest'; e.t = 0; } } }
    const b = Math.atan(bend(c, this.d)), a = Math.hypot(this.vd, this.vu) > 0.4 ? Math.atan2(this.vu + this.vd * Math.tan(b), -this.vd) : this.face; this.face += wrap(a - this.face) * (1 - Math.exp(-DT * 12)); if (this.d >= c.len - 0.01) this.done = true;
  }
}
/** Someone the game moves along a road: Aruna in the race, or the black horse. */
export class Pacer {
  v = 0; y = 0; vy = 0; done = false; constructor(public c: Course, public d: number, public u: number, private jumps = true) {}
  get x() { return this.c.X(this.d) + this.u; } get z() { return -this.d; } get face() { const b = bend(this.c, this.d); return Math.atan2(b, -1); }
  step(want: number, end: number, line: number) { this.v += (want - this.v) * (1 - Math.exp(-DT * 4)); this.d = Math.min(end, this.d + this.v * DT); let tu = line; for (const p of this.c.posts) if (p.d > this.d - 1 && p.d < this.d + 11 && Math.abs(p.u - tu) < p.r + 1.3) tu = p.u + (p.u > 0 ? -1 : 1) * (p.r + 1.4); this.u += clamp(tu - this.u, -1, 1) * 3 * DT; const h = this.c.low.find((o) => o.k !== 'beam' && o.k !== 'cloth' && o.k !== 'pole' && Math.abs(o.u - this.u) < o.w + 0.3 && o.d - this.d > 0 && o.d - this.d < this.v * 0.34); const hole = this.c.roofs.some(([, b], k) => k < this.c.roofs.length - 1 && b - this.d > 0 && b - this.d < this.v * 0.14 + 0.2); if ((h || hole) && this.y <= 0 && this.jumps) { this.vy = 5.5; this.y = 0.001; } if (this.y > 0) { this.vy -= 15 * DT; this.y = Math.max(0, this.y + this.vy * DT); } if (this.d >= end) { this.done = true; this.v = 0; } }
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
// ---------- the ride ----------
/** A torch rider who catches up on one side. */
export interface Chaser { side: 1 | -1; d: number; u: number; hp: number; st: 'come' | 'along' | 'warn' | 'down' | 'gone'; t: number }
export const RIDE_MARKS = [8, 236, 470, 690, 912, 1100]; const SENT: [number, (1 | -1)[]][] = [[275, [-1]], [410, [1]], [610, [-1, 1]], [788, [1]], [940, [-1, 1]]];
// ---------- how a horse listens ----------
export interface Block { d: number; u: number; /** half the width to keep clear of */ w: number }
/** One hand on the reins. A tap moves the horse a little, a long press moves it far, and with free hands it finds its own way round trouble. */
export class Helm {
  private held = 0; private dir = 0;
  /** The new sideways speed. */
  turn(mx: number, vu: number, side: number, air: boolean, d: number, u: number, v: number, half: number, blocks: Block[]) {
    const s = Math.abs(mx) > 0.05 ? Math.sign(mx) : 0; this.held = s && s === this.dir ? this.held + DT : 0; this.dir = s; const wall = blocks.some((b) => b.d - d > -0.5 && b.d - d < v * 0.42 && Math.abs(b.u - u) < b.w - 0.2); if (s && !wall) return vu + (clamp(mx, -1, 1) * side * (0.55 + 0.45 * smooth(0.08, 0.4, this.held)) - vu) * (1 - Math.exp(-DT * (air ? 6 : 11)));
    let want = 0, near = 99; for (const b of blocks) { const dd = b.d - d; if (dd < -1 || dd > 6 + v * 1.1 || dd > near || Math.abs(b.u - u) > b.w) continue; near = dd; const L = b.u - b.w - 0.15, R = b.u + b.w + 0.15, to = L < -half + 0.6 ? R : R > half - 0.6 ? L : Math.abs(L - u) <= Math.abs(R - u) ? L : R; want = clamp((to - u) * 3, -5, 5); } return vu + (want - vu) * (1 - Math.exp(-DT * (want ? 7 : 14)));
  }
}
/** What must be jumped next in this lane: a log, a fence, water, a broken bridge. */
export function hurdle(c: Course, d: number, u: number, far: number): number | null { let m: number | null = null; for (const o of c.low) if (o.k !== 'branch' && !o.hit && o.d > d && o.d < d + far && Math.abs(o.u - u) < o.w + 0.2) { m = o.d; break; } for (const [a] of [...c.pools, ...(c.id === 'ride' && c.ravine ? [c.ravine] : [])]) if (a > d && a < d + far && (m === null || a < m)) m = a; return m; }
/** The horse sees what is in the way and jumps by itself. A press of the key in time, even early, makes it a great jump. */
export class Leap {
  private asked = 0;
  /** 1: jump now. 2: a great jump, now. */
  ask(press: boolean, t: number, /** a wide gap: wait for the very edge */ wide = false): 0 | 1 | 2 { if (press) { if (t > 1.3) return 1; this.asked = 1.3; } else this.asked = Math.max(0, this.asked - DT); if (t > 1.3) return 0; if (this.asked > 0 && t < (wide ? 0.13 : 0.42)) { this.asked = 0; return 2; } return t < (wide ? 0.1 : 0.2) ? 1 : 0; }
}
/** Speeds in metres a second. */
export const HORSE = { run: 12.9, slow: 6.6, pack: 11.4, side: 7.6, jump: 6.4, grav: 14, /** a great jump: more speed for a while */ boost: 2.2, boostT: 1.2 };
/** The hero on a horse that gallops by itself, and a pack of torch riders that never stops coming. */
export class Ride {
  d: number; u = 0; v = 8; vu = 0; y = 0; vy = 0; fast = 0; private helm = new Helm(); private leap = new Leap(); st: 'ride' | 'fall' | 'caught' | 'there' = 'ride'; t = 0; mark: number; pack: number; riders: Chaser[] = []; sent = 0; events: RoadEv[] = []; face = Math.PI; swing = 0; /** which side the last blow went */ side: 1 | -1 = 1; hurt = 0; won = 0; private cool = 0; private bump = 0; private wet = 0;
  constructor(public c: Course, at = 0, /** below 1 after a few falls: the pack rides slower */ public ease = 1) { this.mark = at; this.d = RIDE_MARKS[at]; this.pack = this.d - 26; while (this.sent < SENT.length && SENT[this.sent][0] < this.d) this.sent++; for (const o of c.low) o.hit = o.d < this.d; }
  get x() { return this.c.X(this.d) + this.u; } get z() { return -this.d; } get gap() { return this.d - this.pack; } get ford() { return this.d > FORD[0] && this.d < FORD[1]; }
  private ev(k: Exclude<RoadEv['k'], 'fall'>, x = this.x, z = this.z) { this.events.push({ k, x, z }); }
  private slowed(k: number) { this.v *= k; this.fast = 0; this.hurt = 1; }
  step(i: Input) {
    const c = this.c, H = HORSE; this.t += DT; this.hurt = Math.max(0, this.hurt - DT * 2.4); this.swing = Math.max(0, this.swing - DT); this.cool -= DT; this.bump -= DT;
    if (this.st === 'fall') { this.vy -= H.grav * DT; this.y += this.vy * DT; this.v *= 0.97; this.d += this.v * DT; return; } if (this.st !== 'ride') { this.v = Math.max(0, this.v - 7 * DT); this.d += this.v * DT; return; }
    const air = this.y > 0; this.fast = Math.max(0, this.fast - DT); let want = i.mz > 0.3 ? H.slow : H.run + (this.fast > 0 ? H.boost : 0); if (this.ford) { want = Math.min(want, 9.6); if (!air && (this.wet -= DT) < 0) { this.wet = 0.24; this.ev('splash'); } }
    this.v += (want - this.v) * (1 - Math.exp(-DT * (air ? 0.4 : want > this.v ? 1.8 : 1.6)));
    this.vu = this.helm.turn(i.mx, this.vu, H.side, air, this.d, this.u, this.v, c.half, [...c.posts.map((p) => ({ d: p.d, u: p.u, w: p.r + 0.9 })), ...c.low.filter((o) => o.k === 'branch').map((o) => ({ d: o.d, u: o.u, w: o.w + 0.3 }))]);
    if (!air) { const n = hurdle(c, this.d, this.u, 24), j = this.leap.ask(i.dodge, n === null ? 99 : (n - this.d) / Math.max(5, this.v), !!c.ravine && n === c.ravine[0]); if (j) { this.vy = H.jump; this.y = 0.001; this.ev('jump'); if (j === 2) { this.fast = H.boostT; this.ev('good'); } if (c.ravine && n === c.ravine[0]) this.v = Math.max(this.v, 12.4); } } else { this.vy -= H.grav * DT; this.y += this.vy * DT; if (this.y <= 0) { this.y = 0; this.vy = 0; this.ev('land'); } }
    const was = this.d; this.d += this.v * DT; this.u = clamp(this.u + this.vu * DT, -c.half + 0.4, c.half - 0.4);
    for (const o of c.low) if (!o.hit && was < o.d && this.d >= o.d && Math.abs(this.u - o.u) < o.w) { if (o.k === 'branch') { o.hit = true; this.slowed(0.74); this.ev('ouch'); } else if (this.y < o.h) { o.hit = true; this.slowed(0.74); this.ev('stumble'); } }
    for (const p of c.posts) { const dd = this.d - p.d, du = this.u - p.u, m = p.r + 0.6, q = Math.hypot(dd, du); if (q < m && this.y < 0.75) { this.u = p.u + (du < 0 ? -1 : 1) * Math.sqrt(Math.max(0, m * m - dd * dd)); if (this.bump <= 0) { this.bump = 0.8; this.slowed(0.78); this.ev('bump'); } } }
    const r = c.ravine; if (r && this.d > r[0] + 0.3 && this.d < r[1] - 0.3 && this.y <= 0) { this.st = 'fall'; this.t = 0; this.vy = 0; this.y = -0.01; this.ev('down'); return; }
    // the pack behind: always coming, never out of sight
    this.pack += (this.gap > 44 ? Math.max(this.v, H.pack * this.ease) : this.gap < 9 ? H.pack * this.ease * 0.95 : H.pack * this.ease) * DT; if (r) this.pack = Math.min(this.pack, r[0] - 5);
    if (this.gap < 1.6) { this.st = 'caught'; this.t = 0; this.ev('down'); return; }
    while (this.sent < SENT.length && this.d > SENT[this.sent][0]) { for (const s of SENT[this.sent][1]) this.riders.push({ side: s, d: this.d - 17 - (s > 0 ? 0 : 3), u: s * 4, hp: 2, st: 'come', t: 0 }); this.sent++; }
    if (i.press && this.cool <= 0) { this.cool = 0.36; this.swing = 0.3; const hit = this.riders.filter((q) => q.st !== 'down' && q.st !== 'gone' && Math.abs(q.d - this.d) < 3.4 && Math.abs(q.u - this.u) < 3.6).sort((a, b) => (a.st === 'warn' ? 0 : 1) - (b.st === 'warn' ? 0 : 1) || a.t - b.t)[0]; const near = hit ?? this.riders.find((q) => q.st === 'come'); if (near) this.side = near.side; this.ev('swing'); if (hit) { hit.hp--; hit.t = Math.min(hit.t, 0.2); this.ev('thud', c.X(hit.d) + hit.u, -hit.d); if (hit.hp <= 0) { hit.st = 'down'; hit.t = 0; this.won++; this.ev('down', c.X(hit.d) + hit.u, -hit.d); } } }
    for (const q of this.riders) { q.t += DT; if (q.st === 'down') { q.d += Math.max(0, 7 - q.t * 6) * DT; if (q.t > 3) q.st = 'gone'; continue; } if (q.st === 'gone') continue; const tu = clamp(this.u + q.side * 1.75, -c.half - 1.4, c.half + 1.4), dd = this.d - q.d; q.u += clamp(tu - q.u, -1, 1) * 5.5 * DT;
      if (q.st === 'come') { q.d += Math.min(this.v + 5.5, this.v + dd * 1.6) * DT; if (dd < 0.7) { q.st = 'along'; q.t = 0; } } else { q.d += (this.v + clamp(dd, -1, 1) * 3) * DT; if (q.st === 'along' && q.t > 1) { q.st = 'warn'; q.t = 0; } else if (q.st === 'warn' && q.t > 1.1) { if (Math.abs(q.u - this.u) < 2.6) { this.slowed(0.72); this.ev('ram'); } q.st = 'along'; q.t = -0.5; } } if (r && q.d > r[0] - 9) { q.st = 'gone'; } }
    for (let k = this.mark + 1; k < RIDE_MARKS.length; k++) if (this.d >= RIDE_MARKS[k]) this.mark = k; const b = Math.atan(bend(c, this.d)); this.face = Math.atan2(this.vu * 0.6 + this.v * Math.tan(b), -this.v); if (this.d >= c.len - 12) { this.st = 'there'; this.t = 0; }
  }
}

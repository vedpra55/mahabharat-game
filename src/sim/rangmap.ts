import { makeNav } from './nav';
import { Rng, clamp, smooth } from './rng';
import type { Prop } from './world';
import type { Zone } from './zones';
/** Rangabhumi, the king's arena on the festival of Brahma: the fair with its tents to the south, a gate, and a round ground with platforms full of people. North is the king's seat. */
type P2 = [number, number];
export const RANGA = {
  start: [0, 65] as P2, /** the gate of the arena, and where you stand once you are inside */ gate: [0, 33] as P2, inside: [0, 12] as P2, /** the open ground, and the circle where men fight */ R: 17.2, ring: 10.2,
  /** the wrestlers' practice ground */ pit: [-19.5, 50] as P2, king: [0, -20.6] as P2, ladies: [16.2, -16.2] as P2, naubat: [-16.6, -16.6] as P2, altar: [15.6, 60] as P2, arms: [19, 45.5] as P2, wells: [[-10.5, 63], [30, 55]] as P2[],
  /** where the archers stand, and the three rows of targets */ line: [0, 11] as P2, rows: [-2.5, -6.5, -10.5], /** a royal elephant on each side of the gate */ gaj: [[-8.4, 37.2], [8.4, 37.2]] as P2[],
  /** the stranger's chariot waits here */ rath: [6.5, 13.5] as P2,
};
/** The round of platforms is cut into 20 pieces of 18 degrees, counted from the gate. */ export const PIECE = Math.PI / 10;
/** What stands on each piece: 0 the gate, 1 a platform with people, 2 the king, 3 the ladies' hall, 4 the drummers. */
export const RINGS = Array.from({ length: 20 }, (_, k) => (k === 0 ? 0 : k > 8 && k < 12 ? 2 : k === 7 || k === 8 ? 3 : k === 12 || k === 13 ? 4 : 1));
export const at = (a: number, r: number): P2 => [Math.sin(a) * r, Math.cos(a) * r];
/** Rows of the platforms: how far from the middle, and how high. */ export const TIERS: P2[] = [[20.4, 1.25], [22.7, 2.05], [25, 2.85], [27.3, 3.65], [29.6, 4.45]];
/** The fair: where people walk, and who stays where. */
export const FAIR = {
  nodes: [[0, 66], [0, 58], [0, 51], [0, 44], [0, 38], [-9, 51], [-12, 44], [9, 52], [14, 53], [24, 52], [-10, 58], [-24, 59], [9, 44], [27, 47], [-27, 41], [12, 64], [24, 64]] as P2[], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [6, 3], [2, 7], [7, 8], [8, 9], [1, 10], [10, 11], [3, 12], [9, 13], [6, 14], [0, 15], [15, 16], [16, 9], [10, 5]] as P2[],
  stand: [['vanik', 8.2, 41.2, -1.57, 'sell'], ['trader', 8.2, 57.4, -1.57, 'sell'], ['farmer', -8.2, 41.2, 1.57, 'sell'], ['potter', -8.2, 57.4, 1.57, 'sell'], ['yatri', 4.8, 54.6, 1.3, 'chat'], ['mother', 5.6, 55.8, -2.2, 'chat'], ['mother', -4.6, 45.6, -1.2, 'chat'], ['child', -3, 60.4, 0.6, 'play'], ['child', -2, 61.4, -2.6, 'play'], ['yatri', -13.6, 47, -1.2, 'call'], ['farmer', -13, 52.6, -1.9, 'idle'], ['vanik', -14.4, 55, -2.4, 'chat'], ['child', -12.8, 50, -1.57, 'call']] as [string, number, number, number, string][],
};
export function ranga(): Zone {
  const r = new Rng(91), P: Prop[] = [], N = RANGA, add = (m: string, x: number, z: number, ry = 0, s = 1, e: Partial<Prop> = {}) => P.push({ m, x, z, ry, s, ...e }), pile = (m: string, x: number, z: number, q: number, s = 1, ry = 0) => add(m, x, z, ry, s, { r: q * s, low: true });
  // the round of platforms: a low wall in front, steps behind
  RINGS.forEach((k, i) => { const a = i * PIECE; if (k === 1) add(`mancha${i % 2}`, ...at(a, 24.6), a, 1); if (k) { add('', ...at(a, 21), a, 1, { box: [2.9, 3.4] }); add('', ...at(a, 28), a, 1, { box: [4.9, 3.8] }); } });
  add('raja', 0, -24.6, 0, 1); add('antahpur', ...at(7.5 * PIECE, 24.6), 7.5 * PIECE); add('naubat', ...at(12.5 * PIECE, 24.6), 12.5 * PIECE); add('singh', 0, 31.6, 0, 1); for (const s of [-1, 1]) add('', s * 4.6, 31.6, 0, 1, { box: [1.7, 1.7] });
  for (let i = 0; i < 20; i++) if (i !== 0 && i !== 19) add('dwaja', ...at((i + 0.5) * PIECE, 31.6), 0, 0.95);
  // the fair: an avenue of flower gates, stalls, the arms hall, the altar, the practice ground
  for (const z of [62.4, 47.4, 39]) { add('gate', 0, z, 0, 1.12); for (const s of [-1, 1]) add('', s * 4.6, z, 0, 1, { r: 0.14 }); }
  const K = ['stallfruit', 'stallcloth', 'stallgrain', 'stallpot']; [[6.9, 41.2], [6.9, 57.4], [-6.9, 41.2], [-6.9, 57.4]].forEach(([x, z], i) => add(K[i], x, z, x > 0 ? -1.5708 : 1.5708, 1, { box: [1.45, 0.8] }));
  add('akhara', ...N.pit, 0, 1); for (const [x, z] of [[-26.4, 46.2], [-26.6, 53.6], [-13.2, 44.6]] as P2[]) pile('gadas', x, z, 0.8, 1, x); add('neem', -26.6, 50, 0.4, 0.95, { r: 0.5 });
  add('shastra', ...N.arms, 0, 1, { box: [4.4, 2.3] }); add('vedi', ...N.altar, 0, 1, { r: 1.9, low: true }); for (const [x, z] of N.wells) add('kund', x, z, 0, 0.9, { r: 1.7, low: true }); for (const [x, z] of N.gaj) add('', x, z, 0, 1, { r: 1.9 });
  // the high tents of the rich
  const tent = (x: number, z: number, a: number, s = 1) => add(`shamiana${Math.abs(Math.round(x + z)) % 3}`, x, z, a, s, { box: [2.9 * s, 2.9 * s] }); for (const [x, z, a] of [[-31.5, 39.6, 0.7], [-33.6, 47.6, 1.3], [-33.4, 56, 1.6], [-18.6, 61.8, 3], [-28, 65, 2.6], [31.5, 38.4, -0.7], [34, 47, -1.5], [35, 61, -1.7], [26.6, 66.6, -2.8], [8.8, 69.6, 3.1], [-9.4, 69.8, 3.1]] as const) tent(x, z, a);
  // horses, carts and goods between them
  add('cart', -25.4, 60.2, 0.7, 1, { r: 1.6, low: true }); add('cart', 25.6, 60.8, -0.5, 1, { r: 1.6, low: true }); add('ganna', 10.4, 49.6, -1.2, 1, { box: [1.4, 0.8] }); add('chariot', 27.6, 42.6, -2.4, 1, { r: 1.5, low: true });
  for (const [x, z] of [[-22.6, 42], [24.2, 56.6], [12.4, 40.6], [-14.6, 66]] as P2[]) pile('hay', x, z, 1.1); for (const [x, z] of [[-11, 40], [11.2, 66.4], [-22, 57.4], [22, 41]] as P2[]) pile('pots', x, z, 0.8); for (const [x, z] of [[-5.2, 53.6], [5.4, 50.2], [-29, 43.6], [29, 49.4]] as P2[]) pile('phool', x, z, 0.6);
  // outside the round: tents and trees, so the platforms never stand in an empty field; the palace shows behind the king
  for (let i = 3; i < 18; i++) { const a = (i + 0.4) * PIECE + r.range(-0.06, 0.06), q = r.range(38, 41); if (Math.abs(Math.sin(a) * q) < 12 && Math.cos(a) < 0) continue; const [x, z] = at(a, q); add(`shamiana${i % 3}`, x, z, a + Math.PI, r.range(1, 1.25)); } add('mahal', 0, -47, 0, 1.15);
  const TREES = ['mango0', 'mango1', 'neem', 'palm0', 'palm1', 'neem', 'mango0'], LOW = ['bush0', 'bush1', 'rock0', 'bush1', 'kela']; for (let i = 0; i < 900; i++) { const x = r.range(-75, 75), z = r.range(-75, 75), d = Math.hypot(x, z), big = r.next() < 0.62; if (d < 45 && z < 34) continue; if (Math.abs(x) < 39 && z > 28) continue; if (z < -40 && Math.abs(x) < 24) continue; if (P.some((q) => Math.hypot(q.x - x, q.z - z) < (big ? 4.4 : 2.2))) continue; add(r.pick(big ? TREES : LOW), x, z, r.range(0, 6.28), r.range(0.85, 1.3), { r: big ? 0.42 : 0.5, low: !big }); }
  // nobody walks round the back
  for (const s of [-1, 1]) { add('', s * 38, 52, 0, 1, { box: [1, 24] }); add('', s * 23.5, 30.5, 0, 1, { box: [14, 1.6] }); } add('', 0, 72.4, 0, 1, { box: [40, 1] });
  const lamps: P2[] = [...[2, 4, 6, 14, 16, 18].map((i) => at((i + 0.5) * PIECE, 16.4)), [-4.6, 17.4], [4.6, 17.4], [-3.9, 53.6], [3.9, 44.8], [-3.9, 36], [3.9, 36], [-14.4, 57.6], [13.6, 49.4]]; for (const [x, z] of lamps) add('torch', x, z, 0, 1, { r: 0.22, low: true });
  const avenue = (x: number, z: number) => Math.min(Math.abs(x) - 5, 0) + (z > 30 ? 0 : 9);
  const h = (x: number, z: number) => 6 * smooth(70, 96, Math.max(Math.abs(x), Math.abs(z))) + 0.25 * Math.sin(x * 0.13) * Math.cos(z * 0.12) * smooth(33, 42, Math.hypot(x, z)) * smooth(4, 9, Math.abs(x)) * smooth(7, 11, Math.hypot(x - N.pit[0], z - N.pit[1]));
  const mask = (x: number, z: number) => { const d = Math.hypot(x, z); if (d < 34) return 0.94; const q = Math.min(Math.abs(x) - 5, Math.hypot(x + 19.5, z - 50) - 8, Math.max(Math.abs(z - 51) - 3, Math.abs(x) - 26), Math.hypot(x - 17, z - 50) - 9, Math.hypot(x - 15.6, z - 60) - 5); void avenue; return z > 26 && Math.abs(x) < 38 ? clamp(0.95 - 0.8 * smooth(0, 4, q + Math.sin(x * 0.9) * Math.cos(z * 0.7)), 0.12, 0.95) : 1 - smooth(1, 6, d - 34); };
  return { id: 'ranga', props: P, nav: makeNav(P), h, mask, reeds: [], lamps, hearths: [N.altar], horses: [[23.4, 40.4, 2.4], [-23.4, 63.4, 0.6]], asleep: [], flags: [[-5.6, 65.6], [5.6, 65.6], [-5.6, 34.8], [5.6, 34.8], [-13.6, 41.4], [13.4, 55.6]], box: [-74, 74, -74, 74] };
}

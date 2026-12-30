import { makeNav } from './nav';
import { Rng, clamp, smooth } from './rng';
import type { Prop } from './world';
import type { Zone } from './zones';
/** The two new places of Part 2, Chapter 1: the palace with its practice yard and the wedding hall, and the river gate. */
type P2 = [number, number];
export const SABHA = {
  start: [0, 31] as P2, /** where the practice fight is */ ring: [0, 17] as P2, R: 9.4, door: [0, -2] as P2, /** the holy fire of the wedding */ fire: [0, -20] as P2, king: [0, -33] as P2, /** the hall: west and east wall, north and south wall */ w: 17, n: -38, s: -2, yard: 21, gate: 36,
  /** four lamp stands */ lamps: [[-10, -9], [10, -9], [10, -30], [-10, -30]] as P2[], pillars: [[-6.6, -7], [6.6, -7], [-6.6, -14], [6.6, -14], [-6.6, -26], [6.6, -26], [-13.4, -14], [13.4, -14], [-13.4, -26], [13.4, -26], [-6.6, -33], [6.6, -33]] as P2[],
  /** where the guests hide */ corner: [0, -35.4] as P2, /** doors in the dark: men come in here */ holes: [[0, 1], [-15, -5], [15, -5], [-15, -34], [15, -34]] as P2[],
};
export const GHAT6 = { start: [0, 21] as P2, mid: [0, 3] as P2, R: 12.4, gate: [0, 27] as P2, boat: [3, -15.4] as P2, jetty: [0, 13.6] as P2 };
export type Add = (m: string, x: number, z: number, ry?: number, s?: number, e?: Partial<Prop>) => unknown;
export const wall = (add: Add, m: string, a: P2, b: P2, len: number, thick: number) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) return; const n = Math.max(1, Math.round(L / len)), k = L / n / len, ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; add(m, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, ry, 1, { box: [(len / 2) * k + 0.05, thick] }); } };
export const wild = (P: Prop[], add: Add, r: Rng, n: number, ok: (x: number, z: number) => boolean) => { for (let i = 0; i < n; i++) { const x = r.range(-74, 74), z = r.range(-74, 74), big = r.next() < 0.6; if (!ok(x, z) || P.some((q) => Math.hypot(q.x - x, q.z - z) < (big ? 4 : 2.2))) continue; add(r.pick(big ? ['mango0', 'mango1', 'neem', 'palash'] : ['bush0', 'bush1', 'rock0', 'kela']), x, z, r.range(0, 6.28), r.range(0.85, 1.25), { r: big ? 0.42 : 0.5, low: !big }); } };
export function sabha(): Zone {
  const r = new Rng(61), P: Prop[] = [], S = SABHA, W = S.w, Y = S.yard, add: Add = (m, x, z, ry = 0, s = 1, e = {}) => P.push({ m, x, z, ry, s, ...e }), pile = (m: string, x: number, z: number, q: number, s = 1, ry = 0) => add(m, x, z, ry, s, { r: q * s, low: true });
  // the hall
  for (const s of [-1, 1]) { wall(add, 'bhitti', [s * W, S.s], [s * W, S.n], 6, 0.5); wall(add, 'bhitti', [s * 4.2, S.s], [s * W, S.s], 6, 0.5); wall(add, 'bhitti', [s * W, S.s], [s * Y, S.s], 6, 0.5); } wall(add, 'bhitti', [-W, S.n], [W, S.n], 6, 0.5);
  for (const [x, z] of S.pillars) add('', x, z, 0, 1, { r: 0.42 }); add('farsh', 0, -20, 0, 1); add('mandap', ...S.fire, 0, 1); for (const a of [-1, 1]) for (const b of [-1, 1]) add('', a * 2.75, S.fire[1] + b * 2.75, 0, 1, { r: 0.16 }); add('agnikund', ...S.fire, 0, 1, { r: 0.95, low: true }); add('stand', 0, -34.6, 0, 1, { box: [4.2, 2.2] });
  for (const [x, z] of S.lamps) add('deepak', x, z, 0, 1, { r: 0.34, low: true }); for (const s of [-1, 1]) { pile('phool', s * 15, -20, 0.8); pile('kela', s * 4.6, -3.6, 0.3); add('tulsi', s * 15.4, -11, 0, 1, { r: 0.6, low: true }); }
  add('gate', 0, 1.6, 0, 1.05); for (const s of [-1, 1]) add('', s * 4.3, 1.6, 0, 1, { r: 0.14 });
  // the yard
  for (const s of [-1, 1]) { wall(add, 'kot', [s * Y, S.s], [s * Y, S.gate], 6, 0.9); wall(add, 'kot', [s * 3.6, S.gate], [s * Y, S.gate], 6, 0.9); add('', s * 4.6, S.gate, 0, 1, { box: [1.3, 1.5] }); add('dwaja', s * 12, 4, 0, 1, { r: 0.4 }); add('dwaja', s * 17, 30, 0, 0.9, { r: 0.4 }); } add('dwar', 0, S.gate, 0, 1); add('akhada2', ...S.ring, 0, 1);
  add('rack', -14.6, 11, 1.57, 1, { box: [1.1, 0.35], low: true }); add('rack', -14.6, 22, 1.57, 1, { box: [1.1, 0.35], low: true }); pile('gadas', 14.8, 25.6, 0.8); pile('hay', 17.6, 9, 1.1); pile('pots', -18, 31.6, 0.8); pile('goods', 18, 32.4, 0.9); pile('trough', 18.4, 17, 0.8, 1, 1.57); add('neem', -18, 5.4, 0.3, 0.8, { r: 0.45 }); add('jhar', 0, 27.6, 0, 1); add('jhar', -9.4, 27.6, 0, 1); add('jhar', 9.4, 27.6, 0, 1); for (const x of [-14.1, -4.7, 4.7, 14.1]) add('', x, 27.6, 0, 1, { r: 0.12 });
  // the rest of the palace, only to look at
  let k = 0; for (let z = -42; z > -72; z -= 9) for (let x = -44; x <= 44; x += 8.6) add(`ghar${k++ % 3}`, x, z, 0, 1.05, { box: [4.2, 4.2] }); for (const s of [-1, 1]) for (let z = -34; z < 60; z += 8.6) for (const q of [27, 36]) if (q > 30 || z < 40) add(`ghar${k++ % 3}`, s * q, z, s * 1.57, 1.02, { box: [4.1, 4.1] });
  wild(P, add, r, 260, (x, z) => (Math.abs(x) > 6 && z > 42 && Math.abs(x) < 30) || Math.abs(x) > 44);
  const lamps: P2[] = [[-6, 6], [6, 6], [-19, 15], [19, 23], [-6, 33], [6, 33]]; for (const [x, z] of lamps) add('torch', x, z, 0, 1, { r: 0.22, low: true }); const h = (x: number, z: number) => 6 * smooth(70, 96, Math.max(Math.abs(x), Math.abs(z)));
  return { id: 'sabha', props: P, nav: makeNav(P), h, mask: (x, z) => (z > 38 ? 1 - smooth(3, 6, Math.abs(x) + Math.sin(z)) : 0.86 + 0.14 * Math.sin(x * 0.6) * Math.sin(z * 0.5)), reeds: [], lamps, hearths: [], horses: [], asleep: [], flags: [[-4.6, 40], [4.6, 40]], box: [-74, 74, -74, 74] };
}
export function ghat6(): Zone {
  const r = new Rng(83), P: Prop[] = [], G = GHAT6, add: Add = (m, x, z, ry = 0, s = 1, e = {}) => P.push({ m, x, z, ry, s, ...e }), Z = G.gate[1];
  for (const s of [-1, 1]) { wall(add, 'kot', [s * 3.6, Z], [s * 74, Z], 6, 0.9); add('', s * 4.6, Z, 0, 1, { box: [1.3, 1.5] }); add('torch', s * 6.6, 23.4, 0, 1, { r: 0.22, low: true }); add('torch', s * 13.4, 15.4, 0, 1, { r: 0.22, low: true }); add('torch', s * 13.4, 4, 0, 1, { r: 0.22, low: true }); add('torch', s * 9.8, -6.2, 0, 1, { r: 0.22, low: true }); add('dwaja', s * 9.4, 22, 0, 0.9, { r: 0.4 }); } add('dwar', 0, Z, 0, 1); add('sopan', 0, 16.4, 0, 1); add('goods', -11, 21.4, 0.4, 1, { r: 0.9, low: true }); add('pots', 11.4, 20.6, 1, 1, { r: 0.8, low: true }); add('neem', -19, 20, 0, 1, { r: 0.5 }); add('mango0', 20.6, 20.4, 1, 1, { r: 0.5 });
  let k = 0; for (let x = -47; x <= 47; x += 8.6) if (Math.abs(x) > 5) add(`ghar${k++ % 3}`, x, 34, 0, 1.05, { box: [4.2, 4.2] });
  wild(P, add, r, 700, (x, z) => z > 39 && Math.abs(x) > 5 || z < -54 || (Math.abs(x) > 26 && z > 17 && z < 25)); for (const [x, z, s] of [[-15.4, 6, 1.1], [15.6, 1, 0.9], [-14.6, -6, 1], [13.8, -9, 1.1]] as const) add('rock0', x, z, x, s, { r: 0.8 * s, low: true });
  const h = (x: number, z: number) => { const d = Math.hypot(x, z - G.mid[1]), near = smooth(12.5, 19.5, z + 0.8 * Math.sin(x * 0.18)), far = smooth(-44, -52, z), deep = smooth(14, 22, d) * smooth(16, 6, z); return 0.55 * near + 0.9 * far - 0.34 * (1 - near) * (1 - far) - 1.3 * deep * (1 - far) + 6 * smooth(72, 96, Math.max(Math.abs(x), Math.abs(z))); };
  return { id: 'ghat', props: P, nav: makeNav(P), h, mask: (x, z) => clamp(1 - smooth(4, 9, Math.abs(x)) * smooth(15, 19, z) * 0.75, 0, 1), reeds: [[-20, 12, 3.4], [-17.6, 1, 2.6], [-20, -9, 3.2], [20, 9, 3.4], [18.4, -4, 2.8], [21, -13, 3], [-26, 5, 3], [27, 3, 3]], lamps: [[-6.6, 23.4], [6.6, 23.4], [-13.4, 15.4], [13.4, 15.4], [-13.4, 4], [13.4, 4], [-9.8, -6.2], [9.8, -6.2]], hearths: [], horses: [], asleep: [], flags: [[-4.6, 31], [4.6, 31]], box: [-74, 74, -74, 74] };
}

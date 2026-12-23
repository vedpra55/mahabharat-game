import { Rng, smooth } from './rng';
/** Everything placed in the world. The simulation collides with it and the renderer draws it, from this one list. */
export interface Prop { m: string; x: number; z: number; ry: number; s: number; r?: number; box?: [number, number]; low?: boolean }
export const HALF = 56;
export const bank = (x: number) => 36 + 2.2 * Math.sin(x * 0.07) + 1.2 * Math.sin(x * 0.19 + 1);
export const GHAT = 4.3;
/** Centre line of the dirt road, by z. */
export const roadX = (z: number) => 1.5 * Math.sin(z * 0.08) + (z < -12 ? 0.6 * Math.sin(z * 0.21) : 0);
export function pathMask(x: number, z: number) { // 1 on bare earth
  const ring = 1 - smooth(11.2, 12.8, Math.hypot(x, z));
  const road = (z < 0 || z > 0) ? 1 - smooth(1.5, 3.0, Math.abs(x - roadX(z))) : 0;
  const lane = z > -14 && z < -3 && x < 0 && x > -26 ? 1 - smooth(1.0, 2.3, Math.abs(z + 5 - (x + 10) * 0.25)) : 0;
  const east = x > 8 && x < 46 ? 1 - smooth(1.1, 2.6, Math.abs(z - 1 - 2.5 * Math.sin(x * 0.12))) : 0;
  return Math.max(ring, road, lane, east);
}
export function height(x: number, z: number) {
  const flat = Math.max(pathMask(x, z) * 0.85, 1 - smooth(13, 22, Math.hypot(x, z)));
  const hill = 0.55 * Math.sin(x * 0.13 + 1) * Math.cos(z * 0.11) + 0.3 * Math.sin(x * 0.31 + z * 0.23);
  const rim = 5 * smooth(46, 70, Math.max(Math.abs(x), -z));
  const d = z - bank(x), bed = -1.9 * smooth(-1.6, 3.2, d) + 1.7 * smooth(20, 27, d);
  return hill * (1 - flat) * (1 - smooth(-6, 0, d)) + rim * (1 - smooth(-8, 0, d)) + bed;
}
export const WATER = -0.62;
const P: Prop[] = [];
const add = (m: string, x: number, z: number, ry = 0, s = 1, e: Partial<Prop> = {}) => P.push({ m, x, z, ry, s, ...e });
export const DUMMIES: [number, number][] = [[-5.5, -5.5], [0, -8], [5.5, -5.5]];
export const TARGETS: [number, number, number][] = [[17, -12, -2.2], [21, -8, -1.95], [13, -16, -2.45]];
export const GURU: [number, number] = [-7.2, 1.2];
add('hut', -19, -13, 0.55, 1.1, { box: [3.0, 2.8] }); add('hut', -30, -4, 1.15, 1, { box: [2.7, 2.5] }); add('hut', -15, -27, 0.1, 0.95, { box: [2.6, 2.4] }); add('hut', 15, -30, -0.5, 1, { box: [2.7, 2.5] });
add('chabutra', -19, 13, 0, 1.1, { r: 2.85, low: true }); add('banyan', -19, 13, 0.4, 1.15);
add('mandapa', 26, 16, -0.6, 1, { box: [2.9, 2.9] });
add('torana', 0.6, -36, 0, 1); for (const s of [-1, 1]) add('', 0.6 + s * 2.9, -36, 0, 1, { r: 0.75 });
add('chariot', 9.5, -23, -0.7, 1.1, { r: 1.5, low: true }); add('chariot_broken', 34, -7, 2.2, 1.1, { r: 1.4, low: true });
add('rack', -9.2, -3.2, 1.25, 1, { box: [1.05, 0.4], low: true }); add('kund', 14, 9.5, 0.3, 1.15, { r: 1.3, low: true });
add('well', -11, -17, 0, 1, { r: 1.1, low: true }); add('ghat', 0, bank(0) - 2.6, 0, 1); for (const s of [-1, 1]) add('', s * 4.8, bank(0) - 1.6, 0, 1, { box: [0.45, 1.2], low: true });
add('boat', 9, bank(9) + 1.6, 1.3, 1.2); add('boat', -13, bank(-13) + 2.4, 1.9, 1.1);
add('hay', -24, -19, 0, 1.2, { r: 1.25, low: true }); add('hay', -26.5, -17.5, 1, 0.95, { r: 1, low: true }); add('hay', 20, -27, 2, 1.1, { r: 1.15, low: true });
add('pots', -14.6, -10.6, 0.4, 1, { r: 0.6, low: true }); add('pots', -27, -7.6, 1.4, 1, { r: 0.6, low: true }); add('pots', 11.3, 12.2, 2, 0.9, { r: 0.55, low: true }); add('pots', 11.4, -28.6, 0, 1, { r: 0.6, low: true });
add('cow', -25.5, -13, 0.7, 1.05, { r: 0.8, low: true }); add('cow', -28, 4.5, 2.4, 1, { r: 0.8, low: true }); add('cow', 19.5, -22.5, -1.2, 0.98, { r: 0.8, low: true });
for (const [x, z, r] of TARGETS) add('target', x, z, r);
for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, x = Math.sin(a) * 11.6, z = Math.cos(a) * 11.6; if (Math.abs(x) < 3.2 || (x > 0 && Math.abs(z - 2) < 3.2) || (x < 0 && Math.abs(z + 5) < 2.8)) continue; add('post', x, z, a, 1, { r: 0.18, low: true }); }
export const TORCHES: [number, number][] = [[-3.4, -11.9], [3.4, -11.9], [11.9, -2.2], [11.9, 5.4], [-3.6, 11.8], [3.6, 11.8], [-3.6, -33], [4.8, -33], [-14.8, -8.8], [-25.6, -2], [-4.4, 30.5], [4.4, 30.5]];
for (const [x, z] of TORCHES) add('torch', x, z, 0, 1, { r: 0.22, low: true });
export const LOTUS: [number, number][] = [[-7, 2.6], [15, 2.8], [22, 4.4], [-21, 3.4], [-30, 5], [31, 2.6], [5.5, 6.5]];
for (const [x, d] of LOTUS) add('lotus', x, bank(x) + d, x, 1.25);
{ // scattered nature, kept clear of paths, buildings and spawn lanes
  const r = new Rng(77), taken = P.filter((p) => p.m !== 'post').map((p) => [p.x, p.z, p.m === 'banyan' ? 7 : p.box ? 5 : 2.4]);
  const free = (x: number, z: number, d: number) => z < bank(x) - 2.2 && pathMask(x, z) < 0.05 && Math.hypot(x, z) > 14.5 + d && taken.every(([a, b, c]) => Math.hypot(x - a, z - b) > c + d);
  const put = (n: number, d: number, ms: string[], f: (x: number, z: number) => number, col: number, s0: number, s1: number) => {
    for (let i = 0, t = 0; i < n && t < n * 40; t++) { const x = r.range(-70, 70), z = r.range(-68, 38); if (r.next() > f(x, z) || !free(x, z, d)) continue; const s = r.range(s0, s1); add(r.pick(ms), x, z, r.range(0, 6.28), s, col ? { r: col * s } : {}); taken.push([x, z, d]); i++; }
  };
  const edge = (x: number, z: number) => 0.05 + 0.95 * smooth(24, 48, Math.max(Math.abs(x), -z));
  put(16, 2.2, ['palm0', 'palm1'], (x, z) => (bank(x) - z < 9 ? 1 : 0.01), 0.3, 0.95, 1.3);
  put(12, 2.4, ['palash'], () => 0.6, 0.34, 1, 1.35);
  put(105, 2.3, ['mango0', 'mango1', 'neem', 'neem'], edge, 0.36, 1.05, 1.6);
  put(22, 1.4, ['rock0', 'rock1', 'rock2'], () => 0.7, 0.8, 0.5, 1.25);
  put(70, 1, ['bush0', 'bush0', 'bush1'], () => 0.8, 0, 0.7, 1.35);
}
export const PROPS = P;
export const SPAWNS: [number, number][] = [[47, 4], [2, -51], [44, -30], [-44, -34], [42, 25]];

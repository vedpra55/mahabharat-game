import { makeNav } from './nav';
import { Rng, clamp, smooth } from './rng';
import type { Prop } from './world';
import type { Zone } from './zones';
/** The two places of the war: the field in front of the city gate where the army gets ready, and the battlefield. North, away from the camera, is Trigart. */
type P2 = [number, number];
export const DWAR = { start: [0, 45] as P2, /** where your armour hangs */ rack: [-8.6, 30.5] as P2, king: [6.4, 20.5] as P2, /** your chariot */ rath: [0, 9] as P2, /** files of men on both sides of the road */ files: { x: [6.5, 27], z: [-6, 34] }, /** the first line of Trigart */ foe: -62 };
export const YUDDH = {
  start: [0, 47] as P2, mid: [0, 4] as P2,
  /** the hill of the archers, how high and how wide, and the shields one can hide behind on the way up */ hill: [-39, -17] as P2, top: 5.2, R: 19, cover: [[-20.5, -1.5], [-25.5, -6.6], [-30.5, -10.6]] as P2[],
  /** Durjaya and his men with their backs to each other */ ring: [37, -9] as P2,
  /** the pen: middle, half width, half depth, and the gate in its south side */ pen: [2, -47] as P2, penW: 9, penD: 6.5, gate: [2, -40.3] as P2,
  /** the king's chariot in the last fight, and where the duel is fought */ rath: [0, -22] as P2, duel: [0, 6] as P2, D: 12.4,
};
/** Which way the arrows of the hill come from, for a shield that must stand between. */
export const ground5 = (x: number, z: number) => { const [a, b] = YUDDH.hill, d = Math.hypot(x - a, z - b); return YUDDH.top * (1 - smooth(6.5, YUDDH.R, d)); };
const maker = (P: Prop[]) => ({ add: (m: string, x: number, z: number, ry = 0, s = 1, e: Partial<Prop> = {}) => P.push({ m, x, z, ry, s, ...e }), pile: (m: string, x: number, z: number, q: number, s = 1, ry = 0) => P.push({ m, x, z, ry, s, r: q * s, low: true }) });
/** Trees and bushes where nothing else stands. */
function wood(P: Prop[], r: Rng, n: number, ok: (x: number, z: number) => boolean, dry = false) { const T = dry ? ['neem', 'palash', 'neem', 'palash', 'palm0'] : ['mango0', 'mango1', 'neem', 'palm0', 'palm1', 'neem'], L = ['bush0', 'bush1', 'rock0', 'rock1', 'bush1']; for (let i = 0; i < n; i++) { const x = r.range(-75, 75), z = r.range(-75, 75), big = r.next() < 0.6; if (!ok(x, z) || P.some((q) => Math.hypot(q.x - x, q.z - z) < (big ? 4.4 : 2.2))) continue; const m = r.pick(big ? T : L); P.push({ m, x, z, ry: r.range(0, 6.28), s: r.range(0.85, 1.35), r: big ? 0.42 : 0.55, low: !big }); } }
export function dwar(): Zone {
  const r = new Rng(131), P: Prop[] = [], { add, pile } = maker(P), N = DWAR;
  // the city behind you: the lion gate, walls to both sides, the palace over them
  add('singh', 0, 52, Math.PI, 1.15); for (const s of [-1, 1]) { add('', s * 5.3, 52, 0, 1, { box: [2, 2] }); for (let i = 0; i < 10; i++) add('kot', s * (9.6 + i * 6), 53, Math.PI, 1, { box: [3.1, 1.2] }); } add('mahal', -16, 72, Math.PI, 1.1); add('mahal', 22, 74, Math.PI, 0.9);
  for (const s of [-1, 1]) for (const [x, z] of [[12, 64], [31, 63], [46, 62], [58, 66]] as P2[]) add(['neem', 'palm0', 'mango0', 'palm1'][Math.abs(x) % 4], s * x, z, x, 1.2, { r: 0.4 });
  // the road to the war: flags and drums
  for (const z of [40, 27, 14, 1, -12]) for (const s of [-1, 1]) add('dhvaj0', s * 4.6, z, s > 0 ? Math.PI : 0, 1, { r: 0.18, low: true });
  for (const s of [-1, 1]) for (const z of [44.6, 37]) add('torch', s * 3.7, z, 0, 1, { r: 0.2, low: true }); add('gate', 0, 24, 0, 1.12); for (const s of [-1, 1]) add('', s * 4.6, 24, 0, 1, { r: 0.14 });
  for (const x of [-12.5, 12.5]) add('dundubhi', x, 38.6, x > 0 ? -0.6 : 0.6, 1, { r: 1.5, low: true });
  // the armourers' corner
  add('ayudh', N.rack[0] - 1.2, N.rack[1] + 1.7, 0.5, 1, { r: 0.55, low: true }); add('shamiana1', -14.2, 32.6, 1.15, 1, { box: [2.9, 2.9] }); add('stand', -10.8, 27.6, 1.2, 1, { r: 0.7, low: true }); add('chest', -7.2, 33.4, -0.4, 1, { r: 0.6, low: true }); pile('goods', -10.4, 35.2, 0.9); pile('gadas', -6.6, 27.2, 0.7);
  add('shamiana0', 14.6, 31.6, -1.2, 1, { box: [2.9, 2.9] }); pile('goods', 11, 34.4, 0.9); pile('jars', 10, 30.4, 0.7); add('vedi', 8.4, 26.8, 0, 0.8, { r: 1.5, low: true });
  // carts, hay and water for the animals
  for (const [m, x, z, a] of [['cart', -31, 26, 0.7], ['cart', 32, 20, -0.8], ['chariot', -31.4, 15, 0.4], ['chariot', 31, 8, -0.5], ['cart', -33, 2, 1.4]] as const) add(m, x, z, a, 1, { r: 1.6, low: true }); for (const [x, z] of [[-34, 21], [35, 14], [-35, 9], [34, 27], [30, -1]] as P2[]) pile('hay', x, z, 1.1); for (const [x, z] of [[-29, 32], [29, 33]] as P2[]) add('trough', x, z, 0.4, 1, { r: 0.9, low: true });
  wood(P, r, 700, (x, z) => (Math.abs(x) > 38 ? z < 46 || z > 58 : z > 60) && !(z < -30 && Math.abs(x) < 60));
  for (const s of [-1, 1]) add('', s * 3.95, 20, 0, 1, { box: [0.01, 0.01] }); add('', 0, 48.4, 0, 1, { box: [6, 0.6] });
  const h = (x: number, z: number) => 5 * smooth(68, 96, Math.max(Math.abs(x), z > 0 ? 0 : 0)) + 2.6 * smooth(-38, -66, z) + 0.2 * Math.sin(x * 0.14) * Math.cos(z * 0.11) * smooth(4, 9, Math.abs(x));
  const mask = (x: number, z: number) => clamp(0.95 - 0.55 * smooth(3.4, 7, Math.abs(x) + 0.7 * Math.sin(z * 0.5)) * smooth(-20, -2, z) - 0.25 * smooth(24, 34, Math.abs(x)) + 0.12 * Math.sin(x * 0.7) * Math.cos(z * 0.6), 0.12, 0.96);
  return { id: 'dwar', props: P, nav: makeNav(P), h, mask, reeds: [], lamps: P.filter((p) => p.m === 'torch').map((p) => [p.x, p.z] as P2), hearths: [[8.4, 26.8]], horses: [], asleep: [], flags: [], box: [-74, 74, -74, 74] };
}
export function yuddh(): Zone {
  const r = new Rng(77), P: Prop[] = [], { add, pile } = maker(P), N = YUDDH;
  const row = (m: string, a: P2, b: P2, step: number) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step)), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; add(m, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, ry, 1, { box: [step / 2, 0.22], low: true }); } };
  // the hill: tall shields on the way up, a flag, stones
  for (const [x, z] of N.cover) add('ot', x, z, Math.atan2(N.hill[0] - x, N.hill[1] - z), 1, { r: 0.95, low: true }); for (const [x, z] of [[-34.6, -20.8], [-43.4, -13.6], [-37, -12.4]] as P2[]) add('ot', x, z, Math.atan2(x - N.hill[0], z - N.hill[1]), 0.8, { r: 0.7, low: true }); add('dhvaj1', N.hill[0] - 1.4, N.hill[1] - 2.2, 0.4, 1.25, { r: 0.2, low: true }); for (const [x, z] of [[-46.5, -22], [-42, -26.4], [-33.6, -27.6], [-49, -11], [-29.6, -19.4]] as P2[]) pile(`rock${Math.abs(x | 0) % 3}`, x, z, 1, 1.4, x);
  // the pen: a rough fence round the king's cows
  const [px, pz] = N.pen, W = N.penW, D = N.penD; row('bada', [px - W, pz - D], [px + W, pz - D], 3); for (const s of [-1, 1]) { row('bada', [px + s * W, pz - D], [px + s * W, pz + D], 3); row('bada', [px + s * 2.2, pz + D], [px + s * W, pz + D], 3.4); } pile('hay', px - 6.4, pz - 4, 1.1); pile('hay', px + 6.4, pz - 4.4, 1.1, 0.9); add('trough', px, pz - 5, 0, 1, { r: 0.9, low: true });
  // Trigart's camp
  for (const [x, z, a] of [[-14, -54, 0.4], [-20, -46, 1], [18.6, -52, -0.6], [23.4, -43.4, -1.1], [-27, -56, 0.6], [30, -54, -0.8], [12, -61, 0], [-6, -62, 0.1], [36.6, -44, -1.2]] as const) add(`camp${Math.abs(x | 0) % 3}`, x, z, a, 1.1, { r: 2.3 }); for (const [x, z] of [[-11, -44], [14.6, -43], [-17, -38.6], [19.4, -36]] as P2[]) add('dhvaj1', x, z, x, 1, { r: 0.2, low: true }); add('dundubhi', -9.6, -47.4, 0.5, 1, { r: 1.5, low: true });
  const fires: P2[] = [[-15.5, -42.4], [16.6, -39.4]]; for (const [x, z] of fires) add('campfire', x, z, 0, 1, { r: 0.7, low: true });
  // what the war has left on the field
  const KIT: [string, number, number, number, number][] = [['toota0', -12.6, 14.6, 0.7, 1.5], ['toota1', 14.4, 9.6, -0.9, 1.5], ['toota1', -9, -12.6, 2.3, 1.5], ['toota0', 21.6, -21.6, 1.1, 1.5], ['toota0', 13, 30.4, 2.8, 1.5], ['toota1', -23.6, 27, 0.3, 1.5], ['toota1', 34.4, 14.6, 1.9, 1.5], ['toota0', -44, 14.6, -0.7, 1.5]]; for (const [m, x, z, a, q] of KIT) add(m, x, z, a, 1, { r: q, low: true });
  for (const [x, z, a] of [[-6.4, 25, 0.2], [7.4, 20.4, -0.3], [-18, 6, 0.6], [20.4, 0.4, -0.5], [9.6, -16.8, 0.2], [-15.8, -24, -0.4], [28, -28.4, 0.5], [-30, 12.4, 0.9]] as const) add('killi', x, z, a, 1, { box: [1.5, 0.4], low: true });
  for (let i = 0; i < 150; i++) { const x = r.range(-48, 48), z = r.range(-38, 46); if (P.some((q) => q.m && Math.hypot(q.x - x, q.z - z) < 2.2)) continue; add(`bikhra${i % 4}`, x, z, r.range(0, 6.28), r.range(0.85, 1.15)); } // spears, shields and broken wheels: only to look at
  // our side
  for (const [x, z] of [[-7, 40], [7, 40], [-20, 41], [20, 41], [-34, 38], [34, 38]] as P2[]) add('dhvaj0', x, z, x > 0 ? Math.PI : 0, 1, { r: 0.2, low: true }); add('dundubhi', -12.4, 45.4, 2.6, 1, { r: 1.5, low: true }); add('shamiana1', 16.6, 50, -2.6, 1, { box: [2.9, 2.9] }); add('shamiana2', -23, 51, 2.7, 1, { box: [2.9, 2.9] }); pile('goods', 11, 47.6, 0.9); pile('jars', -17.4, 47, 0.7); add('cart', 27, 47.6, 0.6, 1, { r: 1.6, low: true });
  for (const [x, z, s] of [[24.4, 24, 1.2], [-37, 2.6, 1.1], [44.6, 5, 1.2], [47, -26, 1.3], [-19.4, -30.6, 1.1], [44, 30, 1.2], [-44.6, 27.4, 1.2]] as const) add('palash', x, z, x, s, { r: 0.45 });
  wood(P, r, 900, (x, z) => Math.abs(x) > 53 || z > 58 || z < -66, true); for (let i = 0; i < 60; i++) { const x = r.range(-50, 50), z = r.range(-36, 44); if (Math.hypot(x - N.duel[0], z - N.duel[1]) < 15 || P.some((q) => Math.hypot(q.x - x, q.z - z) < 2.6)) continue; add(r.pick(['bush0', 'bush1', 'rock0', 'rock1']), x, z, r.range(0, 6.28), r.range(0.6, 0.95)); }
  for (const s of [-1, 1]) add('', s * 54, 0, 0, 1, { box: [1, 70] }); add('', 0, 57, 0, 1, { box: [56, 1] }); add('', 0, -66, 0, 1, { box: [56, 1] });
  const lamps: P2[] = [[-7, 33], [7, 33], [-13, 20], [13, 17], [-11, 1], [11, -2], [-6.5, -17], [6.5, -17], [-7, -28], [7, -28], [-24, -34], [26, -14]]; for (const [x, z] of lamps) add('torch', x, z, 0, 1, { r: 0.22, low: true });
  const h = (x: number, z: number) => ground5(x, z) + 6 * smooth(62, 92, Math.max(Math.abs(x), Math.abs(z))) + 0.32 * Math.sin(x * 0.12) * Math.cos(z * 0.1) * smooth(10, 22, Math.hypot(x - N.duel[0], z - N.duel[1]));
  const mask = (x: number, z: number) => clamp(0.52 - 0.2 * smooth(30, 54, Math.hypot(x * 0.9, z * 0.8)) + 0.3 * Math.sin(x * 0.31 + 1) * Math.cos(z * 0.27) + 0.4 * smooth(16, 11, Math.hypot(x - N.duel[0], z - N.duel[1])) + 0.12 * Math.sin(x * 0.9) * Math.sin(z * 0.8), 0.14, 0.95);
  return { id: 'yuddh', props: P, nav: makeNav(P), h, mask, reeds: [], lamps, hearths: fires, horses: [], asleep: [], flags: [], box: [-74, 74, -74, 74] };
}

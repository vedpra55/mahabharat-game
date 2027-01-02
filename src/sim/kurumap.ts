import { makeNav } from './nav';
import { Rng, clamp, smooth } from './rng';
import type { Prop } from './world';
import type { Zone } from './zones'; import type { Pair } from './veer';
/** The places of the great war: the field of Kurukshetra in the morning, the same field in the battle and in the evening, our camp at night, and the dice hall of Draupadi's memory. */
type P2 = [number, number];
const maker = (P: Prop[]) => ({ add: (m: string, x: number, z: number, ry = 0, s = 1, e: Partial<Prop> = {}) => P.push({ m, x, z, ry, s, ...e }), pile: (m: string, x: number, z: number, q: number, s = 1, ry = 0) => P.push({ m, x, z, ry, s, r: q * s, low: true }) });
/** How far the field goes from its middle, to each side. */ export const FIELD = 140;
export const KURU = {
  /** where you wake, where the horse and your own chariot wait, and the place in the front line */ start: [1.6, 107] as P2, horse: [2.6, 97.4] as P2, rath: [8, 13] as P2, /** the red flag the race goes round */ turn: [92, 6] as P2, uttar: [16, 9] as P2, arjun: [-7, 12] as P2, front: [0, 17] as P2, finish: [0, 63] as P2,
  /** targets one shoots from the chariot */ marks: [[-24, 5], [30, 4], [54, 7]] as P2[],
  /** the elders in front of their army */ bhishma: [0, -17] as P2, drona: [-7.5, -17.5] as P2, shalya: [8.5, -18] as P2, king: [3, 15] as P2,
  /** Arjun's chariot in the middle */ mid: [0, 0] as P2,
  /** what hangs in the still air while Krishna speaks */ still: [[-15, 7], [-20, -9], [0, -14], [19, -7], [14, 8]] as P2[],
};
export const RAN = { start: [0, 24] as P2, /** where the three captains stand with their flags */ captains: [[-46, -16], [4, -21], [50, -15]] as P2[], /** friends in a ring of enemies */ ring: [-80, -2] as P2, /** where Uttar meets Shalya */ uttar: [78, -10] as P2, R: 19, /** where Bhishma drives */ bhishma: [-6, 2] as P2, BR: 24, depot: [[-24, 40], [30, 41], [-70, 42], [74, 40]] as P2[],
  /** the great pairs of the first day, as the old book names them, and where they fight: x, z, how wide */ pairs: {
    morning: [['bheem', 'duryodhan', 24, -8, 6.5, 'gada'], ['satyaki', 'kritavarma', -20, -8, 6, 'asi'], ['arjun', 'bhishma', -20, -43, 12.5, 'rath'], ['dhrishta', 'drona', 30, -46, 12, 'rath'], ['yudhishthir', 'shalya', -74, -44, 12, 'rath']] as Pair[],
    noon: [['bheem', 'duryodhan', 16, -14, 6.5, 'gada'], ['satyaki', 'kritavarma', -50, -8, 6, 'asi'], ['arjun', 'bhishma', -18, -24, 12.5, 'rath'], ['dhrishta', 'drona', 44, -34, 12, 'rath']] as Pair[],
    evening: [['bheem', 'duryodhan', 34, -16, 6.5, 'gada'], ['arjun', 'drona', -48, -18, 12, 'rath'], ['satyaki', 'kritavarma', 16, -42, 6, 'asi']] as Pair[] } };
function edge(P: Prop[], r: Rng) { // dry trees around the whole field: only to look at
  for (let i = 0; i < 620; i++) { const a = r.next() < 0.5, x = a ? r.range(-190, 190) : (r.next() < 0.5 ? -1 : 1) * r.range(FIELD + 1, 190), z = a ? (r.next() < 0.5 ? -1 : 1) * r.range(FIELD - 8, 175) : r.range(-170, 170); const big = r.next() < 0.7; if (P.some((q) => Math.hypot(q.x - x, q.z - z) < (big ? 5 : 2.4))) continue; P.push({ m: r.pick(big ? ['neem', 'palash', 'neem', 'palm0', 'banyan', 'mango0'] : ['bush0', 'bush1', 'rock0', 'rock1']), x, z, ry: r.range(0, 6.28), s: r.range(1, 1.7) }); }
}
function camps(P: Prop[], r: Rng, a: ReturnType<typeof maker>, south: boolean) { // tents and flags far behind an army
  const s = south ? 1 : -1, K = south ? ['shamiana0', 'shamiana1', 'shamiana2'] : ['camp0', 'camp1', 'camp2'], flag = south ? 'dhvaj0' : 'dhvaj1'; for (let i = 0; i < 26; i++) { const x = -118 + i * 9.4 + r.range(-1.4, 1.4), z = s * ((i % 2 ? 104 : 116) + r.range(-2, 2)); if (south && Math.abs(x) < 15) continue; a.add(K[i % 3], x, z, (south ? Math.PI : 0) + r.range(-0.5, 0.5), 1.15, { box: [3, 3] }); }
  for (let i = -5; i <= 5; i++) if (i) a.add(flag, i * 21, s * 88, i > 0 ? Math.PI : 0, 1.3, { r: 0.2, low: true }); for (const x of [-34, 34]) a.add('dundubhi', x, s * 82, s > 0 ? Math.PI : 0, 1.2, { r: 1.6, low: true });
}
const roll = (x: number, z: number) => 0.34 * Math.sin(x * 0.055 + 1) * Math.cos(z * 0.06) + 0.16 * Math.sin(x * 0.13 + z * 0.1) + 9 * smooth(FIELD + 4, 210, Math.max(Math.abs(x), Math.abs(z))), dry = (x: number, z: number) => clamp(0.55 + 0.24 * Math.sin(x * 0.11 + 1) * Math.cos(z * 0.13) + 0.16 * Math.sin(x * 0.37) * Math.sin(z * 0.41 + 2) + 0.12 * Math.sin(x * 0.9 + z * 0.7), 0.1, 0.96);
export function kuru(): Zone {
  const r = new Rng(801), P: Prop[] = [], A = maker(P), { add, pile } = A; camps(P, r, A, true); camps(P, r, A, false);
  // the road out of our camp, through the ranks, to the front
  for (const z of [92, 76]) { add('gate', 0, z, 0, 1.35); for (const s of [-1, 1]) add('', s * 5.5, z, 0, 1, { r: 0.18 }); } for (const s of [-1, 1]) for (const z of [84, 68, 54]) add('dhvaj0', s * 6.4, z, s > 0 ? Math.PI : 0, 1.1, { r: 0.18, low: true }); for (const s of [-1, 1]) for (const z of [100, 88]) add('torch', s * 4.4, z, 0, 1, { r: 0.2, low: true });
  add('rail', 7.2, 96.4, 0.2, 1, { r: 0.5, low: true }); add('trough', -4.6, 97, 0.4, 1, { r: 0.9, low: true }); pile('hay', -8, 95, 1.1); pile('goods', 11, 98, 0.9); add('ayudh', 9.4, 103, -0.6, 1, { r: 0.55, low: true }); add('rack', 12, 101, -1.2, 1, { box: [0.5, 1.1], low: true }); add('vedi', -10, 86, 0, 0.9, { r: 1.5, low: true }); pile('gadas', 10.4, 90, 0.7); add('cart', 14, 84, 0.8, 1, { r: 1.6, low: true }); add('cart', -15, 80, -0.6, 1, { r: 1.6, low: true });
  edge(P, r); const lamps: P2[] = P.filter((p) => p.m === 'torch').map((p) => [p.x, p.z]);
  const mask = (x: number, z: number) => Math.max(dry(x, z), 0.95 * (1 - smooth(4, 7, Math.abs(x) + Math.sin(z * 0.4))) * smooth(46, 54, z));
  return { id: 'kuru', props: P, nav: makeNav(P, false, FIELD), h: roll, mask, reeds: [], lamps, hearths: [[-10, 86]], horses: [], asleep: [], flags: [], box: [-136, 136, -96, 124], half: FIELD };
}
export function ran(): Zone {
  const r = new Rng(807), P: Prop[] = [], A = maker(P), { add, pile } = A; camps(P, r, A, true); camps(P, r, A, false);
  // what the morning has left on the field
  const free = (x: number, z: number, d: number) => !P.some((q) => q.m && Math.hypot(q.x - x, q.z - z) < d) && Math.hypot(x - RAN.uttar[0], z - RAN.uttar[1]) > RAN.R + 2 && Math.hypot(x - RAN.bhishma[0], z - RAN.bhishma[1]) > RAN.BR && Math.hypot(x - RAN.ring[0], z - RAN.ring[1]) > 11 && RAN.captains.every(([a, b]) => Math.hypot(x - a, z - b) > 11) && Object.values(RAN.pairs).every((L) => L.every((q) => Math.hypot(x - q[2], z - q[3]) > q[4] + 2));
  for (let i = 0, n = 0; i < 400 && n < 22; i++) { const x = r.range(-112, 112), z = r.range(-52, 46); if (!free(x, z, 13)) continue; add(n % 2 ? 'toota1' : 'toota0', x, z, r.range(0, 6.28), 1.05, { r: 1.5, low: true }); n++; }
  for (let i = 0; i < 520; i++) { const x = r.range(-122, 122), z = r.range(-60, 52); if (P.some((q) => q.m && Math.hypot(q.x - x, q.z - z) < 2.4)) continue; add(`bikhra${i % 4}`, x, z, r.range(0, 6.28), r.range(0.9, 1.25)); }
  for (const [x, z] of RAN.depot) { add('shamiana1', x + 5, z + 7, Math.PI, 0.9, { box: [2.6, 2.6] }); pile('jars', x + 1.4, z + 4.4, 0.7); pile('hay', x - 5, z + 6, 1.1); add('dhvaj0', x - 2.6, z + 3.4, 0, 1.1, { r: 0.2, low: true }); add('trough', x - 3.4, z + 1.4, 0.2, 1, { r: 0.9, low: true }); }
  edge(P, r); return { id: 'ran', props: P, nav: makeNav(P, false, FIELD), h: roll, mask: (x, z) => clamp(dry(x, z) + 0.2 * smooth(46, 20, Math.abs(z)), 0.1, 0.96), reeds: [], lamps: [], hearths: [], horses: [], asleep: [], flags: [], box: [-130, 130, -84, 84], half: FIELD };
}
/** Our camp by the river Hiranvati at night. */
export const SHIVIR = { start: [0, 40] as P2, fire: [0, 6] as P2, drau: [2.2, 4.4] as P2, king: [0, -26] as P2, uttara: [-21, 2] as P2, smith: [20, 12] as P2, /** where the message waits */ river: [28.4, -24] as P2, hurt: [[-11, 26], [10, 24], [-13, 15]] as P2[] };
export function shivir(): Zone {
  const r = new Rng(811), P: Prop[] = [], { add, pile } = maker(P), N = SHIVIR, open = (x: number, z: number) => Math.min(Math.hypot(x, z - 6) - 11, Math.abs(x) - 5 + (z > -30 && z < 50 ? 0 : 60), Math.hypot(x - 25, z + 21) - 10, Math.hypot(x + 21, z - 2) - 5, Math.hypot(x - 20, z - 12) - 5.5, Math.max(Math.abs(z - 4) - 3, Math.abs(x) - 22), Math.hypot(x - 16, z + 12) - 5);
  for (let z = -40; z < 52; z += 10.4) for (let x = -52; x < 40; x += 9.6) { const a = x + r.range(-1.2, 1.2), b = z + r.range(-1.2, 1.2); if (open(a, b) < 3.6) continue; add(`shamiana${(P.length * 7) % 3}`, a, b, Math.atan2(-a, 6 - b) + r.range(-0.3, 0.3), 1, { box: [2.7, 2.7] }); }
  add('mandapa', 0, -31, 0, 0.8); for (const s of [-1, 1]) { add('', s * 3.6, -31, 0, 1, { r: 0.4 }); add('dhvaj0', s * 6.6, -25, s > 0 ? Math.PI : 0, 1.3, { r: 0.2, low: true }); }
  const fires: P2[] = [N.fire, [-9.6, 21], [11.4, 30], [-21, 7.4], [19, -8]]; for (const [x, z] of fires) add('campfire', x, z, 0, x ? 0.9 : 1.35, { r: x ? 0.7 : 1.1, low: true });
  for (const a of [0.6, 1.5, 2.5, 3.6, 4.4, 5.4]) add('log', Math.sin(a) * 4.2, 6 + Math.cos(a) * 4.2, a + 1.57, 0.62, { r: 0.5, low: true });
  add('hearth', 20.6, 9.4, -0.4, 1.2, { r: 0.9, low: true }); add('rack', 23.4, 12, -1.3, 1, { box: [0.4, 1.1], low: true }); pile('gadas', 17.6, 9.4, 0.8); add('toota0', 24, 17.4, 0.6, 1, { r: 1.4, low: true }); for (const [x, z] of [[-15, 27], [-15.4, 21], [14.4, 22]] as P2[]) add('cot', x, z, 0.2, 1, { box: [0.6, 1], low: true }); pile('jars', -7, 27, 0.7); pile('hay', 9, 41, 1.1); pile('goods', -9, 40, 0.9); add('naubat', -12, -20, 0.5, 0.8, { r: 1.6, low: true });
  const bank = (z: number) => 33 + 2.4 * Math.sin(z * 0.08); for (let i = 0; i < 700; i++) { const x = r.range(-76, 80), z = r.range(-74, 76), big = r.next() < 0.6; if (!(x < -58 || z > 56 || z < -48 || x > 60) || P.some((q) => Math.hypot(q.x - x, q.z - z) < (big ? 4.6 : 2.2))) continue; add(r.pick(big ? ['neem', 'mango0', 'palash', 'banyan'] : ['bush0', 'bush1', 'rock1']), x, z, r.range(0, 6.28), r.range(0.9, 1.3), { r: big ? 0.45 : 0.6, low: !big }); }
  add('', bank(0) + 6.6, 0, 0, 1, { box: [2.6, 74] }); const lamps: P2[] = [[-5.4, 34], [5.4, 36], [-5.4, 17], [5.6, 17], [-6.4, -8], [6.4, -8], [-5, -20], [5, -20], [22, -20], [15, 1], [-15, 1]]; for (const [x, z] of lamps) add('torch', x, z, 0, 1, { r: 0.22, low: true });
  const reeds: Zone['reeds'] = [[34, -33, 2.4], [35, -8, 2.4], [33.6, 14, 2.4], [34.6, 34, 2.6]];
  const h = (x: number, z: number) => 0.26 * Math.sin(x * 0.1) * Math.cos(z * 0.12) * smooth(8, 16, Math.hypot(x, z - 6)) - 2.6 * smooth(-1, 5, x - bank(z)) * (1 - smooth(20, 27, x - bank(z))) + 5 * smooth(66, 94, Math.max(Math.abs(x), Math.abs(z)));
  return { id: 'shivir', props: P, nav: makeNav(P), h, mask: (x, z) => clamp(0.86 - 0.5 * smooth(0.5, 5, open(x, z)) + 0.14 * Math.sin(x * 0.7) * Math.cos(z * 0.6), 0.2, 0.96), reeds, lamps, hearths: fires, horses: [[7.4, 43, 2], [-6, 46, 1]], asleep: [], flags: [], box: [-60, 40, -60, 60] };
}
/** The camp of the other side at night: the way in between their tents, the king's tent, Bhishma's tent. */
export const RIPU = { start: [0, 47] as P2, /** where Arjun goes */ way: [[0, 46], [0, 20], [10, 6], [18, -12], [18, -19]] as P2[], kaal: [0, 14] as P2, father: [-6, 11.4] as P2, king: [18, -24] as P2, bhishma: [-24, -21] as P2, men: [[-4.4, 38], [4.5, 36], [-4.6, 30], [4.4, 27], [-4.5, 22], [5.4, 20], [3, 9.4], [14.6, 1], [8.4, 0.6], [22.4, -9], [13.4, -12], [-19.4, -14], [-28.4, -14]] as P2[] };
export function ripu(): Zone {
  const r = new Rng(823), P: Prop[] = [], { add, pile } = maker(P), N = RIPU, seg = (x: number, z: number, a: P2, b: P2) => { const k = clamp(((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2), 0, 1); return Math.hypot(x - a[0] - (b[0] - a[0]) * k, z - a[1] - (b[1] - a[1]) * k); };
  const roads: [P2, P2][] = [...N.way.slice(1).map((q, i) => [N.way[i], q] as [P2, P2]), [[0, 14], [-10, 0]], [[-10, 0], [-24, -18]]], open = (x: number, z: number) => Math.min(...roads.map(([a, b]) => seg(x, z, a, b))) - 3.4, far = (x: number, z: number) => Math.min(Math.hypot(x - N.king[0], z - N.king[1]) - 8, Math.hypot(x - N.bhishma[0], z - N.bhishma[1]) - 7.5, Math.hypot(x + 6, z - 12) - 5);
  for (let z = -44; z < 54; z += 9.8) for (let x = -52; x < 54; x += 9.4) { const a = x + r.range(-1.2, 1.2), b = z + r.range(-1.2, 1.2); if (Math.min(open(a, b), far(a, b)) < 3.3) continue; add(`camp${(P.length * 7) % 3}`, a, b, Math.atan2(-a, 6 - b) + r.range(-0.3, 0.3), 1.05, { box: [2.7, 2.7] }); }
  add('mandapa', N.king[0], N.king[1] - 4, 0, 0.9); for (const s of [-1, 1]) { add('', N.king[0] + s * 4, N.king[1] - 4, 0, 1, { r: 0.4 }); add('dhvaj1', N.king[0] + s * 7, N.king[1] + 3, s > 0 ? Math.PI : 0, 1.4, { r: 0.2, low: true }); add('dhvaj1', N.bhishma[0] + s * 4.8, N.bhishma[1] + 4, s > 0 ? Math.PI : 0, 1.1, { r: 0.2, low: true }); } add('shamiana0', N.bhishma[0], N.bhishma[1] - 4.4, 0, 1.25, { box: [3.2, 2.6] }); add('gate', 0, 42, 0, 1.3); for (const s of [-1, 1]) add('', s * 5.3, 42, 0, 1, { r: 0.18 });
  const fires: P2[] = [[-9.4, 13], [8.6, 26], [26.6, -12], [-16, -6]]; for (const [x, z] of fires) add('campfire', x, z, 0, 1, { r: 0.8, low: true }); for (const a of [0.6, 2, 3.6, 5]) add('log', -9.4 + Math.sin(a) * 3.4, 13 + Math.cos(a) * 3.4, a + 1.57, 0.6, { r: 0.5, low: true });
  add('rack', 7.4, 32, -1.4, 1, { box: [0.4, 1.1], low: true }); add('ayudh', -7.6, 34, 1.2, 1, { r: 0.55, low: true }); pile('gadas', 12.4, 12, 0.8); pile('jars', -7.4, 26, 0.8); pile('goods', 24.4, -2, 0.9); pile('hay', -12, 24, 1); add('dundubhi', 9, 41, 2.8, 1, { r: 1.5, low: true }); add('toota0', -14, 2, 0.7, 1, { r: 1.4, low: true });
  const lamps: P2[] = [[-4, 40], [4, 40], [-4.2, 27], [4.2, 31], [-4, 17.6], [6, 13], [6.4, 4], [14.6, 6], [13.6, -7], [22.6, -15], [13.4, -18], [-4, 3], [-13, -9], [-19, -19], [-29, -19]]; for (const [x, z] of lamps) add('torch', x, z, 0, 1, { r: 0.2, low: true });
  for (let i = 0; i < 700; i++) { const x = r.range(-84, 84), z = r.range(-80, 82), big = r.next() < 0.6; if (!(Math.abs(x) > 57 || z > 60 || z < -50) || P.some((q) => Math.hypot(q.x - x, q.z - z) < (big ? 4.6 : 2.2))) continue; add(r.pick(big ? ['neem', 'palash', 'neem', 'banyan'] : ['bush0', 'bush1', 'rock1']), x, z, r.range(0, 6.28), r.range(0.9, 1.3), { r: big ? 0.45 : 0.6, low: !big }); }
  const h = (x: number, z: number) => 0.24 * Math.sin(x * 0.1) * Math.cos(z * 0.12) * smooth(0, 6, open(x, z)) + 5 * smooth(66, 94, Math.max(Math.abs(x), Math.abs(z)));
  return { id: 'ripu', props: P, nav: makeNav(P), h, mask: (x, z) => clamp(0.9 - 0.5 * smooth(0.5, 5, Math.min(open(x, z), far(x, z))) + 0.14 * Math.sin(x * 0.7) * Math.cos(z * 0.6), 0.2, 0.96), reeds: [], lamps, hearths: fires, horses: [[12, 34, 2], [-26, 30, 1]], asleep: [], flags: [], box: [-54, 54, -46, 56] };
}

import { clamp, smooth } from '../sim/rng';
/** Walking and running, as joint angles over one full step of the left leg. 0 is the moment the heel lands. Angles are in degrees: hip and knee bend, then the pitch of the foot against the ground. */
type Key = [number, number, number, number];
const WALK: Key[] = [[0, 25, 5, -14], [0.1, 20, 15, 0], [0.3, 3, 8, 0], [0.48, -13, 8, 14], [0.6, -9, 36, 40], [0.73, 15, 60, 34], [0.87, 29, 28, -4]];
const RUN: Key[] = [[0, 34, 18, -3], [0.1, 24, 36, 2], [0.2, 6, 34, 12], [0.33, -22, 14, 48], [0.44, -20, 48, 74], [0.56, 6, 98, 92], [0.7, 46, 112, 62], [0.82, 62, 82, 22], [0.92, 50, 38, -6]];
const SPRINT: Key[] = [[0, 38, 22, 2], [0.09, 26, 38, 6], [0.18, 4, 34, 18], [0.3, -29, 11, 58], [0.41, -27, 56, 86], [0.54, 6, 118, 104], [0.68, 58, 124, 66], [0.8, 76, 92, 20], [0.91, 58, 40, -4]];
/** A smooth closed curve through the keys, baked once into a table. */
const N = 128, bake = (K: Key[]) => { const o = new Float32Array(N * 3), n = K.length, at = (i: number) => { const j = ((i % n) + n) % n, w = Math.floor(i / n); return [K[j][0] + w, K[j][1], K[j][2], K[j][3]]; }; for (let i = 0; i < N; i++) { const p = i / N; let k = 0; while (k < n - 1 && K[k + 1][0] <= p) k++; const a = at(k - 1), b = at(k), c = at(k + 1), d = at(k + 2), h = c[0] - b[0], u = (p - b[0]) / h; for (let q = 1; q < 4; q++) { const m0 = ((c[q] - a[q]) / (c[0] - a[0])) * h, m1 = ((d[q] - b[q]) / (d[0] - b[0])) * h, u2 = u * u, u3 = u2 * u; o[i * 3 + q - 1] = (2 * u3 - 3 * u2 + 1) * b[q] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[q] + (u3 - u2) * m1; } } return o; };
const T = [bake(WALK), bake(RUN), bake(SPRINT)], D = Math.PI / 180;
export interface Leg { hip: number; knee: number; foot: number }
export interface Gait { L: Leg; R: Leg; /** how much of it is a run, and how much of that a sprint */ run: number; sprint: number; amp: number; /** hips above or below standing height */ lift: number; swing: number }
const leg = (): Leg => ({ hip: 0, knee: 0, foot: 0 }), out: Gait = { L: leg(), R: leg(), run: 0, sprint: 0, amp: 0, lift: 0, swing: 0 };
const read = (o: Leg, p: number, w: number, s: number, amp: number) => { const f = (((p % 1) + 1) % 1) * N, i = Math.floor(f), j = (i + 1) % N, u = f - i, g = (q: number) => { const v = (t: Float32Array) => t[i * 3 + q] * (1 - u) + t[j * 3 + q] * u; return (v(T[0]) * (1 - w) + (v(T[1]) * (1 - s) + v(T[2]) * s) * w) * D; }; o.hip = g(0) * amp; o.knee = g(1) * amp; o.foot = g(2) * amp; };
/** Leg lengths of the skeleton, in its own metres. */
const A = 0.4, B = 0.4, UP = 0.1, TOE = 0.17, HEEL = 0.06;
export const lengths = (o: Leg) => A * Math.cos(o.hip) + B * Math.cos(o.hip - o.knee) + UP * Math.cos(o.foot) + (o.foot > 0 ? TOE : HEEL) * Math.abs(Math.sin(o.foot));
/** How far one full step carries the body, so that feet do not slide. `size` is how tall the person is. */
export const stride = (sp: number, size = 1) => { const w = smooth(2.1, 3.6, sp / size), s = smooth(5, 7.4, sp / size), amp = clamp(sp / size / 1.5, 0.45, 1); return size * ((1 - w) * 1.12 * amp + w * (2.35 + 1.05 * s)); };
/** The body at one moment. `turn` is the step in radians: a full circle for left and right. */
export function gait(turn: number, sp: number, size = 1): Gait {
  const v = sp / size, w = smooth(2.1, 3.6, v), s = smooth(5, 7.4, v), amp = clamp(v / 1.5, 0, 1) * (w > 0 ? 1 : 1), p = turn / (Math.PI * 2); read(out.L, p, w, s, amp); read(out.R, p + 0.5, w, s, amp); out.run = w; out.sprint = s; out.amp = amp; out.swing = Math.cos(turn);
  const rest = A + B + UP, walk = Math.max(lengths(out.L), lengths(out.R)) - rest; let run = walk;
  // a run leaves the ground: between two landings the body flies in a small arc
  if (w > 0) { const off = 0.33 - 0.03 * s, u = (((p * 2) % 1) + 1) % 1 / 2, q = leg(), h = (at: number) => { read(q, at, w, s, amp); return lengths(q) - rest; }; run = u < off ? h(u) : (() => { const k = (u - off) / (0.5 - off); return h(off) * (1 - k) + h(0) * k + 0.2 * k * (1 - k); })(); }
  out.lift = walk * (1 - w) + run * w; return out;
}

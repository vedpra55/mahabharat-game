import type { Bout } from '../sim/bout';
import { clamp, lerp, smooth } from '../sim/rng';
import type { Pose, Rig } from './rig';
/** Wrestling holds: how two bodies stand, grip, lift and fly. All of it follows the clock of the rules. */
export interface Hold { p: Pose; dip: number; rate: number }
const crouch = (k: number, step: number): Pose => ({ thighL: [-34 - 18 * k + 14 * step, 14, 12], shinL: [46 + 14 * k, 0, 0], thighR: [10 + 10 * k - 14 * step, -14, -14], shinR: [34 + 8 * k, 0, 0], footR: [14, 0, 0] });
/** Two men circle, arms open. */
export const ready = (t: number, slap = false): Hold => { const s = Math.sin(t * 2.2), q = slap ? smooth(0.55, 0.95, Math.sin(t * 5)) : 0; return { p: { spine: [20, 4 * s, 3 * s], chest: [10, 0, 0], head: [-20, 0, 0], armL: [-58 + 6 * s, 12, 26], foreL: [-46, 0, 0], armR: [lerp(-58 - 6 * s, -14, q), -12, -26], foreR: [lerp(-46, -30, q), 0, 0], ...crouch(0.3, 0.3 * s) }, dip: -0.14, rate: 14 }; };
/** Head to head, hands locked behind the neck. push: how much this one is winning. */
export const clinch = (t: number, push: number, jolt: number, tell = 0, seed = 0): Hold => { const s = Math.sin(t * 3.1 + seed), w = Math.sin(t * 17 + seed) * 1.2; return { p: { spine: [30 + 10 * push + 10 * jolt, 7 * tell, 5 * s + 9 * tell], chest: [12, 12 * tell, 0], head: [-14, 8 * s, 0], armL: [-82 + w, -14, 8], foreL: [-34, 0, 0], armR: [-68 - w, 16, -10], foreR: [-48, 0, 0], ...crouch(0.5 + 0.5 * push, 0.5 * s) }, dip: -0.17 - 0.03 * push, rate: 16 }; };
const hug = (u: number, tap: number): Hold => ({ p: { spine: [lerp(34, -10, u) - 8 * tap, 0, 0], chest: [lerp(14, -10, u), 0, 0], head: [-6, 20, 0], armL: [-70, -22, 4], foreL: [-52, -26, 0], armR: [-62, 22, -4], foreR: [-60, 26, 0], ...crouch(lerp(1, 0.1, u), 0) }, dip: lerp(-0.26, -0.06, u), rate: 20 });
const kick = (t: number): Hold => { const s = Math.sin(t * 15), c = Math.cos(t * 13); return { p: { spine: [-12, 6 * s, 0], chest: [-8, 0, 8 * c], head: [-24, 14 * s, 0], armL: [-70 + 18 * s, 10, 34], foreL: [-60, 0, 0], armR: [-70 - 18 * c, -10, -34], foreR: [-60, 0, 0], thighL: [-30 + 34 * s, 0, 8], shinL: [54 - 20 * s, 0, 0], thighR: [-24 - 34 * s, 0, -8], shinR: [50 + 20 * s, 0, 0], footL: [30, 0, 0], footR: [30, 0, 0] }, dip: 0, rate: 24 }; };
const heave = (k: number): Hold => ({ p: k < 0.45 ? { spine: [-14, 0, 0], chest: [-16, 0, 0], armL: [-164, -6, 8], foreL: [-22, 0, 0], armR: [-164, 6, -8], foreR: [-22, 0, 0], ...crouch(0, 0) } : { spine: [30, 0, 0], chest: [22, 0, 0], armL: [-64, -8, 14], foreL: [-10, 0, 0], armR: [-64, 8, -14], foreR: [-10, 0, 0], ...crouch(0.7, 0.6) }, dip: k < 0.45 ? -0.02 : -0.2, rate: 26 });
export const triumph = (t: number): Hold => { const s = Math.sin(t * 6); return { p: { spine: [-6, 0, 0], chest: [-10, 6 * s, 0], head: [-12, 0, 0], armL: [-158, 0, 26 + 5 * s], foreL: [-26, 0, 0], armR: [-158, 0, -26 + 5 * s], foreR: [-26, 0, 0], thighL: [-4, 8, 10], thighR: [4, -8, -10], shinL: [6, 0, 0], shinR: [6, 0, 0] }, dip: 0, rate: 10 }; };
const flat = (t: number): Hold => ({ p: { spine: [4, 0, 0], head: [16 + 4 * Math.sin(t * 3), 20, 0], armL: [-20, 0, 54], foreL: [-40, 0, 0], armR: [-10, 0, -64], foreR: [-24, 0, 0], thighL: [-30, 0, 14], shinL: [56, 0, 0], thighR: [-8, 0, -12], shinR: [14, 0, 0] }, dip: 0, rate: 16 });
/** Ballav holds a giant over his head. */
export const overhead = (t: number): Hold => ({ p: { spine: [-6, 0, 2 * Math.sin(t * 9)], chest: [-8, 0, 0], head: [-30, 0, 0], armL: [-176, 0, 14], foreL: [-12, 0, 0], armR: [-176, 0, -14], foreR: [-12, 0, 0], thighL: [-16, 16, 16], shinL: [24, 0, 0], thighR: [8, -16, -18], shinR: [18, 0, 0] }, dip: -0.07, rate: 14 });
export const flail = kick;
export interface Seat { x: number; y: number; pitch: number; hold: Hold }
/** Where each of the two is, across the ring from the middle of the fight, and what he does. */
export function pair(b: Bout, t: number): { me: Seat; him: Seat } {
  const out = (h: Hold, x: number, y = 0, pitch = 0): Seat => ({ x, y, pitch, hold: h }), a = b.ask, tell = a && !a.ok && !a.miss ? (a.k === 'left' ? -1 : a.k === 'right' ? 1 : 0) * smooth(0, 0.25, a.t) : 0;
  if (b.st === 'face') { const e = 1 - smooth(0.55, 1.25, b.t); return { me: out(e > 0.4 ? ready(t) : clinch(t, 0, 0), -0.55 - 0.75 * e), him: out(e > 0.4 ? ready(t + 2, true) : clinch(t, 0, 0, 0, 2), 0.72 + 1.5 * e) }; }
  if (b.st === 'lock') { const j = b.jolt; return { me: out(clinch(t, b.push, Math.max(0, j)), -0.55 + 0.1 * j), him: out(clinch(t, -b.push, Math.max(0, -j), tell, 2), 0.72 + 0.1 * j) }; }
  if (b.st === 'lift' || b.st === 'held') { const mine = b.st === 'lift', u = clamp(b.taps / (mine ? b.lift : b.slip), 0, 1), k = mine ? 0.15 + 0.85 * u : 1 - 0.6 * u, tap = b.tapT / 0.16; return mine ? { me: out(hug(k, tap), -0.3), him: out(k > 0.3 ? kick(t) : clinch(t, -1, 0, 0, 2), 0.42, 0.55 * k * k + 0.06 * tap, 0.12 * k) } : { me: out(kick(t + tap), -0.38, 0.5 * k * smooth(0, 0.35, b.t), 0.1 * k), him: out(hug(k, 0), 0.4) }; }
  if (b.st === 'throw') {
    const k = clamp(b.t / 0.72, 0, 1), up = smooth(1.7, 2.45, b.t), won = b.my >= b.need || b.his >= b.need, rise = won ? 0 : up, fly = (s: number, near: number): Seat => { const far = 1.75, x = lerp(near, far, k), y = k < 1 ? 0.55 + 2.4 * k * (1 - k) * 1.5 - 0.35 * k : 0.2 * (1 - rise) + 0.12 * Math.max(0, Math.sin((b.t - 0.72) * 14)) * Math.exp(-(b.t - 0.72) * 9); return { x: s * lerp(x, 1.9, rise), y, pitch: -Math.PI / 2 * (k < 1 ? smooth(0, 0.8, k) : 1 - rise), hold: k < 1 ? kick(t) : rise > 0.3 ? ready(t) : flat(t) }; };
    const top = (s: number, base: number, face: Hold): Seat => ({ x: s * base, y: 0, pitch: 0, hold: b.t < 0.62 ? heave(k) : b.t < 2.1 || won ? triumph(t) : face }); return b.by === 'me' ? { me: top(-1, 0.4 + 0.5 * up, ready(t)), him: fly(1, 0.42) } : { me: fly(-1, 0.38), him: top(1, 0.4 + 0.6 * up, ready(t + 2)) };
  }
  const w = b.my >= b.need; return { me: out(w ? triumph(t) : flat(t), w ? -0.9 : -1.75, w ? 0 : 0.2, w ? 0 : -Math.PI / 2), him: out(w ? flat(t) : triumph(t), w ? 1.75 : 0.9, w ? 0.2 : 0, w ? -Math.PI / 2 : 0) };
}
/** Lays a body in the air: its middle at (x, y, z), turned by yaw, tipped by pitch (-90 degrees is flat on the back). */
export function lay(r: Rig, x: number, y: number, z: number, yaw: number, pitch: number) { const h = 0.77 * r.group.scale.x, s = Math.sin(-pitch), c = Math.cos(pitch); r.group.rotation.set(pitch, yaw, 0, 'YXZ'); r.group.position.set(x + Math.sin(yaw) * s * h, y - c * h, z + Math.cos(yaw) * s * h); r.group.updateMatrixWorld(true); }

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
export interface Seat { x: number; y: number; z: number; yaw: number; /** 0 stands, -90 degrees lies on the back */ pitch: number; /** the height of the middle of a body that lies or flies */ mid: number; hold: Hold }
/** He pulls or pushes with his whole weight, or lifts an arm to grab: the player must see it from far away. */
const sway = (t: number, fwd: number, side: number, arm: number, push: number, jolt: number, seed: number): Hold => { const h = clinch(t, push, jolt, 0, seed), p = h.p, S = p.spine!, C = p.chest!, H = p.head!; return { p: { ...p, spine: [S[0] + 24 * fwd, S[1] + 10 * side, S[2] + 24 * side], chest: [C[0] + 10 * fwd, C[1], C[2] + 14 * side], head: [H[0] - 14 * fwd, H[1], H[2] - 12 * side], armR: [lerp(p.armR![0], -172, arm), lerp(p.armR![1], -10, arm), lerp(p.armR![2], -30, arm)], foreR: [lerp(p.foreR![0], -18, arm), 0, 0], thighR: [p.thighR![0] + 22 * fwd - 10 * Math.abs(side), p.thighR![1], p.thighR![2] - 10 * Math.max(0, side)], thighL: [p.thighL![0] + 16 * Math.min(0, fwd), p.thighL![1], p.thighL![2] - 10 * Math.min(0, side)] }, dip: h.dip - 0.05 * Math.abs(fwd) - 0.04 * Math.abs(side), rate: 13 }; };
/** On one foot, arms wide: he can be thrown now. */
const teeter = (t: number): Hold => { const s = Math.sin(t * 9), c = Math.cos(t * 7.3); return { p: { spine: [-18 + 6 * c, 8 * s, 12 * s], chest: [-12, 0, 8 * c], head: [-10, 10 * s, 0], armL: [-40 + 26 * c, 0, 84 + 16 * s], foreL: [-28, 0, 0], armR: [-40 - 26 * c, 0, -84 + 16 * s], foreR: [-28, 0, 0], thighL: [-62 + 10 * s, 0, 14], shinL: [58, 0, 0], thighR: [12, 0, -8], shinR: [18 + 6 * c, 0, 0] }, dip: -0.05, rate: 18 }; };
/** Kneeling beside a man on his back, both hands on his shoulders. `lean` goes to the side he presses. */
const press = (t: number, lean: number): Hold => { const w = Math.sin(t * 8) * 1.5; return { p: { spine: [52 + w, 14 * lean, 12 * lean], chest: [22, 8 * lean, 0], head: [-34, 0, 0], armL: [-78, -6, 20 + 8 * lean], foreL: [-6, 0, 0], armR: [-78, 6, -20 + 8 * lean], foreR: [-6, 0, 0], thighL: [-88, 16, 16], shinL: [128, 0, 0], thighR: [-30, -12, -16], shinR: [116, 0, 0], footL: [20, 0, 0], footR: [36, 0, 0] }, dip: -0.44, rate: 14 }; };
/** On his back, one shoulder coming off the ground. */
const squirm = (t: number, side: number, k: number): Hold => { const s = Math.sin(t * 11); return { p: { spine: [10 * k, 34 * side * k, 0], chest: [8 * k, 40 * side * k, 0], head: [24, 20 * side, 6 * s], armL: [-64 - 30 * k, 0, 30], foreL: [-60 + 10 * s, 0, 0], armR: [-64 - 30 * k, 0, -30], foreR: [-60 - 10 * s, 0, 0], thighL: [-44 + 16 * s * k, 0, 12], shinL: [82, 0, 0], thighR: [-26 - 16 * s * k, 0, -12], shinR: [56, 0, 0] }, dip: 0, rate: 15 }; };
/** The low dive for the legs, and the turn of the hip. */
const dive = (k: number): Hold => ({ p: { spine: [62 - 20 * k, 0, 0], chest: [16, 0, 0], head: [-40, 0, 0], armL: [-60, -18, 8], foreL: [-46 - 30 * k, 0, 0], armR: [-60, 18, -8], foreR: [-46 - 30 * k, 0, 0], thighL: [-84, 0, 8], shinL: [84, 0, 0], thighR: [16, 0, -10], shinR: [58, 0, 0] }, dip: -0.36 + 0.16 * k, rate: 26 });
const hips = (k: number): Hold => ({ p: { spine: [38, 46 * k, 0], chest: [18, 34 * k, 0], head: [-10, 0, 0], armL: [-84, -40, 0], foreL: [-60, 0, 0], armR: [-70, 40, 0], foreR: [-46, 0, 0], ...crouch(0.7, 0.3) }, dip: -0.2, rate: 26 });
/** Where the thrown man comes to lie: across the ring, and towards the camera. */
export const fallen = (b: Bout): [number, number] => { const d = b.by === 'me' ? 1 : -1; return b.kind === 'shoulder' ? [-1.5 * d, 0.25] : b.kind === 'hip' ? [0.35 * d, 0.95] : [1.45 * d, 0.1]; };
/** Where each of the two is, across the ring from the middle of the fight, and what he does. */
export function pair(b: Bout, t: number): { me: Seat; him: Seat } {
  const Q = Math.PI / 2, seat = (hold: Hold, x: number, yaw: number, z = 0, pitch = 0, mid = 0): Seat => ({ x, y: 0, z, yaw, pitch, mid, hold }), me = (h: Hold, x = -0.55, z = 0) => seat(h, x, Q, z), him = (h: Hold, x = 0.72, z = 0) => seat(h, x, -Q, z);
  if (b.st === 'face') {
    const T = b.fell ? 1.9 : 1.3, e = 1 - smooth(T - 0.75, T - 0.05, b.t), A = me(e > 0.4 ? ready(t) : clinch(t, 0, 0), -0.55 - 0.75 * e), B = him(e > 0.4 ? ready(t + 2, true) : clinch(t, 0, 0, 0, 2), 0.72 + 1.5 * e); if (!b.fell) return { me: A, him: B };
    // the lower man gets up, the other steps back
    const [fx, fz] = fallen(b), k = smooth(0.05, 0.75, b.t), low = b.by === 'me' ? B : A, top = b.by === 'me' ? A : B, sh = b.kind === 'shoulder', hd = sh || b.kind === 'leg' ? low.yaw : -low.yaw; if (k < 1) { low.x = lerp(fx, low.x, k); low.z = lerp(fz, 0, k); low.yaw = lerp(hd, low.yaw, k); low.pitch = -Q * (1 - k); low.mid = lerp(0.2, 0.77, k); low.hold = k < 0.4 ? flat(t) : ready(t); top.x = lerp(fx, top.x, k); top.z = lerp(fz - 0.62, 0, k); top.yaw = lerp(0, top.yaw, k); } return { me: A, him: B };
  }
  if (b.st === 'lock') {
    const j = b.jolt, l = b.lean, k = l ? smooth(0, 1, b.tell) * (0.85 + 0.15 * Math.sin(t * 10)) : 0, fwd = l ? (l.w === 'in' ? k : l.w === 'out' ? -k : 0) : 0, side = l ? (l.w === 'down' ? k : l.w === 'up' ? -k : 0) : 0, g = b.grab, arm = g ? smooth(0, 0.4, g.t) * (1 - 0.6 * smooth(g.full - 0.12, g.full, g.t)) : 0, firm = b.firm ? 1 : 0;
    return { me: me(sway(t, firm ? 0.5 : 0.75 * b.px, 0.75 * -b.pz, 0, b.push, Math.max(0, j), 0), -0.55 + 0.1 * j + 0.1 * b.px, 0.12 * b.pz), him: him(sway(t, fwd, side * 1.7, arm, -b.push, Math.max(0, -j), 2), 0.72 + 0.08 * j - 0.16 * fwd, 0.34 * side) };
  }
  if (b.st === 'open') return { me: me(clinch(t, 0.7, 0.4), -0.5), him: him(teeter(t), 0.72, 0.06 * Math.sin(t * 5)) };
  const d = b.by === 'me' ? 1 : -1, [fx, fz] = fallen(b), T: Seat = seat(ready(t), -0.42 * d, Q * d), L: Seat = seat(flat(t), fx, -Q * d), hip = b.kind === 'hip', yawEnd = hip ? Q * d : -Q * d;
  if (b.st === 'throw') {
    const k = clamp(b.t / 0.72, 0, 1), down = smooth(0.8, 1.2, b.t), hop = b.t > 0.72 ? 0.14 * Math.max(0, Math.sin((b.t - 0.72) * 13)) * Math.exp(-(b.t - 0.72) * 8) : 0; L.hold = k < 1 ? kick(t) : flat(t);
    if (b.kind === 'shoulder') { const u = smooth(0, 0.35, k), f = smooth(0.2, 1, k); L.x = k < 0.35 ? lerp(0.42 * d, 0.08 * d, u) : lerp(0.08 * d, fx, smooth(0.3, 1, k)); L.z = fz * f; L.mid = k < 0.42 ? lerp(0.8, 1.72, smooth(0, 0.42, k)) : lerp(1.72, 0.2, Math.pow((k - 0.42) / 0.58, 1.8)); L.pitch = 1.5 * Math.PI * f + 0.001; T.hold = k < 0.3 ? hug(0.2, 0) : heave(0.3 + k); }
    else if (hip) { const f = smooth(0.1, 1, k), a = f * Math.PI; L.x = lerp(0.42 * d, fx, f) + 0.25 * d * Math.sin(a); L.z = fz * f; L.mid = lerp(0.8, 0.2, f * f) + 0.75 * Math.sin(Math.min(1, f * 1.15) * Math.PI) * 0.8; L.yaw = lerp(-Q * d, yawEnd, f); L.pitch = -Q * smooth(0, 0.7, k); T.hold = hips(k); }
    else { const f = smooth(0.15, 1, k); L.x = lerp(0.5 * d, fx, f); L.z = fz * f; L.mid = lerp(0.8, 0.2, f * f) + 0.3 * Math.sin(f * Math.PI); L.pitch = -Q * f; T.x = lerp(-0.5 * d, 0.1 * d, smooth(0, 0.6, k)); T.hold = dive(k); }
    L.mid += hop; if (k >= 1) { L.pitch = -Q; L.yaw = yawEnd; } if (down > 0) { T.x = lerp(T.x, fx, down); T.z = lerp(0, fz - 0.62, down); T.yaw = lerp(Q * d, 0, down); T.hold = down > 0.5 ? press(t, 0) : ready(t); }
  } else {
    L.z = fz; L.pitch = -Q; L.mid = 0.2; L.yaw = yawEnd; T.x = fx; T.z = fz - 0.62; T.yaw = 0; const r = b.rise, won = b.st === 'done';
    if (won) { T.hold = triumph(t); T.z = fz - 0.95; } else { const s = r ? (r.w === 'up' ? -1 : 1) * smooth(0, 0.18, r.t) : 0, held = b.how === 1; T.hold = press(t, held && d > 0 ? s : 0.3 * s); if (r) { const facing = Math.sign(L.yaw); L.hold = squirm(t, s * facing, held && d > 0 ? 0.35 : 1); L.mid = 0.23; } }
  }
  return b.by === 'me' ? { me: T, him: L } : { me: L, him: T };
}
/** Lays a body in the air: its middle at (x, y, z), turned by yaw, tipped by pitch (-90 degrees is flat on the back). */
export function lay(r: Rig, x: number, y: number, z: number, yaw: number, pitch: number) { const h = 0.77 * r.group.scale.x, s = Math.sin(-pitch), c = Math.cos(pitch); r.group.rotation.set(pitch, yaw, 0, 'YXZ'); r.group.position.set(x + Math.sin(yaw) * s * h, y - c * h, z + Math.cos(yaw) * s * h); r.group.updateMatrixWorld(true); }

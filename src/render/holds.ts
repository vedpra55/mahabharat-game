import { LIFT, type Bout, type Man } from '../sim/bout';
import { clamp, lerp, smooth, wrap } from '../sim/rng';
import type { Pose, Rig } from './rig';
/** Wrestling holds: how two bodies stand, grip, lift and fly. All of it follows the clock of the rules. */
export interface Hold { p: Pose; dip: number; rate: number }
const crouch = (k: number, step: number): Pose => ({ thighL: [-34 - 18 * k + 14 * step, 14, 12], shinL: [46 + 14 * k, 0, 0], thighR: [10 + 10 * k - 14 * step, -14, -14], shinR: [34 + 8 * k, 0, 0], footR: [14, 0, 0] });
/** Two men circle, arms open. */
export const ready = (t: number, slap = false): Hold => { const s = Math.sin(t * 2.2), q = slap ? smooth(0.55, 0.95, Math.sin(t * 5)) : 0; return { p: { spine: [20, 4 * s, 3 * s], chest: [10, 0, 0], head: [-20, 0, 0], armL: [-58 + 6 * s, 12, 26], foreL: [-46, 0, 0], armR: [lerp(-58 - 6 * s, -14, q), -12, -26], foreR: [lerp(-46, -30, q), 0, 0], ...crouch(0.3, 0.3 * s) }, dip: -0.14, rate: 14 }; };
/** Head to head, hands locked behind the neck. push: how much this one is winning. */
export const clinch = (t: number, push: number, jolt: number, tell = 0, seed = 0): Hold => { const s = Math.sin(t * 3.1 + seed), w = Math.sin(t * 17 + seed) * 1.2; return { p: { spine: [30 + 10 * push + 10 * jolt, 7 * tell, 5 * s + 9 * tell], chest: [12, 12 * tell, 0], head: [-14, 8 * s, 0], armL: [-82 + w, -14, 8], foreL: [-34, 0, 0], armR: [-68 - w, 16, -10], foreR: [-48, 0, 0], ...crouch(0.5 + 0.5 * push, 0.5 * s) }, dip: -0.17 - 0.03 * push, rate: 16 }; };
const kick = (t: number): Hold => { const s = Math.sin(t * 15), c = Math.cos(t * 13); return { p: { spine: [-12, 6 * s, 0], chest: [-8, 0, 8 * c], head: [-24, 14 * s, 0], armL: [-70 + 18 * s, 10, 34], foreL: [-60, 0, 0], armR: [-70 - 18 * c, -10, -34], foreR: [-60, 0, 0], thighL: [-30 + 34 * s, 0, 8], shinL: [54 - 20 * s, 0, 0], thighR: [-24 - 34 * s, 0, -8], shinR: [50 + 20 * s, 0, 0], footL: [30, 0, 0], footR: [30, 0, 0] }, dip: 0, rate: 24 }; };
const heave = (k: number): Hold => ({ p: k < 0.12 ? { spine: [-16, 0, 0], chest: [-18, 0, 0], armL: [-178, -6, 8], foreL: [-26, 0, 0], armR: [-178, 6, -8], foreR: [-26, 0, 0], ...crouch(0, 0) } : { spine: [36, 0, 0], chest: [24, 0, 0], head: [-20, 0, 0], armL: [-58, -8, 14], foreL: [-10, 0, 0], armR: [-58, 8, -14], foreR: [-10, 0, 0], ...crouch(0.9, 0.7) }, dip: k < 0.12 ? -0.02 : -0.22, rate: 28 });
export const triumph = (t: number): Hold => { const s = Math.sin(t * 6); return { p: { spine: [-6, 0, 0], chest: [-10, 6 * s, 0], head: [-12, 0, 0], armL: [-158, 0, 26 + 5 * s], foreL: [-26, 0, 0], armR: [-158, 0, -26 + 5 * s], foreR: [-26, 0, 0], thighL: [-4, 8, 10], thighR: [4, -8, -10], shinL: [6, 0, 0], shinR: [6, 0, 0] }, dip: 0, rate: 10 }; };
const flat = (t: number): Hold => ({ p: { spine: [4, 0, 0], head: [16 + 4 * Math.sin(t * 3), 20, 0], armL: [-20, 0, 54], foreL: [-40, 0, 0], armR: [-10, 0, -64], foreR: [-24, 0, 0], thighL: [-30, 0, 14], shinL: [56, 0, 0], thighR: [-8, 0, -12], shinR: [14, 0, 0] }, dip: 0, rate: 16 });
/** Ballav holds a giant over his head. */
export const overhead = (t: number): Hold => ({ p: { spine: [-6, 0, 2 * Math.sin(t * 9)], chest: [-8, 0, 0], head: [-30, 0, 0], armL: [-176, 0, 14], foreL: [-12, 0, 0], armR: [-176, 0, -14], foreR: [-12, 0, 0], thighL: [-16, 16, 16], shinL: [24, 0, 0], thighR: [8, -16, -18], shinR: [18, 0, 0] }, dip: -0.07, rate: 14 });
export const flail = kick;
export interface Seat { x: number; y: number; z: number; yaw: number; /** 0 stands, -90 degrees lies on the back */ pitch: number; /** the height of the middle of a body that lies or flies */ mid: number; hold: Hold }
/** On loose feet, the head rolling: he can be lifted now. */
const teeter = (t: number): Hold => { const s = Math.sin(t * 4.6), c = Math.cos(t * 3.7); return { p: { spine: [10 + 10 * c, 10 * s, 14 * s], chest: [8, 0, 10 * c], head: [16 + 14 * c, 18 * s, 22 * s], armL: [-14 + 12 * c, 0, 22 + 8 * s], foreL: [-18, 0, 0], armR: [-14 - 12 * c, 0, -22 + 8 * s], foreR: [-18, 0, 0], thighL: [-20 + 16 * s, 0, 14], shinL: [34 - 10 * s, 0, 0], thighR: [-6 - 16 * s, 0, -14], shinR: [30 + 10 * s, 0, 0] }, dip: -0.1, rate: 12 }; };
/** Legs that go with the feet of a man who moves in his guard. */
const steps = (p: Pose, ph: number, k: number): Pose => { const s = Math.sin(ph * 1.5) * k, a = (q: [number, number, number] | undefined, x: number): [number, number, number] => [(q?.[0] ?? 0) + x, q?.[1] ?? 0, q?.[2] ?? 0]; return { ...p, thighL: a(p.thighL, 26 * s), thighR: a(p.thighR, -26 * s), shinL: a(p.shinL, 18 * Math.max(0, -s)), shinR: a(p.shinR, 18 * Math.max(0, s)) }; };
const H = (spine: [number, number, number], chest: [number, number, number], armL: [number, number, number], foreL: number, armR: [number, number, number], foreR: number, legs: Pose, dip: number, rate = 24, head: [number, number, number] = [-spine[0] * 0.6, 0, 0]): Hold => ({ p: { spine, chest, head, armL, foreL: [foreL, 0, 0], armR, foreR: [foreR, 0, 0], ...legs }, dip, rate });
const lunge: Pose = { thighL: [-62, 6, 8], shinL: [60, 0, 0], thighR: [32, -8, -8], shinR: [18, 0, 0], footR: [24, 0, 0] }, wide: Pose = { thighL: [-36, 20, 20], shinL: [50, 0, 0], thighR: [-22, -20, -22], shinR: [48, 0, 0] };
/** Open hands: right, left, then both with the whole body. */
const palm = (n: string, out: boolean): Hold => n === 'palm1' ? (out ? H([14, 14, 0], [10, 34, 0], [10, 0, 26], -70, [-88, 6, 0], -6, lunge, -0.14, 34) : H([6, -10, 0], [4, -36, 0], [-60, 0, 14], -70, [16, 0, -16], -110, crouch(0.4, 0), -0.1, 30)) : n === 'palm2' ? (out ? H([14, -14, 0], [10, -34, 0], [-88, -6, 0], -6, [10, 0, -26], -70, lunge, -0.14, 34) : H([6, 10, 0], [4, 36, 0], [16, 0, 16], -110, [-60, 0, -14], -70, crouch(0.4, 0), -0.1, 30)) : out ? H([30, 0, 0], [18, 0, 0], [-104, -6, 4], -4, [-104, 6, -4], -4, lunge, -0.22, 36) : H([2, 0, 0], [-8, 0, 0], [6, 0, 20], -118, [6, 0, -20], -118, crouch(0.9, 0), -0.2, 30);
const shoulder = H([52, 20, 0], [22, 26, 0], [20, 0, 30], -60, [-30, 30, 0], -110, lunge, -0.26, 30);
/** Head down like a bull, one foot scraping the ground: he will run at you. */
const bull = (t: number, k: number): Hold => H([48 + 14 * k, 0, 2 * Math.sin(t * 22)], [18, 0, 0], [-46, 0, 34], -34, [-46, 0, -34], -34, { thighL: [-70, 10, 12], shinL: [80, 0, 0], thighR: [6 + 26 * Math.sin(t * 11), -6, -10], shinR: [46, 0, 0] }, -0.26, 18, [-44, 0, 0]);
/** Both arms wide and high: he will take hold of you. */
const bear = (t: number, k: number): Hold => H([-8, 0, 0], [-14, 0, 0], [-104 - 20 * k, 0, 62 + 4 * Math.sin(t * 16)], -34, [-104 - 20 * k, 0, -62 - 4 * Math.sin(t * 16)], -34, wide, -0.12, 16, [-4, 0, 0]);
const clutch = H([26, 0, 0], [12, 0, 0], [-84, -28, 0], -44, [-84, 28, 0], -44, lunge, -0.14, 28), cover = (t: number): Hold => H([14 + Math.sin(t * 3), 0, 0], [14, 0, 0], [-72, -26, 0], -112, [-72, 26, 0], -112, crouch(0.6, 0), -0.2, 26, [8, 0, 0]);
const reel = H([-24, 0, 4], [-16, 0, 0], [-52, 0, 44], -40, [-52, 0, -44], -40, { thighL: [-26, 0, 8], shinL: [18, 0, 0], thighR: [26, 0, -8], shinR: [44, 0, 0] }, -0.06, 26, [20, 0, 0]);
/** He ran past and cannot stop: bent over his own feet, his back open. */
const overrun = (t: number): Hold => { const s = Math.sin(t * 13); return H([58 + 6 * s, 0, 8 * s], [16, 0, 0], [-70 + 40 * s, 0, 56], -20, [-70 - 40 * s, 0, -56], -20, { thighL: [-50 + 14 * s, 0, 8], shinL: [44, 0, 0], thighR: [18 - 14 * s, 0, -8], shinR: [40, 0, 0] }, -0.16, 20, [-30, 0, 0]); };
const duck = (side: number): Hold => H([34, 0, 26 * side], [16, 0, 10 * side], [-40, 0, 50], -60, [-40, 0, -50], -60, wide, -0.3, 34);
const beaten = (t: number): Hold => H([16, 0, 0], [10, 0, 0], [-6, 0, 8], -14, [-6, 0, -8], -14, crouch(0, 0.2), -0.03, 8, [24, 6 * Math.sin(t * 1.4), 0]);
/** What a man on his feet does. */
function stand(m: Man, t: number, seed: number): Hold {
  const sp = Math.hypot(m.vx, m.vz), k = clamp(sp / 2.6, 0, 1), u = m.dur ? clamp(m.t / m.dur, 0, 1) : 0; switch (m.st) {
    case 'wind': return m.mv === 'charge' ? bull(t, u) : m.mv === 'grab' ? bear(t, u) : m.mv === 'slap' ? H([0, -18, 0], [-6, -44, 0], [-50, 0, 30], -50, [-70, -76, 0], -36, crouch(0.6, 0), -0.16, 18, [0, 30, 0]) : palm('palm1', false);
    case 'hit': return m.mv === 'slap' ? H([16, 20, 0], [12, 46, 0], [10, 0, 34], -50, [-92, 40, 0], -10, lunge, -0.16, 34) : palm(m.mv, m.t > 0.045);
    case 'hold': return H([30, -14, 0], [10, -30, 0], [-50, 0, 20], -60, [20, 0, -20], -110, crouch(1, 0), -0.26, 22); case 'rush': return m.mv === 'grab' ? clutch : shoulder; case 'block': case 'guard': { const h = cover(t); return { ...h, p: steps(h.p, m.ph, k) }; }
    case 'dodge': return duck(Math.sin(Math.atan2(m.vx, m.vz) - m.face) > 0 ? -1 : 1); case 'back': return reel; case 'stumble': return overrun(t); case 'dizzy': return teeter(t + seed); case 'win': return triumph(t); case 'sad': return beaten(t);
    case 'heave': return heave(m.t); case 'lift': return m.t < 0.2 ? H([64, 0, 0], [18, 0, 0], [-66, -16, 0], -30, [-66, 16, 0], -30, crouch(1, 0), -0.36, 26) : overhead(t); case 'carry': { const h = overhead(t); return { ...h, p: steps(h.p, m.ph * 1.2, clamp(sp / 1.6, 0, 1)) }; }
    default: { const h = ready(t + seed); return { ...h, p: steps(h.p, m.ph, k) }; }
  }
}
/** Where each of the two is, from the middle of the ring, and what his body does. `tall`: how big each one is. */
export function wrestlers(b: Bout, t: number, tm: number, th: number): { me: Seat; him: Seat } {
  const Q = Math.PI / 2, seat = (m: Man, seed: number, own: number, other: Man, tall: number): Seat => {
    const s: Seat = { x: m.x, y: 0, z: m.z, yaw: m.face, pitch: 0, mid: 0, hold: ready(t) }, u = m.dur ? clamp(m.t / m.dur, 0, 1) : 0, top = 2.12 * tall + 0.12;
    switch (m.st) {
      case 'up': { const k = b.st === 'carry' ? smooth(0.16, LIFT, b.t) : 1, a = other.face; s.x = lerp(m.x, other.x, k); s.z = lerp(m.z, other.z, k); s.yaw = a + Math.PI + wrap(-Q) * smooth(0, 0.8, k); s.pitch = -Q * k; s.mid = lerp(0.78 * own, top, k); s.hold = k < 0.3 ? teeter(t) : kick(t); break; }
      case 'fly': { const over = b.over; s.yaw = other.face + Q; s.pitch = -Q - (over ? Math.PI * 2 * u : 0); s.mid = lerp(top, 0.22, u * u) + (over ? 1.1 : 0.35) * Math.sin(u * Math.PI); s.hold = kick(t); break; }
      case 'air': { const fwd = m === b.him; s.pitch = fwd ? 1.5 * Math.PI * smooth(0, 1, u) : -Q * smooth(0, 0.8, u); s.mid = lerp(0.8 * own, 0.22, u * u) + (fwd ? 0.95 : 0.5) * Math.sin(u * Math.PI); s.hold = u < 0.9 ? kick(t) : flat(t); break; }
      case 'down': { const h = Math.max(0, Math.sin(m.t * 13)) * Math.exp(-m.t * 9) * 0.16; s.pitch = -Q; s.mid = 0.22 + h; s.hold = m.t < 0.12 ? kick(t) : flat(t); break; }
      case 'rise': { const k = smooth(0.05, 0.9, u); s.pitch = -Q * (1 - k); s.mid = k < 1 ? lerp(0.22, 0.78 * own, k) : 0; s.hold = k < 0.4 ? flat(t) : H([44, 0, 0], [14, 0, 0], [-40, 0, 20], -30, [-40, 0, -20], -30, crouch(1, 0), -0.2, 14); break; }
      default: s.hold = stand(m, t, seed);
    } return s;
  };
  return { me: seat(b.me, 0, tm, b.him, th), him: seat(b.him, 2, th, b.me, tm) };
}
/** Lays a body in the air: its middle at (x, y, z), turned by yaw, tipped by pitch (-90 degrees is flat on the back). */
export function lay(r: Rig, x: number, y: number, z: number, yaw: number, pitch: number) { const h = 0.77 * r.group.scale.x, s = Math.sin(-pitch), c = Math.cos(pitch); r.group.rotation.set(pitch, yaw, 0, 'YXZ'); r.group.position.set(x + Math.sin(yaw) * s * h, y - c * h, z + Math.cos(yaw) * s * h); r.group.updateMatrixWorld(true); }

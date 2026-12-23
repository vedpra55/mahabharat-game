import * as THREE from 'three';
import type { Fighter } from '../sim/sim';
import { clamp, smooth, wrap } from '../sim/rng';
import { material } from './shared';
/** Procedural pose animation. Poses are joint angles in degrees [x, y, z]; the simulation's own timers drive them, so what you see is exactly when a blow lands. */
type Pose = Partial<Record<Bone, [number, number, number]>>;
const BONES = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'sash'] as const; type Bone = (typeof BONES)[number];
const ix = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<Bone, number>;
interface Move { w: Pose; s: Pose; dip?: [number, number]; spin?: number; hop?: number }
const legsOut: Pose = { thighL: [-34, 8, 6], shinL: [38, 0, 0], thighR: [22, -8, -6], shinR: [20, 0, 0], footR: [14, 0, 0] };
const legsIn: Pose = { thighL: [-8, 6, 7], shinL: [22, 0, 0], thighR: [6, -6, -8], shinR: [26, 0, 0] };
/** Guards: how each weapon is carried when ready. Sum of arm + fore + hand x is the weapon's pitch; 0 points forward, -90 up. */
const GUARD: Record<string, Pose> = {
  sword: { chest: [4, -14, 0], armR: [-18, -8, -14], foreR: [-62, 0, 0], handR: [34, 0, 0], armL: [-22, 10, 18], foreL: [-58, 0, 0] },
  mace: { chest: [4, -20, 0], armR: [-30, 4, -12], foreR: [-72, 0, 0], handR: [18, 0, 0], armL: [-40, -20, 6], foreL: [-60, 0, 0] },
  spear: { chest: [4, -26, 0], armR: [22, 4, -12], foreR: [-78, 0, 0], handR: [52, 0, 0], armL: [-36, -14, 6], foreL: [-52, 0, 0] },
  bow: { chest: [2, -20, 0], armL: [-34, 18, 16], foreL: [-34, 0, 0], handL: [10, 0, 0], armR: [-4, 0, -14], foreR: [-34, 0, 0] },
  shield: { chest: [6, -10, 0], armR: [18, 4, -14], foreR: [-74, 0, 0], handR: [50, 0, 0], armL: [-44, -8, 14], foreL: [-66, -18, 0] },
};
const M: Record<string, Move> = {
  sword1: { w: { chest: [0, -48, 0], armR: [-70, -72, 0], foreR: [-58, 0, 0], handR: [30, 0, 0], armL: [-30, 20, 30], foreL: [-60, 0, 0], ...legsIn }, s: { chest: [12, 44, 0], armR: [-66, 58, 0], foreR: [-12, 0, 0], handR: [72, 0, 0], armL: [30, 10, 34], foreL: [-40, 0, 0], ...legsOut } },
  sword2: { w: { chest: [0, 46, 0], armR: [-78, 62, 0], foreR: [-64, 0, 0], handR: [40, 0, 0], armL: [20, 0, 30], ...legsIn }, s: { chest: [10, -42, 0], armR: [-68, -66, 0], foreR: [-10, 0, 0], handR: [74, 0, 0], armL: [-30, 0, 40], foreL: [-30, 0, 0], ...legsOut } },
  sword3: { w: { spine: [-8, 0, 0], chest: [-14, -26, 0], armR: [-168, -14, 0], foreR: [-62, 0, 0], handR: [18, 0, 0], armL: [-60, 0, 20], foreL: [-60, 0, 0], ...legsIn }, s: { spine: [16, 0, 0], chest: [26, 20, 0], armR: [-42, 16, 0], foreR: [-8, 0, 0], handR: [66, 0, 0], armL: [34, 0, 30], ...legsOut }, dip: [0.04, -0.16] },
  swordH: { w: { chest: [6, -62, 0], armR: [-62, -84, 0], foreR: [-40, 0, 0], handR: [34, 0, 0], armL: [-50, 20, 20], foreL: [-80, 0, 0], thighL: [-40, 0, 8], shinL: [62, 0, 0], thighR: [6, 0, -8], shinR: [50, 0, 0] }, s: { chest: [10, 40, 0], armR: [-80, 30, 0], foreR: [-4, 0, 0], handR: [82, 0, 0], armL: [-20, 0, 60], ...legsOut }, dip: [-0.18, -0.06], spin: 360 },
  mace1: { w: { chest: [-8, -46, 0], armR: [-138, -38, 0], foreR: [-66, 0, 0], handR: [8, 0, 0], ...legsIn }, s: { spine: [12, 0, 0], chest: [22, 36, 0], armR: [-44, 38, 0], foreR: [-10, 0, 0], handR: [66, 0, 0], ...legsOut }, dip: [0.03, -0.14] },
  mace2: { w: { chest: [-4, 52, 0], armR: [-104, 66, 0], foreR: [-58, 0, 0], handR: [20, 0, 0], ...legsIn }, s: { spine: [8, 0, 0], chest: [14, -46, 0], armR: [-58, -58, 0], foreR: [-8, 0, 0], handR: [66, 0, 0], ...legsOut }, dip: [0.03, -0.12] },
  maceH: { w: { spine: [-14, 0, 0], chest: [-20, 0, 0], armR: [-172, 0, 0], foreR: [-58, 0, 0], handR: [0, 0, 0], thighL: [-30, 0, 6], shinL: [70, 0, 0], thighR: [-6, 0, -6], shinR: [60, 0, 0] }, s: { spine: [26, 0, 0], chest: [34, 0, 0], armR: [-46, 12, 0], foreR: [-4, 0, 0], handR: [62, 0, 0], thighL: [-70, 0, 10], shinL: [96, 0, 0], thighR: [20, 0, -8], shinR: [70, 0, 0] }, dip: [0.02, -0.36], hop: 0.55 },
  spear1: { w: { chest: [2, -46, 0], armR: [48, 10, -8], foreR: [-86, 0, 0], handR: [38, 0, 0], ...legsIn }, s: { chest: [14, 30, 0], armR: [-66, 6, 0], foreR: [-10, 0, 0], handR: [74, 0, 0], ...legsOut } },
  spear3: { w: { chest: [0, -56, 0], armR: [-58, -70, 0], foreR: [-40, 0, 0], handR: [66, 0, 0], ...legsIn }, s: { chest: [10, 58, 0], armR: [-62, 58, 0], foreR: [-8, 0, 0], handR: [66, 0, 0], ...legsOut } },
  spearH: { w: { spine: [10, 0, 0], chest: [8, -58, 0], armR: [56, 10, -8], foreR: [-92, 0, 0], handR: [36, 0, 0], thighL: [-50, 0, 8], shinL: [74, 0, 0], thighR: [10, 0, -8], shinR: [58, 0, 0] }, s: { spine: [14, 0, 0], chest: [18, 34, 0], armR: [-78, 4, 0], foreR: [-4, 0, 0], handR: [80, 0, 0], thighL: [-66, 0, 4], shinL: [44, 0, 0], thighR: [44, 0, -4], shinR: [10, 0, 0], footR: [30, 0, 0] }, dip: [-0.2, -0.24] },
};
M.spear2 = { ...M.spear1, s: { ...M.spear1.s, chest: [16, 22, 0], armR: [-58, 10, 0] } }; M.slash = M.sword1; M.double = M.sword3; M.thrust = { w: { ...M.spear1.w, armL: GUARD.shield.armL!, foreL: GUARD.shield.foreL! }, s: { ...M.spear1.s, armL: [-20, 20, 30], foreL: [-70, 0, 0] } };
M.bash = { w: { chest: [0, 40, 0], armL: [-20, 30, 20], foreL: [-90, 0, 0], ...legsIn }, s: { chest: [14, -34, 0], armL: [-80, -10, 0], foreL: [-46, 0, 0], ...legsOut } };
const D = Math.PI / 180, E = new THREE.Euler(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), m0 = new THREE.Matrix4(), ID = new THREE.Quaternion();
const cache = new WeakMap<[number, number, number], THREE.Quaternion>(); const quat = (a: [number, number, number]) => cache.get(a) ?? cache.set(a, new THREE.Quaternion().setFromEuler(E.set(a[0] * D, a[1] * D, a[2] * D, 'YXZ'))).get(a)!;
const eo = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3), ei = (t: number) => t * t;
export interface Models { chars: Map<string, THREE.SkinnedMesh>; props: Map<string, THREE.BufferGeometry> }
const HOLD: Record<string, [string, string | null]> = { player: ['sword', null], bandit: ['sword', null], shield: ['spear', 'shield'], archer: ['', 'bow'], student: ['staff', null], guru: ['staff', null] };
export class Rig {
  group = new THREE.Group(); mesh: THREE.SkinnedMesh; bones: THREE.Bone[] = []; right = new Map<string, THREE.Mesh>(); left = new Map<string, THREE.Mesh>(); target = BONES.map(() => new THREE.Quaternion()); phase = 0; lean = 0; y = 0; spin = 0; tip = new THREE.Vector3(); base = new THREE.Vector3(); sway = 0; swayV = 0; lastF = 0; string: THREE.Line; nock: THREE.Mesh; hold = ''; mat: THREE.Material; look = 0; seed: number;
  constructor(public kind: string, m: Models, seed = 0) {
    this.seed = seed; const src = m.chars.get(kind === 'player' ? 'hero' : kind)!; const map = new Map<THREE.Object3D, THREE.Bone>(); this.mat = material({ rim: 0.75, skin: true, flash: true, rough: 0.72 });
    for (const b of src.skeleton.bones) { const c = new THREE.Bone(); c.name = b.name; c.position.copy(b.position); c.quaternion.identity(); map.set(b, c); } for (const b of src.skeleton.bones) { const p = map.get(b.parent!); if (p) p.add(map.get(b)!); else this.group.add(map.get(b)!); }
    this.mesh = new THREE.SkinnedMesh(src.geometry, this.mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.group.add(this.mesh); this.bones = BONES.map((n) => [...map.values()].find((b) => b.name === n)!); this.group.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(src.skeleton.bones.map((b) => map.get(b)!)), new THREE.Matrix4()); this.group.scale.setScalar(kind === 'shield' ? 1.2 : 1.12);
    const put = (name: string, hand: Bone, set: Map<string, THREE.Mesh>, rx: number, off = 0) => { const k = new THREE.Mesh(m.props.get(name)!, this.mat); k.castShadow = true; k.rotation.x = rx; k.position.set(0, -0.06, off); this.bones[ix[hand]].add(k); k.visible = false; set.set(name, k); };
    if (kind === 'player') { for (const n of ['sword', 'mace', 'spear']) put(n, 'handR', this.right, Math.PI / 2); put('bow', 'handL', this.left, Math.PI / 2); } else { const [r, l] = HOLD[kind]; if (r) put(r, 'handR', this.right, Math.PI / 2); if (l) put(l, 'handL', this.left, l === 'shield' ? 1.92 : Math.PI / 2, l === 'shield' ? 0.05 : 0); }
    this.string = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), new THREE.LineBasicMaterial({ color: 0xfff0cc })); this.string.frustumCulled = false; this.nock = new THREE.Mesh(m.props.get('arrow')!, this.mat); this.nock.rotation.x = Math.PI / 2; this.nock.visible = false; const bow = this.left.get('bow'); if (bow) bow.add(this.string, this.nock);
    for (const s of [this.right, this.left]) for (const k of s.values()) k.visible = kind !== 'player'; this.show(kind === 'player' ? 'sword' : '');
  }
  show(w: string) { if (this.kind !== 'player' || w === this.hold) return; this.hold = w; for (const s of [this.right, this.left]) for (const [n, k] of s) k.visible = n === w; }
  private put(p: Pose, w: number) { if (w > 0) for (const b in p) this.target[ix[b as Bone]].slerp(quat(p[b as Bone]!), w); }
  private rot(b: Bone, x: number, y = 0, z = 0) { this.target[ix[b]].multiply(q0.setFromEuler(E.set(x, y, z, 'YXZ'))); }
  /** f: live fighter. x/z/face: interpolated placement. */
  update(f: Fighter, x: number, y: number, z: number, face: number, dt: number, time: number) {
    const w = this.kind === 'player' ? ['sword', 'mace', 'spear', 'bow'][f.weapon] : this.kind === 'archer' ? 'bow' : this.kind === 'shield' ? 'shield' : this.kind === 'student' ? 'spear' : 'sword'; this.show(w === 'shield' ? '' : w); for (const t of this.target) t.identity(); let dip = 0, hop = 0, spin = 0, rate = 22;
    const sp = Math.hypot(f.vx, f.vz), run = clamp(sp / 5, 0, 1.1), rel = sp > 0.15 ? wrap(Math.atan2(f.vx, f.vz) - face) : 0, back = Math.abs(rel) > 1.9, yaw = clamp(back ? wrap(rel + Math.PI) : rel, -1.05, 1.05), act = f.st !== 'move'; const calm = f.ai ? !f.ai.alert : f.comboT <= 0 && f.st === 'move';
    this.phase += dt * (back ? -1 : 1) * (sp < 0.15 ? 0 : 4.2 + sp * 1.45); const s = Math.sin(this.phase), c = Math.cos(this.phase), t = time + this.seed;
    this.put(GUARD[w], calm && run > 0.5 ? 0.55 : calm ? 0.62 : 1); // relaxed carry between fights
    if (run > 0.03) { const A = 0.92 * run; this.rot('hips', 0.05 * run, yaw, 0); this.rot('spine', 0.16 * run * (back ? -0.4 : 1), -yaw * 0.5, 0); this.rot('chest', 0, -yaw * 0.5 - s * 0.16 * run, 0); this.rot('head', -0.12 * run, s * 0.1 * run, 0); this.rot('thighL', -s * A - 0.12 * run, 0, 0); this.rot('thighR', s * A - 0.12 * run, 0, 0); this.rot('shinL', (0.16 + 1.15 * Math.max(0, c)) * run, 0, 0); this.rot('shinR', (0.16 + 1.15 * Math.max(0, -c)) * run, 0, 0); this.rot('footL', 0.25 * Math.max(0, -s) * run, 0, 0); this.rot('footR', 0.25 * Math.max(0, s) * run, 0, 0); if (calm || w === 'bow') { this.rot('armR', s * -0.5 * run, 0, 0); this.rot('armL', s * 0.55 * run, 0, 0); } else { this.rot('armR', s * -0.12 * run, 0, 0); } dip = -0.05 * run + 0.055 * run * Math.abs(c); }
    else { const b = Math.sin(t * 2.1); this.rot('spine', 0.02 * b, 0, 0); this.rot('chest', 0.02 * b, 0, 0); this.rot('armL', 0, 0, 0.03 * b); this.rot('armR', 0, 0, -0.03 * b); this.rot('head', -0.02 * b, Math.sin(t * 0.63) * (calm ? 0.28 : 0.06), 0); this.rot('thighL', calm ? -0.03 : -0.24, 0.12, 0.09); this.rot('thighR', calm ? 0.05 : 0.18, -0.14, -0.1); this.rot('shinL', calm ? 0.04 : 0.34, 0, 0); this.rot('shinR', calm ? 0.02 : 0.24, 0, 0); this.rot('footR', calm ? 0 : -0.2, 0, 0); dip = (calm ? 0 : -0.055) + 0.008 * b; }
    let ik = 0, draw = -1;
    if (f.atk && M[f.atk.id] && (f.st === 'wind' || f.st === 'hold' || f.st === 'strike' || f.st === 'recover')) {
      const m = M[f.st === 'hold' ? w + 'H' : f.atk.id] ?? M[f.atk.id], k = clamp(f.t / f.dur, 0, 1); rate = 60;
      if (f.st === 'wind') { const e = eo(k); this.put(m.w, e); dip += (m.dip?.[0] ?? 0) * e; if (f.team === 1 && k > 0.8) this.rot('chest', 0, -0.12, 0); }
      else if (f.st === 'hold') { this.put(m.w, 1); dip += m.dip?.[0] ?? 0; const j = Math.sin(time * 70) * 0.012 * Math.min(1, k); this.rot('armR', j, j, 0); }
      else if (f.st === 'strike') { const e = ei(Math.min(1, k * 1.25 + 0.12)); this.put(m.w, 1); this.put(m.s, Math.min(1, e)); dip += (m.dip?.[0] ?? 0) * (1 - e) + (m.dip?.[1] ?? 0) * e; spin = (m.spin ?? 0) * eo(k) * D; hop = (m.hop ?? 0) * Math.sin(Math.PI * clamp(k, 0, 1)); }
      else { const e = smooth(0.35, 1, k); this.put(m.s, 1 - e); dip += (m.dip?.[1] ?? 0) * (1 - e); rate = 34; }
    }
    if (f.st === 'block' && w !== 'shield') { const j = eo(f.t / 0.08); this.put(w === 'spear' ? { chest: [6, 10, 0], armR: [-60, 20, -30], foreR: [-50, 0, 0], handR: [60, 40, 60], armL: [-70, 10, 20], foreL: [-46, 0, 0], ...legsIn } : { chest: [8, 16, 0], armR: [-72, 30, 0], foreR: [-66, 0, 0], handR: [46, 0, 62], armL: [-50, -30, 0], foreL: [-90, 0, 0], ...legsIn }, j); dip -= 0.07 * j; rate = 50; }
    if (f.st === 'block' && w === 'shield') { this.put({ chest: [10, 6, 0], armL: [-58, -16, 6], foreL: [-52, -22, 0] }, 1); dip -= 0.06; }
    const drawing = f.st === 'draw' || (this.kind === 'archer' && f.st === 'wind'); if (drawing) { const k = f.st === 'draw' ? f.draw : clamp(f.t / f.dur, 0, 1); draw = eo(k); const e = eo(f.t / 0.14); this.put({ spine: [0, -22, 0], chest: [0, -46, 0], neck: [0, 28, 0], head: [0, 34, 0], armL: [-88, 66, 0], foreL: [-3, 0, 0], handL: [0, 0, 0], armR: [-86, 10, 0], foreR: [-60, 0, 0], ...legsIn }, e); this.rot('hips', 0, 0, 0); rate = 40; if (draw > 0.98) this.rot('armL', Math.sin(time * 60) * 0.006, 0, 0); }
    else if (w === 'bow' && f.st === 'recover') { this.put({ spine: [0, -22, 0], chest: [0, -46, 0], neck: [0, 28, 0], head: [0, 34, 0], armL: [-88, 66, 0], armR: [-60, -70, 0], foreR: [-30, 0, 0] }, 1 - smooth(0.4, 1, f.t / f.dur)); rate = 50; }
    if (f.st === 'dodge') { const k = f.t / f.dur, a = Math.sin(Math.PI * clamp(k * 1.05, 0, 1)); this.put({ spine: [34, 0, 0], chest: [30, 0, 0], head: [-20, 0, 0], armL: [30, 0, 30], armR: [40, 0, -30], foreL: [-50, 0, 0], foreR: [-40, 0, 0], thighL: [-78, 0, 0], shinL: [80, 0, 0], thighR: [30, 0, 0], shinR: [50, 0, 0] }, a); dip -= 0.34 * a; rate = 44; }
    if (f.st === 'stagger') { const a = 1 - smooth(0.5, 1, f.t / f.dur), wob = f.dur > 1 ? Math.sin(time * 7) * 8 : 0; this.put({ spine: [-14, 0, wob], chest: [-20, 22, wob], head: [-16, -10, 0], armL: [20, 0, 50], armR: [10, 0, -52], foreL: [-50, 0, 0], foreR: [-40, 0, 0], thighL: [-20, 0, 8], shinL: [34, 0, 0], thighR: [20, 0, -8], shinR: [30, 0, 0] }, a); dip -= 0.1 * a; rate = 40; }
    let fall = 0; if (f.st === 'dead') { fall = eo(f.t / 0.55); this.put({ spine: [-6, 0, 6], chest: [-8, 14, 0], head: [-14, 30, 0], armL: [-40, 0, 78], armR: [10, 0, -84], foreL: [-30, 0, 0], foreR: [-20, 0, 0], handR: [96, 0, 0], thighL: [-24, 10, 16], shinL: [40, 0, 0], thighR: [6, 0, -14], shinR: [14, 0, 0] }, fall); rate = 30; }
    if (this.kind !== 'player' && f.flash > 0.01 && f.st !== 'dead') this.rot('chest', -0.25 * f.flash, 0.15 * f.flash, 0);
    // cloth tail lags behind movement
    const pull = clamp(sp * 0.16, 0, 0.95) * (Math.abs(rel) < 1.6 ? 1 : 0.25) + 0.05 * Math.sin(t * 3.1); this.swayV += ((pull - this.sway) * 60 - this.swayV * 9) * dt; this.sway = clamp(this.sway + this.swayV * dt, -0.2, 1.3); this.rot('sash', this.sway, wrap(this.lastF - face) * 2, 0); this.lastF = face;
    const k = 1 - Math.exp(-dt * rate); this.bones.forEach((b, i) => b.quaternion.slerp(this.target[i], k)); this.y += (dip - this.y) * k; const hips = this.bones[ix.hips]; hips.position.y = 0.94 + this.y; 
    const sink = f.st === 'dead' && f.team === 1 ? smooth(3, 5, f.gone) * 0.9 : 0; this.group.position.set(x, y + hop - sink + 0.12 * fall, z); this.group.rotation.set(-Math.PI / 2 * 0.97 * fall, face + spin, 0, 'YXZ'); this.group.updateMatrixWorld(true);
    // left hand finds the shaft
    const two = (w === 'mace' || w === 'spear') && f.st !== 'dead' && f.st !== 'stagger' && f.st !== 'dodge' && !(calm && f.st === 'move'), W = this.right.get(w); ik = two && W && this.kind !== 'student' ? 1 : 0;
    if (ik) { v0.set(0, w === 'mace' ? 0.26 : 0.52, 0); W!.localToWorld(v0); this.reach('L', v0, 1); }
    if (draw >= 0) { const bow = this.left.get('bow')!; v0.set(0, 0, -0.2 - 0.42 * draw); bow.localToWorld(v0); this.reach('R', v0, 1); }
    if (w === 'bow') { const p = this.string.geometry.attributes.position as THREE.BufferAttribute; p.setXYZ(0, 0, 0.72, -0.2); p.setXYZ(1, 0, 0, -0.2 - 0.42 * Math.max(0, draw)); p.setXYZ(2, 0, -0.72, -0.2); p.needsUpdate = true; this.nock.visible = draw >= 0; this.nock.position.set(0.02, 0, 0.2 - 0.42 * Math.max(0, draw)); }
    if (W) { this.tip.set(0, w === 'mace' ? 0.8 : w === 'sword' ? 0.88 : 1.4, 0); this.base.set(0, w === 'spear' ? 1.12 : 0.25, 0); W.localToWorld(this.tip); W.localToWorld(this.base); }
    const fl = (this.mat as any).own.uFlash.value as THREE.Color; if (f.flash > 0) { const a = f.flash * f.flash; if (f.team === 0) fl.setRGB(0.9 * a, 0.08 * a, 0.03 * a); else fl.setRGB(0.5 * a, 0.36 * a, 0.18 * a); } else fl.setRGB(0, 0, 0);
  }
  /** Two-bone reach: places a hand on a world point with the elbow bent outward and down. */
  private reach(side: 'L' | 'R', to: THREE.Vector3, w: number) {
    const A = this.bones[ix[('arm' + side) as Bone]], F = this.bones[ix[('fore' + side) as Bone]], H = this.bones[ix[('hand' + side) as Bone]]; const s = this.group.scale.x, a = 0.281 * s, b = 0.32 * s; A.getWorldPosition(v1); v2.copy(to).sub(v1); let d = v2.length(); d = clamp(d, 0.12, a + b - 0.004); v2.normalize();
    v3.set(side === 'L' ? 1 : -1, -0.9, -0.25).applyQuaternion(this.group.quaternion); v3.addScaledVector(v2, -v3.dot(v2)).normalize(); const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca); const elbow = v4.copy(v1).addScaledVector(v2, a * ca).addScaledVector(v3, a * sa); this.aim(A, v0.copy(elbow).sub(v1).normalize(), w); A.updateMatrixWorld(true); F.getWorldPosition(v1); v2.copy(v1).negate().add(to); this.aim(F, v2.normalize(), w); F.updateMatrixWorld(true); H.quaternion.slerp(ID, 0.6 * w); H.updateMatrixWorld(true);
  }
  private aim(b: THREE.Bone, dir: THREE.Vector3, w: number) { const p = b.parent!; p.getWorldQuaternion(q1); q2.copy(q1).invert(); const local = dir.clone().applyQuaternion(q2); q0.setFromUnitVectors(new THREE.Vector3(0, -1, 0), local); b.quaternion.slerp(q0, w); }
  dispose() { this.string.geometry.dispose(); this.mat.dispose(); this.mesh.skeleton.dispose(); }
}
void m0;

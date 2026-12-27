import * as THREE from 'three';
import type { Fighter } from '../sim/sim';
import { clamp, smooth, wrap } from '../sim/rng';
import { material } from './shared';
import type { Gesture } from '../sim/scene';
import { gait, stride } from './gait';
import { DYES, HAIRS, PIECES, SKINS, SLOTS, dyeOf, type Look } from '../sim/look';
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
  lathi: { chest: [4, -22, 0], armR: [-14, 2, -12], foreR: [-66, 0, 0], handR: [28, 0, 0], armL: [-36, -14, 6], foreL: [-56, 0, 0] },
  bow: { chest: [2, -20, 0], armL: [-34, 18, 16], foreL: [-34, 0, 0], handL: [10, 0, 0], armR: [-4, 0, -14], foreR: [-34, 0, 0] },
  shield: { chest: [6, -10, 0], armR: [18, 4, -14], foreR: [-74, 0, 0], handR: [50, 0, 0], armL: [-44, -8, 14], foreL: [-66, -18, 0] },
};
/** Weapons carried low and out of people's way when nothing threatens. */
const EASE: Record<string, Pose> = { lathi: { chest: [2, 0, 0], armR: [-12, 0, -14], foreR: [-52, 0, 0], handR: [-24, 0, 0], armL: [2, 0, 11], foreL: [-16, 0, 0] }, sword: { chest: [2, 0, 0], armR: [10, 0, -13], foreR: [-14, 0, 0], handR: [72, 0, 0], armL: [2, 0, 11], foreL: [-16, 0, 0] }, mace: { chest: [2, 0, 0], armR: [6, 0, -14], foreR: [-12, 0, 0], handR: [80, 0, 0], armL: [2, 0, 11], foreL: [-16, 0, 0] }, spear: { chest: [2, 0, 0], armR: [-14, 0, -13], foreR: [-62, 0, 0], handR: [-14, 0, 0], armL: [2, 0, 11], foreL: [-16, 0, 0] }, bow: { chest: [2, 0, 0], armL: [4, 0, 15], foreL: [-16, 0, 0], handL: [34, 0, 0], armR: [2, 0, -11], foreR: [-16, 0, 0] } };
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
M.smash = M.mace1; M.lathi1 = M.spear3; M.lathi2 = { w: { ...M.sword2.w, foreR: [-40, 0, 0], handR: [60, 0, 0] }, s: { ...M.sword2.s, handR: [66, 0, 0] } }; M.lathi3 = M.mace1; M.lathiH = M.swordH;
/** What the body does besides walking and fighting. */
const ACT: Record<string, Pose> = {
  stumble: { spine: [42, 0, 8], chest: [16, 10, 0], head: [-22, 0, 0], armL: [-74, 0, 34], armR: [-60, 0, -44], foreL: [-20, 0, 0], foreR: [-26, 0, 0], thighL: [-62, 0, 6], shinL: [50, 0, 0], thighR: [28, 0, -4], shinR: [44, 0, 0] },
  carry: { spine: [9, 0, 0], head: [6, -8, 0], armR: [-128, 8, -22], foreR: [-86, 0, 0], armL: [-116, -6, 26], foreL: [-92, 0, 0] },
  pot: { armR: [-168, 0, -24], foreR: [-34, 0, 0], armL: [2, 0, 12], foreL: [-16, 0, 0] },
  climb: { spine: [14, 0, 0], head: [-26, 0, 0], armL: [-158, 0, 14], foreL: [-24, 0, 0], armR: [-158, 0, -14], foreR: [-24, 0, 0], thighL: [-50, 0, 6], shinL: [80, 0, 0], thighR: [4, 0, -4], shinR: [40, 0, 0] },
  stack: { spine: [0, 0, 0], chest: [-2, 0, 0], armL: [-150, 0, 34], foreL: [-46, 0, 0], armR: [-150, 0, -34], foreR: [-46, 0, 0] },
  drive: { spine: [4, 0, 0], thighL: [-80, 14, 0], shinL: [74, 0, 0], thighR: [-80, -14, 0], shinR: [74, 0, 0], armL: [-46, -6, 8], foreL: [-40, 0, 0], armR: [-46, 6, -8], foreR: [-40, 0, 0] },
  ride: { spine: [10, 0, 0], thighL: [-62, 34, 14], shinL: [70, 0, 0], thighR: [-62, -34, -14], shinR: [70, 0, 0], armL: [-44, -8, 6], foreL: [-44, 0, 0], armR: [-44, 8, -6], foreR: [-44, 0, 0] },
  held: { spine: [-6, 0, 0], head: [-6, 40, 0], thighL: [-70, 20, 14], shinL: [60, 0, 0], thighR: [-70, -20, -14], shinR: [60, 0, 0], armL: [-60, 0, 70], foreL: [-20, 0, 0], armR: [-10, 0, -20], foreR: [-60, 0, 0] },
};
M.push = { w: { chest: [0, -40, 0], armR: [-20, -30, -20], foreR: [-90, 0, 0] }, s: { chest: [14, 34, 0], armR: [-80, 10, 0], foreR: [-30, 0, 0] } };
M.bash = { w: { chest: [0, 40, 0], armL: [-20, 30, 20], foreL: [-90, 0, 0], ...legsIn }, s: { chest: [14, -34, 0], armL: [-80, -10, 0], foreL: [-46, 0, 0], ...legsOut } };
/** A running leap: push off, fly with the front knee high, reach for the ground. */
const LEAP: Pose[] = [
  { spine: [16, 0, 0], chest: [6, -14, 0], head: [-14, 0, 0], armL: [-62, 0, 10], foreL: [-86, 0, 0], armR: [48, 0, -16], foreR: [-80, 0, 0], thighL: [34, 0, 2], shinL: [16, 0, 0], footL: [42, 0, 0], thighR: [-76, 0, -3], shinR: [84, 0, 0], footR: [0, 0, 0] },
  { spine: [20, 0, 0], chest: [8, 0, 0], head: [-18, 0, 0], armL: [-46, 0, 46], foreL: [-46, 0, 0], armR: [-20, 0, -52], foreR: [-50, 0, 0], thighL: [6, 0, 5], shinL: [104, 0, 0], footL: [30, 0, 0], thighR: [-88, 0, -5], shinR: [58, 0, 0], footR: [6, 0, 0] },
  { spine: [18, 0, 0], chest: [6, 10, 0], head: [-12, 0, 0], armL: [16, 0, 40], foreL: [-60, 0, 0], armR: [-34, 0, -44], foreR: [-50, 0, 0], thighL: [-14, 0, 3], shinL: [88, 0, 0], footL: [30, 0, 0], thighR: [-42, 0, -3], shinR: [20, 0, 0], footR: [14, 0, 0] }];
const SKID: Pose = { hips: [-16, 0, 0], spine: [-24, 12, 0], chest: [14, 8, 0], neck: [10, 0, 0], head: [16, -10, 0], armL: [44, 0, 30], foreL: [-12, 0, 0], armR: [-66, 0, -28], foreR: [-30, 0, 0], thighL: [-66, 4, 6], shinL: [8, 0, 0], footL: [-6, 0, 0], thighR: [-76, -20, -10], shinR: [112, 0, 0], footR: [20, 0, 0] };
const D = Math.PI / 180, E = new THREE.Euler(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), m0 = new THREE.Matrix4(), ID = new THREE.Quaternion();
const cache = new WeakMap<[number, number, number], THREE.Quaternion>(); const quat = (a: [number, number, number]) => cache.get(a) ?? cache.set(a, new THREE.Quaternion().setFromEuler(E.set(a[0] * D, a[1] * D, a[2] * D, 'YXZ'))).get(a)!;
const eo = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3), ei = (t: number) => t * t;
const stick = (rad: number, len: number, col: number, off = 0) => { const g = new THREE.CylinderGeometry(rad, rad, len, 6); g.translate(0, off, 0); const c = new THREE.Color(col), a = new Float32Array(g.attributes.position.count * 4); for (let i = 0; i < a.length; i += 4) a.set([c.r, c.g, c.b, 1], i); g.setAttribute('color', new THREE.BufferAttribute(a, 4)); return g; };
export interface Models { chars: Map<string, THREE.SkinnedMesh>; props: Map<string, THREE.BufferGeometry> }
/** Hands free: the weapon hangs at the hip or across the back. */
const FREE: Pose = { chest: [2, 0, 0], armR: [2, 0, -10], foreR: [-16, 0, 0], armL: [2, 0, 10], foreL: [-16, 0, 0] };
/** How people speak with their hands. */
const SAY: Record<Exclude<Gesture, ''>, (t: number) => Pose> = {
  point: () => ({ chest: [4, -10, 0], armR: [-78, 8, -6], foreR: [-10, 0, 0], handR: [6, 0, 0], armL: [4, 0, 12] }),
  refuse: (t) => ({ head: [4, 16 * Math.sin(t * 7) * Math.exp(-t * 0.9), 0], armR: [-52, 24, -8], foreR: [-58, 0, 0], handR: [-46, 0, 0] }),
  namaste: () => ({ spine: [12, 0, 0], head: [16, 0, 0] }),
  fear: (t) => ({ spine: [-8, 0, 0], chest: [6, 0, 0], head: [-4, 10 * Math.sin(t * 2.3), 0], armL: [-46, -20, 8], foreL: [-96, 0, 0], armR: [-46, 20, -8], foreR: [-96, 0, 0] }),
  laugh: (t) => ({ spine: [-10 + 3 * Math.sin(t * 13), 0, 0], chest: [-6, 0, 0], head: [-14 + 3 * Math.sin(t * 13), 0, 0], armL: [-18, -18, 4], foreL: [-78, 0, 0] }),
  think: () => ({ head: [8, -12, 4], chest: [4, 0, 0], armR: [-44, 26, 0], foreR: [-126, 0, 0], armL: [-22, -34, 0], foreL: [-84, 0, 0] }),
  angry: (t) => ({ spine: [10, 0, 0], chest: [10, -8, 0], head: [2, 6 * Math.sin(t * 5), 0], armR: [-46 - 14 * Math.sin(t * 6), 0, -12], foreR: [-66, 0, 0], armL: [16, 0, 20], foreL: [-34, 0, 0] }),
  sad: () => ({ spine: [12, 0, 0], chest: [8, 0, 0], neck: [12, 0, 0], head: [20, 0, 0], armL: [-4, 0, 6], armR: [-4, 0, -6] }),
  give: () => ({ spine: [8, 0, 0], armR: [-54, 6, -4], foreR: [-32, 0, 0], handR: [-14, 0, 0], armL: [-54, -6, 4], foreL: [-32, 0, 0] }),
  hush: () => ({ spine: [14, 0, 0], head: [6, 0, 0], armR: [-56, 30, 0], foreR: [-122, 0, 0], armL: [-12, 0, 10] }),
  proud: () => ({ spine: [-6, 0, 0], chest: [-10, 0, 0], head: [-6, 0, 0], armL: [16, 0, 34], foreL: [-84, 0, 0], armR: [16, 0, -34], foreR: [-84, 0, 0] }),
};
const HOLD: Record<string, [string, string | null]> = { player: ['sword', null], bandit: ['sword', null], shield: ['spear', 'shield'], archer: ['', 'bow'], student: ['staff', null], guru: ['staff', null], nayak: ['sword', null], guard: ['spear', null], sainik: ['sword', null], cowherd: ['staff', null], smith: ['hammer', null], farmer: ['hoe', null], boatman: ['staff', null], sardar: ['mace', null], vanya: ['', 'bow'] };
const GRIP: Record<string, string> = { archer: 'bow', shield: 'shield', student: 'spear', guard: 'spear', cowherd: 'spear', boatman: 'spear', smith: 'mace', farmer: 'mace', sardar: 'mace', vanya: 'bow' }, SIZE: Record<string, number> = { shield: 1.2, child: 0.74, aruna: 0.84, nayak: 1.26, sardar: 1.4, vanya: 1.04 };
const TIERED = ['sword', 'mace', 'spear', 'bow'], ARMS = ['sword', 'mace', 'spear', 'bow', 'lathi'];
/** The coloured parts of the hero: model name and colour. */
export function parts(l: Look): [string, string][] { const o: [string, string][] = [['h_body', SKINS[l.skin]], [`h_face${l.face + 1}`, SKINS[l.skin]], [`h_eyes${l.face + 1}`, ''], [`h_brow${l.face + 1}`, HAIRS[l.hairc]]]; if (l.hair) o.push([`h_hair${l.hair}`, HAIRS[l.hairc]]); if (l.beard) o.push([`h_beard${l.beard}`, HAIRS[l.hairc]]); if (l.tilak) o.push([`h_tilak${l.tilak}`, '']); for (const s of SLOTS) { const p = l.wear[s]; if (p) o.push([`w_${p}`, PIECES[p].dye ? DYES[dyeOf(l, p)] : '']); } return o; }
export class Rig {
  group = new THREE.Group(); mesh: THREE.SkinnedMesh; bones: THREE.Bone[] = []; right = new Map<string, THREE.Mesh>(); left = new Map<string, THREE.Mesh>(); target = BONES.map(() => new THREE.Quaternion()); phase = 0; lean = 0; y = 0; spin = 0; tip = new THREE.Vector3(); base = new THREE.Vector3(); sway = 0; swayV = 0; lastF = 0; string: THREE.Line; nock: THREE.Mesh; hold = ''; mat: THREE.Material; look = 0; seed: number; hung = new Map<string, THREE.Mesh>(); worn = ''; /** what the hands are saying, and for how long */ gest: Gesture = ''; gestT = 0; carry: string;
  constructor(public kind: string, private m: Models, seed = 0, body = kind) {
    this.carry = kind === 'player' ? 'sword' : (GRIP[kind] ?? 'sword');
    this.seed = seed; const src = (m.chars.get(kind === 'player' ? 'h_body' : body) ?? m.chars.get('bandit'))!; const map = new Map<THREE.Object3D, THREE.Bone>(); this.mat = material({ rim: 0.75, skin: true, flash: true, rough: 0.72, tint: kind === 'player' });
    for (const b of src.skeleton.bones) { const c = new THREE.Bone(); c.name = b.name; c.position.copy(b.position); c.quaternion.identity(); map.set(b, c); } for (const b of src.skeleton.bones) { const p = map.get(b.parent!); if (p) p.add(map.get(b)!); else this.group.add(map.get(b)!); }
    this.mesh = new THREE.SkinnedMesh(src.geometry, this.mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.group.add(this.mesh); this.bones = BONES.map((n) => [...map.values()].find((b) => b.name === n)!); this.group.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(src.skeleton.bones.map((b) => map.get(b)!)), new THREE.Matrix4()); this.group.scale.setScalar(SIZE[kind] ?? 1.12);
    const put = (name: string, hand: Bone, set: Map<string, THREE.Mesh>, rx: number, off = 0) => { const k = new THREE.Mesh(m.props.get(name)!, this.mat); k.castShadow = true; k.rotation.x = rx; k.position.set(0, -0.06, off); this.bones[ix[hand]].add(k); k.visible = false; set.set(name, k); };
    if (kind === 'player') { for (const n of ['sword', 'mace', 'spear', 'lathi']) put(n, 'handR', this.right, Math.PI / 2); put('bow', 'handL', this.left, Math.PI / 2); const wear = (n: string, b: Bone, p: [number, number, number], r: [number, number, number]) => { const k = new THREE.Mesh(m.props.get(n)!, this.mat); k.castShadow = true; k.position.set(...p); k.rotation.set(...r); k.visible = false; this.bones[ix[b]].add(k); this.hung.set(n, k); }; wear('sword', 'hips', [0.2, 0.06, 0.1], [Math.PI + 0.62, 0, 0.1]); wear('mace', 'chest', [0.2, -0.12, -0.2], [0, 0, 0.6]); wear('spear', 'chest', [0.12, 0.02, -0.2], [0, 0, 0.42]); wear('lathi', 'chest', [0.02, 0.1, -0.2], [0, 0, 0.5]); wear('bow', 'chest', [0.02, 0.12, -0.21], [0, 0, 0.7]); } else { const [r, l] = HOLD[kind] ?? ['', null]; if (r) put(r, 'handR', this.right, Math.PI / 2); if (l) put(l, 'handL', this.left, l === 'shield' ? 1.92 : Math.PI / 2, l === 'shield' ? 0.05 : 0); }
    this.string = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), new THREE.LineBasicMaterial({ color: 0xfff0cc })); this.string.frustumCulled = false; this.nock = new THREE.Mesh(m.props.get('arrow')!, this.mat); this.nock.rotation.x = Math.PI / 2; this.nock.visible = false; const bow = this.left.get('bow'); if (bow) bow.add(this.string, this.nock);
    for (const s of [this.right, this.left]) for (const k of s.values()) k.visible = kind !== 'player'; this.show(kind === 'player' ? 'sword' : '');
  }
  /** Swaps in better weapons and armour as the player buys them. */
  gear(tier: number[]) { TIERED.forEach((n, i) => { const k = (this.right.get(n) ?? this.left.get(n))!, g = this.m.props.get(tier[i] > 1 ? n + tier[i] : n)!; if (k.geometry !== g) k.geometry = g; const u = this.hung.get(n); if (u && u.geometry !== g) u.geometry = g; }); }
  private dressed = ''; private suit = new Map<string, { mesh: THREE.SkinnedMesh; mat: THREE.Material }>();
  /** Puts the hero's face, hair and clothes on the skeleton. Cheap when nothing changed. */
  dress(l: Look) {
    const want = parts(l), key = want.join(); if (key === this.dressed) return; this.dressed = key; for (const k of this.suit.values()) k.mesh.visible = false; this.mesh.visible = false; const byName = new Map(this.mesh.skeleton.bones.map((b) => [b.name, b]));
    for (const [n, col] of want) { let k = this.suit.get(n); if (!k) { const src = this.m.chars.get(n); if (!src) throw new Error('missing piece ' + n); const mat = material({ rim: 0.6, skin: true, flash: true, rough: 0.74, tint: true }); (mat as any).own.uFlash = (this.mat as any).own.uFlash; const mesh = new THREE.SkinnedMesh(src.geometry, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; this.group.add(mesh); const same = src.skeleton.bones.every((b, i) => b.name === this.mesh.skeleton.bones[i]?.name); mesh.bind(same ? this.mesh.skeleton : new THREE.Skeleton(src.skeleton.bones.map((b) => byName.get(b.name)!), src.skeleton.boneInverses.map((q) => q.clone())), new THREE.Matrix4()); k = { mesh, mat }; this.suit.set(n, k); } k.mesh.visible = true; (k.mat as any).own.uTint.value.set(col || '#ffffff'); }
  }
  /** jump, stumble, carry, pot, drive: held on top of the walk while set. */
  act = ''; /** 0 when a leap begins, 1 when it lands */ air = 0; private land = 0; private bank = 0; /** how hard the reins are pulled */ rein = 0; private actK = 0; private actWas = '';
  private wear(w: string) { if (w === this.worn) return; this.worn = w; for (const [n, k] of this.hung) k.visible = n === w; }
  /** Adds what the hands say to a pose; returns where folded hands meet, if they do. */
  private speak(dt: number): [number, number, number] | null { if (!this.gest) { this.gestT = 0; return null; } this.gestT += dt; const t = this.gestT, w = smooth(0, 0.3, t) * (1 - smooth(2.6, 3.3, t) * (['sad', 'fear', 'proud', 'think'].includes(this.gest) ? 0.45 : 1)); this.put(SAY[this.gest](t), w); return this.gest === 'namaste' && w > 0.35 ? [0.02, 1.3, 0.28] : null; }
  private fold(c: [number, number, number]) { v0.set(...c); this.group.localToWorld(v0); this.reach('L', v0, 1); v0.set(-c[0], c[1], c[2]); this.group.localToWorld(v0); this.reach('R', v0, 1); }
  show(w: string) { if (this.kind !== 'player' || w === this.hold) return; this.hold = w; for (const s of [this.right, this.left]) for (const [n, k] of s) k.visible = n === w; }
  private put(p: Pose, w: number) { if (w > 0) for (const b in p) this.target[ix[b as Bone]].slerp(quat(p[b as Bone]!), w); }
  private rot(b: Bone, x: number, y = 0, z = 0) { this.target[ix[b]].multiply(q0.setFromEuler(E.set(x, y, z, 'YXZ'))); }
  /** f: live fighter. x/z/face: interpolated placement. */
  update(f: Fighter, x: number, y: number, z: number, face: number, dt: number, time: number, ease = 0, away = false, hang = false) {
    const w = this.kind === 'player' ? ARMS[f.weapon] : this.carry; if (this.kind !== 'player') this.show(''); for (const t of this.target) t.identity(); let dip = 0, hop = 0, spin = 0, rate = 22;
    const sp = Math.hypot(f.vx, f.vz), run = clamp(sp / 5, 0, 1.1), rel = sp > 0.15 ? wrap(Math.atan2(f.vx, f.vz) - face) : 0, back = Math.abs(rel) > 1.9, yaw = clamp(back ? wrap(rel + Math.PI) : rel, -1.05, 1.05), act = f.st !== 'move'; const calm = f.ai ? !f.ai.alert : f.comboT <= 0 && f.st === 'move';
    this.phase += dt * (back ? -1 : 1) * (sp < 0.15 ? 0 : (sp / stride(sp, this.group.scale.x)) * Math.PI * 2); const t = time + this.seed;
    const free = away && this.kind === 'player' && f.st === 'move'; if (free) this.put(FREE, 1); else this.put(GUARD[w], calm && run > 0.5 ? 0.55 : calm ? 0.62 : 1); // relaxed carry between fights
    if (ease > 0 && f.st === 'move' && !free) this.put(EASE[w], ease); if (this.kind === 'player') { this.show(away ? '' : w); this.wear(away && hang ? w : ''); }
    if (run > 0.03) { dip = this.legs(sp, yaw, back ? -0.3 : 1, free ? 1 : calm && w !== 'bow' ? 0.75 : 0, free || calm ? 1 : 0.25); rate = 55; }
    else { const b = Math.sin(t * 2.1); this.rot('spine', 0.02 * b, 0, 0); this.rot('chest', 0.02 * b, 0, 0); this.rot('armL', 0, 0, 0.03 * b); this.rot('armR', 0, 0, -0.03 * b); this.rot('head', -0.02 * b, Math.sin(t * 0.63) * (calm ? 0.28 : 0.06), 0); this.rot('thighL', calm ? -0.03 : -0.24, 0.12, 0.09); this.rot('thighR', calm ? 0.05 : 0.18, -0.14, -0.1); this.rot('shinL', calm ? 0.04 : 0.34, 0, 0); this.rot('shinR', calm ? 0.02 : 0.24, 0, 0); this.rot('footR', calm ? 0 : -0.2, 0, 0); dip = (calm ? 0 : -0.055) + 0.008 * b;
      if (calm) { // the weight goes slowly from one leg to the other; the free knee bends, the shoulders answer
        const s = Math.max(-1, Math.min(1, Math.sin(t * 0.42) * 2.6)), L = Math.max(0, s), R = Math.max(0, -s), slow = Math.sin(t * 1.35); this.rot('hips', 0, 0.07 * s, 0.055 * s); this.rot('spine', 0.03 + 0.02 * slow, -0.05 * s, -0.075 * s); this.rot('chest', 0.025 * slow, -0.05 * s, 0.03 * s); this.rot('thighL', -0.2 * L, 0.1 * L, -0.055 * s + 0.05 * L); this.rot('thighR', -0.2 * R, -0.1 * R, -0.055 * s - 0.05 * R); this.rot('shinL', 0.34 * L, 0, 0); this.rot('shinR', 0.34 * R, 0, 0); this.rot('footL', -0.14 * L, 0, 0); this.rot('footR', -0.14 * R, 0, 0); if (free) { this.rot('armL', 0.05 * s + 0.03 * slow, 0, 0.03); this.rot('armR', -0.05 * s + 0.03 * slow, 0, -0.03); this.rot('foreL', -0.16 - 0.04 * slow, 0, 0); this.rot('foreR', -0.16 - 0.04 * slow, 0, 0); } dip -= 0.008; } }
    if (this.act) { if (this.act !== this.actWas) this.actK = 0; this.actWas = this.act; } this.actK = clamp(this.actK + (this.act ? dt * 7 : -dt * 7), 0, 1); if (this.actK > 0 && f.st === 'move') { if (this.actWas === 'jump') this.leap(this.actK); else this.put(this.actWas === 'slide' ? SKID : ACT[this.actWas], this.actK); if (this.act === 'jump') { rate = 30; dip = 0; this.land = 1; } if (this.act === 'drive') dip = 0; if (this.actWas === 'slide') { dip = -0.74 * this.actK; rate = 30; } if (this.act === 'ride' && this.rein) this.put({ spine: [-14 * this.rein, 0, 0], armL: [-34, -8, 6], foreL: [-78, 0, 0], armR: [-34, 8, -6], foreR: [-78, 0, 0] }, Math.min(1, this.rein)); } if (this.act !== 'jump' && this.land > 0) { this.land = Math.max(0, this.land - dt * 4.5); const q = Math.sin(Math.PI * this.land); this.rot('spine', 0.22 * q, 0, 0); dip -= 0.09 * q; } if (this.kind === 'player') this.pot(this.act === 'pot');
    let ik = 0, draw = -1; const pal = f.st === 'move' && run < 0.03 ? this.speak(dt) : null;
    if (f.atk && M[f.atk.id] && (f.st === 'wind' || f.st === 'hold' || f.st === 'strike' || f.st === 'recover')) {
      const m = M[f.st === 'hold' ? w + 'H' : f.atk.id] ?? M[f.atk.id], k = clamp(f.t / f.dur, 0, 1); rate = 60;
      if (f.st === 'wind') { const e = eo(k); this.put(m.w, e); dip += (m.dip?.[0] ?? 0) * e; if (f.team === 1 && k > 0.8) this.rot('chest', 0, -0.12, 0); }
      else if (f.st === 'hold') { this.put(m.w, 1); dip += m.dip?.[0] ?? 0; const j = Math.sin(time * 70) * 0.012 * Math.min(1, k); this.rot('armR', j, j, 0); }
      else if (f.st === 'strike') { const e = ei(Math.min(1, k * 1.25 + 0.12)); this.put(m.w, 1); this.put(m.s, Math.min(1, e)); dip += (m.dip?.[0] ?? 0) * (1 - e) + (m.dip?.[1] ?? 0) * e; spin = (m.spin ?? 0) * eo(k) * D; hop = (m.hop ?? 0) * Math.sin(Math.PI * clamp(k, 0, 1)); }
      else { const e = smooth(0.35, 1, k); this.put(m.s, 1 - e); dip += (m.dip?.[1] ?? 0) * (1 - e); rate = 34; }
    }
    if (f.st === 'block' && w !== 'shield') { const j = eo(f.t / 0.08); this.put(w === 'spear' || w === 'lathi' ? { chest: [6, 10, 0], armR: [-60, 20, -30], foreR: [-50, 0, 0], handR: [60, 40, 60], armL: [-70, 10, 20], foreL: [-46, 0, 0], ...legsIn } : { chest: [8, 16, 0], armR: [-72, 30, 0], foreR: [-66, 0, 0], handR: [46, 0, 62], armL: [-50, -30, 0], foreL: [-90, 0, 0], ...legsIn }, j); dip -= 0.07 * j; rate = 50; }
    if (f.st === 'block' && w === 'shield') { this.put({ chest: [10, 6, 0], armL: [-58, -16, 6], foreL: [-52, -22, 0] }, 1); dip -= 0.06; }
    const drawing = f.st === 'draw' || (this.kind === 'archer' && f.st === 'wind'); if (drawing) { const k = f.st === 'draw' ? f.draw : clamp(f.t / f.dur, 0, 1); draw = eo(k); const e = eo(f.t / 0.14); this.put({ spine: [0, -22, 0], chest: [0, -46, 0], neck: [0, 28, 0], head: [0, 34, 0], armL: [-88, 66, 0], foreL: [-3, 0, 0], handL: [0, 0, 0], armR: [-86, 10, 0], foreR: [-60, 0, 0], ...legsIn }, e); this.rot('hips', 0, 0, 0); rate = 40; if (draw > 0.98) this.rot('armL', Math.sin(time * 60) * 0.006, 0, 0); }
    else if (w === 'bow' && f.st === 'recover') { this.put({ spine: [0, -22, 0], chest: [0, -46, 0], neck: [0, 28, 0], head: [0, 34, 0], armL: [-88, 66, 0], armR: [-60, -70, 0], foreR: [-30, 0, 0] }, 1 - smooth(0.4, 1, f.t / f.dur)); rate = 50; }
    if (f.st === 'dodge') { const k = f.t / f.dur, a = Math.sin(Math.PI * clamp(k * 1.05, 0, 1)); this.put({ spine: [34, 0, 0], chest: [30, 0, 0], head: [-20, 0, 0], armL: [30, 0, 30], armR: [40, 0, -30], foreL: [-50, 0, 0], foreR: [-40, 0, 0], thighL: [-78, 0, 0], shinL: [80, 0, 0], thighR: [30, 0, 0], shinR: [50, 0, 0] }, a); dip -= 0.34 * a; rate = 44; }
    if (f.st === 'stagger') { const a = 1 - smooth(0.5, 1, f.t / f.dur), wob = f.dur > 1 ? Math.sin(time * 7) * 8 : 0; this.put({ spine: [-14, 0, wob], chest: [-20, 22, wob], head: [-16, -10, 0], armL: [20, 0, 50], armR: [10, 0, -52], foreL: [-50, 0, 0], foreR: [-40, 0, 0], thighL: [-20, 0, 8], shinL: [34, 0, 0], thighR: [20, 0, -8], shinR: [30, 0, 0] }, a); dip -= 0.1 * a; rate = 40; }
    if (this.act === 'ride' && act) { this.put({ hips: [0, 0, 0], thighL: ACT.ride.thighL, shinL: ACT.ride.shinL, thighR: ACT.ride.thighR, shinR: ACT.ride.shinR, footL: [0, 0, 0], footR: [0, 0, 0] }, 1); dip = 0; spin = 0; hop = 0; } if (this.act === 'ride') dip = 0;
    let fall = 0; if (f.st === 'dead') { fall = eo(f.t / 0.55); this.put({ spine: [-6, 0, 6], chest: [-8, 14, 0], head: [-14, 30, 0], armL: [-40, 0, 78], armR: [10, 0, -84], foreL: [-30, 0, 0], foreR: [-20, 0, 0], handR: [96, 0, 0], thighL: [-24, 10, 16], shinL: [40, 0, 0], thighR: [6, 0, -14], shinR: [14, 0, 0] }, fall); rate = 30; }
    if (this.kind !== 'player' && f.flash > 0.01 && f.st !== 'dead') this.rot('chest', -0.25 * f.flash, 0.15 * f.flash, 0);
    // cloth tail lags behind movement
    const pull = clamp(sp * 0.16, 0, 0.95) * (Math.abs(rel) < 1.6 ? 1 : 0.25) + 0.05 * Math.sin(t * 3.1); this.swayV += ((pull - this.sway) * 60 - this.swayV * 9) * dt; this.sway = clamp(this.sway + this.swayV * dt, -0.2, 1.3); this.rot('sash', this.sway, wrap(this.lastF - face) * 2, 0); const spun = dt > 0 ? wrap(face - this.lastF) / dt : 0; this.bank += ((f.st === 'move' && Math.abs(spun) < 14 ? clamp(-spun * sp * 0.016, -0.26, 0.26) : 0) - this.bank) * (1 - Math.exp(-dt * 7)); this.lastF = face;
    const k = 1 - Math.exp(-dt * rate); this.bones.forEach((b, i) => b.quaternion.slerp(this.target[i], k)); this.y += (dip - this.y) * k; const hips = this.bones[ix.hips]; hips.position.y = 0.94 + this.y; 
    const sink = f.st === 'dead' && f.team === 1 ? smooth(3, 5, f.gone) * 0.9 : 0; this.group.position.set(x, y + hop - sink + 0.12 * fall, z); this.group.rotation.set(-Math.PI / 2 * 0.97 * fall, face + spin, this.act === 'ride' || this.act === 'drive' ? 0 : this.bank * (1 - fall), 'YXZ'); this.group.updateMatrixWorld(true);
    // left hand finds the shaft
    const two = (w === 'mace' || w === 'spear' || (w === 'lathi' && f.atk?.id !== 'lathi2' && f.atk?.id !== 'lathiH')) && f.st !== 'dead' && f.st !== 'stagger' && f.st !== 'dodge' && !(calm && f.st === 'move'), W = this.right.get(this.kind === 'player' ? w : (HOLD[this.kind]?.[0] ?? '')); ik = two && !free && this.kind !== 'smith' && W && this.kind !== 'student' ? 1 : 0;
    if (pal) this.fold(pal);
    if (ik) { v0.set(0, w === 'mace' ? 0.26 : w === 'lathi' ? 0.42 : 0.52, 0); W!.localToWorld(v0); this.reach('L', v0, 1); }
    if (draw >= 0) { const bow = this.left.get('bow')!; v0.set(0, 0, -0.2 - 0.42 * draw); bow.localToWorld(v0); this.reach('R', v0, 1); }
    if (w === 'bow') { const p = this.string.geometry.attributes.position as THREE.BufferAttribute; p.setXYZ(0, 0, 0.72, -0.2); p.setXYZ(1, 0, 0, -0.2 - 0.42 * Math.max(0, draw)); p.setXYZ(2, 0, -0.72, -0.2); p.needsUpdate = true; this.nock.visible = draw >= 0; this.nock.position.set(0.02, 0, 0.2 - 0.42 * Math.max(0, draw)); }
    if (W) { this.tip.set(0, w === 'mace' ? 0.8 : w === 'sword' ? 0.88 : w === 'lathi' ? 1.05 : 1.4, 0); this.base.set(0, w === 'spear' ? 1.12 : 0.25, 0); W.localToWorld(this.tip); W.localToWorld(this.base); }
    const fl = (this.mat as any).own.uFlash.value as THREE.Color; if (f.flash > 0) { const a = f.flash * f.flash; if (f.team === 0) fl.setRGB(0.9 * a, 0.08 * a, 0.03 * a); else fl.setRGB(0.5 * a, 0.36 * a, 0.18 * a); } else fl.setRGB(0, 0, 0);
  }
  private pot(on: boolean) { if (on && !this.headUp) { this.headUp = new THREE.Mesh(this.m.props.get('pot1')!, material({ rim: 0.4 })); this.headUp.castShadow = true; this.headUp.position.y = 0.3; this.bones[ix.head].add(this.headUp); } if (this.headUp) this.headUp.visible = on; }
  tools: Record<string, THREE.Mesh> = {}; headUp: THREE.Mesh | null = null; beat = 0;
  /** A hand tool, made the first time it is needed. */
  private tool(n: string, hand: Bone, rx = Math.PI / 2, y = -0.06, z = 0) { let k = this.tools[n]; if (!k) { const g = n === 'rod' ? stick(0.012, 2.1, 0x7a4a22, 0.75) : n === 'flute' ? stick(0.016, 0.42, 0xd8a24a) : this.m.props.get(n)!; k = this.tools[n] = new THREE.Mesh(g, this.mat); k.castShadow = true; k.rotation.x = rx; k.position.set(0, y, z); this.bones[ix[hand]].add(k); } k.visible = true; return k; }
  /** Village life: the same skeleton, posed for work, rest and talk. `beat` is 1 on the tick a tool lands. */
  folk(act: string, sp: number, x: number, y: number, z: number, face: number, dt: number, time: number, o: { bed?: boolean; hurry: boolean; talk: boolean; pot: boolean }) {
    if (!['bandit', 'nayak', 'vanya'].includes(this.kind)) for (const s of [this.right, this.left]) for (const k of s.values()) k.visible = false; for (const k in this.tools) this.tools[k].visible = false; for (const t of this.target) t.identity(); const t = time * 1 + this.seed * 7.3, b = Math.sin(t * 2); let dip = 0.006 * b, rate = 12, hop = 0, spin = 0, lie = false, two: THREE.Mesh | null = null, twoAt = 0.4, clasp: [number, number, number] | null = null; this.beat = 0;
    const sit = (): Pose => ({ spine: [6, 0, 0], thighL: [-84, 46, 0], shinL: [104, 0, 0], footL: [20, 0, 0], thighR: [-84, -46, 0], shinR: [104, 0, 0], footR: [20, 0, 0] });
    if (act === 'walk') {
this.phase += dt * (sp < 0.1 ? 0 : (sp / stride(sp, this.group.scale.x)) * Math.PI * 2); if (sp > 0.1) { dip = this.legs(sp, 0, 1, 1, 1); rate = 55; }
      if (this.kind === 'guard') { this.tool('spear', 'handR'); this.put({ armR: [-14, 0, -12], foreR: [-62, 0, 0], handR: [-14, 0, 0] }, 1); }
    } else {
      this.rot('head', -0.02 * b, Math.sin(t * 0.47) * 0.3, 0); this.put({ armL: [2, 0, 9], armR: [2, 0, -9], foreL: [-16, 0, 0], foreR: [-16, 0, 0], thighL: [0, 6, 4], thighR: [0, -8, -5] }, 1); this.rot('chest', 0.02 * b, 0, 0);
      const cyc = (per: number) => (t / per) % 1, hit = (per: number, k: number) => { const u = cyc(per); if (this.lastU < k && u >= k && u - this.lastU < 0.5) this.beat = 1; this.lastU = u; return u; };
      switch (act) {
        case 'hoe': { const u = hit(1.9, 0.52), up = u < 0.4 ? smooth(0, 0.4, u) : 1 - smooth(0.4, 0.52, u), k = this.tool('hoe', 'handR'); this.put({ spine: [16 + 22 * (1 - up), 0, 0], chest: [12, 0, 0], head: [6, 0, 0], armR: [-58 - 82 * up, 6, -4], foreR: [-34, 0, 0], handR: [18, 0, 0], thighL: [-26, 0, 8], shinL: [30, 0, 0], thighR: [14, 0, -8], shinR: [18, 0, 0] }, 1); two = k; twoAt = 0.42; dip -= 0.09; rate = 26; break; }
        case 'hammer': { const u = hit(1.05, 0.44), up = u < 0.34 ? smooth(0, 0.34, u) : 1 - smooth(0.34, 0.44, u); this.tool('hammer', 'handR'); this.put({ spine: [16, 0, 0], chest: [10, -10 + 16 * (1 - up), 0], head: [12, 0, 0], armR: [-34 - 96 * up, 0, -6], foreR: [-46 - 30 * up, 0, 0], handR: [20, 0, 0], armL: [-46, -12, 8], foreL: [-38, 0, 0], thighL: [-20, 0, 8], shinL: [22, 0, 0], thighR: [12, 0, -8], shinR: [14, 0, 0] }, 1); dip -= 0.05; rate = 30; break; }
        case 'sweep': { const s = Math.sin(t * 2.6), k = this.tool('broom', 'handR'); this.put({ spine: [26, s * 16, 0], chest: [8, s * 12, 0], armR: [-40, s * 18, 0], foreR: [-40, 0, 0], handR: [112, 0, 0] }, 1); two = null; void k; dip -= 0.05; break; }
        case 'stir': this.tool('ladle', 'handR'); this.put({ ...sit(), spine: [18, 0, 0], armR: [-44 + 10 * Math.sin(t * 2.4), 14 * Math.cos(t * 2.4), 0], foreR: [-38, 0, 0], handR: [120, 0, 0], armL: [-30, 0, 12], foreL: [-40, 0, 0] }, 1); dip -= 0.74; break;
        case 'wheel': this.put({ ...sit(), spine: [24, 0, 0], head: [10, 0, 0] }, 1); clasp = [0.11, 0.5 + 0.04 * Math.sin(t * 1.3), 0.5]; dip -= 0.74; break;
        case 'sit': this.put({ ...sit(), armL: [-34, 0, 16], foreL: [-34, 0, 0], armR: [-34, 0, -16], foreR: [-34 - (o.talk ? 40 * Math.max(0, Math.sin(t * 1.7)) : 0), 0, 0] }, 1); dip -= 0.74; break;
        case 'pray': this.put({ spine: [6, 0, 0], head: [14, 0, 0] }, 1); clasp = [0.02, 1.32, 0.27]; break;
        case 'fish': this.tool('rod', 'handR'); this.put({ ...sit(), armR: [-44, -8, 0], foreR: [-40, 0, 0], handR: [44 + 3 * Math.sin(t * 0.9), 0, 0], armL: [-34, 0, 14], foreL: [-40, 0, 0] }, 1); dip -= 0.74; break;
        case 'flute': this.tool('flute', 'handR', 0, 0, 0.02).rotation.set(0, 0, Math.PI / 2); this.put({ head: [4, -14, 6], chest: [0, 6 * Math.sin(t * 1.1), 0] }, 1); clasp = [0.1, 1.44, 0.2]; break;
        case 'guard': this.tool('spear', 'handR'); this.put({ armR: [-14, 0, -14], foreR: [-64, 0, 0], handR: [-12, 0, 0], armL: [6, 0, 10] }, 1); break;
        case 'light': this.tool('lamp', 'handR'); this.put({ armR: [-70, 0, 0], foreR: [-34, 0, 0], handR: [14, 0, 0] }, 1); break;
        case 'pick': { const e = smooth(-0.2, 0.5, Math.sin(t * 0.8)); this.tool('basket', 'handL', 0, -0.1, 0.06); this.put({ spine: [20 + 34 * e, 0, 0], chest: [10 * e, 0, 0], armR: [-30 - 40 * e, 0, 0], foreR: [-20, 0, 0], armL: [-24, 0, 14], foreL: [-62, 0, 0], handL: [84, 0, 0], thighL: [-50 * e, 0, 6], shinL: [74 * e, 0, 0], thighR: [-30 * e, 0, -6], shinR: [80 * e, 0, 0] }, 1); dip -= 0.2 * e; break; }
        case 'play': { const u = cyc(0.62), s = Math.sin(t * 1.3); hop = 0.2 * Math.sin(Math.PI * u) * (s > -0.4 ? 1 : 0); this.put(s > -0.4 ? { armL: [-120, 0, 40], armR: [-120 + 40 * s, 0, -40], thighL: [-30, 0, 6], shinL: [40, 0, 0], thighR: [10, 0, -6], shinR: [30, 0, 0] } : { spine: [44, 0, 0], armL: [-40, 0, 0], armR: [-60, 20, 0], thighL: [-80, 0, 10], shinL: [110, 0, 0], thighR: [-80, 0, -10], shinR: [110, 0, 0] }, 1); if (s <= -0.4) dip -= 0.42; else spin = Math.sin(t * 0.7) * 0.9; rate = 18; break; }
        case 'cower': this.put({ ...sit(), spine: [40, 0, 0], chest: [20, 0, 0], head: [30, 0, 0], armL: [-130, 30, 0], foreL: [-110, 0, 0], armR: [-130, -30, 0], foreR: [-110, 0, 0] }, 1); dip -= 0.72; this.rot('chest', Math.sin(t * 30) * 0.012, 0, 0); break;
        case 'fall': this.put({ spine: [58, 0, 0], chest: [10, 6, 0], head: [-30, 0, 0], armL: [-78, 0, 14], foreL: [-14, 0, 0], armR: [-78, 0, -14], foreR: [-20, 0, 0], thighL: [-72, 0, 8], shinL: [96, 0, 0], footL: [34, 0, 0], thighR: [-46, 0, -8], shinR: [96, 0, 0], footR: [34, 0, 0] }, 1); dip -= 0.52; rate = 18; break;
        case 'aim': { const e = Math.min(1, (this.pull += dt) / 0.5); this.put({ spine: [0, -22, 0], chest: [0, -46, 0], neck: [0, 28, 0], head: [0, 34, 0], armL: [-88, 66, 0], foreL: [-3, 0, 0], handL: [0, 0, 0], armR: [-86, 10, 0], foreR: [-60 - 40 * e, 0, 0], ...legsIn }, 1); rate = 24; break; }
        case 'throw': this.put({ spine: [18, 0, 0], chest: [8, 0, 0], armL: [-88, -10, 6], foreL: [-12, 0, 0], armR: [-88, 10, -6], foreR: [-12, 0, 0], thighL: [-26, 0, 6], shinL: [26, 0, 0], thighR: [18, 0, -6], shinR: [10, 0, 0] }, 1); rate = 22; break;
        case 'call': { const w = Math.sin(t * 7); this.put({ chest: [-6, 8 * w, 0], head: [-10, 0, 0], armL: [-150 + 14 * w, 0, 26], foreL: [-24, 0, 0], armR: [-150 - 14 * w, 0, -26], foreR: [-24, 0, 0] }, 1); hop = 0.05 * Math.abs(w); rate = 16; break; }
        case 'tend': { const w = Math.sin(t * 2.2); this.put({ spine: [34, 0, 0], chest: [12, 0, 0], head: [6, 0, 0], armL: [-46 + 8 * w, -6, 8], foreL: [-26, 0, 0], armR: [-46 - 8 * w, 6, -8], foreR: [-26, 0, 0], thighL: [-6, 0, 6], shinL: [94, 0, 0], footL: [34, 0, 0], thighR: [-6, 0, -6], shinR: [94, 0, 0], footR: [34, 0, 0] }, 1); dip -= 0.45; break; }
        case 'kneel': this.put({ spine: [12, 0, 0], chest: [6, 0, 0], head: [18, 0, 0], armL: [-14, -6, 10], foreL: [-44, 0, 0], armR: [-14, 6, -10], foreR: [-44, 0, 0], thighL: [-6, 0, 6], shinL: [94, 0, 0], footL: [34, 0, 0], thighR: [-6, 0, -6], shinR: [94, 0, 0], footR: [34, 0, 0] }, 1); dip -= 0.45; break;
        case 'jump': this.leap(1); rate = 26; dip = 0; break;
        case 'slide': this.put(SKID, 1); rate = 26; dip = -0.7; break;
        case 'ride': case 'held': this.put(ACT[act], 1); dip = 0; rate = 14; if (act === 'held') this.rot('armL', 0.25 * Math.sin(t * 7), 0, 0); break;
        case 'carried': this.put({ spine: [-10, 0, 0], armL: [-160, 0, 14], armR: [-150, 0, -20], thighL: [10, 0, 3], shinL: [24, 0, 0], thighR: [4, 0, -3], shinR: [16, 0, 0] }, 1); break;
        case 'lie': case 'sleep': this.put({ armL: [-20, 0, 6], foreL: [-60, -40, 0], armR: [0, 0, -8], head: [0, 24, 0], thighL: [-8, 0, 3], shinL: [14, 0, 0] }, 1); lie = true; break;
        case 'sell': case 'chat': case 'herd': case 'stand': case 'carry': case 'drum': case 'idle': { const g = o.talk || act === 'chat' || act === 'sell' ? smooth(0.1, 0.8, Math.sin(t * 0.9)) : 0, h = o.talk ? smooth(0.2, 0.9, Math.sin(t * 0.7 + 2)) : 0; this.put({ armR: [-24 * g, 0, -12], foreR: [-16 - 66 * g + 10 * g * Math.sin(t * 5), 0, 0], armL: [-24 * h, 0, 12], foreL: [-16 - 66 * h, 0, 0] }, 1); if (o.talk) this.rot('head', 0.06 * Math.sin(t * 4.2), 0, 0); break; }
      }
    }
    if (act !== 'aim') this.pull = 0;
    if (!lie && act !== 'walk') { const c = this.speak(dt); if (c && !['sit', 'kneel', 'tend', 'fall', 'stir', 'fish', 'wheel'].includes(act)) clasp = c; }
    if (o.pot) { if (!this.headUp) { this.headUp = new THREE.Mesh(this.m.props.get('pot1')!, this.mat); this.headUp.castShadow = true; this.headUp.position.y = 0.3; this.bones[ix.head].add(this.headUp); } this.put({ armR: [-168, 0, -24], foreR: [-34, 0, 0], head: [0, 0, 0] }, 1); } if (this.headUp) this.headUp.visible = o.pot;
    const k = 1 - Math.exp(-dt * rate); this.bones.forEach((q, i) => q.quaternion.slerp(this.target[i], k)); this.y += (dip - this.y) * (1 - Math.exp(-dt * (act === 'walk' ? 40 : Math.min(rate, 12)))); this.bones[ix.hips].position.y = 0.94 + this.y; const G = this.group.scale.x; if (this.kind === 'child' || this.kind === 'aruna') this.bones[ix.head].scale.setScalar(this.kind === 'child' ? 1.24 : 1.14);
    this.group.position.set(x, y + hop + (lie ? (o.bed === false ? 0.2 : 0.62) : 0), z + (lie ? 0.86 * (G / 1.12) : 0)); this.group.rotation.set(lie ? -Math.PI / 2 : 0, lie ? 0 : face + spin, 0, 'YXZ'); if (act === 'carried') { this.group.position.set(x - Math.cos(face) * 1.02 * G, y, z + Math.sin(face) * 1.02 * G); this.group.rotation.set(Math.PI / 2, face + Math.PI / 2, 0, 'YXZ'); } this.group.updateMatrixWorld(true);
    if (two) { v0.set(0, twoAt, 0); (two as THREE.Mesh).localToWorld(v0); this.reach('L', v0, 1); } if (clasp) { v0.set(clasp[0], clasp[1], clasp[2]); this.group.localToWorld(v0); this.reach('L', v0, 1); v0.set(-clasp[0], clasp[1], clasp[2]); this.group.localToWorld(v0); this.reach('R', v0, 1); }
  }
  lastU = 0; private pull = 0;
  private leap(w: number) { const k = clamp(this.air, 0, 1) * 2, i = Math.min(1, Math.floor(k)); this.put(LEAP[i], w); this.put(LEAP[i + 1], w * smooth(0, 1, k - i)); }
  /** Legs, body and arms of a walk or a run. `right` and `left` say how freely each arm swings. Returns how high the hips are. */
  private legs(sp: number, yaw: number, lean: number, right: number, left: number) {
    const g = gait(this.phase, sp, this.group.scale.x), r = g.run, q = g.sprint, m = g.amp, c = g.swing, kid = this.kind === 'child' ? 1.15 : 1, tilt = (0.035 + r * (0.17 + 0.13 * q)) * m * lean, roll = Math.sin(this.phase) * (0.03 + 0.03 * r) * m;
    this.rot('hips', 0, yaw + c * (0.07 + 0.08 * r) * m, roll); this.rot('spine', tilt, -yaw * 0.5 - c * (0.09 + 0.12 * r) * m, -roll); this.rot('chest', tilt * 0.5, -yaw * 0.5 - c * (0.06 + 0.14 * r) * m, 0); this.rot('neck', -tilt * 0.6, c * 0.06 * r, 0); this.rot('head', -tilt * 0.8, c * (0.02 + 0.05 * r), 0);
    for (const [k, o] of [['L', g.L], ['R', g.R]] as const) { const side = k === 'L' ? 1 : -1; this.rot(`thigh${k}`, -o.hip, 0, side * 0.03 * (1 - r)); this.rot(`shin${k}`, o.knee, 0, 0); this.rot(`foot${k}`, o.foot + o.hip - o.knee, 0, 0); }
    // elbows bent and pumping in a run, loose in a walk; each arm goes with the other leg
    for (const [k, w] of [['L', left], ['R', right]] as const) if (w > 0) { const side = k === 'L' ? 1 : -1, s = side * c, x = (4 + s * 21) * (1 - r) + (14 + s * (40 + 14 * q)) * r, e = (-20 - 9 * (1 - s)) * (1 - r) + (-88 - 16 * q - s * -14) * r; this.arm[0] = x * m * kid; this.arm[1] = side * -12 * r * (s < 0 ? 1 : 0.3); this.arm[2] = side * (8 + 6 * r); this.fore[0] = e * (0.5 + 0.5 * m); this.mixE(`arm${k}`, this.arm, w); this.mixE(`fore${k}`, this.fore, w); this.fore[0] = 0; this.mixE(`hand${k}`, this.fore, w); }
    return g.lift;
  }
  private arm: [number, number, number] = [0, 0, 0]; private fore: [number, number, number] = [0, 0, 0];
  private mixE(b: Bone, a: [number, number, number], w: number) { this.target[ix[b]].slerp(q0.setFromEuler(E.set(a[0] * D, a[1] * D, a[2] * D, 'YXZ')), w); }
  /** Two-bone reach: places a hand on a world point with the elbow bent outward and down. */
  private reach(side: 'L' | 'R', to: THREE.Vector3, w: number) {
    const A = this.bones[ix[('arm' + side) as Bone]], F = this.bones[ix[('fore' + side) as Bone]], H = this.bones[ix[('hand' + side) as Bone]]; const s = this.group.scale.x, a = 0.281 * s, b = 0.32 * s; A.getWorldPosition(v1); v2.copy(to).sub(v1); let d = v2.length(); d = clamp(d, 0.12, a + b - 0.004); v2.normalize();
    v3.set(side === 'L' ? 1 : -1, -0.9, -0.25).applyQuaternion(this.group.quaternion); v3.addScaledVector(v2, -v3.dot(v2)).normalize(); const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca); const elbow = v4.copy(v1).addScaledVector(v2, a * ca).addScaledVector(v3, a * sa); this.aim(A, v0.copy(elbow).sub(v1).normalize(), w); A.updateMatrixWorld(true); F.getWorldPosition(v1); v2.copy(v1).negate().add(to); this.aim(F, v2.normalize(), w); F.updateMatrixWorld(true); H.quaternion.slerp(ID, 0.6 * w); H.updateMatrixWorld(true);
  }
  private aim(b: THREE.Bone, dir: THREE.Vector3, w: number) { const p = b.parent!; p.getWorldQuaternion(q1); q2.copy(q1).invert(); const local = dir.clone().applyQuaternion(q2); q0.setFromUnitVectors(new THREE.Vector3(0, -1, 0), local); b.quaternion.slerp(q0, w); }
  dispose() { for (const k of this.suit.values()) k.mat.dispose(); this.string.geometry.dispose(); this.mat.dispose(); this.mesh.skeleton.dispose(); }
}
void m0;

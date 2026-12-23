import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Spot } from '../sim/story';
import { Rng } from '../sim/rng';
import { material } from './shared';
/** Things the story leaves lying about: prints, cut ropes, logs on the road, a pyre. All built from simple shapes. */
type Part = [g: THREE.BufferGeometry, col: number, x: number, y: number, z: number, rx?: number, ry?: number, rz?: number];
const paint = (g0: THREE.BufferGeometry, col: number, a = 1) => { const g = g0.index ? g0.toNonIndexed() : g0; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); const c = new THREE.Color(col), n = g.attributes.position.count, v = new Float32Array(n * 4); for (let i = 0; i < n * 4; i += 4) v.set([c.r, c.g, c.b, a], i); g.setAttribute('color', new THREE.BufferAttribute(v, 4)); return g; };
const build = (parts: Part[]) => mergeGeometries(parts.map(([g, c, x, y, z, rx = 0, ry = 0, rz = 0]) => paint(g, c).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)))))!;
const cyl = (r: number, h: number, s = 8, r2 = r) => new THREE.CylinderGeometry(r2, r, h, s), disc = (r: number, s = 14) => new THREE.CylinderGeometry(r, r, 0.012, s), box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z), WOOD = 0x8a5a30, BARK = 0x5c3a1f, H = Math.PI / 2;
const SHAPES: Record<string, () => Part[]> = {
  hoof: () => { const o: Part[] = []; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const x = (i % 2 ? 0.17 : -0.17) + s * 0.05, z = i * 0.42 - 1.7; const g = disc(0.075, 10); g.scale(0.6, 1, 1.35); o.push([g, 0x3a2412, x + 0.12 * Math.sin(i), 0.035, z]); } return o; },
  ash: () => { const o: Part[] = [[disc(0.62, 18), 0x57524c, 0, 0.03, 0], [disc(0.36, 14), 0x1d1a18, 0.04, 0.045, 0.02]]; for (let i = 0; i < 9; i++) { const a = i * 0.7; o.push([new THREE.DodecahedronGeometry(0.13 + 0.03 * (i % 3), 0), 0x8d8378, Math.sin(a) * 0.68, 0.08, Math.cos(a) * 0.68, a, a]); } for (let i = 0; i < 3; i++) o.push([cyl(0.045, 0.6, 6), 0x2a1a10, 0.05 * i, 0.09, 0, H - 0.1, i * 1.1]); return o; },
  cuts: () => { const o: Part[] = [[cyl(0.24, 1.0, 9, 0.2), BARK, 0, 0.5, 0], [disc(0.2, 9), 0xc99a5c, 0, 1.0, 0]]; for (let i = 0; i < 8; i++) o.push([box(0.2, 0.03, 0.05), 0xe9c48c, 0, 0.3 + i * 0.075, 0.215]); return o; },
  cloth: () => [[box(0.5, 0.025, 0.34), 0xb0261c, 0, 0.05, 0, 0.06, 0.4], [box(0.3, 0.03, 0.2), 0xd8412e, 0.18, 0.08, 0.1, -0.12, 1.1, 0.1], [box(0.48, 0.028, 0.04), 0xf5b335, 0.02, 0.062, 0.13, 0.06, 0.4]],
  blood: () => { const o: Part[] = []; for (let i = 0; i < 7; i++) { const g = disc(0.1 + 0.07 * ((i * 5) % 3)); g.scale(1, 1, 0.7); o.push([g, 0x7a120c, Math.sin(i * 2.1) * 0.28 + i * 0.09, 0.03 + i * 0.001, Math.cos(i * 1.7) * 0.2 + i * 0.16]); } return o; },
  wood: () => [[box(1.5, 0.09, 0.24), WOOD, 0, 0.09, 0, 0, 0.3], [box(0.9, 0.08, 0.2), 0x6d4320, 0.4, 0.14, 0.32, 0.1, -0.5, 0.08], [box(0.5, 0.08, 0.2), WOOD, -0.6, 0.1, 0.34, 0, 1.3], [cyl(0.05, 0.9, 6), BARK, -0.2, 0.2, -0.2, H, 0.9]],
  cord: () => { const o: Part[] = []; for (let i = 0; i < 3; i++) o.push([new THREE.TorusGeometry(0.16 - i * 0.02, 0.028, 6, 16), 0xd9b374, 0, 0.45 + i * 0.05, 0, H + 0.08 * i]); o.push([cyl(0.022, 0.42, 5), 0xd9b374, 0.15, 0.26, 0.05, 0.2, 0, 0.2], [box(0.34, 0.4, 0.28), 0x4a2f18, 0, 0.2, 0]); return o; },
  post: () => [[cyl(0.1, 1.3, 8), WOOD, 0, 0.65, 0], [new THREE.TorusGeometry(0.13, 0.03, 6, 14), 0xd9b374, 0, 0.85, 0, H], [new THREE.TorusGeometry(0.13, 0.03, 6, 14), 0xd9b374, 0, 0.79, 0, H + 0.12], [cyl(0.022, 0.9, 5), 0xd9b374, 0.34, 0.5, 0.1, 0, 0, 0.75]],
  bar: () => { const o: Part[] = []; for (let i = 0; i < 3; i++) o.push([cyl(0.15, 3.4, 8), i % 2 ? WOOD : BARK, 0, 0.18 + i * 0.3, 0, 0, 0, H]); for (const s of [-1, 1]) for (const q of [-1, 1]) o.push([cyl(0.08, 1.7, 6, 0.03), WOOD, s * 1.15, 0.65, q * 0.32, q * 0.62]); for (let i = 0; i < 5; i++) o.push([cyl(0.055, 1.3, 6, 0.01), 0xb98450, -1.3 + i * 0.65, 0.75, -0.5, -1.0]); return o; },
  logs: () => { const o: Part[] = []; for (let i = 0; i < 10; i++) o.push([cyl(0.09 + 0.02 * (i % 3), 1.5, 7), i % 2 ? WOOD : BARK, Math.sin(i * 1.7) * 0.7, 0.12 + 0.15 * (i % 3), Math.cos(i * 2.3) * 0.45, H, 0.3 + i * 0.5]); return o; },
  pyre: () => { const o: Part[] = []; for (let k = 0; k < 5; k++) for (let i = 0; i < 4; i++) { const p = -0.55 + i * 0.37; o.push(k % 2 ? [cyl(0.1, 2.3, 7), WOOD, p * 0.9, 0.14 + k * 0.2, 0, H] : [cyl(0.1, 1.5, 7), BARK, 0, 0.14 + k * 0.2, p * 1.6, 0, 0, H]); } o.push([box(0.62, 0.16, 1.7), 0xf3e6cc, 0, 1.12, 0], [box(0.64, 0.05, 0.16), 0xe0761c, 0, 1.2, 0.3], [box(0.64, 0.05, 0.16), 0xe0761c, 0, 1.2, -0.3]); return o; },
  fire: () => SHAPES.pyre(),
};
function reeds(seed: number) { const r = new Rng(seed), o: THREE.BufferGeometry[] = []; for (let i = 0; i < 80; i++) { const a = r.range(0, 6.28), d = 0.25 + Math.sqrt(r.next()) * 1.15, h = r.range(0.9, 1.75), g = new THREE.ConeGeometry(0.045, h, 3); g.translate(0, h / 2, 0); g.rotateX(r.range(-0.22, 0.22)); g.rotateZ(r.range(-0.22, 0.22)); g.translate(Math.sin(a) * d, 0, Math.cos(a) * d); o.push(paint(g, [0x7f8f35, 0x9aa347, 0xc2ac5c, 0x687a2c][i % 4])); if (i % 6 === 0) { const t = new THREE.SphereGeometry(0.06, 5, 5); t.scale(1, 2.6, 1); t.translate(Math.sin(a) * d, h + 0.05, Math.cos(a) * d); o.push(paint(t, 0xead9ae)); } } return mergeGeometries(o)!; }
export class Spots {
  private made = new Map<string, { m: THREE.Mesh; what: string }>(); private geo = new Map<string, THREE.BufferGeometry>(); private mat = material({ rim: 0.35 }); private green = material({ rim: 0.3, wind: 0.09, double: true }); private wait = 0;
  constructor(private scene: THREE.Scene, private gy: (x: number, z: number) => number) {}
  clear() { for (const { m } of this.made.values()) this.scene.remove(m); this.made.clear(); this.wait = 0; }
  /** Returns the places that burn, so they can be given flames. */
  update(dt: number, spots: Spot[], covers: [number, number][]) {
    if ((this.wait -= dt) > 0) return; this.wait = 0.25; const want = new Map<string, { what: string; x: number; z: number; ry: number }>(); for (const s of spots) if (s.m && SHAPES[s.m]) want.set(s.id, { what: s.m, x: s.x, z: s.z, ry: s.ry ?? 0 }); covers.forEach(([x, z], i) => want.set('reed' + i, { what: 'reed' + (i % 3), x, z, ry: i }));
    for (const [id, q] of this.made) { const w = want.get(id); if (!w || w.what !== q.what) { this.scene.remove(q.m); this.made.delete(id); } }
    for (const [id, w] of want) { let q = this.made.get(id); if (!q) { const r = w.what.startsWith('reed'); let g = this.geo.get(w.what); if (!g) this.geo.set(w.what, (g = r ? reeds(+w.what.slice(4) + 3) : build(SHAPES[w.what]()))); const m = new THREE.Mesh(g, r ? this.green : this.mat); m.castShadow = m.receiveShadow = true; this.scene.add(m); this.made.set(id, (q = { m, what: w.what })); } q.m.position.set(w.x, this.gy(w.x, w.z), w.z); q.m.rotation.y = w.ry; }
  }
}

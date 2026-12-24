import * as THREE from 'three';
import type { Virat } from '../sim/virat';
import { clamp, lerp, smooth } from '../sim/rng';
import { NAGAR } from '../sim/zones';
import { material } from './shared';
import type { Fx } from './fx';
/** What only Chapter 3 needs to draw: the elephant, the pots of the bet, the cook's pots, the sugar cane, the poles that fall and the yard gate. */
type Props = Map<string, THREE.BufferGeometry>;
const mesh = (p: Props, n: string, m: THREE.Material) => { const g = p.get(n); if (!g) throw new Error('missing model ' + n); const k = new THREE.Mesh(g, m); k.castShadow = k.receiveShadow = true; k.frustumCulled = false; return k; };
export class Elephant {
  g = new THREE.Group(); body = new THREE.Group(); head = new THREE.Group(); ears: THREE.Mesh[] = []; trunk: THREE.Group[] = []; legs: [THREE.Group, THREE.Mesh][] = []; private up = 0; private down = 0; private roll = 0; cloth: THREE.Mesh; /** where a rider sits */ seat = 2.9;
  constructor(p: Props) {
    const m = material({ rim: 0.55, skin: true, rough: 0.95 }), d = material({ rim: 0.5, skin: true, double: true, rough: 0.95 }); this.body.add(mesh(p, 'gajbody', m), (this.cloth = mesh(p, 'gajcloth', d))); this.head.position.set(0, 2.25, 1.5); this.head.add(mesh(p, 'gajhead', m)); this.body.add(this.head); this.g.add(this.body);
    for (const s of [-1, 1]) { const e = mesh(p, 'gajear', d); e.position.set(s * 0.48, 0.2, 0.22); e.scale.set(s * 1.1, 1.1, 1.1); this.ears.push(e); this.head.add(e); }
    let at: THREE.Object3D = this.head; for (let i = 0; i < 7; i++) { const k = new THREE.Group(), q = mesh(p, 'gajtrunk', m), r = lerp(0.25, 0.085, i / 6); q.scale.set(r, 0.33, r); k.position.set(0, i ? -0.3 : -0.12, i ? 0 : 0.86); k.add(q); at.add(k); this.trunk.push(k); at = k; }
    for (const z of [0.95, -1.05]) for (const s of [-1, 1]) { const u = new THREE.Group(), f = mesh(p, 'gajfoot', m); u.position.set(s * 0.56, 1.71, z); u.add(mesh(p, 'gajleg', m)); f.position.y = -0.85; u.add(f); this.g.add(u); this.legs.push([u, f]); }
  }
  /** `st` is what the rules say it does; the rest follows from that. */
  pose(x: number, y: number, z: number, f: number, st: string, st_t: number, v: number, phase: number, tilt: number, dt: number, t: number) {
    this.g.position.set(x, y, z); this.g.rotation.set(0, f, 0, 'YXZ'); const run = st === 'charge', mad = st === 'aim' || run || st === 'ridden', k = clamp(v / 4, 0, 1), e = 1 - Math.exp(-dt * 6); const p = phase * (run ? 1.05 : 1.5); this.up += ((mad ? 1 : 0) - this.up) * e; this.down += ((st === 'stun' ? 1 : 0) - this.down) * e; this.roll += (tilt - this.roll) * Math.min(1, dt * 9);
    this.legs.forEach(([u, l], i) => { const o = p + [0, Math.PI, Math.PI * 1.5, Math.PI * 0.5][i], s = Math.sin(o), c = Math.cos(o), paw = st === 'aim' && i === 0 ? Math.max(0, Math.sin(st_t * 9)) : 0; u.rotation.x = s * (run ? 0.55 : 0.34) * k - paw * 0.55; l.rotation.x = Math.max(0, c) * (run ? 0.95 : 0.6) * k + paw * 0.7 + this.down * (i < 2 ? 0.25 : 0); });
    this.body.position.y = 0.05 * k * Math.abs(Math.sin(p)) - 0.22 * this.down + 0.012 * Math.sin(t * 1.4); this.body.rotation.set(0.03 * k * Math.sin(p * 2) + 0.07 * this.down - (st === 'aim' ? 0.05 : 0), 0, 0.035 * k * Math.sin(p) + this.roll * 0.12);
    this.head.rotation.set(lerp(0.05, -0.32, this.up) + (run ? 0.3 : 0) + 0.34 * this.down + 0.03 * Math.sin(t * 1.1), 0.08 * Math.sin(t * 0.8) * (1 - this.up) + (st === 'ridden' ? 0.28 * Math.sin(t * 5.2) : st === 'stun' ? 0.16 * Math.sin(t * 7) : 0), this.roll * 0.1);
    this.ears.forEach((q, i) => { const s = i ? 1 : -1, flap = mad ? 0.22 * Math.sin(t * 9) : 0.3 * Math.sin(t * 2.1 + i * 0.3); q.rotation.set(0, s * (0.95 - 0.85 * this.up + flap * (1 - this.up * 0.6)), 0); });
    this.trunk.forEach((q, i) => { const hang = (i ? 0.1 : -0.25) + 0.05 * Math.sin(t * 1.3 - i * 0.5) + (i > 4 ? -0.35 : 0), raise = i ? -0.42 + 0.1 * Math.sin(t * 6 - i) : -0.75; q.rotation.set(lerp(hang, raise, this.up * (run ? 0.55 : 1)), 0, 0.09 * Math.sin(t * 1.1 - i * 0.6) * (1 + this.down)); });
  }
}
export class City {
  tusker: Elephant; private pots: { g: THREE.Group; m: THREE.Mesh; mat: THREE.Material }[] = []; private stack: THREE.Mesh[] = []; private cane: THREE.Mesh; private poles: THREE.Mesh[] = []; private rails: THREE.Mesh[] = []; private group = new THREE.Group(); private wains: THREE.Mesh[] = []; /** how many carts cross the road now */ carts = 0;
  constructor(scene: THREE.Scene, private p: Props) {
    this.tusker = new Elephant(p); this.tusker.g.visible = false; const pm = material({ rim: 0.4 }); this.group.add(this.tusker.g); for (let i = 0; i < 6; i++) { const g = new THREE.Group(), mat = material({ rim: 0.7, flash: true }), m = mesh(p, 'matka', mat); g.add(m); this.pots.push({ g, m, mat }); this.group.add(g); this.stack.push(mesh(p, 'handi', pm)); this.group.add(this.stack[i]); } this.cane = mesh(p, 'gannaj', pm); this.group.add(this.cane); for (let i = 0; i < 5; i++) { const k = mesh(p, 'khambha', pm); this.poles.push(k); this.group.add(k); } for (let i = 0; i < 2; i++) { const k = mesh(p, 'rail', pm); k.scale.set(0.76, 1.15, 1.4); k.rotation.y = Math.PI / 2; k.position.set(NAGAR.mouth[0], 0, NAGAR.mouth[1] + (i ? 2.3 : -2.3)); this.rails.push(k); this.group.add(k); } for (let i = 0; i < 3; i++) { const k = mesh(p, 'cart', pm); this.wains.push(k); this.group.add(k); } scene.add(this.group); this.hide();
  }
  hide() { for (const c of this.group.children) c.visible = false; }
  /** A bullock cart that crosses the road; returns where its bull walks. */
  cart(i: number, x: number, y: number, z: number, f: number) { const c = this.wains[i]; if (!c) return; c.visible = true; c.position.set(x, y, z); c.rotation.y = f; }
  update(g: Virat, dt: number, t: number, hero: { x: number; y: number; z: number; f: number }, seen: (o: any) => { x: number; z: number; f: number }, gy: (x: number, z: number) => number, fx: Fx, fire: (x: number, y: number, z: number, k: number) => void) {
    void fire; for (const c of this.group.children) c.visible = false; for (let i = 0; i < this.carts; i++) if (this.wains[i]) this.wains[i].visible = true; if (g.course || g.zone?.id !== 'nagar') return; const T = g.tusk;
    if (T) { const q = seen(T); this.tusker.g.visible = true; this.tusker.pose(q.x, gy(q.x, q.z), q.z, q.f, T.st, T.t, T.v, T.phase, g.hold?.tilt ?? 0, dt, t); if (T.st === 'charge' && Math.random() < dt * 40) fx.dust(q.x - Math.sin(q.f), q.z - Math.cos(q.f), 2, 1, 1.6); if (T.st === 'aim') { fx.warn(650, q.x, q.z, q.f, -7, clamp(Math.hypot(T.x - g.me.x, T.z - g.me.z) + 6, 9, 24), clamp(T.t / T.aimFor, 0, 1), T.t > T.aimFor * 0.72); if (Math.random() < dt * 14) fx.dust(q.x + Math.sin(q.f) * 1.4, q.z + Math.cos(q.f) * 1.4, 1, 0.6, 1); } if (T.st === 'stun' && Math.random() < dt * 10) fx.glow.put({ x: q.x + Math.sin(q.f + t * 3) * 1.2, y: 3.6, z: q.z + Math.cos(q.f + t * 3) * 1.2, life: 0.5, s0: 0.14, s1: 0.03, r: 2.4, gr: 1.8, b: 0.5, a: 0.9 }); }
    this.pots.forEach((o, i) => { const q = g.pots[i]; if (!q || q.gone > 0) return; const s = seen(q); o.g.visible = true; o.g.position.set(s.x, gy(s.x, s.z) + 3.42, s.z); o.g.rotation.z = -Math.cos(g.jobT * q.w * 2 + q.ph) * q.amp * q.w * 0.09; (o.mat as any).color.setRGB(...(q.gold ? [1.9, 1.45, 0.4] : [1, 1, 1])); (o.mat as any).own.uFlash.value.setRGB(...(q.gold ? [0.3, 0.19, 0.02] : [0.03, 0.015, 0])); });
    // pots on the head lean the way the rules say
    { const n = g.stack, H = hero.y + 1.12 * 1.81; let x = 0, z = 0; this.stack.forEach((m, i) => { if (i >= n) return; const k = (i + 0.4) * 0.075; m.visible = true; x += g.sway[0] * k; z += g.sway[1] * k; m.position.set(hero.x + x, H + i * 0.245 - (x * x + z * z) * 0.12, hero.z + z); m.rotation.set(g.sway[1] * 0.12 * (i + 1) * 0.6, i * 1.3, -g.sway[0] * 0.12 * (i + 1) * 0.6); m.scale.setScalar(1.05); }); }
    if (g.cane && g.part === 'tusker' && !g.mount) { this.cane.visible = true; this.cane.position.set(hero.x + Math.cos(hero.f) * 0.24, hero.y + 1.62, hero.z - Math.sin(hero.f) * 0.24); this.cane.rotation.set(-0.12, hero.f, 0, 'YXZ'); }
    if (g.part === 'tusker') g.drops.forEach((d, i) => { const m = this.poles[i]; if (!m) return; const k = clamp(d.t / 0.8, 0, 1), a = d.x * 3.1 + d.z, f = k * k; m.visible = true; m.position.set(d.x - Math.sin(a) * 2.1, gy(d.x, d.z) + 0.1 - 0.5 * smooth(2.2, 3, d.t), d.z - Math.cos(a) * 2.1); m.rotation.set(f * Math.PI * 0.5, a, 0, 'YXZ'); if (d.t < 0.8) fx.warn(810 + i, d.x, d.z, 0, 6.28, 1.2, k, k > 0.7); });
    for (const m of this.rails) m.visible = g.shut;
  }
}

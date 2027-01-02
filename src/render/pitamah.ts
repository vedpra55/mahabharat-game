import * as THREE from 'three';
import type { Shara as Pitamah } from '../sim/shara'; import { FLY9, PLACES9, swing9 } from '../sim/pitamah';
import { Rng, clamp, lerp, smooth } from '../sim/rng';
import type { Models } from './rig'; import type { Elephant } from './virat'; import { material } from './shared'; import type { Fx } from './fx';
/** What only the days two to five of the war need: towers on elephants, painted suns, the spear game, ten flags, ten plates, the wheel of Krishna, chariots that fly, arrows that hang in the air. */
type At = { x: number; z: number; f: number }; type Arrow = (x: number, y: number, z: number, dx: number, dy: number, dz: number, s?: number) => void;
interface Dress { hauda: THREE.Mesh; cloth: THREE.Mesh; tint: string }
export class War9 {
  private g = new THREE.Group(); private pool = new Map<string, THREE.Mesh[]>(); private used = new Map<string, number>(); private seed = new Float32Array(1200); private old: { x: number; z: number; f: number; t: number }[] = []; private stuck: { x: number; y: number }[] = []; private fly = 0; private of: unknown = null;
  constructor(scene: THREE.Object3D, private m: Models) { scene.add(this.g); const r = new Rng(91); for (let i = 0; i < this.seed.length; i++) this.seed[i] = r.next(); }
  private mat = material({ rim: 0.45 }); private cloth = material({ rim: 0.5, wind: 0.03, double: true });
  private one(n: string, cloth = false) { const L = this.pool.get(n) ?? []; this.pool.set(n, L); const i = this.used.get(n) ?? 0; this.used.set(n, i + 1); let k = L[i]; if (!k) { k = new THREE.Mesh(this.m.props.get(n)!, cloth ? this.cloth : this.mat); k.castShadow = k.receiveShadow = true; this.g.add(k); L.push(k); } k.visible = true; k.scale.setScalar(1); k.rotation.set(0, 0, 0); return k; }
  hide() { this.g.visible = false; }
  /** The tower and the armour of an elephant; the tower slides to his left when its straps are cut. */
  dress(e: Elephant, tower: number, war: boolean, gold: boolean) {
    let d = (e as any).d9 as Dress | undefined; if (!d) { if (!war) return; const mk = (n: string) => { const k = new THREE.Mesh(this.m.props.get(n)!, material({ rim: 0.5, double: true })); k.castShadow = k.receiveShadow = true; e.body.add(k); return k; }; d = (e as any).d9 = { hauda: mk('hauda9'), cloth: mk('zirah9'), tint: '' }; }
    e.cloth.visible = !war; d.cloth.visible = war; d.hauda.visible = war && tower > 0.02; const tint = gold ? 'g' : 'r'; if (d.tint !== tint) { d.tint = tint; (d.cloth.material as any).color.setRGB(...(gold ? [1.5, 1.35, 0.9] : [1, 1, 1])); } const k = 1 - tower; d.hauda.position.set(3.1 * smooth(0, 0.8, k), -3.1 * k * k, 0); d.hauda.rotation.z = -1.75 * smooth(0, 1, k); if (!war) d.hauda.visible = false;
  }
  /** A tower came down here. */
  fell(x: number, z: number, f: number) { this.old.push({ x, z, f, t: 0 }); if (this.old.length > 6) this.old.shift(); }
  update(g: Pitamah, dt: number, t: number, hero: At, seen: (o: any) => At, gy: (x: number, z: number) => number, fx: Fx, arrow: Arrow, hand: (id: string) => THREE.Vector3 | null) {
    const on = g.chapter === 9 || g.chapter === 10 || (g.chapter >= 8 && g.part.endsWith('9')); this.g.visible = on; this.used.clear(); for (const L of this.pool.values()) for (const k of L) k.visible = false; if (this.of !== g.sena) { this.of = g.sena; this.old = []; } if (!on) { this.stuck = []; return; } const S = this.seed, near = (x: number, z: number, r: number) => Math.hypot(x - hero.x, z - hero.z) < r;
    for (const o of this.old) { o.t += dt; if (!near(o.x, o.z, 70)) continue; const k = this.one('hauda9'); k.position.set(o.x + Math.cos(o.f) * 3.1, gy(o.x, o.z) - 2.2, o.z - Math.sin(o.f) * 3.1); k.rotation.set(0, o.f, -1.85, 'YXZ'); k.position.y += 2.9; }
    // arrows that come down on a round place, and stand there for a moment
    for (const q of g.rains9) { const a = q.t - q.full; if (a < -0.55) continue; for (let i = 0; i < 34; i++) { const s = (q.id * 7 + i) % 390, r = q.r * Math.sqrt(S[s * 3]), h = S[s * 3 + 1] * 6.283, x = q.x + Math.sin(h) * r, z = q.z + Math.cos(h) * r, k = clamp((a + 0.55 - 0.12 * S[s * 3 + 2]) / 0.45, 0, 1); arrow(x + (1 - k) * 4, gy(x, z) + 0.5 + (1 - k) * 24, z - (1 - k) * 7, -0.16, -1, 0.28, 2.1); } }
    // the still air: arrows that do not fall
    if (g.hang9) for (let i = 0; i < 330; i++) { const x = PLACES9.MID[0] + (S[i * 3] - 0.5) * 34, z = lerp(13, -36, S[i * 3 + 1]), y = gy(x, z) + 1 + 8.5 * S[i * 3 + 2] + 0.05 * Math.sin(t * 1.4 + i), s = i % 3 ? 1 : -1; if (Math.abs(x - g.wheelAt[0]) < 1.4 && y < 3.4) continue; arrow(x, y, z, 0.1 * (S[(i * 3 + 7) % 1200] - 0.5), 0.5 - S[(i * 3 + 5) % 1200], s, 2.2); }
    // chariots that the giant threw
    for (const q of g.rocks9) { const k = this.one(q.x1 * 7 % 2 > 0 ? 'toota1' : 'toota0'), h = hand('ghatotkach'), y0 = h?.y ?? 7; if (q.t < 0) { k.position.copy(h ?? k.position.set(q.x, y0, q.z)); k.position.y += 0.6; k.rotation.set(0.4, t * 2, 0.3); continue; } const u = clamp(q.t / q.full, 0, 1); k.position.set(lerp(q.x, q.x1, u), lerp(y0, gy(q.x1, q.z1) + 0.4, u) + Math.sin(u * 3.14) * (2.5 + q.full * 5), lerp(q.z, q.z1, u)); k.rotation.set(u * 9, q.x1, u * 5); if (Math.random() < dt * 40) fx.dust(k.position.x, k.position.z, 1, 0.5, k.position.y); }
    // the wheel
    if (g.wheel9) { const k = this.one('rathwheel'), h = hand('krishna'), c = g.actor('krishna'); if (g.wheel9 === 1 && h && c) { const q = seen(c); k.position.set(h.x + Math.sin(q.f) * 0.15, h.y + 0.5, h.z + Math.cos(q.f) * 0.15); k.rotation.set(0.35, q.f + 0.25, 0.9 + 0.05 * Math.sin(t * 9), 'YXZ'); k.scale.setScalar(1.25); for (let i = 0; i < 2; i++) if (Math.random() < dt * 30) { const a = Math.random() * 6.28; fx.glow.put({ x: h.x + Math.sin(a) * 0.9, y: h.y + 0.6 + Math.cos(a) * 0.9, z: h.z, vy: 0.5, life: 0.8, s0: 0.12, s1: 0.02, r: 2.6, gr: 1.8, b: 0.6, a: 0.9 }); } } else if (g.wheel9 === 2) { const [x, z] = g.wheelAt; k.position.set(x + 1.3, gy(x, z) + 0.16, z - 0.4); k.rotation.set(0, 0.4, 1.45); k.scale.setScalar(1.25); } }
    // ten flags
    for (const f of g.flags9) { const k = this.one('jhanda9', true), d = f.up ? 0 : smooth(0, 0.75, f.t); k.position.set(f.x, gy(f.x, f.z) - 0.05, f.z); k.rotation.set(-1.5 * d * d, f.f + (f.up ? 0.06 * Math.sin(t * 2 + f.f * 3) : 0), 0.1 * Math.sin(f.f * 5), 'YXZ'); }
    // the two painted suns, and the broken wheel of the first morning
    for (const q of g.signs9) { const k = this.one(q.real ? 'chinh1' : 'chinh0'); k.position.set(q.x, gy(q.x, q.z) - 0.04, q.z); k.rotation.y = q.f; } if (g.part === 'krauncha9') { const k = this.one('pahiya9'), [x, z] = [-98, -4]; k.position.set(x, gy(x, z) - 0.04, z); k.rotation.y = 0.35; }
    // plates: full ones before the ten brothers, empty ones on the last evening
    for (const [x, z] of g.plates9) { const k = this.one('thali1'); k.position.set(x, gy(x, z) + 0.03, z); k.scale.setScalar(1.25); } if (g.part === 'ten9' && !g.ring9) for (const a of g.actors) if (a.act === 'sit') { const k = this.one('thali0'); k.position.set(a.x + Math.sin(a.face) * 0.78, gy(a.x, a.z) + 0.03, a.z + Math.cos(a.face) * 0.78); k.rotation.y = a.x; k.scale.setScalar(1.15); }
    // the spear game
    if (g.ring9) { const [x, z] = PLACES9.MARK9, y = gy(x, z), k = this.one('jhoola9'), q = g.ring9; k.position.set(x, y, z); const r = this.one('chhalla9'), o = q ? swing9(q) : 0; r.position.set(x + o, y + 1.42 + 0.05 * o * o, z); r.rotation.z = -0.28 * o; if (q) { const [tx, tz] = PLACES9.THROW, from = q.turn ? tx + 2 : tx, sp = (sx: number, sy: number, sz: number, dx: number, dy: number, dz: number) => { const s = this.one('spear'); s.position.set(sx, sy, sz); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize()); s.scale.setScalar(1.15); }; if (q.fly > 0) { const u = 1 - q.fly / FLY9; sp(lerp(from, x, u), y + lerp(1.9, 1.42, u) + 0.5 * Math.sin(u * 3.14), lerp(tz, z - 0.6, u), x - from, 1.2 * (0.5 - u), z - tz); } else if (this.fly > 0) this.stuck.push({ x: x + (S[this.stuck.length * 3] - 0.5) * 0.24, y: y + 1.36 + 0.14 * S[this.stuck.length * 3 + 1] }); this.fly = q.fly; for (const s of this.stuck) sp(s.x, s.y + 0.06, z - 0.45, 0, -0.1, -1); } } else this.stuck = [];
    if (g.part !== 'ten9' || !g.ring9) { this.stuck = []; this.fly = 0; }
  }
}

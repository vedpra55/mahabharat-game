import type { Key } from '../text';
import { Agni, PARTS2, still, type Goal, type Part, type Who } from './agni';
import { Ride, RIDE_MARKS, Runner, place } from './road';
import { gain } from './look';
import { DT, type Ev, type Fighter, type Input } from './sim';
import { route, seeLine, useNav } from './nav';
import { clamp, turn, wrap } from './rng';
import { CAGE, DERA, VAN, zone, type Zone, type ZoneId } from './zones';
/** Chapter 2, "The Search": the tracks, the hunter girl, the camp, the prisoners, the ride, the hill. Built on Chapter 1's rules for talk, cuts, saving and trying again. */
export interface Sign { x: number; z: number; got: boolean; /** 0 to 1: how brightly it shines */ glow: number }
/** A camp guard while he has not raised the alarm. `sus` runs to 1 while he looks at the hero; then he shouts. */
export interface Guard { id: number; yard: number; path: [number, number][]; i: number; wait: number; sit: boolean; face: number; /** how far he can see the hero right now */ far: number; sus: number; look: { x: number; z: number; t: number } | null; fight: number }
export interface Lamp { x: number; z: number; on: boolean }
export interface Cage { x: number; z: number; ry: number; hp: number; open: number; who: Who[] }
/** Seconds: before the rain, before the girl is out of breath, to open the cages, for a guard to be sure, and to stop him once he fights. */
export const RAIN = 75, BREATH = 45, CAGES = 120, SURE = 3, SHOUT = 6; export const LOCK = 8; /** half the width of what a guard sees */ export const CONE = 0.72;
const SEE = { dark: 5.6, light: 11.5, grass: 1.25, seat: 6.4 }, LAMP = 5.2;
type G = [yard: number, sit: boolean, ...path: [number, number][]];
const GUARDS: G[] = [
  [0, false, [19, 29.5], [7, 34]], [0, false, [-4.6, 38], [-5.2, 27]], [0, false, [-9.5, 24.6], [-21, 29]],
  [1, true, [-2.7, 5.6], [0, 5]], [1, true, [2.5, 6.2], [0, 5]], [1, true, [0.6, 2.2], [0, 5]], [1, false, [-19.5, 9], [-19, -5.4]], [1, false, [6, 12.4], [19, 9.4]], [1, false, [17.4, -5.6], [5.4, 0.4]],
  [2, false, [6.4, -11.4], [8.6, -24.6]], [2, false, [-3.8, -16.6], [-17, -15.6]], [2, false, [-13, -21], [-2.4, -20.4]],
];
const cageLock = (c: { x: number; z: number; ry: number }): [number, number] => [c.x + Math.sin(c.ry) * (CAGE.d + 0.25), c.z + Math.cos(c.ry) * (CAGE.d + 0.25)];
const FOLK = ['mother', 'farmer', 'potter', 'yatri', 'old', 'cowherd', 'vanik', 'mother', 'farmer', 'potter', 'yatri', 'cowherd'];
const chapter2 = (p: string): p is (typeof PARTS2)[number] => (PARTS2 as readonly string[]).includes(p);
export class Khoj extends Agni {
  /** the forest or the camp, when the hero is there */ zone: Zone | null = null; ride: Ride | null = null; signs: Sign[] = []; guards: Guard[] = []; lamps: Lamp[] = []; cages: Cage[] = []; /** checkpoint inside the part */ cp = 0; /** what covers the hero in the camp */ veil: '' | 'grass' | 'dark' | 'light' = ''; bow2 = false; failT = -1; /** the way to the next gate, drawn for someone who is lost */ way: [number, number][] = []; protected wayTo: [number, number] = [0, 0]; protected wayT = 0; protected nearest = 1e9; protected lost = 0; /** seconds the hero has gone without a sign */ stuck = 0; /** hoof marks on the ground */ hooves: { x: number; z: number; face: number }[] = []; legs: Partial<Record<Who, [number, number][]>> = {}; freed = 0; private ang = 0; private leg = 0; private rest = 0; private spawnT = 0; private bellT = 0; private shotT = 2; private lit = 0; private helped = false;
  protected clear() { super.clear(); this.chapter = 1; useNav(null); this.zone = null; this.ride = null; this.signs = []; this.guards = []; this.lamps = []; this.cages = []; this.veil = ''; this.bow2 = false; this.failT = -1; this.way = []; this.lost = 0; this.nearest = 1e9; this.wayTo = [0, 0]; this.stuck = 0; this.hooves = []; this.legs = {}; this.freed = 0; this.helped = false; this.cp = 0; this.houses = []; this.sim.tokens = 1; this.sim.gear.armour = this.look.wear.armour === 'leather' ? 1 : 0; }
  data() { const d = super.data(); if (this.part !== 'over' && chapter2(this.part)) d.stage = this.cp; return d; }
  get me() { return this.ride ? { x: this.ride.x, z: this.ride.z, face: this.ride.face } : super.me; }
  /** True when the hero wears the raider's cloak. */
  get masked() { return this.look.wear.upper === 'cloak'; }
  /** The weapons the hero can change between. */
  get arms() { return this.zone && this.bow2 ? [4, 3] : []; }
  /** The guard who is most sure he saw someone. */
  get sus() { let k = 0; for (const g of this.guards) k = Math.max(k, g.sus); return k; }
  protected land(id: ZoneId) { this.zone = zone(id); useNav(this.zone.nav); this.sim.mode = 'life'; }
  // ---------- starting each part ----------
  start(p: Part, stage = 0) {
    if (!chapter2(p)) { super.start(p, stage); return; }
    this.clear(); this.chapter = 2; this.part = p; this.stage = 0; this.cp = stage; this.cowsAt = []; this.armed = true; this.sim.hurt = this.easy ? 0.4 : 0.7; this.sim.gear.tier[4] = this.iron ? 3 : 1; this.sim.player.weapon = 4; this.events.push({ k: 'cut' }, { k: 'save' }); const s = this.sim, again = (this.tries[p] ?? 0) > 0;
    switch (p) {
      case 'tracks': {
        this.land('van'); this.sky(8.2, 'cloudy'); s.rise(...VAN.start, 100, Math.PI); this.full = this.clock = RAIN * (this.easy ? 1.5 : 1); this.signs = VAN.signs.map(([x, z]) => ({ x, z, got: false, glow: 0 })); this.trail(0); const f = s.spawn('bandit', -17.5, 6.5, -2.2); f.tag = 'scout'; f.hp = f.max = 62; this.watch(f, 0, [[-17.5, 6.5]]); const go = () => { this.stage = 1; this.t = 0; this.events.push({ k: 'banner', a: 'b_tracks', b: 'b_rain0' }); this.sound('conch'); };
        if (again) go(); else { this.eye = { x: 0.6, z: 54 }; this.say([{ by: 'me', k: 'track1', g: 'point' }], () => { this.eye = null; go(); }); } break;
      }
      case 'hunter': this.land('van'); this.sky(8.6, 'rain'); s.rise(-6, -24, 100, 2.4); this.chaseGirl(); if (stage) { s.fighters.length = 1; s.rise(...VAN.glade, 100, 1.6); const v = this.actor('vanya')!; v.x = VAN.glade[0] - 1.6; v.z = VAN.glade[1] + 0.8; v.look = s.player; this.bow2 = true; s.player.weapon = 3; this.runner(this.spare()); this.shootOut(); } break;
      case 'camp': { this.land('dera'); this.sky(21.6); s.rise(...(DERA.marks[clamp(stage, 0, 2)] as [number, number, number]).slice(0, 2) as [number, number], 100, Math.PI); this.bow2 = true; s.player.weapon = 4; this.lamps = this.zone!.lamps.map(([x, z]) => ({ x, z, on: true })); for (const [y, sit, ...path] of GUARDS) if (y >= stage) { const f = s.spawn('bandit', ...path[0], 0); f.tag = 'guard'; f.hp = f.max = 64; this.watch(f, y, path, sit); } if (stage || again) { this.stage = 1; break; } const v = this.add('vanya', 20, 51.4, 1.8); v.look = s.player; this.say([{ by: 'vanya', k: 'camp1', g: 'point' }], () => { this.stage = 1; }); break; }
      case 'cages': this.land('dera'); this.sky(22.6); this.bow2 = true; this.prison(stage, again); break;
      case 'ride': { const c = this.road('ride'); this.sky(4.7); this.ride = new Ride(c, clamp(stage, 0, RIDE_MARKS.length - 1), Math.max(0.86, 1 - 0.03 * (this.tries.ride ?? 0)) * (this.easy ? 0.92 : 1)); this.stage = 1; this.events.push({ k: 'banner', a: 'go' }); break; }
      case 'hill': { const c = this.road('hill'); this.sky(6.35); this.run = new Runner(c); this.run.d = 3; const q = place(c, 1.4, 2.4); this.horse('brown', q.x, q.z, Math.PI - 0.5, ''); this.stage = 1; break; }
    }
  }
  retry() { const p = this.part; if (p === 'create' || p === 'over' || !chapter2(p)) { super.retry(); return; } this.tries[p] = (this.tries[p] ?? 0) + 1; this.start(p, this.ride ? this.ride.mark : this.cp); }
  /** The hero did not make it: say why, then the same place again. */
  protected fail(a: Key) { if (this.failT >= 0) return; this.failT = 0; this.events.push({ k: 'banner', a, b: 'b_again' }); this.sound('lost'); }
  // ---------- the tracks ----------
  protected trail(i: number) { const a = i ? VAN.signs[i - 1] : VAN.start, b = VAN.signs[i]; if (!b) return; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), f = Math.atan2(b[0] - a[0], b[1] - a[1]); for (let d = 1.6, k = 0; d < L * 0.7; d += 1.15, k++) for (const s of [-0.24, 0.24]) { const w = Math.sin(d * 0.35 + i) * 0.35 + s; this.hooves.push({ x: a[0] + Math.sin(f) * (d + (s > 0 ? 0.5 : 0)) + Math.cos(f) * w, z: a[1] + Math.cos(f) * (d + (s > 0 ? 0.5 : 0)) - Math.sin(f) * w, face: f }); } }
  protected tracks(live: boolean) {
    const p = this.sim.player, n = this.signs.findIndex((q) => !q.got), g = this.signs[n]; if (!live || this.stage !== 1) return;
    this.tickClock(() => { this.sim.env.set('storm', true); this.fail('b_rain'); }); if (this.clock < this.full * 0.34 && this.sim.env.weather === 'cloudy') this.sim.env.set('rain'); this.stuck += DT; if (!g) return;
    const d = Math.hypot(g.x - p.x, g.z - p.z); g.glow = clamp(1.12 - d / 22, 0, 1); if (d > 1.7) return; g.got = true; g.glow = 0; this.stuck = 0; this.events.push({ k: 'sign', x: g.x, z: g.z }); this.pop(g.x, g.z, 'sign'); this.sound('step_done'); this.trail(n + 1);
    if (n === this.signs.length - 1) { this.sim.env.set('rain'); this.hooves = []; for (const f of this.sim.foes()) f.gone = 9; this.guards = []; p.hp = Math.max(p.hp, 80); this.part = 'hunter'; this.stage = 0; this.cp = 0; this.tries.hunter = 0; this.t = 0; this.events.push({ k: 'save' }); this.chaseGirl(); }
  }
  protected tickClock(end: () => void) { const was = this.clock; this.clock = Math.max(0, was - DT); if (Math.ceil(was) !== Math.ceil(this.clock) && this.clock < 20) this.events.push({ k: 'tick', left: Math.ceil(this.clock) }); if (this.clock <= 0) end(); }
  // ---------- the hunter girl ----------
  /** She runs round the clearing with three raiders behind her. */
  protected chaseGirl() { const [gx, gz] = VAN.glade; this.full = this.clock = BREATH * (this.easy ? 1.5 : 1); this.ang = 2.2; this.add('vanya', gx + Math.sin(2.2) * 7.6, gz + Math.cos(2.2) * 7.6, 0, 'walk'); for (let i = 0; i < 3; i++) { const a = this.ang - 0.5 - i * 0.3, f = this.sim.spawn('bandit', gx + Math.sin(a) * 7.6, gz + Math.cos(a) * 7.6, 0); f.tag = `h${i}`; f.hp = f.max = 92; f.ai!.led = true; f.ai!.still = true; } this.sound('scream', gx, gz); this.stage = 0; }
  private spare() { const f = this.sim.spawn('bandit', ...VAN.flee[0], 1.4); f.tag = 'last'; return f; }
  private runner(f: Fighter) { f.tag = 'last'; f.hp = f.max = 84; f.ai!.alert = false; f.ai!.led = true; f.ai!.token = false; if (f.st !== 'dead') { f.st = 'move'; f.atk = null; } this.leg = 0; this.rest = 0; }
  private shootOut() { this.stage = 3; this.t = 0; this.events.push({ k: 'banner', a: 'g_shoot' }); }
  protected hunter(live: boolean) {
    const s = this.sim, p = s.player, [gx, gz] = VAN.glade, v = this.actor('vanya')!; const L = s.fighters.filter((f) => /^h\d/.test(f.tag)), up = L.filter((f) => f.st !== 'dead');
    if (this.stage === 0) {
      const after = up.filter((f) => !f.ai!.alert); if (live && after.length) this.tickClock(() => this.fail('b_caught')); const run = this.failT < 0 && !!after.length, tired = 1 - this.clock / this.full, R = 7.6; if (run) { this.ang += ((4.9 - 1.1 * tired) / R) * DT; const x = gx + Math.sin(this.ang) * R, z = gz + Math.cos(this.ang) * R; v.vx = (x - v.x) / DT; v.vz = (z - v.z) / DT; v.x = x; v.z = z; v.face = this.ang + 1.57; v.act = 'walk'; } else { v.vx = v.vz = 0; v.act = 'idle'; v.look = p; }
      after.forEach((f, i) => { const gap = (3.6 - 1.9 * tired + i * 1.8) / R, a = this.ang - gap, x = gx + Math.sin(a) * R, z = gz + Math.cos(a) * R; s.walk(f, x, z, 5.4); if (live && Math.hypot(f.x - p.x, f.z - p.z) < 4.2) s.alert(f); });
      if (up.length <= 1 && live) { const f = up[0] ?? this.spare(); this.runner(f); this.stage = 1; this.t = 0; v.act = 'walk'; v.vx = v.vz = 0; v.look = undefined; v.to = { x: p.x + (v.x > p.x ? 1.7 : -1.7), z: p.z + 0.5, v: 5.4 }; }
    } else if (this.stage === 1) { const f = s.fighters.find((q) => q.tag === 'last'); if (f) s.walk(f, ...VAN.flee[0], 5.2); if (this.t > 0.8 && (!v.to || this.t > 2.6)) { v.to = null; v.act = 'idle'; v.look = p; if (f && Math.hypot(f.x - VAN.flee[0][0], f.z - VAN.flee[0][1]) > 3) { [f.x, f.z] = VAN.flee[0]; } this.stage = 2; this.say([{ by: 'vanya', k: 'hunt1', g: 'sad' }, { by: 'vanya', k: 'hunt2', g: 'give' }], () => { this.bow2 = true; p.weapon = 3; this.cp = 1; p.hp = Math.max(p.hp, 80); this.events.push({ k: 'gift', t: 'gift_bow' }, { k: 'save' }); this.shootOut(); }); } }
    else if (this.stage === 3) {
      if (this.failT >= 0) return; const f = s.fighters.find((q) => q.tag === 'last' && q.st !== 'dead'); if (!f) { this.stage = 4; this.t = 0; this.sound('cleared'); return; } if (!live) return; f.ai!.alert = false; f.ai!.token = false; if (f.st === 'stagger') return; const [x, z] = VAN.flee[this.leg]; if ((this.rest -= DT) > 0) { f.vx *= 0.85; f.vz *= 0.85; f.face = turn(f.face, Math.atan2(p.x - f.x, p.z - f.z), 8 * DT); return; } s.walk(f, x, z, 4.5);
      if (Math.hypot(f.x - x, f.z - z) < 0.9) { if (++this.leg >= VAN.flee.length) { f.gone = 9; this.leg = 0; this.fail('b_warned'); } else this.rest = this.leg === 1 ? 1.4 : 1.1; }
    } else if (this.stage === 4 && this.t > 1.4) { this.stage = 5; this.cut(() => this.start('camp')); }
  }
  // ---------- guards ----------
  protected watch(f: Fighter, yard: number, path: [number, number][], sit = false) { f.ai!.led = true; f.ai!.still = true; f.ai!.goal = [f.x, f.z]; if (sit) f.face = Math.atan2(path[1][0] - f.x, path[1][1] - f.z); this.guards.push({ id: f.id, yard, path, i: sit ? 0 : path.length - 1, wait: 0, sit, face: f.face, far: SEE.dark, sus: 0, look: null, fight: 0 }); }
  /** How the ground covers someone standing there. */
  cover(x: number, z: number): 'grass' | 'dark' | 'light' { const Z = this.zone; if (!Z) return 'light'; if (Z.reeds.some(([a, b, r]) => Math.hypot(x - a, z - b) < r * 0.9)) return 'grass'; if (this.lamps.some((l) => l.on && Math.hypot(l.x - x, l.z - z) < LAMP) || Z.hearths.some(([a, b]) => Math.hypot(a - x, b - z) < 6.5)) return 'light'; return 'dark'; }
  protected patrol(live: boolean) {
    const s = this.sim, p = s.player, camp = this.part === 'camp'; this.veil = camp ? this.cover(p.x, p.z) : ''; const V = camp ? (this.veil as 'grass') : 'light';
    this.guards = this.guards.filter((g) => { const f = s.byId(g.id); return !!f && f.st !== 'dead'; }); for (const g of this.guards) {
      const f = s.byId(g.id)!, dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz); if (f.ai!.alert) { g.sus = 0; g.far = 0; if (camp && live && (g.fight += DT) > SHOUT) this.alarm(f); continue; }
      let far = V === 'grass' && g.sus < 0.35 ? SEE.grass : V === 'light' ? SEE.light : SEE.dark; if (V !== 'grass' && g.sit) far = Math.min(far, SEE.seat); if (camp && this.masked) far = Math.max(SEE.grass, far * 0.42); g.far += (far - g.far) * (1 - Math.exp(-DT * 8));
      const sees = live && p.st !== 'dead' && d < Math.max(g.far, 0) && (Math.abs(wrap(to - f.face)) < CONE || d < 1) && seeLine(f.x, f.z, p.x, p.z);
      if (sees) { if (!g.sus) { g.sus = 0.02; s.events.push({ k: 'alert', f: f.id }); } g.sus = Math.min(1, g.sus + (DT / SURE) * (d < 2.6 ? 1.7 : 1)); g.look = { x: p.x, z: p.z, t: 2.2 }; if (g.sus >= 1) { if (camp) this.alarm(f); else s.alert(f); continue; } } else g.sus = Math.max(0, g.sus - DT / 2.6);
      const stop = () => { f.vx *= 0.8; f.vz *= 0.8; }; if (!live && !this.talk) { stop(); continue; }
      if (g.look) { const q = g.look, a = Math.atan2(q.x - f.x, q.z - f.z), l = Math.hypot(q.x - f.x, q.z - f.z); if (sees || g.sit || l < 1.8 || q.t < 0) { stop(); f.face = turn(f.face, a, 4.5 * DT); if (!sees && (q.t -= DT) < -0.1) g.look = null; } else { if (g.sus <= 0 || !seeLine(f.x, f.z, q.x, q.z) || q.t < 1.4) s.walk(f, q.x, q.z, 2.6); else { stop(); f.face = turn(f.face, a, 4.5 * DT); } q.t -= DT * 0.35; } continue; }
      if (g.sit || g.path.length < 2) { stop(); f.face = turn(f.face, g.face, 2 * DT); continue; } const [x, z] = g.path[g.i]; if (Math.hypot(f.x - x, f.z - z) < 0.7 || g.wait > 0) { stop(); if (g.wait <= 0) { g.wait = 2.6; g.face = f.face; } g.wait -= DT; f.face = turn(f.face, g.face + Math.sin((2.6 - g.wait) * 2.3) * 0.7, 2 * DT); if (g.wait <= 0) g.i = (g.i + 1) % g.path.length; } else s.walk(f, x, z, 1.75);
    }
    if (this.lamps.length) s.arrows = s.arrows.filter((a) => { const l = a.team === 0 && this.lamps.find((q) => q.on && Math.hypot(q.x - a.x, q.z - a.z) < 0.85); if (!l) return true; l.on = false; this.events.push({ k: 'lamp', x: l.x, z: l.z }); this.pop(l.x, l.z, 'out'); this.hear(l.x, l.z, 13); return false; });
  }
  /** Guards near a noise go and look. */
  protected hear(x: number, z: number, r: number) { let n = 0; for (const g of [...this.guards].sort((a, b) => this.dist(a, x, z) - this.dist(b, x, z))) if (!g.look && !g.sit && this.dist(g, x, z) < r && n++ < 2) g.look = { x, z, t: 3.4 }; }
  private dist(g: Guard, x: number, z: number) { const f = this.sim.byId(g.id); return f ? Math.hypot(f.x - x, f.z - z) : 1e9; }
  protected alarm(by: Fighter) { if (this.failT >= 0) return; for (const g of this.guards) { const f = this.sim.byId(g.id); if (f && Math.hypot(f.x - by.x, f.z - by.z) < 30) { f.ai!.alert = true; f.ai!.cool = 1.2; } } this.sound('horn', by.x, by.z); this.fail('b_seen'); }
  /** The next way through, seen from the yard the hero stands in. */
  private door(): [number, number] { const z = this.sim.player.z; return z > DERA.walls[0] ? [22, 43.4] : z > DERA.walls[1] ? [-14.5, 17] : z > DERA.walls[2] ? [16.5, -9] : [DERA.tent[0], DERA.tent[1] + 3.2]; }
  /** Someone who gets no nearer for a while is shown the way on the ground, until the next gate. */
  private lead(live: boolean) {
    if (!live || this.stage !== 1) { this.way = []; this.lost = 0; this.nearest = 1e9; return; } this.lost += DT; if ((this.wayT -= DT) > 0) return; this.wayT = 0.5;
    const p = this.sim.player, to = this.door(), w = route(p.x, p.z, ...to, (x, z) => (this.cover(x, z) === 'light' ? 5 : 0)); let d = 0, x = p.x, z = p.z; for (const q of w) { d += Math.hypot(q[0] - x, q[1] - z); [x, z] = q; }
    if (to[0] !== this.wayTo[0]) { this.wayTo = to; this.nearest = d; this.lost = 0; } if (d < this.nearest - 2.5) { this.nearest = d; if (this.lost < 14) this.lost = 0; } this.way = this.lost > 14 ? w : [];
  }
  protected camp(live: boolean) {
    const p = this.sim.player, [tx, tz] = DERA.tent, dz = tz + 3.2; this.lead(live); if (!live) return; const y = p.z < DERA.walls[2] - 1 ? 2 : p.z < DERA.walls[1] - 1 ? 1 : 0; if (y > this.cp) { this.cp = y; p.hp = Math.max(p.hp, 80); this.events.push({ k: 'save' }); this.sound('step_done'); }
    const [cx, cz] = DERA.clothes; if (!this.look.own.includes('cloak') && Math.hypot(p.x - cx, p.z - cz) < 1.9) this.near = { k: 'take', do: () => { gain(this.look, 'cloak', true); this.events.push({ k: 'found', p: 'cloak' }, { k: 'gift', t: 'gift_cloak' }, { k: 'save' }); } };
    if (Math.hypot(p.x - tx, p.z - dz) < 2) this.near = { k: 'look', do: () => { this.stage = 2; this.guards = []; for (const f of this.sim.foes()) f.gone = 9; this.eye = { x: tx, z: tz + 2 }; this.say([{ by: 'me', k: 'camp2', g: 'sad' }], () => this.cut(() => this.start('cages'))); } };
  }
  // ---------- the prisoners ----------
  protected prison(cp: number, again: boolean) {
    const s = this.sim; s.rise(cp ? 0 : 1.2, cp ? -48 : -52.6, 100, Math.PI); this.cages = DERA.cages.map(([x, z, ry]) => ({ x, z, ry, hp: LOCK, open: 0, who: [] })); this.full = this.clock = CAGES * (this.easy ? 1.4 : 1); this.lit = 0; this.spawnT = 1.5; const v = this.add('vanya', -1.4, -52.4, 2.8); v.look = s.player;
    if (cp) { this.cages.forEach((c) => { c.hp = 0; c.open = 1; }); this.freed = 12; for (let i = 0; i < DERA.burn.length; i++) this.torch(i, 1); [v.x, v.z] = [4, -62]; this.boss(again); return; }
    let n = 0; this.cages.forEach((c, k) => { for (let i = 0; i < 4; i++) { const id: Who = k === 1 && i === 0 ? 'father' : (`p${++n}` as Who), lx = -1.15 + i * 0.77, lz = i % 2 ? -0.35 : 0.45, x = c.x + lx * Math.cos(c.ry) + lz * Math.sin(c.ry), z = c.z - lx * Math.sin(c.ry) + lz * Math.cos(c.ry), a = this.add(id, x, z, c.ry, i % 3 === 1 ? 'sit' : 'cower'); a.body = id === 'father' ? undefined : FOLK[n % FOLK.length]; if (id === 'father') a.act = 'idle'; c.who.push(id); } });
    const go = () => { this.stage = 1; this.t = 0; this.eye = null; this.events.push({ k: 'banner', a: 'b_free' }, { k: 'bell', x: DERA.bell[0], z: DERA.bell[1] }); }; if (again) go(); else { this.eye = { x: 0, z: -55 }; this.say([{ by: 'father', k: 'cage1', g: 'fear' }, { by: 'father', k: 'cage2', g: 'point' }, { by: 'vanya', k: 'cage3', g: 'fear' }], go); }
  }
  private torch(i: number, k = 0.05) { const [x, z] = DERA.burn[i]; this.flames.push([x, 1.9, z, 2.8 * k], [x - 0.9, 1.1, z + 0.6, 2.1 * k], [x + 0.9, 1, z + 0.7, 2.2 * k], [x + 0.2, 0.3, z + 1.7, 1.7 * k]); this.lit = i + 1; }
  private free(c: Cage) {
    c.open = 0.01; this.freed += 4; this.events.push({ k: 'free', x: c.x, z: c.z }); this.pop(...cageLock(c), 'free'); this.sound('step_done'); this.sound('cheer', c.x, c.z); const [lx, lz] = cageLock(c), W = this.sim; c.who.forEach((id, i) => { const a = this.actor(id); if (!a) return; if (i > 1) { a.on = false; this.actors = this.actors.filter((q) => q !== a); const f = W.spawn(i === 2 ? 'farmer' : 'cowherd', lx + (i - 2.5) * 1.5, lz + 0.9, c.ry); f.hp = f.max = 130; f.ai!.goal = [lx, lz + 2]; f.tag = 'freed'; return; } a.act = 'walk'; const side = c.x < -5 ? -1 : c.x > 5 ? 1 : 0; this.legs[id] = [[lx + (i ? 0.7 : -0.7), lz + 0.7], ...(side ? ([[side * 15.5, -56], [side * 3, -64.5]] as [number, number][]) : ([[3.6, -54.5], [3.4, -60], [1, -65]] as [number, number][])), [i - 0.5, -73]]; });
  }
  protected legsTick() { for (const a of this.actors) { const L = this.legs[a.id]; if (!L || a.to) continue; const q = L.shift(); if (!q) { a.on = false; delete this.legs[a.id]; } else a.to = { x: q[0], z: q[1], v: 4.9 }; } for (const h of this.horses) if (h.on) { const q = h.z < -62 ? [0, -80] : [0, -63], dx = q[0] - h.x, dz = q[1] - h.z, d = Math.hypot(dx, dz) || 1; h.v = 9; h.face = turn(h.face, Math.atan2(dx, dz), 3 * DT); h.x += Math.sin(h.face) * h.v * DT; h.z += Math.cos(h.face) * h.v * DT; void d; if (h.z < -74) h.on = false; this.gallop(h.v, h.x, h.z); } }
  protected riot(live: boolean) {
    const s = this.sim, p = s.player, v = this.actor('vanya')!; this.legsTick(); for (const c of this.cages) if (c.open) c.open = Math.min(1, c.open + DT / 0.7);
    this.flames.forEach((f, i) => { const m = [2.8, 2.1, 2.2, 1.7][i % 4]; if (f[3] < m) f[3] = Math.min(m, f[3] + (DT * m) / 4); });
    if (this.stage === 1) {
      if (!live) return; if ((this.bellT -= DT) <= 0) { this.bellT = 1.35; this.events.push({ k: 'bell', x: DERA.bell[0], z: DERA.bell[1] }); } this.tickClock(() => this.fail('b_late')); if (this.failT >= 0) return; const el = this.t;
      if (this.lit < DERA.burn.length && el > [5, 22, 40, 60][this.lit]) { const [x, z] = DERA.burn[this.lit]; this.torch(this.lit); this.events.push({ k: 'pour', x, z }); } if ((el > 14 && this.horses.length < 1) || (el > 16 && this.horses.length < 2) || (el > 48 && this.horses.length < 3)) { const L = this.horses.length % 2; this.horse(this.horses.length === 1 ? 'black' : 'brown', L ? 31 : -31, -45, L ? -1.8 : 1.8, ''); this.sound('neigh'); }
      if (!v.to && v.z > -60 && !this.legs.vanya) { v.look = undefined; this.legs.vanya = [[-4, -53], [-4.2, -60.5]]; } if (!v.on) { v.on = true; v.act = 'idle'; } const E = s.foes(); if (!v.to && !this.legs.vanya) { const q = this.shotT < 0.55 ? E.filter((f) => Math.hypot(f.x - v.x, f.z - v.z) < 24).sort((a, b) => Math.hypot(a.x - v.x, a.z - v.z) - Math.hypot(b.x - v.x, b.z - v.z))[0] : null; if (this.shotT < 2.5) v.act = q ? 'aim' : 'idle'; if (q) v.face = turn(v.face, Math.atan2(q.x - v.x, q.z - v.z), 8 * DT); } if ((this.shotT -= DT) < 0 && !v.to) { const t = E.map((f) => ({ f, d: Math.hypot(f.x - v.x, f.z - v.z) })).filter((q) => q.d < 24).sort((a, b) => a.d - b.d)[0]; this.shotT = 2.8; if (t && seeLine(v.x, v.z, t.f.x, t.f.z)) this.arrow(v.x, v.z, t.f); }
      const cap = 3 + this.cages.filter((c) => c.open).length; if ((this.spawnT -= DT) < 0 && E.length < cap) { this.spawnT = 2.8; const at = ([[0, -36.5], [-32, -44], [32, -44], [0, -36.5]] as const)[Math.min(3, Math.floor(s.rng.next() * 4))], f = s.spawn(this.freed >= 4 && s.rng.next() < 0.25 ? 'shield' : 'bandit', at[0] + s.rng.range(-1.5, 1.5), at[1], 0); f.tag = 'camp'; f.hp = f.max = 76; f.ai!.alert = true; s.tokens = this.freed >= 4 ? 2 : 1; }
      for (const f of s.fighters) { if (f.tag === 'freed' && f.ai) f.ai.goal = [p.x + (f.id % 2 ? 2.4 : -2.4), p.z + 2]; if (f.tag === 'camp' && f.ai) f.ai.alert = true; }
      if (this.cages.every((c) => c.open)) { this.stage = 2; this.t = 0; for (const f of s.foes()) { f.ai!.leave = true; f.ai!.goal = [0, -33]; } this.sound('cleared'); }
    } else if (this.stage === 2 && this.t > 2.2) { let n = 0; for (const f of s.fighters.filter((q) => q.tag === 'freed')) { const id = `p${40 + n++}` as Who, a = this.add(id, f.x, f.z, f.face, 'walk'); a.body = f.kind; this.legs[id] = f.z > -58 ? [[f.x < 0 ? -5 : 5, -60], [1, -65], [0, -73]] : [[1, -65], [0, -73]]; } s.fighters = s.fighters.filter((f) => f.tag !== 'freed'); this.cp = 1; p.hp = p.max; this.events.push({ k: 'save' }); this.boss(false); }
    else if (this.stage === 4) {
      if (!live) return; const c = s.fighters.find((f) => f.tag === 'boss'); if (c && c.st !== 'dead') { c.ai!.alert = true; if (c.hp < c.max * 0.5 && !this.helped) { this.helped = true; this.sound('horn', 0, -36); for (const x of [-32, 32]) { const f = s.spawn('bandit', x, -44, 0); f.tag = 'camp'; f.hp = f.max = 46; f.ai!.alert = true; } } }
      else { this.stage = 5; this.t = 0; for (const f of s.foes()) { f.ai!.leave = true; f.ai!.goal = [0, -33]; } this.sound('cleared'); this.legs = {}; v.on = true; v.look = undefined; v.x = clamp(p.x + 4, -9, 9); v.z = -63; v.to = { x: p.x + 1.6, z: p.z - 0.4, v: 5.6 }; }
    } else if (this.stage === 5 && this.t > 1 && (!v.to || this.t > 4)) { v.to = null; v.act = 'idle'; v.look = p; this.stage = 6; this.say([{ by: 'vanya', k: 'ride1', g: 'point' }], () => this.cut(() => this.start('ride'))); }
  }
  protected boss(quick: boolean) { const s = this.sim, p = s.player, c = s.spawn('sardar', 0, -37.5, Math.PI); c.tag = 'boss'; c.hp = c.max = 420; c.ai!.still = true; c.ai!.led = true; c.ai!.goal = [c.x, c.z]; this.stage = 3; const v = this.actor('chief') ?? null; void v; const go = () => { this.stage = 4; this.eye = null; c.ai!.alert = true; c.ai!.led = false; c.ai!.cool = 1; this.events.push({ k: 'banner', a: 'g_chief' }); }; if (quick) go(); else { p.face = Math.atan2(c.x - p.x, c.z - p.z); this.eye = { x: 0, z: -39 }; this.sound('horn', 0, -37); this.say([{ by: 'chief', k: 'chief1', g: 'angry' }], go); } }
  private arrow(x: number, z: number, f: Fighter) { const s = this.sim, dx = f.x + f.vx * 0.4 - x, dz = f.z + f.vz * 0.4 - z, d = Math.hypot(dx, dz) || 1, v = 30, left = (d + 3) / v; s.arrows.push({ id: s.nextId++, x: x + (dx / d) * 0.7, z: z + (dz / d) * 0.7, vx: (dx / d) * v, vz: (dz / d) * v, h: 1.5, vh: 4.9 * left - 1.45 / left, left, dmg: 22, team: 3, from: 0, power: 0.7 }); this.sound('loose', x, z); const a = this.actor('vanya'); if (a) { a.face = Math.atan2(dx, dz); a.gest = ''; } }
  // ---------- tick ----------
  protected inVillage(i: Input, talking: boolean) {
    if (!this.zone) { super.inVillage(i, talking); return; } const s = this.sim, p = s.player, from = s.events.length, raw = i; if (this.failT >= 0) i = still(i); i = { ...i, sheath: false, weapon: this.arms.includes(i.weapon) ? i.weapon : -1 }; if (s.sheath) s.sheath = false; s.pace = 1; const live = !talking && this.cutT < 0 && this.failT < 0 && s.mode !== 'lost';
    this.near = null; this.patrol(live); if (this.part === 'tracks') this.tracks(live); else if (this.part === 'hunter') this.hunter(live); else if (this.part === 'camp' && this.stage === 1) this.camp(live); else if (this.part === 'cages') this.riot(live);
    s.step(i); if (s.loot.some((l) => l.kind === 'arrow')) s.loot = s.loot.filter((l) => l.kind !== 'arrow');
    for (const e of s.events.slice(from) as Ev[]) { if (e.k === 'loot' && e.what === 'coin') this.coins += e.n; if (e.k === 'swing' && e.f === p.id && this.part === 'cages' && this.stage === 1 && live) this.lock(e.a); if (e.k === 'stick' && this.part === 'camp' && !e.target) this.hear(e.x, e.z, 7); if (e.k === 'hit' && this.part === 'camp' && e.f !== p.id) this.hear(e.x, e.z, 7.5); }
    if (s.mode === 'lost') { this.lostT += DT; if (this.lostT > 2.4 || (this.lostT > 0.7 && (raw.press || raw.go || raw.dodge))) this.cut(() => this.retry()); return; }
    if (this.failT >= 0) { this.failT += DT; if (this.failT > 2.8 || (this.failT > 1 && (raw.dodge || raw.press))) this.cut(() => this.retry()); }
  }
  /** A blow near a cage's lock counts against the lock. */
  private lock(a: string) { const p = this.sim.player; for (const c of this.cages) if (c.hp > 0) { const [x, z] = cageLock(c), dx = x - p.x, dz = z - p.z; if (Math.hypot(dx, dz) < 2.7 && Math.abs(wrap(Math.atan2(dx, dz) - p.face)) < 1.2) { c.hp = Math.max(0, c.hp - (/H$/.test(a) ? 3 : 1)); this.events.push({ k: 'door', x, z, broke: c.hp === 0 }); if (!c.hp) this.free(c); } } }
  protected onRoad(i: Input) {
    if (this.part === 'ride' && this.ride) {
      const r = this.ride; r.step(this.stage === 1 && this.cutT < 0 ? i : still(i)); this.sim.env.hour = 4.7 + (1.1 * r.d) / r.c.len; for (const e of r.events.splice(0)) this.events.push(e); if (r.mark > this.cp) { this.cp = r.mark; this.events.push({ k: 'save' }); this.sound('step_done'); } if (r.st === 'ride') this.gallop(r.v, r.x, r.z);
      if ((r.st === 'caught' || r.st === 'fall') && this.stage === 1) { this.stage = 2; this.t = 0; this.events.push({ k: 'banner', a: r.st === 'fall' ? 'b_gap' : 'b_horse', b: 'b_again' }); this.sound('lost'); } if (this.stage === 2 && this.t > 1.7) this.cut(() => this.retry()); if (r.st === 'there' && this.stage === 1) { this.stage = 3; this.sound('cleared'); this.cut(() => this.start('hill')); } return;
    }
    if (this.part === 'hill' && this.run) {
      const r = this.run, c = this.course!; if (this.stage === 1) { r.step(i); if (r.d > c.len - 1.6 || r.done) { this.stage = 2; this.t = 0; this.eye = this.army; this.say([{ by: 'me', k: 'hill1', g: 'point' }, { by: 'me', k: 'hill2' }], () => { this.eye = null; gain(this.look, 'leather', true); this.wait = 'wardrobe'; this.events.push({ k: 'gift', t: 'gift_leather' }, { k: 'wardrobe' }); }); } } else { r.step(still(i)); if (this.stage === 2 && this.talk) { this.eye = this.talk.i ? this.city : this.army; r.face = turn(r.face, Math.atan2(this.eye.x - r.x, this.eye.z - r.z), 4 * DT); } if (this.stage === 5 && this.t > 1.6) { this.stage = 6; this.cut(() => { this.part = 'over'; this.events.push({ k: 'over' }, { k: 'save' }); }); } }
      for (const e of r.events.splice(0)) this.events.push(e); return;
    }
    super.onRoad(i);
  }
  /** Where the army lies and where the city stands, seen from the hill. */
  get army() { const c = this.course!; return { x: c.X(c.len) - 46, z: -(c.len + 70) }; } get city() { const c = this.course!; return { x: c.X(c.len) + 62, z: -(c.len + 105) }; }
  dressed() { if (this.part !== 'hill') { super.dressed(); return; } if (this.wait !== 'wardrobe') return; this.wait = ''; this.sound('step_done'); this.stage = 5; this.t = 0; }
  heal() { return this.ride ? false : super.heal(); }
  // ---------- what the player sees ----------
  timer() { const on = this.cutT < 0 && !this.talk && this.failT < 0, c = { left: this.clock, full: this.full }; if (!on) return super.timer(); if (this.part === 'tracks' && this.stage === 1) return { ...c, k: 'rain' as Key }; if (this.part === 'hunter' && this.stage === 0) return { ...c, k: 'girl' as Key }; if (this.part === 'cages' && this.stage === 1) return { ...c, k: 'time' as Key }; return super.timer(); }
  get fights() { return this.zone ? true : super.fights; }
  goal(): Goal | null {
    if (this.part === 'create' || this.part === 'over' || !chapter2(this.part)) return super.goal(); if (this.talk || this.cutT >= 0 || this.wait || this.failT >= 0) return null; const p = this.sim.player, g = (q: Key, r: Key, at: [number, number][] = [], n = 0, of = 0): Goal => ({ g: q, r, at, n, of });
    switch (this.part) {
      case 'tracks': { if (this.stage !== 1) return null; const n = this.signs.filter((q) => q.got).length, s = this.signs[n], f = this.guards[0] && this.sim.byId(this.guards[0].id), close = f && Math.hypot(f.x - p.x, f.z - p.z) < 13 && f.st !== 'dead'; return s ? g('g_tracks', close ? (f.ai!.alert ? 'r_fight' : 'r_scout') : 'r_tracks', this.stuck > 14 ? [[s.x, s.z]] : [], n, 5) : null; }
      case 'hunter': if (this.stage === 0) return g('g_hunter', 'r_hunter', Math.hypot(p.x - VAN.glade[0], p.z - VAN.glade[1]) > 11 ? [VAN.glade] : [], this.sim.fighters.length ? 2 - Math.min(2, Math.max(0, this.sim.foes().length - 1)) : 0, 2); if (this.stage === 3) { const f = this.sim.fighters.find((q) => q.tag === 'last' && q.st !== 'dead'); return g('g_shoot', 'r_shoot', f ? [[f.x, f.z]] : []); } return null;
      case 'camp': if (this.stage !== 1) return null; { const at = this.door(), last = p.z < DERA.walls[2]; return { ...g('g_camp', this.way.length ? 'r_way' : last && Math.hypot(p.x - at[0], p.z - at[1]) < 12 ? 'r_tent' : (`r_camp${this.cp}` as Key), [at], this.cp, 3), w: last ? 'w_tent' : 'w_gate' }; }
      case 'cages': if (this.stage === 1) return g('g_cages', 'r_cages', this.cages.filter((c) => c.hp > 0).map(cageLock), this.cages.filter((c) => c.open).length, 3); return this.stage === 4 ? g('g_chief', 'r_chief') : null;
      case 'ride': { const r = this.ride!; if (this.stage !== 1) return null; const side = r.riders.some((q) => q.st === 'along' || q.st === 'warn'); return g('g_ride', r.c.ravine && r.d > r.c.ravine[0] - 85 ? 'r_gap' : side ? 'r_strike' : r.tired ? 'r_tired' : 'r_ride'); }
      case 'hill': return this.stage === 1 ? g('g_hill', 'r_hill') : null;
    } return null;
  }
}

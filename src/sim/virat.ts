import type { Key } from '../text';
import { PARTS3, still, type Goal, type Part, type Who } from './agni';
import { Khoj } from './khoj';
import { LAP, LAPS, Pacer, Runner, THIEF_LEN, makeCourse, place, type RoadId } from './road';
import { Derby, Tusker } from './derby';
import { Hold } from './grip';
import { Mahout } from './mahout';
import { WARES, gain } from './look';
import { DT, type Ev, type Fighter, type Input } from './sim';
import { resolve, route, seeLine } from './nav';
import { Rng, clamp, turn } from './rng';
import { NAGAR as N } from './zones';
import { Town } from './town';
/** Chapter 3, "Viratnagar": the thief, one day of work, new clothes, the night at the stables, the king's race and the mad elephant. */
export const FEE = 200, DAY = 270, NIGHT = 90, HURT = 3, MARE = 240;
export type Job = 'colt' | 'bet' | 'cook'; const JOBS: Job[] = ['colt', 'bet', 'cook'];
/** A clay pot on a rope in the arrow bet. */
export interface Pot { x: number; z: number; x0: number; amp: number; w: number; ph: number; gold: boolean; /** seconds until it hangs there again; 0 means it can be hit */ gone: number }
const ARROWS = 10, POTS = 6, ROUTE: [number, number][] = [[-8, 28.5], [0, 20], [0, 4], [0, -12], [0, -26], [6, -33]];
const chapter3 = (p: string): p is (typeof PARTS3)[number] => (PARTS3 as readonly string[]).includes(p);
type P2 = [number, number];
/** Where the mad elephant finds people in the square, and the cart that has fallen on a man. */ export const CROWDS: P2[] = [[-10.5, 5.6], [2.5, 9], [10.8, 3.6], [13, -8], [6.4, -17], [-5.6, -17.4], [-13.4, -6.4]]; export const WAIN: P2 = [15.5, -14.6]; const FOLK3 = ['mother', 'vanik', 'child', 'farmer', 'potter', 'yatri', 'priest', 'trader', 'cowherd', 'mother', 'child', 'vanik', 'healer', 'farmer'];
export class Virat extends Khoj {
  /** riding the elephant */ mahout: Mahout | null = null; /** seconds since he put his trunk under the broken cart */ liftT = -1;
  derby: Derby | null = null; town: Town | null = null; hold: Hold | null = null; /** the animal the hero sits on */ mount: { k: 'colt' | 'tusker'; x: number; z: number; face: number; v: number } | null = null; tusk: Tusker | null = null; job: Job | '' = ''; jobT = 0; /** which jobs were done today */ jobs: Partial<Record<Job, number>> = {}; earned = 0; pots: Pot[] = []; shots = 0; hits = 0; his = 0; stack = 0; sway: P2 = [0, 0]; private swayV: P2 = [0, 0]; private wasV: P2 = [0, 0]; private bumpT = 0; count = 0; hurtN = 0; savedN3 = 0; victims: Who[] = []; private vicT = 0; cane = 0; /** hay that burns beside the mare */ burning: { x: number; z: number; t: number }[] = []; mare: Fighter | null = null; private doorN = 0; private spawn3 = 0; protected r3 = new Rng(1); private ang3 = 0; shut = false; protected safeT = 0; private noCane = 0; crash3 = 0; private bowed = false;
  protected clear() { super.clear(); this.derby = null; this.mahout = null; this.liftT = -1; this.town = null; this.hold = null; this.mount = null; this.tusk = null; this.job = ''; this.pots = []; this.stack = 0; this.count = 0; this.hurtN = 0; this.savedN3 = 0; this.victims = []; this.cane = 0; this.burning = []; this.mare = null; this.shut = false; this.crash3 = 0; this.bowed = false; this.shotsOut = 0; }
  data() { const d = super.data(); if (this.part !== 'over' && chapter3(this.part)) d.stage = this.cp; return d; }
  get me() { return this.derby ? { x: this.derby.x, z: this.derby.z, face: this.derby.face } : super.me; }
  get arms() { return chapter3(this.part) ? [] : super.arms; }
  protected road(id: RoadId) { this.course = makeCourse(id, id === 'thief' || id === 'derby' ? 1 + Math.floor(this.r3.next() * 9999) : 0); this.sim.mode = 'life'; return this.course; }
  // ---------- starting each part ----------
  start(p: Part, stage = 0) {
    if (!chapter3(p)) { super.start(p, stage); return; }
    this.r3 = new Rng(Math.floor(this.sim.rng.next() * 1e6) + 7 * (this.tries[p] ?? 0)); this.clear(); this.chapter = 3; this.part = p; this.stage = 0; this.cp = stage; this.cowsAt = []; this.armed = false; const s = this.sim, again = (this.tries[p] ?? 0) > 0; this.feel(); s.hurt = this.lv(0.45, 0.85, 1.1); s.gear.tier[0] = 1; s.gear.tier[3] = 1; s.player.weapon = 0; this.events.push({ k: 'cut' }, { k: 'save' });
    switch (p) {
      case 'thief': if (again) { this.catchHim(); break; } this.land('nagar'); this.sky(7.6); s.rise(...N.start, 100, Math.PI); this.town = new Town(s.player.id + 3, 14); for (const [i, [x, z]] of N.guards.entries()) this.body(i ? 'p1' : 'gatekeeper', x, z, 0, 'guard', 'guard'); this.add('banik', 5.4, 55.4, -1, 'idle').look = s.player; break;
      case 'work': this.work(stage); break;
      case 'shop': { this.land('nagar'); this.sky(18.2); s.rise(-26, 2, 100, 1.5); this.town = new Town(s.player.id + 9, 24); this.folk(); const q = this.add('banik', N.shop[0] - 0.4, N.shop[1] + 1.4, -1.2, 'sell'); q.look = s.player; const g = this.body('p1', -29.2, 5.6, 1.6, 'guard', 'guard'); g.look = s.player; this.say(again ? [] : [{ by: 'granthik', k: 'shop1', g: 'laugh' }], () => { this.stage = 1; }); break; }
      case 'stable': this.night(again); break;
      case 'derby': { const c = this.road('derby'); this.sky(8.4); this.derby = new Derby(c, this.r3.next() * 1e4, clamp(stage, 0, LAPS - 1), Math.max(0.9, 0.97 - 0.025 * (this.tries.derby ?? 0)) * this.lv(0.94, 1, 1.025), this.saddle); const go = () => { this.stage = 1; this.t = 0; this.count = 3; }; if (again) go(); else { const q = place(c, 7, -3.4), a = this.add('granthik', q.x, q.z, 1.4); a.look = this.derby; this.say([{ by: 'granthik', k: 'race3a', g: 'point' }, { by: 'granthik', k: 'race3b' }], go); } break; }
      case 'tusker': this.tuskStart(stage, again); break;
    }
  }
  protected body(id: Who, x: number, z: number, face: number, act: string, body: string) { const a = this.add(id, x, z, face, act); a.body = body; return a; }
  retry() { const p = this.part; if (p === 'create' || p === 'over' || !chapter3(p)) { super.retry(); return; } this.tries[p] = (this.tries[p] ?? 0) + 1; if (p === 'derby') this.cp = (this.tries.derby ?? 0) >= 2 ? 1 : 0; if (p === 'work') this.cp = 0; this.start(p, this.cp); }
  private folk() { this.add('granthik', N.clerk[0], N.clerk[1], 1.5).look = this.sim.player; this.add('ballav', N.kitchen[0] - 1.6, N.kitchen[1] - 0.6, 1.2, 'stir').look = this.sim.player; this.add('dhanu', N.bettor[0] + 0.6, N.bettor[1], -1.5).look = this.sim.player; }
  /** Shows the way with dots when someone gets no nearer for a while. */
  protected guide(live: boolean, to: P2 | null) {
    if (!live || !to) { this.way = []; this.lost = 0; this.nearest = 1e9; return; } this.lost += DT; if ((this.wayT -= DT) > 0) return; this.wayT = 0.5; const p = this.sim.player, w = route(p.x, p.z, ...to); let d = 0, x = p.x, z = p.z; for (const q of w) { d += Math.hypot(q[0] - x, q[1] - z); [x, z] = q; }
    if (to[0] !== this.wayTo[0] || to[1] !== this.wayTo[1]) { this.wayTo = to; this.nearest = d; this.lost = 0; } if (d < this.nearest - 2.5) { this.nearest = d; if (this.lost < 12) this.lost = 0; } this.way = this.lost > 12 && d > 5 ? w : [];
  }
  protected by(x: number, z: number, r: number) { const p = this.sim.player; return Math.hypot(p.x - x, p.z - z) < r; }
  // ---------- 1: the gate and the thief ----------
  private gateTalk() {
    const p = this.sim.player; p.z = Math.max(p.z, 53.6); if (this.stage !== 0 || this.talk || p.z > 57.4 || Math.abs(p.x) > 7) return; this.stage = 1; const t = this.actor('gatekeeper')!; t.look = p;
    this.say([{ by: 'me', k: 'gate1', g: 'point' }, { by: 'gatekeeper', k: 'gate2', g: 'laugh' }, { by: 'banik', k: 'gate3', g: 'fear' }], () => this.cut(() => { this.events.push({ k: 'cut' }); const c = this.coins; this.catchHim(); this.coins = c; }));
  }
  private catchHim() { this.clear(); this.chapter = 3; this.part = 'thief'; const c = this.road('thief'); this.sky(8.3); this.run = new Runner(c); this.run.d = 4; this.pace = new Pacer(c, 23, 0); this.pace.v = 6; this.full = this.clock = c.len / 6.9; const a = this.body('p9', this.pace.x, this.pace.z, Math.PI, 'walk', 'thief'); a.vz = -6; this.stage = 2; this.t = 0; this.events.push({ k: 'banner', a: 'b_thief', b: 'b_river' }); this.sound('scream'); }
  private chase3(i: Input) {
    const r = this.run!, P = this.pace!, c = this.course!, a = this.actor('p9')!; if (this.stage === 2) {
      r.step({ ...i, mz: -1 }); const gap = P.d - r.d; this.clock = Math.max(0, (c.len - P.d) / Math.max(5, 0.5 * P.v + 3.3)); P.step(this.lv(7, 7.45, 7.6) - Math.min(0.7, 0.12 * (this.tries.thief ?? 0)) + 0.5 * Math.sin(this.t * 0.9 + this.sim.player.id) + clamp((9 - gap) * 0.05, -0.12, 0.3) - 0.5 * clamp(r.d / c.len, 0, 1), c.len + 4, 2.6 * Math.sin(P.d / 13)); if (gap < 1.7 && r.st === 'run' && r.y <= 0.3) { this.stage = 3; this.t = 0; this.events.push({ k: 'grab', x: P.x, z: P.z }, { k: 'banner', a: 'b_caughthim' }); this.sound('cleared'); } else if (P.d >= c.len) { this.stage = 9; this.t = 0; this.events.push({ k: 'banner', a: 'b_escaped', b: 'b_again' }); this.sound('lost'); }
    } else r.step(still(i)); a.x = P.x; a.z = P.z; a.vx = 0; a.vz = this.stage === 2 ? -P.v : 0; a.act = this.stage === 2 ? 'walk' : this.stage === 9 ? 'walk' : 'cower'; a.face = P.face; for (const e of r.events.splice(0)) this.events.push(e);
    if (this.stage === 9) { P.d += 6 * DT; a.vz = -6; if (this.t > 2.2 || (this.t > 0.9 && i.dodge)) this.cut(() => this.retry()); }
    if (this.stage === 3 && this.t > 1.5) { this.stage = 4; const q = place(c, r.d - 1.6, r.u + 1.2); this.add('banik', q.x, q.z, 0).look = r; this.say([{ by: 'banik', k: 'thief1', g: 'namaste' }, { by: 'banik', k: 'thief2', g: 'point' }], () => { this.coins += 40; this.events.push({ k: 'gift', t: 'gift_banik' }); this.cut(() => this.start('work')); }); }
  }
  // ---------- 2: one day of work ----------
  /** The save keeps which jobs are done and what was earned: 3 bits, then the coins. */
  private keep() { this.cp = JOBS.reduce((n, j, i) => n + (this.jobs[j] ? 1 << i : 0), 0) + 8 * Math.min(FEE, this.earned); this.events.push({ k: 'save' }); }
  private work(st: number) {
    this.land('nagar'); const s = this.sim; s.rise(0, 41, 100, Math.PI); this.jobs = {}; JOBS.forEach((j, i) => { if (st & (1 << i)) this.jobs[j] = 1; }); this.earned = clamp(st >> 3, 0, FEE); const n = Object.keys(this.jobs).length; this.full = DAY * this.lv(1.35, 1, 0.85); this.clock = this.full * (1 - 0.26 * n); this.sky(9 + 9.2 * (1 - this.clock / this.full)); this.town = new Town(s.player.id + 5 + (this.tries.work ?? 0), 30); this.folk(); this.stage = 1; this.events.push({ k: 'banner', a: 'b_work', b: 'b_sun' });
  }
  jobAt(j: Job): P2 { return j === 'colt' ? [-37, 2] : j === 'bet' ? [N.bettor[0] - 0.9, N.bettor[1]] : [N.kitchen[0] + 0.2, N.kitchen[1] - 0.4]; }
  private offer(j: Job) {
    const first = !this.jobs[j] && !this.told.has(j), begin = () => this.cut(() => this.begin(j)); this.told.add(j); if (!first) { begin(); return; }
    this.say(j === 'colt' ? [{ by: 'granthik', k: 'colt1' }] : j === 'bet' ? [{ by: 'dhanu', k: 'bet1', g: 'laugh' }] : [{ by: 'ballav', k: 'cook1', g: 'point' }], begin);
  }
  private told = new Set<Job>();
  private begin(j: Job) {
    const s = this.sim, p = s.player, r = this.r3; this.events.push({ k: 'cut' }); this.job = j; this.jobT = 0; p.vx = p.vz = 0; p.st = 'move'; s.arrows = []; if (j === 'colt') { this.hold = new Hold(r, 18, this.lv(0.8, 1, 1.2)); this.ang3 = 0; this.mount = { k: 'colt', x: N.ring[0], z: N.ring[1] + 4, face: 1.57, v: 5 }; this.events.push({ k: 'banner', a: 'b_colt' }); }
    if (j === 'bet') { this.shots = ARROWS; this.hits = 0; this.his = 6 + Math.floor(r.next() * 3); this.shotsOut = 0; [p.x, p.z] = N.stand; p.face = Math.PI; p.weapon = 3; this.pots = []; for (let i = 0; i < 6; i++) this.pots.push(this.hang(i)); this.events.push({ k: 'banner', a: 'b_bet' }); }
    if (j === 'cook') { this.stack = POTS; this.sway = [0, 0]; this.swayV = [0, 0]; this.wasV = [0, 0]; this.bumpT = 1; [p.x, p.z] = [-12.6, 29.6]; p.face = 1.6; this.events.push({ k: 'banner', a: 'b_cook' }); }
  }
  private dashT = 0;
  protected hang(i: number): Pot { const r = this.r3, row = i % 3, z = [28.4, 24.4, 20.6][row], gold = row === 2 && r.next() < 0.7; return { x0: N.range.x + (i < 3 ? -5 : 5) + r.range(-2, 2), x: 0, z, amp: r.range(1.6, 3.4) + (gold ? 1.6 : 0), w: r.range(0.9, 1.5) + row * 0.25, ph: r.range(0, 6), gold, gone: 0 }; }
  private shotsOut = 0;
  /** The job is over: pay, and back to the street. */
  private finishJob(pay: number, why: Key) {
    const j = this.job as Job, s = this.sim, done = this.jobs[j] ?? 0; if (pay > 0) { pay = Math.max(5, Math.round(pay * 0.35 ** done)); this.jobs[j] = done + 1; const need = Math.max(0, FEE - this.earned), extra = Math.max(0, pay - need); this.earned = Math.min(FEE, this.earned + pay); this.coins += extra; this.paid = pay; } else this.paid = 0;
    this.job = ''; this.hold = null; this.mount = null; this.pots = []; this.stack = 0; this.events.push({ k: 'banner', a: why, b: pay > 0 ? 'b_paid' : 'b_nopay' }); this.sound(pay > 0 ? 'coin' : 'lost'); if (pay > 0) this.keep(); s.player.weapon = 0; s.arrows = []; const [x, z] = this.jobAt(j); if (j !== 'cook' || pay <= 0) { s.player.x = x + (j === 'bet' ? -2 : 1.5); s.player.z = z; } if (this.earned >= FEE) this.stage = 2;
  }
  paid = 0;
  private working(live: boolean, i: Input) {
    const s = this.sim, p = s.player; if (!live) { this.guide(false, null); return; } if (this.job !== 'bet' || this.shots > 0) this.tickClock(() => { if (!this.job) this.fail('b_sunset'); }); s.env.hour = 9 + 9.2 * (1 - this.clock / this.full); if (this.failT >= 0) return;
    if (this.job) { this.jobT += DT; this.guide(this.job === 'cook', this.job === 'cook' ? N.door : null); if (this.job === 'colt') this.colt(i); else if (this.job === 'bet') this.bet(); else this.cook(); return; }
    if (this.stage === 2) { this.guide(true, [N.clerk[0] + 1.4, N.clerk[1] + 1]); if (this.by(N.clerk[0] + 1.2, N.clerk[1] + 1, 2.4)) this.near = { k: 'payfee', do: () => { this.stage = 3; this.sound('coin'); this.say([{ by: 'granthik', k: 'fee1', g: 'namaste' }], () => this.cut(() => this.start('shop'))); } }; return; }
    const left = JOBS.filter((j) => !this.jobs[j]), L = left.length ? left : JOBS; this.guide(true, L.map((j) => this.jobAt(j)).sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.z) - Math.hypot(b[0] - p.x, b[1] - p.z))[0]); for (const j of JOBS) if (this.by(...this.jobAt(j), 2.3)) this.near = { k: `do_${j}` as Key, do: () => this.offer(j) };
  }
  private holdEvents() { const h = this.hold!, m = this.mount!; for (const e of h.events.splice(0)) { if (e === 'kick') this.events.push({ k: 'kick', x: m.x, z: m.z }); if (e === 'thrown') this.events.push({ k: 'thrown', x: m.x, z: m.z }); if (e === 'good') this.sound('step_done', m.x, m.z); } }
  private colt(i: Input) {
    const h = this.hold!, m = this.mount!, p = this.sim.player; h.step(i); this.holdEvents(); if (h.st === 'on') { this.ang3 += (m.v / 4.6) * DT; m.v = 5 + 2.4 * Math.sin(h.t * 1.7); m.x = N.ring[0] + Math.sin(this.ang3) * 4.6; m.z = N.ring[1] + Math.cos(this.ang3) * 4.6; m.face = this.ang3 + 1.57; this.gallop(m.v, m.x, m.z); p.x = m.x; p.z = m.z; }
    else if (h.st === 'thrown') { m.v = Math.max(0, m.v - 6 * DT); this.jobT = Math.min(this.jobT, 60); if (h.t < 0.5) { p.x = m.x + Math.cos(m.face) * 2.6 * Math.sign(h.tilt) * (h.t / 0.5); p.z = m.z - Math.sin(m.face) * 2.6 * Math.sign(h.tilt) * (h.t / 0.5); } if (h.thrown >= 3) { if (h.t > 1.6) this.finishJob(0, 'b_thrown'); } else if (h.t > 1.7) h.again(); } else if (h.t > 0.9) this.finishJob(80 - 20 * h.thrown, 'b_tamed');
  }
  private bet() {
    const s = this.sim, p = s.player, [sx, sz] = N.stand; p.x = clamp(p.x, sx - 8, sx + 8); p.z = clamp(p.z, sz - 1.6, sz + 1.4);
    for (const [k, q] of this.pots.entries()) { if (q.gone > 0) { if ((q.gone -= DT) <= 0) this.pots[k] = this.hang(k); continue; } q.x = q.x0 + Math.sin(this.jobT * q.w * 2 + q.ph) * q.amp; }
    s.arrows = s.arrows.filter((a) => { const q = a.team === 0 && this.pots.find((o) => o.gone <= 0 && Math.abs(o.z - a.z) < 0.55 && Math.abs(o.x - a.x) < (o.gold ? 0.6 : 0.72)); if (!q) return true; q.gone = 1.3; this.hits += q.gold ? 2 : 1; this.events.push({ k: 'potshot', x: q.x, z: q.z }); this.pop(q.x, q.z, q.gold ? 'two' : 'one'); return false; });
    if ((this.shots <= 0 && !s.arrows.length && (this.shotsOut += DT) > 0.6) || this.jobT > 50) { const w = this.hits - this.his; if (w < 0) this.finishJob(0, 'b_betlost'); else this.finishJob(Math.min(85, 50 + 10 * w), 'b_betwon'); }
  }
  private cook() {
    const s = this.sim, p = s.player, o = this.sway, v = this.swayV, ax = p.vx - this.wasV[0], az = p.vz - this.wasV[1]; this.wasV = [p.vx, p.vz]; this.bumpT -= DT; for (const [k, a] of [[0, ax], [1, az]] as const) { v[k] += -a * 0.62 + (-30 * o[k] - 3.4 * v[k]) * DT; o[k] += v[k] * DT; }
    const drop = (t: Key) => { this.bumpT = 1.1; this.stack--; this.events.push({ k: 'potfall', x: p.x, z: p.z }); this.pop(p.x, p.z, t, false); if (this.stack < 3) this.finishJob(0, 'b_potslost'); }; if (Math.hypot(o[0], o[1]) > 0.98 && this.bumpT <= 0) { v[0] = v[1] = 0; o[0] *= 0.2; o[1] *= 0.2; drop('tooquick'); if (!this.job) return; }
    if ((this.dashT -= DT) < 0) { this.dashT = this.r3.range(1.3, 2.6); this.town!.dash(p, this.r3.next() < 0.5 ? -1 : 1); } const c = this.bumpT <= 0 && this.town!.touch(p, 0.8); if (c) { c.wait = 1.2; v[0] += 1.5; drop('watchout'); if (!this.job) return; } if (this.jobT > 42) { this.finishJob(0, 'b_cold'); return; } if (this.by(...N.door, 2.2)) this.finishJob(15 + 10 * this.stack, 'b_fed');
  }
  // ---------- 3: new clothes ----------
  price(p: string) { return WARES.find((w) => w.p === p)?.cost ?? 0; }
  owns(p: string) { return p === 'saddle' ? this.saddle : this.look.own.includes(p as never); }
  buy(p: string) { const w = WARES.find((q) => q.p === p); if (!w || this.owns(p) || this.coins < w.cost) return false; this.coins -= w.cost; if (w.p === 'saddle') this.saddle = true; else gain(this.look, w.p, true); return true; }
  leaveShop() { if (this.wait !== 'shop') return; this.wait = ''; this.stage = 2; this.events.push({ k: 'save' }); this.sound('step_done'); }
  /** How many fine pieces he wears: people look. */
  get fine() { return (['pagdi', 'silk', 'zari', 'armlet', 'juti', 'vest'] as const).filter((p) => Object.values(this.look.wear).includes(p)).length; }
  private evening(live: boolean) {
    const p = this.sim.player; if (this.stage === 1) { this.guide(live, [N.shop[0] - 1.6, N.shop[1]]); if (live && this.by(N.shop[0] - 1.2, N.shop[1], 2.5)) this.near = { k: 'shop', do: () => { this.wait = 'shop'; this.events.push({ k: 'shop' }); } }; }
    if (this.stage === 2) { this.guide(live, [N.clerk[0] + 1.4, N.clerk[1] + 1]); const g = this.actor('p1'); if (g && !this.bowed && this.by(g.x, g.z, 6)) { this.bowed = true; g.gest = this.fine > 1 ? 'namaste' : 'proud'; this.pop(g.x, g.z, this.fine > 1 ? 'welcome' : 'goin'); } if (this.fine) for (const c of this.town!.list) c.gest = !c.still && Math.hypot(c.x - p.x, c.z - p.z) < 3.2 ? 'namaste' : ''; if (live && this.by(N.clerk[0] + 1.2, N.clerk[1] + 1, 2.4)) this.near = { k: 'sleep', do: () => { this.stage = 3; this.cut(() => this.start('stable')); } }; }
  }
  // ---------- 4: the night at the stables ----------
  private night(again: boolean) {
    this.land('nagar'); const s = this.sim; this.sky(23.2); this.sword = true; s.rise(-42.4, 4.4, 100, 1.2); s.tokens = 2; this.full = this.clock = NIGHT * this.lv(0.8, 1, 1.1); this.spawn3 = 1.2; this.doorN = Math.floor(this.r3.next() * 3); const m = (this.mare = s.spawn('cowherd', N.ring[0] - 2, N.ring[1], 1.5)); m.tag = 'mare'; m.hp = m.max = MARE * this.lv(1.45, 1.2, 0.95) * (1 + 0.2 * Math.min(4, this.tries.stable ?? 0)); m.radius = 0.8; m.ai!.led = m.ai!.still = true; this.horse('brown', m.x, m.z, 1.5, ''); this.add('granthik', m.x - 0.4, m.z - 1.5, 1.2).look = s.player;
    const go = () => { this.stage = 1; this.t = 0; this.armed = true; this.events.push({ k: 'banner', a: 'b_night', b: 'b_night2' }); this.sound('neigh', m.x, m.z); const g = this.actor('granthik'); if (g) { g.look = undefined; g.act = 'tend'; g.face = 0; } }; if (again) go(); else this.say([{ by: 'granthik', k: 'night1', g: 'give' }, { by: 'granthik', k: 'night2', g: 'point' }], go);
  }
  private guarding(live: boolean) {
    const s = this.sim, p = s.player, m = this.mare!, h = this.horses[0], r = this.r3; m.x = N.ring[0] - 2; m.z = N.ring[1]; m.vx = m.vz = m.kx = m.kz = 0; m.ai!.alert = false; if (m.st !== 'dead') m.st = 'move'; h.rear = Math.max(0, h.rear - DT * 0.9); if (m.hp < this.wasHp - 0.5) { if (h.rear <= 0) { h.rear = 1.2; this.sound('neigh', m.x, m.z); } this.pop(m.x, m.z, 'mare_hurt', false); } this.wasHp = m.hp;
    for (const b of this.burning) b.t -= DT; if (this.burning.some((b) => b.t <= 0)) { this.burning = this.burning.filter((b) => b.t > 0); } this.flames = this.burning.flatMap((b) => { const k = Math.min(1, b.t); return [[b.x, 0.6, b.z, 2.4 * k], [b.x + 0.7, 0.2, b.z + 0.5, 1.6 * k], [b.x - 0.7, 0.3, b.z + 0.3, 1.5 * k]] as [number, number, number, number][]; });
    if (this.stage === 1) {
      if (!live) return; if (this.burning.length) m.hp -= 3.2 * this.burning.length * DT; if (m.hp <= 0 || m.down || m.st === 'dead') { this.fail('b_mare'); return; } this.tickClock(() => {}); const el = 1 - this.clock / this.full, E = s.foes().filter((f) => !f.ai!.leave);
      if ((this.spawn3 -= DT) < 0 && E.length < 2 + Math.round(el * 2.4)) { this.spawn3 = r.range(2.6, 4.6) * (1.15 - 0.4 * el); if (r.next() < 0.7) this.doorN = Math.floor(r.next() * 3); const [x, z] = N.doors[this.doorN], fire = r.next() < 0.3, f = s.spawn(!fire && el > 0.35 && r.next() < 0.3 ? 'shield' : 'bandit', x + r.range(-0.8, 0.8), z + r.range(-0.8, 0.8), 0); f.tag = fire ? 'torch' : 'raid'; f.hp = f.max = fire ? 40 : f.kind === 'shield' ? 70 : 62; f.ai!.alert = true; if (fire) { f.ai!.led = true; f.ai!.alert = false; this.events.push({ k: 'pop', x, z, t: 'firepop', good: false }); } }
      for (const f of E) if (f.tag === 'torch' && f.st !== 'dead') { const d = Math.hypot(f.x - m.x, f.z - m.z); f.ai!.alert = false; if (f.st === 'stagger') continue; if (d > 3) s.walk(f, m.x, m.z, 3.5); else { f.ai!.leave = true; const [x, z] = N.doors[Math.floor(r.next() * 3)]; f.ai!.goal = [x, z]; f.ai!.led = false; f.tag = 'raid'; this.burning.push({ x: m.x + (f.x > m.x ? 1.7 : -1.7), z: m.z + (f.z > m.z ? 1.3 : -1.3), t: 6 }); this.sound('burn', m.x, m.z); m.hp -= 14; } }
      if (this.clock <= 0) { this.stage = 2; this.t = 0; this.burning = []; this.flames = []; this.armed = true; for (const f of s.foes()) { f.ai!.led = false; f.ai!.leave = true; f.ai!.goal = [...N.doors[1]]; } this.sound('cleared'); this.events.push({ k: 'banner', a: 'b_dawn' }); }
    } else if (this.stage === 2 && this.t > 2.6) { this.stage = 3; for (const f of s.foes()) f.gone = 9; const g = this.actor('granthik'); if (g) { g.look = p; g.act = 'idle'; } this.say([{ by: 'granthik', k: 'coin1', g: 'think' }, { by: 'granthik', k: 'coin2', g: 'point' }], () => this.cut(() => this.start('derby'))); }
  }
  private wasHp = 0;
  // ---------- 5: the race ----------
  private racing(i: Input) {
    const r = this.derby!; if (this.stage === 1) { const was = this.count; this.count = Math.max(0, 3 - Math.floor(this.t / 0.8)); if (was !== this.count || this.t <= DT * 1.5) this.sound(this.count ? 'tock' : 'conch'); if (this.t > 2.4) { this.stage = 2; r.go(); this.events.push({ k: 'banner', a: 'go' }); } }
    r.step(this.stage === 2 && this.cutT < 0 ? i : still(i)); for (const e of r.events.splice(0)) { this.events.push(e); if (e.k === 'lap') { this.events.push({ k: 'banner', a: r.lap === LAPS - 1 ? 'b_last' : 'b_round2' }); } if (e.k === 'good') this.pop(r.x, r.z, 'goodjump'); if (e.k === 'flag') { this.sound('pick', r.x, r.z); this.pop(r.x, r.z, 'faster'); } } if (this.stage === 2 && r.v > 2) this.gallop(r.v, r.x, r.z);
    this.sim.env.hour = 8.4 + (0.9 * r.d) / (LAP * LAPS); if (this.stage === 2 && r.st === 'done') { this.stage = 3; this.t = 0; if (r.done === 1) { this.won = true; this.events.push({ k: 'banner', a: 'b_first' }); this.sound('cleared'); this.sound('cheer'); } else { this.won = false; this.events.push({ k: 'banner', a: 'b_second', b: 'b_again' }); this.sound('lost'); } }
    if (this.stage === 3 && this.t > (this.won ? 3 : 2.4)) this.cut(() => (this.won ? this.start('tusker') : this.retry()));
  }
  // ---------- 6: the mad elephant ----------
  private tuskStart(st: number, again: boolean) {
    if (st >= 3) { this.square3(st >= 4); return; } this.land('nagar'); const s = this.sim; this.sky(17.1); this.town = new Town(s.player.id + 21, 26); this.add('king', 0, -38.4, 0).look = s.player; this.add('judge', 2.8, -37.6, -0.4).look = s.player; this.body('p1', -3, -37.8, 0.2, 'guard', 'guard'); this.tusk = new Tusker(st >= 2 ? 48 : st ? 0 : 12.4, st >= 2 ? -8 : st ? -14 : -30, st ? 0 : -1.5); this.noCane = 0; this.vicT = 0.6; this.dropT = 2;
    if (st === 0) { s.rise(0, -31.6, 100, Math.PI); const go = () => { this.eye = null; this.stage = 1; this.t = 0; this.events.push({ k: 'banner', a: 'b_loose', b: 'b_pull' }, { k: 'trumpet', x: this.tusk!.x, z: this.tusk!.z }); this.sound('scream'); this.tusk!.set('rest'); }; if (again) { [s.player.x, s.player.z] = [0, -10]; go(); } else this.say([{ by: 'judge', k: 'judge1', g: 'refuse' }, { by: 'me', k: 'judge2', g: 'angry' }, { by: 'judge', k: 'judge3', g: 'fear' }], go); }
    else if (st === 1) { s.rise(0, 2, 100, Math.PI); this.leadOn(); } else { s.rise(40, -18, 100, 1.5); this.inYard(); }
  }
  private leadOn() { this.stage = 2; this.t = 0; this.cp = 1; this.noCane = 0; this.tusk!.set('rest'); this.events.push({ k: 'save' }, { k: 'banner', a: 'b_cane' }); }
  /** The hero waits for the elephant: it is far back, or the hero is in the yard already. */
  private behind() { const p = this.sim.player, T = this.tusk!; return p.x > 35.5 || Math.hypot(T.x - p.x, T.z - p.z) > 22; }
  private inYard() { this.stage = 3; this.t = 0; this.cp = 2; this.shut = true; this.cane = 0; this.crash3 = 0; const p = this.sim.player; p.hp = Math.max(p.hp, 70); this.events.push({ k: 'save' }, { k: 'banner', a: 'b_yard', b: 'b_posts' }, { k: 'door', x: N.mouth[0], z: N.mouth[1], broke: false }); this.tusk!.set('rest'); }
  /** The elephant goes for something: turns, stamps, runs straight, and gets its breath. Calls back when it runs into a post. */
  private beast(to: { x: number; z: number } | null, yard: boolean, crash: () => void) {
    const T = this.tusk!; T.t += DT; const step = (v: number) => { const x = T.x, z = T.z; T.x += Math.sin(T.face) * v * DT; T.z += Math.cos(T.face) * v * DT; const wx = T.x, wz = T.z; resolve(T, T.thin > 0 ? 0.35 : T.st === 'walk' ? 0.85 : 1.15); if (yard) T.x = Math.max(T.x, 35); T.phase += v * DT; void wx; void wz; return ((T.x - x) * Math.sin(T.face) + (T.z - z) * Math.cos(T.face)) / (v * DT); }; const d = to ? Math.hypot(to.x - T.x, to.z - T.z) : 0;
    switch (T.st) {
      case 'rest': if (T.t > (yard ? 0.85 : 1.1) && to) T.set('walk'); break;
      case 'walk': if (!to) { T.v = 0; break; } T.jam -= DT; if (T.jam <= 0 && d < (yard ? 24 : 17) && T.t > 0.3 && (yard || this.wide(T, to))) { T.set('aim'); T.feint = this.r3.next() < 0.25; if (yard) T.aimFor = 1.1 - 0.13 * Math.min(2, this.crash3) + this.r3.range(-0.15, 0.15); this.events.push({ k: 'trumpet', x: T.x, z: T.z }); break; } if ((T.wayT -= DT) < 0) { T.wayT = 0.6; T.way = route(T.x, T.z, to.x, to.z); } { const q = T.way[0]; if (q) { if (Math.hypot(q[0] - T.x, q[1] - T.z) < 1.5 && T.way.length > 1) T.way.shift(); T.turnTo(q[0], q[1], 2.6); } T.v = !yard && d > 15 ? 6.8 : 4.3; const k = step(T.v); T.thin -= DT; T.held = k < 0.3 ? T.held + DT : Math.max(0, T.held - DT * 0.5); if (T.held > 0.7) { T.held = 0; T.thin = 1.4; T.wayT = 0; } } break;
      case 'aim': if (to) T.turnTo(to.x, to.z, 3.4); if (T.t > T.aimFor * 0.7 && T.feint) { T.feint = false; T.t = 0.15; this.events.push({ k: 'stomp', x: T.x, z: T.z }); break; } if (T.t > T.aimFor) { T.set('charge'); T.far = clamp(d + (yard ? 8 : 5), 9, 26); this.events.push({ k: 'stomp', x: T.x, z: T.z }); } break;
      case 'charge': { T.v = Math.min(this.lv(9, 10.6, 11.4), T.v + 13 * DT); if (to && T.ran < T.far * 0.4) T.turnTo(to.x, to.z, 0.55); const ahead = yard ? N.posts.find(([x, z]) => { const a = x - T.x, b = z - T.z, f = a * Math.sin(T.face) + b * Math.cos(T.face); return f > 0 && f < 9 && Math.abs(a * Math.cos(T.face) - b * Math.sin(T.face)) < 2; }) : undefined; if (ahead) T.turnTo(ahead[0], ahead[1], 0.9); const k = step(T.v); T.ran += T.v * DT; if (Math.floor(T.phase / 2.2) !== Math.floor((T.phase - T.v * DT) / 2.2)) this.events.push({ k: 'stomp', x: T.x, z: T.z }); const bump = ahead && Math.hypot(ahead[0] - T.x, ahead[1] - T.z) < 2.15; T.crashed = k < 0.45 || bump ? T.crashed + DT : 0; if (T.crashed > 0.1) { T.crashed = 0; if (T.ran < 4) { T.jam = 2.5; T.thin = 2; T.wayT = 0; } const post = yard && N.posts.some(([x, z]) => Math.hypot(x - T.x, z - T.z) < 2.6); this.events.push({ k: 'smash', x: T.x + Math.sin(T.face) * 1.6, z: T.z + Math.cos(T.face) * 1.6 }); if (post) { T.set('stun'); crash(); } else T.set('rest'); } else if (T.ran > T.far) T.set('rest'); break; }
      case 'stun': T.v = 0; break;
    }
  }
  /** Never lets the elephant stay caught behind something: after a while it is back on the road. */
  private unstick() { const T = this.tusk!, p = this.sim.player; if (Math.hypot(T.x - T.mark[0], T.z - T.mark[1]) > 2.5 || Math.hypot(T.x - p.x, T.z - p.z) < 7) { T.mark = [T.x, T.z]; T.still = 0; return; } if ((T.still += DT) < 7) return; T.still = 0; [T.x, T.z] = p.x > 20 ? [N.mouth[0] - 7, N.mouth[1]] : [0, -5]; T.mark = [T.x, T.z]; T.thin = 0; T.jam = 1; T.set('rest'); }
  private wide(a: { x: number; z: number }, b: { x: number; z: number }) { const d = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = (-(b.z - a.z) / d) * 0.9, nz = ((b.x - a.x) / d) * 0.9; return seeLine(a.x + nx, a.z + nz, b.x + nx * 0.5, b.z + nz * 0.5) && seeLine(a.x - nx, a.z - nz, b.x - nx * 0.5, b.z - nz * 0.5); }
  private blow(dmg: number, x: number, z: number, pole = false) { const s = this.sim, p = s.player; if (this.safeT > 0 || p.safe > 0) return false; this.safeT = 1.3; const d = Math.hypot(p.x - x, p.z - z) || 1, n = Math.round(dmg * this.lv(0.6, 1, 1.25)); p.hp -= n; p.flash = 1; p.kx = ((p.x - x) / d) * 9; p.kz = ((p.z - z) / d) * 9; s.events.push({ k: 'hit', f: p.id, by: 0, x: p.x, z: p.z, dx: (p.x - x) / d, dz: (p.z - z) / d, dmg: n, heavy: true } as Ev); if (this.cane && !pole) { this.cane = 0; this.pop(p.x, p.z, 'canelost', false); } if (p.hp <= 0) { p.hp = 1; this.fail('b_tusk'); } return true; }
  private hurtOne(x: number, z: number) { this.hurtN++; this.events.push({ k: 'thud', x, z }); this.pop(x, z, 'hurtone', false); this.sound('scream', x, z); if (this.hurtN >= HURT) this.fail('b_crowd'); }
  /** Someone has fallen in the elephant's way. */
  private fallen() { const T = this.tusk!, r = this.r3; let bx = 0, bz = -6; for (let i = 0; i < 40; i++) { const a = r.range(0, 6.28), d = r.range(4, 12), x = Math.sin(a) * d, z = -6 + Math.cos(a) * d * 0.8, q = { x, z }; resolve(q, 0.8); if (Math.hypot(q.x - x, q.z - z) > 0.05 || Math.hypot(x - T.x, z - T.z) < 9 || Math.hypot(x - this.sim.player.x, z - this.sim.player.z) < 5 || !this.wide(T, q) && i < 30) continue; [bx, bz] = [x, z]; break; } const id = `p${20 + this.savedN3 + this.hurtN + this.victims.length}` as Who, a = this.body(id, bx, bz, r.range(0, 6), 'cower', r.pick(['mother', 'child', 'vanik', 'potter', 'yatri', 'child'])); this.victims.push(a.id); this.sound('scream', bx, bz); }
  private tusker(live: boolean, i: Input) {
    const s = this.sim, p = s.player, T = this.tusk!; this.safeT -= DT; this.legsTick(); const front = () => T.st === 'charge' && Math.hypot(T.x + Math.sin(T.face) * 0.9 - p.x, T.z + Math.cos(T.face) * 0.9 - p.z) < 1.75;
    for (const d of this.drops) { const w = d.t; d.t += DT; if (w < 0.8 && d.t >= 0.8) { this.events.push({ k: 'drop', x: d.x, z: d.z }); if (this.by(d.x, d.z, 1.15)) this.blow(14, d.x + 0.1, d.z, true); } } this.drops = this.drops.filter((d) => d.t < 3);
    if (this.stage === 1) {
      if (!live) { return; } const V = this.victims.map((id) => this.actor(id)!).filter(Boolean); if (!V.length && (this.vicT -= DT) < 0) { this.vicT = 0.7; if (this.savedN3 + this.hurtN >= 6) { p.hp = Math.max(p.hp, 60); this.leadOn(); return; } this.fallen(); if (this.savedN3 >= 3) this.fallen(); T.aimFor = 1.5 - 0.09 * this.savedN3; }
      const v = V.sort((a, b) => Math.hypot(a.x - T.x, a.z - T.z) - Math.hypot(b.x - T.x, b.z - T.z))[0] ?? null; this.beast(v ?? { x: p.x, z: p.z }, false, () => {}); if (front()) this.blow(34, T.x, T.z); for (const a of V) { if (T.st === 'charge' && Math.hypot(T.x + Math.sin(T.face) - a.x, T.z + Math.cos(T.face) - a.z) < 1.6) { this.victims = this.victims.filter((q) => q !== a.id); a.act = 'fall'; this.actors = this.actors.filter((q) => q !== a); this.actors.push({ ...a, id: `p${60 + this.hurtN}` as Who, act: 'lie' }); this.hurtOne(a.x, a.z); if (this.failT >= 0) return; continue; } if (this.by(a.x, a.z, 1.7)) this.near = { k: 'pull', do: () => { this.victims = this.victims.filter((q) => q !== a.id); this.savedN3++; a.act = 'walk'; const w = Math.atan2(a.x - T.x, a.z - T.z) + (this.r3.next() < 0.5 ? 1.4 : -1.4); this.legs[a.id] = [[clamp(a.x + Math.sin(w) * 6, -13, 13), clamp(a.z + Math.cos(w) * 6, -17, 7)], [0, 14], [0, 34]]; this.pop(a.x, a.z, 'saved'); this.sound('step_done', a.x, a.z); } }; }
    } else if (this.stage === 2) {
      const to: P2 = this.cane ? [N.mouth[0] + 8, N.mouth[1]] : N.cane.slice().sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.z) - Math.hypot(b[0] - p.x, b[1] - p.z))[0]; this.guide(live, to); if (!live) return;
      if (!this.cane) { this.noCane += DT; for (const [x, z] of N.cane) if (this.by(x, z, 2.7)) this.near = { k: 'cane', do: () => { this.cane = 1; this.noCane = 0; this.pop(p.x, p.z, 'follows'); this.sound('pick'); } }; if (this.noCane > this.lv(16, 11, 9)) { this.noCane = 3; const c = this.town!.list.filter((q) => Math.hypot(q.x - T.x, q.z - T.z) < 25)[0]; this.hurtOne(c?.x ?? T.x, c?.z ?? T.z); if (this.failT >= 0) return; } }
      this.beast({ x: p.x, z: p.z }, false, () => {}); this.unstick(); if (front()) this.blow(34, T.x, T.z); if (this.failT >= 0) return;
      if ((this.dropT -= DT) < 0) { this.dropT = this.r3.range(1.5, 3); const x = p.x + p.vx * 0.85 + this.r3.range(-1, 1), z = p.z + p.vz * 0.85 + this.r3.range(-1, 1); if (Math.abs(x) + Math.abs(z) < 90 && p.x < 32) this.drops.push({ x, z, t: 0 }); } if (p.x > 35.5 && T.x > 36) this.inYard();
    } else if (this.stage === 3) {
      p.x = Math.max(p.x, 34.4); if (!live) return; this.beast({ x: p.x, z: p.z }, true, () => { this.crash3++; this.pop(T.x, T.z, 'crash'); this.sound('step_done', T.x, T.z); }); if (front()) this.blow(30, T.x, T.z); if (this.failT >= 0) return; const down = this.crash3 >= 3; if (T.st === 'stun') { if (down && Math.hypot(p.x - T.x, p.z - T.z) < 3.4) this.near = { k: 'climb', do: () => this.climb() }; if (T.t > (down ? 7 : 1.7)) { if (down) this.crash3 = 2; T.set('rest'); } }
    } else if (this.stage === 4 || this.stage === 5) this.riding(live, i);
  }
  private climb() { const T = this.tusk!; T.set('ridden'); this.events.push({ k: 'trumpet', x: T.x, z: T.z }); this.cut(() => this.square3(false)); }
  /** He breaks out of the yard with the hero on his neck, and runs into the full square. `calm`: later, when he already obeys. */
  private square3(calm: boolean) {
    const s = this.sim, p = s.player, r = this.r3; this.land('nagar'); this.events.push({ k: 'cut' }, { k: 'save' }); this.sky(17.6); this.town = new Town(p.id + 27, calm ? 20 : 4); this.add('king', 0, -38.4, 0).look = p; this.add('judge', 2.8, -37.6, -0.4).look = p; this.body('p1', -3, -37.8, 0.2, 'guard', 'guard'); this.victims = []; this.drops = []; this.shut = false; this.cane = 0; s.rise(calm ? -2 : 7, calm ? 5 : -14, 100, Math.PI); this.stage = calm ? 5 : 4; this.cp = calm ? 4 : 3; this.t = 0; this.liftT = -1; this.near = null;
    const spots = CROWDS.map(([x, z], k) => { const q = { x, z }; resolve(q, 0.7); if (!calm) for (const n of [0, 1]) { const o = { x: q.x + (n ? 0.75 : -0.55) + r.range(-0.2, 0.2), z: q.z + (n ? 0.45 : -0.3) }; resolve(o, 0.4); const a = this.body(`p${30 + k * 2 + n}` as Who, o.x, o.z, Math.atan2(-o.x, -5 - o.z), 'cower', FOLK3[k * 2 + n]); a.look = p; } return { ...q, hurt: false }; });
    const M = (this.mahout = new Mahout(p.x, p.z, calm ? Math.PI : -0.9, r, spots, { x: N.square[0], z: N.square[1], r: 12.6 }, this.lv(0.82, 1, 1.18) * Math.max(0.8, 1 - 0.06 * (this.tries.tusker ?? 0)))); if (calm) { M.st = 'ride'; M.calm = 1; M.v = 0; } const T = (this.tusk = new Tusker(M.x, M.z, M.face)); T.set(calm ? 'calm' : 'ridden'); this.mount = { k: 'tusker', x: M.x, z: M.z, face: M.face, v: M.v }; const w = this.body('p50', WAIN[0] - 0.3, WAIN[1] + 1, 1.57, 'lie', 'potter'); void w; if (calm) this.events.push({ k: 'banner', a: 'b_ride3', b: 'b_ride3b' }); else this.events.push({ k: 'banner', a: 'b_broke3', b: 'b_broke3b' }, { k: 'smash', x: M.x, z: M.z }, { k: 'trumpet', x: M.x, z: M.z }); if (!calm) this.sound('scream');
  }
  /** On the elephant's neck: first he is mad, then he obeys. */
  private riding(live: boolean, i: Input) {
    const s = this.sim, p = s.player, T = this.tusk!, M = this.mahout!, m = this.mount; if (!live) { M.v = Math.max(0, M.v - 6 * DT); T.v = M.v; if (m) m.v = M.v; return; } const lifting = this.liftT >= 0 && this.liftT < 2.9; if (m) M.step(lifting ? still(i) : i); else M.t += DT; if (lifting) M.v *= 0.86;
    const wx = M.x, wz = M.z; resolve(M, 1.05); if (Math.hypot(M.x - wx, M.z - wz) > 0.03) M.v = Math.min(M.v, 2.2); if (this.stage === 5 && this.liftT < 1.5) { const dx = M.x - WAIN[0], dz = M.z - WAIN[1], d = Math.hypot(dx, dz) || 1; if (d < 3) { M.x = WAIN[0] + (dx / d) * 3; M.z = WAIN[1] + (dz / d) * 3; M.v = Math.min(M.v, 0.6); } }
    [T.x, T.z, T.face, T.v, T.phase] = [M.x, M.z, M.face, M.v, M.phase]; if (m) { [m.x, m.z, m.face, m.v] = [M.x, M.z, M.face, M.v]; if (M.st !== 'thrown') { p.x = M.x; p.z = M.z; } } T.t += DT; if (this.stage === 4) for (const [k, q] of M.spots.entries()) for (const n of [0, 1]) { const a = this.actor(`p${30 + k * 2 + n}` as Who); if (a && !q.hurt) a.act = M.goal === q || Math.hypot(M.x - q.x, M.z - q.z) < 7 ? 'cower' : 'idle'; }
    for (const e of M.events.splice(0)) {
      if (e === 'step') this.events.push({ k: 'stomp', x: M.x, z: M.z }); if (e === 'aim') { this.events.push({ k: 'trumpet', x: M.x, z: M.z }); this.sound('scream', M.goal!.x, M.goal!.z); } if (e === 'turned') { this.pop(M.x, M.z, 'turned3'); this.sound('step_done'); } if (e === 'warn') this.events.push({ k: 'trumpet', x: M.x, z: M.z }); if (e === 'held') { this.pop(M.x, M.z, 'held3'); this.sound('grab'); } if (e === 'slip') { this.pop(M.x, M.z, 'slip3', false); this.sound('ouch'); } if (e === 'angry') { this.pop(M.x, M.z, 'angry3', false); this.events.push({ k: 'trumpet', x: M.x, z: M.z }); }
      if (e === 'harm') { const k = M.spots.findIndex((q) => q.hurt && Math.hypot(q.x - M.x, q.z - M.z) < 4.5); for (const n of [0, 1]) { const a = this.actor(`p${30 + k * 2 + n}` as Who); if (a) { a.act = 'lie'; a.look = undefined; } } this.hurtN = M.harms - 1; this.hurtOne(M.x + Math.sin(M.face) * 2, M.z + Math.cos(M.face) * 2); if (this.failT >= 0) return; }
      if (e === 'thrown') this.events.push({ k: 'thrown', x: M.x, z: M.z }); if (e === 'calm') { this.stage = 5; this.t = 0; this.cp = 4; T.set('calm'); for (const k of M.spots.keys()) for (const n of [0, 1]) { const a = this.actor(`p${30 + k * 2 + n}` as Who); if (a && a.act !== 'lie') a.act = 'cheer'; } this.events.push({ k: 'save' }, { k: 'banner', a: 'b_calm', b: 'b_ride3b' }); this.sound('cleared'); this.sound('cheer'); }
    }
    if (M.st === 'thrown') { if (m) { if (M.t < 0.5) { const w = 3.4 * (M.t / 0.5) * (M.tilt < 0 ? -1 : 1); p.x = M.x + Math.cos(M.face) * w; p.z = M.z - Math.sin(M.face) * w; } else { this.mount = null; T.set('stun'); resolve(p, 0.45); this.safeT = 0; p.safe = 0; this.blow(16, M.x, M.z); this.safeT = 2; } } else { M.v = 0; if (Math.hypot(p.x - M.x, p.z - M.z) < 4.2) this.near = { k: 'climb', do: () => { M.again(); T.set('ridden'); this.mount = { k: 'tusker', x: M.x, z: M.z, face: M.face, v: 0 }; this.sound('jump'); } }; } return; }
    if (this.stage !== 5) return; if (this.town) for (const c of this.town.list) { const dx = c.x - M.x, dz = c.z - M.z, d = Math.hypot(dx, dz); if (d < 2.3 && d > 0.01) { c.x += (dx / d) * 4 * DT; c.z += (dz / d) * 4 * DT; } }
    if (this.liftT < 0) { this.guide(true, WAIN); if (Math.hypot(M.x - WAIN[0], M.z - WAIN[1]) < 5.4) this.near = { k: 'lift3', do: () => this.cut(() => { this.liftT = 0; M.x = WAIN[0] - 4.1; M.z = WAIN[1]; M.face = Math.PI / 2; M.v = M.w = 0; if (this.town) this.town.list = this.town.list.filter((c) => Math.hypot(c.x - WAIN[0] + 2, c.z - WAIN[1] - 3) > 8); this.events.push({ k: 'cut' }); this.guide(false, null); this.sound('charge'); }) }; return; }
    const was = this.liftT; this.liftT += DT; if (lifting) { const a = Math.atan2(WAIN[0] - M.x, WAIN[1] - M.z); M.face = turn(M.face, a, 1.6 * DT); } if (was < 1.3 && this.liftT >= 1.3) this.sound('creak'); if (was < 1.7 && this.liftT >= 1.7) { const w = this.actor('p50'); if (w) { w.act = 'idle'; w.to = { x: WAIN[0] - 4.5, z: WAIN[1] + 3.6, v: 2.4 }; } } if (was < 2.6 && this.liftT >= 2.6) { this.roar3(); this.pop(WAIN[0], WAIN[1], 'saved'); this.events.push({ k: 'banner', a: 'b_lift3', b: 'b_king3' }); }
    if (this.liftT > 2.9) { this.guide(true, [0, -30]); if (Math.hypot(M.x, M.z + 31.5) < 5) { this.stage = 6; this.cut(() => this.praise()); } }
  }
  private roar3() { this.sound('cheer'); this.sound('cleared'); }
  /** The king has seen everything. */
  private praise() { const s = this.sim, p = s.player; this.events.push({ k: 'cut' }); this.mount = null; this.mahout = null; this.shut = false; this.drops = []; this.town = new Town(p.id + 40, 20); s.rise(0, -34.6, 100, Math.PI); const T = this.tusk!; [T.x, T.z, T.face] = [8.6, -32, -2]; T.st = 'calm'; this.actors = this.actors.filter((a) => ['king', 'judge', 'p1'].includes(a.id)); const q = this.add('stranger', -5.4, -34.4, 1.8); q.look = p; this.say([{ by: 'king', k: 'king1', g: 'point' }, { by: 'judge', k: 'king2' }, { by: 'me', k: 'king3', g: 'namaste' }, { by: 'king', k: 'king4', g: 'proud' }, { by: 'stranger', k: 'king5', g: 'laugh' }], () => { this.stage = 7; this.t = 0; this.sound('cheer'); }); }
  // ---------- tick ----------
  protected inVillage(i: Input, talking: boolean) {
    if (this.zone?.id !== 'nagar') { super.inVillage(i, talking); return; } const s = this.sim, p = s.player, raw = i, from = s.events.length, live = !talking && this.cutT < 0 && this.failT < 0 && s.mode !== 'lost' && !this.wait; if (this.failT >= 0) i = still(i);
    this.near = null; const bet = this.job === 'bet', fight = this.part === 'stable' && this.stage >= 1 && this.stage < 3; this.armed = bet || fight; const calm = this.hold || this.mount, seated = i;
    i = { ...i, sheath: false, weapon: -1 }; if (!this.armed) i = { ...i, attack: false, press: false, block: false }; if (bet && this.shots <= 0) i = { ...i, attack: p.st === 'draw' ? false : false, press: false }; if (calm) i = still(i); s.sheath = !this.armed; s.pace = this.stack ? 0.86 : 1; if (this.stack || this.part === 'work' && !this.job) i.dodge = false;
    const fear = this.part === 'tusker' && this.stage > 0 && this.stage < 5 ? this.tusk : null; this.town?.step(p, !this.stack && !fear, fear);
    if (this.part === 'thief') this.gateTalk(); else if (this.part === 'work') this.working(live, seated); else if (this.part === 'shop') this.evening(live); else if (this.part === 'stable') this.guarding(live); else if (this.part === 'tusker') { this.tusker(live, seated); if (this.stage === 7 && this.t > 1.6) { this.stage = 8; this.cut(() => { this.part = 'over'; this.events.push({ k: 'over' }, { k: 'save' }); }); } }
    const hx = p.x, hz = p.z; s.step(i); if (this.mount) { p.x = hx; p.z = hz; p.vx = p.vz = 0; } if (s.loot.length) for (const l of s.loot) if (l.kind === 'arrow') l.t = 999; s.loot = s.loot.filter((l) => l.kind !== 'arrow');
    for (const e of s.events.slice(from) as Ev[]) { if (e.k === 'loot' && e.what === 'coin') this.coins += e.n; if (e.k === 'loose' && e.f === p.id && bet) this.shots--; }
    if (s.mode === 'lost') { this.lostT += DT; if (this.lostT > 2.4 || (this.lostT > 0.7 && (raw.press || raw.go || raw.dodge))) this.cut(() => this.retry()); return; } if (this.failT >= 0) { this.failT += DT; if (this.failT > 2.8 || (this.failT > 1 && (raw.dodge || raw.press))) this.cut(() => this.retry()); }
  }
  protected onRoad(i: Input) { if (this.part === 'thief' && this.run) { this.chase3(i); return; } if (this.part === 'derby' && this.derby) { this.racing(i); return; } super.onRoad(i); }
  heal() { return this.derby || this.mount ? false : super.heal(); }
  // ---------- what the player sees ----------
  timer() { if (this.cutT < 0 && !this.talk && this.failT < 0 && chapter3(this.part)) { const c = { left: this.clock, full: this.full }; if (this.part === 'work' && this.job === 'cook') return { left: Math.max(0, 42 - this.jobT), full: 42, k: 'foodhot' as Key }; if (this.job === 'colt' && this.hold) return { left: Math.max(0, this.hold.need - this.hold.on), full: this.hold.need, k: 'stay3' as Key }; if (this.part === 'thief' && this.stage === 2) return { ...c, k: 'river3' as Key }; if (this.part === 'work' && this.stage < 3 && !this.job) return { ...c, k: 'sunset' as Key }; if (this.part === 'stable' && this.stage === 1) return { ...c, k: 'morning' as Key }; return null; } return chapter3(this.part) ? null : super.timer(); }
  get fights() { return chapter3(this.part) ? this.part === 'stable' || (this.part === 'tusker' && this.stage > 0 && this.stage < 4) : super.fights; }
  goal(): Goal | null {
    if (this.part === 'create' || this.part === 'over' || !chapter3(this.part)) return super.goal(); if (this.talk || this.cutT >= 0 || this.wait || this.failT >= 0) return null; const g = (q: Key, r: Key, at: P2[] = [], n = 0, of = 0, w?: Key): Goal => ({ g: q, r, at, n, of, w });
    switch (this.part) {
      case 'thief': if (this.stage === 0) return g('g_gate', 'r_guard', [[0, 54.5]], 0, 0, 'w_gate'); return this.stage === 2 ? g('g_thief', 'r_thief') : null;
      case 'work': { if (this.job === 'colt') return g('g_colt', 'r_colt'); if (this.job === 'bet') return g('g_bet', 'r_bet'); if (this.job === 'cook') return g('g_cook', this.way.length ? 'r_way' : 'r_cook', [N.door], this.stack, POTS, 'w_palace'); if (this.stage === 2) return g('g_pay', 'r_pay', [[N.clerk[0] + 1.2, N.clerk[1] + 1]], 0, 0, 'w_stable'); if (this.stage !== 1) return null; const L = JOBS.filter((j) => !this.jobs[j]), K = L.length ? L : JOBS; return { ...g('g_work', this.way.length ? 'r_way' : 'r_work', K.map((j) => this.jobAt(j))), names: K.map((j) => `w_${j}` as Key) }; }
      case 'shop': return this.stage === 1 ? g('g_shop', this.way.length ? 'r_way' : 'r_shop', [N.shop], 0, 0, 'w_cloth') : this.stage === 2 ? g('g_rest', this.way.length ? 'r_way' : 'r_rest', [[N.clerk[0] + 1.2, N.clerk[1] + 1]], 0, 0, 'w_stable') : null;
      case 'stable': return this.stage === 1 ? g('g_night', this.burning.length ? 'r_night2' : 'r_night') : null;
      case 'derby': { const r = this.derby!; if (this.stage !== 2) return null; return g('g_derby', r.rivals.some((q) => q.st === 'warn') ? 'r_shove' : r.time > 14 ? 'r_derby2' : 'r_derby'); }
      case 'tusker': { const V = this.victims.map((id) => this.actor(id)).filter(Boolean).map((a) => [a!.x, a!.z] as P2); if (this.stage === 1) return g('g_pull', 'r_pull', V, this.hurtN, HURT, 'w_help'); if (this.stage === 2) return this.cane ? this.behind() ? { ...g('g_lead', 'r_come', [[this.tusk!.x, this.tusk!.z]]), names: ['w_tusk'] } : g('g_lead', this.way.length ? 'r_way' : 'r_lead', [[N.mouth[0] + 6, N.mouth[1]]], 0, 0, 'w_yard') : g('g_cane', 'r_cane', N.cane, 0, 0, 'w_cane'); if (this.stage === 3) return this.crash3 >= 3 && this.tusk!.st === 'stun' ? g('g_climb', 'r_climb', [[this.tusk!.x, this.tusk!.z]]) : g('g_yard', 'r_yard', N.posts, Math.min(3, this.crash3), 3); if (this.stage === 4) return this.mount ? { ...g('g_hold', this.mahout?.shake ? 'r_shake3' : 'r_hold', this.mahout?.goal ? [[this.mahout.goal.x, this.mahout.goal.z]] : [], this.hurtN, HURT), names: ['w_people3'] } : g('g_climb', 'r_climb', [[this.tusk!.x, this.tusk!.z]]); if (this.stage === 5 && (this.liftT < 0 || this.liftT > 2.9)) return this.liftT < 0 ? g('g_lift3', this.way.length ? 'r_way' : 'r_ride3', [WAIN], 0, 0, 'w_wain3') : g('g_king3', this.way.length ? 'r_way' : 'r_ride3', [[0, -31.5]], 0, 0, 'king'); return null; }
    } return null;
  }
}
void THIEF_LEN; void turn;

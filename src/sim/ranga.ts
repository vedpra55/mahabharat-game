import type { Key } from '../text';
import { PARTS4, still, type Goal, type Line, type Part, type Who } from './agni';
import { Virat } from './virat';
import { Runner, makeCourse, place, type RoadId } from './road';
import { Bout } from './bout';
import { Rath } from './rath';
import { gain, type Piece } from './look';
import { DT, type Ev, type Fighter, type Input } from './sim';
import { resolve } from './nav';
import { Rng, clamp, lerp, smooth, turn } from './rng';
import { FAIR, RANGA as N } from './rangmap';
import { Town } from './town';
/** Chapter 4, "Rangabhumi": the festival of Brahma, the arrows, the giant Jimuta, three sword matches, the man with the amulet, and the chase in the rain. */
type P2 = [number, number];
/** One mark for one arrow. It stands up when its turn comes. */
export interface Board { k: 'still' | 'cart' | 'swing' | 'fish'; x0: number; x: number; z: number; y: number; amp: number; w: number; ph: number; up: number; st: 'down' | 'up' | 'hit' | 'gone'; t: number; at: number }
export const ARROWS4 = 10, HITS = 3; const FOE3 = ['chapal', 'dhaal', 'bhaal'] as const, TIP = ['sw_a', 'sw_b', 'sw_c'] as const;
const chapter4 = (p: string): p is (typeof PARTS4)[number] => (PARTS4 as readonly string[]).includes(p);
export class Ranga extends Virat {
  boards: Board[] = []; /** points for each arrow, mine and his */ marks: number[] = []; hisMarks: number[] = []; private hisPlan: number[] = []; private hisT = -1; private shotT4 = 0; bout: Bout | null = null; /** Ballav lifts the giant and whirls him round: seconds since it began */ feat = -1; rath: Rath | null = null; /** the sword matches: clean hits of each side, and seconds until they start again */ my = 0; his4 = 0; restT = 0; duel: Fighter | null = null; foeN = 0; /** burning oil on the sand: it grows, then it hurts */ burns: { x: number; z: number; t: number }[] = []; private burnT4 = 0; private scorch = 0; private horned = false; /** how loud the people are, 0 to 1 */ cheer = 0; blessed = false; amulet: P2 | null = null; /** the stranger shows his face */ bare = false; private ran4 = 0; private hopT = 0;
  protected clear() { super.clear(); this.boards = []; this.marks = []; this.hisMarks = []; this.hisT = -1; this.bout = null; this.feat = -1; this.rath = null; this.my = this.his4 = 0; this.restT = 0; this.duel = null; this.foeN = 0; this.burns = []; this.horned = false; this.sim.gust = 0; this.cheer = 0; this.blessed = false; this.amulet = null; this.bare = false; this.ran4 = 0; this.sim.mercy = null; }
  data() { const d = super.data(); if (this.part !== 'over' && chapter4(this.part)) d.stage = this.cp; return d; }
  get me() { return this.rath && !this.run ? { x: this.rath.x, z: this.rath.z, face: this.rath.face } : super.me; }
  get arms() { return chapter4(this.part) ? [] : super.arms; }
  protected road(id: RoadId) { if (id !== 'rath') return super.road(id); this.course = makeCourse(id, 1 + Math.floor(this.r3.next() * 9999)); this.sim.mode = 'life'; return this.course; }
  retry() { const p = this.part; if (p === 'create' || p === 'over' || !chapter4(p)) { super.retry(); return; } this.tries[p] = (this.tries[p] ?? 0) + 1; this.start(p, this.cp); }
  /** People shout and clap; it dies away by itself. */
  protected roar(k = 1, s = 'cheer') { this.cheer = Math.max(this.cheer, k); this.sound(s); }
  /** A piece of the champion's dress. */
  protected dress(p: Piece) { gain(this.look, p, true); this.events.push({ k: 'found', p }, { k: 'save' }); }
  protected mark(cp: number) { this.cp = cp; this.events.push({ k: 'save' }); }
  // ---------- starting each part ----------
  start(p: Part, stage = 0) {
    if (!chapter4(p)) { super.start(p, stage); return; }
    this.r3 = new Rng(Math.floor(this.sim.rng.next() * 1e6) + 13 * (this.tries[p] ?? 0)); this.clear(); this.chapter = 4; this.part = p; this.stage = 0; this.cp = stage; this.cowsAt = []; this.armed = false; const s = this.sim, n = this.tries[p] ?? 0, again = n > 0; this.feel(); s.hurt = this.lv(0.45, 0.85, 1.1); s.gear.tier[0] = 1; s.gear.tier[3] = 1; s.player.weapon = 0; this.events.push({ k: 'cut' }, { k: 'save' });
    switch (p) {
      case 'arena': this.land('ranga'); this.sky(7.4); s.rise(...N.start, 100, Math.PI); this.town = new Town(s.player.id + 3, 30, FAIR); this.fair(); this.stage = 1; this.events.push({ k: 'banner', a: 'b_fair', b: 'b_fair2' }); this.cheer = 0.4; break;
      case 'archery': this.archers(again); break;
      case 'wrestle': this.wrestle(stage, again, n); break;
      case 'swords': this.swords(clamp(stage, 0, 2), again); break;
      case 'final': this.final4(clamp(stage, 0, 2), again); break;
      case 'rath': { const c = this.road('rath'); this.sky(21.2, 'rain'); s.env.sky.rain = 0.85; const ease = Math.max(0.72, 1 - 0.07 * n) * this.lv(0.86, 1, 1.12); this.rath = new Rath(c, this.r3.next() * 1e4, stage ? 1 : 0, ease, this.lv(0.15, 0.11, 0.06)); this.full = this.rath.left4; this.armed = true; s.player.weapon = 3; this.stage = 1; this.t = 0; this.count = again ? 1.2 : 2.2; this.events.push({ k: 'banner', a: stage ? 'b_wheel' : 'b_chase4', b: stage ? undefined : 'b_chase5' }); break; }
    }
  }
  /** People who are always about the ground: the king, his judge, priests, drummers. */
  private court(drums = true) {
    const p = this.sim.player; this.add('king', ...N.king, 0, 'sit'); const j = this.add('judge', 3.4, -18.9, -0.1); j.look = p; j.body = 'acharya'; this.body('p1', -3.2, -19, 0, 'guard', 'guard'); this.body('p2', 5.6, -18.8, 0, 'guard', 'guard'); this.body('p3', -5.4, -18.4, 0.3, 'pray', 'priest');
    if (drums) for (const [i, [a, d, act]] of ([[-0.12, 20.8, 'drum'], [0.02, 21.2, 'drum'], [0.15, 20.8, 'conch']] as [number, number, string][]).entries()) { const w = 12.5 * (Math.PI / 10) + a; this.body(`p${4 + i}` as Who, Math.sin(w) * d, Math.cos(w) * d, w + Math.PI, act, i === 2 ? 'priest' : 'drummer'); }
  }
  private fair() { const p = this.sim.player, [x, z] = N.pit; const b = this.add('ballav', x + 2.6, z + 0.4, 1.57); b.look = p; this.body('p1', x - 2.2, z - 1.6, 0.9, 'grapple', 'malla'); this.body('p2', x - 0.9, z - 0.6, 0.9 + Math.PI, 'grapple', 'malla'); this.body('p3', N.altar[0] - 2.3, N.altar[1], 1.57, 'sit', 'priest'); this.body('p4', N.altar[0], N.altar[1] + 2.4, Math.PI, 'sit', 'priest'); this.body('p5', N.altar[0] + 2.2, N.altar[1] - 0.8, -1.4, 'pray', 'yatri'); this.body('p6', N.arms[0] - 2.2, N.arms[1] + 3, 3, 'guard', 'guard'); this.body('p7', -3.4, 36.2, 0, 'guard', 'guard'); this.body('p8', 3.4, 36.2, 0, 'guard', 'guard'); this.body('p9', x + 3.4, z + 3.6, -2.4, 'cheer', 'child'); }
  private toArena(hour: number, w: 'clear' | 'cloudy' = 'clear') { this.land('ranga'); this.sky(hour, w); this.court(); }
  // ---------- 1: the fair, a lesson, the gate ----------
  private walk4(live: boolean, i: Input) {
    const s = this.sim, p = s.player; if (this.stage === 1) {
      const to: P2 = [N.pit[0] + 3.6, N.pit[1] + 0.4]; this.guide(live, to); if (!live) return; p.z = Math.max(p.z, 35.4);
      if (!this.blessed && this.by(...N.altar, 3)) this.near = { k: 'bless', do: () => { this.blessed = true; p.hp = 100; this.pop(p.x, p.z, 'blessed'); this.sound('bell'); } };
      if (this.by(N.pit[0] + 2.6, N.pit[1] + 0.4, 3)) this.near = { k: 'talkb', do: () => { p.vx = p.vz = 0; this.say([{ by: 'ballav', k: 'far1', g: 'laugh' }, { by: 'ballav', k: 'far2', g: 'point' }], () => this.cut(() => { this.events.push({ k: 'cut' }); this.stage = 2; this.t = 0; this.near = null; this.actors = this.actors.filter((a) => a.id !== 'ballav' && a.id !== 'p1' && a.id !== 'p2'); this.bout = new Bout(this.r3, 1, 0.8, true); this.events.push({ k: 'banner', a: 'b_lesson' }); })); } };
    } else if (this.stage === 2) { const b = this.bout!; if (live) this.grapple(i); [p.x, p.z, p.vx, p.vz] = [N.pit[0] - 0.55 + b.off, N.pit[1], 0, 0]; p.face = 1.57; if (b.st === 'done') { this.stage = 3; this.bout = null; const q = this.add('ballav', p.x + 1.8, p.z, -1.57); q.look = p; this.say([{ by: 'ballav', k: 'far3', g: 'laugh' }, { by: 'ballav', k: 'far4', g: 'fear' }], () => { this.stage = 4; this.sound('conch'); this.cheer = 0.8; this.sound('cheer'); }); } }
    else if (this.stage === 4) { const to: P2 = [0, 34.6]; this.guide(live, to); if (live && p.z < 36.6 && Math.abs(p.x) < 4) { this.stage = 5; this.cut(() => this.start('archery')); } }
  }
  /** Runs the wrestling and passes on what happened. */
  /** where the two wrestle */ get mat(): P2 { return this.part === 'arena' ? N.pit : [0, 0]; }
  protected grapple(i: Input) {
    const b = this.bout!, x = this.mat[0] + b.off, z = this.mat[1]; b.step(i); for (const e of b.events.splice(0)) {
      if (e === 'good') this.sound('push', x, z); if (e === 'ask') this.sound('tap', x, z); if (e === 'miss') { this.sound('ouch', x, z); this.cheer = Math.max(this.cheer, 0.25); } if (e === 'grab' || e === 'stood') this.sound('grab', x, z); if (e === 'grip') this.sound('swing', x, z); if (e === 'stood') this.pop(x - 0.6, z, 'stood'); if (e === 'caught') { this.sound('ouch', x, z); this.pop(x - 0.6, z, 'caught4', false); } if (e === 'loose') { this.sound('charge', x, z); this.cheer = Math.max(this.cheer, 0.6); } if (e === 'slipped') this.pop(x + 0.7, z, 'slipped', false); if (e === 'free') this.pop(x, z, b.by === 'him' ? 'gotfree' : 'hefree', b.by === 'him'); if (e === 'taught') this.sound('step_done'); if (e === 'count') this.sound('beat4', x, z);
      if (e === 'throw') this.sound('grunt', x, z); if (e === 'land') { const [fx, fz] = b.kind === 'shoulder' ? [-1.5, 0.3] : b.kind === 'hip' ? [0.35, 1] : [1.45, 0]; this.events.push({ k: 'stomp', x: x + (b.by === 'me' ? fx : -fx), z: z + fz }); this.sound('slam4', x, z); if (b.by === 'me') this.roar(0.8); else { this.cheer = 0.5; this.sound('gasp'); } }
      if (e === 'out' && !b.lesson) { if (b.by === 'me') { this.roar(1); if (b.my < b.need) this.events.push({ k: 'banner', a: 'b_throw1' }); } else { this.sound('gasp'); if (b.his < b.need) this.events.push({ k: 'banner', a: 'b_thrown1' }); } }
    }
  }
  // ---------- 2: ten arrows ----------
  private archers(again: boolean) {
    const s = this.sim, r = this.r3, n = this.tries.archery ?? 0; this.toArena(8.8); s.rise(-2.4, N.line[1], 100, Math.PI); const d = this.add('dhanu', 3.4, N.line[1], Math.PI); d.look = s.player; this.shots = ARROWS4; s.player.weapon = 3; this.marks = []; this.hisMarks = [];
    const K: Board['k'][] = ['still', 'still', 'still', 'still', 'cart', 'cart', 'cart', 'swing', 'swing', 'fish'], X = [-1.5, 3.8, -6, 1.5, -2, 2, 0, -2.6, 2.4, 0]; this.boards = K.map((k, i) => ({ k, x0: X[i] + (k === 'fish' ? 0 : r.range(-0.8, 0.8)), x: X[i], z: k === 'fish' ? -9 : N.rows[k === 'swing' ? 1 : i === 0 ? 0 : i === 3 ? 2 : i === 6 ? 2 : i % 3], y: 1.4, amp: k === 'cart' ? r.range(2.6, 4) : k === 'swing' ? r.range(2, 2.7) : k === 'fish' ? 1.5 : 0, w: k === 'cart' ? r.range(0.8, 1.1) + (i - 4) * 0.12 : k === 'swing' ? r.range(1.5, 1.8) : k === 'fish' ? 1.35 : 0, ph: r.range(0, 6), up: 0, st: 'down', t: 0, at: 0 }));
    // his arrows are dealt before the match; every lost try he is a little less sure
    const slip = 0.24 + 0.12 * n + this.lv(0.2, 0, -0.06); this.hisPlan = K.map((k) => { const q = r.next(); return k === 'fish' ? (q < 0.25 ? 5 : q < 0.7 ? 2 : 0) : q < slip * 0.35 ? 0 : q < slip ? 1 : q < 0.62 + slip * 0.5 ? 2 : 3; }); this.hisT = -1;
    const go = () => { this.stage = 1; this.t = 0; this.next4(); this.events.push({ k: 'banner', a: 'b_arch', b: 'b_arch2' }); this.sound('conch'); }; if (again) { go(); return; }
    this.eye = { x: N.king[0], z: N.king[1] + 1 }; this.roar(0.9); this.say([{ by: 'king', k: 'far5', g: 'proud' }, { by: 'dhanu', k: 'arc1', g: 'laugh' }], () => { this.eye = null; go(); });
  }
  private next4() { const b = this.boards[this.marks.length]; if (!b) return; b.st = 'up'; b.t = 0; this.shotT4 = 0; const k = this.marks.length; this.sim.gust = k < 2 || k === 9 ? 0 : this.r3.range(2.4, 5.6) * (this.r3.next() < 0.5 ? -1 : 1) * this.lv(0.5, 1, 1.4); if (this.marks.length === 4 || this.marks.length === 7 || this.marks.length === 9) { this.events.push({ k: 'banner', a: this.marks.length === 4 ? 'b_move' : this.marks.length === 7 ? 'b_swing' : 'b_fish', b: this.marks.length === 9 ? 'b_fish2' : undefined }); this.sound('drums4'); } else this.sound('creak', b.x, b.z); }
  get total() { return this.marks.reduce((a, b) => a + b, 0); } get hisTotal() { return this.hisMarks.reduce((a, b) => a + b, 0); }
  private shootOut4(live: boolean) {
    const s = this.sim, p = s.player; p.x = clamp(p.x, -7, 2.2); p.z = clamp(p.z, N.line[1] - 0.6, N.line[1] + 1.6); for (const b of this.boards) { b.t += DT; b.up = clamp(b.up + (b.st === 'up' ? 1.8 : b.st === 'hit' && b.t < 1.1 ? 0 : -2) * DT, 0, 1); b.ph += b.w * DT; if (b.st === 'up' || (b.st === 'hit' && b.k !== 'still' && b.t < 1)) { b.x = b.x0 + Math.sin(b.ph) * b.amp; b.y = b.k === 'swing' ? 1.5 + 0.55 * (1 - Math.cos((Math.sin(b.ph) * b.amp) / 3.1)) * 3 : b.k === 'fish' ? 2.1 + 0.55 * Math.cos(b.ph) : 1.4; } }
    if (!live) return; const b = this.boards[this.marks.length]; if (this.stage === 1 && b) {
      let done = -1; for (const a of s.arrows) if (a.team === 0 && b.up > 0.5) { const dt = DT, was = a.z - a.vz * dt; if ((was - b.z) * (a.z - b.z) <= 0 && Math.abs(a.vz) > 1) { const dx = Math.abs(a.x - b.x); if (dx < 1.02) { done = b.k === 'fish' ? (dx < 0.4 ? 5 : 2) : dx < 0.27 ? 3 : dx < 0.62 ? 2 : 1; b.at = a.x - b.x; a.left = -1; s.arrows = s.arrows.filter((q) => q !== a); break; } } }
      const flying = s.arrows.some((a) => a.team === 0); if (done < 0 && this.shots < ARROWS4 - this.marks.length && !flying && this.shotT4 > 0.5) done = 0; this.shotT4 += DT;
      if (done >= 0) { this.marks.push(done); b.st = done ? 'hit' : 'gone'; b.t = 0; this.events.push({ k: 'point', x: b.x, z: b.z, me: true }); if (done) { this.events.push({ k: 'potshot', x: b.x, z: b.z }); this.pop(b.x, b.z, `pt${done}` as Key); this.roar(done === 5 ? 1 : done === 3 ? 0.75 : 0.35, done >= 3 ? 'cheer' : 'clap'); } else { this.pop(b.x, b.z, 'missed', false); this.sound('gasp'); } this.hisT = 0; }
    }
    if (this.hisT >= 0) { const w = this.hisT; this.hisT += DT; const d = this.actor('dhanu'); if (d) { d.look = undefined; d.act = 'aim'; d.face = Math.PI + 0.18; } if (w < 0.75 && this.hisT >= 0.75) { this.sound('loose', 3.4, N.line[1]); s.arrows.push({ id: s.nextId++, x: 3.2, z: N.line[1] - 0.8, vx: 5.6, vz: -34, h: 1.5, vh: 1.6, left: 0.5, dmg: 0, team: 3, from: 0, power: 1 }); } if (w < 1.3 && this.hisT >= 1.3) { const q = this.hisPlan[this.hisMarks.length] ?? 0; this.hisMarks.push(q); this.pop(6, -5, q ? (`pt${q}` as Key) : 'missed', false); } if (this.hisT > 1.7) { this.hisT = -1; if (this.marks.length < ARROWS4) this.next4(); else { this.stage = 2; this.t = 0; } } }
    if (this.stage === 2 && this.t > 0.4) { if (this.total >= this.hisTotal) { this.stage = 3; this.t = 0; this.events.push({ k: 'banner', a: 'b_archwon' }); this.sound('cleared'); this.roar(1); } else { this.stage = 4; this.fail('b_archlost'); } }
    if (this.stage === 3 && this.t > 1.9) { this.stage = 5; const d = this.actor('dhanu')!; d.act = 'idle'; d.look = p; this.say([{ by: 'dhanu', k: 'arc2', g: 'namaste' }, { by: 'me', k: 'arc3', g: 'proud' }], () => { this.dress('patka'); this.t = 0; this.stage = 6; }); } if (this.stage === 6 && this.t > 2.4) { this.stage = 7; this.cut(() => this.start('wrestle')); }
  }
  // ---------- 3: Jimuta ----------
  private wrestle(cp: number, again: boolean, n: number) {
    const s = this.sim; this.toArena(14.6); s.rise(-3.2, 0, 100, 1.57); const b = this.add('ballav', -4.6, 4.6, 2.4); b.look = s.player; const go = () => { this.stage = 1; this.t = 0; this.actors = this.actors.filter((a) => a.id !== 'jimuta'); this.bout = new Bout(this.r3, 2, this.lv(0.78, 1, 1.2) * Math.max(0.68, 1 - 0.09 * n) * (this.blessed ? 0.96 : 1)); this.events.push({ k: 'banner', a: 'b_wrestle', b: 'b_wrestle2' }); this.sound('drums4'); }; void cp;
    this.add('jimuta', 3.2, 0, -1.57, 'boast').look = s.player; if (again) { go(); return; } for (const [i, x] of [5.5, 7].entries()) this.body(`p${11 + i}` as Who, x, -4 - i * 1.6, 1 + i, 'lie', 'malla'); this.cheer = 0.5; this.say([{ by: 'jimuta', k: 'jim1', g: 'laugh' }, { by: 'ballav', k: 'jim2', g: 'point' }], go);
  }
  private ring(live: boolean, i: Input) {
    const s = this.sim, p = s.player, b = this.bout; if (b && this.stage === 1) { if (live) this.grapple(i); p.x = b.off - 0.55; p.z = 0; p.vx = p.vz = 0; p.face = 1.57; if (b.st === 'done') { if (b.my >= b.need) { this.stage = 2; this.t = 0; this.roar(1); this.events.push({ k: 'banner', a: 'b_wrestwon' }); this.sound('cleared'); } else { this.stage = 9; this.fail('b_wrestlost'); } } return; }
    if (this.stage === 2 && this.t > 2 && live) { this.stage = 3; this.bout = null; p.x = -2.6; p.z = 1.6; const j = this.add('jimuta', 3.6, 0, -1.57, 'mace'); j.look = p; const q = this.actor('ballav')!; q.x = -3.4; q.z = 3.4; this.say([{ by: 'jimuta', k: 'jim3', g: 'angry' }, { by: 'ballav', k: 'jim4', g: 'proud' }], () => { this.stage = 4; this.feat = 0; this.sound('drums4'); this.events.push({ k: 'cut' }); }); }
    if (this.stage === 4) { const w = this.feat, f = (this.feat += DT), hit = (t: number) => w < t && f >= t, B = this.actor('ballav')!, J = this.actor('jimuta')!; B.look = J.look = undefined; p.face = turn(p.face, Math.atan2(-p.x, -p.z), 4 * DT);
      if (f < 1.5) { const k = smooth(0, 1.5, f); B.x = lerp(-3.4, -0.6, k); B.z = lerp(3.4, 0, k); J.x = lerp(3.6, 0.6, k * k); B.act = J.act = 'walk'; B.vx = 2; J.vx = -3; B.face = 1.57; J.face = -1.57; } else { B.vx = J.vx = 0; B.x = B.z = 0; const spin = FEAT.spin(f); B.face = 1.57 + spin; B.act = 'hold'; }
      if (hit(1.5)) { this.events.push({ k: 'grab', x: 0, z: 0 }); this.sound('grab', 0, 0); } if (hit(2.4)) this.sound('grunt', 0, 0); if (hit(3)) this.roar(1); if (hit(4.6)) this.roar(1); const [, , , , end] = FEAT.at; if (f > end) { const q = FEAT.fly(f); J.x = q.x; J.z = q.z; } if (hit(FEAT.land)) { this.events.push({ k: 'smash', x: J.x, z: J.z }, { k: 'stomp', x: J.x, z: J.z }); this.sound('slam4', J.x, J.z); this.roar(1); J.act = 'lie'; }
      if (f > FEAT.land + 2.2) { this.feat = -1; this.stage = 5; B.act = 'idle'; B.look = p; B.x = -0.9; B.z = 1.4; this.say([{ by: 'ballav', k: 'jim5', g: 'laugh' }], () => { this.dress('kada'); this.stage = 6; this.t = 0; }); } }
    if (this.stage === 6 && this.t > 2.4) { this.stage = 7; this.cut(() => this.start('swords')); }
  }
  // ---------- 4: three clean hits ----------
  private swords(n: number, again: boolean) {
    const s = this.sim; this.toArena(16.6); this.foeN = n; s.gear.tier[0] = 1; s.rise(-3.4, 0, 100, 1.57); this.add('ballav', -8.6, 9.4, 2.6).look = s.player; this.others(); const go = () => this.square4(n); if (again) { go(); return; } this.say([...(n ? [] : [{ by: 'king' as const, k: 'sw1' as Key, g: 'proud' as const }]), { by: 'ballav', k: TIP[n], g: 'point' }], go);
  }
  /** Those who have not fought yet wait at the edge; the beaten ones sit. */
  private others() { this.actors = this.actors.filter((a) => !/^p2\d$/.test(a.id)); FOE3.forEach((k, i) => { if (i !== this.foeN) this.body(`p${20 + i}` as Who, 9.6 + i * 0.4, -5 + i * 2.6, -1.57, i < this.foeN ? 'sit' : 'guard', k); }); }
  private square4(n: number) { const s = this.sim, f = s.spawn(FOE3[n], 3.4, 0, -1.57); this.duel = f; f.tag = 'duel'; f.ai!.alert = true; f.ai!.cool = 0.9; if (this.easy || (this.tries.swords ?? 0) > 0) { const k = 1 + 0.2 * Math.min(4, this.tries.swords ?? 0) + (this.easy ? 0.35 : 0); f.ai!.def = { ...f.ai!.def, cool: [f.ai!.def.cool[0] * k, f.ai!.def.cool[1] * k], attacks: f.ai!.def.attacks.map((a) => ({ ...a, wind: a.wind * k })) }; if (f.guard) f.guard /= k; } this.my = this.his4 = 0; this.restT = 1.1; this.stage = 1; this.t = 0; this.armed = true; s.hold = true; this.events.push({ k: 'banner', a: `b_foe${n}` as Key, b: 'b_three' }); this.sound('conch'); }
  private fence(live: boolean, from: number) {
    const s = this.sim, p = s.player, f = this.duel; if (this.stage === 1 && f) {
      const d = Math.hypot(p.x, p.z); if (d > N.ring) { p.x *= N.ring / d; p.z *= N.ring / d; } const e = Math.hypot(f.x, f.z); if (e > N.ring) { f.x *= N.ring / e; f.z *= N.ring / e; } p.hp = 100; f.hp = f.max; f.ai!.alert = true;
      if (this.restT > 0) { const was = this.restT; this.restT -= DT; const k = 1 - Math.exp(-DT * 4.5), go = (o: Fighter, x: number, face: number) => { const X = o.x + (x - o.x) * k, Z = o.z - o.z * k; o.vx = (X - o.x) / DT; o.vz = (Z - o.z) / DT; o.x = X; o.z = Z; o.face = turn(o.face, face, 8 * DT); o.safe = Math.max(o.safe, 0.1); }; if (this.restT < 1.15) { if (p.st !== 'move' && p.st !== 'dead') { p.st = 'move'; p.atk = null; } if (f.st !== 'move') { f.st = 'move'; f.atk = null; } go(p, -3.4, 1.57); go(f, 3.4, -1.57); } if (was > 0 && this.restT <= 0) { s.hold = false; this.sound('tock'); f.ai!.cool = 0.5; f.guard = f.ai!.def.guard ?? 0; } return; }
      if (!live) return; const near = Math.hypot(f.x - p.x, f.z - p.z); if (f.kind === 'chapal' && (this.hopT -= DT) < 0 && (p.st === 'wind' || p.st === 'strike') && near < 3.4 && f.st === 'move') { this.hopT = 1.1; if (this.r3.next() < 0.62) s.hop(f, Math.atan2(f.x - p.x, f.z - p.z) + this.r3.range(-0.5, 0.5)); } if (f.kind === 'bhaal' && (this.hopT -= DT) < 0 && near < 1.7 && f.st === 'move') { this.hopT = 2.2; if (this.r3.next() < 0.5) s.hop(f, Math.atan2(f.x - p.x, f.z - p.z)); }
      for (const q of s.events.slice(from) as Ev[]) if (q.k === 'hit') { const mine = q.by === p.id && q.f === f.id; if (!mine && !(q.by === f.id && q.f === p.id)) continue; if (mine) this.my++; else this.his4++; this.events.push({ k: 'point', x: q.x, z: q.z, me: mine }); this.pop(q.x, q.z, mine ? 'cleanhit' : 'gothit', mine); this.roar(mine ? 0.8 : 0.4, mine ? 'cheer' : 'gasp'); s.hold = true; this.restT = 1.9; break; }
      if (this.my >= HITS || this.his4 >= HITS) { this.restT = 0; s.hold = true; this.t = 0; if (this.my >= HITS) { this.stage = 2; this.roar(1); this.sound('cleared'); this.events.push({ k: 'banner', a: 'b_matchwon' }); } else { this.stage = 9; this.fail('b_matchlost'); } }
    }
    if (this.stage === 2 && this.t > 1.8) { this.stage = 3; s.calm(); this.duel = null; this.armed = false; if (this.foeN < 2) { const n = this.foeN + 1; this.cut(() => { this.events.push({ k: 'cut' }); this.foeN = n; this.mark(n); s.rise(-3.4, 0, 100, 1.57); s.hold = false; this.others(); this.say([{ by: 'ballav', k: TIP[n], g: 'point' }], () => this.square4(n)); }); } else { this.foeN = 3; this.others(); this.dress('kavach'); this.stage = 6; this.t = 0; } } if (this.stage === 6 && this.t > 2.6) { this.stage = 7; this.cut(() => this.start('final')); }
  }
  // ---------- 5: the man with the amulet ----------
  private final4(cp: number, again: boolean) {
    const s = this.sim; this.toArena(18.1); s.rise(-3.6, 0, 100, 1.57); s.gear.tier[0] = 2; this.add('ballav', -8.6, 9.4, 2.6).look = s.player; const [x, z] = N.rath; this.horse('black', x - 0.8, z - 2.6, Math.PI, ''); this.horse('black', x + 0.8, z - 2.6, Math.PI, '');
    if (cp || again) { this.bare = true; this.face4(Math.max(1, cp)); return; } const q = this.add('stranger', 3.2, 0, -1.57); q.look = s.player;
    this.say([{ by: 'stranger', k: 'fin1', g: 'laugh' }, { by: 'me', k: 'fin2', g: 'point' }, { by: 'stranger', k: 'fin3', g: 'laugh' }], () => this.cut(() => { this.events.push({ k: 'cut' }); this.bare = true; const u = this.add('ugrajit', 3.2, 0, -1.57); this.actors = this.actors.filter((a) => a.id !== 'stranger'); u.look = s.player; this.sound('gasp'); this.sound('horn'); this.say([{ by: 'me', k: 'fin4', g: 'angry' }, { by: 'ugrajit', k: 'fin5', g: 'proud' }], () => { this.mark(1); this.face4(1); }); }));
  }
  private face4(cp: number) {
    const s = this.sim, n = this.tries.final ?? 0; this.actors = this.actors.filter((a) => a.id !== 'ugrajit' && a.id !== 'stranger'); const f = s.spawn('ugra', 3.2, 0, -1.57); f.tag = 'ugra'; f.hp = f.max = Math.round(f.max * this.lv(0.8, 1, 1.2) * Math.max(0.7, 1 - 0.07 * n)); f.ai!.def = { ...f.ai!.def, hp: f.max }; f.ai!.alert = true; f.ai!.cool = 1.2; s.tokens = 1; s.hurt = this.lv(0.36, 0.74, 0.95) * Math.max(0.6, 1 - 0.09 * n); this.duel = f; s.mercy = () => true; this.armed = true; this.stage = 1; this.t = 0; if (cp > 1) { f.hp = Math.round(f.max * 0.6); this.stage = 2; this.kickFire(); } this.events.push({ k: 'banner', a: 'b_ugra' }); this.sound('drums4');
  }
  /** He kicks the oil bowls over: fire on the sand, somewhere else every time. */
  private kickFire() { const r = this.r3, p = this.sim.player; this.burnT4 = 13; this.sound('smash'); for (let i = 0; i < 5; i++) { const a = r.range(0, 6.28) + i * 1.26, d = r.range(2.6, 8.4), x = Math.sin(a) * d, z = Math.cos(a) * d; if (Math.hypot(x - p.x, z - p.z) < 1.4) continue; this.burns.push({ x, z, t: 0 }); } }
  private last4(live: boolean) {
    const s = this.sim, p = s.player, f = this.duel; for (const b of this.burns) b.t += DT; this.burns = this.burns.filter((b) => b.t < 12); this.flames = this.burns.map((b) => [b.x, 0.25, b.z, 1.5 * smooth(0.6, 1.8, b.t) * (1 - smooth(10.6, 12, b.t)) + 0.12] as [number, number, number, number]);
    const keep = (o: { x: number; z: number }) => { const d = Math.hypot(o.x, o.z); if (d > 12.6) { o.x *= 12.6 / d; o.z *= 12.6 / d; } }; if ((this.stage === 1 || this.stage === 2) && f) {
      keep(p); for (const o of s.foes()) keep(o); if (!live) return; if (f.st !== 'dead') { f.ai!.alert = true; if (this.stage === 1 && f.hp < f.max * 0.6) { this.stage = 2; this.mark(2); this.kickFire(); this.events.push({ k: 'banner', a: 'b_fire4' }); p.hp = Math.max(p.hp, 70); } if ((this.hopT -= DT) < 0 && f.st === 'move' && (p.st === 'wind' || p.st === 'strike') && Math.hypot(f.x - p.x, f.z - p.z) < 3) { this.hopT = 1.5; if (this.r3.next() < 0.45) s.hop(f, Math.atan2(f.x - p.x, f.z - p.z) + this.r3.range(-0.8, 0.8)); } if (this.stage === 2 && (this.burnT4 -= DT) < 0) this.kickFire(); if (this.stage === 2 && !this.horned && f.hp < f.max * 0.32) { this.horned = true; p.hp = Math.max(p.hp, 60); this.sound('horn', f.x, f.z); this.events.push({ k: 'banner', a: 'b_men4' }); for (const q of [-1, 1]) { const g = s.spawn('bandit', q * 9.5, 7, 0); g.tag = 'men'; g.hp = g.max = 40; g.ai!.alert = true; } this.sound('gasp'); } }
      for (const b of this.burns) if (b.t > 1.5 && b.t < 11 && Math.hypot(p.x - b.x, p.z - b.z) < 1.15 && (this.scorch -= DT) < 0 && p.safe <= 0) { this.scorch = 0.55; const n = Math.round(6 * s.hurt); p.hp -= n; p.flash = 1; s.events.push({ k: 'hit', f: p.id, by: 0, dmg: n, heavy: false, x: p.x, z: p.z, dx: 0, dz: 0, back: false }); if (p.hp <= 0) { p.hp = 1; this.fail('b_burnt'); return; } }
      if (f.st === 'dead') { this.stage = 3; this.t = 0; p.hp = 100; this.burns = []; this.roar(1); this.sound('cleared'); this.events.push({ k: 'banner', a: 'b_finalwon' }); }
    }
    if (this.stage === 3 && this.t > 2 && live) { this.stage = 4; s.calm(); this.duel = null; this.armed = false; p.x = 0; p.z = 3; p.face = 0; const [x, z] = N.rath, u = this.add('ugrajit', x - 0.4, z + 0.3, Math.PI); u.look = p; const b = this.actor('ballav')!; b.x = -2.4; b.z = 5; this.sound('horn'); this.say([{ by: 'ugrajit', k: 'fin6', g: 'laugh' }, { by: 'king', k: 'fin7', g: 'angry' }, { by: 'ballav', k: 'fin8', g: 'point' }], () => { this.dress('mukut'); this.stage = 5; this.t = 0; this.sound('neigh'); }); } if (this.stage === 5) { this.ran4 = Math.min(16, this.ran4 + 11 * DT); for (const h of this.horses) { h.v = this.ran4; h.face = 0; h.z += this.ran4 * DT; } const u = this.actor('ugrajit'); if (u) { u.z += this.ran4 * DT; u.face = 0; } if (this.t > 2.1) { this.stage = 6; this.cut(() => this.start('rath')); } }
  }
  /** Where his chariot stands before the chase: the arena's gate side. */ get waits(): [number, number, number] | null { if (this.part !== 'final' || !this.horses.length) return null; const h = this.horses[0]; return [h.x + 0.8, h.z + (h.face ? 2.6 : -2.6), h.face]; }
  // ---------- 6: the chase ----------
  private chase4(i: Input) {
    const R = this.rath!, c = this.course!, s = this.sim; if (this.stage === 1 && this.cutT < 0 && (this.count -= DT) <= 0) { R.st = 'go'; this.stage = 2; this.count = 0; this.sound('conch'); }
    if (this.stage < 5) { const ph = R.phase; R.step(this.stage === 2 && this.cutT < 0 ? i : still(i)); if (ph === 0 && R.phase === 1) { this.mark(1); this.events.push({ k: 'banner', a: 'b_wheel' }); } this.gallop(R.v, R.x, R.z); for (const e of R.events.splice(0)) { if (e.k === 'lap') continue; if (e.k === 'bolt') { s.events.push({ k: 'bolt' }); s.env.flash = 1; } else this.events.push(e); } s.player.x = R.x; s.player.z = R.z; }
    if (this.stage === 2 && R.st === 'lost') { this.stage = 3; this.t = 0; this.events.push({ k: 'banner', a: R.why === 'boat' ? 'b_boat4' : 'b_far4', b: 'b_again' }); this.sound('lost'); } if (this.stage === 3 && (this.t > 2.6 || (this.t > 1 && (i.dodge || i.press)))) { this.stage = 8; this.cut(() => this.retry()); }
    if (this.stage === 2 && R.st === 'won') { this.stage = 4; this.t = 0; for (const m of c.movers) if (m.d > R.d + 12 && m.d < R.foe.d + 90) m.st = 'gone'; this.events.push({ k: 'smash', x: R.fx, z: -R.foe.d }, { k: 'banner', a: 'b_broke' }); this.sound('cleared'); } if (this.stage === 4 && this.t > 4) { this.stage = 5; this.cut(() => this.wreck()); }
    if (this.stage >= 5 && this.run) { const r = this.run; r.step(this.stage === 6 && !this.talk ? i : still(i)); for (const e of r.events.splice(0)) this.events.push(e); this.near = null; const F = R.foe; if (this.stage === 6 && this.amulet && !this.talk && Math.hypot(r.x - this.amulet[0], r.z - this.amulet[1]) < 2.8) this.near = { k: 'takeit', do: () => { this.amulet = null; this.stage = 7; this.sound('step_done'); this.say([{ by: 'me', k: 'end4a', g: 'sad' }], () => this.cut(() => this.believe())); } }; void F; if (this.stage === 10 && this.t > 1.8) { this.stage = 11; this.cut(() => { this.part = 'over'; this.events.push({ k: 'over' }, { k: 'save' }); }); } }
    void c;
  }
  /** His chariot lies broken. He is gone on one of the horses, and something shines in the mud. */
  private wreck() { const R = this.rath!, c = this.course!; this.events.push({ k: 'cut' }); this.stage = 6; this.t = 0; this.armed = false; this.sky(22, 'cloudy'); R.spears = []; R.guards = []; R.arrows = []; R.v = 0; R.foe.v = 0; R.foe.tip = 1; R.d = R.foe.d - 13; R.u = -2.4; for (const o of c.low) if (Math.abs(o.d - R.foe.d) < 24) o.hit = true; /* a clear way on foot: no stone or tree between him and what he must pick up */ const free = (d0: number, d1: number, u: number) => c.posts.every((p) => p.d < d0 - 1 || p.d > d1 + 1 || Math.abs(p.u - u) > p.r + 1), F = R.foe.d, U = [1.2, 0, -1.4, 2.6, -2.8, 3.8, -4].find((u) => free(F - 10, F - 2, u)) ?? 1.2; const r = (this.run = new Runner(c)); r.d = F - 9.5; r.u = U + 0.2; const q = place(c, F - 3.2, U); this.amulet = [q.x, q.z]; const h = place(c, R.foe.d + 26, 0); this.horse('black', h.x, h.z, Math.PI, 'ugrajit').v = 13; }
  /** The king comes with torches, and at last he believes. */
  private believe() { const R = this.rath!, c = this.course!, r = this.run!; this.events.push({ k: 'cut' }); this.stage = 9; this.horses = []; const put = (id: Who, d: number, u: number, act = 'idle', body = '') => { const q = place(c, r.d + d, u), a = this.add(id, q.x, q.z, 0, act); if (body) a.body = body; a.look = r; return a; }; r.d = R.foe.d - 11.5; r.u = 0; r.face = Math.PI; put('king', 3.2, 0.7); put('ballav', 3, -1.9); put('judge', 4.4, 2.7, 'idle', 'acharya'); for (const [i, [d, u]] of ([[4.2, -4], [4.6, 4.7], [6.2, -2.6], [6.6, 1.1], [7.4, 3.4]] as P2[]).entries()) put(`p${1 + i}`as Who, d, u, i < 3 ? 'light' : 'guard', 'guard'); this.flames = [4.2, 4.6, 6.2].map((d, i) => { const q = place(c, r.d + d, [-4, 4.7, -2.6][i]); return [q.x + 0.66, 2.1, q.z, 0.7] as [number, number, number, number]; }); const L: Line[] = [{ by: 'me', k: 'end4b', g: 'give' }, { by: 'king', k: 'end4c', g: 'give' }, { by: 'king', k: 'end4d', g: 'proud' }, { by: 'ballav', k: 'end4e', g: 'namaste' }]; this.say(L, () => { this.stage = 10; this.t = 0; this.sound('conch'); this.sound('horn'); this.sound('cheer'); }); }
  // ---------- tick ----------
  protected inVillage(i: Input, talking: boolean) {
    if (this.zone?.id !== 'ranga') { super.inVillage(i, talking); return; } const s = this.sim, p = s.player, raw = i, from = s.events.length, live = !talking && this.cutT < 0 && this.failT < 0 && s.mode !== 'lost' && !this.wait; this.cheer = Math.max(this.town ? 0.18 : 0.1, this.cheer - 0.28 * DT); if (this.failT >= 0) i = still(i); this.near = null; const bow = this.part === 'archery' && this.stage === 1, rest = this.restT > 0 && this.part === 'swords', seated = i; this.armed = bow || ((this.part === 'swords' || this.part === 'final') && !!this.duel);
    i = { ...i, sheath: false, weapon: -1 }; if (!this.armed) i = { ...i, attack: false, press: false, block: false }; if (bow && (this.shots <= 0 || this.shots < ARROWS4 - this.marks.length || (this.boards[this.marks.length]?.up ?? 0) < 0.6)) i = { ...i, attack: false, press: false }; if (this.bout || this.feat >= 0 || rest || (this.part === 'wrestle' || (this.part !== 'arena' && !this.armed))) i = still(i); s.sheath = !this.armed; s.pace = 1; this.town?.step(p, true, null);
    if (this.part === 'arena') this.walk4(live, seated); else if (this.part === 'archery') this.shootOut4(live); else if (this.part === 'wrestle') this.ring(live, seated); else if (this.part === 'final') this.last4(live); const hx = p.x, hz = p.z, fixed = !!this.bout; s.step(i); if (fixed) { p.x = hx; p.z = hz; } if (this.part === 'swords') this.fence(live, from); if (s.loot.length) s.loot = []; s.fruit = s.fruit.length ? s.fruit : s.fruit; void resolve;
    for (const e of s.events.slice(from) as Ev[]) if (e.k === 'loose' && e.f === p.id && bow) { this.shots--; this.shotT4 = 0; }
    if (s.mode === 'lost') { this.lostT += DT; if (this.lostT > 2.4 || (this.lostT > 0.7 && (raw.press || raw.go || raw.dodge))) this.cut(() => this.retry()); return; } if (this.failT >= 0) { this.failT += DT; if (this.failT > 2.8 || (this.failT > 1 && (raw.dodge || raw.press))) this.cut(() => this.retry()); }
  }
  protected onRoad(i: Input) { if (this.part === 'rath' && this.rath) { this.chase4(i); return; } super.onRoad(i); }
  heal() { return chapter4(this.part) ? false : super.heal(); }
  // ---------- what the player sees ----------
  timer() { if (chapter4(this.part)) return this.part === 'rath' && this.stage === 2 && this.rath && this.cutT < 0 ? { left: this.rath.left4, full: this.full, k: 'boat4' as Key } : null; return super.timer(); }
  get fights() { return chapter4(this.part) ? this.part === 'final' && !!this.duel : super.fights; }
  goal(): Goal | null {
    if (this.part === 'create' || this.part === 'over' || !chapter4(this.part)) return super.goal(); if (this.talk || this.cutT >= 0 || this.wait || this.failT >= 0) return null; const g = (q: Key, r: Key, at: P2[] = [], w?: Key): Goal => ({ g: q, r, at, n: 0, of: 0, w }), way = this.way.length > 0;
    switch (this.part) {
      case 'arena': return this.stage === 1 ? g('g_ballav', way ? 'r_way' : 'r_ballav', [[N.pit[0] + 2.6, N.pit[1] + 0.4]], 'w_ballav') : this.stage === 2 ? this.boutGoal('g_lesson') : this.stage === 4 ? g('g_enter', way ? 'r_way' : 'r_enter', [[0, 35.4]], 'w_arena') : null;
      case 'archery': return this.stage === 1 ? g('g_arch', this.marks.length === 9 ? 'r_fish' : this.marks.length > 3 ? 'r_arch2' : 'r_arch') : null;
      case 'wrestle': return this.stage === 1 ? this.boutGoal('g_wrestle') : null;
      case 'swords': return this.stage === 1 ? g('g_sword', (['r_quick', 'r_shield4', 'r_spear4'] as Key[])[this.foeN]) : null;
      case 'final': return this.stage === 1 || this.stage === 2 ? g('g_ugra', this.stage === 2 ? 'r_ugra2' : 'r_ugra') : null;
      case 'rath': return this.stage === 1 || this.stage === 2 ? (this.rath!.phase ? g('g_wheel', 'r_wheel') : g('g_men', 'r_men')) : this.stage === 6 && this.amulet ? g('g_amulet', 'r_amulet', [this.amulet]) : null;
    } return null;
  }
  private boutGoal(q: Key): Goal { const b = this.bout!; return { g: q, r: b.st === 'open' ? 'r_throw4' : (b.st === 'throw' || b.st === 'pin') && b.by === 'me' ? 'r_pin4' : b.st === 'throw' || b.st === 'pin' ? 'r_under4' : b.grab ? 'r_firm4' : 'r_push', at: [], n: 0, of: 0 }; }
}
/** The times of Ballav's great throw: hold, lift, whirl, let go; and the giant's flight. */
export { RATH as RATH4 } from './rath';
export const FEAT = { at: [1.5, 2.2, 3, 3.2, 5.6] as const, land: 6.35, spin: (f: number) => { const t = clamp(f - 3.1, 0, 2.5); return t * t * 3.2 + (f > 5.6 ? 0.6 * (1 - Math.exp(-(f - 5.6) * 4)) : 0); }, fly: (f: number) => { const k = clamp((f - 5.6) / 0.75, 0, 1); return { x: 0.8 + 6.4 * k, z: -0.4 - 1.6 * k, y: 2.35 + 1.6 * k - 3.85 * k * k, k }; } };

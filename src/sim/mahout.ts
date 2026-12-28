import { off } from './grip';
import { Rng, clamp, wrap } from './rng';
import { DT } from './sim';
/** Riding a mad elephant the way a mahout does: a foot behind the ear turns him, the hook on his neck slows him, and when he shakes you hold on. He is heavy: he starts, turns and stops slowly. Pure rules, no drawing. */
export interface Spot { x: number; z: number; /** he has trampled this place */ hurt: boolean }
export type MahoutEv = 'aim' | 'turned' | 'harm' | 'warn' | 'shake' | 'held' | 'slip' | 'thrown' | 'angry' | 'calm' | 'step';
export const MAHOUT = { /** how fast he can turn when you press, in radians a second */ turn: 0.86, /** how strongly he turns to what he hates */ will: 0.6, slow: 1.5, reach: 3, /** the warning before he shakes */ tell: 0.85, shake: 0.95, /** seconds the hook may press */ hook: 1.25 };
export class Mahout {
  v = 3; w = 0; phase = 0; time = 0; t = 0; st: 'wild' | 'thrown' | 'ride' = 'wild'; /** 0 mad, 1 calm */ calm = 0.1; /** strength of your hands */ hands = 1; /** how long the hook has pressed */ hook = 0; pressed = 0; /** where he wants to go now */ goal: Spot | null = null; goalT = 0; rest = 1.6; shake: { t: number; hit: boolean; ok: boolean } | null = null; next = 6; /** how far you hang over */ tilt = 0; tight = false; harms = 0; turned = 0; /** your foot: -1 left ear, 1 right ear */ foot = 0; events: MahoutEv[] = []; private last: Spot | null = null; private sore = 0;
  constructor(public x: number, public z: number, public face: number, private r: Rng, public spots: Spot[], /** the ground he runs about in */ public ring: { x: number; z: number; r: number }, public hard = 1) {}
  step(i: { mx: number; mz: number; dodge: boolean; tight?: boolean }) {
    const H = this.hard, M = MAHOUT; this.t += DT; this.time += DT; if (this.st === 'thrown') { this.v = Math.max(0, this.v - 5 * DT); this.move(0); return; }
    if (this.st === 'ride') { this.foot += (i.mx - this.foot) * 8 * DT; this.w += (-i.mx * 0.95 * clamp(0.35 + this.v / 4, 0, 1) - this.w) * 2.6 * DT; this.v += ((i.mz < -0.3 ? 4.7 : i.mz > 0.3 ? 0 : 0.9 * Math.abs(i.mx)) - this.v) * (i.mz > 0.3 ? 2.4 : 1.3) * DT; this.move(this.w); return; }
    // the hands: they hold for some seconds, then need rest
    this.tight = (!!i.tight || i.dodge) && this.hands > 0.03; this.hands = clamp(this.hands + (this.tight ? -0.3 : 0.24) * DT, 0, 1); const S = this.shake; this.tilt += ((S?.hit && !S.ok ? Math.sin(this.time * 13) * 0.9 : -this.w * 0.35) - this.tilt) * 9 * DT;
    // the hook: a short press slows him, a long one hurts, and he will not forget it
    const press = i.mz > 0.3; this.pressed += ((press ? 1 : 0) - this.pressed) * 10 * DT; this.hook = clamp(this.hook + (press ? 1 : -0.7) * DT, 0, M.hook + 0.6); if (press && this.hook > M.hook) { this.calm -= 0.09 * H * DT; if ((this.sore -= DT) < 0) { this.sore = 1.4; this.events.push('angry'); } } else if (!press) this.sore = 0;
    this.foot += ((this.tight ? 0.4 : 1) * i.mx - this.foot) * 8 * DT; const rage = 1 - this.calm, soft = press && this.hook <= M.hook, G = this.goal; let will = 0;
    if (G) { this.goalT += DT; const a = off(this.x, this.z, this.face, G), d = Math.hypot(G.x - this.x, G.z - this.z); will = clamp(a * 1.6, -1, 1) * M.will * (0.72 + 0.4 * rage) * H; if (d < M.reach) { G.hurt = true; this.harms++; this.calm -= 0.1; this.goal = null; this.rest = 2.2; this.events.push('harm'); } else if (this.goalT > 0.9 && Math.abs(a) > 0.95) { this.goal = null; this.turned++; this.calm += 0.085; this.rest = this.r.range(1.2, 2) / H; this.events.push('turned'); } }
    else { const R = this.ring, dx = this.x - R.x, dz = this.z - R.z, d = Math.hypot(dx, dz); if (d > R.r * 0.62) { const a = off(this.x, this.z, this.face, R); will = clamp(a, -1, 1) * 1.15 * clamp((d - R.r * 0.62) / (R.r * 0.25), 0, 1); } if ((this.rest -= DT) < 0 && d < R.r * 0.85) this.choose(); }
    if (S) { S.t += DT; if (!S.hit && S.t > M.tell / Math.sqrt(H)) { S.hit = true; S.ok = this.tight; this.events.push('shake', S.ok ? 'held' : 'slip'); if (S.ok) this.calm += 0.03; else this.hands -= 0.55 * Math.sqrt(H); } if (S.hit && !S.ok && this.tight) this.hands += 0.1 * DT; if (S.t > M.tell / Math.sqrt(H) + M.shake) { this.shake = null; this.next = this.r.range(4.6, 7) / H; } }
    else if ((this.next -= DT) < 0 && (!G || this.goalT < 1.2)) { this.shake = { t: 0, hit: false, ok: false }; this.events.push('warn'); }
    if (this.hands <= 0) { this.st = 'thrown'; this.t = 0; this.goal = null; this.shake = null; this.calm *= 0.6; this.events.push('thrown'); return; }
    const fast = 3.1 + 3 * rage + (G ? 0.7 : 0), want = S ? 1.6 : soft ? M.slow : fast; this.v += (want - this.v) * (want < this.v ? (soft ? 2.1 : 1.2) : 0.9) * DT; this.w += (will - this.foot * M.turn * (soft ? 1.4 : 1) * clamp(0.5 + this.v / 8, 0, 1.05) - this.w) * 2.5 * DT; this.move(this.w);
    this.calm = clamp(this.calm + 0.004 * DT, 0, 1); if (this.calm >= 1) { this.st = 'ride'; this.t = 0; this.goal = null; this.shake = null; this.tilt = 0; this.events.push('calm'); }
  }
  private move(w: number) { this.face = wrap(this.face + w * DT); this.x += Math.sin(this.face) * this.v * DT; this.z += Math.cos(this.face) * this.v * DT; const was = this.phase; this.phase += this.v * DT; if (Math.floor(was / 2.3) !== Math.floor(this.phase / 2.3)) this.events.push('step'); const R = this.ring, dx = this.x - R.x, dz = this.z - R.z, d = Math.hypot(dx, dz); if (this.st !== 'ride' && d > R.r) { this.x = R.x + (dx / d) * R.r; this.z = R.z + (dz / d) * R.r; this.v = Math.min(this.v, 2.4); } }
  /** He sees something he hates: not too near, and roughly in front of him. */
  private choose() { const L = this.spots.filter((s) => !s.hurt && s !== this.last).map((s) => ({ s, d: Math.hypot(s.x - this.x, s.z - this.z), a: Math.abs(off(this.x, this.z, this.face, s)) })).filter((q) => q.d > 8.5 && q.a < 1.1); if (!L.length) { this.rest = 0.4; return; } const q = this.r.pick(L).s; this.goal = this.last = q; this.goalT = 0; this.events.push('aim'); }
  /** On his back again after a fall. */ again() { this.st = 'wild'; this.t = 0; this.hands = 1; this.tilt = 0; this.rest = 1.6; this.next = 5; this.shake = null; this.hook = 0; }
}

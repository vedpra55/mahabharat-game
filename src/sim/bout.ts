import { Rng, clamp } from './rng';
import { DT, type Input } from './sim';
/** Wrestling. Nobody wins here by speed of the fingers. You read his body and use his own force: whichever way he goes, go with him, and he loses his balance. When he is loose, throw him, then hold his shoulders on the ground for a count of three. Pure rules, no drawing. */
/** The four ways on the screen: `out` is away from you, `in` is towards you. */
export type Way = 'out' | 'in' | 'up' | 'down'; export const WAYS: Record<Way, [number, number]> = { out: [1, 0], in: [-1, 0], up: [0, -1], down: [0, 1] };
export type Throw = 'shoulder' | 'hip' | 'leg';
export type BoutEv = 'grab' | 'ask' | 'good' | 'miss' | 'grip' | 'stood' | 'caught' | 'loose' | 'slipped' | 'throw' | 'land' | 'count' | 'out' | 'free' | 'taught';
export const HOLD3 = 0.85;
export class Bout {
  st: 'face' | 'lock' | 'open' | 'throw' | 'pin' | 'done' = 'face'; t = 0; time = 0; /** how far the two have moved across the ring */ off = 0; /** the balance between the two: at 1 he stands on one foot and can be thrown, at -1 you are thrown */ b = 0; breath = 1;
  /** which way his weight goes now. `t` runs from the first small sign; after `see` he means it */ lean: { w: Way; t: number; see: number; full: number; /** a trick: he shows one way and goes the other */ trick?: Way } | null = null; /** he lifts an arm to grab you: stand firm */ grab: { t: number; full: number } | null = null; firm = false; /** what the player does: with him, against him, or nothing */ how: 1 | -1 | 0 = 0; /** the player's own pull, for drawing */ px = 0; pz = 0; push = 0; jolt = 0;
  my = 0; his = 0; /** who throws, and who lies below */ by: 'me' | 'him' = 'me'; kind: Throw = 'shoulder'; /** seconds the shoulders have been held */ count = 0; /** how nearly the lower man has turned out */ roll = 0; /** which shoulder rises, and for how long */ rise: { w: 'up' | 'down'; t: number; full: number } | null = null; /** which throw is being learnt */ step3 = 0; /** one of the two has to get up first */ fell = false; private learnt = false; events: BoutEv[] = []; private next = 0.6; private wrong = 0; private said = 0;
  constructor(private r: Rng, /** holds that win */ public need = 2, public hard = 1, /** a lesson: you cannot lose it */ public lesson = false) {}
  /** The way he must be going for each throw of the lesson. */ static readonly TEACH: [Throw, Way[]][] = [['shoulder', ['in']], ['leg', ['up', 'down']], ['hip', ['out']]];
  private to(st: Bout['st']) { this.st = st; this.t = 0; this.lean = this.grab = this.rise = null; this.how = 0; }
  /** 0..1: how plain his next move is to see. */ get tell() { const l = this.lean; return l ? clamp(l.t / l.see, 0, 1) : 0; }
  step(i: Input) {
    this.t += DT; this.time += DT; this.jolt *= 1 - 5 * DT; const len = Math.hypot(i.mx, i.mz), mx = len > 0.2 ? i.mx / len : 0, mz = len > 0.2 ? i.mz / len : 0; this.px += (mx - this.px) * 9 * DT; this.pz += (mz - this.pz) * 9 * DT; this.firm = i.block && (this.st === 'lock' || this.st === 'face');
    if (this.st === 'face') { if (this.t > (this.fell ? 1.9 : 1.3)) { this.to('lock'); this.next = 0.7; this.events.push('grab'); } return; }
    if (this.st === 'lock') this.wrestle(mx, mz); else if (this.st === 'open') this.loose(i, mx, mz); else if (this.st === 'throw') { if (this.t - DT < 0.72 && this.t >= 0.72) this.events.push('land'); if (this.t > 1.25) { if (this.lesson && this.by === 'me' && this.step3 < 2) { this.step3++; this.events.push('taught'); this.up(); } else { this.to('pin'); this.count = 0; this.roll = 0; this.next = 0.55; this.said = 0; } } } else if (this.st === 'pin') this.pin(mz);
  }
  private wrestle(mx: number, mz: number) {
    const H = this.hard, l = this.lean, g = this.grab, L = this.lesson; this.how = 0;
    if (g) { g.t += DT; if (g.t >= g.full) { if (this.firm) { this.learnt = true; this.events.push('stood'); this.b += 0.22; this.jolt = 1; } else { this.events.push('caught'); this.b -= L ? 0 : 0.38 * H; this.jolt = -1; } this.grab = null; this.next = this.r.range(0.25, 0.5); } }
    else if (l) {
      l.t += DT; if (l.trick && l.t > l.see * 0.8) { l.w = l.trick; l.trick = undefined; l.t = l.see * 0.15; } const [wx, wz] = WAYS[l.w], on = l.t > l.see * 0.55, dot = mx * wx + mz * wz, plain = l.t > l.see;
      if (on && !this.firm && dot > 0.6) { this.how = 1; const k = this.breath > 0.06 ? 1 : 0.35, was = this.b; this.b += (0.28 / Math.sqrt(H)) * k * DT; this.breath -= 0.13 * DT; this.jolt = Math.min(1, this.jolt + DT * 5); if (Math.floor(was * 4) !== Math.floor(this.b * 4)) this.events.push('good'); }
      else if (plain && !this.firm) { const bad = dot < -0.3 ? 1.5 : Math.hypot(mx, mz) > 0.2 ? 1.1 : 0.8; if (dot < -0.3) { this.how = -1; this.breath -= 0.3 * DT; } if (!L) this.b -= 0.15 * H * bad * DT; this.jolt = Math.max(-1, this.jolt - DT * 2); if ((this.wrong += DT) > 0.6) { this.wrong = 0; this.events.push('miss'); } } else if (plain) this.breath += 0.1 * DT;
      if (l.t > l.full) { this.lean = null; this.next = this.r.range(0.35, 0.75) / Math.sqrt(H); }
    } else { this.breath += 0.2 * DT; if ((this.next -= DT) < 0) this.move(); }
    if (this.firm) this.breath += 0.1 * DT; this.b -= this.b * (this.firm ? 0.09 : 0.03) * DT; this.breath = clamp(this.breath, 0, 1); if (L) this.b = Math.max(0, this.b);
    this.push = clamp(this.b, -1, 1); this.off += (this.push * 1.5 + (l ? WAYS[l.w][0] * 0.35 * this.tell : 0) - this.off) * 2 * DT;
    if (this.b >= 1) { const w = this.lean?.w ?? 'in'; this.to('open'); this.kind = w === 'in' ? 'shoulder' : w === 'out' ? 'hip' : 'leg'; this.events.push('loose'); } else if (this.b <= -1) { this.to('throw'); this.by = 'him'; this.kind = this.r.pick<Throw>(['shoulder', 'hip', 'leg']); this.events.push('throw'); }
  }
  /** He chooses: lean one way, or lift an arm to grab. Later in the bout he shows it for a shorter time. */
  private move() {
    const H = this.hard, n = this.my + this.his; if (this.lesson) { if (this.step3 === 1 && !this.learnt) { this.grab = { t: 0, full: 2.6 }; this.events.push('grip'); return; } const W = Bout.TEACH[this.step3][1]; this.lean = { w: this.r.pick(W), t: 0, see: 0.6, full: 3.6 }; this.events.push('ask'); return; }
    if (this.time > 6 && this.r.next() < 0.26) { this.grab = { t: 0, full: (1.02 - 0.06 * n) / H }; this.events.push('grip'); return; }
    const W: Way[] = ['out', 'in', 'up', 'down'], w = this.r.pick(W), trick = this.time > 14 && this.r.next() < 0.1 + 0.1 * n ? this.r.pick(W.filter((q) => q !== w)) : undefined; this.lean = { w, t: 0, see: (0.62 - 0.05 * n) / H, full: this.r.range(1.5, 2.3), trick }; this.events.push('ask');
  }
  /** He has lost his balance. One click throws him. The key you hold chooses how. */
  private loose(i: Input, mx: number, mz: number) {
    if (i.press) { const w: Throw | null = Math.abs(mz) > 0.6 ? 'leg' : mx < -0.6 ? 'shoulder' : mx > 0.6 ? 'hip' : null; if (w) this.kind = w; this.to('throw'); this.by = 'me'; this.events.push('throw'); return; }
    if (this.t > (this.lesson ? 9 : 1.9)) { this.b = 0.5; this.to('lock'); this.next = 0.5; this.events.push('slipped'); }
  }
  /** One man lies on his back. The shoulder that rises must go down again: press to that side. When you are below, go with your own rising shoulder and turn out. */
  private pin(mz: number) {
    const me = this.by === 'me', r = this.rise, H = this.hard; let ok = !r; if (r) { r.t += DT; const s = r.w === 'up' ? -1 : 1, right = mz * s > 0.3; ok = right; if (right) this.how = 1; else this.how = 0; if (me) this.roll = clamp(this.roll + (right ? -0.7 : r.t > 0.3 ? 0.85 * H : 0) * DT, 0, 1); else this.roll = clamp(this.roll + (right ? 0.72 / H : 0) * DT, 0, 1); if (r.t > r.full) { this.rise = null; this.next = this.r.range(0.2, 0.45); } } else { this.how = 0; if (me) this.roll = Math.max(0, this.roll - 0.2 * DT); if ((this.next -= DT) < 0) this.rise = { w: this.r.next() < 0.5 ? 'up' : 'down', t: 0, full: this.r.range(0.7, 1.05) }; }
    const was = this.count; if (me) { if (ok || (r && r.t < 0.3)) this.count += DT; else this.count = Math.max(0, this.count - DT * 0.6); } else this.count += DT * (ok && r ? 0.25 : 0.62 * Math.min(1.1, H)); const n = Math.min(3, Math.floor(this.count / HOLD3)); if (n > Math.floor(was / HOLD3) && n > this.said) { this.said = n; this.events.push('count'); }
    if (this.count >= HOLD3 * 3) { if (me) this.my++; else this.his++; this.events.push('out'); if (this.my >= this.need || this.his >= this.need) this.to('done'); else this.up(); } else if (this.roll >= 1) { if (this.lesson) { this.roll = 0.4; return; } this.events.push('free'); this.up(me ? 0.3 : -0.2); }
  }
  /** Both stand up and take hold again. */
  private up(b = 0) { this.off *= 0.2; this.b = b; this.fell = true; this.breath = Math.max(this.breath, 0.7); this.to('face'); }
}

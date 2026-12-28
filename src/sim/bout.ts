import { Rng, clamp } from './rng';
import { DT, type Input } from './sim';
/** Wrestling, chest to chest. The screen shows a key; the right key in time pushes him back, a miss lets him push you. Push him far enough and you may lift him: tap to throw. Pure rules, no drawing. */
export type Way = 'left' | 'right' | 'fwd';
export type BoutEv = 'grab' | 'ask' | 'good' | 'miss' | 'lift' | 'held' | 'tap' | 'free' | 'drop' | 'throw' | 'land';
export class Bout {
  st: 'face' | 'lock' | 'lift' | 'held' | 'throw' | 'done' = 'face'; t = 0; time = 0; /** -1 he has you, 1 you have him */ push = 0; /** how far the two have moved across the ring */ off = 0; ask: { k: Way; t: number; warn: number; ok: boolean; miss: boolean; /** it will change its mind */ turn: Way | null } | null = null; taps = 0; tapT = 0; my = 0; his = 0; /** who throws, in a throw */ by: 'me' | 'him' = 'me'; /** quick lean of the last good or bad move */ jolt = 0; events: BoutEv[] = []; private next = 0.9; private was = { x: 0, f: false }; private last: Way | '' = '';
  constructor(private r: Rng, /** throws that win */ public need = 2, public hard = 1, /** a lesson: you cannot lose it */ public lesson = false) {}
  /** Taps to lift him, taps to get free, and the seconds for each. */
  get lift() { return this.lesson ? 4 : 6; } get slip() { return 5; } get full() { return (this.st === 'held' ? 2.6 : 2.8) / Math.min(1, 0.75 + this.hard * 0.25); }
  private to(st: Bout['st']) { this.st = st; this.t = 0; this.taps = 0; this.ask = null; }
  step(i: Input) {
    this.t += DT; this.time += DT; this.jolt *= 1 - 5 * DT; this.tapT = Math.max(0, this.tapT - DT); const x = Math.abs(i.mx) > 0.3 ? Math.sign(i.mx) : 0, f = i.mz < -0.3, now: Way | '' = x && x !== this.was.x ? (x < 0 ? 'left' : 'right') : f && !this.was.f ? 'fwd' : ''; this.was = { x, f };
    if (this.st === 'face') { if (this.t > 1.3) { this.to('lock'); this.next = 0.7; this.push = 0; this.events.push('grab'); } return; }
    if (this.st === 'lock') {
      const a = this.ask; if (a) {
        a.t += DT; if (a.turn && a.t > a.warn * 0.36) { a.k = a.turn; a.turn = null; a.t = a.warn * 0.12; this.events.push('ask'); }
        if (!a.ok && !a.miss) { if (now === a.k || (a.t > 0.45 && !now && (a.k === 'fwd' ? f && !x : x === (a.k === 'left' ? -1 : 1) && !f) && this.last !== a.k)) { a.ok = true; a.t = 0; this.push += 0.27; this.jolt = 1; this.events.push('good'); } else if (a.t > a.warn || (now && a.t > 0.3 && !a.turn && !this.lesson)) { a.miss = true; a.t = 0; this.push -= 0.34 * this.hard; this.jolt = -1; this.events.push('miss'); } this.last = x < 0 ? 'left' : x > 0 ? 'right' : f ? 'fwd' : ''; } else if (a.t > 0.38) { this.ask = null; this.next = this.r.range(0.25, 0.7) / this.hard; }
      } else { this.last = x < 0 ? 'left' : x > 0 ? 'right' : f ? 'fwd' : ''; if ((this.next -= DT) < 0) { const W: Way[] = ['left', 'right', 'fwd'], k = this.r.pick(W), feint = !this.lesson && this.my + this.his > 0 && this.r.next() < 0.28; this.ask = { k, t: 0, warn: (this.lesson ? 2.4 : this.r.range(1.2, 1.45) - 0.12 * (this.my + this.his)) / this.hard, ok: false, miss: false, turn: feint ? this.r.pick(W.filter((q) => q !== k)) : null }; this.events.push('ask'); } }
      if (!this.lesson && this.push < 0.95) this.push -= 0.05 * this.hard * DT; this.push = clamp(this.push, this.lesson ? -0.5 : -1, 1); this.off += (this.push * 1.6 - this.off) * 2.2 * DT; if (this.push >= 1 && this.t > 0.5 && !this.ask) { this.to('lift'); this.events.push('lift'); } else if (this.push <= -1 && !this.ask) { this.to('held'); this.events.push('held'); } return;
    }
    if (this.st === 'lift' || this.st === 'held') {
      if (i.dodge || i.press) { this.taps++; this.tapT = 0.16; this.events.push('tap'); } const up = this.st === 'lift', need = up ? this.lift : this.slip;
      if (this.taps >= need && this.t > 0.35) { if (up) this.heave('me'); else { this.to('lock'); this.push = -0.35; this.next = 0.8; this.events.push('free'); } }
      else if (this.t > this.full) { if (up) { if (this.lesson) { this.t = 0; return; } this.to('lock'); this.push = 0.35; this.next = 0.8; this.events.push('drop'); } else this.heave('him'); } return;
    }
    if (this.st === 'throw') { if (this.t - DT < 0.72 && this.t >= 0.72) { this.events.push('land'); if (this.by === 'me') this.my++; else this.his++; } if (this.t > 2.7) { if (this.my >= this.need || this.his >= this.need) this.to('done'); else { this.off *= 0.2; this.to('face'); } } }
  }
  private heave(by: 'me' | 'him') { this.to('throw'); this.by = by; this.events.push('throw'); }
}

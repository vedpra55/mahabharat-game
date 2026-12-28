import { Rng, clamp, wrap } from './rng';
import { DT } from './sim';
/** Shared rules of the hands: drawing a bow, a horse's breath, and keeping your balance. Pure rules, no drawing. */
/** How the bow is held now. `k` 0..1 is the pull; the best moment comes right after the bow is full; after that the hand begins to shake. */
export const PULL = { best: 0.45, shakeAt: 0.85, shake: 0.075 };
/** True in the short best moment: `over` is the time since the bow was full. */ export const sweet = (over: number) => over > 0 && over < PULL.best;
/** How far the hand shakes, in radians. */ export const tremble = (over: number, time: number) => { const k = clamp((over - PULL.shakeAt) / 1.4, 0, 1); return k * PULL.shake * (Math.sin(time * 9.1) + 0.6 * Math.sin(time * 14.7 + 1)); };
/** A bow on a chariot: hold to pull, let go to shoot. */
export class Pull {
  k = 0; over = 0; on = false; time = 0; /** seconds before the hand may pull again */ rest = 0;
  constructor(public full = 0.5) {}
  /** 0: nothing. 1: a weak arrow. 2: a full one. 3: full, at the best moment. */
  step(hold: boolean, tap = false): 0 | 1 | 2 | 3 { this.time += DT; this.rest -= DT; if ((hold || tap) && !this.on && this.rest <= 0) { this.on = true; this.k = this.over = 0; } if (!this.on) return 0; if (this.k < 1) this.k = Math.min(1, this.k + DT / this.full); else this.over += DT; if (hold || this.k < 0.3) return 0; const p = this.k < 0.92 ? 1 : sweet(this.over) ? 3 : 2; this.on = false; this.k = this.over = 0; this.rest = 0.1; return p; }
  get shake() { return tremble(this.over, this.time); }
}
/** The breath of an animal that runs: it goes down while you ask for more, and comes back. When it is all gone it must rest a while. */
export class Breath { v = 1; blown = false; constructor(public use = 0.22, public back = 0.11) {} step(ask: boolean, extra = 0) { const on = ask && !this.blown && this.v > 0; this.v = clamp(this.v + (on ? -this.use : this.back) * DT + extra * DT, 0, 1); if (this.v <= 0) this.blown = true; if (this.blown && this.v > 0.35) this.blown = false; return on; } }

// ---------- sitting on something wild ----------
/** You sit on a horse that wants you off. It leans to one side before it kicks. Lean the other way, and hold tight with Space when it rises. The needle shows how you sit; in the red for too long, and you fall. */
export class Hold {
  /** how far you hang over, -1..1 */ tilt = 0; tv = 0; t = 0; /** seconds held so far */ on = 0; /** what the horse will do next; `t` runs to `warn` */ kick: { dir: -1 | 0 | 1; t: number; hit: boolean; ok: boolean } | null = null; next = 1.6; thrown = 0; /** strength of the hands, for holding tight */ hands = 1; /** seconds in the red */ red = 0; tight = false; st: 'on' | 'thrown' | 'done' = 'on'; rear = 0; events: ('warn' | 'kick' | 'good' | 'slip' | 'thrown')[] = []; /** seconds from the lean to the kick */ warn = 1;
  constructor(private r: Rng, public need: number, public hard = 1) {}
  step(i: { mx: number; mz: number; dodge: boolean; tight?: boolean }) {
    this.t += DT; this.rear = Math.max(0, this.rear - DT * 1.1); if (this.st !== 'on') return; this.on += DT; if (this.on >= this.need) { this.st = 'done'; this.t = 0; return; }
    this.tight = (!!i.tight || i.dodge) && this.hands > 0.02; this.hands = clamp(this.hands + (this.tight ? -0.34 : 0.3) * DT, 0, 1); const lean = clamp(i.mx, -1, 1), k = this.kick;
    if (k) { k.t += DT; if (!k.hit && k.t >= this.warn) { k.hit = true; const ok = k.dir ? lean * k.dir < -0.3 || this.tight : this.tight; k.ok = ok; if (!k.dir) { this.rear = 1; this.tv += (this.r.next() < 0.5 ? -1 : 1) * (this.tight ? 0.7 : 4.4) * this.hard; } else this.tv += k.dir * (lean * k.dir < -0.3 ? 0.9 : this.tight ? 1.8 : 5.2) * this.hard; if (!ok) this.red += 0.5; this.events.push('kick', ok ? 'good' : 'slip'); } if (k.t > this.warn + 0.35) this.kick = null; }
    else if ((this.next -= DT) < 0) { const q = this.r.next(); this.warn = (this.r.range(0.95, 1.2) - (0.2 * this.on) / this.need) / Math.sqrt(this.hard); this.kick = { dir: q < 0.4 ? -1 : q < 0.8 ? 1 : 0, t: 0, hit: false, ok: false }; this.events.push('warn'); this.next = this.r.range(0.7, 1.3) / this.hard; }
    // the seat: it pulls you back to the middle by itself, only slowly; your lean does the rest
    const sway = 0.5 * Math.sin(this.t * 1.7) + (k && !k.hit ? k.dir * 0.9 : 0); this.tv += (sway * this.hard + lean * 5.2 - this.tilt * (this.tight ? 9 : 3.4) - this.tv * (this.tight ? 4.5 : 2.9)) * DT; this.tilt = clamp(this.tilt + this.tv * DT, -1.1, 1.1); if (Math.abs(this.tilt) >= 1.1) this.tv = 0;
    this.red = Math.abs(this.tilt) > 0.78 ? this.red + DT * this.hard : Math.max(0, this.red - DT * 0.14); if (this.red > 1.3) { this.st = 'thrown'; this.t = 0; this.thrown++; this.kick = null; this.events.push('thrown'); }
  }
  /** Up again after a fall, with more than half of the time kept. */
  again() { this.st = 'on'; this.on *= 0.6; this.tilt = this.tv = this.red = 0; this.t = 0; this.kick = null; this.next = 1.6; this.hands = 1; }
}
/** The way to a point, as an angle from where you look: used by animals that must turn slowly. */
export const off = (x: number, z: number, face: number, to: { x: number; z: number }) => wrap(Math.atan2(to.x - x, to.z - z) - face);

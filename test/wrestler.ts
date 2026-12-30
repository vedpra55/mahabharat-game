import type { Bout } from '../src/sim/bout'; import { idle, type Input } from '../src/sim/sim';
/** The test wrestler: walks up, hits, sees his blow after an honest delay, jumps aside or blocks, lifts him and carries him to the edge. */
export class Wrestler {
  private t = 0; private seen: unknown = null; private since = 0; private miss = false; private last = 0;
  constructor(private skill = 1, private rnd = () => 0.5) {}
  step(b: Bout, i: Input = idle()): Input {
    this.t++; const { me, him } = b, dx = him.x - me.x, dz = him.z - me.z, d = Math.hypot(dx, dz) || 1, go = (x: number, z: number) => { i.mx = x; i.mz = z; }, slow = 0.22 + (1 - this.skill) * 0.4, tap = (gap: number) => { if (this.t - this.last > gap) { this.last = this.t; i.press = i.attack = true; } };
    if (b.st === 'carry' && b.by === 'me') { const q = Math.hypot(me.x, me.z); go(q > 0.2 ? me.x / q : 1, q > 0.2 ? me.z / q : 0); if (b.t > 0.8 && (b.lesson || b.edge || b.t > 3.6) && this.skill > 0) tap(12); return i; }
    if (b.st !== 'fight') return i; const T = b.tell; if (T) { const key = him.mv + b.time.toFixed(0); if (!this.seen) { this.seen = key; this.since = 0; this.miss = this.rnd() > 0.55 + this.skill * 0.42; } this.since += 1 / 60; if (this.since > slow && !this.miss) { if (T.mv === 'slap') { i.block = true; return i; } if (him.st === 'rush' || T.k > 0.93) { go(-dz / d, dx / d); i.dodge = this.t % 4 === 0; return i; } if (d < 2) go(-dx / d, -dz / d); return i; } } else this.seen = null;
    if (him.st === 'guard') { if (d > 1.8) go(dx / d, dz / d); if (me.st === 'wind' || (me.st === 'hold' && me.t < 0.3)) i.attack = true; else if (me.st === 'move' && this.t - this.last > 14 && d < 2.6) { this.last = this.t; i.press = i.attack = true; } return i; }
    if (d > 1.5) go(dx / d, dz / d); if (d < 1.95 && him.st !== 'air' && him.st !== 'down' && him.st !== 'rise') tap(Math.round(14 + (1 - this.skill) * 22)); return i;
  }
}

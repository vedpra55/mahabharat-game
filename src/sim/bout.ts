import { Rng, clamp, turn } from './rng';
import { DT, type Input } from './sim';
/** Wrestling. Two men move freely in a ring, with the same keys as a sword fight: hit, block, jump aside. One balance is shared by both. When he is dizzy, lift him, carry him, and slam him down; out of the ring counts two. Pure rules, no drawing. */
export type Act = 'move' | 'wind' | 'hit' | 'hold' | 'rush' | 'block' | 'guard' | 'dodge' | 'back' | 'stumble' | 'dizzy' | 'lift' | 'carry' | 'heave' | 'up' | 'air' | 'fly' | 'down' | 'rise' | 'win' | 'sad';
export type Blow = '' | 'palm1' | 'palm2' | 'palm3' | 'ram' | 'slap' | 'charge' | 'grab';
export interface Man { x: number; z: number; face: number; vx: number; vz: number; st: Act; t: number; dur: number; mv: Blow; /** the feet */ ph: number; /** the blow has landed */ hit: boolean; /** cannot be touched for so long */ safe: number; /** a flight: from here to there */ fx: number; fz: number; tx: number; tz: number }
const man = (x: number, face: number): Man => ({ x, z: 0, face, vx: 0, vz: 0, st: 'move', t: 0, dur: 0, mv: '', ph: 0, hit: false, safe: 0, fx: 0, fz: 0, tx: 0, tz: 0 });
export type BoutEv = 'swing' | 'palm' | 'ram' | 'shut' | 'behind' | 'slapped' | 'blocked' | 'caught' | 'flip' | 'warn' | 'red' | 'charge' | 'aside' | 'knocked' | 'thrown' | 'dizzy' | 'woke' | 'lift' | 'heave' | 'land' | 'out' | 'taught' | 'thud' | 'time';
export const CARRY = 2.6, LIFT = 0.42, FLY = 0.62;
export class Bout {
  st: 'face' | 'fight' | 'carry' | 'throw' | 'done' = 'face'; t = 0; time = 0; me = man(-1.7, Math.PI / 2); him = man(1.7, -Math.PI / 2);
  /** the balance between the two: at 1 he is dizzy, at -1 you are */ b = 0; my = 0; his = 0; /** who lifts and throws */ by: 'me' | 'him' = 'me'; /** this throw goes over the edge */ over = false; /** the throw that ends the match is seen slowly */ last = false;
  /** the lesson: 0 hit him, 1 jump aside, 2 lift and slam */ step3 = 0; private lit = 0; events: BoutEv[] = []; private cool = 1.2; private chain = 0; private chainT = 0; private want = 0; private wait = 0; private round = 1; /** a very short stop when a blow lands */ private stop = 0; private rest = 0; private pressed = 0; private busy = 0;
  /** the match ends when this is gone, and the points decide */ readonly full: number; clock: number; private ended = false;
  constructor(private r: Rng, /** points that win */ public need = 2, public hard = 1, /** a lesson: you cannot lose it */ public lesson = false, public R = 3.7) { this.full = this.clock = lesson ? 80 : need > 2 ? 100 : 70; }
  /** the player has the match */ get won() { return this.lesson || this.my > this.his || (this.ended && this.my === this.his && this.b >= 0); }
  get gap() { return Math.hypot(this.him.x - this.me.x, this.him.z - this.me.z); }
  /** he shows a blow now: which one, and how much of the warning is gone */ get tell(): { mv: Blow; k: number } | null { const h = this.him; return h.st === 'wind' ? { mv: h.mv, k: clamp(h.t / h.dur, 0, 1) } : h.st === 'rush' ? { mv: h.mv, k: 1 } : null; }
  /** the carried man will be thrown out of the ring from here */ get edge() { const m = this.by === 'me' ? this.me : this.him; return Math.hypot(m.x + Math.sin(m.face) * 1.5, m.z + Math.cos(m.face) * 1.5) > this.R; }
  private go(m: Man, st: Act, dur = 0, mv: Blow = '') { m.st = st; m.t = 0; m.dur = dur; m.mv = mv; m.hit = false; }
  private phase(st: Bout['st']) { this.st = st; this.t = 0; }
  private say(e: BoutEv) { this.events.push(e); }
  private see(a: Man, b: Man, k = 11) { a.face = turn(a.face, Math.atan2(b.x - a.x, b.z - a.z), k * DT); }
  private push(m: Man, from: Man, v: number) { const a = Math.atan2(m.x - from.x, m.z - from.z); m.vx = Math.sin(a) * v; m.vz = Math.cos(a) * v; }
  private slow(m: Man, k = 7) { m.vx *= 1 - k * DT; m.vz *= 1 - k * DT; }
  /** Throws a man through the air to a place. */
  private toss(m: Man, st: 'air' | 'fly', a: number, d: number, dur: number) { this.go(m, st, dur); m.fx = m.x; m.fz = m.z; m.tx = m.x + Math.sin(a) * d; m.tz = m.z + Math.cos(a) * d; m.vx = m.vz = 0; if (st === 'air') { const q = Math.hypot(m.tx, m.tz), R = this.R - 0.5; if (q > R) { m.tx *= R / q; m.tz *= R / q; } } }
  step(i: Input) {
    if (i.press) this.pressed = 0.16; if (this.stop > 0) { this.stop -= DT; return; } this.t += DT; this.time += DT; this.chainT -= DT; this.rest -= DT; const { me, him } = this;
    for (const m of [me, him]) { m.t += DT; m.safe -= DT; }
    if (this.st === 'face') this.square(); else if (this.st === 'fight') { this.mine(i); if (this.st === 'fight') this.theirs(); if (this.st === 'fight') this.tick(); if (this.st === 'fight') this.b -= Math.sign(this.b) * Math.min(Math.abs(this.b), 0.03 * DT); } else if (this.st === 'carry') this.bear(i); else if (this.st === 'throw') this.fall(); this.pressed -= DT;
    for (const m of [me, him]) { if (m.st === 'air') { const k = clamp(m.t / m.dur, 0, 1); m.x = m.fx + (m.tx - m.fx) * k; m.z = m.fz + (m.tz - m.fz) * k; if (k >= 1) { this.say('thud'); this.go(m, 'down', 0.7); } } else if (m.st !== 'fly') { m.x += m.vx * DT; m.z += m.vz * DT; } m.ph += Math.hypot(m.vx, m.vz) * DT * 3.3; if (m.st !== 'fly' && m.st !== 'air') { const d = Math.hypot(m.x, m.z), R = this.R - 0.25; if (d > R) { m.x *= R / d; m.z *= R / d; } } }
    if (this.st === 'fight' && !low(me) && !low(him)) { const d = this.gap || 0.01, n = 0.92; if (d < n) { const k = (n - d) / 2 / d, dx = (him.x - me.x) * k, dz = (him.z - me.z) * k; me.x -= dx; me.z -= dz; him.x += dx; him.z += dz; } }
    if (Math.abs(this.b) > 1) this.b = Math.sign(this.b);
  }
  private tick() { if ((this.clock -= DT) > 0) return; this.clock = 0; this.ended = true; this.say('time'); this.phase('done'); const w = this.won; for (const m of [this.me, this.him]) { m.vx = m.vz = 0; this.go(m, w === (m === this.me) ? 'win' : 'sad'); } }
  // ---------- both walk to their marks ----------
  private square() {
    const { me, him } = this, first = this.round === 1; for (const [m, x] of [[me, -1.7], [him, 1.7]] as [Man, number][]) { if (m.st === 'down') { if (m.t > 0.35) this.go(m, 'rise', 0.65); continue; } if (m.st === 'rise') { if (m.t > m.dur) this.go(m, 'move'); m.vx = m.vz = 0; continue; } m.st = 'move'; const dx = x - m.x, dz = -m.z, d = Math.hypot(dx, dz), v = Math.min(3, d * 4); m.vx = d > 0.05 ? (dx / d) * v : 0; m.vz = d > 0.05 ? (dz / d) * v : 0; this.see(m, m === me ? him : me, 8); }
    if (this.t > (first ? 1.1 : 2.1) && me.st === 'move' && him.st === 'move') { this.phase('fight'); this.cool = this.r.range(0.7, 1.2); this.b = 0; }
  }
  // ---------- the player ----------
  private mine(i: Input) {
    const { me, him } = this, len = Math.hypot(i.mx, i.mz), mx = len > 0.2 ? i.mx / len : 0, mz = len > 0.2 ? i.mz / len : 0, steer = (v: number) => { me.vx += (mx * v - me.vx) * 14 * DT; me.vz += (mz * v - me.vz) * 14 * DT; }, free = me.st === 'move' || me.st === 'block';
    if (i.dodge && this.rest <= 0 && (free || me.st === 'hold' || (me.st === 'hit' && me.t > 0.1) || (me.st === 'back' && me.t > 0.2))) { const a = len > 0.2 ? Math.atan2(mx, mz) : me.face + Math.PI / 2 + 0.4; this.go(me, 'dodge', 0.3); me.safe = 0.36; me.vx = Math.sin(a) * 7.6; me.vz = Math.cos(a) * 7.6; this.rest = 0.55; this.say('swing'); return; }
    if (free) {
      this.see(me, him); if (i.block) { if (me.st !== 'block') this.go(me, 'block'); } else if (me.st === 'block') this.go(me, 'move'); steer(me.st === 'block' ? 1.5 : 3.7);
      if (this.pressed > 0 && me.st === 'move') { this.pressed = 0; if (him.st === 'dizzy' && this.gap < 2.1) { this.take('me'); return; } this.go(me, 'wind', 0.17); } return;
    }
    if (me.st === 'wind') { this.see(me, him); this.slow(me, 9); if (!i.attack && me.t > 0.05) { this.chain = this.chainT > 0 ? (this.chain % 3) + 1 : 1; this.chainT = 0.75; this.go(me, 'hit', this.chain === 3 ? 0.4 : 0.27, `palm${this.chain}` as Blow); const d = this.gap; if (d > 1.05 && d < 2.6) this.push(me, him, -Math.min(6.5, (d - 1) * 9)); this.say('swing'); } else if (me.t > me.dur) this.go(me, 'hold'); return; }
    if (me.st === 'hold') { this.see(me, him, 8); steer(0.9); if (!i.attack || me.t > 0.75) { const k = clamp(me.t / 0.3, 0.4, 1); this.go(me, 'rush', 0.3, 'ram'); this.push(me, him, -(5 + 4 * k)); this.say('charge'); } return; }
    if (me.st === 'hit') { this.slow(me, 6); if (!me.hit && me.t > 0.06 && me.t < 0.2 && this.gap < 1.62) { me.hit = true; this.strike(me.mv); } if (me.t > me.dur) this.go(me, 'move'); return; }
    if (me.st === 'rush') { if (!me.hit && this.gap < 1.2) { me.hit = true; this.strike('ram'); this.slow(me, 40); } if (me.t > me.dur) { me.vx = me.vz = 0; this.go(me, 'move'); } return; }
    this.lies(me, him);
  }
  /** Lying, reeling, getting up: the same for both. */
  private lies(m: Man, o: Man) { if (m.st === 'dodge') { if (m.t > 0.16) this.slow(m, 9); this.see(m, o); } else this.slow(m); if (m.st === 'down') { m.vx = m.vz = 0; if (m.t > m.dur) this.go(m, 'rise', 0.55); } else if (m.st === 'rise') { m.safe = 0.35; if (m.t > m.dur) this.go(m, 'move'); } else if ((m.st === 'back' || m.st === 'stumble' || m.st === 'dodge') && m.t > m.dur) this.go(m, 'move'); if (m.st === 'back') this.see(m, o, 6); }
  /** One of the player's blows reaches him. */
  private strike(mv: Blow) {
    const { me, him } = this, H = this.hard, ram = mv === 'ram', third = mv === 'palm3'; if (him.safe > 0 || low(him) || him.st === 'air') return; if (him.st === 'dizzy') { this.say('palm'); this.push(him, me, 1.2); return; }
    if (him.st === 'guard') { if (ram) { this.say('ram'); this.go(him, 'back', 0.8); this.push(him, me, 5.5); this.gain(0.22 / H); this.stop = 0.07; return; } this.say('shut'); this.go(me, 'back', 0.5); this.push(me, him, 4.6); this.b -= this.lesson ? 0 : 0.14 * H; this.cool = 0.25; return; }
    if (him.st === 'rush' && !ram) return; const open = him.st === 'stumble', k = ram ? 0.12 : third ? 0.09 : 0.045; if (open) this.say('behind'); this.say(ram ? 'ram' : 'palm'); this.stop = ram || third ? 0.07 : 0.035; this.gain((k * (open ? 2.1 : 1)) / Math.sqrt(H)); if (this.lesson && this.step3 === 0 && ++this.lit >= 3) this.learn();
    if (ram && !(him.st === 'wind' && him.mv === 'charge' && him.t > him.dur * 0.7)) { this.go(him, 'back', 0.6); this.push(him, me, 5.8); } else if (open || third || him.st === 'move' || him.st === 'back') { const heavy = third && him.st !== 'wind'; if (him.st !== 'wind') { if (!open) this.go(him, 'back', heavy ? 0.42 : 0.2); this.push(him, me, heavy ? 3.6 : 1.7); } }
    this.busy++;
  }
  /** both tire: the longer a round lasts, the more each blow counts, so no round is endless */ private get heat() { return 1 + (this.st === 'fight' ? this.t / 22 : 0); }
  private gain(k: number) { k *= this.heat; if (this.lesson && this.step3 < 2) { this.b = Math.min(0.45, this.b + k); return; } this.b += k; if (this.b >= 1) { this.b = 1; this.go(this.him, 'dizzy', this.lesson ? 99 : 3.4 / Math.sqrt(this.hard)); this.say('dizzy'); } }
  private learn() { this.step3++; this.say('taught'); this.cool = 1.1; }
  // ---------- the other man ----------
  private theirs() {
    const { me, him } = this, H = this.hard, L = this.lesson, d = this.gap, n = this.my + this.his;
    if (him.st === 'back' || him.st === 'move') this.cool -= DT;
    if (him.st === 'move') {
      this.see(him, me, 7); this.want -= DT; if (this.want < 0) { this.want = this.r.range(0.7, 1.5); this.wait = this.r.range(-1, 1); } const a = Math.atan2(me.x - him.x, me.z - him.z), v = clamp((d - 1.75) * 2.2, -1.6, 2.6), s = this.wait * 1.5, tx = Math.sin(a) * v + Math.cos(a) * s, tz = Math.cos(a) * v - Math.sin(a) * s; him.vx += (tx - him.vx) * 8 * DT; him.vz += (tz - him.vz) * 8 * DT;
      if (low(me) || me.st === 'air' || me.st === 'back') return; if (this.cool > 0) return; const q = this.r.next(), show = (k: number) => k / Math.sqrt(H) * (1 - 0.05 * Math.min(4, n));
      if (L) { if (this.step3 !== 1) { this.cool = 9; return; } this.go(him, 'wind', 1.15, 'charge'); this.say('warn'); return; }
      // he puts his arms up when you only hit and hit
      if ((this.busy >= 3 && q < 0.6) || (q < 0.1 && d < 2.2)) { this.busy = 0; this.go(him, 'guard', this.r.range(1.1, 1.6)); return; } this.busy = Math.max(0, this.busy - 2);
      if (d > 2.3 || q < 0.4) { this.go(him, 'wind', show(0.86), 'charge'); this.say('warn'); } else if (q < 0.62) { this.go(him, 'wind', show(0.82), 'grab'); this.say('red'); } else if (d < 2) { this.go(him, 'wind', show(0.52), 'slap'); this.say('warn'); } else this.cool = 0.2; return;
    }
    if (him.st === 'wind') { const c = him.mv === 'charge'; if (him.t < him.dur * 0.86) this.see(him, me, c ? 5 : 6); if (c && him.t < him.dur * 0.6) { him.vx = -Math.sin(him.face) * 0.9; him.vz = -Math.cos(him.face) * 0.9; } else this.slow(him, 9); if (him.t < him.dur) return; const s = him.mv; if (s === 'slap') { this.go(him, 'hit', 0.42, s); him.vx = Math.sin(him.face) * 3; him.vz = Math.cos(him.face) * 3; this.say('swing'); } else { this.go(him, 'rush', c ? 0.7 : 0.3, s); const v = c ? 8.6 : 6.4; him.vx = Math.sin(him.face) * v; him.vz = Math.cos(him.face) * v; this.say('charge'); } return; }
    if (him.st === 'hit') { this.slow(him, 8); if (!him.hit && him.t > 0.05 && him.t < 0.2 && d < 1.7 && me.safe <= 0 && !low(me)) { him.hit = true; this.slapped(); } if (him.t > him.dur) { this.go(him, 'move'); this.cool = this.r.range(0.45, 1.1) / Math.sqrt(H); } return; }
    if (him.st === 'rush') { const c = him.mv === 'charge', out = Math.hypot(him.x, him.z) > this.R - 0.4 && him.t > 0.12 && him.x * him.vx + him.z * him.vz > 0; if (!him.hit && d < (c ? 1.12 : 1.25) && me.safe <= 0 && !low(me) && me.st !== 'air') { him.hit = true; this.rushed(c); return; } if (him.t > him.dur || out) { if (him.hit) this.go(him, 'move'); else { this.go(him, 'stumble', c ? 1.35 : 0.95); him.vx *= 0.35; him.vz *= 0.35; if (d < 3.6) this.say('aside'); if (L && this.step3 === 1) this.learn(); } this.cool = this.r.range(0.5, 1) / Math.sqrt(H); } return; }
    if (him.st === 'guard') { this.see(him, me, 8); this.slow(him, 4); if (him.t > him.dur) { this.go(him, 'move'); this.cool = 0.15; } return; }
    if (him.st === 'dizzy') { this.slow(him, 5); if (him.t > him.dur) { this.b = 0.5; this.go(him, 'move'); this.cool = 0.4; this.say('woke'); } return; }
    this.lies(him, me);
  }
  /** a block in the very last moment catches him */ private get sharp() { return this.me.st === 'block' && this.me.t < 0.27 / Math.sqrt(this.hard); }
  private hurt(k: number) { if (this.lesson) return; this.b -= k * this.hard * this.heat; this.busy = 0; if (this.b <= -1) { this.b = -1; this.take('him'); } }
  private slapped() { const { me, him } = this; if (me.st === 'block') { if (this.sharp) { this.say('caught'); this.go(him, 'back', 0.95); this.push(him, me, 3); this.gain(0.2); this.stop = 0.08; } else { this.say('blocked'); this.push(me, him, 2.4); this.hurt(0.02); } return; } this.say('slapped'); this.stop = 0.05; this.go(me, 'back', 0.34); this.push(me, him, 3.4); this.hurt(0.16); }
  private rushed(charge: boolean) {
    const { me, him } = this, a = him.face; if (charge && me.st === 'block') { if (this.sharp) { this.say('flip'); this.toss(him, 'air', a, 2.3, 0.55); this.gain(0.4); this.stop = 0.09; this.cool = 1; if (him.st === 'dizzy') this.go(him, 'dizzy', 3.6); if (this.lesson && this.step3 === 1) this.learn(); } else { this.say('blocked'); this.push(me, him, 6); this.go(him, 'back', 0.4); this.hurt(0.14); } return; }
    this.say(charge ? 'knocked' : 'thrown'); this.stop = 0.08; this.go(him, 'move'); him.vx = him.vz = 0; this.cool = 1.3; this.toss(me, 'air', charge ? a : a + Math.PI, charge ? 1.9 : 1.6, charge ? 0.4 : 0.55); me.face = charge ? a + Math.PI : a; this.hurt(charge ? 0.3 : 0.38);
  }
  // ---------- lift, carry, slam ----------
  private take(by: 'me' | 'him') { const A = by === 'me' ? this.me : this.him, B = by === 'me' ? this.him : this.me; this.by = by; this.phase('carry'); A.vx = A.vz = B.vx = B.vz = 0; this.go(A, 'lift', LIFT); this.go(B, 'up'); A.face = Math.atan2(B.x - A.x, B.z - A.z); this.say('lift'); }
  private bear(i: Input) {
    const mine = this.by === 'me', A = mine ? this.me : this.him, B = mine ? this.him : this.me; if (this.t < LIFT) return; if (A.st === 'lift') this.go(A, 'carry'); let mx = 0, mz = 0; if (mine) { const n = Math.hypot(i.mx, i.mz); if (n > 0.2) { mx = i.mx / n; mz = i.mz / n; } } else { mx = Math.sin(A.face) * 0.6; mz = Math.cos(A.face) * 0.6; }
    const v = mine ? 2.1 : 1.4; A.vx += (mx * v - A.vx) * 9 * DT; A.vz += (mz * v - A.vz) * 9 * DT; if (mx || mz) A.face = turn(A.face, Math.atan2(mx, mz), 7 * DT); B.x = A.x; B.z = A.z; const t = this.t - LIFT;
    if (mine ? (this.pressed > 0 && t > 0.12) || t > (this.lesson ? 9 : CARRY) : t > 0.8) { this.pressed = 0; this.over = mine && this.edge && !this.lesson; const n = this.over ? 2 : 1; this.last = !this.lesson && (mine ? this.my + n >= this.need : this.his + 1 >= this.need); A.vx = A.vz = 0; this.phase('throw'); this.go(A, 'heave', 0.5); this.toss(B, 'fly', A.face, this.over ? 3.1 : 1.65, this.over ? FLY + 0.12 : FLY); this.say('heave'); }
  }
  private fall() {
    const mine = this.by === 'me', A = mine ? this.me : this.him, B = mine ? this.him : this.me; if (B.st === 'fly') { const k = clamp(B.t / B.dur, 0, 1); B.x = B.fx + (B.tx - B.fx) * k; B.z = B.fz + (B.tz - B.fz) * k; if (k < 1) return; B.face = A.face + Math.PI / 2; this.go(B, 'down', 9); this.t = 0; const n = this.over ? 2 : 1; if (mine) this.my = Math.min(this.need, this.my + n); else this.his = Math.min(this.need, this.his + n); this.say('land'); if (this.over) this.say('out'); return; }
    if (this.t > 0.5 && A.st === 'heave') this.go(A, this.last ? 'win' : 'move'); if (this.t < (this.last || this.lesson ? 2.2 : 0.9)) return; if (this.my >= this.need || this.his >= this.need || this.lesson) { this.phase('done'); return; } this.round++; this.over = false; this.phase('face'); if (B.st === 'down') B.t = 0; this.busy = 0;
  }
}
/** He is on the ground, or just getting up. */ export const low = (m: Man) => m.st === 'down' || m.st === 'rise';

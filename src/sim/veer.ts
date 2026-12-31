import type { Key } from '../text';
import type { Mount8 } from './kuru';
import { Rng, clamp, turn } from './rng';
import { DT, type State } from './sim';
/** The great warriors in the middle of the battle: pairs who fight each other in open circles while the hero does his own work. They hurt nobody else and nobody can hurt them: one against one, that was the rule. */
/** how a pair fights: from chariots with the bow, with maces, with swords */ export type How = 'rath' | 'gada' | 'asi';
interface Look { /** his name */ n: Key; body: string; side: 0 | 1; /** whose chariot */ of: string; driver: string }
const L = (n: Key, side: 0 | 1, body: string = n, of = side ? 'theirs' : 'ours', driver = side ? 'sutk' : 'sut'): Look => ({ n, body, side, of, driver });
export const VEER = { arjun: L('arjun', 0, 'arjun', 'arjun', 'krishna'), bhishma: L('bhishma', 1, 'bhishma', 'bhishma'), bheem: L('bheem', 0, 'ballav'), duryodhan: L('duryodhan', 1), satyaki: L('satyaki', 0), kritavarma: L('kritavarma', 1), dhrishta: L('dhrishta', 0), drona: L('drona', 1), yudhishthir: L('yudhishthir', 0), shalya: L('shalya', 1, 'shalya', 'shalya') };
export type VeerId = keyof typeof VEER;
export interface Veer {
  id: VeerId; look: Look; how: How; x: number; z: number; face: number; vx: number; vz: number; /** 0 to 1, for the line under his name */ hp: number; st: State; t: number; dur: number; atk: string; flash: number; m: Mount8 | null; /** raises his weapon and shouts */ proud: number; /** arrows still to come in this volley, and the wait */ left: number; wait: number;
}
export interface Shot8 { x: number; y: number; z: number; x1: number; y1: number; z1: number; t: number; full: number; side: 0 | 1; end: 'meet' | 'hit' | 'ground'; to: Veer }
export interface Dvandva { x: number; z: number; r: number; how: How; two: [Veer, Veer]; ang: number; dir: number; t: number; /** they drive through the middle, past each other */ pass: number; turn: 0 | 1; combo: number; gap: number }
/** something the eye should see: sparks, a hit, dust */ export interface Spark8 { x: number; y: number; z: number; k: 'clash' | 'hit' | 'dust' | 'big' }
export type Pair = [VeerId, VeerId, number, number, number, How];
const ATK: Record<'gada' | 'asi', string[]> = { gada: ['mace1', 'mace2', 'maceH'], asi: ['sword1', 'sword2', 'sword3'] }, WIND = { gada: 0.62, asi: 0.4 }, GAP = { gada: 2.5, asi: 1.95 };
/** The number their chariots start from, so that the eye knows them. */ export const VEER_ID = 700;
export class Dvandvas {
  list: Dvandva[] = []; shots: Shot8[] = []; sparks: Spark8[] = []; private r: Rng; private hush = 0;
  constructor(P: Pair[], seed = 71) {
    this.r = new Rng(seed); let n = VEER_ID; for (const [a, b, x, z, r, how] of P) {
      const D: Dvandva = { x, z, r, how, two: null!, ang: this.r.range(0, 6.28), dir: this.r.next() < 0.5 ? 1 : -1, t: this.r.range(0, 4), pass: 0, turn: 0, combo: 0, gap: this.r.range(0.4, 1.4) };
      D.two = [a, b].map((id, i) => { const look = VEER[id], [px, pz] = this.at(D, i), f = Math.atan2(x - px, z - pz), v: Veer = { id, look, how, x: px, z: pz, face: f, vx: 0, vz: 0, hp: this.r.range(0.6, 0.95), st: 'move', t: 0, dur: 1, atk: '', flash: 0, m: null, proud: 0, left: 0, wait: this.r.range(0.3, 1.4) }; if (how === 'rath') v.m = { get face() { return this.f; }, id: n++, k: 2, x: px, z: pz, f: D.ang + i * Math.PI + (D.dir * Math.PI) / 2, v: 6, spin: 0, ph: 0, hp: 1, max: 1, coat: 'white', of: look.of, by: '', driver: '', free: false, rear: 0, st: 'ok', t: 0, flag: true, wob: 0, hop: 0, tall: 0 }; return v; }) as [Veer, Veer]; this.list.push(D); }
  }
  private at(D: Dvandva, i: number): [number, number] { const a = D.ang + i * Math.PI, q = D.how === 'rath' ? D.r * 0.66 : GAP[D.how] / 2; return [D.x + Math.sin(a) * q, D.z + Math.cos(a) * q]; }
  get cars(): Mount8[] { const o: Mount8[] = []; for (const D of this.list) for (const v of D.two) if (v.m) o.push(v.m); return o; }
  get all(): Veer[] { return this.list.flatMap((D) => D.two); }
  has(id: string) { return this.list.some((D) => D.two.some((v) => v.id === id)); }
  private spark(x: number, y: number, z: number, k: Spark8['k']) { if (this.sparks.length < 24) this.sparks.push({ x, y, z, k }); }
  /** One tick. `say` makes a sound when the hero is near enough to hear it. */
  step(p: { x: number; z: number }, say: (k: 'clang' | 'loose' | 'grunt' | 'smash' | 'cheer', x: number, z: number) => void) {
    this.hush -= DT; const ear = (k: 'clang' | 'loose' | 'grunt' | 'smash' | 'cheer', D: Dvandva) => { if (this.hush > 0 || Math.hypot(D.x - p.x, D.z - p.z) > 34 + D.r) return; this.hush = 0.22; say(k, D.x, D.z); };
    for (const D of this.list) { D.t += DT; for (const v of D.two) { v.t += DT; v.flash = Math.max(0, v.flash - DT * 4); v.proud = Math.max(0, v.proud - DT); v.hp = Math.min(1, v.hp + DT * 0.005); } if (D.how === 'rath') this.cars8(D, ear); else this.foot(D, ear); }
    for (const q of this.shots) { q.t += DT; if (q.t < q.full) continue; const D = this.list.find((o) => o.two.includes(q.to))!; if (q.end === 'meet') { this.spark(q.x1, q.y1, q.z1, 'clash'); ear('clang', D); } else if (q.end === 'hit') { this.spark(q.to.x, q.y1, q.to.z, 'hit'); this.hurt(D, q.to, 0.08); ear('grunt', D); } else this.spark(q.x1, 0.1, q.z1, 'dust'); } this.shots = this.shots.filter((q) => q.t < q.full);
  }
  /** The one who is worse off gets his strength back, so that the fight goes on. */
  private hurt(D: Dvandva, v: Veer, n: number) { v.hp -= n; v.flash = 1; const o = D.two[D.two[0] === v ? 1 : 0]; if (v.hp < 0.16) { v.hp = 0.62; o.proud = 1.8; if (D.how !== 'rath') { v.st = 'stagger'; v.t = 0; v.dur = 1.4; D.gap = 2.4; D.combo = 0; this.spark(v.x, 1.2, v.z, 'big'); } } }
  private cars8(D: Dvandva, ear: (k: 'loose' | 'cheer', D: Dvandva) => void) {
    const R = D.r * 0.66; D.pass -= DT; if (D.pass <= -9 - 3 * D.gap) { D.pass = 2.6; D.gap = this.r.next(); ear('cheer', D); } const [a, b] = D.two; if (D.pass <= 0) D.ang += (D.dir * 6.6 * DT) / R;
    D.two.forEach((v, i) => {
      const m = v.m!, o = i ? a : b; let tx: number, tz: number, top = 6.6; if (D.pass > 0) { /* straight at each other, wheel beside wheel */ const q = D.ang + i * Math.PI, w = 2.7 * D.dir, u = 1 - D.pass / 2.6, far = R * (1 - 2 * Math.min(1, u * 1.25)); tx = D.x + Math.sin(q) * far - Math.cos(q) * w * Math.sin(Math.PI * Math.min(1, u * 1.1)); tz = D.z + Math.cos(q) * far + Math.sin(q) * w * Math.sin(Math.PI * Math.min(1, u * 1.1)); top = 9; if (D.pass <= DT * 1.5 && i) D.ang += Math.PI; } else { const q = D.ang + i * Math.PI + D.dir * 0.42; tx = D.x + Math.sin(q) * R; tz = D.z + Math.cos(q) * R; }
      const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz); if (d > 0.5) m.f = turn(m.f, Math.atan2(dx, dz), 2.7 * DT); m.v += clamp(clamp(d * 2.2, 2.5, top) - m.v, -8 * DT, 6 * DT); m.x += Math.sin(m.f) * m.v * DT; m.z += Math.cos(m.f) * m.v * DT; const e = Math.hypot(m.x - D.x, m.z - D.z), M = D.r - 2.2; if (e > M) { m.x = D.x + ((m.x - D.x) / e) * M; m.z = D.z + ((m.z - D.z) / e) * M; } m.spin += (m.v / 0.8) * DT; m.ph += DT * (3.4 + m.v * 1.05); v.vx = Math.sin(m.f) * m.v; v.vz = Math.cos(m.f) * m.v; v.x = m.x; v.z = m.z; const want = Math.atan2(o.x - v.x, o.z - v.z); v.face = turn(v.face, want, 7 * DT);
      if (v.st === 'move') { if ((v.wait -= DT) < 0) { v.st = 'wind'; v.t = 0; v.dur = v.left > 0 ? 0.34 : this.r.range(0.7, 1); if (v.left <= 0) v.left = this.r.pick([1, 2, 3, 3]); } }
      else if (v.st === 'wind' && v.t >= v.dur) { v.st = 'recover'; v.t = 0; v.dur = 0.26; v.left--; ear('loose', D); this.loose(D, v, o); } else if (v.st === 'recover' && v.t >= v.dur) { v.st = 'move'; v.t = 0; v.wait = v.left > 0 ? 0 : this.r.range(0.35, 1.05); }
    });
    { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1; if (d < 3.6) { const q = (3.6 - d) / 2; a.m!.x -= (dx / d) * q; a.m!.z -= (dz / d) * q; b.m!.x += (dx / d) * q; b.m!.z += (dz / d) * q; } }
  }
  private loose(D: Dvandva, v: Veer, o: Veer) {
    const k = this.r.next(), end: Shot8['end'] = k < 0.4 ? 'meet' : k < 0.4 + 0.46 * clamp(0.5 + (o.hp - v.hp), 0.3, 1.2) ? 'hit' : 'ground', d = Math.hypot(o.x - v.x, o.z - v.z), full = (d / 34) * (end === 'meet' ? 0.5 : 1); let x1 = o.x + o.vx * full, y1 = 2.5, z1 = o.z + o.vz * full; if (end === 'meet') { x1 = (v.x + x1) / 2; z1 = (v.z + z1) / 2; y1 = 3; } else if (end === 'ground') { const a = v.face + this.r.range(-0.3, 0.3), q = Math.min(d + 2, D.r); x1 = v.x + Math.sin(a) * q; z1 = v.z + Math.cos(a) * q; const e = Math.hypot(x1 - D.x, z1 - D.z), M = D.r - 0.6; if (e > M) { x1 = D.x + ((x1 - D.x) / e) * M; z1 = D.z + ((z1 - D.z) / e) * M; } y1 = 0.1; }
    this.shots.push({ x: v.x + Math.sin(v.face) * 0.8, y: 2.6, z: v.z + Math.cos(v.face) * 0.8, x1, y1, z1, t: 0, full: Math.max(0.12, full), side: v.look.side, end, to: o });
  }
  private foot(D: Dvandva, ear: (k: 'clang' | 'grunt' | 'smash' | 'cheer', D: Dvandva) => void) {
    const how = D.how as 'gada' | 'asi', A = D.two[D.turn], B = D.two[1 - D.turn], free = (v: Veer) => v.st === 'move'; D.ang += D.dir * DT * (free(A) && free(B) ? 0.5 : 0.08); if (D.t > 7) { D.t = this.r.range(-3, 1); D.dir = -D.dir; }
    const both = free(A) && free(B); if (both && (D.gap -= DT) < 0) { const L8 = ATK[how], i = this.r.next() < 0.22 ? 2 : D.combo % 2; A.atk = L8[i]; A.st = 'wind'; A.t = 0; A.dur = WIND[how] * (i === 2 ? 1.5 : D.combo ? 0.72 : 1); }
    if (A.st === 'wind') { if (A.t > A.dur * 0.62 && free(B) && !B.left) { B.left = 1; if (this.r.next() < 0.5) { B.st = 'block'; B.t = 0; B.dur = 0.8; } } if (A.t >= A.dur) { A.st = 'strike'; A.t = 0; A.dur = 0.14; } }
    else if (A.st === 'strike' && A.t >= A.dur) {
      A.st = 'recover'; A.t = 0; const big = A.atk === 'maceH' || A.atk === 'sword3'; A.dur = big ? 0.7 : 0.42; const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2; if (B.st === 'block') { this.spark(mx, 1.45, mz, big ? 'big' : 'clash'); ear('clang', D); this.shove(D, B, big ? 3.4 : 1.6); } else if (this.r.next() < clamp(0.55 + (B.hp - A.hp) * 0.8, 0.2, 0.9)) { this.spark(B.x, 1.3, B.z, big ? 'big' : 'hit'); ear(big ? 'smash' : 'grunt', D); B.st = 'stagger'; B.t = 0; B.dur = 0.5; this.shove(D, B, big ? 5 : 2.6); this.hurt(D, B, big ? 0.26 : 0.14); if (B.dur > 1) ear('cheer', D); } else this.shove(D, B, 4); }
    else if (A.st === 'recover' && A.t >= A.dur) { A.st = 'move'; A.t = 0; A.atk = ''; B.left = 0; D.combo++; if (D.combo < 3 && this.r.next() < 0.55 && B.st !== 'stagger') D.gap = 0.05; else { D.combo = 0; D.turn = (1 - D.turn) as 0 | 1; D.gap = Math.max(D.gap, this.r.range(0.35, 1.5)); } }
    if (B.st === 'block' && (A.st === 'move' || B.t > 1.2)) { B.st = 'move'; B.t = 0; } if (B.st === 'stagger' && B.t >= B.dur) { B.st = 'move'; B.t = 0; } if (A.st === 'stagger' && A.t >= A.dur) { A.st = 'move'; A.t = 0; }
    D.two.forEach((v, i) => { const o = D.two[1 - i], near = v.st === 'strike' ? 0.8 : v.st === 'wind' ? 0.9 : D.gap > 0.9 ? 1.35 : 1, a = D.ang + i * Math.PI, q = (GAP[how] / 2) * near, tx = D.x + Math.sin(a) * q, tz = D.z + Math.cos(a) * q, dx = tx - v.x, dz = tz - v.z, d = Math.hypot(dx, dz), sp = v.st === 'stagger' ? 0 : Math.min(v.st === 'move' ? 2.6 : 3.4, d * 5); const ux = d > 0.02 ? (dx / d) * sp : 0, uz = d > 0.02 ? (dz / d) * sp : 0; v.vx += (ux - v.vx) * Math.min(1, 9 * DT); v.vz += (uz - v.vz) * Math.min(1, 9 * DT); v.x += v.vx * DT; v.z += v.vz * DT; if (v.st !== 'strike') v.face = turn(v.face, Math.atan2(o.x - v.x, o.z - v.z), 9 * DT); });
    { const [a, b] = D.two, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, m = GAP[how] * 0.72; if (d < m) { const q = (m - d) / 2; a.x -= (dx / d) * q; a.z -= (dz / d) * q; b.x += (dx / d) * q; b.z += (dz / d) * q; } }
  }
  private shove(D: Dvandva, v: Veer, n: number) { const o = D.two[D.two[0] === v ? 1 : 0], dx = v.x - o.x, dz = v.z - o.z, d = Math.hypot(dx, dz) || 1; v.vx += (dx / d) * n; v.vz += (dz / d) * n; }
  /** Nobody walks into their circle: he slides round it. True when he touched it. */
  keep(o: { x: number; z: number }, vx: number, vz: number, r = 0) {
    for (const D of this.list) { const dx = o.x - D.x, dz = o.z - D.z, R = D.r + r, q = dx * dx + dz * dz; if (q >= R * R) continue; const d = Math.sqrt(q) || 1, nx = dx / d || 1, nz = dz / d, into = -(vx * nx + vz * nz); o.x = D.x + nx * R; o.z = D.z + nz * R; if (into > 0) { const s = vx * -nz + vz * nx >= 0 ? 1 : -1; o.x += -nz * s * into * DT * 0.85; o.z += nx * s * into * DT * 0.85; } return into > 1; } return false;
  }
}

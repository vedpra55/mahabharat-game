import type { Key } from '../text';
import { PARTS6, still, type Goal, type Part, type SaveData, type Who } from './agni';
import { Gohar } from './gohar';
import { CHHAT_MARKS, GROOM_LEN, Pacer, Runner, footing, makeCourse, place, type RoadId } from './road';
import { Derby } from './derby';
import { Bout } from './bout';
import { gain } from './look';
import { DT, type Ev, type Fighter, type Input } from './sim';
import type { Attack, Foe, Kind } from './data';
import { resolve, route } from './nav';
import { Rng, clamp, turn } from './rng';
import { NAGAR as N } from './zones';
import { GHAT6 as G, SABHA as S } from './vivahmap';
import { Town, type Streets } from './town';
/** Part 2, Chapter 1, "The Wedding": the race with the groom, his lessons, the evening, the fight in the dark, the roofs, the river gate, and the third sun. */
type P2 = [number, number];
const chapter6 = (p: string): p is (typeof PARTS6)[number] => (PARTS6 as readonly string[]).includes(p);
export const EVE = ['smith', 'wrestle', 'lamps', 'sweets'] as const; export type Eve = (typeof EVE)[number];
/** Where each of the evening's four things waits. */ export const EVE_AT: Record<Eve, P2> = { smith: [-9.4, -8.4], wrestle: [10.4, -12.5], lamps: [36.4, 36.4], sweets: [-9.8, 29.6] };
/** The tray of sweets, and the cook who guards it. */ export const TRAY: P2 = [-15.2, 27], COOK: P2 = [-18.2, 28.4], MATCH = 3, HUNT = 180;
/** A man who is not a guest. `tell` is what gives him away. */
export interface False6 { tell: Key; at: P2; dark: P2; st: 'hid' | 'known' | 'walk' | 'dark' | 'fight' | 'done'; who: Who; /** the honest ones beside him, already looked at */ seen: Who[]; path: P2[]; sus: number; t: number }
const AREAS: { tell: Key; at: P2; dark: P2; spots: [number, number, number][]; bodies: string[]; act: string }[] = [
  { tell: 'tell1', at: [0, 38], dark: [17.8, 9], spots: [[-2.6, 39.4, 1.2], [2.8, 37.6, -1.2], [-2.8, 35.4, 0.9]], bodies: ['vanik', 'yatri', 'trader'], act: 'chat' },
  { tell: 'tell2', at: [3, -17.4], dark: [29.6, -16], spots: [[0.4, -16.4, 0.8], [5, -16.2, -0.9], [3.2, -20.2, 0]], bodies: ['yatri', 'vanik', 'farmer'], act: 'idle' },
  { tell: 'tell3', at: [-6, -30], dark: [-21.4, -23.6], spots: [[-3.4, -29, 0.4], [-6, -31.4, 0.4], [-8.6, -29.6, 0.6]], bodies: ['drummer', 'drummer', 'drummer'], act: 'drum' },
];
const NIGHT: Streets = { nodes: [[0, 45], [0, 34], [0, 28], [0, 17], [0, 6], [-9, -2], [9, -1], [-6, -13], [6, -13], [0, -26], [0, -35], [-13, -34], [13, -34], [-20, 2], [-30, 2], [16, 35.4], [17.6, 16], [18, -13]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [5, 7], [6, 8], [7, 8], [8, 9], [7, 9], [9, 10], [10, 11], [10, 12], [5, 13], [13, 14], [1, 15], [15, 16], [16, 17], [8, 17]],
  stand: [['vanik', 7.7, 39, -1.57, 'sell'], ['trader', 7.7, 24, -1.57, 'sell'], ['farmer', -7.7, 39, 1.57, 'sell'], ['potter', -7.7, 19, 1.57, 'sell'], ['vanik', 7.7, 14, -1.57, 'sell'], ['mother', 4.4, 20.6, 1.7, 'chat'], ['mother', 5.4, 19.6, -1.2, 'chat'], ['child', -3.6, 1, 0.6, 'play'], ['child', -2.6, 2, -2.6, 'play'], ['drummer', 3.4, 7.6, -2.4, 'drum'], ['mother', -3.4, 9.4, 1.4, 'cheer'], ['child', -4, 10.6, 1.6, 'cheer'], ['priest', -5.4, -36.6, 0.4, 'pray']] };
export const atk = (id: string, wind: number, active: number, rec: number, dmg: number, reach: number, arc: number, lunge: number, poise: number, knock: number, red = false): Attack => ({ id, wind, active, rec, dmg, reach, arc, lunge, stam: 0, poise, knock, red });
/** Kaalketu: he looks at you, he has learnt you, he is angry. */
export const KAAL: Partial<Foe>[] = [
  { speed: 3.9, near: 3.7, cool: [1.2, 2], attacks: [atk('slash', 0.6, 0.13, 0.6, 14, 2.6, 120, 2.6, 16, 4), atk('double', 0.7, 0.13, 0.66, 18, 2.7, 150, 4.4, 26, 6)] },
  { speed: 4.5, near: 3.4, cool: [0.7, 1.35], attacks: [atk('slash', 0.46, 0.13, 0.46, 15, 2.6, 120, 2.8, 16, 4), atk('double', 0.58, 0.13, 0.54, 20, 2.7, 150, 4.8, 26, 6), atk('slam', 0.92, 0.12, 0.9, 27, 3.4, 360, 2.4, 60, 9, true)] },
  { speed: 5.2, near: 3.2, cool: [0.4, 0.9], attacks: [atk('slash', 0.36, 0.12, 0.32, 13, 2.6, 130, 3, 16, 3), atk('double', 0.5, 0.13, 0.46, 18, 2.8, 150, 5.4, 26, 6), atk('double', 0.44, 0.13, 0.42, 17, 2.8, 150, 6, 26, 6)] },
];
/** Hits with one weapon before he knows it. */ export const LEARNS = 5;
export class Vivah extends Gohar {
  /** which of the evening's four things are done */ eve: Record<Eve, boolean> = { smith: false, wrestle: false, lamps: false, sweets: false }; act6: Eve | '' = ''; private actT = 0; private lull = 0; /** the cook looks at you now */ looks = false; /** false guests, and how many were caught */ falses: False6[] = []; caught = 0; /** lamp stands of the hall */ glow: boolean[] = [false, false, false, false]; torch6 = false; /** 1 in full dark */ dark = 0; /** pillars the giant has broken */ broken: number[] = []; fire: Fighter | null = null; giant: Fighter | null = null; round = 0; /** seconds he has been hanging from the edge, -1 when he is not */ cling = -1; thief6: Pacer | null = null; boss6: Fighter | null = null; form6 = 0; /** the weapon he turns away, -1 for none */ knows = -1; private used = [0, 0, 0, 0, 0, 0, 0]; /** his mask is off */ bare6 = false; /** the boat leaves */ sail = 0; private sent6 = 0; private spawn6 = 0; private hop6 = 0; private richT = -1; private after6: (() => void) | null = null; private streak = 0;
  data(): SaveData { const d = super.data(); if (this.part !== 'over' && chapter6(this.part)) d.stage = this.cp; return d; }
  protected clear() { super.clear(); this.act6 = ''; this.looks = false; this.falses = []; this.glow = [false, false, false, false]; this.torch6 = false; this.dark = 0; this.broken = []; this.fire = this.giant = this.boss6 = null; this.round = 0; this.cling = -1; this.thief6 = null; this.form6 = 0; this.knows = -1; this.used = [0, 0, 0, 0, 0, 0, 0]; this.bare6 = false; this.sail = 0; this.sent6 = 0; this.richT = -1; this.after6 = null; this.streak = 0; const s = this.sim; s.arts = false; s.lock = 0; s.ward = null; s.answer = 0; }
  get arms() { const w = this.pick || 6; return chapter6(this.part) ? (this.part === 'hall' || this.part === 'river' ? [0, w, 2] : this.part === 'eve' ? (this.stage >= 3 ? [0, w] : []) : []) : super.arms; }
  get mat(): P2 { return this.part === 'eve' ? EVE_AT.wrestle : super.mat; }
  protected road(id: RoadId) { if (id !== 'groom' && id !== 'chhat') return super.road(id); this.course = makeCourse(id, 1 + Math.floor(this.r3.next() * 9999)); this.sim.mode = 'life'; return this.course; }
  retry() { const p = this.part; if (p === 'create' || p === 'over' || !chapter6(p)) { super.retry(); return; } this.tries[p] = (this.tries[p] ?? 0) + 1; this.start(p, this.cp); }
  // ---------- starting each part ----------
  start(p: Part, stage = 0) {
    if (!chapter6(p)) { super.start(p, stage); return; }
    this.r3 = new Rng(Math.floor(this.sim.rng.next() * 1e6) + 19 * (this.tries[p] ?? 0)); this.clear(); this.chapter = 6; this.part = p; this.stage = 0; this.cp = stage; this.cowsAt = []; this.armed = false; const s = this.sim, n = this.tries[p] ?? 0, again = n > 0; this.feel(); s.arts = true; s.hurt = this.lv(0.5, 0.9, 1.2) * Math.max(0.6, 1 - 0.09 * n); s.gear.tier = [2, 2, 2, 2, 2, 2, 2]; s.player.weapon = 0; s.ammo = 60; this.events.push({ k: 'cut' }, { k: 'save' });
    switch (p) {
      case 'groom': this.groom(again); break;
      case 'yard': this.lessons(clamp(stage, 0, 1), again); break;
      case 'eve': this.evening6(stage); break;
      case 'hall': this.wedding(stage, again); break;
      case 'roofs': this.roofs(clamp(stage, 0, 2), again); break;
      case 'river': this.river(clamp(stage, 0, 2), again); break;
      case 'sun': this.morning6(); break;
    }
  }
  private foe6(kind: Kind, x: number, z: number, tag: string, tough = 1) { const f = this.sim.spawn(kind, x, z, 0); f.tag = tag; f.hp = f.max = Math.round(f.max * this.lv(0.85, 1, 1.2) * tough); f.ai!.goal = [x, z]; resolve(f, f.radius); f.ai!.alert = true; f.ai!.cool = this.r3.range(0.6, 1.4); return f; }
  private friend6(kind: Kind, x: number, z: number, tag: string) { const f = this.sim.spawn(kind, x, z, Math.PI); f.tag = tag; f.ai!.goal = [x, z]; return f; }
  private drop6(id: Who) { this.actors = this.actors.filter((a) => a.id !== id); }
  // ---------- 1: the runaway groom ----------
  private groom(again: boolean) {
    const c = this.road('groom'); this.sky(6.9); const D = (this.derby = new Derby(c, this.r3.next() * 1e4, 0, Math.max(0.88, 1 - 0.03 * (this.tries.groom ?? 0)) * this.lv(0.93, 0.985, 1.02), false, { len: GROOM_LEN, field: [['abhimanyu', 'white', 14.6, 0]], at: 6 })); D.u = 3; const q = D.rivals[0]; q.u = q.line = -3; q.d = 8; q.lead = 9; D.step(still({} as Input)); this.won = false; const b = place(c, GROOM_LEN + 16, 4.4); this.add('bheem', b.x, b.z, 0).look = D as any; const go = () => { this.stage = 1; this.count = 1.4; this.events.push({ k: 'banner', a: 'b_race6', b: 'b_race6b' }); this.sound('conch'); }; if (again) { go(); return; }
    this.say([{ by: 'aruna', k: 'v11', g: 'laugh' }, { by: 'me', k: 'v12' }, { by: 'abhimanyu', k: 'v13', g: 'laugh' }], go);
  }
  private racing6(i: Input) {
    const D = this.derby!, c = this.course!; if (this.stage === 1 && this.cutT < 0 && (this.count -= DT) <= 0) { this.count = 0; D.go(); this.stage = 2; this.events.push({ k: 'banner', a: 'go' }); this.sound('horn'); }
    D.step(this.stage === 2 && this.cutT < 0 ? i : still(i)); this.gallop(D.v, D.x, D.z); for (const e of D.events.splice(0)) this.events.push(e); this.sim.player.x = D.x; this.sim.player.z = D.z;
    if (this.stage === 2 && D.st === 'done') { this.won = D.done === 1; this.stage = 3; this.t = 0; { const q = D.rivals[0]; if (!q.done) { q.d = Math.max(q.d, GROOM_LEN - 22); q.v = Math.max(q.v, 13); } } this.events.push({ k: 'banner', a: this.won ? 'win' : 'b_lost6', b: this.won ? undefined : 'b_lost6b' }); this.sound(this.won ? 'cleared' : 'step_done'); this.roar(1); }
    if (this.stage === 3) { D.d = Math.min(D.d, GROOM_LEN + 9); const q = D.rivals[0]; q.d = Math.min(q.d, GROOM_LEN + 11); if (this.t > 1.6 && (q.done || this.t > 3) && D.v < 3) { this.stage = 4; this.t = 0; const b = this.actor('bheem')!; b.look = undefined; const w = place(c, Math.max(D.d, q.d) + 3.4, 0); b.to = { x: w.x, z: w.z, v: 5 }; } }
    if (this.stage === 4 && this.t > 1.3) { this.stage = 5; const b = this.actor('bheem')!; b.to = null; b.act = 'idle'; b.vx = b.vz = 0; b.look = D as any; this.say([{ by: 'bheem', k: 'v14', g: 'point' }, { by: 'abhimanyu', k: this.won ? 'v15w' : 'v15l', g: 'laugh' }], () => { if (this.won) { this.ring6 = true; gain(this.look, 'bajuband', true); this.events.push({ k: 'found', p: 'bajuband' }, { k: 'save' }); } this.stage = 6; this.t = this.won ? 0 : 2; }); }
    if (this.stage === 6 && this.t > 2.4) { this.stage = 7; this.cut(() => this.start('yard')); }
  }
  // ---------- 2: the practice fight ----------
  private lessons(cp: number, again: boolean) {
    const s = this.sim, p = s.player, [x, z] = S.ring; this.land('sabha'); this.sky(9.6); s.rise(x - 3.4, z, 100, 1.57); s.gear.tier = [1, 1, 1, 1, 1, 1, 1]; s.tokens = 1; for (const [id, a, b, f] of [['uttar', 7.6, -7, -0.7], ['aruna', 6, -8.2, -0.6], ['bheem', -8.4, -6.4, 0.8]] as [Who, number, number, number][]) this.add(id, x + a, z + b, f).look = p; this.body('p1', -12.4, 9.6, 1.4, 'guard', 'guard'); this.body('p2', 11.6, 26, -2, 'cheer', 'child'); this.body('p3', 12.6, 25.2, -2.2, 'cheer', 'child'); this.body('p4', -11.6, 25.4, 2.2, 'chat', 'mother'); this.body('p5', -4, 0.8, 0.4, 'sweep', 'mother'); this.body('p6', 2.6, 0.2, 0, 'chat', 'priest'); this.cheer = 0.3;
    this.armed = true; const go = () => { this.partner(); if (cp) this.match(); else { this.stage = 1; this.t = 0; this.events.push({ k: 'banner', a: 'b_yard6', b: 'b_yard6b' }); this.sound('conch'); } }; if (again || cp) { go(); return; } this.add('abhimanyu', x + 3.4, z, -1.57).look = p; this.say([{ by: 'uttar', k: 'v21', g: 'proud' }, { by: 'aruna', k: 'v22', g: 'laugh' }, { by: 'uttar', k: 'v23', g: 'sad' }, { by: 'abhimanyu', k: 'v24', g: 'point' }], go);
  }
  private partner() { const [x, z] = S.ring, a = this.actor('abhimanyu'); this.drop6('abhimanyu'); const f = this.sim.spawn('abhis', a?.x ?? x + 3.4, a?.z ?? z, -1.57); f.tag = 'duel'; f.ai!.alert = true; f.ai!.goal = [x + 3.4, z]; this.duel = f; return f; }
  private match() { const f = this.duel!; this.stage = 5; this.mark(1); this.my = this.his4 = 0; f.ai!.def = { ...f.ai!.def, guard: 34 }; f.guard = 34; this.restT = 1.4; this.sim.lock = f.id; this.quick(); this.events.push({ k: 'banner', a: 'b_match6', b: 'b_match6b' }); this.sound('drums4'); }
  /** He gets faster with each hit he takes. */
  private quick() { const f = this.duel!, k = this.lv(1.32, 1.08, 0.94) * (1 + 0.1 * Math.min(4, this.tries.yard ?? 0)) * (1 - 0.13 * this.my), b = f.ai!.def; f.ai!.def = { ...b, speed: 4.6 + 0.4 * this.my, cool: [0.75 * k, 1.35 * k], attacks: [atk('slash', 0.5 * k, 0.12, 0.56, 6, 2.3, 110, 2.6, 8, 3), atk('double', 0.6 * k, 0.12, 0.62, 7, 2.4, 130, 4, 10, 4)] }; }
  private taught(next: number) { this.stage = next; this.t = 0; this.sound('step_done'); const p = this.sim.player; this.pop(p.x, p.z, 'welldone6'); this.roar(0.6); }
  private yard6(live: boolean, from: number) {
    const s = this.sim, p = s.player, f = this.duel, [cx, cz] = S.ring, keep = (o: { x: number; z: number }) => { const dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz); if (d > S.R) { o.x = cx + (dx * S.R) / d; o.z = cz + (dz * S.R) / d; } }; if (!f || this.stage > 5) return; keep(p); keep(f); p.hp = 100; f.hp = f.max; const E = s.events.slice(from) as Ev[], L = this.stage; f.ai!.alert = true;
    if (L < 5) { p.stam = Math.max(p.stam, 45); s.parry = this.lv(0.36, 0.3, 0.26); f.ai!.wait = L < 4; f.ai!.def = { ...f.ai!.def, guard: L === 2 ? 500 : 0, cool: [1.1, 1.6], attacks: [atk('slash', 0.95, 0.12, 0.8, 4, 2.3, 110, 2.4, 0, 2)] }; if (L < 4) { f.face = turn(f.face, Math.atan2(p.x - f.x, p.z - f.z), 6 * DT); if (L === 2) { if (f.st === 'move') { f.st = 'block'; f.t = 0; f.guard = 500; } } else if (f.st === 'block') f.st = 'move'; } if (!live) return;
      if (L === 1 && s.lock === f.id) this.taught(2); if (L === 2 && this.t > 0.4 && E.some((e) => e.k === 'guardbreak' && e.f === f.id)) this.taught(3); if (L === 3 && this.t > 0.4 && E.some((e) => e.k === 'hit' && e.f === f.id && e.by === p.id && p.atk?.id === 'swordC')) this.taught(4); if (L === 4 && E.some((e) => e.k === 'answer')) { this.after6 = () => this.match(); this.t = 0; this.stage = 45; this.roar(1); this.pop(p.x, p.z, 'welldone6'); this.sound('cleared'); } return; }
    void live;
  }
  private bout6(live: boolean, from: number) {
    const s = this.sim, p = s.player, f = this.duel!, [cx, cz] = S.ring; if (this.stage !== 5) return;
    if (this.restT > 0) { const was = this.restT; this.restT -= DT; s.hold = true; const k = 1 - Math.exp(-DT * 4.5), go = (o: Fighter, x: number, face: number) => { const X = o.x + (x - o.x) * k, Z = o.z + (cz - o.z) * k; o.vx = (X - o.x) / DT; o.vz = (Z - o.z) / DT; o.x = X; o.z = Z; o.face = turn(o.face, face, 8 * DT); o.safe = Math.max(o.safe, 0.1); }; if (this.restT < 1.15) { for (const o of [p, f]) if (o.st !== 'move' && o.st !== 'dead') { o.st = 'move'; o.atk = null; } go(p, cx - 3.4, 1.57); go(f, cx + 3.4, -1.57); } if (was > 0 && this.restT <= 0) { s.hold = false; this.sound('tock'); f.ai!.cool = 0.6; f.ai!.wait = false; f.guard = 34; } return; }
    if (!live) return; const near = Math.hypot(f.x - p.x, f.z - p.z); if ((this.hop6 -= DT) < 0 && this.my > 0 && f.st === 'move' && (p.st === 'wind' || p.st === 'strike') && near < 3.2) { this.hop6 = 1.6; if (this.r3.next() < 0.3 * this.my) s.hop(f, Math.atan2(f.x - p.x, f.z - p.z) + this.r3.range(-0.7, 0.7)); }
    for (const e of s.events.slice(from) as Ev[]) if (e.k === 'hit') { const mine = e.by === p.id && e.f === f.id; if (!mine && !(e.by === f.id && e.f === p.id)) continue; if (mine) this.my++; else this.his4++; this.events.push({ k: 'point', x: e.x, z: e.z, me: mine }); this.pop(e.x, e.z, mine ? 'cleanhit' : 'gothit', mine); this.roar(mine ? 0.8 : 0.4, mine ? 'cheer' : 'gasp'); this.restT = 1.8; if (mine) this.quick(); break; }
    if (this.my >= MATCH || this.his4 >= MATCH) { this.restT = 0; s.hold = true; this.t = 0; if (this.my >= MATCH) { this.stage = 6; this.roar(1); this.sound('cleared'); this.events.push({ k: 'banner', a: 'b_matchwon6' }); } else { this.stage = 9; this.fail('b_matchlost6'); } }
  }
  // ---------- 3: the wedding evening ----------
  private evening6(cp: number) {
    const s = this.sim, p = s.player, r = this.r3; this.land('nagar'); this.sky(20.2); EVE.forEach((k, i) => { this.eve[k] = !!(cp & (1 << i)); }); if (!this.pick) this.eve.smith = false; s.rise(0, cp >= 15 ? 2 : 35, 100, Math.PI); this.town = new Town(p.id + 11 + (this.tries.eve ?? 0), 34, NIGHT); this.caught = 0; const free = (at: P2) => { const q = { x: at[0], z: at[1] }; resolve(q, 0.45); return [q.x, q.z] as P2; };
    if (EVE.every((k) => this.eve[k])) { this.hunt(); return; } this.stage = 1; const put = (id: Who, at: P2, face: number, act = 'idle') => { const [x, z] = free(at), a = this.add(id, x, z, face, act); return a; };
    put('smith', [EVE_AT.smith[0] - 1.2, EVE_AT.smith[1] - 0.6], 1, 'hammer'); put('durjaya', [EVE_AT.wrestle[0] + 1.4, EVE_AT.wrestle[1]], -1.57, 'boast').look = p; put('vanya', [EVE_AT.lamps[0] - 1.6, EVE_AT.lamps[1] + 0.2], 1.4).look = p; put('aruna', [EVE_AT.sweets[0] + 1.1, EVE_AT.sweets[1] + 0.9], -1.4).look = p; const h = put('halwai', COOK, 1.4, 'stir'); h.body = 'potter'; void r; this.events.push({ k: 'banner', a: 'b_eve6', b: 'b_eve6b' }); this.sound('drums4');
  }
  private doneEve(k: Eve, a: Key, b?: Key) { this.eve[k] = true; this.act6 = ''; const p = this.sim.player; p.hp = 100; p.weapon = 0; this.bout = null; this.pots = []; this.sim.arrows = []; this.armed = false; this.mark(EVE.reduce((n, q, i) => n + (this.eve[q] ? 1 << i : 0), 0)); this.events.push({ k: 'banner', a, b }); this.sound('cleared'); this.roar(0.8); if (EVE.every((q) => this.eve[q])) { this.stage = 2; this.t = 0; } }
  /** The blacksmith's gift was chosen: 5 the axe, 6 two swords. */
  arm(w: 5 | 6) { if (this.wait !== 'weapon') return; this.wait = ''; this.pick = w; this.sound('weapon'); this.doneEve('smith', w === 5 ? 'b_axe6' : 'b_twin6', 'b_mine6'); }
  private eveLive(live: boolean, i: Input) {
    const s = this.sim, p = s.player; if (this.act6) { this.guide(false, null); this.playing(live, i); return; }
    if (this.stage === 1) {
      const left = EVE.filter((k) => !this.eve[k]); this.guide(live, left.map((k) => EVE_AT[k]).sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.z) - Math.hypot(b[0] - p.x, b[1] - p.z))[0] ?? null); if (!live) return;
      for (const k of left) if (this.by(...EVE_AT[k], 2.5)) this.near = { k: `do_${k}` as Key, do: () => { p.vx = p.vz = 0; const go = () => (k === 'smith' ? ((this.wait = 'weapon'), this.events.push({ k: 'weapons' })) : this.cut(() => this.play(k))); if (this.told6.has(k)) go(); else { this.told6.add(k); this.say([{ by: k === 'smith' ? 'smith' : k === 'wrestle' ? 'durjaya' : k === 'lamps' ? 'vanya' : 'aruna', k: `v3${k}` as Key, g: k === 'sweets' ? 'point' : 'laugh' }], go); } } };
    } else if (this.stage === 2 && this.t > 2.6 && live) { this.cut(() => { this.events.push({ k: 'cut' }); this.hunt(); }); this.stage = 25; }
  }
  private told6 = new Set<Eve>();
  private play(k: Eve) {
    const s = this.sim, p = s.player, [x, z] = EVE_AT[k]; this.events.push({ k: 'cut' }); this.act6 = k; this.actT = 0; p.vx = p.vz = 0; p.st = 'move'; s.arrows = [];
    if (k === 'wrestle') { this.drop6('durjaya'); for (const [i, a] of [-1.25, -0.8, -0.38, 0.05, 0.46, 0.86, 1.3].entries()) this.body(`p${20 + i}` as Who, x + Math.sin(a) * 4.9, z - Math.cos(a) * 4.9, -a, 'cheer', ['yatri', 'malla', 'seth', 'child', 'yatri', 'guard', 'seth'][i]); this.bout = new Bout(this.r3, 2, this.lv(0.72, 0.9, 1.08)); this.events.push({ k: 'banner', a: 'b_wrest6', b: 'b_wrest6b' }); }
    if (k === 'lamps') { this.armed = true; p.weapon = 3; [p.x, p.z] = N.stand; p.face = Math.PI; this.shots = 12; this.hits = 0; this.pots = Array.from({ length: 6 }, (_, i) => ({ ...this.hang(i), gold: false })); this.events.push({ k: 'banner', a: 'b_lamps6', b: 'b_lamps6b' }); }
    if (k === 'sweets') { p.x = x - 0.6; p.z = z - 0.4; p.face = -1.7; this.looks = false; this.actT = -1.2; this.lull = this.r3.range(1.4, 2.4); this.events.push({ k: 'banner', a: 'b_sweet6', b: 'b_sweet6b' }); }
  }
  private playing(live: boolean, i: Input) {
    const s = this.sim, p = s.player, k = this.act6 as Eve; if (!live) return; this.actT += DT;
    if (k === 'wrestle') { const b = this.bout!, [x, z] = this.mat; this.grapple(i); if (b.st === 'done') { this.actors = this.actors.filter((a) => !/^p2\d$/.test(a.id)); const d = this.add('durjaya', x + b.him.x, z + b.him.z, b.him.face); d.look = p; if (Math.hypot(d.x - p.x, d.z - p.z) < 1.4) { d.x = p.x + (p.x > x ? -1.5 : 1.5); d.z = p.z; } if (b.won) { this.med++; this.doneEve('wrestle', 'b_wrest6w', 'b_wrest6c'); } else this.doneEve('wrestle', 'b_wrest6l', 'b_wrest6d'); } return; }
    if (k === 'lamps') {
      const [sx, sz] = N.stand; p.x = clamp(p.x, sx - 7, sx + 7); p.z = clamp(p.z, sz - 1.6, sz + 1.4); for (const q of this.pots) if (!q.gone) q.x = q.x0 + Math.sin(this.actT * q.w * 1.5 + q.ph) * q.amp * 0.7;
      s.arrows = s.arrows.filter((a) => { const q = a.team === 0 && this.pots.find((o) => o.gone <= 0 && Math.abs(o.z - a.z) < 0.55 && Math.abs(o.x - a.x) < 0.78); if (!q) return true; q.gone = 99; this.hits++; this.events.push({ k: 'potshot', x: q.x, z: q.z }); this.pop(q.x, q.z, 'one'); return false; }); this.shots = Math.max(0, Math.min(this.shots, s.ammo - 48)); if (this.hits >= this.pots.length) this.doneEve('lamps', 'b_lamps6w', 'b_lamps6c'); else if (this.shots <= 0 && !s.arrows.length) { if ((this.lampT += DT) > 0.8) { s.ammo = 60; this.doneEve('lamps', 'b_lamps6l', 'b_lamps6d'); } } else this.lampT = 0; return;
    }
    // the cook turns round; whoever moves then is seen
    const h = this.actor('halwai')!; if (this.actT > 0 && (this.lull -= DT) < 0) { this.looks = !this.looks; this.lull = this.looks ? this.r3.range(1, 1.7) : this.r3.range(1.5, 2.8) * this.lv(1.25, 1, 0.85); this.seen6 = 0; if (this.looks) this.sound('gasp', ...COOK); } h.act = this.looks ? 'guard' : 'stir'; h.face = turn(h.face, this.looks ? 1.5 : -2.4, 12 * DT); p.x = clamp(p.x, -16.4, -8.4); p.z = clamp(p.z, 26.4, 32.2);
    if (this.looks && Math.hypot(p.vx, p.vz) > 0.7 && !this.by(...EVE_AT.sweets, 1.5)) { if ((this.seen6 += DT) > this.lv(0.62, 0.42, 0.3)) { this.pop(p.x, p.z, 'hey6', false); this.sound('alert', ...COOK); p.x = EVE_AT.sweets[0] - 0.6; p.z = EVE_AT.sweets[1] - 0.4; p.vx = p.vz = 0; this.looks = false; this.lull = 1.6; } } if (this.by(...TRAY, 1.5)) this.near = { k: 'take6', do: () => { this.sound('pick'); this.pop(p.x, p.z, 'sweet6'); this.doneEve('sweets', 'b_sweet6w', 'b_sweet6c'); this.med += 2; } };
  }
  private lampT = 0; private seen6 = 0;
  /** Three men who are not guests, and three minutes. */
  private hunt() {
    const s = this.sim, p = s.player, r = this.r3, at: P2 = [0, 3]; this.stage = 3; this.act6 = ''; this.bout = null; this.pots = []; this.armed = true; s.sheath = true; this.actors = []; p.x = at[0]; p.z = at[1]; p.face = Math.PI; p.weapon = 0; this.sky(21); this.full = this.clock = HUNT * this.lv(1.4, 1, 0.85) + 15 * Math.min(4, this.tries.eve ?? 0); const v = this.add('vanya', at[0] - 1.5, at[1] - 1.2, 0.4); v.look = p; this.add('aruna', at[0] + 1.6, at[1] - 0.6, -0.4).look = p;
    this.falses = AREAS.map((A, k) => { const n = Math.floor(r.next() * A.spots.length), ids = A.spots.map(([x, z, f], j) => { const id = `p${40 + k * 5 + j}` as Who, q = { x, z }; resolve(q, 0.4); this.body(id, q.x, q.z, f, k === 2 && j === n ? 'idle' : A.act, A.bodies[j]); return id; }); return { tell: A.tell, at: A.at, dark: A.dark, st: 'hid' as const, who: ids[n], seen: [], path: [], sus: 0, t: 0 }; });
    this.say([{ by: 'vanya', k: 'v35', g: 'point' }, { by: 'vanya', k: 'v36' }], () => { this.events.push({ k: 'banner', a: 'b_hunt6', b: 'b_hunt6b' }); this.sound('wardrum'); v.look = undefined; const w = this.actor('aruna')!; w.look = undefined; });
  }
  private hunting(live: boolean) {
    const s = this.sim, p = s.player, on = this.falses.find((f) => f.st === 'known' || f.st === 'walk' || f.st === 'dark' || f.st === 'fight'), left = this.falses.filter((f) => f.st !== 'done'), next = on ? null : left.sort((a, b) => Math.hypot(a.at[0] - p.x, a.at[1] - p.z) - Math.hypot(b.at[0] - p.x, b.at[1] - p.z))[0]; this.guide(live && !on, next?.at ?? null); this.rich(live); if (!live) return;
    if (this.richT < 0) this.tickClock(() => { this.stage = 4; this.t = 0; this.events.push({ k: 'banner', a: 'b_huntend6' }); }); if (this.stage !== 3) return;
    for (const f of this.falses) {
      if (f.st === 'done') continue; const a = this.actor(f.who), k = this.falses.indexOf(f); f.t += DT;
      if (f.st === 'hid') { if (on) continue; for (let j = 0; j < 3; j++) { const id = `p${40 + k * 5 + j}` as Who, q = this.actor(id); if (!q || f.seen.includes(id) || !this.by(q.x, q.z, 2)) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (this.near && this.nearD < d) continue; this.nearD = d; this.near = { k: 'look6', do: () => { if (id === f.who) { f.st = 'known'; f.t = 0; this.pop(q.x, q.z, f.tell); this.sound('step_done'); this.events.push({ k: 'banner', a: 'b_found6', b: 'b_found6b' }); } else { f.seen.push(id); this.pop(q.x, q.z, 'guest6', false); this.sound('tock'); } } }; } continue; }
      if (f.st === 'fight') { if (!s.fighters.some((q) => q.tag === 'false' && q.st !== 'dead')) this.got(f); continue; } if (!a) continue; const d = Math.hypot(a.x - p.x, a.z - p.z);
      if (f.st === 'known' && f.t > 1.4) { f.st = 'walk'; f.path = route(a.x, a.z, ...f.dark); a.look = undefined; } if (f.st === 'walk') { if (!a.to) { const w = f.path.shift(); if (w) a.to = { x: w[0], z: w[1], v: 2.7 }; else { f.st = 'dark'; f.t = 0; a.act = 'idle'; a.face = Math.atan2(a.x - p.x, a.z - p.z); this.events.push({ k: 'banner', a: 'b_dark6' }); } } if (d > 24) { a.to = null; f.path = route(a.x, a.z, ...f.dark); a.act = 'idle'; } }
      if (f.st === 'walk' && f.t > 3.4) { f.sus = clamp(f.sus + (d < 3.1 ? 0.9 : -0.5) * DT * (d < 3.1 && this.dashing ? 2 : 1), 0, 1); if (f.sus > 0.45 && f.sus - 0.9 * DT <= 0.45) this.pop(a.x, a.z, 'tooclose6', false); if (f.sus >= 1) { this.drop6(f.who); const e = this.foe6('naqab', a.x, a.z, 'false', 0.9); e.face = Math.atan2(p.x - a.x, p.z - a.z); f.st = 'fight'; this.sound('alert', a.x, a.z); this.events.push({ k: 'banner', a: 'b_sawyou6' }); continue; } }
      if ((f.st === 'dark' || (f.st === 'walk' && f.t > 7 && Math.hypot(a.x - f.dark[0], a.z - f.dark[1]) < 5)) && d < 2) this.near = { k: 'takedown6', do: () => { this.events.push({ k: 'grab', x: a.x, z: a.z }); this.sound('grunt', a.x, a.z); a.to = null; a.act = 'lie'; p.face = Math.atan2(a.x - p.x, a.z - p.z); this.got(f); } };
    }
    if (left.length === 0) { this.stage = 4; this.t = 0; }
  }
  private nearD = 0; private dashing = false;
  private got(f: False6) { f.st = 'done'; this.caught++; const p = this.sim.player; this.pop(p.x, p.z, 'caught6'); this.sound('cleared'); if (this.caught === 1) this.richT = 0; if (this.caught >= 3) { this.stage = 4; this.t = 0; this.events.push({ k: 'banner', a: 'b_all6', b: 'b_all6b' }); } else this.events.push({ k: 'banner', a: this.caught === 1 ? 'b_one6' : 'b_two6' }); }
  /** A rich guest comes out of the crowd, says one thing, and is gone. */
  private rich(live: boolean) {
    if (this.richT < 0 || this.stage !== 3) return; const p = this.sim.player, was = this.richT; this.richT += DT; let a = this.actor('rich'); if (was < 1.5 && this.richT >= 1.5) { let q = { x: p.x, z: p.z }; for (const an of [Math.PI, 0, 1.57, -1.57, 2.4, -2.4]) { const o = { x: p.x + Math.sin(p.face + an) * 6.4, z: p.z + Math.cos(p.face + an) * 6.4 }; resolve(o, 0.6); const w = route(o.x, o.z, p.x, p.z); if (w.length === 1 && Math.hypot(o.x - p.x, o.z - p.z) > 3.6) { q = o; break; } } if (q.x === p.x && q.z === p.z) q = { x: p.x + 1.4, z: p.z }; a = this.add('rich', q.x, q.z, Math.atan2(p.x - q.x, p.z - q.z)); a.body = 'kaalguest'; }
    if (!a || this.stage !== 3) return; if (this.richT < 40) { const d = Math.hypot(a.x - p.x, a.z - p.z); if (d > 2.1 && this.richT < 9) a.to = { x: p.x, z: p.z, v: 3.4 }; else if (live) { a.to = null; a.act = 'idle'; a.vx = a.vz = 0; a.look = p; p.vx = p.vz = 0; this.richT = 40; this.say([{ by: 'rich', k: 'v37' }], () => { this.richT = 50; const b = this.actor('rich')!; b.look = undefined; const w = route(b.x, b.z, 0, -34).slice(0, 1)[0] ?? [b.x, b.z - 6]; b.to = { x: w[0], z: w[1], v: 2.2 }; }); } }
    else if (this.richT >= 50) { if (this.richT > 53) { this.drop6('rich'); this.richT = -1; } }
  }
  // ---------- 4: the lamps go out ----------
  /** `st`: the checkpoint in the lower two bits, the men caught before above them. */
  private wedding(st: number, again: boolean) {
    const s = this.sim, p = s.player, cp = clamp(st & 3, 0, 1), [fx, fz] = S.fire; this.caught = clamp(st >> 2, 0, 3); if (!this.pick) this.pick = 6; this.land('sabha'); this.sky(21.6); s.rise(fx - 4.4, fz + 5, 100, 2.6); s.tokens = this.lv(1, 2, 2); s.crowd = this.lv(3, 4, 4); this.stage = 0; for (const [id, x, z, f, act] of [['king', 0, -34.4, 0, 'sit'], ['maa', 5.6, -17, -1.9, 'idle'], ['aruna', 6.8, -15.8, -2, 'idle'], ['uttar', 5.8, -23.4, -1.6, 'idle'], ['krishna', -3.6, -25.6, 0.6, 'idle']] as [Who, number, number, number, string][]) this.add(id, x, z, f, act); this.body('p1', 0.2, -22.4, 0, 'pray', 'priest');
    for (const [i, [x, z, b]] of ([[-8.4, -18, 'vanik'], [-8.8, -21, 'mother'], [8.6, -20, 'yatri'], [8.4, -11.6, 'mother'], [-8.2, -12, 'child'], [-10, -23.4, 'trader'], [10, -25, 'mother']] as [number, number, string][]).entries()) this.body(`p${2 + i}` as Who, x, z, Math.atan2(fx - x, fz - z), i % 3 ? 'cheer' : 'pray', b);
    if (cp) { this.dark = 0.25; this.glow = [true, true, true, true]; this.scatter(); this.guard6(); this.enter(); return; }
    const go = () => { this.stage = 1; this.t = 0; this.dark = 1; this.sound('gasp'); this.scatter(); this.guard6(); this.armed = true; this.sent6 = 0; this.spawn6 = 0.6; this.events.push({ k: 'banner', a: 'b_dark6h', b: 'b_dark6i' }); this.sound('wardrum'); }; if (again) { go(); return; }
    this.glow = [true, true, true, true]; this.add('abhimanyu', -1.5, -18.2, 2.5); this.add('uttara', 1.5, -18.2, -2.5); this.add('bheem', -6.2, -16.4, 2.2); this.eye = { x: fx, z: fz }; this.say([{ by: 'maa', k: 'v41', g: 'sad' }, { by: 'king', k: 'v42', g: 'proud' }], () => { this.glow = [false, false, false, false]; this.dark = 1; this.sound('lampout'); this.sound('gasp'); this.eye = null; this.say([{ by: 'uttar', k: 'v43', g: 'fear' }, { by: 'bheem', k: 'v44', g: 'point' }], () => { this.drop6('abhimanyu'); this.drop6('bheem'); go(); }); });
  }
  /** Guests, the bride and the old run behind the king's seat. */
  private scatter() { this.add('uttara', 1.5, -18.2, 0); let i = 0; for (const a of this.actors) { if (a.id === 'krishna' || a.id === 'abhimanyu' || a.id === 'bheem') continue; const k = i++, x = -13 + (k % 9) * 3.2, z = S.corner[1] - (k > 8 ? 0.6 : 0) - (k % 2) * 0.7; a.look = undefined; a.act = 'walk'; a.to = { x: Math.abs(x) < 5 ? x + (x < 0 ? -5 : 5) : x, z, v: 5.4 }; } const c = this.actor('krishna')!; c.look = undefined; }
  /** Abhimanyu, Bheem, and the fire they all guard. */
  private guard6() { const [fx, fz] = S.fire; this.friend6('abhi', fx + 3.6, fz + 3, 'abhi'); const b = this.friend6('ballava', fx + 3.8, fz - 3.8, 'bheem'); b.ai!.def = { ...b.ai!.def, attacks: b.ai!.def.attacks.map((a) => ({ ...a, dmg: 22 })) }; const f = this.sim.spawn('agni', fx, fz, 0); f.tag = 'agni'; f.hp = f.max = Math.round(300 * this.lv(1.5, 1, 0.85) * (1 + 0.16 * (this.tries.hall ?? 0))); f.ai!.wait = true; this.fire = f; }
  /** How many masked men come: fewer for each one caught before. */ get men6() { return 12 - 2 * this.caught; }
  private count6(tag: string) { return this.sim.fighters.filter((f) => f.tag === tag && f.st !== 'dead').length; }
  private hall6(live: boolean) {
    const s = this.sim, p = s.player, f = this.fire, r = this.r3; if (f) { f.x = S.fire[0]; f.z = S.fire[1]; f.vx = f.vz = f.kx = f.kz = 0; f.st = 'move'; if (live && (f.down || f.hp <= 1)) { this.fail('b_fireout6'); return; } } for (const a of this.actors) if (!a.to && a.act === 'idle' && this.stage < 5 && this.stage > 0 && a.id !== 'krishna') { a.act = 'cower'; a.face = 0; } const want = this.stage ? 1 - 0.19 * this.glow.filter(Boolean).length : this.dark; this.dark += clamp(want - this.dark, -DT, DT * 3); if (!live) return;
    if (this.stage === 1) {
      const alive = this.count6('n1'), all = this.glow.every(Boolean), most = this.lv(2, 3, 4); if (this.sent6 < this.men6 && alive < most && (this.spawn6 -= DT) < 0) { this.spawn6 = 1.1; const L = [...S.holes].sort(() => r.next() - 0.5).filter(([x, z]) => Math.hypot(x - p.x, z - p.z) > 6), [x, z] = L[0], n = this.foe6('naqab', x, z, 'n1'); this.sent6++; if (this.sent6 % 3 === 0 && f) n.ai!.prey = f.id; }
      if (!this.torch6) { if (this.by(...S.fire, 2.2)) this.near = { k: 'torch6', do: () => { this.torch6 = true; this.sound('charge'); this.pop(p.x, p.z, 'torch6b'); } }; } else S.lamps.forEach(([x, z], k) => { if (!this.glow[k] && this.by(x, z, 1.9)) this.near = { k: 'light6', do: () => { this.glow[k] = true; this.events.push({ k: 'lamp', x, z }); this.sound('charge', x, z); this.pop(x, z, 'lit6'); const n = this.glow.filter(Boolean).length; if (n === 4) { this.sound('cleared'); this.torch6 = false; this.events.push({ k: 'banner', a: 'b_light6' }); } } }; });
      if (all && this.sent6 >= this.men6 && !alive) { this.stage = 2; this.t = 0; this.sound('drums4'); this.events.push({ k: 'smash', x: S.door[0], z: S.door[1] }); }
    } else if (this.stage === 2 && this.t > 1.3) { this.mark(1 + 4 * this.caught); this.enter(); } else if (this.stage === 3) this.giant6(live);
    else if (this.stage === 4 && this.t > 2.2) this.stolen();
  }
  private enter() { const s = this.sim, p = s.player, g = this.foe6('danav', 0, 0.6, 'giant', Math.max(0.7, 1 - 0.08 * (this.tries.hall ?? 0))); g.face = Math.PI; g.ai!.cool = 1.6; g.floor = Math.round((g.max * 2) / 3); this.giant = g; this.round = 0; this.stage = 3; this.t = 0; this.armed = true; p.hp = Math.min(100, p.hp + 50); this.torch6 = false; this.events.push({ k: 'banner', a: 'b_giant6', b: 'b_giant6b' }, { k: 'stomp', x: 0, z: 0 }); this.sound('slam4', 0, 0); this.sound('grunt', 0, 0); }
  /** He strikes stone with every miss. Three times his mace stays in the ground long enough. */
  private giant6(live: boolean) {
    const s = this.sim, p = s.player, g = this.giant!, r = this.r3; g.ai!.alert = true; if (!live) return; const D = (x: number, z: number) => Math.hypot(x - g.x, z - g.z);
    if (g.floor > 0 && g.hp <= g.floor + 0.5) { this.round++; g.floor = this.round >= 2 ? 0 : Math.round((g.max * (2 - this.round)) / 3); g.st = 'move'; g.t = 0; g.ai!.stuck = false; g.ai!.cool = 1; const k = S.pillars.map((q, i) => ({ i, d: this.broken.includes(i) ? 1e9 : D(...q) })).sort((a, b) => a.d - b.d)[0]; this.broken.push(k.i); const [x, z] = S.pillars[k.i]; this.events.push({ k: 'smash', x, z }, { k: 'stomp', x, z }, { k: 'banner', a: this.round === 1 ? 'b_giant1' : 'b_giant2' }); this.sound('smash', x, z); this.sound('slam4', x, z); this.roar(0.6); p.hp = Math.min(100, p.hp + 20); for (let i = 0; i < this.round; i++) { const [a, b] = r.pick(S.holes.filter(([u, v]) => Math.hypot(u - p.x, v - p.z) > 6)), n = this.foe6('naqab', a + i, b, 'n2', 0.8); if (i && this.fire) n.ai!.prey = this.fire.id; } }
    if (g.st === 'dead') { this.stage = 4; this.t = 0; s.slow = 0.9; for (const f of s.foes()) { f.ai!.leave = true; f.ai!.goal = [0, 8]; } this.roar(1); this.sound('cleared'); this.events.push({ k: 'banner', a: 'b_giantdown6' }); }
  }
  private stolen() { const s = this.sim, p = s.player, [fx, fz] = S.fire; this.stage = 5; s.calm(); s.fighters = s.fighters.filter((f) => f.team === 0); this.fire = null; this.giant = null; this.armed = false; p.vx = p.vz = 0; p.x = fx - 1; p.z = fz + 4.4; p.face = Math.PI; p.hp = 100; this.add('abhimanyu', fx + 1.4, fz + 3.6, -1.8).look = p; this.add('bheem', fx - 3.4, fz + 3.6, 1.6).look = p; const u = this.actor('uttara')!; u.to = null; u.act = 'idle'; u.x = fx + 2.4; u.z = fz + 2.6; u.look = p; const k = this.actor('king')!; k.to = null; k.act = 'idle'; k.x = fx + 0.2; k.z = fz + 6.6; k.look = p; this.events.push({ k: 'cut' }); this.say([{ by: 'abhimanyu', k: 'v45', g: 'laugh' }, { by: 'king', k: 'v46', g: 'fear' }, { by: 'bheem', k: 'v47', g: 'point' }], () => { this.sound('horn'); this.cut(() => this.start('roofs')); }); }
  // ---------- 5: the roofs ----------
  private roofs(cp: number, again: boolean) {
    const c = this.road('chhat'); this.sky(22.4); const r = (this.run = new Runner(c)); r.d = CHHAT_MARKS[cp]; this.thief6 = new Pacer(c, r.d + 15, 0); const a = this.add('p9', this.thief6.x, this.thief6.z, Math.PI, 'walk'); a.body = 'naqab'; this.full = this.clock = (((c.len - r.d) / 6.4) * this.lv(1.8, 1.42, 1.2) + 5 * Math.min(4, this.tries.roofs ?? 0)); this.stage = 1; this.count = again ? 0.8 : 1.6; this.events.push({ k: 'banner', a: 'b_roofs6', b: 'b_roofs6b' }); this.sound('wardrum');
  }
  private running6(i: Input) {
    const c = this.course!, r = this.run!, P = this.thief6!, a = this.actor('p9'); if (this.stage === 1) { r.step(still(i)); if (this.cutT < 0 && (this.count -= DT) <= 0) { this.count = 0; this.stage = 2; this.t = 0; } }
    else if (this.stage === 2) { r.step({ ...i, mz: Math.min(i.mz, -0.55) }); this.tickClock(() => { this.stage = 9; this.t = 0; this.events.push({ k: 'banner', a: 'b_gone6', b: 'b_again' }); this.sound('lost'); }); if (this.stage !== 2) return; const n = CHHAT_MARKS.filter((m) => r.d >= m).length - 1; if (n > this.cp) this.mark(n); if (r.d > c.len - 1.2) { this.stage = 3; this.t = 0; this.cling = 0; this.events.push({ k: 'roof', x: r.x, z: r.z - 1 }); this.sound('smash'); this.sound('ouch'); } }
    else if (this.stage === 9) { if (this.t > 2.6 || (this.t > 1 && (i.dodge || i.press))) { this.stage = 8; this.cut(() => this.retry()); } }
    if (this.stage < 3) { const gap = P.d - r.d; P.step(this.stage === 1 ? 5 : clamp(6.9 + (16 - gap) * 0.7, 4, 10.5), c.len + 1.2, 0); } else if (this.stage === 9) P.step(9, c.len + 1.2, 0); if (a) { if (this.stage >= 3 && this.stage < 9) this.drop6('p9'); else { a.x = P.x; a.z = P.z; a.vx = 0; a.vz = -P.v; a.face = P.face; a.act = P.v > 0.3 ? 'walk' : 'idle'; } } for (const e of r.events.splice(0)) this.events.push(e);
    if (this.cling >= 0) this.edge6();
  }
  /** The edge breaks. One of them could end it here, and does not. */
  private edge6() {
    const c = this.course!, r = this.run!; this.cling += DT; const up = this.stage >= 6; if (!up) { r.d = c.len + 1.9; r.u = 0; r.vd = r.vu = 0; r.y = -1.75; r.face = 0; r.st = 'drop'; } const at = (d: number) => place(c, d, 0.5);
    if (this.stage === 3 && this.cling > 1.5) { this.stage = 4; this.t = 0; const q = at(c.len - 9), m = this.add('masked', q.x, q.z, Math.PI); m.body = 'pita'; const e = at(c.len + 0.5); m.to = { x: e.x, z: e.z, v: 3 }; this.sound('gasp'); }
    if (this.stage === 4 && this.t > 3.4) { this.stage = 5; const m = this.actor('masked')!; m.to = null; m.vx = m.vz = 0; m.act = 'raise'; m.face = Math.PI; this.say([{ by: 'voice', k: 'v51' }], () => { this.stage = 6; this.t = 0; m.act = 'idle'; this.sound('grunt'); }); }
    if (this.stage === 6) { const k = clamp(this.t / 0.9, 0, 1); r.y = -1.75 * (1 - k); r.d = c.len + 1.9 - 1.7 * k; r.face = 0; r.st = k < 1 ? 'drop' : 'run'; if (k >= 1) { this.stage = 7; this.t = 0; const m = this.actor('masked')!, q = at(c.len - 26); r.y = 0; m.look = undefined; m.to = { x: q.x, z: q.z, v: 6.4 }; this.events.push({ k: 'drop', x: r.x + 0.6, z: r.z + 1 }); this.sound('bell'); this.pop(r.x, r.z + 1, 'fell6'); } }
    if (this.stage === 7) { r.face = turn(r.face, 0, 6 * DT); if (this.t > 2) { this.stage = 10; this.say([{ by: 'me', k: 'v52' }], () => this.cut(() => this.start('river'))); } }
  }
  // ---------- 6: the river gate ----------
  private river(cp: number, again: boolean) {
    const s = this.sim, p = s.player, [x, z] = G.mid; if (!this.pick) this.pick = 6; this.land('ghat'); this.sky(23.2); s.rise(cp || again ? x : 0, cp || again ? z + 6 : 19.6, 100, Math.PI); this.stage = 0; this.form6 = cp; const go = () => this.face6(cp); if (cp || again) { go(); return; }
    this.add('voice', x, z - 2, 0).body = 'kaalketu'; this.eye = { x, z: z + 3 }; this.say([{ by: 'voice', k: 'v61', g: 'proud' }], () => { this.eye = null; go(); });
  }
  private face6(cp: number) {
    const s = this.sim, [x, z] = G.mid, a = this.actor('voice'), n = this.tries.river ?? 0; this.drop6('voice'); const f = s.spawn('kaal', a?.x ?? x, a?.z ?? z - 3, 0); f.tag = 'kaal'; f.hp = f.max = Math.round(1500 * this.lv(0.72, 1, 1.18) * Math.max(0.68, 1 - 0.08 * n)); f.ai!.alert = true; f.ai!.cool = 1.4; s.tokens = 1; this.boss6 = f; this.armed = true; this.stage = 1; this.t = 0; f.hp = Math.round((f.max * (3 - cp)) / 3); this.change(cp, true); this.events.push({ k: 'banner', a: cp === 0 ? 'b_kaal6' : cp === 1 ? 'b_learnt6' : 'b_angry6', b: cp === 0 ? 'b_kaal6b' : cp === 1 ? 'b_learnt6b' : 'b_angry6b' }); this.sound('drums4');
  }
  private change(k: number, fresh = false) {
    const s = this.sim, f = this.boss6!, p = s.player, q = KAAL[k]; this.form6 = k; f.ai!.def = { ...f.ai!.def, ...q, hp: f.max } as Foe; f.floor = k === 2 ? 1 : Math.round((f.max * (2 - k)) / 3); f.poise = f.poiseMax = [60, 85, 70][k]; f.bal = f.balMax = [120, 150, 135][k]; f.broke = 0; s.ward = null; this.knows = -1; this.streak = 0;
    if (k === 1) { const most = this.used.indexOf(Math.max(...this.used)); this.knows = this.used[most] > 0 ? most : fresh ? 0 : p.weapon; s.ward = (o) => o === this.boss6 && this.sim.player.weapon === this.knows; }
    if (k === 2) { const [x, z] = G.mid; for (const [i, a] of [-1.9, 1.9, Math.PI].entries()) this.foe6('naqab', x + Math.sin(a) * 11, z + Math.cos(a) * 9, 'men', i ? 0.85 : 1); s.tokens = this.lv(2, 2, 3); s.crowd = 3; this.friend6('guard', -3.4, z + 11.4, 'durjaya'); this.friend6('vanyaa', 4, z + 11.6, 'vanya'); }
  }
  private ghat7(live: boolean, from: number) {
    const s = this.sim, p = s.player, f = this.boss6, [cx, cz] = G.mid, keep = (o: { x: number; z: number }) => { const dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz); if (d > G.R) { o.x = cx + (dx * G.R) / d; o.z = cz + (dz * G.R) / d; } }; if (f && this.stage > 0) { keep(p); for (const o of s.fighters) if (o !== p) keep(o); } if (!f || !live) { this.tail6(); return; } f.ai!.alert = true;
    for (const e of s.events.slice(from) as Ev[]) if (e.k === 'hit' && e.f === f.id && e.by === p.id) { const w = p.weapon; this.used = this.used.map((n, i) => (i === w ? n + 1 : n * 0.86)); if (this.form6 === 1 && w !== this.knows && p.atk?.id !== 'kick') { this.streak = this.last6 === w ? this.streak + 1 : 1; if (this.streak >= LEARNS) { this.knows = w; this.streak = 0; this.events.push({ k: 'banner', a: 'b_knows6', b: 'b_knows6b' }); this.sound('gasp'); } } this.last6 = w; }
    if (this.stage === 2) { f.ai!.cool = Math.max(f.ai!.cool, 0.3); f.safe = 0.1; if (f.st !== 'dodge') { f.vx *= 0.8; f.vz *= 0.8; } if (this.t > 1.7) { this.stage = 1; f.safe = 0; f.ai!.wait = false; } return; }
    if (this.stage === 1) {
      if (f.hp <= f.floor + 0.5) { if (this.form6 < 2) { f.st = 'move'; f.atk = null; s.hop(f, Math.atan2(f.x - p.x, f.z - p.z)); this.change(this.form6 + 1); f.ai!.wait = true; this.stage = 2; this.t = 0; p.hp = Math.min(100, p.hp + 55); this.mark(this.form6); this.sound(this.form6 === 1 ? 'weapon' : 'horn', f.x, f.z); this.events.push({ k: 'banner', a: this.form6 === 1 ? 'b_learnt6' : 'b_angry6', b: this.form6 === 1 ? 'b_learnt6b' : 'b_angry6b' }); } else this.beaten6(); return; }
      if ((this.hop6 -= DT) < 0 && f.st === 'move' && (p.st === 'wind' || p.st === 'strike') && Math.hypot(f.x - p.x, f.z - p.z) < 3) { this.hop6 = 1.9; if (this.r3.next() < [0.1, 0.25, 0.4][this.form6]) s.hop(f, Math.atan2(f.x - p.x, f.z - p.z) + this.r3.range(-0.8, 0.8)); }
    }
  }
  private last6 = -1;
  /** His mask breaks, and you know the face. */
  private beaten6() {
    const s = this.sim, p = s.player, f = this.boss6!, [x, z] = G.mid; this.stage = 4; this.t = 0; s.slow = 0.9; this.events.push({ k: 'smash', x: f.x, z: f.z }, { k: 'banner', a: 'b_mask6' }); this.sound('break', f.x, f.z); this.sound('cleared'); p.hp = 100; f.st = 'stagger'; f.t = 0; f.dur = 99; f.ai!.wait = true; f.safe = 99; for (const o of s.foes()) if (o !== f) { o.ai!.leave = true; o.ai!.goal = [o.x < 0 ? -30 : 30, z - 6]; }
    this.after6 = () => { this.events.push({ k: 'cut' }); s.calm(); s.fighters = s.fighters.filter((q) => q.team === 0); this.boss6 = null; this.armed = false; s.ward = null; p.x = x; p.z = z + 1; p.vx = p.vz = 0; p.face = Math.PI; this.add('durjaya', x - 2.6, z + 2.6, Math.PI).look = p; this.add('vanya', x + 2.8, z + 2.8, Math.PI).look = p; const k = this.add('kaalketu', x + 0.6, z - 3.4, 0); k.body = 'kaalface'; k.look = p; this.bare6 = true; this.stage = 5; this.say([{ by: 'kaalketu', k: 'v62', g: 'angry' }], () => { this.stage = 6; this.t = 0; this.pop(k.x, k.z, 'list6'); this.sound('pick'); k.look = undefined; const [bx, bz] = G.boat; k.to = { x: bx - 1, z: bz + 2.4, v: 5 }; }); };
  }
  /** The scene after the fight. */
  private tail6() {
    if (this.stage === 6) { const k = this.actor('kaalketu')!, [bx, bz] = G.boat; if ((!k.to && this.t > 0.6) || this.t > 4.5) { k.to = null; k.act = 'idle'; k.vx = k.vz = 0; k.x = bx; k.z = bz; k.face = 0; this.stage = 7; this.eye = { x: bx, z: bz + 4 }; this.say([{ by: 'kaalketu', k: 'v63', g: 'point' }], () => { this.stage = 8; this.t = 0; this.eye = null; this.sound('splash', bx, bz); }); } }
    else if (this.stage === 8) { this.sail = this.t; const k = this.actor('kaalketu')!; k.z = G.boat[1] - this.t * this.t * 0.55; if (this.t > 3.2) { this.stage = 9; this.cut(() => this.start('sun')); } }
  }
  // ---------- 7: the third sun ----------
  private morning6() {
    const s = this.sim, p = s.player; this.land('sabha'); this.sky(7.2); s.rise(-6, 12, 100, 0.8); s.pace = 1; this.stage = 1; this.add('maa', 1.6, 7.6, -0.9).look = p; this.add('aruna', 3.2, 8.2, -1.1).look = p; this.add('durjaya', -9, 5.6, 0.8); this.add('vanya', -10.4, 7, 0.9); this.body('p1', -2.6, 1.4, 0.4, 'sweep', 'mother'); this.body('p2', 14, 20.4, -1.2, 'guard', 'guard'); this.body('p3', -13, 24, 1.4, 'guard', 'guard'); this.body('p4', 9.4, 1.4, 0.2, 'pray', 'priest'); this.events.push({ k: 'banner', a: 'b_sun6', b: 'b_sun6b' });
  }
  private sun6(live: boolean) {
    const p = this.sim.player, m = this.actor('maa')!, a = this.actor('aruna')!; if (this.stage === 1) { this.guide(live, [m.x, m.z]); if (live && this.by(m.x, m.z, 2.7)) this.near = { k: 'show6', do: () => { p.vx = p.vz = 0; this.stage = 2; this.sound('bell'); this.say([{ by: 'maa', k: 'v71', g: 'sad' }, { by: 'me', k: 'v72' }, { by: 'maa', k: 'v73', g: 'sad' }, { by: 'aruna', k: 'v74', g: 'laugh' }], () => { this.stage = 3; this.t = 0; if (this.spared !== false) { const u = this.add('ugrajit', m.x - 8, m.z + 7.4, 2.4); u.to = { x: m.x - 2, z: m.z + 2, v: 3.4 }; } else { const v = this.actor('vanya')!; v.look = undefined; v.to = { x: m.x - 2, z: m.z + 1.6, v: 4.4 }; } }); } }; }
    else if (this.stage === 3) { const who = this.spared !== false ? 'ugrajit' : 'vanya', u = this.actor(who)!; if ((!u.to || this.t > 5) && live) { u.to = null; u.act = 'idle'; u.vx = u.vz = 0; u.look = p; this.stage = 4; p.face = Math.atan2(u.x - p.x, u.z - p.z); this.say([{ by: who, k: this.spared !== false ? 'v75u' : 'v75v', g: 'point' }, { by: 'me', k: 'v76', g: 'sad' }], () => { this.stage = 5; this.t = 0; const k = this.add('krishna', 0, 32, Math.PI); k.look = p; this.sound('flute'); this.events.push({ k: 'banner', a: 'b_krishna6' }); }); } }
    else if (this.stage === 5) { const k = this.actor('krishna')!; this.guide(live, [k.x, k.z]); const d = Math.hypot(a.x - p.x, a.z - p.z); if (d > 2.4) a.to = { x: p.x - Math.sin(p.face) * 1.2 + 0.8, z: p.z - Math.cos(p.face) * 1.2, v: Math.min(6, 2.6 + d) }; if (live && this.by(k.x, k.z, 2.7)) this.near = { k: 'greet6', do: () => { p.vx = p.vz = 0; this.stage = 6; a.to = null; a.act = 'idle'; a.vx = a.vz = 0; a.look = k; this.say([{ by: 'krishna', k: 'v77' }, { by: 'aruna', k: 'v78', g: 'laugh' }, { by: 'krishna', k: 'v79', g: 'laugh' }], () => { this.stage = 7; this.t = 0; this.sound('conch5'); this.roar(0.8); }); } }; }
    else if (this.stage === 7 && this.t > 2.2) { this.stage = 10; this.cut(() => { this.part = 'over'; this.events.push({ k: 'over' }, { k: 'save' }); }); }
  }
  // ---------- tick ----------
  protected inVillage(i: Input, talking: boolean) {
    if (!chapter6(this.part)) { super.inVillage(i, talking); return; } const s = this.sim, p = s.player, raw = i, from = s.events.length, part = this.part, live = !talking && this.cutT < 0 && this.failT < 0 && s.mode !== 'lost' && !this.wait; this.cheer = Math.max(0.1, this.cheer - 0.28 * DT); this.near = null; if (this.failT >= 0) i = still(i); this.dashing = !!i.run;
    const bow = part === 'eve' && this.act6 === 'lamps', fists = !this.armed || (part === 'yard' && this.stage > 5) || (part === 'river' && this.stage > 3) || (part === 'hall' && this.stage > 4); if (fists) i = { ...i, attack: false, press: false, block: false, kick: false }; if (part === 'eve' && this.act6 === 'wrestle') i = raw; if (part === 'eve' && this.stage === 3 && !s.fighters.some((f) => f.team === 1 && f.st !== 'dead')) i = { ...i, attack: false, press: false, block: false, kick: false }; const arms = this.arms; i = { ...i, sheath: false, weapon: !bow && arms.includes(i.weapon) ? i.weapon : -1 };
    s.sheath = !this.armed || (part === 'eve' && !bow && !s.fighters.some((f) => f.team === 1 && f.st !== 'dead')); if (s.ammo < 40 && !bow) s.ammo = 60; const wr = this.bout;
    if (part === 'eve') { if (this.stage === 3) this.hunting(live); else if (this.stage === 4) { if (this.t > 2.4 && live) { this.stage = 5; const n = this.caught; this.cut(() => this.start('hall', 4 * n)); } } else this.eveLive(live, i); this.town?.step(p, true, null); } else if (part === 'hall') this.hall6(live); else if (part === 'sun') this.sun6(live);
    if (this.part !== part || this.stage === -1) return; if (wr && this.bout) { s.events.length = from; s.env.step(DT); } else s.step(i); s.loot = [];
    if (part === 'yard') { this.yard6(live, from); this.bout6(live, from); if (this.stage === 45 && this.t > 1.4 && live && this.after6) { const f = this.after6; this.after6 = null; f(); } if (this.stage === 6 && this.t > 1.8) this.wonYard(); } else if (part === 'river') { this.ghat7(live, from); if (this.stage === 4 && this.t > 1.9 && this.after6) { const f = this.after6; this.after6 = null; f(); } }
    if (s.mode === 'lost') { this.lostT += DT; if (this.lostT > 2.4 || (this.lostT > 0.7 && (raw.press || raw.go || raw.dodge))) this.cut(() => this.retry()); return; } if (this.failT >= 0) { this.failT += DT; if (this.failT > 2.8 || (this.failT > 1 && (raw.dodge || raw.press))) this.cut(() => this.retry()); }
  }
  private wonYard() { const s = this.sim, p = s.player, [x, z] = S.ring; this.stage = 7; s.hold = false; s.calm(); this.duel = null; s.lock = 0; this.armed = false; p.x = x - 1.6; p.z = z; p.face = 1.57; this.add('abhimanyu', x + 0.8, z, -1.57).look = p; this.say([{ by: 'abhimanyu', k: 'v25', g: 'proud' }, { by: 'me', k: 'v26' }, { by: 'abhimanyu', k: 'v27', g: 'laugh' }], () => this.cut(() => this.start('eve'))); }
  protected onRoad(i: Input) { if (this.part === 'groom' && this.derby) { this.racing6(i); return; } if (this.part === 'roofs' && this.run) { this.running6(i); return; } super.onRoad(i); }
  heal() { return chapter6(this.part) && !this.fights ? false : super.heal(); }
  timer() { if (!chapter6(this.part)) return super.timer(); if (this.talk || this.cutT >= 0 || this.failT >= 0) return null; if (this.bout) return this.matchClock(); return this.part === 'eve' && this.stage === 3 ? { left: this.clock, full: this.full, k: 't_eve6' as Key } : this.part === 'roofs' && this.stage === 2 ? { left: this.clock, full: this.full, k: 't_roof6' as Key } : null; }
  get fights() { return chapter6(this.part) ? this.armed && (this.part === 'hall' || this.part === 'river' || (this.part === 'eve' && this.falses.some((f) => f.st === 'fight'))) : super.fights; }
  /** Height of the roof under someone, for drawing people in the air. */ footing(d: number) { return this.course ? footing(this.course, d) : 0; }
  // ---------- what the player sees ----------
  goal(): Goal | null {
    if (this.part === 'create' || this.part === 'over' || !chapter6(this.part)) return super.goal(); if (this.talk || this.cutT >= 0 || this.wait || this.failT >= 0 || this.sim.mode === 'lost') return null; const g = (q: Key, r: Key, at: P2[] = [], w?: Key, n = 0, of = 0): Goal => ({ g: q, r, at, n, of, w }), way = this.way.length > 0, K = this.stage;
    switch (this.part) {
      case 'groom': return K === 2 ? g('g_race6', this.derby!.d < 220 ? 'r_race6' : this.derby!.d < GROOM_LEN / 2 ? 'r_race6b' : 'r_race6c') : null;
      case 'yard': return K >= 1 && K <= 4 ? g('g_learn6', (['r_lock6', 'r_kick6', 'r_chain6', 'r_answer6'] as Key[])[K - 1], [], undefined, K - 1, 4) : K === 5 ? g('g_match6', 'r_match6') : null;
      case 'eve': { if (this.bout) return this.boutGoal('g_wrestle6'); if (this.act6) return g(`g_${this.act6}6` as Key, this.act6 === 'sweets' && this.looks ? 'r_still6' : (`r_${this.act6}6` as Key), this.act6 === 'sweets' ? [TRAY] : []); if (K === 1) { const L = EVE.filter((k) => !this.eve[k]); return { ...g('g_eve6', way ? 'r_way' : 'r_eve6', L.map((k) => EVE_AT[k]), undefined, 4 - L.length, 4), names: L.map((k) => `w_${k}6` as Key) }; }
        if (K === 3) { const on = this.falses.find((f) => f.st !== 'hid' && f.st !== 'done'), a = on && this.actor(on.who); if (on?.st === 'fight') return g('g_hunt6', 'r_fightoff6', [], undefined, this.caught, 3); if (on && a) return g('g_hunt6', on.st === 'dark' ? 'r_take6' : 'r_follow6', [[a.x, a.z]], 'w_him6', this.caught, 3); const L = this.falses.filter((f) => f.st === 'hid'); return { ...g('g_hunt6', way ? 'r_way' : 'r_hunt6', L.map((f) => f.at), undefined, this.caught, 3), names: L.map((f) => (`w_${f.tell}` as Key)) }; } return null; }
      case 'hall': { if (K === 1) { const n = this.glow.filter(Boolean).length; return n === 4 ? g('g_men6', 'r_men6') : this.torch6 ? { ...g('g_lamps6h', 'r_light6', S.lamps.filter((_, i) => !this.glow[i]), 'w_lamp6', n, 4) } : g('g_lamps6h', 'r_torch6', [S.fire], 'w_fire6', n, 4); } return K === 3 ? g('g_giant6', this.giant?.ai?.stuck ? 'r_back6' : 'r_giant6', [], undefined, this.round, 3) : null; }
      case 'roofs': return K === 2 ? g('g_roofs6', 'r_roofs6') : null;
      case 'river': return K === 1 || K === 2 ? g('g_kaal6', this.form6 === 0 ? 'r_kaal1' : this.form6 === 1 ? 'r_kaal2' : 'r_kaal3') : null;
      case 'sun': { const m = this.actor('maa'), k = this.actor('krishna'); return K === 1 && m ? g('g_sun6', way ? 'r_way' : 'r_sun6', [[m.x, m.z]], 'maa') : K === 5 && k ? g('g_krishna6', way ? 'r_way' : 'r_krishna6', [[k.x, k.z]], 'krishna') : null; }
    }
    return null;
  }
}

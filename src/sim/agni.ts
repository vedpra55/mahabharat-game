import type { Key } from '../text';
import { HOLD } from '../text';
import { Cart, MARKS, Pacer, RACE_LEN, Runner, makeCourse, place, type Course, type RoadEv, type RoadId } from './road';
import { fresh, gain, readLook, type Look, type Piece } from './look';
import { DT, Sim, type Ev, type Input } from './sim';
import { resolve } from './nav';
import { clamp, turn, wrap } from './rng';
import { HOUSE, WELL } from './world';
import { Crowd } from './crowd';
import type { Gesture } from './scene';
/** Chapter 1, "Fire": six parts played one after another. Pure rules, no drawing. Every part can be started again on its own. */
export const PARTS = ['race', 'fight', 'rescue', 'square', 'chase', 'cart', 'end'] as const; /** Chapter 2, "The Search", is played by khoj.ts. */ export const PARTS2 = ['tracks', 'hunter', 'camp', 'cages', 'ride', 'hill'] as const; /** Chapter 3, "Viratnagar", is played by virat.ts. */ export const PARTS3 = ['thief', 'work', 'shop', 'stable', 'derby', 'tusker'] as const; /** Chapter 4, "Rangabhumi", is played by ranga.ts. */ export const PARTS4 = ['arena', 'archery', 'wrestle', 'swords', 'final', 'rath'] as const; export const ALL = [...PARTS, ...PARTS2, ...PARTS3, ...PARTS4] as const; export type Part = (typeof ALL)[number];
export type Named = 'me' | 'aruna' | 'maa' | 'durjaya' | 'ugrajit' | 'guru' | 'smith' | 'healer' | 'cowherd' | 'child' | 'old' | 'vanya' | 'father' | 'chief' | 'gatekeeper' | 'banik' | 'granthik' | 'ballav' | 'dhanu' | 'king' | 'judge' | 'stranger' | 'jimuta';
/** p1, p2 and so on are people without a name. */ export type Who = Named | `p${number}`;
export interface Actor { /** which model, for people without a name */ body?: string; id: Who; x: number; z: number; face: number; act: string; vx: number; vz: number; gest: Gesture; on: boolean; to: { x: number; z: number; v: number } | null; look?: { x: number; z: number } }
export interface Horse { x: number; z: number; face: number; v: number; col: 'black' | 'brown' | 'white' | 'grey' | 'red'; rider: string; kid: boolean; rear: number; on: boolean }
/** One person to save: in a burning house, under a broken cart, or lying on the road. `heavy` is how many more pushes the cart needs. */
export interface House { who: 'healer' | 'smith' | 'cowherd' | 'child' | 'old'; kind: 'house' | 'cart' | 'road'; x: number; z: number; door: number; /** fire blocks the doorway */ fire: boolean; heavy: number; st: 'in' | 'held' | 'safe'; px: number; pz: number; roof: number }
export interface Line { by: Named; k: Key; g?: Gesture }
export interface Goal { g: Key; r: Key; /** a word over the mark: gate, tent */ w?: Key; /** a word for each mark, when there are several */ names?: Key[]; n: number; of: number; at: [number, number][]; chips?: boolean[] }
export type ChEv = { k: 'banner'; a: Key; b?: Key } | { k: 'cut' } | { k: 'line'; by: Named } | { k: 'wardrobe' } | { k: 'save' } | { k: 'over' } | { k: 'pop'; x: number; z: number; t: Key; good: boolean } | { k: 'gift'; t: Key } | { k: 'tick'; left: number } | { k: 'drop'; x: number; z: number } | { k: 'found'; p: Piece } | { k: 'sound'; s: string; x: number; z: number } | { k: 'door'; x: number; z: number; broke: boolean } | { k: 'shop' } | { k: 'smash' | 'stomp' | 'potfall' | 'trumpet' | 'kick' | 'thrown' | 'potshot' | 'grab'; x: number; z: number } | { k: 'point'; x: number; z: number; me: boolean } | { k: 'pour' | 'roof' | 'gallop' | 'sign' | 'lamp' | 'free' | 'bell'; x: number; z: number } | RoadEv;
export interface SaveData { v: 2; part: Part; stage: number; look: Look; coins: number; med: number; iron: boolean; found: Piece[]; gifts: boolean; saddle?: boolean; sword?: boolean }
const HOUSE_AT: [House['who'], House['kind'], number, number, boolean][] = [['healer', 'house', -31.5, -16, false], ['cowherd', 'house', 31.5, -35.6, false], ['smith', 'house', 14.5, -41.4, true], ['child', 'cart', 3, -16.6, false], ['old', 'road', -24.5, 1.4, false]];
/** Seconds to bring all five to the well, how hard the cart is, and the chapter's burning piles. */
export const CLOCK = 120, HEAVY = 5; export const PILES: { x: number; z: number; r: number; m: 'hay' | 'cart' }[] = [{ x: -33.4, z: -6.6, r: 1.2, m: 'hay' }, { x: -16.4, z: -1.6, r: 1.2, m: 'hay' }, { x: 9.4, z: -19.2, r: 1.2, m: 'hay' }, { x: -9.9, z: -34.2, r: 1.2, m: 'hay' }, { x: 21.6, z: -36.6, r: 1.2, m: 'hay' }, { x: 7.6, z: -12.8, r: 1.2, m: 'hay' }, { x: 24.5, z: -26.5, r: 1.2, m: 'hay' }];
/** Grass that burns beside the paths: only to look at. */
const GRASSFIRE: [number, number, number][] = [[-22.6, -9.6, 1.2], [-14.2, -6.9, 1], [-25.4, -9, 1.1], [-16.2, -17.4, 1.3], [-7.6, -6.4, 1], [-5.4, -20, 1.2], [5.6, -14.4, 1.2], [6.8, -20.4, 1.3], [-6.2, -30, 1.4], [5.2, -29, 1.2], [9.6, -33.4, 1.3], [18.6, -36.2, 1.2], [20.4, -40.2, 1.4], [26.4, -33.8, 1.2], [36.4, -31.4, 1.2], [-27.2, -12.6, 1.3], [-36.2, -14.4, 1.4], [-20.8, 0.4, 1], [-27.4, 2.6, 1.1], [-12.6, -26.2, 1.4], [-24.6, -25.2, 1.3], [12.4, -31.8, 1.4]];
const HOME: [number, number] = [-18.5, -12.6];
/** Clothes hidden in the village for people who look around. */
export const HIDDEN: { p: Piece; x: number; z: number }[] = [{ p: 'wraps', x: -45, z: -10.5 }, { p: 'band', x: 28, z: -3 }];
export const BEDS: [number, number][] = [[-14.2, -14.4], [-12.4, -12.6], [-9.4, -13.2], [-8, -14.6], [-13.2, -20.2]]; export const LATHI: [number, number] = [-29.5, -3.5]; const SQUARE: [number, number] = [2, -2];
export class Agni {
  /** which chapter is on */ chapter = 1; sim: Sim; part: Part | 'create' | 'over' = 'create'; stage = 0; course: Course | null = null; run: Runner | null = null; cart: Cart | null = null; pace: Pacer | null = null; actors: Actor[] = []; horses: Horse[] = []; houses: House[] = []; events: ChEv[] = []; talk: { lines: Line[]; i: number; t: number; then: () => void } | null = null; cutT = -1; protected next: (() => void) | null = null;
  look: Look = fresh(); coins = 0; med = 0; iron = false; gifts = false; found: Piece[] = []; armed = false; carry: Who | '' = ''; pot = false; bridge = 1; t = 0; time = 0; quiet = 0; chips = [false, false, false]; near: { k: Key; do: () => void; n?: number; of?: number } | null = null; lostT = 0; won = false; wait: '' | 'wardrobe' | 'shop' = ''; saddle = false; sword = false; tries: Partial<Record<Part, number>> = {}; easy = false; /** where the camera looks in a scene, if not at the hero */ eye: { x: number; z: number } | null = null; protected burnT = 0; /** seconds left in the burning village */ clock = 0; full = CLOCK; crowd: Crowd | null = null; /** falling roof beams in the last house */ drops: { x: number; z: number; t: number }[] = []; protected dropT = 0; protected torchT = 0; protected ran = 0; /** how far the fire on the hero's own home has grown */ homeFire = 0; flames: [number, number, number, number][] = [];
  constructor(seed = 1, d?: any) { this.sim = new Sim(seed); this.sim.fighters.length = 1; this.sim.env.auto = false; this.sim.env.dayLength = 0; this.sim.gear.tier = [1, 1, 1, 1, 1]; if (d) this.read(d); this.stand(); }
  protected read(d: any) { this.look = readLook(d.look); const n = (x: any, a: number, b: number) => (Number.isFinite(x) ? clamp(Math.round(x), a, b) : a); this.coins = n(d.coins, 0, 99999); this.med = n(d.med, 0, 99); this.iron = d.iron === true; this.gifts = d.gifts === true; this.saddle = d.saddle === true; this.sword = d.sword === true; if (Array.isArray(d.found)) this.found = HIDDEN.map((h) => h.p).filter((p) => d.found.includes(p)); }
  data(): SaveData { return { v: 2, part: this.part === 'create' ? 'race' : this.part === 'over' ? (this.chapter === 4 ? 'rath' : this.chapter === 3 ? 'tusker' : this.chapter === 2 ? 'hill' : 'end') : this.part, stage: this.part === 'cart' && this.cart ? this.cart.mark : this.part === 'square' ? this.stage : 0, look: structuredClone(this.look), coins: this.coins, med: this.med, iron: this.iron, gifts: this.gifts, found: [...this.found], saddle: this.saddle, sword: this.sword }; }
  // ---------- helpers ----------
  actor(id: Who) { return this.actors.find((a) => a.id === id); }
  protected add(id: Who, x: number, z: number, face = 0, act = 'idle') { const a: Actor = { id, x, z, face, act, vx: 0, vz: 0, gest: '', on: true, to: null }; this.actors = this.actors.filter((q) => q.id !== id); this.actors.push(a); return a; }
  protected horse(col: Horse['col'], x: number, z: number, face: number, rider: string, kid = false) { const h: Horse = { x, z, face, v: 0, col, rider, kid, rear: 0, on: true }; this.horses.push(h); return h; }
  /** Where the hero stands on the map, on foot, on the road or on the cart. */
  get me() { return this.cart && this.part === 'cart' ? { x: this.cart.x, z: this.cart.z, face: this.cart.face } : this.run ? { x: this.run.x, z: this.run.z, face: this.run.face } : this.sim.player; }
  protected say(lines: Line[], then: () => void = () => {}) { this.talk = { lines, i: 0, t: 0, then }; this.sim.hold = true; this.speak(); }
  protected speak() { const l = this.talk!.lines[this.talk!.i]; for (const a of this.actors) a.gest = ''; const a = this.actor(l.by); if (a) a.gest = l.g ?? ''; this.events.push({ k: 'line', by: l.by }); }
  advance() { const k = this.talk; if (!k) return; k.t = 0; if (++k.i < k.lines.length) { this.speak(); return; } this.talk = null; for (const a of this.actors) a.gest = ''; this.sim.hold = false; k.then(); }
  /** Goes to black, changes the place, comes back. */
  cut(f: () => void) { if (this.next) return; this.cutT = 0; this.next = f; }
  protected pop(x: number, z: number, t: Key, good = true) { this.events.push({ k: 'pop', x, z, t, good }); }
  protected sound(s: string, x = this.me.x, z = this.me.z) { this.events.push({ k: 'sound', s, x, z }); }
  protected clear() { this.sim.calm(); this.sim.fighters.length = 1; this.sim.loot = []; this.sim.fruit = []; this.sim.hold = false; this.sim.cover = false; this.sim.pace = 1; this.sim.sheath = false; this.actors = []; this.horses = []; this.talk = null; this.near = null; this.course = null; this.run = null; this.cart = null; this.pace = null; this.carry = ''; this.pot = false; this.eye = null; this.flames = []; this.t = 0; this.stage = 0; this.lostT = 0; this.wait = ''; this.bridge = 1; this.quiet = 0; this.crowd = null; this.drops = []; this.clock = 0; this.homeFire = 0; this.ran = 0; }
  protected road(id: RoadId) { this.course = makeCourse(id); this.sim.mode = 'life'; return this.course; }
  protected sky(h: number, w: 'clear' | 'cloudy' | 'mist' | 'rain' = 'clear') { this.sim.env.hour = h; this.sim.env.set(w, true); }
  protected stand() { this.clear(); this.part = 'create'; const c = this.road('race'); this.run = new Runner(c); this.sky(15.9); this.cows(); }
  cowsAt: { x: number; z: number; face: number; id: number; v?: number }[] = [];
  protected cows() { const c = this.course!; this.cowsAt = [[-9, 6], [-5, -5.5], [2, 6.5], [9, -7], [14, 7.4], [-13, -3], [20, -8.2], [-18, 4], [26, 8]].map(([d, u], i) => ({ ...place(c, d, u), face: i * 1.9, id: i })); }
  // ---------- starting each part ----------
  start(p: Part, stage = 0) {
    this.clear(); this.part = p; this.stage = stage; this.cowsAt = []; this.armed = ALL.indexOf(p) > 1; this.sim.hurt = this.easy ? 0.4 : 0.7; this.sim.gear.tier[4] = this.iron ? 3 : 1; this.sim.player.weapon = 4; this.events.push({ k: 'cut' }, { k: 'save' });
    switch (p) {
      case 'race': { const c = this.road('race'); this.sky(16.9); this.cows(); this.run = new Runner(c); this.run.d = 4; this.run.u = 1.3; this.pace = new Pacer(c, 4.4, -1.4); const a = this.add('aruna', this.pace.x, this.pace.z, 1.2); a.look = this.run; this.run.face = -1.2; this.say([{ by: 'aruna', k: 'race1', g: 'point' }, { by: 'aruna', k: 'race2', g: 'laugh' }], () => { this.stage = 1; this.t = 0; this.events.push({ k: 'banner', a: 'go' }); this.sound('conch'); }); break; }
      case 'fight': { this.village(18.1); this.sim.rise(-37, -2.5, 100, -1.4); this.armed = false; this.sim.sheath = true; this.add('aruna', -39, -1.6, 1.57); this.add('maa', -13.4, -18.4, -1.2, 'cower'); for (const [x, z, t] of [[-20.5, -4.6, 'r1'], [-15.5, -7.5, 'r2']] as const) { const f = this.sim.spawn('bandit', x, z, -1.57); f.tag = t; f.ai!.goal = [x, z]; f.ai!.still = true; f.hp = f.max = t === 'r1' ? 72 : 90; } this.sim.cover = true; this.say([{ by: 'me', k: 'fight1' }]); this.chips = [false, false, false]; break; }
      case 'rescue': this.village(18.4); this.sim.rise(-15.5, -7.6, 100, 2.6); this.people(); this.rescue((this.tries.rescue ?? 0) > 0); break;
      case 'square': { this.village(18.7); this.sim.rise(-9.5, -5, 100, 1.4); this.people(); this.homes(true); for (const h of this.houses) { h.st = 'safe'; h.door = 0; h.fire = false; h.heavy = 0; h.roof = 1; } this.beds(); this.crowd = new Crowd(this.sim.player.id + 5, true); this.crowd.piles = PILES; this.cowsAt = []; this.ally(-11, -3.6); this.brawl(stage); break; }
      case 'chase': { const c = this.road('chase'); this.sky(19.05); this.run = new Runner(c); this.run.d = 4; this.pace = new Pacer(c, 20, 0); const h = this.horse('black', this.pace.x, this.pace.z, this.pace.face, 'ugrajit', true); h.v = 9; for (const u of [-3, 3]) { const p = place(c, 30, u); this.horse('brown', p.x, p.z, h.face, 'bandit').v = 9; } this.events.push({ k: 'banner', a: 'go' }); break; }
      case 'cart': { const c = this.road('cart'); this.sky(5.95); this.cart = new Cart(c, clamp(stage, 0, MARKS.length - 1), (this.easy ? 0.75 : 1) * Math.max(0.6, 1 - 0.12 * Math.max(0, (this.tries.cart ?? 0) - 1))); this.stage = 1; if (!stage) { this.stage = 0; const p = place(c, 9, 4.2); const a = this.add('durjaya', p.x, p.z, -1.2); a.look = this.cart as any; this.say([{ by: 'durjaya', k: 'cart1', g: 'point' }, { by: 'durjaya', k: 'cart2' }], () => { this.stage = 1; this.events.push({ k: 'banner', a: 'go' }); }); } break; }
      case 'end': { const c = this.road('cart'); this.sky(7.6); this.cart = new Cart(c, MARKS.length - 1); this.cart.d = c.len - 15; this.cart.x = c.X(this.cart.d) + 2.4; this.cart.h = 0; this.cart.st = 'there'; this.run = new Runner(c); this.run.d = c.len - 1.5; this.run.u = -3; const m = place(c, c.len + 0.4, -2.6), g = place(c, c.len + 1.6, -5); this.run.face = 2.6; this.add('maa', m.x, m.z, -0.4).look = this.run; this.add('guru', g.x, g.z, 0.4).look = this.run; let i = 0; for (const w of ['healer', 'smith', 'cowherd'] as const) { const q = place(c, c.len + 1 - i * 1.7, 0.4 + (i % 2) * 1.2); this.add(w, q.x, q.z, -1.2, 'sit'); i++; } this.t = 0; this.say([{ by: 'maa', k: 'end1', g: 'give' }], () => { for (const q of ['dhoti', 'upper', 'sandals'] as Piece[]) gain(this.look, q, true); this.wait = 'wardrobe'; this.events.push({ k: 'wardrobe' }); }); break; }
    }
  }
  /** Called when the clothes screen closes in the last scene. */
  dressed() {
    if (this.wait !== 'wardrobe') return; this.wait = ''; this.sound('step_done');
    this.say([{ by: 'maa', k: 'end2', g: 'sad' }, { by: 'me', k: 'end3', g: 'namaste' }], () => { this.stage = 5; this.t = 0; for (const w of ['smith', 'healer', 'cowherd'] as const) { this.events.push({ k: 'gift', t: `gift_${w}` as Key }); if (w === 'smith') { this.iron = true; gain(this.look, 'bracers', true); } if (w === 'healer' && !this.gifts) this.med += 2; if (w === 'cowherd' && !this.gifts) this.coins += 20; } this.gifts = true; });
  }
  retry() { const p = this.part; if (p === 'create' || p === 'over') return; this.tries[p] = (this.tries[p] ?? 0) + 1; this.start(p, p === 'cart' ? this.cart?.mark ?? 0 : p === 'square' ? this.stage : 0); }
  // ---------- the village ----------
  protected village(h: number) { this.sky(h); this.sim.mode = 'life'; for (const [x, z, k] of [[-45, -4.6, 3], [-20, -27.5, 3], [33, -11, 3], [-25, -41.5, 2.6]] as const) this.flames.push([x, 2.4, z, k], [x + 1.6, 1.0, z + 1.9, 1.7]); for (const [x, z, k] of [[17.5, -28.8, 3], [10.5, -57.5, 3], [-28.5, 25.2, 3], [37.5, 17.5, 3], [-12.5, -41.5, 3.4]] as const) this.flames.push([x, 2.5, z, k], [x - 1.4, 1.9, z + 0.6, k * 0.7], [x + 1.4, 1.1, z + 1.9, 1.8]); for (const [x, z] of [[6, -32], [-7, -27], [-7, -32]]) this.flames.push([x, 1.5, z, 2.2], [x + 0.6, 0.3, z + 1.1, 1.3]); for (const p of PILES) this.flames.push([p.x, 0.75, p.z, 2.5], [p.x + 0.65, 0.3, p.z + 0.55, 1.7], [p.x - 0.7, 0.3, p.z + 0.4, 1.6], [p.x - 0.1, 0.1, p.z + 0.95, 1.1]); for (const [x, z, k] of GRASSFIRE) this.flames.push([x, 0, z, k], [x + 0.55, 0, z + 0.3, k * 0.7]); }
  protected people() { this.add('maa', -13.6, -10.8, 1.4); this.add('aruna', -14.6, -9.6, 1.4); }
  protected homes(done = false) { this.houses = HOUSE_AT.map(([who, kind, x, z, fire]) => ({ who, kind, x, z, door: kind !== 'house' || fire ? 0 : 3, fire, heavy: kind === 'cart' ? HEAVY : 0, st: 'in' as const, px: kind === 'house' ? x + 0.7 : x, pz: kind === 'house' ? z + 0.1 : z, roof: 0 })); if (!done) for (const h of this.houses) this.add(h.who, h.px, h.pz, h.kind === 'cart' ? 0.3 : 0, h.kind === 'road' ? 'lie' : 'cower'); }
  /** Saved people rest at the well; the healer looks after the old man. */
  protected beds() { const old = this.houses.find((h) => h.who === 'old')?.st === 'safe'; this.houses.forEach((h, i) => { if (h.st !== 'safe') return; const [x, z] = h.who === 'healer' && old ? [-12, -20.6] : BEDS[i]; this.add(h.who, x, z, h.who === 'healer' && old ? -1.3 : 1.2, h.who === 'old' ? 'lie' : h.who === 'healer' && old ? 'tend' : 'sit'); }); }
  /** Where the hero must go for someone: the doorway, the cart or the road. */
  protected at(h: House): [number, number] { return [h.x, h.kind === 'house' ? h.z + HOUSE.d : h.z]; }
  protected rescue(again = false) { this.homes(); this.stage = 0; this.full = this.clock = this.easy ? CLOCK * 1.5 : CLOCK; this.crowd = new Crowd((this.tries.rescue ?? 0) + 1); this.crowd.piles = PILES; this.cowsAt = this.crowd.cows; this.homeFire = 0; this.drops = []; this.leaving = false; const go = () => { this.stage = 1; this.t = 0; this.torchT = 0; this.ran = 0; this.events.push({ k: 'banner', a: 'b_save', b: 'b_time' }); this.sound('conch'); }; if (again) go(); else this.say([{ by: 'maa', k: 'save1', g: 'fear' }, { by: 'me', k: 'save2' }], go); }
  get savedN() { return this.houses.filter((h) => h.st === 'safe').length; }
  protected ally(x: number, z: number) { const d = this.sim.spawn('guard', x, z, 1.4); d.ai!.goal = [...SQUARE]; d.hp = d.max = 260; return d; }
  protected brawl(stage: number) {
    this.stage = stage; this.sim.tokens = 1; const put = (k: 'bandit' | 'shield', x: number, z: number, hp: number, late = 0) => this.sim.waves.push({ kind: k, at: late, x, z, goal: [...SQUARE], tag: 'sq', tough: hp, rush: 0.8 } as any);
    if (stage === 0) { put('bandit', 6, -5, 1.5); put('bandit', 8, 3, 1.5, 1); put('bandit', 3, -14, 1.7, 6); } else { this.sim.tokens = 2; put('shield', 3, -17, 1.4); put('bandit', 1, -20, 1.6, 0.6); put('bandit', 14, -2, 1.8, 6); } this.sim.cover = false;
  }
  // ---------- what the player should do now ----------
  goal(): Goal | null {
    if (this.talk || this.cutT >= 0 || this.wait) return null; const g = (q: Key, r: Key, at: [number, number][] = [], n = 0, of = 0): Goal => ({ g: q, r, at, n, of }), p = this.sim.player; switch (this.part) {
      case 'race': return this.stage === 1 ? g('g_race', 'r_race') : null;
      case 'fight': if (!this.armed) return g('g_stick', 'r_stick', [LATHI]); return { ...g('g_fight', 'r_fight', [], this.sim.stats.kills, 2), chips: this.chips };
      case 'rescue': { if (this.stage === 2) return g('g_go', 'r_go', [SQUARE]); if (this.stage !== 1) return null; const left = this.houses.filter((h) => h.st === 'in'), n = this.savedN; if (this.carry) return g('g_save', 'r_carry', [WELL], n, 5); const spot = (h: House) => this.at(h), near = left.map((h) => ({ h, d: Math.hypot(spot(h)[0] - p.x, spot(h)[1] - p.z) })).sort((a, b) => a.d - b.d)[0]; if (!near) return null; if (this.pot) return g('g_save', 'r_pour', left.filter((h) => h.fire).map(spot), n, 5); const h = near.d < 10 || left.length === 1 ? near.h : null; if (h?.fire) return g('g_save', 'r_water', [WELL], n, 5); return g('g_save', !h ? 'r_all' : h.kind === 'cart' ? (h.heavy ? 'r_child' : 'r_child2') : h.kind === 'road' ? 'r_old' : h.door ? 'r_save' : 'r_in', left.map(spot), n, 5); }
      case 'square': return this.stage < 2 ? g('g_square', this.stage ? 'r_square' : 'r_fight', [], this.beaten, 6) : null;
      case 'chase': return this.stage === 0 ? g('g_chase', 'r_chase') : null;
      case 'cart': return this.stage === 1 && this.cart!.st !== 'there' ? g('g_cart', ({ road: 'r_cart', stones: 'r_stones', stream: 'r_stream', riders: 'r_riders' } as const)[this.cart!.zone]) : null;
    } return null;
  }
  get beaten() { return this.stage * 3 + 3 - this.sim.waves.length - this.sim.foes().length; }
  /** True while the player has something to do: used to test the pace of the chapter. */
  get busy() { return !this.talk && this.cutT < 0 && !this.wait && this.goal() !== null; }
  use() { if (this.near && !this.talk && this.cutT < 0) { this.near.do(); this.near = null; } }
  heal() { const p = this.sim.player; if (this.med > 0 && !this.run && !this.cart && p.hp < p.max && p.st !== 'dead') { this.med--; p.hp = Math.min(p.max, p.hp + 50); this.sim.events.push({ k: 'heal', x: p.x, z: p.z } as Ev); return true; } return false; }
  /** The clock the player sees, if this part runs against time. */
  timer(): { left: number; full: number; k: Key } | null { return this.part === 'rescue' && !this.course && (this.stage === 1 || this.stage === 8) && this.savedN < 5 ? { left: this.clock, full: this.full, k: 'time' } : null; }
  /** True while the health bars matter. */
  get fights() { return !this.course && (this.part === 'fight' || this.part === 'rescue' || this.part === 'square') && this.armed; }
  // ---------- tick ----------
  step(i: Input) {
    this.time += DT; if (this.cutT >= 0) { this.cutT += DT; if (this.next && this.cutT >= 0.45) { const f = this.next; this.next = null; f(); } if (this.cutT >= 0.95) this.cutT = -1; if (this.cutT >= 0 && this.cutT < 0.5) i = still(i); }
    const talking = !!this.talk; if (this.talk) { const k = this.talk; k.t += DT; if ((i.dodge && k.t > (k.i ? 0.25 : 0.6)) || k.t > HOLD) this.advance(); } if (talking || this.wait) i = still(i); else if (i.go) this.use(); this.t += DT;
    if (this.course) { this.sim.env.step(DT); this.onRoad(i); } else this.inVillage(i, talking); this.walkers();
  }
  protected walkers() {
    for (const a of this.actors) { if (a.to) { const dx = a.to.x - a.x, dz = a.to.z - a.z, d = Math.hypot(dx, dz); if (d < 0.25) { a.to = null; a.vx = a.vz = 0; a.act = 'idle'; } else { a.vx = (dx / d) * a.to.v; a.vz = (dz / d) * a.to.v; a.x += a.vx * DT; a.z += a.vz * DT; if (!this.course) resolve(a, 0.35); a.face = turn(a.face, Math.atan2(dx, dz), 9 * DT); a.act = 'walk'; } } else if (a.look && !a.to && a.act !== 'walk') a.face = turn(a.face, Math.atan2(a.look.x - a.x, a.look.z - a.z), 4 * DT); }
    for (const h of this.horses) if (h.rear > 0) h.rear = Math.max(0, h.rear - DT);
  }
  protected onRoad(i: Input) {
    const c = this.course!, r = this.run, P = this.pace;
    if (this.part === 'create') return;
    if (this.part === 'race' && r && P) {
      const a = this.actor('aruna')!; if (this.stage === 1) { r.step(i); const lead = P.d - r.d; P.step(P.done ? 0 : this.t < 0.25 ? 0 : 6.55 + clamp(-lead * 0.07, this.easy ? -0.7 : -0.2, 0.5), c.len, -1.4); a.x = P.x; a.z = P.z; a.vx = 0; a.vz = -P.v; a.act = P.v > 0.3 ? 'walk' : 'play'; a.face = P.v > 0.3 ? P.face : turn(a.face, Math.atan2(r.x - a.x, r.z - a.z), 5 * DT); a.look = undefined; if (P.done && !r.done && !this.won) this.won = false; if (r.done && this.t > 1) { this.won = !P.done; this.stage = 2; this.t = 0; this.events.push({ k: 'banner', a: this.won ? 'win' : 'lose' }); this.sound(this.won ? 'cleared' : 'step_done'); } }
      else if (this.stage === 2) { r.step(still(i)); if (!P.done) { P.step(6.5, c.len, -1.4); a.x = P.x; a.z = P.z; a.vz = -P.v; a.face = P.face; } else { a.vz = 0; a.act = 'idle'; a.look = r; } if (this.t > 1.5 && P.done) { this.stage = 3; const f = { x: c.X(c.len + 40), z: -(c.len + 40) }; this.say([{ by: 'aruna', k: this.won ? 'won1' : 'lost1', g: this.won ? 'angry' : 'laugh' }, { by: 'aruna', k: 'smoke1', g: 'point' }, { by: 'me', k: 'smoke2' }], () => this.cut(() => this.start('fight'))); this.eye = null; a.look = r; this.far = f; } }
      else if (this.stage === 3 && this.talk && this.talk.i >= 1) { a.look = this.far!; this.eye = this.far; r.face = turn(r.face, Math.atan2(this.far!.x - r.x, this.far!.z - r.z), 5 * DT); }
    }
    if (this.part === 'chase' && r && P) {
      if (this.stage === 0) { r.step(i); const gap = P.d - r.d, aim = 15 - 12.6 * clamp(r.d / (c.len * 0.86), 0, 1), far = gap > 32; P.step(r.d > c.len - 14 ? 11 : far ? Math.max(0, r.vd - 0.4) : clamp(6.9 + (aim - gap) * 0.85, 4.6, 10.5), c.len + 36, 0); if (r.done) { this.stage = 1; this.t = 0; } }
      else { r.step(still(i)); P.step(12, c.len + 36, 0); if (this.stage === 1 && P.done && this.t > 0.5) { this.stage = 2; this.t = 0; this.horses[0].rear = 1.2; this.sound('neigh', P.x, P.z); this.eye = { x: c.X(c.len + 24), z: -(c.len + 24) }; this.say([{ by: 'ugrajit', k: 'bridge1' }, { by: 'me', k: 'bridge2' }], () => this.cut(() => this.start('cart'))); } if (this.stage === 2) { if (this.t > 0.7 && this.bridge === 1) { this.sound('rope'); } if (this.t > 0.7) this.bridge = Math.max(0, this.bridge - DT / 1.1); if (this.talk && this.talk.i === 1) this.eye = null; r.face = turn(r.face, Math.PI, 5 * DT); } }
      this.horses.forEach((h, k) => { const d = P.d + (k ? 11 + k : 0), u = k ? (k === 1 ? -2.2 : 2.2) * (d > c.len - 6 ? 0.25 : 1) : P.u, q = place(c, Math.min(d, c.len + 38 + k), u); h.v = P.v; h.x = q.x; h.z = q.z; h.face = P.done ? turn(h.face, 0, 3 * DT) : P.face; }); this.gallop(P.v, P.x, P.z);
      for (const e of r.events.splice(0)) this.events.push(e);
    }
    if (this.part === 'race' && r) for (const e of r.events.splice(0)) this.events.push(e);
    if (this.part === 'cart' && this.cart) {
      const k = this.cart; if (this.stage === 1) k.step(i); for (const e of k.events.splice(0)) this.events.push(e); const m = k.mark; if (m > this.lastMark && this.stage === 1) this.events.push({ k: 'save' }); this.lastMark = m;
      if (k.riders.some((q) => q.st !== 'down' && q.st !== 'gone')) this.gallop(7, k.x, k.z); if (k.st === 'fallen' && k.t > 1.2) this.cut(() => this.retry()); if (k.st === 'there' && this.stage === 1) { this.stage = 2; this.sound('cleared'); this.cut(() => this.start('end')); }
    }
    if (this.part === 'end') { if (this.stage === 5 && this.t > 3.4) { this.stage = 6; const g = this.actor('guru')!; g.look = this.run!; this.say([{ by: 'guru', k: 'go1', g: 'point' }], () => { this.stage = 7; this.t = 0; }); } else if (this.stage === 7) { const m = this.actor('me'); void m; this.bow = Math.min(1, this.t / 0.5); if (this.t > 1.9) { this.stage = 8; this.cut(() => { this.part = 'over'; this.events.push({ k: 'over' }, { k: 'save' }); }); } } }
  }
  protected far: { x: number; z: number } | null = null; protected lastMark = 0; protected hoof = 0; /** the hero folds both hands to the Guru */ bow = 0;
  protected gallop(v: number, x: number, z: number) { this.hoof += DT * v; if (this.hoof > 2.3) { this.hoof = 0; this.events.push({ k: 'gallop', x, z }); } }
  protected inVillage(i: Input, talking: boolean) {
    const s = this.sim, p = s.player, from = s.events.length, pressed = i; if (this.stage === 8) i = still(i); if (this.pot && i.press && !talking && this.houses.some((h) => h.door > 0 && Math.hypot(h.x - p.x, h.z + HOUSE.d - p.z) < 2.7)) this.pot = false; const thrown = this.pot && i.press && !talking ? 4.6 : 2.7; if (this.carry || this.pot || !this.armed) { i = { ...i, attack: false, press: false, block: false, dodge: this.armed ? false : i.dodge, weapon: -1 }; } i.weapon = -1; i.sheath = false; if (this.armed && s.sheath && !this.carry && !this.pot) s.sheath = false; if (this.carry || this.pot) s.sheath = true; s.pace = this.carry ? 0.8 : this.pot ? 0.92 : 1; const oz = p.z; s.step(i);
    for (const e of s.events.slice(from)) { if (e.k === 'loot' && e.what === 'coin') this.coins += e.n; if (e.k === 'swing' && e.f === p.id) this.knock(e.a); if (e.k === 'hit' && e.by === p.id) this.chips[0] = true; if ((e.k === 'block' || e.k === 'parry') && e.f === p.id) this.chips[1] = true; if (e.k === 'dodge') this.chips[2] = true; }
    if (this.crowd) { this.crowd.step(p); this.cowsAt = this.crowd.cows; for (const [x, z] of this.crowd.thrown) { this.events.push({ k: 'pour', x, z }); let b: [number, number, number, number] | null = null, d = 7; for (const f of this.flames) { const q = Math.hypot(f[0] - x, f[2] - z); if (q < d) { d = q; b = f; } } if (b && b[3] > 1.2) b[3] -= 0.12; } for (const o of PILES) { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || 1, r = o.r + 0.4; if (d < r) { const side = Math.sign(dx * p.vz - dz * p.vx) || 1; p.x = o.x + (dx / d) * r - (dz / d) * 0.035 * side; p.z = o.z + (dz / d) * r + (dx / d) * 0.035 * side; resolve(p, p.radius); } } }
    this.near = null; this.finds(); if (s.mode === 'lost') { this.lostT += DT; if (this.lostT > 2.4 || (this.lostT > 0.7 && (i.press || i.go || i.dodge))) this.cut(() => this.retry()); return; }
    if (this.part === 'fight') {
      if (this.stage === 0) { const a = this.actor('aruna')!; a.look = p; if (!this.armed && !talking && Math.hypot(p.x - LATHI[0], p.z - LATHI[1]) < 1.5) { this.armed = true; s.sheath = false; this.sound('weapon'); s.cover = false; this.wake('r1'); this.stage = 1; s.stats.kills = 0; } }
      else if (this.stage === 1) { if (s.stats.kills >= 1) { this.stage = 2; this.t = 0; } } else if (this.stage === 2) { if (this.t > 0.9 && this.t < 0.95) this.wake('r2'); if (s.stats.kills >= 2) { this.stage = 3; this.t = 0; const m = this.actor('maa')!; m.act = 'walk'; m.to = { x: p.x + (p.x > -20 ? 1.4 : 1.8), z: p.z - 1.2, v: 5.2 }; } }
      else if (this.stage === 3 && this.t > 0.7) { const m = this.actor('maa')!; if (!m.to || this.t > 2.6) { m.to = null; m.act = 'idle'; m.look = p; this.part = 'rescue'; this.tries.rescue = 0; this.events.push({ k: 'save' }); p.hp = Math.max(p.hp, 80); this.t = 0; this.rescue(); } }
    }
    if (this.part === 'rescue') this.saving(oz, talking, pressed, thrown);
    if (this.part === 'square') this.square();
  }
  protected wake(tag: string) { const f = this.sim.fighters.find((q) => q.tag === tag); if (f?.ai) { f.ai.alert = true; f.ai.still = false; f.ai.cool = 0.9; this.sim.events.push({ k: 'alert', f: f.id }); } }
  protected finds() { const p = this.sim.player; for (const h of HIDDEN) if (!this.found.includes(h.p) && Math.hypot(p.x - h.x, p.z - h.z) < 1.4) { this.found.push(h.p); gain(this.look, h.p, true); this.events.push({ k: 'found', p: h.p }); } }
  /** A blow near a shut door counts against the door. */
  protected knock(a: string) { const p = this.sim.player; for (const h of this.houses) if (h.door > 0) { const dx = h.x - p.x, dz = h.z + HOUSE.d - p.z; if (Math.hypot(dx, dz) < 2.7 && Math.abs(wrap(Math.atan2(dx, dz) - p.face)) < 1.2) { h.door = Math.max(0, h.door - (/H$/.test(a) ? 3 : 1)); this.events.push({ k: 'door', x: h.x, z: h.z + HOUSE.d, broke: h.door === 0 }); } } }
  protected saving(oz: number, talking: boolean, press: Input, throwAt = 2.7) {
    const s = this.sim, p = s.player, well = Math.hypot(p.x - WELL[0], p.z - WELL[1]); this.burnT -= DT; const aruna = this.actor('aruna'), maa = this.actor('maa'); if (this.stage === 1 && this.t < 0.1) { if (aruna) aruna.to = { x: -14.6, z: -9.6, v: 4 }; if (maa) { maa.look = undefined; maa.to = { x: -13.6, z: -10.8, v: 4 }; } }
    const live = !talking && this.stage === 1 && !this.leaving; if (live) { this.runs(); const was = this.clock; this.clock = Math.max(0, was - DT); if (Math.ceil(was) !== Math.ceil(this.clock) && this.clock < 30) this.events.push({ k: 'tick', left: Math.ceil(this.clock) }); if (this.clock <= 0) { this.stage = 8; this.t = 0; this.drops = []; this.events.push({ k: 'banner', a: 'b_late', b: 'b_again' }); this.sound('lost'); return; } }
    if (this.homeFire > 0 && this.homeFire < 1) { this.homeFire = Math.min(1, this.homeFire + DT / 4); this.flames.slice(-HOMEFIRE.length).forEach((f, i) => { f[3] = HOMEFIRE[i][3] * this.homeFire; }); }
    if (this.stage === 8) { for (const h of this.houses) if (h.kind === 'house' && h.st !== 'safe' && this.t > 0.2) { if (!h.roof) this.events.push({ k: 'roof', x: h.x, z: h.z }); h.roof = Math.min(1, h.roof + DT / 1.2); } if (this.t > 3 || (this.t > 1 && (press.dodge || press.press))) this.cut(() => this.retry()); return; }
    const last = this.houses.filter((h) => h.kind === 'house' && h.st === 'in').length + (this.houses.some((h) => h.kind === 'house' && h.st === 'held') ? 1 : 0) === 1;
    for (const h of this.houses) {
      const w = this.actor(h.who), dz = h.z + HOUSE.d, room = h.kind === 'house' && Math.abs(p.x - h.x) < HOUSE.w && Math.abs(p.z - h.z) < HOUSE.d; // dz: the doorway
      if (h.door > 0 && Math.abs(p.x - h.x) < 1.15 && Math.abs(p.z - dz) < 0.62) p.z = oz >= dz ? dz + 0.62 : dz - 0.62;
      if (h.fire) { const d = Math.hypot(p.x - h.x, p.z - dz - 0.5); if (this.pot && d < throwAt) { h.fire = false; this.pot = false; this.events.push({ k: 'pour', x: h.x, z: dz + 0.5 }); this.pop(h.x, dz, 'pour'); } else if (d < 1.35 && !talking) { const nx = (p.x - h.x) / (d || 1), nz = (p.z - dz - 0.5) / (d || 1); p.x = h.x + nx * 1.36; p.z = dz + 0.5 + nz * 1.36; if (this.burnT <= 0) { this.burnT = 0.9; p.hp = Math.max(12, p.hp - 9); p.flash = 1; this.sound('burn'); this.pop(p.x, p.z, 'r_water', false); } } }
      // the last house breaks up while the hero is inside: beams fall where they stand
      if (room && last && live && h.st !== 'safe' && !h.roof && (this.dropT -= DT) <= 0) { if (!this.drops.length) this.pop(h.x, dz, 'roof', false); this.dropT = 0.85; this.drops.push({ x: clamp(p.x + p.vx * 0.35, h.x - 2.4, h.x + 2.4), z: clamp(p.z + p.vz * 0.35, h.z - 1.7, h.z + 1.7), t: 0 }); this.sound('creak', h.x, h.z); }
      if (h.kind === 'house' && h.st !== 'in' && (h.roof > 0 || (!room && p.z > dz + 0.9) || h.st === 'safe')) { if (!h.roof) { this.events.push({ k: 'roof', x: h.x, z: h.z }); this.drops = []; } h.roof = Math.min(1, h.roof + DT / 1.2); }
      if (h.st === 'held' && w) { w.x = p.x; w.z = p.z; w.act = 'carried'; w.face = p.face; if (well < 3.6) { h.st = 'safe'; this.carry = ''; this.pop(p.x, p.z, 'saved'); this.sound('step_done'); this.beds(); this.crowd?.hope(); if (this.savedN === this.houses.length) { this.leaving = true; this.pot = false; this.crowd?.settle(); this.sound('cleared'); } } }
      if (h.st !== 'in' || this.carry || this.pot || !live || h.door > 0) continue; const d = Math.hypot(p.x - h.px, p.z - h.pz);
      if (h.heavy > 0) { if (d < 2.3) this.near = { k: 'heave', n: HEAVY - h.heavy, of: HEAVY, do: () => { h.heavy--; this.sound(h.heavy ? 'creak' : 'break', h.x, h.z); if (!h.heavy) this.events.push({ k: 'thud', x: h.x + 1.6, z: h.z } as ChEv); } }; }
      else if (d < 1.7) this.near = { k: 'lift', do: () => { h.st = 'held'; this.carry = h.who; this.sound('pick'); } };
    }
    for (const q of this.drops) { q.t += DT; if (q.t >= 0.8 && q.t - DT < 0.8) { this.events.push({ k: 'drop', x: q.x, z: q.z }); if (live && Math.hypot(p.x - q.x, p.z - q.z) < 0.95) { p.hp = Math.max(12, p.hp - 14); p.flash = 1; this.events.push({ k: 'ouch' } as ChEv); } } } this.drops = this.drops.filter((q) => q.t < 2.2);
    if (!this.near && !this.carry && !this.pot && well < 2.9 && this.houses.some((h) => h.fire) && this.stage === 1) this.near = { k: 'pot', do: () => { this.pot = true; this.sound('splash'); } };
    if (this.stage === 1 && this.leaving) { this.leaving = false; for (const f of s.fighters) if (f.tag === 'torch') f.gone = 9; this.drops = []; const d = this.ally(-7.4, -12.4); d.ai!.goal = [-8, -13]; d.face = -2.4; this.say([{ by: 'durjaya', k: 'square1', g: 'point' }], () => { this.stage = 2; d.ai!.goal = [-2.5, -3.5]; this.events.push({ k: 'save' }); }); }
    if (this.stage === 2 && Math.hypot(p.x - SQUARE[0], p.z - SQUARE[1]) < 8.5) { this.part = 'square'; p.hp = p.max; this.events.push({ k: 'save' }); s.stats.kills = 0; this.brawl(0); }
  }
  protected leaving = false;
  /** Two raiders run through with torches, and cows break out. Hit both raiders in time and the hero's home does not burn. */
  protected runs() {
    const s = this.sim, el = this.t, C = this.crowd!; this.torchT += DT;
    if (this.ran === 0 && el > 5) { this.ran = 1; C.stampede([-41, -9], [[-22, -5.5], [-3, -14.5], [1.5, -24], [1, -38], [0, -52]]); } if (this.ran === 2 && el > 42) { this.ran = 3; C.stampede([41, -1], [[16, 1], [-1, -4], [-20, -6], [-33, -4], [-39, 8]]); }
    if (this.ran === 1 && el > 11) { this.ran = 2; for (const k of [0, 1]) { const f = s.spawn('bandit', 1 + k * 1.6, -29 - k * 2.2, 3); f.tag = 'torch'; f.hp = f.max = 42; f.ai!.leave = true; f.ai!.goal = [HOME[0] + 1 + k, HOME[1] + 4.4]; } this.sound('alert', 1, -29); }
    const T = s.fighters.filter((f) => f.tag === 'torch'); for (const f of T) if (f.st !== 'dead' && f.ai!.goal[0] > -30 && Math.hypot(f.x - f.ai!.goal[0], f.z - f.ai!.goal[1]) < 4.6) { f.ai!.goal = [-62, -24]; if (!this.homeFire) { this.homeFire = 0.02; for (const [a, b, c] of HOMEFIRE) this.flames.push([HOME[0] + a, b, HOME[1] + c, 0.06]); this.events.push({ k: 'thud', x: HOME[0], z: HOME[1] + 2.4 } as ChEv); } }
    if (this.ran >= 2 && this.ran < 9 && T.length === 2 && T.every((f) => f.st === 'dead') && !this.homeFire) { this.homeFire = -1; this.pop(s.player.x, s.player.z, 'stopped'); this.sound('cleared'); }
  }
  protected square() {
    const s = this.sim, p = s.player; for (const h of this.houses) if (h.kind === 'house') h.roof = Math.min(1, h.roof + DT / 1.2); if (this.stage < 2) { for (const f of s.fighters) if (f.tag === 'sq' && f.ai && !f.ai.alert && f.st !== 'dead') f.ai.alert = true; if (!s.waves.length && !s.foes().length) { if (this.stage === 0) { this.brawl(1); p.hp = Math.min(p.max, p.hp + 35); this.events.push({ k: 'save' }); this.sound('conch', 3, -30); } else { this.stage = 2; this.t = 0; this.sound('cleared'); const a = this.actor('aruna')!; a.look = undefined; a.to = { x: p.x + (p.x > 3 ? -1.8 : 1.8), z: p.z + 0.6, v: 5.6 }; if (Math.hypot(a.x - a.to.x, a.z - a.to.z) > 9) { const q = Math.atan2(a.x - a.to.x, a.z - a.to.z); a.x = a.to.x + Math.sin(q) * 9; a.z = a.to.z + Math.cos(q) * 9; } } } return; }
    const a = this.actor('aruna')!, h = this.horses[0]; s.hold = true; p.vx *= 0.8; p.vz *= 0.8;
    if (this.stage === 2 && ((!a.to && this.t > 0.5) || this.t > 3)) { a.to = null; a.act = 'idle'; a.look = p; this.stage = 3; this.say([{ by: 'aruna', k: 'taken1', g: 'laugh' }], () => { this.stage = 4; this.t = 0; s.hold = true; const k = this.horse('black', a.x + 3, a.z - 34, 0, 'ugrajit'); k.v = 12; this.sound('neigh', a.x, a.z); }); }
    else if (this.stage === 4 && h) { const tx = a.x + 0.9, dx = tx - h.x, dz = a.z - 0.8 - h.z, d = Math.hypot(dx, dz); h.v = Math.min(12, 2 + d * 1.6); h.face = turn(h.face, Math.atan2(dx, dz), 4 * DT); h.x += (dx / (d || 1)) * h.v * DT; h.z += (dz / (d || 1)) * h.v * DT; this.eye = { x: (h.x + a.x) / 2, z: Math.max(a.z - 7, (h.z + a.z) / 2) }; p.face = turn(p.face, Math.atan2(h.x - p.x, h.z - p.z), 6 * DT); this.gallop(h.v, h.x, h.z); if (d < 0.6) { a.on = false; h.kid = true; h.v = 0; h.rear = 1.3; this.stage = 5; this.t = 0; this.sound('neigh', h.x, h.z); s.hold = true; this.say([{ by: 'ugrajit', k: 'taken2', g: 'point' }, { by: 'aruna', k: 'taken3' }], () => { this.cut(() => this.start('chase')); }); } }
    else if (this.stage === 5 && h) { if (!this.talk || this.talk.i === 1) { h.v = Math.min(11, h.v + 9 * DT); h.face = turn(h.face, Math.PI, 5 * DT); if (h.z > -60) { h.x += Math.sin(h.face) * h.v * DT; h.z += Math.cos(h.face) * h.v * DT; this.gallop(h.v, h.x, h.z); } else { h.v = 0; h.on = false; } } p.face = turn(p.face, Math.atan2(h.x - p.x, h.z - p.z), 6 * DT); this.eye = { x: h.x, z: h.z + 1 }; }
  }
}
/** Flames that grow on the hero's own home: place from its middle, and size. */
const HOMEFIRE: [number, number, number, number][] = [[-1.6, 3.7, 0.4, 2.7], [0, 4.1, 0.3, 3.4], [1.5, 3.8, 0.4, 2.8], [-2.4, 2.7, 2.1, 1.8], [2.3, 2.7, 2.2, 1.9], [0.2, 2.8, 2.6, 1.7]];
export const still = (i: Input): Input => ({ ...i, mx: 0, mz: 0, attack: false, press: false, block: false, dodge: false, weapon: -1, go: false, skip: false, sheath: false });
void RACE_LEN;

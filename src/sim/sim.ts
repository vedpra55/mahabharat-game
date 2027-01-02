import { Rng, clamp, lerp, turn, wrap } from './rng';
import { Env } from './env';
import { sweet, tremble } from './grip';
import { ALLIES, ANSWER, BALANCE, BOW, BREAK, FOES, KICK, PLAYER, RAIDS, WEAPONS, type AllyKind, type Attack, type Foe, type FoeKind, type Kind } from './data';
import { DUMMIES, GURU, SPAWNS, TARGETS } from './world';
import { clear, hitsTall, resolve, route, seeLine } from './nav';

export type State = 'move' | 'wind' | 'hold' | 'strike' | 'recover' | 'draw' | 'block' | 'dodge' | 'stagger' | 'dead';
export interface Fighter {
  id: number; kind: Kind; /** 0 the player, 1 raiders, 2 practice targets, 3 villagers who fight */ team: 0 | 1 | 2 | 3; down: boolean; x: number; z: number; vx: number; vz: number; kx: number; kz: number; face: number; radius: number;
  hp: number; max: number; /** he cannot fall below this yet */ floor: number; stam: number; poise: number; poiseMax: number; poiseT: number; guard: number;
  st: State; t: number; dur: number; atk: Attack | null; hit: Set<number>; combo: number; comboT: number; weapon: number; safe: number; flash: number; gone: number;
  draw: number; /** balance left, out of `balMax` (0: he has no such bar), and seconds he still stands open */ bal: number; balMax: number; balT: number; broke: number; dodgeX: number; dodgeZ: number; regenT: number; staggerSafe: number;
  ai: { alert: boolean; cool: number; dir: number; dirT: number; path: [number, number][]; pathT: number; gx: number; gz: number; token: boolean; def: Foe; leave: boolean; goal: [number, number]; there: boolean; rush: number; mark: number; still: boolean; /** the one he wants before all others */ prey?: number; /** stands and waits for his cue */ wait?: boolean; /** someone else decides where he walks, until he is alarmed */ led: boolean; /** his mace is stuck in the ground */ stuck?: boolean; /** ordered to hold a place: x, z and how far he goes from it */ post?: [number, number, number] | null } | null; tag: string;
}
export interface Arrow { id: number; x: number; z: number; vx: number; vz: number; h: number; vh: number; left: number; dmg: number; team: number; from: number; power: number }
/** Things lying on the ground that the player picks up by walking over them. */
export interface Loot { id: number; kind: 'arrow' | 'coin'; n: number; x: number; z: number; t: number }
export interface Wave { kind: FoeKind; at: number; x: number; z: number; goal: [number, number]; tag: string; tough?: number; rush?: number }
export interface Fruit { id: number; x: number; z: number; t: number }
export interface Input { mx: number; mz: number; ax: number; az: number; attack: boolean; press: boolean; block: boolean; dodge: boolean; weapon: number; go: boolean; skip: boolean; sheath: boolean; /** Space is held down */ tight?: boolean; /** Part 2: the foot, the eye on one man, running fast */ kick?: boolean; lock?: boolean; run?: boolean; /** Chapter 2 of Part 2: an order to the friends */ order?: boolean }
export const idle = (): Input => ({ mx: 0, mz: 0, ax: 0, az: 5, attack: false, press: false, block: false, dodge: false, weapon: -1, go: false, skip: false, sheath: false });
export type Ev =
  | { k: 'swing'; f: number; a: string } | { k: 'hit'; f: number; by: number; dmg: number; heavy: boolean; x: number; z: number; dx: number; dz: number; back: boolean } | { k: 'block' | 'parry' | 'guardbreak'; f: number; by: number; x: number; z: number }
  | { k: 'sheath'; on: boolean } | { k: 'yield' | 'down' | 'up'; f: number; x: number; z: number } | { k: 'evade' | 'dodge' | 'alert' | 'windup' | 'charged' | 'weapon' | 'tired' | 'draw' | 'loose' | 'spawn'; f: number } | { k: 'slam'; f: number; x: number; z: number; r: number } | { k: 'die'; f: number; x: number; z: number; dx: number; dz: number }
  | { k: 'stick'; x: number; z: number; h: number; vx: number; vz: number; target: boolean } | { k: 'fruit' | 'heal'; x: number; z: number } | { k: 'bolt' } | { k: 'broken' | 'finish'; f: number; x: number; z: number } | { k: 'best' | 'lock' | 'chain' | 'answer'; f: number } | { k: 'stuck' | 'ward'; f: number; x: number; z: number } | { k: 'behind'; f: number; x: number; z: number } | { k: 'step'; i: number } | { k: 'raid'; i: number } | { k: 'cleared'; i: number } | { k: 'won' } | { k: 'lost' } | { k: 'loot'; what: 'arrow' | 'coin'; n: number; x: number; z: number } | { k: 'empty' };
export type Mode = 'title' | 'training' | 'ready' | 'raid' | 'rest' | 'won' | 'lost' | 'life';
export const DT = 1 / 60;
export const STEPS = 8;
const NEED = [10, 3, 1, 2, 2, 1, 2, 2];
/** Damage by weapon grade, and the share of a blow each armour turns away. */
export const TIER = [1, 1, 1.22, 1.5, 1.75], ARMOUR = [0, 0.12, 0.24, 0.36];
const CANCEL = 0.45; // share of recovery after which moving or dodging may interrupt it

export class Sim {
  rng: Rng; env: Env; fighters: Fighter[] = []; arrows: Arrow[] = []; fruit: Fruit[] = []; events: Ev[] = [];
  mode: Mode = 'title'; /** weapon put away */ sheath = false; /** how fast the player walks: less with someone on the shoulder */ pace = 1; /** a scene is playing: raiders wait */ hold = false; /** simple soldiers are near: the hero faces the mouse */ alarm = false; /** the aim help for simple soldiers */ sight: ((p: Fighter, aim: number, reach: number, cone: number) => number | null) | null = null; /** in a battle: how many raiders may go for the player at once, 0 for no limit */ crowd = 0; /** the player is crouched in cover */ cover = false; /** asked before a raider dies; true means they give up instead */ mercy: ((f: Fighter) => boolean) | null = null; /** story mode: gear, arrows, and fights that can start anywhere */ gear = { tier: [1, 1, 1, 1, 1, 1, 1], armour: 0 }; /** Part 2: kick, lock, fast run, chains and the quick answer */ arts = false; /** the man the eye is on */ lock = 0; /** running fast */ dash = false; private spent = false; /** seconds left for the quick answer, and who asked for it */ answer = 0; private asked = 0; big: Attack | null = null; /** father's move: a late jump goes round the enemy. `vaultT`: how early it still counts */ vault = false; vaultT = 0.36; private round: { f: number; a: number; d: number; s: number } | null = null; /** has he learned this weapon? then he turns it away */ ward: ((f: Fighter) => boolean) | null = null; ammo = Infinity; loot: Loot[] = []; waves: Wave[] = []; tokens = 1; step_ = 0; got = 0; raid = 0; restT = 0; queue: { kind: 'bandit' | 'shield' | 'archer'; at: number; from: number }[] = []; time = 0; stop = 0; slow = 0; nextId = 1; /** share of enemy damage the player takes */ hurt = 1; /** seconds in which a new block turns a blow back */ parry = PLAYER.parry; /** foes take this much longer to strike */ tell = 1; /** wind from the side, pushes arrows */ gust = 0;
  stats = { kills: 0, parries: 0, hitsTaken: 0, time: 0, falls: 0 }; buffer: { what: 'attack' | 'dodge' | 'kick' | ''; t: number } = { what: '', t: 0 };
  constructor(seed = 1) { this.rng = new Rng(seed); this.env = new Env(new Rng(seed + 999)); this.spawn('player', 0, 3.5, Math.PI); for (const [x, z] of DUMMIES) this.spawn('dummy', x, z, 0); for (const [x, z, r] of TARGETS) this.spawn('target', x, z, r); }
  get player() { return this.fighters[0]; }
  byId(id: number) { return this.fighters.find((f) => f.id === id); }
  spawn(kind: Kind, x: number, z: number, face = 0): Fighter {
    const ally = kind in ALLIES, def = ally ? ALLIES[kind as AllyKind] : kind in FOES ? FOES[kind as FoeKind] : null; const hp = def?.hp ?? (kind === 'player' ? PLAYER.hp : 1e6), poise = def?.poise ?? (kind === 'player' ? 12 : 1e9);
    const f: Fighter = { id: this.nextId++, kind, team: kind === 'player' ? 0 : ally ? 3 : def ? 1 : 2, down: false, x, z, vx: 0, vz: 0, kx: 0, kz: 0, face, radius: def?.radius ?? (kind === 'target' ? 0.75 : 0.42), hp, max: hp, floor: 0, stam: 100, poise, poiseMax: poise, poiseT: 0, guard: def?.guard ?? 0, st: 'move', t: 0, dur: 0, atk: null, hit: new Set(), combo: 0, comboT: 0, weapon: kind === 'archer' ? 3 : kind === 'shield' || kind === 'bhaal' ? 2 : 0, safe: 0, flash: 0, gone: 0, draw: 0, bal: BALANCE[kind] ?? 0, balMax: BALANCE[kind] ?? 0, balT: 0, broke: 0, dodgeX: 0, dodgeZ: 0, regenT: 0, staggerSafe: 0,
      ai: def ? { alert: false, cool: this.rng.range(0.3, 1), dir: this.rng.next() < 0.5 ? 1 : -1, dirT: 1, path: [], pathT: 0, gx: 0, gz: 0, token: false, def, leave: false, goal: this.mode === 'life' ? [x, z] : [0, 0], there: false, rush: 0.62, mark: 0, still: false, led: false } : null, tag: '' };
    this.fighters.push(f); if (def && !ally) this.events.push({ k: 'spawn', f: f.id }); return f;
  }
  byKind(k: string) { return this.fighters.find((f) => f.kind === k && f.st !== 'dead'); }
  allies() { return this.fighters.filter((f) => f.team === 3); }
  foes() { return this.fighters.filter((f) => f.team === 1 && f.st !== 'dead' && !(f.ai!.leave && f.kind !== 'student')); }
  // ---------- flow ----------
  begin(training: boolean) { this.mode = training ? 'training' : 'ready'; this.step_ = training ? 0 : STEPS; this.got = 0; if (training) this.events.push({ k: 'step', i: 0 }); }
  startRaid(i: number) {
    this.clearFoes(); this.raid = i; this.mode = 'raid'; const r = RAIDS[i]; const p = this.player; p.hp = Math.max(p.hp, i === 0 ? PLAYER.hp : p.hp); p.stam = 100;
    this.queue = r.foes.map((kind, n) => ({ kind, from: r.from[n % r.from.length], at: 0.4 + n * 0.55 })); this.events.push({ k: 'raid', i });
  }
  /** Puts the player back on their feet somewhere, with no fight going on. */
  rise(x: number, z: number, hp: number, face = 0) { this.calm(); Object.assign(this.player, { x, z, vx: 0, vz: 0, kx: 0, kz: 0, hp, floor: 0, stam: 100, st: 'move', t: 0, atk: null, gone: 0, safe: 1, face, draw: 0, flash: 0, poise: this.player.poiseMax }); this.round = null; this.arrows = []; this.slow = this.stop = 0; this.mode = 'life'; }
  calm() { this.clearFoes(); this.waves = []; }
  retry() { const p = this.player; Object.assign(p, { x: 0, z: 3.5, vx: 0, vz: 0, kx: 0, kz: 0, hp: PLAYER.hp, stam: 100, st: 'move', t: 0, atk: null, gone: 0, safe: 1.5, face: Math.PI, poise: p.poiseMax }); this.arrows = []; this.fruit = []; this.startRaid(this.raid); }
  private clearFoes() { this.fighters = this.fighters.filter((f) => f.team !== 1); this.queue = []; }
  private progress(step: number, n = 1) {
    if (this.mode !== 'training' || step !== this.step_) return; this.got += n;
    if (this.got < NEED[step]) return; this.step_++; this.got = 0; this.events.push({ k: 'step', i: this.step_ });
    if (this.step_ === 7) this.spawn('student', GURU[0] + 1.5, GURU[1] + 1, 1.5);
    if (this.step_ >= STEPS) { this.mode = 'ready'; for (const f of this.fighters) if (f.kind === 'student' && f.ai) f.ai.leave = true; }
  }
  get need() { return NEED[this.step_] ?? 0; }
  get nearGuru() { return Math.hypot(this.player.x - GURU[0], this.player.z - GURU[1]) < 3.2; }
  // ---------- tick ----------
  step(input: Input) {
    this.time += DT;
    if (this.stop > 0) { this.stop -= DT; this.remember(input); return; }
    if (this.env.step(DT)) this.events.push({ k: 'bolt' });
    if (this.mode === 'training' && input.skip) { this.mode = 'ready'; this.step_ = STEPS; this.events.push({ k: 'step', i: STEPS }); this.clearFoes(); }
    if (this.mode === 'ready' && input.go && this.nearGuru) this.startRaid(0);
    if (this.mode === 'raid') this.stats.time += DT;
    if (!this.hold) for (const w of this.waves) w.at -= DT;
    if (this.waves.length && this.mode !== 'lost' && !this.hold) this.waves = this.waves.filter((w) => { if (w.at > 0) return true; const f = this.spawn(w.kind, w.x + this.rng.range(-1.5, 1.5), w.z + this.rng.range(-1.5, 1.5)); f.tag = w.tag; f.ai!.goal = [...w.goal]; f.ai!.rush = w.rush ?? 0.62; f.hp = f.max = Math.round(f.max * (w.tough ?? 1)); f.poise = f.poiseMax = Math.round(f.poiseMax * (1 + 0.5 * ((w.tough ?? 1) - 1))); f.face = Math.atan2(w.goal[0] - f.x, w.goal[1] - f.z); resolve(f, f.radius); return false; });
    for (const q of this.queue) q.at -= DT;
    while (this.queue.length && this.queue[0].at <= 0) { const q = this.queue.shift()!, [x, z] = SPAWNS[q.from]; const f = this.spawn(q.kind, x + this.rng.range(-2.5, 2.5), z + this.rng.range(-2.5, 2.5)); f.face = Math.atan2(-x, -z); resolve(f, f.radius); }
    this.playerTick(this.player, input);
    this.assignTokens();
    for (const f of this.fighters) if (f.ai && f.st !== 'dead') { if (this.hold && f.kind !== 'student') { f.vx *= 0.8; f.vz *= 0.8; if (f.st === 'wind') this.set(f, 'move'); } else if (f.ai.wait) { f.vx *= 0.8; f.vz *= 0.8; } else if (f.team === 3) this.allyTick(f); else this.foeTick(f); }
    for (const f of this.fighters) this.common(f);
    this.separate(); this.arrowsTick(); this.fruitTick(); this.lootTick();
    this.fighters = this.fighters.filter((f) => f.gone < 5 && !(f.ai?.leave && (f.kind === 'student' ? Math.hypot(f.x + 19, f.z + 9) < 3 : Math.hypot(f.x - f.ai.goal[0], f.z - f.ai.goal[1]) < 4)));
    if (this.mode === 'raid' && !this.queue.length && !this.foes().length && this.player.st !== 'dead') {
      this.events.push({ k: 'cleared', i: this.raid });
      if (this.raid >= RAIDS.length - 1) { this.mode = 'won'; this.events.push({ k: 'won' }); } else { this.mode = 'rest'; this.restT = 9; const p = this.player; p.hp = Math.min(p.max, p.hp + 40); }
    }
    if (this.mode === 'rest' && ((this.restT -= DT) <= 0 || (input.go && this.restT < 8))) this.startRaid(this.raid + 1);
  }
  private remember(i: Input) { if (i.press) this.buffer = { what: 'attack', t: 0.28 }; if (i.dodge) this.buffer = { what: 'dodge', t: 0.28 }; if (i.kick && this.arts) this.buffer = { what: 'kick', t: 0.28 }; }
  private set(f: Fighter, st: State, dur = 0) { f.st = st; f.t = 0; f.dur = dur; }
  private swing(f: Fighter, atk: Attack) { f.atk = atk; f.hit.clear(); this.set(f, 'wind', atk.wind * (f.team === 1 ? this.tell : 1)); }
  /** How the bow is held: the pull, and the time since it was full. */ get bow() { const p = this.player, on = p.st === 'draw'; return { on, k: on ? p.draw : 0, over: on ? Math.max(0, p.t - BOW.draw) : 0 }; }
  // ---------- player ----------
  /** Tab: the eye goes to the man nearest the mouse; on the same man again, it lets go. When he falls it moves to the next. */
  private eyeOn(p: Fighter, i: Input, aim: number): Fighter | null {
    if (!this.arts) return null; const ok = (f?: Fighter): f is Fighter => !!f && f.team === 1 && f.st !== 'dead' && !f.ai!.leave && (!f.ai!.wait || f.kind === 'abhis' || f.kind === 'alambusha') && Math.hypot(f.x - p.x, f.z - p.z) < 20, pick = (far: number, w: number) => { let b: Fighter | undefined, s = 1e9; for (const f of this.fighters) if (ok(f)) { const d = Math.hypot(f.x - p.x, f.z - p.z), k = d + w * Math.abs(wrap(Math.atan2(f.x - p.x, f.z - p.z) - aim)); if (d < far && k < s) { s = k; b = f; } } return b; };
    if (i.lock) { const b = pick(16, 5); this.lock = b && b.id !== this.lock ? b.id : 0; this.events.push({ k: 'lock', f: this.lock }); } if (!this.lock) return null; let f = this.byId(this.lock); if (!ok(f)) { f = pick(9, 0); this.lock = f?.id ?? 0; if (f) this.events.push({ k: 'lock', f: f.id }); } return f ?? null;
  }
  private playerTick(p: Fighter, i: Input) {
    this.remember(i); if (this.buffer.t > 0) this.buffer.t -= DT; else this.buffer.what = '';
    if (p.st === 'dead') { p.vx = p.vz = 0; return; } if (this.round) { this.circle(p); return; }
    const eye = this.eyeOn(p, i, Math.atan2(i.ax - p.x, i.az - p.z)), w = WEAPONS[p.weapon], aim = eye ? Math.atan2(eye.x - p.x, eye.z - p.z) : Math.atan2(i.ax - p.x, i.az - p.z), len = Math.hypot(i.mx, i.mz), mx = len > 0.01 ? i.mx / Math.max(1, len) : 0, mz = len > 0.01 ? i.mz / Math.max(1, len) : 0;
    if ((p.regenT -= DT) <= 0 && p.st !== 'draw') p.stam = Math.min(100, p.stam + PLAYER.regen * DT * (p.st === 'block' ? 0.4 : 1));
    if ((p.comboT -= DT) <= 0) p.combo = 0; this.answer = Math.max(0, this.answer - DT); this.dash = false;
    const free = p.st === 'move' || p.st === 'block', late = p.st === 'recover' && p.t > p.dur * CANCEL;
    if (i.sheath && (p.st === 'move' || late)) { this.sheath = !this.sheath; this.set(p, 'move'); this.events.push({ k: 'sheath', on: this.sheath }); return; }
    if (this.sheath && (this.buffer.what === 'attack' || i.block || i.weapon >= 0) && p.st !== 'dodge' && p.st !== 'stagger') { this.sheath = false; this.events.push({ k: 'sheath', on: false }); }
    if (i.weapon >= 0 && i.weapon !== p.weapon && (free || late || p.st === 'draw')) { p.weapon = i.weapon; p.combo = 0; p.draw = 0; this.set(p, 'move'); this.events.push({ k: 'weapon', f: p.id }); return; }
    if (this.buffer.what === 'dodge' && (free || p.st === 'recover' || p.st === 'wind' || p.st === 'hold' || p.st === 'draw')) {
      this.buffer.what = ''; if (this.vault) { const o = this.striker(p); if (o) { const a = Math.atan2(p.x - o.x, p.z - o.z), off = wrap(Math.atan2(mx, mz) - a - Math.PI); this.round = { f: o.id, a, d: Math.hypot(p.x - o.x, p.z - o.z), s: len > 0.01 && off > 0.1 ? -1 : 1 }; p.draw = 0; p.atk = null; p.dodgeX = p.dodgeZ = 0; this.set(p, 'dodge', 0.3); p.safe = 0.5; this.slow = 0.3; this.events.push({ k: 'dodge', f: p.id }); return; } }
      if (p.stam < 6) this.events.push({ k: 'tired', f: p.id });
      else { this.spend(p, PLAYER.dodge.stam); const d = len > 0.01 ? Math.atan2(mx, mz) : p.face + Math.PI; p.dodgeX = Math.sin(d); p.dodgeZ = Math.cos(d); if (len > 0.01) p.face = d; p.draw = 0; p.safe = PLAYER.dodge.safe; this.set(p, 'dodge', PLAYER.dodge.t); this.events.push({ k: 'dodge', f: p.id }); return; }
    }
    if (i.attack && p.weapon === 3 && p.st === 'move' && !this.sheath && p.stam > 12 && !this.buffer.what) this.buffer = { what: 'attack', t: 0.1 }; // a held button always pulls the bow
    if (this.buffer.what === 'kick' && (free || late) && !this.sheath) { this.buffer.what = ''; if (p.stam < 4) this.events.push({ k: 'tired', f: p.id }); else { p.face = this.assist(p, aim, KICK.reach + 1); this.held = false; this.swing(p, KICK); return; } }
    if (this.answer > 0 && this.buffer.what === 'attack' && free && ANSWER[p.weapon]) { const o = this.byId(this.asked); this.buffer.what = ''; this.answer = 0; this.held = false; p.face = o ? Math.atan2(o.x - p.x, o.z - p.z) : aim; this.swing(p, ANSWER[p.weapon]!); this.events.push({ k: 'answer', f: p.id }); return; }
    if (this.buffer.what === 'attack' && (free || (p.st === 'recover' && p.t > p.dur * 0.35))) {
      this.buffer.what = '';
      if (p.stam < 4) this.events.push({ k: 'tired', f: p.id });
      else if (w.id === 'bow' && this.ammo < 1) this.events.push({ k: 'empty' });
      else if (w.id === 'bow') { p.draw = 0; this.set(p, 'draw'); this.events.push({ k: 'draw', f: p.id }); }
      else { const n = p.combo % w.light.length; p.face = this.assist(p, aim, w.light[n].reach + w.light[n].lunge * 0.5); const fast = this.arts && i.run && len > 0.3 && Math.hypot(p.vx, p.vz) > PLAYER.speed * 1.15; this.swing(p, fast ? { ...w.light[n], lunge: w.light[n].lunge + 2.6, dmg: Math.round(w.light[n].dmg * 1.3), poise: w.light[n].poise + 14 } : w.light[n]); this.held = i.attack; return; }
    }
    let speed = 0, face = aim, rate = 16;
    if (p.st === 'move' || late) { speed = PLAYER.speed * (this.sheath ? 1.06 : w.speed) * this.pace; if (late && len > 0.3) this.set(p, 'move'); if (i.block && p.stam > 5 && w.id !== 'bow' && p.st === 'move') { this.set(p, 'block'); }
      const fight = !!eye || this.foes().some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 11) || p.comboT > 0 || this.alarm; if (this.arts) { if (p.stam < 2) this.spent = true; else if (p.stam > 30 || !i.run) this.spent = false; if (i.run && len > 0.3 && !this.spent && p.st === 'move' && this.pace >= 0.9) { this.dash = true; speed *= 1.42; if (fight) { p.stam = Math.max(0, p.stam - 15 * DT); p.regenT = 0.25; face = Math.atan2(mx, mz); rate = 13; } } } if (this.dash) { if (!fight) face = Math.atan2(mx, mz); } else if (!fight && len > 0.05) { face = Math.atan2(mx, mz); rate = 12; } else if (!fight && len <= 0.05) { rate = 7; } }
    else if (p.st === 'block') { speed = PLAYER.speed * 0.42; if (!i.block || w.id === 'bow') this.set(p, 'move'); }
    else if (p.st === 'draw') {
      speed = PLAYER.speed * 0.4; p.draw = Math.min(1, p.draw + DT / BOW.draw); if (p.draw >= 1 && p.draw - DT / BOW.draw < 1 && p.t < BOW.draw + DT * 1.5) this.events.push({ k: 'charged', f: p.id });
      p.regenT = 0.2; if (p.draw >= 1) p.stam = Math.max(0, p.stam - 5 * DT);
      if (i.block) { p.draw = 0; this.set(p, 'move'); }
      else if (!i.attack && p.t > BOW.min) { const k = p.draw, over = p.t - BOW.draw, best = k >= 1 && sweet(over); p.face = this.assist(p, aim, 30, best ? 0.1 : 0.07) + tremble(over, this.time); if (best) this.events.push({ k: 'best', f: p.id }); this.shoot(p, p.face, k, lerp(BOW.dmg[0], BOW.dmg[1], k * k) * (best ? 1.4 : 1) * TIER[this.gear.tier[3]], lerp(BOW.speed[0], BOW.speed[1], k), lerp(BOW.range[0], BOW.range[1], k)); this.spend(p, BOW.stam); this.ammo--; p.draw = 0; p.atk = w.heavy; p.comboT = 1.2; this.set(p, 'recover', w.heavy.rec); }
    } else if (p.st === 'wind') { rate = 7;
      // a tap releases at once; keeping the button down turns the same swing into a heavy one
      if (!i.attack) this.held = false;
      if (p.t >= p.dur) { if (!this.held) this.release(p); else if (p.t >= 0.18) { this.big = this.arts && p.combo >= 2 && w.chain ? w.chain : w.heavy; if (this.big === w.chain) this.events.push({ k: 'chain', f: p.id }); this.set(p, 'hold', this.big.wind); } } }
    else if (p.st === 'hold') { rate = 8; speed = PLAYER.speed * 0.22; const was = p.t - DT < p.dur; if (p.t >= p.dur && was) { p.atk = this.big ?? w.heavy; this.events.push({ k: 'charged', f: p.id }); } if (!i.attack || p.t > p.dur + 1.1) { p.face = this.assist(p, aim, p.atk!.reach + p.atk!.lunge * 0.4); this.release(p); } }
    if (p.st === 'move' || p.st === 'block' || p.st === 'draw' || p.st === 'hold' || p.st === 'wind') p.face = turn(p.face, face, rate * DT);
    const sp = p.st === 'dodge' ? 0 : speed, acc = 1 - Math.exp(-DT * (len > 0.01 ? 14 : 18)); if (p.st !== 'dodge' && p.st !== 'strike') { p.vx += (mx * sp - p.vx) * acc; p.vz += (mz * sp - p.vz) * acc; }
    if (p.st === 'move' && this.mode === 'training' && this.step_ === 0) this.progress(0, Math.hypot(p.vx, p.vz) * DT);
  }
  private held = false;
  /** Who is about to strike the player, late enough for father's move. */
  striker(p: Fighter) { let b: Fighter | null = null, bd = 9; for (const f of this.fighters) { if (f.team !== 1 || !f.atk || f.kind === 'archer' || f.kind === 'wheel' || !((f.st === 'wind' && f.dur - f.t < this.vaultT) || (f.st === 'strike' && !f.hit.has(p.id)))) continue; const d = Math.hypot(f.x - p.x, f.z - p.z); if (d < Math.min(bd, f.atk.reach + f.atk.lunge * 0.55 + 0.7) && Math.abs(wrap(Math.atan2(p.x - f.x, p.z - f.z) - f.face)) < 1.4) { bd = d; b = f; } } return b; }
  /** Round him in three tenths of a second, and there is his back. */
  private circle(p: Fighter) { const q = this.round!, o = this.byId(q.f); if (!o || o.st === 'dead' || p.st !== 'dodge') { this.round = null; return; } const k = Math.min(1, (p.t + DT) / p.dur), e = k * k * (3 - 2 * k), a = q.a + q.s * Math.PI * 0.94 * e, d = lerp(Math.max(q.d, 1.15), 1.35, e), x = o.x + Math.sin(a) * d, z = o.z + Math.cos(a) * d; p.vx = (x - p.x) / DT; p.vz = (z - p.z) / DT; p.x = x; p.z = z; p.safe = 0.35; p.face = Math.atan2(o.x - x, o.z - z); resolve(p, p.radius); p.vx = p.vz = 0; if (k >= 1) { this.round = null; if (this.buffer.what === 'dodge') this.buffer.what = ''; this.set(p, 'move'); this.stagger(o, o.kind === 'kaal' || o.kind === 'karna' ? 1.15 : 1.6); o.guard = Math.min(o.guard, 0); this.stats.parries++; this.events.push({ k: 'behind', f: o.id, x: o.x, z: o.z }); } }
  private spend(p: Fighter, n: number) { p.stam = Math.max(0, p.stam - n); p.regenT = PLAYER.regenDelay; }
  private release(p: Fighter) { const a = p.atk!; this.spend(p, a.stam); if (a.heavy) p.combo = 0; else if (a.id !== 'kick') p.combo++; p.comboT = 1.0; this.set(p, 'strike', a.active); this.events.push({ k: 'swing', f: p.id, a: a.id }); }
  /** Gentle aim help: turns a near miss into a hit without ever choosing a different target. */
  private assist(p: Fighter, aim: number, reach: number, cone = 0.5) {
    let best = aim, score = cone; for (const f of this.fighters) { if (f.team === 0 || f.team === 3 || f.st === 'dead' || (f.kind === 'target' && cone > 0.1)) continue; const dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz); if (d > reach + f.radius) continue; const off = Math.abs(wrap(Math.atan2(dx, dz) - aim)); if (off < score) { score = off; best = Math.atan2(dx, dz); } } return score === cone ? this.sight?.(p, aim, reach, cone) ?? best : best;
  }
  private shoot(f: Fighter, face: number, power: number, dmg: number, speed: number, range: number) {
    const s = Math.sin(face), c = Math.cos(face), life = range / speed; this.arrows.push({ id: this.nextId++, x: f.x + s * 0.7, z: f.z + c * 0.7, vx: s * speed, vz: c * speed, h: 1.5, vh: 4.9 * life - 1.45 / life, left: life, dmg, team: f.team, from: f.id, power }); this.events.push({ k: 'loose', f: f.id });
  }
  // ---------- raiders ----------
  private assignTokens() {
    const p = this.player, help = this.fighters.filter((f) => f.team === 3 && !f.down).length, max = help + (this.mode === 'raid' ? RAIDS[this.raid].tokens : this.mode === 'life' ? this.tokens : 1); let used = 0; const want: Fighter[] = [];
    for (const f of this.fighters) if (f.ai && f.team === 1 && f.st !== 'dead' && f.kind !== 'archer') { if (f.ai.token) used++; else if (f.ai.alert && f.ai.cool <= 0 && f.st !== 'stagger') want.push(f); }
    if (p.st === 'dead') return; want.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); if (this.crowd) { used = 0; for (const f of this.fighters) if (f.ai?.token && f.st !== 'dead' && f.ai.mark === p.id) used++; for (const f of want) if (f.ai!.mark !== p.id) f.ai!.token = true; else if (used < this.tokens) { f.ai!.token = true; used++; } return; } for (const f of want) if (used < max) { f.ai!.token = true; used++; }
  }
  /** Who a raider goes for: whoever is nearest and still standing. */
  private target(f: Fighter) { const p = this.player; if (f.kind === 'student') return p; if (f.ai!.prey) { const o = this.byId(f.ai!.prey); if (o && !o.down && Math.hypot(p.x - f.x, p.z - f.z) > 2.6) { f.ai!.mark = o.id; return o; } } let full = false; if (this.crowd && f.ai!.mark !== p.id) { let n = 0; for (const o of this.fighters) if (o.team === 1 && o.st !== 'dead' && o.ai!.mark === p.id) n++; full = n >= this.crowd; } let best = p, bd = p.st === 'dead' || full ? (full ? 60 : 1e9) : Math.hypot(p.x - f.x, p.z - f.z) - (f.ai!.mark === p.id ? 1.2 : 0); for (const o of this.fighters) if (o.team === 3 && !o.down && o.st !== 'dead' && o.kind !== 'agni') { const d = Math.hypot(o.x - f.x, o.z - f.z) - (f.ai!.mark === o.id ? 1.2 : 0); if (d < bd) { bd = d; best = o; } } f.ai!.mark = best.id; return best; }
  /** Villagers: hold a place, and close with any raider who comes near it. */
  private allyTick(f: Fighter) {
    const ai = f.ai!, def = ai.def, slow = (k = 0.85) => { f.vx *= k; f.vz *= k; }; ai.cool -= DT; ai.pathT -= DT; if (f.st === 'stagger' || f.st === 'recover' || f.st === 'strike') { slow(f.st === 'stagger' ? 0.85 : 0.9); return; }
    let e: Fighter | null = null, bd = this.crowd ? 40 : 26; for (const o of this.fighters) if (o.team === 1 && o.st !== 'dead' && o.kind !== 'student' && !o.ai!.wait && !o.ai!.leave && (!ai.post || Math.hypot(o.x - ai.post[0], o.z - ai.post[1]) < ai.post[2]) && (o.ai!.alert || Math.hypot(o.x - f.x, o.z - f.z) < 13)) { const d = Math.hypot(o.x - f.x, o.z - f.z) - (ai.mark === o.id ? 1.5 : 0); if (d < bd) { bd = d; e = o; } } ai.mark = e?.id ?? 0; ai.alert = !!e;
    if (!e) { const [x, z] = ai.goal, d = Math.hypot(x - f.x, z - f.z); if (d > 1.6) this.walk(f, x, z, def.speed * 0.8); else slow(); if (f.st === 'wind') this.set(f, 'move'); return; }
    const dx = e.x - f.x, dz = e.z - f.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz), a = def.attacks[0]; if (f.st === 'wind') { slow(); if (f.t < f.dur * 0.75) f.face = turn(f.face, to, def.turn * DT); if (def.bow && f.t >= f.dur) { this.shoot(f, f.face + this.rng.range(-0.03, 0.03), 0.7, a.dmg, 27, 27); this.done(f, a); return; } if (f.t >= f.dur) { this.set(f, 'strike', a.active); this.events.push({ k: 'swing', f: f.id, a: a.id }); } return; }
    if (!e.ai!.alert && d < 9) this.alert(e); if ((ai.dirT -= DT) <= 0) { ai.dirT = this.rng.range(1.2, 3); if (this.rng.next() < 0.5) ai.dir *= -1; }
    if (def.bow) { const see = d < 22 && seeLine(f.x, f.z, e.x, e.z); if (d < 5) this.steer(f, to + Math.PI + 0.4 * ai.dir, def.speed, to); else if (!see || d > 16) this.walk(f, e.x, e.z, def.speed); else { slow(); f.face = turn(f.face, to, def.turn * DT); } if (see && ai.cool <= 0 && d > 3) this.swing(f, a); return; }
    const go = a.reach + a.lunge * 0.3; if (ai.cool <= 0 && d < go && Math.abs(wrap(to - f.face)) < 0.5 && clear(f.x, f.z, e.x, e.z)) this.swing(f, a); else if (ai.cool <= 0 || d > def.near + 2) this.walk(f, e.x, e.z, def.speed, d < 8 ? to : undefined); else this.steer(f, to + (1.57 + (d < def.near ? 0.9 : -0.4)) * ai.dir, def.speed * 0.45, to);
  }
  private foeTick(f: Fighter) {
    const ai = f.ai!, def = ai.def, p = this.target(f), dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz); ai.cool -= DT; ai.pathT -= DT;
    if (ai.leave) { if (f.kind === 'student') this.walk(f, -19, -8, def.speed); else this.walk(f, ai.goal[0], ai.goal[1], def.speed * 1.1); return; }
    if (!ai.alert && ai.led) return;
    if (!ai.alert) {
      const seen = f.kind === 'student' || (p.st !== 'dead' && d < (this.cover && p.team === 0 ? 2.2 : this.env.sight * (Math.abs(wrap(to - f.face)) < 1.2 ? 1 : 0.1)) && (d < 6 || seeLine(f.x, f.z, p.x, p.z)));
      if (seen || f.hp < f.max) { this.alert(f); for (const o of this.foes()) if (!o.ai!.alert && Math.hypot(o.x - f.x, o.z - f.z) < 13) this.alert(o); }
      else { if (f.st === 'move') { const [gx, gz] = ai.goal; if (Math.hypot(f.x - gx, f.z - gz) < (this.mode === 'life' ? 1.6 : 4)) { ai.there = true; f.vx *= 0.9; f.vz *= 0.9; if (!ai.still) f.face += DT * 0.8 * ai.dir; } else { ai.there = false; this.walk(f, gx, gz, def.speed * ai.rush); } } return; }
    }
    if (this.mode === 'life' && !this.crowd && f.kind !== 'student' && d > 36 && f.st === 'move') { ai.alert = false; ai.token = false; f.hp = Math.max(f.hp, f.max); return;
    }
    const slow = (k = 0.85) => { f.vx *= k; f.vz *= k; };
    if (f.st === 'stagger') { slow(); return; } if (f.st === 'dodge') return;
    if (f.st === 'wind') {
      slow(); const a = f.atk!; if (f.t < f.dur * 0.72) f.face = turn(f.face, this.lead(f, p, to, d), def.turn * DT * 1.2);
      if (f.t >= f.dur) { if (f.kind === 'archer') { const spread = 0.02 + 0.07 * this.env.sky.rain + 0.05 * this.env.sky.dust; this.shoot(f, f.face + this.rng.range(-spread, spread), 0.6, a.dmg, 21, 27); this.done(f, a); } else { this.set(f, 'strike', a.active); this.events.push({ k: 'swing', f: f.id, a: a.id }); } }
      return;
    }
    if (f.st === 'strike' || f.st === 'recover') { slow(0.9); return; }
    if (p.st === 'dead') { slow(); if (f.st === 'block') this.set(f, 'move'); return; }
    if ((ai.dirT -= DT) <= 0) { ai.dirT = this.rng.range(1.2, 3); if (this.rng.next() < 0.45) ai.dir *= -1; }
    if (f.kind === 'archer') {
      const see = d < 24 && seeLine(f.x, f.z, p.x, p.z), shooting = this.fighters.filter((o) => o.kind === 'archer' && o.st === 'wind').length;
      if (d < 6) this.steer(f, to + Math.PI + 0.5 * ai.dir, def.speed, to); else if (!see || d > 17) this.walk(f, p.x, p.z, def.speed); else this.steer(f, to + 1.57 * ai.dir, def.speed * 0.4, to);
      if (see && ai.cool <= 0 && d > 4 && shooting < 2) this.start(f, def.attacks[0]); return;
    }
    const guard = !!def.guard, wantBlock = guard && f.guard > 0 && d < 9; if (wantBlock && f.st === 'move') this.set(f, 'block'); if (!wantBlock && f.st === 'block') this.set(f, 'move');
    if (ai.token) {
      const a = def.attacks[guard ? (d < 1.9 ? 1 : 0) : 0], go = a.reach + a.lunge * 0.32;
      if (d < go && Math.abs(wrap(to - f.face)) < 0.45 && clear(f.x, f.z, p.x, p.z)) this.start(f, def.attacks.length > 2 ? def.attacks[this.rng.next() < 0.45 ? 0 : f.hp < f.max * 0.6 && this.rng.next() < 0.5 ? 2 : 1] : (f.kind === 'bandit' || f.kind === 'chapal' || f.kind === 'naqab' || f.kind === 'abhis') && this.rng.next() < 0.35 ? def.attacks[1] ?? a : a);
      else if (d < 1.2) { slow(); f.face = turn(f.face, to, def.turn * DT); } else this.walk(f, p.x, p.z, def.speed, to);
    } else if (d > def.near + 2.2) this.walk(f, p.x, p.z, def.speed, d < 9 ? to : undefined);
    else { const out = d < def.near - 0.6 ? 1.1 : d > def.near + 0.8 ? -0.6 : 0; this.steer(f, to + (1.57 + out * 0.8) * ai.dir, def.speed * 0.46, to); }
  }
  /** Holds a man still for some seconds: blinded, or thrown off his feet. */ stun(f: Fighter, t: number) { this.stagger(f, t); }
  /** A quick step out of reach, for foes who know how. */
  hop(f: Fighter, dir: number) { if (f.st !== 'move' && f.st !== 'block') return false; f.dodgeX = Math.sin(dir); f.dodgeZ = Math.cos(dir); f.safe = 0.26; f.ai!.token = false; this.set(f, 'dodge', 0.4); this.events.push({ k: 'dodge', f: f.id }); return true; }
  private lead(f: Fighter, p: Fighter, to: number, d: number) { if (f.kind !== 'archer') return to; const t = (d / 21) * 0.75; return Math.atan2(p.x + p.vx * t - f.x, p.z + p.vz * t - f.z); }
  alert(f: Fighter) { f.ai!.alert = true; f.ai!.cool = this.rng.range(0.2, 0.9); this.events.push({ k: 'alert', f: f.id }); }
  private start(f: Fighter, a: Attack) { this.swing(f, a); this.events.push({ k: f.kind === 'archer' ? 'draw' : 'windup', f: f.id }); }
  private done(f: Fighter, a: Attack) { this.set(f, 'recover', a.rec); const ai = f.ai; if (ai) { ai.token = false; ai.cool = a.rec + this.rng.range(...ai.def.cool); } }
  walk(f: Fighter, x: number, z: number, speed: number, look?: number) {
    const ai = f.ai!; let tx = x, tz = z;
    if (!clear(f.x, f.z, x, z)) {
      if (ai.pathT <= 0 || (Math.hypot(ai.gx - x, ai.gz - z) > 3 && ai.pathT < 0.5)) { ai.path = route(f.x, f.z, x, z); ai.pathT = 0.8 + this.rng.next() * 0.5; ai.gx = x; ai.gz = z; }
      while (ai.path.length > 1 && Math.hypot(ai.path[0][0] - f.x, ai.path[0][1] - f.z) < 0.7) ai.path.shift(); if (ai.path.length) [tx, tz] = ai.path[0];
    } else ai.path.length = 0;
    const a = Math.atan2(tx - f.x, tz - f.z); this.steer(f, a, speed, look ?? a);
  }
  private steer(f: Fighter, dir: number, speed: number, look: number) {
    let x = Math.sin(dir), z = Math.cos(dir); for (const o of this.fighters) if (o !== f && o.team === f.team && o.st !== 'dead') { const dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz); if (d < 1.9 && d > 0.01) { const k = (1.9 - d) * 0.8; x += (dx / d) * k; z += (dz / d) * k; } }
    const l = Math.hypot(x, z) || 1, sp = f.st === 'block' ? speed * 0.72 : speed, k = 1 - Math.exp(-DT * 9); f.vx += ((x / l) * sp - f.vx) * k; f.vz += ((z / l) * sp - f.vz) * k; f.face = turn(f.face, look, f.ai!.def.turn * DT);
  }
  // ---------- shared ----------
  private common(f: Fighter) {
    f.t += DT; f.safe = Math.max(0, f.safe - DT); f.staggerSafe = Math.max(0, f.staggerSafe - DT); f.flash = Math.max(0, f.flash - DT * 6);
    if ((f.poiseT -= DT) <= 0) f.poise = f.poiseMax; if (f.balMax) { if (f.st !== 'stagger') f.broke = 0; else f.broke = Math.max(0, f.broke - DT); if ((f.balT -= DT) <= 0 && !f.broke) f.bal = Math.min(f.balMax, f.bal + BREAK.back * DT); }
    if (f.st === 'dead') { f.gone += f.team === 1 ? DT : 0; f.vx = f.vz = 0; }
    if (f.st === 'dodge') { const v = (PLAYER.dodge.dist / PLAYER.dodge.t) * 1.35 * (1 - 0.52 * (f.t / f.dur)); f.vx = f.dodgeX * v; f.vz = f.dodgeZ * v; if (f.t >= f.dur) { this.set(f, 'move'); this.progress(3); } }
    if (f.st === 'strike') {
      const a = f.atk!, v = a.lunge / Math.max(a.active, 0.1) * 0.62; f.vx = Math.sin(f.face) * v; f.vz = Math.cos(f.face) * v; 
      const near = this.fighters.some((o) => o !== f && o.st !== 'dead' && o.team !== f.team && !(f.team % 3 === 0 && o.team % 3 === 0) && Math.hypot(o.x - f.x, o.z - f.z) < o.radius + f.radius + 0.35 && Math.abs(wrap(Math.atan2(o.x - f.x, o.z - f.z) - f.face)) < 1); if (near) f.vx = f.vz = 0;
      this.sweep(f, a); if (f.t >= f.dur && f.st === 'strike') { if (a.arc >= 360) this.events.push({ k: 'slam', f: f.id, x: f.x + Math.sin(f.face) * 0.9, z: f.z + Math.cos(f.face) * 0.9, r: a.reach }); if (f.ai) this.done(f, a); else this.set(f, 'recover', a.rec); if (f.kind === 'danav' && !f.hit.has(this.player.id)) { this.stagger(f, 3.3); f.ai!.stuck = true; this.events.push({ k: 'stuck', f: f.id, x: f.x, z: f.z }); } }
    }
    if (f.st === 'recover' && f.t >= f.dur) this.set(f, 'move');
    if (f.st === 'stagger' && f.t >= f.dur) { this.set(f, 'move'); if (f.ai) f.ai.stuck = false; if (f.down) { f.down = false; f.hp = Math.round(f.max * 0.45); this.events.push({ k: 'up', f: f.id, x: f.x, z: f.z }); } if (f.ai?.def.guard && f.guard <= 0) f.guard = f.ai.def.guard; }
    if (f.team === 2) return;
    const decay = Math.exp(-DT * 9); f.x += (f.vx + f.kx) * DT; f.z += (f.vz + f.kz) * DT; f.kx *= decay; f.kz *= decay; resolve(f, f.radius);
  }
  private sweep(f: Fighter, a: Attack) {
    for (const o of this.fighters) {
      if (o.team === f.team || o.st === 'dead' || o.down || o.kind === 'target' || f.hit.has(o.id) || (f.team !== 0 && o.team === 2) || (f.team % 3 === 0 && o.team % 3 === 0)) continue; const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz); if (d > a.reach + o.radius) continue;
      const slack = Math.atan2(o.radius, Math.max(d, 0.3)); if (a.arc < 360 && d > 0.5 && Math.abs(wrap(Math.atan2(dx, dz) - f.face)) > (a.arc * Math.PI) / 360 + slack) continue; if (!seeLine(f.x, f.z, o.x, o.z)) continue;
      f.hit.add(o.id); this.land(f, o, a.dmg, a.poise, a.knock, dx / (d || 1), dz / (d || 1), !!a.breaks, !!a.heavy, false); if (f.st !== 'strike') return;
    }
  }
  private land(by: Fighter | undefined, o: Fighter, dmg: number, poise: number, knock: number, nx: number, nz: number, breaks: boolean, heavy: boolean, arrow: boolean) {
    const id = by?.id ?? 0; if (o.safe > 0) { if (o.st === 'dodge') this.events.push({ k: 'evade', f: o.id }); return; }
    const mid = { x: o.x - nx * o.radius, z: o.z - nz * o.radius };
    if (o.team === 2) { this.events.push({ k: 'hit', f: o.id, by: id, dmg: Math.round(dmg), heavy, x: mid.x, z: mid.z, dx: nx, dz: nz, back: false }); o.flash = 1; if (o.kind === 'dummy') { const w = this.player.weapon; if (w === 0) this.progress(heavy ? 2 : 1); if (w === 2) this.progress(4); if (w === 1 && heavy) this.progress(5); } else this.progress(6); if (!arrow) this.stop = heavy ? 0.07 : 0.035; return; }
    if (o.team === 0) dmg *= this.hurt * (1 - ARMOUR[this.gear.armour]) * (by?.ai ? 1 + 0.7 * (by.max / by.ai.def.hp - 1) : 1); else if (by?.team === 0 && !arrow) dmg *= TIER[this.gear.tier[this.player.weapon]];
    const front = Math.abs(wrap(Math.atan2(-nx, -nz) - o.face)) < 1.25;
    if (o.kind === 'danav' && !(o.st === 'stagger' && !front)) { o.hp = Math.max(o.floor, 1, o.hp - dmg * 0.05); this.events.push({ k: 'block', f: o.id, by: id, ...mid }); this.stop = 0.04; if (by && !arrow) { by.kx -= nx * 4; by.kz -= nz * 4; } return; } // stone in front: only the back is soft, and only while his mace is stuck
    if (this.ward && by?.team === 0 && !arrow && front && o.st !== 'stagger' && this.ward(o)) { if (by.atk?.id === 'kick') { this.events.push({ k: 'guardbreak', f: o.id, by: id, ...mid }); this.stagger(o, 1.2); this.stop = 0.07; return; } this.events.push({ k: 'ward', f: o.id, ...mid }, { k: 'block', f: o.id, by: id, ...mid }); this.stop = 0.05; by.kx -= nx * 5; by.kz -= nz * 5; if (o.ai) o.ai.cool = Math.min(o.ai.cool, 0.1); return; }
    if (o.st === 'block' && front && !(o.team === 0 && by?.atk?.red)) {
      if (o.team === 0) {
        if (o.t < this.parry) { this.events.push({ k: 'parry', f: o.id, by: id, ...mid }); this.stats.parries++; o.stam = Math.min(100, o.stam + 22); o.t = 0; this.stop = 0.09; this.slow = 0.28; this.progress(7); if (this.arts && by && !arrow) { this.answer = 0.9; this.asked = by.id; } if (by && !arrow) { this.stagger(by, 1.35); by.guard = Math.min(by.guard, 0); if (by.balMax) { by.balT = BREAK.wait; if ((by.bal -= BREAK.parry) <= 0) this.unbalance(by); } } return; } if (by?.balMax && !arrow) { by.balT = BREAK.wait; by.bal = Math.max(1, by.bal - BREAK.block); }
        if (breaks) dmg *= 3; o.stam -= dmg * 1.35; o.regenT = PLAYER.regenDelay; o.kx += nx * knock * 0.6; o.kz += nz * knock * 0.6; this.progress(7);
        if (o.stam <= 0) { o.stam = 0; this.events.push({ k: 'guardbreak', f: o.id, by: id, ...mid }); this.stagger(o, 0.8); o.hp -= dmg * (breaks ? 0.2 : 0.4); } else { o.hp = Math.max(o.floor, o.hp - dmg * 0.12); this.events.push({ k: 'block', f: o.id, by: id, ...mid }); this.stop = 0.04; }
        if (o.hp <= 0) this.kill(o, nx, nz); return;
      }
      o.guard -= breaks ? 999 : poise * (arrow ? 0.55 : 0.62);
      if (o.guard <= 0) { this.events.push({ k: 'guardbreak', f: o.id, by: id, ...mid }); this.stagger(o, 1.7); if (o.balMax) this.unbalance(o); o.hp -= breaks ? dmg * 0.45 : 0; o.kx += nx * knock; o.kz += nz * knock; this.stop = 0.08; if (o.hp <= 0) this.kill(o, nx, nz); }
      else { this.events.push({ k: 'block', f: o.id, by: id, ...mid }); this.stop = 0.04; if (by && !arrow) { by.kx -= nx * 3; by.kz -= nz * 3; } }
      return;
    }
    if (o.team === 3 && (o.down || o.safe > 0)) return; const end = o.broke > 0 && by?.team === 0 && !arrow, back = o.team === 1 && o.ai !== null && !o.ai.alert, k = end ? BREAK.finish : back ? (arrow ? 1.3 : 1.75) : o.st === 'stagger' && o.team === 1 ? 1.3 : 1; dmg = Math.round(dmg * k);
    if (o.kind !== 'student') { o.hp -= dmg; if (o.floor && o.hp < o.floor) o.hp = o.floor; } o.flash = 1; o.kx += nx * knock; o.kz += nz * knock; if (o.team === 0) this.stats.hitsTaken++; o.poise -= poise; o.poiseT = 2.6; if (end) { o.broke = 0; o.bal = o.balMax; heavy = true; knock *= 1.8; this.events.push({ k: 'finish', f: o.id, x: o.x, z: o.z }); this.slow = Math.max(this.slow, 0.3); o.kx += nx * 4; o.kz += nz * 4; }
    this.events.push({ k: 'hit', f: o.id, by: id, dmg, heavy: heavy || back, ...mid, dx: nx, dz: nz, back }); if (by?.team !== 3 && o.team !== 3) this.stop = heavy ? 0.085 : o.team === 0 ? 0.06 : 0.045;
    if (o.ai && !o.ai.alert) this.alert(o);
    if (o.hp > 0 && o.balMax && !end && !o.broke && o.ai?.alert) { o.balT = BREAK.wait; o.bal -= poise * (by?.team === 3 ? 0.25 : arrow ? 0.7 : 1); if (o.bal <= 0) { this.unbalance(o); return; } }
    if (o.hp > 0 && by?.team === 0 && !arrow && this.player.weapon === 2 && o.st === 'wind' && !o.atk?.red && o.poiseMax < 60 && Math.hypot(o.x - by.x, o.z - by.z) > 1.9) { this.stagger(o, 0.5); return; } // the long spear stops a man before he comes near
    if (o.hp <= 0) this.kill(o, nx, nz); else if (end) this.stagger(o, 0.9); else if (o.poise <= 0 && !(o.staggerSafe > 0) && !(o.team === 1 && !heavy && !arrow && o.st === 'wind' && o.t > o.dur * 0.6)) { // a raider who has committed to a swing can only be stopped by a heavy blow
      o.poise = o.poiseMax; this.stagger(o, o.team === 0 ? 0.32 : heavy ? 0.75 : 0.42); if (o.team === 0) { o.safe = 0.55; o.staggerSafe = 0.9; } }
  }
  /** A blow that comes from no one in the list: a simple soldier, a falling spear, a horse at full speed. */ strike(o: Fighter, dmg: number, nx: number, nz: number, poise = 12, knock = 4, breaks = false) { const h = o.hp; this.land(undefined, o, dmg, poise, knock, nx, nz, breaks, poise > 30, false); return o.hp < h; }
  /** An arrow of the enemy that no fighter shot. */ dart(x: number, z: number, face: number, dmg: number, speed: number, range: number, h = 1.9) { const life = range / speed; this.arrows.push({ id: this.nextId++, x, z, vx: Math.sin(face) * speed, vz: Math.cos(face) * speed, h, vh: 4.9 * life - (h - 0.05) / life, left: life, dmg, team: 1, from: 0, power: 0.7 }); }
  private stagger(f: Fighter, t: number) { if (f.st === 'dead') return; f.atk = null; f.draw = 0; this.set(f, 'stagger', t); if (f.ai) { f.ai.token = false; f.ai.cool = Math.max(f.ai.cool, 0.35); } }
  /** He has lost his balance: he stands open for a moment, and one blow goes right through. */
  private unbalance(f: Fighter) { f.bal = 0; f.broke = BREAK.open; this.stagger(f, BREAK.open); this.events.push({ k: 'broken', f: f.id, x: f.x, z: f.z }); this.stop = Math.max(this.stop, 0.07); }
  /** Run over by cattle. */ trample(f: Fighter, dx: number, dz: number) { if (f.st === 'dead' || f.safe > 0) return; const d = Math.hypot(dx, dz) || 1; f.hp = 0; f.kx = (dx / d) * 9; f.kz = (dz / d) * 9; this.events.push({ k: 'hit', f: f.id, by: 0, dmg: 60, heavy: true, x: f.x, z: f.z, dx: dx / d, dz: dz / d, back: false }); this.kill(f, dx / d, dz / d); }
  private kill(f: Fighter, dx: number, dz: number) {
    if (f.team === 3) { f.hp = 1; f.down = true; f.atk = null; this.set(f, 'stagger', 8); this.events.push({ k: 'down', f: f.id, x: f.x, z: f.z }); return; }
    if (f.team === 1 && this.mercy?.(f)) { f.hp = 1; f.st = 'dead'; f.gone = 99; f.atk = null; this.stats.kills++; this.slow = 0.9; this.events.push({ k: 'yield', f: f.id, x: f.x, z: f.z }); return; }
    if (f.team === 0 && f.floor) { f.hp = f.floor; return; }
    f.hp = 0; f.atk = null; f.draw = 0; this.set(f, 'dead'); this.events.push({ k: 'die', f: f.id, x: f.x, z: f.z, dx, dz }); if (f.ai) f.ai.token = false;
    if (f.team === 1) { this.stats.kills++; if (this.rng.next() < (this.player.hp < 45 ? 0.55 : 0.28)) { const m = { x: f.x + this.rng.range(-0.6, 0.6), z: f.z + this.rng.range(-0.6, 0.6) }; resolve(m, 0.4); this.fruit.push({ id: this.nextId++, ...m, t: 0 }); this.events.push({ k: 'fruit', ...m }); } if (this.mode === 'life' && f.kind !== 'student') this.drop('coin', this.rng.pick([3, 4, 5, 6, 7]) + (f.kind === 'shield' ? 4 : 0), f.x, f.z); if (!this.queue.length && !this.waves.length && !this.foes().length) this.slow = 0.7; }
    else { this.mode = 'lost'; this.stats.falls++; this.slow = 0.9; this.events.push({ k: 'lost' }); }
  }
  private separate() {
    const F = this.fighters; for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) { const a = F[i], b = F[j]; if (a.st === 'dead' || b.st === 'dead' || (a.team === 2 && b.team === 2)) continue; if (a.st === 'dodge' && b.team === 1) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), m = a.radius + b.radius; if (d >= m) continue; const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0, o = m - d, wa = b.team === 2 ? 1 : a.team === 2 ? 0 : 0.5; a.x -= nx * o * wa; a.z -= nz * o * wa; b.x += nx * o * (1 - wa); b.z += nz * o * (1 - wa); resolve(a.team === 2 ? b : a, (a.team === 2 ? b : a).radius); }
  }
  private arrowsTick() {
    const drift = this.env.sky.wind > 0.7 ? (this.env.sky.wind - 0.7) * 5 : 0;
    this.arrows = this.arrows.filter((a) => {
      a.vx += (drift + (a.team === 0 ? this.gust : 0)) * DT; const n = 2; for (let s = 0; s < n; s++) {
        a.x += (a.vx * DT) / n; a.z += (a.vz * DT) / n; a.vh -= (9.8 * DT) / n; a.h = Math.max(0.02, a.h + (a.vh * DT) / n); a.left -= DT / n;
        for (const f of this.fighters) { if (f.team === a.team || f.st === 'dead' || f.down || (a.team !== 0 && f.team === 2) || (a.team % 3 === 0 && f.team % 3 === 0) || a.h > 2.1) continue; if (Math.hypot(f.x - a.x, f.z - a.z) > f.radius + 0.12) continue; const l = Math.hypot(a.vx, a.vz); if (f.safe > 0) { if (f.st === 'dodge') this.events.push({ k: 'evade', f: f.id }); continue; } if (f.team === 2) this.events.push({ k: 'stick', x: a.x, z: a.z, h: a.h, vx: a.vx, vz: a.vz, target: true }); this.land(this.byId(a.from), f, a.dmg, a.team === 0 ? 10 + 26 * a.power : 12, 3 * a.power + 1, a.vx / l, a.vz / l, false, a.power > 0.97, true); return false; }
        if (a.left <= 0 || hitsTall(a.x, a.z)) { if (this.mode === 'life' && a.team === 0 && this.rng.next() < 0.7) this.drop('arrow', 1, a.x, a.z); this.events.push({ k: 'stick', x: a.x, z: a.z, h: a.left <= 0 ? 0.05 : a.h, vx: a.vx, vz: a.vz, target: false }); return false; }
      } return true;
    });
  }
  drop(kind: Loot['kind'], n: number, x: number, z: number) { const m = { x: x + this.rng.range(-0.7, 0.7), z: z + this.rng.range(-0.7, 0.7) }; resolve(m, 0.4); this.loot.push({ id: this.nextId++, kind, n, ...m, t: 0 }); if (this.loot.length > 60) this.loot.shift(); }
  private lootTick() { const p = this.player; if (this.loot.length) this.loot = this.loot.filter((l) => { l.t += DT; if (p.st !== 'dead' && l.t > 0.4 && Math.hypot(p.x - l.x, p.z - l.z) < 1.25) { if (l.kind === 'arrow') this.ammo += l.n; this.events.push({ k: 'loot', what: l.kind, n: l.n, x: l.x, z: l.z }); return false; } return l.t < 90; }); }
  private fruitTick() { const p = this.player; this.fruit = this.fruit.filter((m) => { m.t += DT; if (p.st !== 'dead' && p.hp < p.max && Math.hypot(p.x - m.x, p.z - m.z) < 1.15) { p.hp = Math.min(p.max, p.hp + 22); this.events.push({ k: 'heal', x: m.x, z: m.z }); return false; } return m.t < 40; }); }
  get tired() { return clamp(this.player.stam / 100, 0, 1); }
}

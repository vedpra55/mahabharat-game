import { DT, Sim, type Ev, type Input } from './sim';
import { RAIDS, WEAPONS } from './data';
import { type Weather, WEATHERS } from './env';
import { Rng, clamp, turn } from './rng';
import { CAMP, GURU, HERBS, HOUSE, HOUSES, LOST, PASTURE, PEN, RAID_FROM, TORCHES, inPen } from './world';
import { clear, isBlocked, resolve, route, seeLine } from './nav';
import { ARMOURS, GRADES, IDS, ITEMS, SHOPS, WEAPON_NAMES, buyPrice, newShop, restock, sellPrice, type ItemId, type Shop, type ShopId } from './goods';
import { EXTRAS, PEOPLE, isExtra, slotAt, type Act, type PersonDef, type Slot, type Who } from './people';
import { bark, hub, nervous, type Speaker } from './talk';
import { JOBS, JOB_IDS, type JobId } from './jobs';
import { Talk, nameOf, standing, type Item } from './scene';
import { NO_RAID, Story, type Spot } from './story';
import { CHATTER } from './chatter';
import type { AllyKind, FoeKind } from './data';

export interface Person { id: Who; def: PersonDef; x: number; z: number; vx: number; vz: number; face: number; act: Act | 'walk'; slot: Slot; tx: number; tz: number; path: [number, number][]; key: string; inside: boolean; roveT: number; ox: number; oz: number; markT: number; mx: number; mz: number; stuck: number; ghost: number; say: string; sayT: number; sayCd: number; wait: number; /** not here at all */ off: boolean; out: number }
export interface Cow { id: number; st: 'home' | 'lost' | 'follow' | 'taken'; x: number; z: number; vx: number; vz: number; face: number; tx: number; tz: number; t: number; path: [number, number][]; pathT: number; by: number; stay: number; /** Kapila, whom the story asks after */ kap: boolean }
export interface JobState { st: 'open' | 'on' | 'ready' | 'rest' | 'done'; n: number; until: number; who: string; day: number }
export interface Cart { x: number; z: number; face: number; i: number; go: boolean; amb: number; roll: number }
export type LifeEv = { k: 'toast'; t: string; good?: boolean } | { k: 'banner'; a: string; b: string } | { k: 'coin'; n: number } | { k: 'item' } | { k: 'eat' } | { k: 'alarm' } | { k: 'raidend'; held: boolean; lost: number } | { k: 'fade'; t: string } | { k: 'save' } | { k: 'shop'; id: ShopId } | { k: 'talk' } | { k: 'endtalk' } | { k: 'lamp'; x: number; z: number } | { k: 'moo'; x: number; z: number } | { k: 'gear' } | { k: 'job' } | { k: 'cry'; who: string; t: string } | { k: 'line' };
export interface Near { kind: 'person' | 'guru' | 'bed' | 'cow' | 'herb' | 'cart' | 'spot'; id: string; label: string; x: number; z: number }
export const CART_WAY: [number, number][] = [[-0.6, -40], [-1, -28], [0.6, -14], [2.7, -7], [5.4, -0.4], [11.6, 2], [20, 3.4], [32, 2.6], [44, 0], [58, 2.4], [73, 3.6]];
const RAID_HOURS = [18.7, 20.3, 18.9, 4.3, 19.6], AMBUSH = [6, 9];
const has = (o: any, k: string) => Object.prototype.hasOwnProperty.call(o, k);

/** The story game: a village that lives by the clock, wrapped round the fight simulation. */
export class Life {
  sim: Sim; rng: Rng; events: LifeEv[] = []; people: Person[] = []; cows: Cow[] = []; name = 'Yoddha';
  coins = 12; bag: Partial<Record<ItemId, number>> = { mango: 2 }; armours = 0; // highest armour owned
  shops = {} as Record<ShopId, Shop>; food = 1; stores = 100; jobs = {} as Record<JobId, JobState>; /** the side story being followed; empty for the main one */ track: JobId | '' = '';
  story: Story; history: { who: string; t: string }[] = []; /** things shouted by people in a fight */ calls: { f: number; t: string; left: number }[] = []; train = false; moved = false; warned = 0; chat: { lines: [Who, string][]; i: number; t: number } | null = null; chatCd = 6;
  raid = { n: 0, day: NO_RAID, hour: RAID_HOURS[0], on: false, alarm: false, stolen: 0, kills: 0, told: false }; last: { day: number; held: boolean; lost: number } | null = null; held = 0; fell = 0;
  talkN: Record<string, number> = {}; deeds: Record<string, number> = {}; picked: number[] = HERBS.map(() => 0); talk: Talk | null = null; near: Near | null = null;
  cart: Cart | null = null; camp: FoeKind[] = []; campUp = false; duel: { me: number; him: number; id: number } | null = null; lit: boolean[] = TORCHES.map(() => false); lampT = 0; downT = 0; saveT = 0; day = 1; clock = 0; ghosts = 0; inside = ''; thief = new Map<number, number>(); wetNow = false;
  constructor(seed = 1) {
    this.sim = new Sim(seed); this.rng = new Rng(seed + 4242); this.sim.env.dayLength = 900; this.sim.env.hour = 7.6; this.story = new Story(this); this.sim.mercy = (f) => !!this.story.def.mercy?.(this, f);
    for (const id of Object.keys(SHOPS) as ShopId[]) this.shops[id] = newShop(id); for (const id of JOB_IDS) this.jobs[id] = { st: 'open', n: 0, until: 0, who: '', day: 0 };
    for (const def of [...PEOPLE, ...EXTRAS]) { const s = slotAt(def, this.hour); this.people.push({ id: def.id, def, x: s.at[0], z: s.at[1], vx: 0, vz: 0, face: s.face ?? 0, act: s.act, slot: s, tx: s.at[0], tz: s.at[1], path: [], key: '', inside: !!s.inside, roveT: 4, ox: 0, oz: 0, markT: 0, mx: 0, mz: 0, stuck: 0, ghost: 0, say: '', sayT: 0, sayCd: 3 + this.rng.next() * 12, wait: 0, off: isExtra(def.id), out: 0 }); }
    for (let i = 0; i < 8; i++) this.addCow(); this.cows[0].kap = true; this.settle();
  }
  get hour() { return this.sim.env.hour; } get player() { return this.sim.player; } get cattle() { return this.cows.filter((c) => c.st !== 'taken').length; }
  person(id: string) { return this.people.find((p) => p.id === id)!; }
  count(i: ItemId) { return i === 'arrow' ? (Number.isFinite(this.sim.ammo) ? this.sim.ammo : 20) : (this.bag[i] ?? 0); }
  give(i: ItemId, n: number) { if (i === 'arrow') { if (!Number.isFinite(this.sim.ammo)) this.sim.ammo = 20; this.sim.ammo = Math.max(0, Math.min(200, this.sim.ammo + n)); } else { const v = Math.max(0, Math.min(99, (this.bag[i] ?? 0) + n)); if (v) this.bag[i] = v; else delete this.bag[i]; } }
  pay(n: number) { this.coins = Math.max(0, Math.min(99999, this.coins + n)); this.events.push({ k: 'coin', n }); }
  toast(t: string, good = true) { this.events.push({ k: 'toast', t, good }); }
  deed(who: string, n = 1) { this.deeds[who] = (this.deeds[who] ?? 0) + n; }
  log(who: string, t: string) { this.history.push({ who: nameOf(this, who), t }); if (this.history.length > 120) this.history.shift(); }
  /** True while drawing a blade matters more than anything else. */
  get danger() { return this.raid.on || this.raid.alarm || this.sim.waves.length > 0 || this.sim.foes().some((f) => f.ai!.alert || Math.hypot(f.x - this.player.x, f.z - this.player.z) < 22) || this.sim.mode === 'lost'; }

  // ---------- start ----------
  start(training: boolean) { this.train = training; this.free(); this.cows = this.cows.filter((c) => !c.kap); }
  /** No story: just the village and its calendar. */
  startFree() { this.free(); this.story.step = 'ant'; this.raid.day = this.day + 1; }
  private free() { this.sim.mode = 'life'; if (!Number.isFinite(this.sim.ammo)) this.sim.ammo = 20; }
  dawn() { const e = this.sim.env; e.hour = 6.1; if (e.auto) e.set('clear', true); this.settle(); Object.assign(this.player, { x: -1.5, z: 4.2, vx: 0, vz: 0, face: -2 }); this.events.push({ k: 'fade', t: '' }); }

  // ---------- tick ----------
  step(i: Input) {
    const s = this.sim, talk = !!this.talk; s.hold = s.env.still = talk; if (talk) { Object.assign(i, { mx: 0, mz: 0, attack: false, press: false, block: false, dodge: false, weapon: -1, go: false, sheath: false }); const t = this.talk!, q = standing(this, t.view.by && t.view.by !== 'me' ? t.view.by : t.face); if (t.view.by && t.view.by !== 'me') t.face = t.view.by; if (q) { i.ax = q.x; i.az = q.z; } s.player.safe = Math.max(s.player.safe, 0.5); }
    const use = i.go && s.mode === 'life'; if (s.mode === 'life') i.go = false; s.step(i); if (s.mode === 'ready') { this.free(); s.sheath = false; }
    for (const e of s.events) this.heard(e); this.clock += DT; for (const c of this.calls) c.left -= DT; if (this.calls.length && this.calls[0].left <= 0) this.calls.shift(); if (s.stop > 0) return; if (this.moved && !talk) { this.moved = false; this.settle(); }
    if (s.env.day !== this.day) { this.day = s.env.day; this.morning(); }
    if (s.mode === 'lost') { if ((this.downT += DT) > 2.4) this.wake(); } else this.downT = 0;
    this.calendar(); this.jobsTick(); this.story.tick(); this.lamps(); this.chatter(); const w = s.env.sky.rain; this.wetNow = this.wetNow ? w > 0.12 : w > 0.32;
    for (const p of this.people) this.live(p); for (const c of this.cows) this.graze(c); this.apart();
    const pl = this.player, was = this.inside; s.cover = this.story.covers().some(([x, z]) => Math.hypot(pl.x - x, pl.z - z) < 1.7); this.inside = HOUSES.find((h) => Math.abs(pl.x - h.x) < HOUSE.w - 0.1 && Math.abs(pl.z - h.z) < HOUSE.d + 0.1)?.id ?? ''; if (this.inside && !was && !this.danger) s.sheath = true;
    if (s.mode === 'life' && !talk && this.hour >= 21 && this.warned !== this.day && !this.danger && !this.story.awake()) { this.warned = this.day; this.toast('Raat gehri ho rahi hai. T dabakar so sakte ho.'); }
    if (!s.foes().length && pl.st !== 'dead' && pl.hp < 40) pl.hp = Math.min(40, pl.hp + 1.2 * DT);
    this.near = talk || s.mode !== 'life' ? null : this.reach(); if (use && this.near) this.use(this.near);
    if (this.talk && s.mode !== 'life') this.hush();
    if ((this.saveT += DT) > 45 && s.mode === 'life' && !this.danger && !this.talk && !this.duel && !this.cart) { this.saveT = 0; this.events.push({ k: 'save' }); }
  }
  private heard(e: Ev) {
    if (e.k === 'loot' && e.what === 'coin') this.pay(e.n);
    if (e.k === 'die') { const f = this.sim.byId(e.f); if (!f?.tag) return; const c = this.cows.find((q) => q.by === f.id && q.st === 'taken'); if (c) { c.st = 'home'; c.by = 0; c.path = []; }
      if (f.tag === 'raid') this.raid.kills++; if (f.tag === 'camp') { const k = this.camp.indexOf(f.kind as FoeKind); if (k >= 0) this.camp.splice(k, 1); } if (this.rng.next() < 0.16) { this.give('ring', 1); this.toast('Ek chaandi ki angoothi mili'); } }
    if (e.k === 'hit' && this.duel) { const h = this.duel; if (e.f === h.id && e.by === this.player.id) h.me++; else if (e.f === this.player.id && e.by === h.id) h.him++; }
  }

  // ---------- days ----------
  private morning() {
    for (const id of Object.keys(this.shops) as ShopId[]) restock(id, this.shops[id], 0.4); this.food = 1 + (this.food - 1) * 0.55; if (Math.abs(this.food - 1) < 0.02) this.food = 1; this.stores = Math.min(100, this.stores + 8);
    for (const id of JOB_IDS) { const j = this.jobs[id]; if (j.st === 'rest' && this.day >= j.until) j.st = 'open'; } if (this.day % 3 === 0 && this.cattle < 8 && this.story.free) this.addCow();
  }
  /** Lets hours go by in one step. Stops early if raiders are due. Returns false when cut short. */
  pass(to: number) {
    const e = this.sim.env, now = e.day * 24 + e.hour; let gap = (to - e.hour + 24) % 24; if (gap < 0.5) gap += 24; let end = now + gap; const due = this.raid.day * 24 + this.raid.hour - 0.62; const cut = due > now + 0.05 && due < end; if (cut) end = due; else if (due <= now + 0.05 && !this.raid.on) return false;
    e.day = Math.floor(end / 24); e.hour = end % 24; while (this.day < e.day) { this.day++; this.morning(); } if (gap > 2) { const w = this.rng.pick<Weather>(['clear', 'clear', 'cloudy', 'cloudy', 'rain', 'mist', 'dust']); if (e.auto) e.set(w === 'mist' && (e.hour > 8 || e.hour < 4) ? 'clear' : w, true); } this.settle(); return !cut;
  }
  /** Puts everyone where the hour says they should be. */
  settle() {
    this.wetNow = this.sim.env.sky.rain > 0.32; const h = this.hour; for (const p of this.people) { const s = this.wish(p); p.off = !s; p.out = 0; if (!s) continue; p.slot = s; p.key = ''; p.path = []; p.x = p.tx = s.at[0]; p.z = p.tz = s.at[1]; p.vx = p.vz = p.ox = p.oz = p.stuck = p.ghost = 0; p.inside = !!s.inside; p.act = s.act; if (s.face !== undefined) p.face = s.face; }
    for (const c of this.cows) if (c.st === 'home') { const q = this.graze0(); c.x = c.tx = q[0]; c.z = c.tz = q[1]; c.path = []; c.vx = c.vz = 0; } this.lit = TORCHES.map(() => h > 18.4 || h < 5.7);
  }
  sleep(to: number) {
    const full = this.pass(to), p = this.player; if (to < 12 || !full) { const h = HOUSES[0]; Object.assign(p, { x: h.x - 0.7, z: h.z + 0.2, vx: 0, vz: 0, kx: 0, kz: 0, face: 0 }); resolve(p, p.radius); } p.hp = p.max; p.stam = 100; p.st = 'move'; if (full) this.sim.sheath = true; this.events.push({ k: 'fade', t: full ? (to > 18.4 ? 'Raat ho gayi' : to > 12 ? 'Sandhya tak vishraam' : 'Naya prabhaat') : 'Shankh ne tumhe jagaya' }, { k: 'save' });
  }
  /** Rest from wherever you stand: until evening by day, until morning after dark. */
  rest() {
    const s = this.sim, h = this.hour; if (this.talk || s.mode !== 'life' || this.player.st === 'dead') return false; const no = (t: string) => { this.toast(t, false); return false; };
    if (this.danger) return no('Sankat ke samay vishraam nahin'); if (this.duel) return no('Pehle abhyas poora karo'); if (this.cart) return no('Gaadi tumhari prateeksha kar rahi hai'); if (this.story.awake()) return no('Abhi sone ka samay nahin hai'); if (this.raidIn < 0.7) return no('Aakraman nikat hai');
    const till = this.jobs.cart.st === 'on' && this.track === 'cart' ? 19.1 : typeof this.story.def.till === 'function' ? this.story.def.till(this) : this.story.def.till; if (till) this.sleep(till); else this.sleep(h > 4.5 && h < 16.8 ? 17.6 : 6.4); return true;
  }
  /** Moves the story on to another hour, and the player with it. */
  skip(to: number, x?: number, z?: number) { this.pass(to); const p = this.player; if (x !== undefined && z !== undefined) { p.x = x; p.z = z; p.vx = p.vz = p.kx = p.kz = 0; resolve(p, p.radius); } p.hp = p.max; p.stam = 100; this.moved = true; this.events.push({ k: 'fade', t: '' }); }
  private wake() { // carried to the healer after a fall
    const s = this.sim, cost = Math.min(60, Math.ceil(this.coins * 0.15)); this.fell++; if (this.raid.on) { const left = s.foes().filter((f) => f.tag === 'raid').length + s.waves.length; const n = this.story.step === 'c1_raid' ? 2 : Math.min(3, left); for (let i = 0; i < n; i++) this.steal(); this.closeRaid(false, true); } else this.story.def.fell?.(this); this.calls = [];
    this.thief.clear(); for (const c of this.cows) if (c.st === 'taken') { c.st = 'home'; c.by = 0; } if (this.cart) { this.cart = null; this.pause('cart', 1); this.toast('Gaadi khoyi gayi', false); } this.duel = null; this.campUp = false; this.raid.alarm = false; const he = HOUSES[1];
    s.rise(he.x + 0.9, he.z - 0.2, Math.round(this.player.max * 0.7), 0); s.fruit = []; s.loot = []; const h = this.hour; this.pass(h > 15 || h < 6.5 ? 7 : h + 3); this.coins -= cost; this.downT = 0; this.events.push({ k: 'fade', t: 'Aankh aushadhalaya mein khuli' }); if (cost) this.toast(`Rohini ki seva: ${cost} mudra`, false); this.events.push({ k: 'save' });
  }

  // ---------- raids ----------
  get raidIn() { return this.raid.day * 24 + this.raid.hour - (this.day * 24 + this.hour); }
  raidName(n = this.raid.n) { return n < RAIDS.length ? RAIDS[n].name : 'Phir aakraman'; }
  private calendar() {
    const r = this.raid, s = this.sim; if (r.day >= NO_RAID || this.talk) return; if (s.mode !== 'life') { if (this.raidIn < 1) { r.day = this.day + 1; } if (!r.on) return; }
    const left = this.raidIn; if (!r.told && left < 24) { r.told = true; }
    if (!r.on && !r.alarm && left < 0.6) { if (s.foes().some((f) => f.tag === 'cart' || f.tag === 'camp') || this.duel || this.cart) { r.day += left < 0.2 ? 1 : 0; return; } r.alarm = true; this.events.push({ k: 'alarm' }, { k: 'banner', a: 'Shankh baja!', b: 'Aakraman hone wala hai. Sab gharon mein ja rahe hain.' }); this.hush(); }
    if (r.alarm && !r.on && left <= 0) this.openRaid(); if (!r.on) return;
    for (const f of s.foes()) if (f.tag === 'raid' && !f.ai!.alert && f.ai!.there) { const t = (this.thief.get(f.id) ?? 0) + DT; this.thief.set(f.id, t);
      if (t > 1e6) { this.gone(f.id); continue; } if (t < 4) continue; const c = this.cows.filter((q) => q.st === 'home' && inPen(q.x, q.z)).sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z))[0]; if (c) { c.st = 'taken'; c.by = f.id; c.path = []; this.events.push({ k: 'moo', x: c.x, z: c.z }); } else this.stores = Math.max(0, this.stores - 8);
      const a = RAID_FROM.reduce((b, q) => (Math.hypot(q[0] - f.x, q[1] - f.z) < Math.hypot(b[0] - f.x, b[1] - f.z) ? q : b)); f.ai!.goal = [a[0], a[1]]; f.ai!.there = false; f.ai!.rush = 0.75; this.thief.set(f.id, 1e6 + 1); }
    for (const f of s.foes()) if (f.ai!.alert) { const c = this.cows.find((q) => q.st === 'taken' && q.by === f.id); if (c) { c.st = 'home'; c.by = 0; c.path = []; this.thief.set(f.id, 0); f.ai!.goal = [PEN.x + PEN.w - 2.4, PEN.z]; f.ai!.there = false; } }
    if (!s.waves.length && !s.foes().some((f) => f.tag === 'raid')) this.closeRaid(this.raid.stolen === 0);
  }
  private gone(id: number) { const c = this.cows.find((q) => q.st === 'taken' && q.by === id); if (c) { this.cows.splice(this.cows.indexOf(c), 1); this.raid.stolen++; this.toast(c.kap ? 'Ve Kapila ko le gaye!' : 'Ek gaay haank li gayi', false); } else this.raid.stolen += 0.001; this.sim.fighters = this.sim.fighters.filter((f) => f.id !== id); this.thief.delete(id); }
  private steal() { const c = this.cows.find((q) => q.st === 'taken') ?? this.kapila() ?? this.cows.find((q) => q.st === 'home'); if (c) { this.cows.splice(this.cows.indexOf(c), 1); this.raid.stolen++; } }
  private openRaid() {
    const r = this.raid, s = this.sim, plan = this.story.def.plan?.(this); if (plan) { r.on = true; r.stolen = r.kills = 0; this.thief.clear(); s.tokens = plan.tokens; s.waves.push(...plan.foes.map((f, n) => { const [x, z] = RAID_FROM[f.from]; return { kind: f.kind, at: f.at, x, z, goal: [PEN.x + PEN.w - 2.4 - (n % 3), PEN.z - 2 + (n % 5)] as [number, number], tag: 'raid', tough: f.kind === 'nayak' ? 1 : plan.tough, rush: 0.92 }; })); this.events.push({ k: 'banner', a: plan.a, b: plan.b }); this.story.def.open?.(this); return; }
    const base = RAIDS[Math.min(r.n, RAIDS.length - 1)], more = Math.max(0, r.n - RAIDS.length + 1); r.on = true; r.stolen = r.kills = 0; this.thief.clear(); s.tokens = base.tokens; const foes = [...base.foes]; for (let i = 0; i < Math.min(5, more); i++) foes.push(this.rng.pick(['bandit', 'archer', 'shield'] as const));
    s.waves.push(...foes.map((kind, n) => { const [x, z] = RAID_FROM[base.from[n % base.from.length]]; return { kind, at: 0.4 + n * 0.55, x, z, goal: [PEN.x + PEN.w - 2.4 - (n % 3), PEN.z - 2 + (n % 5)] as [number, number], tag: 'raid', tough: Math.min(1.65, 1 + 0.12 * Math.max(0, r.n - 1)), rush: 0.92 }; }));
    this.events.push({ k: 'banner', a: this.raidName(), b: base.from.length > 1 ? 'Ve ek se adhik or se aa rahe hain. Unhe gaayein chahiye.' : 'Ve uttar ke maarg se aa rahe hain. Unhe gaayein chahiye.' });
  }
  private closeRaid(held: boolean, fell = false) {
    const r = this.raid, lost = Math.round(r.stolen); r.on = r.alarm = false; this.last = { day: this.day, held, lost }; for (const c of this.cows) if (c.st === 'taken') { c.st = 'home'; c.by = 0; }
    this.food = Math.min(1.8, this.food * (held ? 1.12 : 1.3) + lost * 0.03); if (!held) { this.stores = Math.max(0, this.stores - 20); for (const id of ['trader', 'mother'] as ShopId[]) for (const i of IDS) if (this.shops[id].stock[i]) this.shops[id].stock[i] = Math.floor(this.shops[id].stock[i]! * 0.55); }
    if (held) { this.held++; const pay = 45 + 14 * Math.min(8, r.n); this.pay(pay); this.toast(`Gaon ki or se ${pay} mudra`); this.deed('headman', 2); } const won = held || lost < 2; if (won) r.n++; r.day = this.day + (r.n < 3 ? 2 : 3); r.hour = RAID_HOURS[r.n % RAID_HOURS.length]; if (r.hour < 12) r.day++; r.told = false; for (const f of this.sim.allies()) { const p = this.people.find((q) => q.id === f.kind); if (p) { p.off = false; p.inside = false; p.x = f.x; p.z = f.z; p.face = f.face; p.key = ''; } } this.sim.fighters = this.sim.fighters.filter((f) => f.team !== 3);
    this.events.push({ k: 'raidend', held, lost }); if (!this.story.free) { r.day = NO_RAID; this.story.def.raid?.(this, held, lost, fell); } this.events.push({ k: 'save' });
  }

  // ---------- jobs ----------
  accept(id: JobId) {
    const j = this.jobs[id]; if (j.st !== 'open') return; j.st = 'on'; j.n = 0; j.day = this.day; this.track = id; this.events.push({ k: 'job' });
    if (id === 'cattle') { const spots = [...LOST].filter(([x, z]) => Math.hypot(x - this.player.x, z - this.player.z) > 12), c = this.cows.filter((q) => q.st === 'home' && !q.kap).slice(0, 2); while (c.length < 2) c.push(this.addCow()); for (const q of c) { const at = spots.splice(Math.floor(this.rng.next() * spots.length), 1)[0]; Object.assign(q, { st: 'lost', x: at[0], z: at[1], tx: at[0], tz: at[1], path: [], vx: 0, vz: 0 }); } }
    if (id === 'deliver') j.who = 'boatman'; if (id === 'camp') { this.camp = ['bandit', 'archer', 'shield', 'bandit']; }
    if (id === 'duel') { const f = this.sim.spawn('student', GURU[0] + 4.4, GURU[1] + 1, -1.2); f.tag = 'duel'; f.ai!.cool = 2.4; this.duel = { me: 0, him: 0, id: f.id }; }
  }
  drop(id: JobId) { const j = this.jobs[id]; if (j.st !== 'on' && j.st !== 'ready') return; if (id === 'cattle') for (const c of this.cows) if (!c.kap && (c.st === 'lost' || c.st === 'follow')) { c.st = 'home'; c.path = []; } if (id === 'cart') this.cart = null; if (id === 'camp') this.sim.fighters = this.sim.fighters.filter((f) => f.tag !== 'camp'); if (id === 'cart') this.sim.fighters = this.sim.fighters.filter((f) => f.tag !== 'cart'); this.campUp = false; this.pause(id, 0); }
  private pause(id: JobId, days: number) { const j = this.jobs[id]; j.st = days ? 'rest' : 'open'; j.until = this.day + days; j.n = 0; if (this.track === id) this.track = ''; this.events.push({ k: 'job' }); }
  finish(id: JobId) { const d = JOBS[id], j = this.jobs[id]; if (j.st !== 'ready' && !(id === 'deliver' && j.st === 'on')) return; this.pay(d.pay); if (id === 'cattle') this.give('ghee', 1); if (id === 'herbs') { this.give('herb', -5); this.give('balm', 1); } this.deed(d.giver, 2); this.toast(`${d.name}: ${d.pay} mudra`); if (id === 'duel') this.pause(id, 1); else { this.pause(id, 1); j.st = 'done'; this.story.note(`${d.name}. ${{ cattle: 'Dono gaayein ghar aa gayin.', deliver: 'Gatthar Taranga tak pahunch gaya.', herbs: 'Bindu ka jwar utar gaya.', cart: 'Nadi paar ke gaon ko anna mil gaya.', camp: 'Durjaya ke bhai wala shivir ab nahin raha.' }[id]}`); } this.events.push({ k: 'save' }); }
  private jobsTick() {
    const s = this.sim, pl = this.player, J = this.jobs; if (s.mode !== 'life') return;
    if (J.cattle.st === 'on') { const out = this.cows.filter((c) => !c.kap && (c.st === 'lost' || c.st === 'follow')).length; J.cattle.n = Math.max(0, 2 - out); if (!out) this.ready('cattle', 'Dono gaayein ghar aa gayin. Nandaka ko batao.'); }
    if (J.herbs.st === 'on' || J.herbs.st === 'ready') { J.herbs.n = Math.min(5, this.count('herb')); if (J.herbs.st === 'on' && J.herbs.n >= 5) this.ready('herbs', 'Paanch booti ho gayin. Rohini ko do.'); else if (J.herbs.n < 5) J.herbs.st = 'on'; }
    // bandit camp
    if (J.camp.st === 'on') { const d = Math.hypot(pl.x - CAMP[0], pl.z - CAMP[1]); if (!this.campUp && d < 40 && !this.raid.on && !this.raid.alarm) { this.campUp = true; s.tokens = 2; this.camp.forEach((kind, i) => { const a = i * 1.25 + 0.5, x = CAMP[0] + Math.sin(a) * 3.2, z = CAMP[1] + 1.6 + Math.cos(a) * 2.6; s.waves.push({ kind, at: 0, x, z, goal: [x, z], tag: 'camp' }); }); } if (this.campUp && d > 62) { this.campUp = false; s.fighters = s.fighters.filter((f) => f.tag !== 'camp'); s.waves = s.waves.filter((w) => w.tag !== 'camp'); } if (!this.camp.length) { this.campUp = false; this.ready('camp', 'Shivir toot gaya. Durjaya ko batao.'); } }
    // cart by night
    if (J.cart.st === 'on') {
      const h = this.hour, night = h >= 19 || h < 4; if (!this.cart && night && !this.raid.on && !this.raid.alarm) { this.cart = { x: CART_WAY[0][0], z: CART_WAY[0][1], face: Math.PI, i: 1, go: false, amb: 0, roll: 0 }; this.toast('Gaadi haat ke maarg par prastut hai'); }
      const c = this.cart; if (c && !c.go && h > 4 && h < 12) { this.cart = null; this.toast('Gaadi tumhare bina chali gayi. Mukhiya se phir baat karo.', false); this.pause('cart', 1); }
      if (c?.go) { const foes = s.foes().some((f) => f.tag === 'cart') || s.waves.some((w) => w.tag === 'cart'), far = Math.hypot(pl.x - c.x, pl.z - c.z); if (!foes && far < 20 && pl.st !== 'dead') { const [x, z] = CART_WAY[c.i], d = Math.hypot(x - c.x, z - c.z), v = 2.1; if (d < 0.5) { if (AMBUSH.includes(c.i)) this.ambush(c); if (++c.i >= CART_WAY.length) { this.cart = null; J.cart.n = 1; this.ready('cart', 'Gaadi surakshit nikal gayi. Dhruvasen ko batao.'); return; } } else { c.x += ((x - c.x) / d) * v * DT; c.z += ((z - c.z) / d) * v * DT; c.face = turn(c.face, Math.atan2(x - c.x, z - c.z), 1.3 * DT); c.roll += v * DT; } } }
    }
    // practice duel
    if (this.duel) { const h = this.duel, f = s.byId(h.id), over = h.me >= 5 || h.him >= 5 || !f || Math.hypot(pl.x - GURU[0], pl.z - GURU[1]) > 26; J.duel.n = h.me; if (over) { const won = h.me >= 5; if (f?.ai) f.ai.leave = true; this.duel = null; if (won) { J.duel.st = 'ready'; this.toast('Paanch prahaar. Vijay tumhari.'); this.finish('duel'); } else { this.toast(h.him >= 5 ? 'Is baar shishya jeeta. Kal phir aana.' : 'Tum abhyas-bhoomi se bahar chale gaye.', false); this.pause('duel', 1); } } }
  }
  private ambush(c: Cart) { const first = !c.amb; c.amb++; const s = this.sim, k = first ? (['bandit', 'bandit', 'archer'] as const) : (['bandit', 'shield', 'bandit', 'archer'] as const); s.tokens = first ? 1 : 2; k.forEach((kind, i) => { const a = i * 1.6 + 0.6, p = { x: c.x + Math.sin(a) * 14, z: c.z + Math.cos(a) * 12 }; resolve(p, 0.6); s.waves.push({ kind, at: 0.2 + i * 0.3, x: p.x, z: p.z, goal: [c.x, c.z], tag: 'cart' }); }); this.events.push({ k: 'banner', a: 'Ghaat!', b: 'Gaadi ko bachao' }); }
  private ready(id: JobId, t: string) { const j = this.jobs[id]; if (j.st !== 'on') return; j.st = 'ready'; this.track = id; this.toast(t); this.events.push({ k: 'job' }); }

  // ---------- lamps ----------
  private lamps() {
    if ((this.lampT -= DT) > 0) return; this.lampT = 0.5; const h = this.hour, g = this.person('guard'), dark = h > 17.4 || h < 5.6;
    TORCHES.forEach(([x, z], i) => { if (!dark) { if (this.lit[i] && h > 5.7) this.lit[i] = false; } else if (!this.lit[i]) { const near = Math.hypot(g.x - x, g.z - z) < 1.9 && !g.inside; if (near || h > 18.6 + (i % 7) * 0.12 || h < 5.6 || this.people.some((p) => !p.inside && Math.hypot(p.x - x, p.z - z) < 1.7)) { this.lit[i] = true; this.events.push({ k: 'lamp', x, z }); } } });
  }
  /** Next unlit torch on the guard's evening round. */
  private round(p: Person): [number, number] { let best = -1, d = 1e9; TORCHES.forEach(([x, z], i) => { const q = Math.hypot(x - p.x, z - p.z); if (!this.lit[i] && q < d) { d = q; best = i; } }); return best < 0 ? [2.4, -13.4] : [TORCHES[best][0] + 0.9, TORCHES[best][1] + 0.7]; }

  // ---------- villagers ----------
  private shelter(p: Person): Slot { const h = HOUSES.find((q) => q.id === p.def.home); return h ? { from: 0, at: [h.x + 0.2, h.z - 0.9], act: this.raid.alarm || this.raid.on ? 'cower' : 'idle', face: 0, dry: true } : { ...p.def.day.find((s) => s.inside)!, act: 'idle' }; }
  private wish(p: Person): Slot | null { const alarm = this.raid.alarm || this.raid.on, x = isExtra(p.id); if (this.sim.fighters.some((f) => f.team === 3 && f.kind === p.id)) return null; if (!alarm || x || this.story.def.plan) { const q = this.story.place(p.id); if (q === 'off') return null; if (q) return q; } if (x) return null; const s = slotAt(p.def, this.hour); if (alarm) return p.id === 'guard' ? { from: 0, at: [2.2, -13.6], act: 'guard', face: Math.PI } : s.inside ? s : this.shelter(p); return this.wetNow && !s.dry && p.id !== 'guard' ? this.shelter(p) : s; }
  private live(p: Person) {
    p.sayT = Math.max(0, p.sayT - DT); const t = this.talk; if (t && t.cast.has(p.id)) { p.vx = p.vz = 0; p.path = []; const down = ['lie', 'kneel', 'sit'].includes(p.act) || (p.act === 'sleep' && p.id === 'yatri'); if (!down) p.act = 'stand'; if (p.act !== 'lie' && p.act !== 'sleep') { const q = t.view.by === p.id || !t.view.by ? this.player : standing(this, t.view.by); if (q) p.face = turn(p.face, Math.atan2(q.x - p.x, q.z - p.z), 7 * DT); } return; } if (t && t.story) { p.vx *= 0.8; p.vz *= 0.8; if (p.act === 'walk') p.act = 'idle'; return; }
    let s = this.wish(p); if (!s) { const go = !p.off && ['nayak', 'bhat1', 'bhat2', 'vanik'].includes(p.id) && !this.story.is('nant', 3) && !this.sim.byKind(p.id); if (!go || p.z < -71 || (p.out += DT) > 24) { p.off = true; p.out = 0; p.key = ''; p.sayT = 0; return; } s = { from: 0, at: [1.5, -73], act: 'stand', dry: true }; } else if (p.off) { p.off = false; p.out = 0; p.inside = !!s.inside; p.key = ''; p.x = s.at[0]; p.z = s.at[1]; p.act = s.act; p.vx = p.vz = 0; if (s.face !== undefined) p.face = s.face; } else p.out = 0;
    const alarm = this.raid.alarm || this.raid.on, key = `${s.at[0]},${s.at[1]},${s.act}`; if (key !== p.key) { const first = p.key === ''; p.key = key; p.slot = s; p.ox = p.oz = 0; p.path = []; p.roveT = this.rng.range(5, 10); p.wait = first || alarm ? 0 : this.rng.range(0, 6); p.tx = s.at[0]; p.tz = s.at[1]; }
    if (p.wait > 0) { p.wait -= DT; p.vx *= 0.9; p.vz *= 0.9; return; }
    if (s.act === 'light') { if (Math.hypot(p.tx - p.x, p.tz - p.z) < 1.1 || (p.roveT -= DT) < -14) { const q = this.round(p); if (q[0] !== p.tx || q[1] !== p.tz) { [p.tx, p.tz] = q; p.path = []; p.roveT = 1; } } }
    else if (s.rove && p.act !== 'walk' && (p.roveT -= DT) <= 0) { p.roveT = this.rng.range(6, 13); for (let k = 0; k < 6; k++) { const a = this.rng.range(0, 6.28), r = this.rng.range(1, s.rove), x = s.at[0] + Math.sin(a) * r, z = s.at[1] + Math.cos(a) * r; if (!isBlocked(x, z)) { p.tx = x; p.tz = z; p.path = []; break; } } }
    const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz), pl = this.player;
    if (d < 0.32) { // arrived
      p.vx *= 0.8; p.vz *= 0.8; p.path = []; p.stuck = 0; p.ghost = 0; p.act = s.act; if (s.inside) p.inside = true; if (s.act === 'sleep' && !s.inside) { p.x += (p.tx - p.x) * 0.2; p.z += (p.tz - p.z) * 0.2; } const look = Math.hypot(pl.x - p.x, pl.z - p.z) < 3 && ['idle', 'sell', 'chat', 'guard'].includes(s.act) && !this.chat ? Math.atan2(pl.x - p.x, pl.z - p.z) : s.face; if (look !== undefined) p.face = turn(p.face, look, 4 * DT);
    } else {
      p.act = 'walk'; p.inside = false; if (!p.path.length) { p.path = route(p.x, p.z, p.tx, p.tz); const e = p.path.at(-1); if (!e || Math.hypot(e[0] - p.tx, e[1] - p.tz) > 0.01) p.path.push([p.tx, p.tz]); }
      while (p.path.length > 1 && Math.hypot(p.path[0][0] - p.x, p.path[0][1] - p.z) < 0.45) p.path.shift(); const [ax, az] = p.path[0], l = Math.hypot(ax - p.x, az - p.z) || 1, v = Math.min(alarm ? 4.6 : this.wetNow ? 3 : p.def.speed, d < 1 ? 0.6 + d * 2 : 9), k = 1 - Math.exp(-DT * 8); p.vx += (((ax - p.x) / l) * v - p.vx) * k; p.vz += (((az - p.z) / l) * v - p.vz) * k; p.face = turn(p.face, Math.atan2(p.vx, p.vz), 7 * DT);
      if ((p.markT += DT) > 1) { const m = Math.hypot(p.x - p.mx, p.z - p.mz); p.markT = 0; p.mx = p.x; p.mz = p.z; if (m < 0.25) { p.stuck++; if (p.stuck === 2) p.path = []; if (d < 1.4 && (s.rove || s.act === 'light')) { p.tx = p.x; p.tz = p.z; p.stuck = 0; } if (p.stuck >= 4) { p.ghost = 1.6; p.stuck = 0; p.path = []; this.ghosts++; } } else p.stuck = 0; }
    }
    p.x += p.vx * DT; p.z += p.vz * DT; const bed = s.act === 'sleep' && !s.inside && d < 1.9; if (p.ghost > 0) p.ghost -= DT; else if (!bed && d > 0.32) resolve(p, 0.32);
    // small remarks as you pass
    if (!p.inside && (p.sayCd -= DT) <= 0) { p.sayCd = this.rng.range(24, 50); if (this.sim.mode === 'life' && !this.talk && Math.hypot(pl.x - p.x, pl.z - p.z) < 7 && p.act !== 'sleep' && !this.chat && !this.people.some((o) => o.sayT > 0)) { p.say = !this.sim.sheath && !this.danger && !this.raid.alarm && !isExtra(p.id) && p.id !== 'guard' && Math.hypot(pl.x - GURU[0], pl.z - GURU[1]) > 12 && this.rng.next() < 0.7 ? this.rng.pick(nervous) : bark(this, p); p.sayT = p.say ? 4.2 : 0; } }
  }
  /** Two people who happen to stand together get talking. What the story needs heard comes first. */
  private chatter() {
    if (this.talk || this.raid.on || this.raid.alarm) { this.chat = null; return; } const c = this.chat; if (c) { if ((c.t -= DT) > 0) return; const l = c.lines[c.i++]; if (!l || c.lines.some(([w]) => { const p = this.person(w); return p.off || p.inside || Math.hypot(p.x - this.player.x, p.z - this.player.z) > 14; })) { this.chat = null; this.chatCd = 9; return; } const p = this.person(l[0]); p.say = l[1]; p.sayT = c.t = 1.7 + l[1].length * 0.045; this.log(l[0], l[1]); return; }
    if ((this.chatCd -= DT) > 0) return; this.chatCd = 1.2; const ok = (a: Who, b: Who) => { const p = this.person(a), q = this.person(b); return !p.off && !q.off && !p.inside && !q.inside && p.act !== 'walk' && q.act !== 'walk' && p.act !== 'sleep' && q.act !== 'sleep' && Math.hypot(p.x - q.x, p.z - q.z) < 5.5 && Math.hypot(p.x - this.player.x, p.z - this.player.z) < 9; };
    const w = this.story.w, d = this.story.def.chat; if (d) for (let i = 0; i < d.length; i++) if (!w['ch' + i] && ok(d[i].a, d[i].b)) { w['ch' + i] = 1; this.chat = { lines: d[i].lines, i: 0, t: 0.3 }; return; }
    if (this.story.def.busy) return; for (let i = 0; i < CHATTER.length; i++) { const q = CHATTER[i]; if ((this.story.f['c' + i] ?? -9) + 5 > this.day || (q.when && !q.when(this)) || !ok(q.a, q.b)) continue; this.story.f['c' + i] = this.day; this.chat = { lines: q.lines, i: 0, t: 0.3 }; this.chatCd = 25; return; }
  }
  private apart() { // people give way to each other, and standing people are solid to the player
    const P = this.people, pl = this.player; for (let i = 0; i < P.length; i++) { const a = P[i]; if (a.inside || a.off) continue; for (let j = i + 1; j < P.length; j++) { const b = P[j]; if (b.inside || b.off || (a.act !== 'walk' && b.act !== 'walk')) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > 0.62 || d < 1e-3) continue; const o = (0.62 - d) * 0.25; if (a.act === 'walk') { a.x -= (dx / d) * o + (dz / d) * o * 0.6; a.z -= (dz / d) * o - (dx / d) * o * 0.6; } if (b.act === 'walk') { b.x += (dx / d) * o + (dz / d) * o * 0.6; b.z += (dz / d) * o - (dx / d) * o * 0.6; } }
      if (pl.st === 'dead') continue; const dx = pl.x - a.x, dz = pl.z - a.z, d = Math.hypot(dx, dz), m = 0.72; if (d < m && d > 1e-3) { if (a.act === 'walk') { a.x -= (dx / d) * (m - d) * 0.5; a.z -= (dz / d) * (m - d) * 0.5; if (a.ghost <= 0) resolve(a, 0.32); } else if (pl.st !== 'dodge' && a.act !== 'sleep') { pl.x += (dx / d) * (m - d); pl.z += (dz / d) * (m - d); resolve(pl, pl.radius); } } }
  }

  // ---------- cattle ----------
  kapila() { return this.cows.find((c) => c.kap && c.st !== 'taken'); }
  putKapila(x: number, z: number) { const c = this.cows.find((q) => q.kap) ?? this.addCow(); Object.assign(c, { kap: true, st: 'lost', x, z, tx: x, tz: z, vx: 0, vz: 0, path: [], by: 0 }); resolve(c, 0.5); return c; }
  nearHerb(): [number, number] | undefined { const p = this.player; return HERBS.filter((_, i) => this.day >= this.picked[i]).sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.z) - Math.hypot(b[0] - p.x, b[1] - p.z))[0]; }

  // ---------- what the story may do to a fight ----------
  /** Someone standing watch. They do not know the player is there. */
  post(kind: FoeKind, x: number, z: number, face: number, tag: string) { const f = this.sim.spawn(kind, x, z, face); f.tag = tag; f.ai!.still = true; f.ai!.goal = [x, z]; f.ai!.there = true; return f; }
  clearFoes(tag: string) { this.sim.fighters = this.sim.fighters.filter((f) => f.tag !== tag); this.sim.waves = this.sim.waves.filter((w) => w.tag !== tag); }
  /** A villager takes up arms. */
  join(kind: AllyKind, x: number, z: number, goal: [number, number] = [x, z]) { const at = { x, z }; resolve(at, 0.5); const f = this.sim.spawn(kind, at.x, at.z, 0); f.tag = 'ally'; f.ai!.goal = goal; return f; }
  flee() { for (const f of this.sim.foes()) if (f.tag === 'raid') { const c = this.cows.find((q) => q.by === f.id && q.st === 'taken'); if (c) { c.st = 'home'; c.by = 0; c.path = []; } f.ai!.leave = true; f.ai!.alert = false; const a = RAID_FROM.reduce((b, q) => (Math.hypot(q[0] - f.x, q[1] - f.z) < Math.hypot(b[0] - f.x, b[1] - f.z) ? q : b)); f.ai!.goal = [a[0], a[1]]; } }
  cry(who: string, t: string) {
    const foes = this.sim.foes(), near = [...foes].sort((a, b) => Math.hypot(a.x - this.player.x, a.z - this.player.z) - Math.hypot(b.x - this.player.x, b.z - this.player.z)), f = who === 'foe0' ? foes[0] : who === 'foe1' ? foes[1] : who === 'foe' ? near[0] : this.sim.fighters.find((o) => o.kind === who && o.st !== 'dead'), p = this.people.find((q) => q.id === who); const name = p ? p.def.name : 'Sainik';
    if (f) this.calls.push({ f: f.id, t, left: 1.8 + t.length * 0.05 }); else if (p) { p.say = t; p.sayT = 1.8 + t.length * 0.05; } else if (!who.startsWith('foe')) return; this.history.push({ who: name, t }); this.events.push({ k: 'cry', who: name, t });
  }

  addCow() { const c: Cow = { id: (this.cows.at(-1)?.id ?? 0) + 1, st: 'home', x: PEN.x, z: PEN.z, vx: 0, vz: 0, face: this.rng.range(0, 6), tx: PEN.x, tz: PEN.z, t: 0, path: [], pathT: 0, by: 0, stay: 0, kap: false }; const [x, z] = this.graze0(); c.x = c.tx = x; c.z = c.tz = z; this.cows.push(c); return c; }
  private get outday() { const h = this.hour; return h > 6.8 && h < 16 && !this.raid.alarm && !this.raid.on; }
  private graze0(pen = false): [number, number] { for (let k = 0; k < 20; k++) { const q: [number, number] = this.outday && !pen ? [PASTURE[0] + this.rng.range(-6.5, 6.5), PASTURE[1] + this.rng.range(-6, 6)] : [PEN.x + this.rng.range(-6.2, 5.6), PEN.z + this.rng.range(-3, 4.4)]; if (!isBlocked(q[0], q[1])) return q; } return [PEN.x, PEN.z]; }
  private graze(c: Cow) {
    c.t -= DT; c.pathT -= DT; let v = 1.5; if (c.st === 'home') { c.stay -= DT; const home = c.stay > 0 || !this.outday ? inPen(c.tx, c.tz) : Math.hypot(c.tx - PASTURE[0], c.tz - PASTURE[1]) < 10; if (!home || c.t <= 0) { c.t = this.rng.range(9, 24); [c.tx, c.tz] = this.graze0(c.stay > 0); c.path = []; c.pathT = 0; } v = this.raid.alarm || this.raid.on ? 3 : 1.45; }
    else if (c.st === 'lost') { if (c.t <= 0) { c.t = this.rng.range(6, 12); c.tx = clamp(c.x + this.rng.range(-1.5, 1.5), -73, 73); c.tz = clamp(c.z + this.rng.range(-1.5, 1.5), -73, 30); c.path = []; } v = 0.8; }
    else if (c.st === 'follow') { const p = this.player, d = Math.hypot(p.x - c.x, p.z - c.z), me = this.cows.filter((q) => q.st === 'follow').indexOf(c); if (d > 3 + me * 1.6) { c.tx = p.x; c.tz = p.z; v = Math.min(5.2, 1.6 + d * 0.5); } else { c.tx = c.x; c.tz = c.z; } if (inPen(c.x, c.z)) { c.st = 'home'; c.t = 0; c.stay = 90; this.events.push({ k: 'moo', x: c.x, z: c.z }); this.toast(c.kap ? 'Kapila ghar aa gayi' : 'Ek gaay ghar aa gayi'); } }
    else { const f = this.sim.byId(c.by); if (!f || f.st === 'dead') { c.st = 'home'; c.by = 0; } else { const d = Math.hypot(f.x - c.x, f.z - c.z); c.tx = d > 2 ? f.x : c.x; c.tz = d > 2 ? f.z : c.z; v = Math.min(4, 1 + d * 0.6); } }
    const d = Math.hypot(c.tx - c.x, c.tz - c.z); let vx = 0, vz = 0; if (d > 0.7) { let ax = c.tx, az = c.tz; if (!clear(c.x, c.z, c.tx, c.tz)) { if (c.pathT <= 0) { c.path = route(c.x, c.z, c.tx, c.tz); c.pathT = c.st === 'home' ? 4 : 1; } while (c.path.length > 1 && Math.hypot(c.path[0][0] - c.x, c.path[0][1] - c.z) < 0.8) c.path.shift(); if (c.path.length) [ax, az] = c.path[0]; } const l = Math.hypot(ax - c.x, az - c.z) || 1; vx = ((ax - c.x) / l) * v; vz = ((az - c.z) / l) * v; }
    for (const o of this.cows) if (o !== c) { const ox = c.x - o.x, oz = c.z - o.z, q = Math.hypot(ox, oz); if (q < 1.7 && q > 0.01) { vx += (ox / q) * (1.7 - q) * 1.2; vz += (oz / q) * (1.7 - q) * 1.2; } } const k = 1 - Math.exp(-DT * 4); c.vx += (vx - c.vx) * k; c.vz += (vz - c.vz) * k; const sp = Math.hypot(c.vx, c.vz); if (sp > 0.25) c.face = turn(c.face, Math.atan2(c.vx, c.vz), 2.6 * DT); c.x += c.vx * DT; c.z += c.vz * DT; resolve(c, 0.5);
    const p = this.player, dx = p.x - c.x, dz = p.z - c.z, q = Math.hypot(dx, dz); if (q < 0.95 && q > 0.01 && p.st !== 'dead') { c.x -= (dx / q) * (0.95 - q) * 0.6; c.z -= (dz / q) * (0.95 - q) * 0.6; p.x += (dx / q) * (0.95 - q) * 0.4; p.z += (dz / q) * (0.95 - q) * 0.4; resolve(p, p.radius); }
  }

  // ---------- hands ----------
  private reach(): Near | null {
    const p = this.player; if (this.danger && this.sim.foes().some((f) => f.ai!.alert) && !this.duel) return null; if (this.duel) return null; const war = this.raid.on || this.raid.alarm; let best: Near | null = null, bd = 1e9; const look = (n: Near, r: number, bias = 0) => { const d = Math.hypot(n.x - p.x, n.z - p.z); if (d < r && d + bias < bd) { bd = d + bias; best = n; } };
    for (const s of this.story.spots()) if (s.label && (!war || s.brave)) look({ kind: 'spot', id: s.id, label: s.label, x: s.x, z: s.z }, s.r ?? 2.3, -1);
    for (const q of this.people) if (!q.inside && !q.off && !war) look({ kind: 'person', id: q.id, label: q.act === 'sleep' && q.id !== 'yatri' ? `${q.def.name} ko jagao` : `${q.def.name} se baat karo`, x: q.x, z: q.z }, q.act === 'sell' || q.act === 'hammer' ? 3.6 : 2.3);
    if (!this.raid.on) look({ kind: 'guru', id: 'guru', label: 'Guru se baat karo', x: GURU[0], z: GURU[1] }, 2.6);
    const h = HOUSES[0]; look({ kind: 'bed', id: 'home', label: 'Vishraam karo', x: h.x - 2.0, z: h.z - 0.6 }, 1.75); if (this.cart && !this.cart.go) look({ kind: 'cart', id: 'cart', label: 'Gaadi ke saath chalo', x: this.cart.x, z: this.cart.z }, 3.2);
    for (const c of this.cows) if (c.st === 'lost' && !(c.kap && this.story.step === 'c1_van')) look({ kind: 'cow', id: String(c.id), label: c.kap ? 'Kapila ko bulao' : 'Gaay ko bulao', x: c.x, z: c.z }, 2.8, -1); HERBS.forEach(([x, z], i) => { if (this.day >= this.picked[i]) look({ kind: 'herb', id: String(i), label: 'Booti chuno', x, z }, 1.9, 0.2); }); return best;
  }
  use(n: Near) {
    if (n.kind === 'person' || n.kind === 'guru') this.open(n.id); if (n.kind === 'cow') { const c = this.cows.find((q) => q.id === +n.id); if (c) { c.st = 'follow'; c.path = []; this.events.push({ k: 'moo', x: c.x, z: c.z }); this.toast('Vah tumhare peeche aayegi. Gaushala tak le chalo.'); } }
    if (n.kind === 'herb') { this.picked[+n.id] = this.day + 2; this.give('herb', 1); this.events.push({ k: 'item' }); this.toast('Jadi-booti mili'); } if (n.kind === 'cart' && this.cart) { this.cart.go = true; this.toast('Gaadi ke paas raho'); } if (n.kind === 'bed') this.rest();
    if (n.kind === 'spot') { const s = this.story.spots().find((q) => q.id === n.id); if (s?.fn) s.fn(this); else if (s?.say) this.scene('', s.say); }
  }
  open(who: string) { const s = this.story.scene(who); this.begin(who, s ?? hub(this, who as Speaker), !!s); }
  scene(who: string, items: Item[]) { this.begin(who, items, true); }
  private begin(who: string, items: Item[], story: boolean) {
    if (this.talk || this.sim.mode !== 'life') return; const t = (this.talk = new Talk(who, items, story)); this.chat = null; this.calls = []; this.near = null; for (const p of this.people) p.sayT = 0; this.sim.sheath = true; this.gather(t); if (t.next(this)) this.events.push({ k: 'talk' }); else this.hush();
  }
  /** Brings everyone who speaks to where they can be seen speaking. */
  private gather(t: Talk) {
    const pl = this.player, a0 = t.who ? standing(this, t.who) : null, a = a0 && Math.hypot(a0.x - pl.x, a0.z - pl.z) > 0.3 ? Math.atan2(a0.x - pl.x, a0.z - pl.z) : pl.face; const spots = [0.75, -0.75, 1.4, -1.4, 2.1, -2.1, 0, 3.1]; for (const id of t.cast) { const p = this.people.find((q) => q.id === id); if (!p) continue; const far = p.off || p.inside || Math.hypot(p.x - pl.x, p.z - pl.z) > 6.5; if (!far) continue; p.inside = false; p.off = false; p.act = 'stand'; p.key = ''; p.path = []; let ok = false; for (const r of [2.4, 3.2, 1.8]) { for (const s of spots) { const q = { x: pl.x + Math.sin(a + s) * r, z: pl.z + Math.cos(a + s) * r }; if (isBlocked(q.x, q.z) || !seeLine(pl.x, pl.z, q.x, q.z) || Math.hypot(q.x - GURU[0], q.z - GURU[1]) < 1 || this.people.some((o) => o !== p && !o.off && !o.inside && Math.hypot(o.x - q.x, o.z - q.z) < 0.9)) continue; p.x = p.tx = q.x; p.z = p.tz = q.z; ok = true; break; } if (ok) break; } p.face = Math.atan2(pl.x - p.x, pl.z - p.z); }
  }
  /** On to the next line. */
  advance() { const t = this.talk; if (!t || t.view.opts.length) return; if (t.next(this)) { if (this.talk === t) this.events.push({ k: 'line' }); } else if (this.talk === t) this.hush(); }
  pick(n: number | string) { const t = this.talk; if (!t || !t.view.opts.length) return; if (t.pick(this, n)) { if (this.talk === t) this.events.push({ k: 'line' }); } else if (this.talk === t) this.hush(); }
  hush() { if (this.talk) { this.talk = null; this.events.push({ k: 'endtalk' }); } }

  // ---------- trade ----------
  isOpen(id: ShopId) { const [a, b] = SHOPS[id].open, h = this.hour; return h >= a && h < b && !this.raid.on && !this.raid.alarm && !(id === 'trader' && (this.story.is('vasu', 3) || this.story.is('haatband', this.day))); }
  price(id: ShopId, i: ItemId, sell: boolean) { return sell ? sellPrice(id, this.shops[id], i, this.food) : buyPrice(id, this.shops[id], i, this.food); }
  buy(id: ShopId, i: ItemId) { const c = this.price(id, i, false), s = this.shops[id]; if (!c || this.coins < c) return false; if (i !== 'arrow' && this.count(i) >= 99) return false; this.coins -= c; s.purse += c; s.stock[i]!--; this.give(i, ITEMS[i].pack ?? 1); this.events.push({ k: 'coin', n: -c }); return true; }
  sell(id: ShopId, i: ItemId) { const c = this.price(id, i, true), s = this.shops[id], n = ITEMS[i].pack ?? 1; if (!c || this.count(i) < n || s.purse < c) return false; this.coins += c; s.purse -= c; s.stock[i] = (s.stock[i] ?? 0) + 1; this.give(i, -n); this.events.push({ k: 'coin', n: c }); return true; }
  upgrade(w: number) { const t = this.sim.gear.tier[w] + 1, g = GRADES[t as 2 | 3]; if (!g || this.coins < g.coins || this.count('iron') < g.iron) return false; this.coins -= g.coins; this.give('iron', -g.iron); this.sim.gear.tier[w] = t; this.toast(`${WEAPON_NAMES[w][t - 1]} ab tumhara hai`); this.events.push({ k: 'coin', n: -g.coins }, { k: 'gear' }); return true; }
  armour(a: number) { if (a <= this.armours || a > 3) return false; const c = ARMOURS[a].coins; if (this.coins < c) return false; this.coins -= c; this.armours = a; this.sim.gear.armour = a; this.toast(`${ARMOURS[a].name} dhaaran kiya`); this.events.push({ k: 'coin', n: -c }, { k: 'gear' }); return true; }
  wear(a: number) { if (a <= this.armours) { this.sim.gear.armour = a; this.events.push({ k: 'gear' }); } }
  eat(i?: ItemId) {
    const p = this.player, miss = p.max - p.hp; if (p.st === 'dead') return false; if (!i) { const c = IDS.filter((q) => ITEMS[q].heal && q !== 'herb' && this.count(q) > 0).sort((a, b) => ITEMS[a].heal! - ITEMS[b].heal!); i = c.find((q) => ITEMS[q].heal! >= miss) ?? c.at(-1); if (!i) { this.toast('Khaane ko kuch nahin hai', false); return false; } }
    if (!ITEMS[i].heal || this.count(i) < 1) return false; if (miss < 1) { this.toast('Tum swasth ho', false); return false; } this.give(i, -1); p.hp = Math.min(p.max, p.hp + ITEMS[i].heal!); this.events.push({ k: 'eat' }); return true;
  }
  mend() { const p = this.player, c = Math.ceil((p.max - p.hp) / 7); if (c < 1 || this.coins < c) return false; this.pay(-c); p.hp = p.max; this.events.push({ k: 'eat' }); return true; }

  // ---------- what to do next ----------
  goal(): { t: string; p: string; at?: [number, number] } {
    const s = this.sim, r = this.raid, own = this.story.def; if (r.on) { const n = s.foes().filter((f) => f.tag === 'raid').length + s.waves.length, out = this.cows.filter((c) => c.st === 'taken').length; return { t: own.plan ? own.t : this.raidName(), p: `${n} shatru shesh. ${out ? `Ve ${out === 1 ? 'ek gaay' : out + ' gaayein'} haank rahe hain!` : 'Unhe pashchim ki gaushala tak mat pahunchne do.'}`, at: [PEN.x + PEN.w, PEN.z] }; }
    if (r.alarm) return { t: 'Shatru nikat hain', p: 'Unhe gaayein chahiye. Pashchim ki gaushala ke saamne khade ho.', at: [PEN.x + PEN.w, PEN.z] };
    if (this.duel) return { t: 'Abhyas yuddh', p: `Paanch spasht prahaar. Tum ${this.duel.me}, shishya ${this.duel.him}.` }; const j = this.track && this.jobs[this.track]; const g = j && (j.st === 'on' || j.st === 'ready') ? JOBS[this.track as JobId].goal(this, j) : this.story.goal();
    if (g.at) for (const p of this.people) if (p.inside && !p.off && Math.hypot(p.x - g.at[0], p.z - g.at[1]) < 0.1) return { t: g.t, p: `${p.def.name} abhi ghar mein vishraam kar rahe hain. <kbd>T</kbd> dabakar tum bhi vishraam kar sakte ho.` }; return g;
  }
  raidText() { const h = this.raidIn; if (h > 30) return 'Abhi maarg shaant hain. Logon se milo, vyapaar karo, abhyas karo.'; const dawn = this.raid.hour < 12, day = this.raid.day - this.day; return `Durjaya ko shanka hai, ${day <= 0 ? (dawn ? 'suryoday se pehle' : 'aaj raat') : day === 1 ? (dawn ? 'kal suryoday se pehle' : 'kal raat') : 'sheeghra hi'} aakraman hoga.`; }

  // ---------- saving ----------
  save(): SaveGame {
    const p = this.player, e = this.sim.env; return { v: 3, story: this.story.save(), sheath: this.sim.sheath, name: this.name, day: e.day, hour: e.hour, weather: e.weather, x: p.x, z: p.z, hp: p.hp, weapon: p.weapon, coins: this.coins, bag: { ...this.bag }, ammo: this.count('arrow'), tier: [...this.sim.gear.tier], armour: this.sim.gear.armour, armours: this.armours, shops: JSON.parse(JSON.stringify(this.shops)), food: this.food, stores: this.stores, jobs: JSON.parse(JSON.stringify(this.jobs)), track: this.track, raid: { ...this.raid, on: false, alarm: false }, last: this.last, held: this.held, fell: this.fell, talkN: { ...this.talkN }, deeds: { ...this.deeds }, picked: [...this.picked], cows: this.cows.filter((c) => c.st !== 'taken').map((c) => ({ st: c.st === 'home' ? 'home' : 'lost', x: c.x, z: c.z, kap: c.kap })), camp: [...this.camp], clock: this.clock, seed: this.rng.s >>> 0 };
  }
  /** Rebuilds a game from a save, ignoring anything damaged. */
  static load(d: any): Life {
    const num = (v: any, a: number, b: number, q: number) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : q), int = (v: any, a: number, b: number, q: number) => Math.floor(num(v, a, b, q)); if (!d || typeof d !== 'object') d = {}; const l = new Life(int(d.seed, 0, 4294967295, 1)), p = l.player, e = l.sim.env;
    const old = !(d.v >= 3); l.name = typeof d.name === 'string' ? d.name.slice(0, 16) || 'Yoddha' : 'Yoddha'; e.day = l.day = int(d.day, 1, 1e5, 1); e.hour = num(d.hour, 0, 23.99, 7.6); if (typeof d.weather === 'string' && has(WEATHERS, d.weather)) e.set(d.weather as Weather, true);
    const at = { x: num(d.x, -75, 75, 0), z: num(d.z, -75, 40, 3.5) }; resolve(at, p.radius); p.x = at.x; p.z = at.z; p.hp = num(d.hp, 20, p.max, p.max); p.weapon = int(d.weapon, 0, WEAPONS.length - 1, 0); l.coins = int(d.coins, 0, 99999, 12); l.bag = {}; for (const i of IDS) { const n = int(d.bag?.[i], 0, 99, 0); if (n && i !== 'arrow') l.bag[i] = n; } l.sim.ammo = int(d.ammo, 0, 200, 20);
    l.sim.gear.tier = [0, 1, 2, 3].map((i) => int(d.tier?.[i], 1, 3, 1)); l.armours = int(d.armours, 0, 3, 0); l.sim.gear.armour = Math.min(l.armours, int(d.armour, 0, 3, 0));
    for (const id of Object.keys(SHOPS) as ShopId[]) { const s = d.shops?.[id]; if (!s) continue; l.shops[id].purse = int(s.purse, 0, 9999, SHOPS[id].purse); for (const i of IDS) { const n = int(s.stock?.[i], 0, 99, SHOPS[id].stock[i] ?? 0); if (n || i in SHOPS[id].stock) l.shops[id].stock[i] = n; } } l.food = num(d.food, 0.8, 1.8, 1); l.stores = num(d.stores, 0, 100, 100);
    l.story.load(old ? null : d.story); l.sim.sheath = d.sheath !== false; if (l.story.is('ashish')) p.max = 120; p.hp = num(d.hp, 20, p.max, p.max); for (const id of JOB_IDS) { const j = d.jobs?.[id]; if (!j || old) continue; l.jobs[id] = { st: ['open', 'on', 'ready', 'rest', 'done'].includes(j.st) ? j.st : 'open', n: int(j.n, 0, 99, 0), until: int(j.until, 0, 1e5, 0), who: PEOPLE.some((q) => q.id === j.who) ? j.who : id === 'deliver' && j.st === 'on' ? 'boatman' : '', day: int(j.day, 0, 1e5, 0) }; } if (l.jobs.duel.st === 'on' || l.jobs.duel.st === 'ready') l.jobs.duel.st = 'open'; l.track = JOB_IDS.includes(d.track) && ['on', 'ready'].includes(l.jobs[d.track as JobId].st) ? d.track : '';
    const r = d.raid ?? {}; l.raid = { n: int(r.n, 0, 999, 0), day: int(r.day, 1, 1e5, l.day + 1), hour: num(r.hour, 0, 23.9, 18.7), on: false, alarm: false, stolen: 0, kills: 0, told: !!r.told }; if (!l.story.free) l.raid.day = NO_RAID; else if (l.raid.day > l.day + 6) l.raid.day = l.day + 2; if (l.raidIn < 0.7) l.raid.day = l.day + 1; if (d.last && typeof d.last === 'object') l.last = { day: int(d.last.day, 0, 1e5, 0), held: !!d.last.held, lost: int(d.last.lost, 0, 20, 0) };
    l.held = int(d.held, 0, 999, 0); l.fell = int(d.fell, 0, 9999, 0); for (const k of ['talkN', 'deeds'] as const) if (!old && d[k] && typeof d[k] === 'object') for (const q of Object.keys(d[k])) if (q === 'guru' || l.people.some((o) => o.id === q)) l[k][q] = int(d[k][q], -99, 1e6, 0); if (Array.isArray(d.picked)) l.picked = HERBS.map((_, i) => int(d.picked[i], 0, 1e5, 0));
    if (Array.isArray(d.cows)) { l.cows = []; for (const c of d.cows.slice(0, 14)) { const q = l.addCow(); q.kap = !!c?.kap && !l.cows.some((o) => o !== q && o.kap); if (c?.st === 'lost') { q.st = 'lost'; q.x = q.tx = num(c.x, -75, 75, -60); q.z = q.tz = num(c.z, -75, 34, -30); resolve(q, 0.5); } } } const out = l.cows.filter((c) => c.st === 'lost'); if (l.jobs.cattle.st !== 'on') for (const c of out) if (!c.kap) c.st = 'home'; if (old) { l.start(false); l.day = e.day = 1; e.hour = 7.6; } if (Array.isArray(d.camp)) l.camp = d.camp.filter((k: any) => ['bandit', 'shield', 'archer'].includes(k)).slice(0, 8); if (l.jobs.camp.st === 'on' && !l.camp.length) l.camp = ['bandit', 'archer', 'shield', 'bandit'];
    l.clock = num(d.clock, 0, 1e9, 0); l.settle(); l.sim.mode = 'life'; return l;
  }
}
export interface SaveGame { v: number; name: string; day: number; hour: number; [k: string]: any }

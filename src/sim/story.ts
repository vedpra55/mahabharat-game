import { DT, type Fighter } from './sim';
import type { Life } from './life';
import type { Item } from './scene';
import type { Slot, Who } from './people';
import type { FoeKind } from './data';
import { CHAPTERS, STEPS, base } from './chapters';
import { clamp } from './rng';
/** The quest engine. The story is a set of steps; each one knows what it waits for and which step may follow. */
export interface Spot { id: string; x: number; z: number; /** no label means it is only there to be seen */ label?: string; m?: string; ry?: number; r?: number; say?: Item[]; fn?: (l: Life) => void; /** can be used while raiders are about */ brave?: boolean }
export interface RaidPlan { a: string; b: string; foes: { kind: FoeKind; from: number; at: number }[]; tokens: number; tough: number }
export type Place = Slot | 'off' | null;
export interface Step {
  ch: number; t: string; p: string | ((l: Life) => string); at?: (l: Life) => [number, number] | undefined; enter?: (l: Life) => void; tick?: (l: Life) => void;
  /** scenes that open when the player speaks with someone */ talk?: Partial<Record<Who | 'guru', (l: Life) => Item[] | null>>; /** extra things to ask in ordinary talk */ ask?: Partial<Record<Who | 'guru', (l: Life) => { t: string; then: Item[] }[]>>;
  spots?: (l: Life) => Spot[]; place?: Partial<Record<Who, (l: Life) => Place>>; /** no sleeping through this */ awake?: (l: Life) => boolean; /** the hour this step waits for: rest goes no further than that */ till?: number | ((l: Life) => number); fell?: (l: Life) => void; raid?: (l: Life, held: boolean, lost: number, fell: boolean) => void; plan?: (l: Life) => RaidPlan; open?: (l: Life) => void; mercy?: (l: Life, f: Fighter) => boolean; covers?: (l: Life) => [number, number][];
  /** where a loaded game picks up if this step cannot be entered halfway */ back?: string; chat?: { a: Who; b: Who; lines: [Who, string][] }[]; /** other people's troubles can wait */ busy?: boolean;
}
export const NO_RAID = 99999;
export class Story {
  step = 'start'; f: Record<string, number> = {}; notes: { c: number; t: string }[] = []; /** working memory of the current step, never saved */ w: any = {}; t = 0; day = 1; cues: { at: number; who: string; t: string }[] = []; heard = 0;
  constructor(private l: Life) {}
  get def(): Step { return STEPS[this.step]; }
  get free() { return this.step === 'ant'; }
  get ch() { return this.def.ch; }
  get chapter() { return CHAPTERS[this.ch] ?? ''; }
  is(k: string, v?: number) { const n = this.f[k] ?? 0; return v === undefined ? n !== 0 : n === v; }
  mark(k: string, n = 1) { this.f[k] = (this.f[k] ?? 0) + n; }
  set(k: string, v: number) { if (v) this.f[k] = v; else delete this.f[k]; }
  note(t: string) { this.notes.push({ c: this.ch, t: t.replaceAll('{n}', this.l.name) }); if (this.notes.length > 140) this.notes.shift(); }
  go(id: string) { this.step = id; this.w = {}; this.t = 0; this.day = this.l.day; this.cues = []; this.def.enter?.(this.l); this.l.events.push({ k: 'job' }); }
  /** Lines called out over the next seconds, by people who are there. */
  cue(list: [number, string, string][]) { for (const [at, who, t] of list) this.cues.push({ at: this.t + at, who, t }); }
  tick() {
    const l = this.l; if (l.talk || l.sim.mode !== 'life') return; this.t += DT; if (this.cues.length) this.cues = this.cues.filter((c) => { if (c.at > this.t) return true; l.cry(c.who, c.t); return false; });
    this.def.tick?.(l);
  }
  scene(who: string): Item[] | null { return (this.def.talk as any)?.[who]?.(this.l) ?? null; }
  asks(who: string) { return ((this.def.ask as any)?.[who]?.(this.l) ?? []) as { t: string; then: Item[] }[]; }
  spots(): Spot[] { return this.def.spots?.(this.l) ?? []; }
  covers() { return this.def.covers?.(this.l) ?? []; }
  place(id: Who): Place { const p = this.def.place?.[id]?.(this.l); return p ?? base(this.l, id); }
  awake() { return !!this.def.awake?.(this.l); }
  goal(): { t: string; p: string; at?: [number, number] } { const d = this.def; return { t: d.t, p: typeof d.p === 'string' ? d.p : d.p(this.l), at: d.at?.(this.l) }; }
  /** A raid the story calls for, at an hour today or, if that has gone by, tomorrow. */
  raidAt(hour: number, n = 0) { const l = this.l, r = l.raid; r.n = n; r.day = l.day + (l.hour > hour - 0.2 ? 1 : 0); r.hour = hour; r.told = false; }
  save() { return { step: this.step, f: { ...this.f }, notes: this.notes.map((n) => ({ ...n })), day: this.day }; }
  load(d: any) {
    if (!d || typeof d !== 'object') return; if (typeof d.step === 'string' && Object.prototype.hasOwnProperty.call(STEPS, d.step)) this.step = d.step; if (this.def.back) this.step = this.def.back;
    this.f = {}; if (d.f && typeof d.f === 'object') for (const k of Object.keys(d.f).slice(0, 200)) if (/^[a-z]\w{0,17}$/i.test(k) && typeof d.f[k] === 'number' && Number.isFinite(d.f[k])) this.f[k] = clamp(d.f[k], -1e5, 1e5);
    if (Array.isArray(d.notes)) this.notes = d.notes.filter((n: any) => n && typeof n.t === 'string' && typeof n.c === 'number').slice(-140).map((n: any) => ({ c: clamp(Math.floor(n.c) || 0, 0, 6), t: n.t.slice(0, 400) })); this.day = typeof d.day === 'number' && Number.isFinite(d.day) ? clamp(Math.floor(d.day), 1, 1e5) : this.l.day;
  }
}
/** How someone feels about the player, in one word. */
export const bondOf = (n: number) => (n < 0 ? 'Rusht' : n < 2 ? 'Parichit' : n < 5 ? 'Mitra' : n < 9 ? 'Param mitra' : 'Parivaar samaan');

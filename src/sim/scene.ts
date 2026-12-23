import type { Life } from './life';
import { defOf } from './people';
import { GURU } from './world';
/**
 * Conversations. A scene is a list: spoken lines, choices, conditions and effects.
 * `me` is the player's own voice; `{n}` in a line becomes the player's name.
 */
export type Say = [who: string, text: string, gesture?: Gesture];
export type Gesture = 'point' | 'refuse' | 'namaste' | 'fear' | 'laugh' | 'think' | 'angry' | 'sad' | 'give' | 'hush' | 'proud' | '';
/** `k` is the character a choice shows: dharma, neeti or krodh. The player never sees it. */
export interface Choice { t: string; k?: 'd' | 'n' | 'k'; id?: string; then: Item[]; bye?: boolean }
export type Item = Say | { ask: Choice[] } | { menu: (l: Life) => Choice[] } | { do: (l: Life) => void } | { if: (l: Life) => unknown; then: Item[]; else?: Item[] } | { go: (l: Life) => Item[] } | { dark: string; head?: string };
export interface View { by: string; name: string; role: string; text: string; opts: { id: string; t: string }[]; gest: Gesture; dark: boolean; head: string; n: number }
const NONE: View = { by: '', name: '', role: '', text: '', opts: [], gest: '', dark: false, head: '', n: 0 };
export const nameOf = (l: Life, who: string) => (who === 'me' ? l.name : who === 'guru' ? 'Guru' : who ? defOf(who).name : '');
export const roleOf = (who: string) => (who === 'me' || !who ? '' : who === 'guru' ? 'Shastra-guru' : defOf(who).role);
/** Everyone who speaks in a scene, other than the player. */
export function castOf(items: Item[], out = new Set<string>()) { for (const i of items) { if (Array.isArray(i)) { if (i[0] && i[0] !== 'me') out.add(i[0]); } else if ('ask' in i) i.ask.forEach((c) => castOf(c.then, out)); else if ('if' in i) { castOf(i.then, out); if (i.else) castOf(i.else, out); } } return out; }

export class Talk {
  view: View = NONE; cast: Set<string>; private stack: { list: Item[]; i: number }[]; private opts: Choice[] = []; private menu = false; n = 0; done = false; /** who the player looks at while speaking */ face: string;
  constructor(public who: string, items: Item[], /** part of the story: cannot be walked away from */ public story: boolean) { this.cast = castOf(items); if (who) this.cast.add(who); this.face = who || [...this.cast][0] || ''; this.stack = [{ list: items, i: 0 }]; }
  /** Runs on to the next thing to show. Returns false when the scene is over. */
  next(l: Life): boolean {
    if (this.opts.length) return true;
    for (let guard = 0; guard < 500; guard++) {
      const f = this.stack.at(-1); if (!f) { this.done = true; return false; } const it = f.list[f.i]; if (!it) { this.stack.pop(); continue; }
      if (Array.isArray(it)) { f.i++; const [by, t, g] = it, text = t.replaceAll('{n}', l.name); this.view = { by, name: nameOf(l, by), role: roleOf(by), text, opts: [], gest: g ?? '', dark: false, head: '', n: ++this.n }; l.log(by, text); this.offer(l); return true; }
      if ('dark' in it) { f.i++; this.view = { ...NONE, text: it.dark, head: it.head ?? '', dark: true, n: ++this.n }; if (it.dark) l.log('', it.dark); this.offer(l); return true; }
      if ('do' in it) { f.i++; it.do(l); if (l.talk && l.talk !== this) return true; continue; }
      if ('if' in it) { f.i++; const b = it.if(l) ? it.then : it.else; if (b) this.stack.push({ list: b, i: 0 }); continue; }
      if ('go' in it) { f.i++; this.stack.push({ list: it.go(l), i: 0 }); continue; }
      this.offer(l); if (this.opts.length) { this.view = { ...this.view, n: ++this.n }; return true; } f.i++;
    }
    this.done = true; return false;
  }
  /** If choices come straight after the line on screen, they are shown with it. */
  private offer(l: Life) {
    for (let k = this.stack.length - 1; k >= 0; k--) { const f = this.stack[k], it = f.list[f.i]; if (!it) continue; if (Array.isArray(it) || !('ask' in it || 'menu' in it)) return; this.menu = 'menu' in it; this.opts = 'menu' in it ? it.menu(l) : it.ask; this.stack.length = k + 1; this.view = { ...this.view, opts: this.opts.map((o, i) => ({ id: o.id ?? String(i), t: o.t.replaceAll('{n}', l.name) })) }; return; }
  }
  pick(l: Life, n: number | string): boolean {
    const c = typeof n === 'number' ? this.opts[n] : this.opts.find((o, i) => (o.id ?? String(i)) === n); if (!c) return true; this.opts = []; const f = this.stack.at(-1)!; if (!this.menu) f.i++; this.view = { ...this.view, opts: [] };
    l.log('me', c.t.replaceAll('{n}', l.name)); if (c.k) l.story.mark(('x' + c.k) as string, 1); if (c.bye) this.stack = []; this.stack.push({ list: c.then, i: 0 }); return this.next(l);
  }
}
/** Where a speaker stands. */
export function standing(l: Life, who: string): { x: number; z: number; face: number } | null { if (who === 'me') return l.player; if (who === 'guru') return { x: GURU[0], z: GURU[1], face: 0 }; if (!who) return null; return l.people.find((p) => p.id === who) ?? null; }

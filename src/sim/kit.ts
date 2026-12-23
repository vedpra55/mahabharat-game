import type { Life } from './life';
import type { Act, Slot, Who } from './people';
import { GURU, HOUSES, bank } from './world';
/** Small helpers the chapters are written with. */
export const P = (x: number, z: number, act: Act = 'stand', face?: number): Slot => ({ from: 0, at: [x, z], act, face, dry: true });
export const by = (who: Who) => (l: Life): [number, number] => { const p = l.person(who); return [p.x, p.z]; };
export const guru = (): [number, number] => GURU;
export const house = (id: string) => HOUSES.find((h) => h.id === id)!;
export const shore = (x: number, back = 2.4): [number, number] => [x, bank(x) - back];
export const dist = (l: Life, x: number, z: number) => Math.hypot(l.player.x - x, l.player.z - z);
export const night = (l: Life) => l.hour >= 18.4 || l.hour < 5;
export const TREE = (a: number, d = 4.4): [number, number] => [-19 + Math.sin(a) * d, 13 + Math.cos(a) * d];
export const REST = '<kbd>T</kbd> dabakar vishraam kar sakte ho.';
const NUM = ['ek bhi nahin', 'ek', 'do', 'teen', 'chaar', 'paanch', 'chhah', 'saat', 'aath', 'nau', 'das', 'gyaarah', 'barah'];
export const ginti = (n: number) => NUM[n] ?? String(n);
export const Cap = (s: string) => s[0].toUpperCase() + s.slice(1);

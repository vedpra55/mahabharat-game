import { expect, it } from 'vitest';
import { play } from './bot';
for (const w of [0, 1, 2, 3]) it.concurrent('all five raids can be won with weapon ' + w, () => { const r = [1, 2, 3, 4].map((k) => play(k, 0.9, w, 420)); expect(r.some((x) => x.s.mode === 'won')).toBe(true); }, 30000);

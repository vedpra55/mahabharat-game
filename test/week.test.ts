import { describe, expect, it } from 'vitest';
import { JOB_IDS } from '../src/sim/jobs';
import { week } from './week';
describe('a whole week in the village', () => {
  it.concurrent.each([[1, 0.9], [2, 0.4]])('seed %i, skill %f: side stories get done, raids come, coins stay sane, saves hold', (seed, skill) => {
    const r = week(seed, skill, 7), l = r.life, total = Object.values(r.done).reduce((a, b) => a + b, 0);
    expect(total).toBeGreaterThanOrEqual(3); expect(l.held + (l.last?.held === false ? 1 : 0)).toBeGreaterThan(0); expect(l.cows.length).toBeGreaterThan(3); expect(l.coins).toBeLessThan(1500); expect(l.ghosts).toBeLessThan(6); expect(JOB_IDS.every((j) => l.jobs[j])).toBe(true);
  }, 60000);
});

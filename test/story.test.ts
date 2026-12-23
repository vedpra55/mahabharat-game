// @ts-expect-error there are no node types here, and only this test needs them
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Life } from '../src/sim/life';
import { idle } from '../src/sim/sim';
import { JOBS, JOB_IDS, type JobId } from '../src/sim/jobs';
import { STEPS } from '../src/sim/chapters';
import { EXTRAS, PEOPLE } from '../src/sim/people';
import { isBlocked, route } from '../src/sim/nav';
import { Rng } from '../src/sim/rng';
import { tell, type Way } from './story';

const FIVE = [1, 2, 3, 4, 5];
describe('the story', () => {
  const turns = (i: (o: string[]) => number) => { let n = 0; return (o: string[], step: string) => (step === 'c3_jaanch' ? n++ % o.length : i(o)); };
  const ways: [string, number, Way][] = [['always the first answer', 1, { pick: () => 0 }], ['always the last answer, reloading at every step', 2, { pick: turns((o) => o.length - 1), reload: true }], ['walking straight up to everyone', 3, { pick: turns((o) => 1 % o.length), loud: true }], ['never fighting back', 4, { pick: () => 0, meek: true, skill: 0.3 }]];
  it.concurrent.each(ways)('reaches its end %s', (_n, seed, way) => {
    const r = tell(seed, way); expect(r.stuck).toBe(''); const cs = new Set(r.life.story.notes.map((n) => n.c)); for (const c of FIVE) expect(cs.has(c), 'chapter ' + c).toBe(true); expect(r.life.story.free).toBe(true); expect(r.life.coins).toBeGreaterThanOrEqual(0);
  }, 60000);
  it.concurrent.each([11, 12, 13])('reaches its end with random answers and random reloads, seed %i', (seed) => {
    const a = new Rng(seed * 7 + 1), r = tell(seed, { pick: (o) => Math.floor(a.next() * o.length), skill: 0.3 + 0.2 * (seed % 4), idlers: new Rng(seed) }); expect(r.stuck).toBe('');
  }, 60000);
});

describe('every step', () => {
  const at = (step: string, seed = 1, h?: number) => { const l = new Life(seed); l.start(false); l.talk = null; if (h !== undefined) l.sim.env.hour = h; l.story.go(step); l.settle(); return l; };
  it('survives being saved, loaded, slept through and left alone', () => {
    for (const step of Object.keys(STEPS)) for (const h of [7, 13, 20.5]) { let l = at(step, 1, h); for (let i = 0; i < 240; i++) { l.step(idle()); l.sim.events.length = 0; l.events.length = 0; } l = Life.load(JSON.parse(JSON.stringify(l.save()))); l.rest(); for (let i = 0; i < 240; i++) { l.step(idle()); l.sim.events.length = 0; l.events.length = 0; } expect(Number.isFinite(l.player.x + l.hour + l.coins), step).toBe(true); const g = l.goal(); expect(g.t.length > 0 && (g.p.length > 0 || step === 'start'), step).toBe(true); expect(g.t + g.p).not.toMatch(/undefined|NaN/); }
  }, 60000);
  it('puts people, goals and things where feet can reach them', () => {
    const can = (x: number, z: number) => { for (const [dx, dz] of [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2], [2, 2], [-2, 2], [2, -2], [-2, -2]]) if (!isBlocked(x + dx, z + dz) && route(-1.5, 4.2, x + dx, z + dz).length) return true; return false; };
    for (const step of Object.keys(STEPS)) for (const h of [7, 13, 18, 21]) { const l = at(step, 1, h); for (const p of l.people) if (!p.off && !p.inside) expect(can(p.x, p.z), `${step} ${h} ${p.id} ${p.x.toFixed(1)},${p.z.toFixed(1)}`).toBe(true); for (const s of l.story.spots()) if (s.label) expect(can(s.x, s.z), `${step} ${s.id}`).toBe(true); const g = l.goal().at; if (g) expect(can(g[0], g[1]), `${step} goal ${g}`).toBe(true); for (const c of l.story.covers()) expect(isBlocked(c[0], c[1]), `${step} cover ${c}`).toBe(false); }
  }, 60000);
});

describe('side stories', () => {
  /** Follows every branch: tries answers in counting order until all have been heard. */
  const branches = (make: () => Life, id: JobId, check: (l: Life, path: number[]) => void) => { const todo: number[][] = [[]]; let n = 0; while (todo.length && n++ < 400) { const path = todo.pop()!, l = make(), taken: number[] = []; let k = 0; while (l.talk && k++ < 120) { const o = l.talk.view.opts; if (!o.length) { l.advance(); continue; } const i = path[taken.length] ?? 0; if (taken.length >= path.length) for (let q = 1; q < o.length; q++) if (taken.length < 4) todo.push([...taken, q]); taken.push(i); l.pick(i); } expect(k, `${id} ${path} never ends`).toBeLessThan(120); check(l, taken); } return n; };
  const base = (vasu: number, ch = 2) => { const l = new Life(3); l.start(false); l.startFree(); l.sim.env.hour = 10; l.settle(); if (vasu) l.story.set('vasu', vasu); void ch; return l; };
  it.each(JOB_IDS)('%s: every way of being asked and thanked ends well', (id) => {
    for (const vasu of [0, 1, 2]) {
      let took = 0; branches(() => { const l = base(vasu); l.talk = null; (l as any).scene(JOBS[id].giver, JOBS[id].offer(l)); return l; }, id, (l) => { if (['on', 'ready'].includes(l.jobs[id].st) || l.duel) took++; }); expect(took, 'can be accepted').toBeGreaterThan(0);
      if (id === 'duel' || id === 'deliver') continue; branches(() => { const l = base(vasu); l.accept(id); l.jobs[id].st = 'ready'; if (id === 'herbs') l.give('herb', 5); l.open(JOBS[id].giver); return l; }, id, (l, p) => { expect(l.jobs[id].st, `${p}`).toBe('done'); expect(l.coins).toBeGreaterThanOrEqual(0); });
    }
  });
});

describe('language', () => {
  const src = readdirSync('src/sim').filter((f: string) => /^(chapters\d?|chatter|talk|jobs|people|goods|story|life|env|data)\.ts$/.test(f)).map((f: string) => [f, readFileSync('src/sim/' + f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')] as const);
  const FOREIGN = 'lekin magar agar sirf zaroor zaroori shayad khabar dushman dost raasta raaste darwaza darwaze awaaz hawa maaf maafi shukriya bahadur hamesha roz jaldi aadmi aurat bazaar bazar kam zyada bilkul khaali mausam taraf kinaara kinaare dil khoon nishaan taaqat himmat zindagi waqt intezaar koshish garam raaz sawaal jawaab dard andar yaad umeed zahar keemat duniya shor fauj khatra mushkil aasaan taiyaar khatm shuru jagah charaagah charagaah toofaan galat cheez kaafi matlab khush sheher sahab hazaar khayal bimaar dawa dawai mehnat hukum gawah kasam qasam saaf tez masla ilaaj imaandaar sardar subah baad vaapas wapas tarah saal shaam talash pareshaan nazar shikaar deewaar kaagaz pasand sharm shaadi shak umar yaar zameen zinda zor hisaab inaam izzat maal maalik majboor mazboot saza vajah vaada safed roshni parda jaanwar jung kharaab badan chehra dimaag aakhir balki neeyat fikr gussa haal kismat aadat ijaazat salaam maidaan sipahi'.split(' ');
  it('uses no words that came later', () => { const bad: string[] = []; for (const [f, t] of src) for (const w of FOREIGN) { const m = t.match(new RegExp(`['\`][^'\`\\n]*\\b${w}\\b[^'\`\\n]*['\`]`, 'i')); if (m && / /.test(m[0])) bad.push(`${f}: ${w}: ${m[0].slice(0, 90)}`); } expect(bad).toEqual([]); });
  it('has no English left in what people say', () => { const bad: string[] = []; for (const [f, t] of src) if (f !== 'life.ts') for (const m of t.matchAll(/\[['"](\w+)['"], ['"`]([^\n]*?)['"`][,\]]/g)) if (/\b(and|you|your|with|have|this|that|will|bread|money|day|night|coins?|raiders?|good|please)\b/i.test(m[2].replace(/\$\{[^}]*\}/g, ''))) bad.push(f + ': ' + m[2].slice(0, 80)); expect(bad).toEqual([]); });
  it('gives everyone a name and a trade', () => { for (const p of [...PEOPLE, ...EXTRAS]) { expect(p.name.length).toBeGreaterThan(2); expect(p.role.length).toBeGreaterThan(2); expect(p.name + p.role).not.toMatch(/'s |\bthe\b/i); } });
});

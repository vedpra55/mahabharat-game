import { describe, expect, it } from 'vitest';
import { Life } from '../src/sim/life';
import { idle } from '../src/sim/sim';
import { IDS, SHOPS, type ItemId, type ShopId } from '../src/sim/goods';
import { PEOPLE, slotAt } from '../src/sim/people';
import { JOBS, JOB_IDS } from '../src/sim/jobs';
import { inPen, GATE, HERBS } from '../src/sim/world';
import { clear, isBlocked, route } from '../src/sim/nav';
import { bot } from './bot';

const run = (l: Life, secs: number, input = idle) => { for (let i = 0; i < secs * 60; i++) { l.step(input()); l.sim.events.length = 0; l.events.length = 0; } };
const fresh = (seed = 1) => { const l = new Life(seed); l.start(false); l.startFree(); return l; };
/** Walks the player somewhere, by the same paths everyone uses. */
function walk(l: Life, x: number, z: number, near = 1.2, max = 120) { const p = l.player; for (let i = 0; i < max * 60; i++) { if (Math.hypot(p.x - x, p.z - z) < near) return true; let t: [number, number] = [x, z]; if (!clear(p.x, p.z, x, z)) t = route(p.x, p.z, x, z)[0] ?? t; const d = Math.hypot(t[0] - p.x, t[1] - p.z) || 1, k = idle(); k.mx = (t[0] - p.x) / d; k.mz = (t[1] - p.z) / d; l.step(k); l.sim.events.length = 0; l.events.length = 0; } return false; }
const finite = (l: Life) => { for (const o of [...l.people, ...l.cows, ...l.sim.fighters]) if (!Number.isFinite(o.x + o.z + o.face)) return false; return Number.isFinite(l.coins + l.food + l.hour); };

describe('villagers', () => {
  it('reach every post in the day and never get stuck for good', () => {
    const l = fresh(5); l.raid.day = 999; const seen = new Set<string>();
    for (let i = 0; i < 900 * 2 * 60; i++) { l.step(idle()); l.sim.events.length = 0; l.events.length = 0; if (i % 30 === 0) for (const p of l.people) if (p.act !== 'walk') seen.add(p.id + slotAt(p.def, l.hour).from); }
    for (const p of PEOPLE) for (const s of p.day) expect(seen.has(p.id + s.from), `${p.id} ${s.from}`).toBe(true); expect(l.ghosts).toBeLessThan(6); expect(finite(l)).toBe(true);
  }, 30000);
  it('go in out of the rain, and hide when the conch sounds', () => {
    const l = fresh(2); l.raid.day = 999; l.sim.env.hour = 10; l.settle(); l.sim.env.set('rain', true); run(l, 60); const out = l.people.filter((p) => !p.inside && !p.off && !p.slot.dry && p.id !== 'guard'); expect(out.map((p) => p.id)).toEqual([]);
    const m = fresh(2); m.sim.env.hour = 17.9; m.settle(); m.raid.day = 1; m.raid.hour = 18.2; run(m, 20); expect(m.raid.alarm || m.raid.on).toBe(true); run(m, 40); expect(m.people.filter((p) => p.id !== 'guard' && !p.off && !p.inside && !p.slot.dry).length).toBe(0);
  }, 30000);
  it('light every lamp by nightfall and put them out at dawn', () => { const l = fresh(4); l.raid.day = 999; l.sim.env.hour = 17; l.settle(); expect(l.lit.some(Boolean)).toBe(false); run(l, 900 * 3 / 24); expect(l.lit.every(Boolean)).toBe(true); l.pass(6.5); run(l, 2); expect(l.lit.some(Boolean)).toBe(false); }, 30000);
  it('always have something to say, whatever is asked', () => { for (const h of [2, 6, 10, 18, 22]) for (const w of ['clear', 'rain'] as const) for (const id of [...PEOPLE.map((p) => p.id as string), 'guru']) for (const n of [0, 1, 2, 3]) { const l = fresh(1 + n); l.sim.env.hour = h; l.sim.env.set(w, true); l.open(id); let k = 0; while (l.talk && k++ < 60) { const v = l.talk.view; expect(v.text.length + v.head.length, `${id} ${h}`).toBeGreaterThan(1); expect(v.text).not.toMatch(/undefined|NaN|\$\{|\{n\}|  /); if (v.opts.length) l.pick(k > 25 ? v.opts.length - 1 : (n + k) % v.opts.length); else l.advance(); } expect(k, `${id} never stops`).toBeLessThan(60); } });
});

describe('trade', () => {
  it('has no way to make money from thin air', () => {
    for (const food of [0.8, 1, 1.8]) for (const id of Object.keys(SHOPS) as ShopId[]) for (const i of IDS) { const l = fresh(); l.food = food; l.coins = 5000; const c = l.coins; let n = 0; while (n < 30 && l.buy(id, i)) n++; while (l.sell(id, i)); expect(l.coins, `${id} ${i}`).toBeLessThanOrEqual(c); }
  });
  it('lets a patient carrier earn a little, but not a fortune', () => {
    const l = fresh(); l.coins = 400; const start = l.coins; let best = 0;
    for (let day = 0; day < 6; day++) { const before = l.coins; for (let r = 0; r < 40; r++) { let gain = 0, pick: [ShopId, ShopId, ItemId] | null = null; for (const a of Object.keys(SHOPS) as ShopId[]) for (const b of Object.keys(SHOPS) as ShopId[]) for (const i of IDS) { const c = l.price(a, i, false), s = l.price(b, i, true); if (c && s - c > gain && l.shops[b].purse >= s) { gain = s - c; pick = [a, b, i]; } } if (!pick || !l.buy(pick[0], pick[2])) break; expect(l.sell(pick[1], pick[2])).toBe(true); } best = Math.max(best, l.coins - before); l.pass(l.hour); }
    expect(l.coins).toBeGreaterThan(start + 20); expect(best).toBeLessThan(45);
  });
  it('makes food dearer after a lost raid and shuts at night', () => { const l = fresh(); l.sim.env.hour = 9; const p = l.price('mother', 'roti', false); (l as any).raid.stolen = 3; (l as any).closeRaid(false); l.shops.mother.stock.roti = 9; expect(l.price('mother', 'roti', false)).toBeGreaterThan(p); expect(l.isOpen('mother')).toBe(true); l.sim.env.hour = 22; for (const id of Object.keys(SHOPS) as ShopId[]) expect(l.isOpen(id)).toBe(false); });
  it('never lets coins or stock go below zero', () => { const l = fresh(); l.coins = 3; for (const id of Object.keys(SHOPS) as ShopId[]) for (const i of IDS) for (let n = 0; n < 40; n++) { l.buy(id, i); l.sell(id, i); expect(l.coins).toBeGreaterThanOrEqual(0); expect(l.shops[id].purse).toBeGreaterThanOrEqual(0); expect(l.shops[id].stock[i] ?? 0).toBeGreaterThanOrEqual(0); } });
  it('smith work costs coins and iron and changes the gear', () => { const l = fresh(); expect(l.upgrade(0)).toBe(false); l.coins = 1000; expect(l.upgrade(0)).toBe(false); l.give('iron', 7); expect(l.upgrade(0)).toBe(true); expect(l.upgrade(0)).toBe(true); expect(l.upgrade(0)).toBe(false); expect(l.sim.gear.tier[0]).toBe(3); expect(l.count('iron')).toBe(0); expect(l.armour(2)).toBe(true); expect(l.armour(1)).toBe(false); l.wear(0); expect(l.sim.gear.armour).toBe(0); });
});

describe('jobs', () => {
  it('cattle: find two cows and lead them home', () => { const l = fresh(3); l.raid.day = 999; l.accept('cattle'); expect(l.cows.filter((c) => c.st === 'lost').length).toBe(2); for (let k = 0; k < 2; k++) { const c = l.cows.find((q) => q.st === 'lost')!; expect(walk(l, c.x, c.z, 2)).toBe(true); run(l, 0.1); const e = idle(); e.go = true; l.step(e); expect(c.st).toBe('follow'); expect(walk(l, GATE[0], GATE[1], 1.5)).toBe(true); walk(l, GATE[0] - 7, GATE[1], 1); run(l, 14); expect(inPen(c.x, c.z)).toBe(true); expect(c.st).toBe('home'); } expect(l.jobs.cattle.st).toBe('ready'); const m = l.coins; l.finish('cattle'); expect(l.coins).toBe(m + JOBS.cattle.pay); expect(l.jobs.cattle.st).toBe('done'); }, 60000);
  it('herbs: gather, hand in, and they grow back', () => { const l = fresh(3); l.raid.day = 999; l.accept('herbs'); let got = 0; for (const [x, z] of HERBS) { if (got >= 5) break; expect(isBlocked(x, z)).toBe(false); if (!walk(l, x, z, 1)) continue; run(l, 0.05); const e = idle(); e.go = true; l.step(e); if (l.count('herb') > got) got++; } expect(l.count('herb')).toBe(5); run(l, 0.1); expect(l.jobs.herbs.st).toBe('ready'); l.finish('herbs'); expect(l.count('herb')).toBe(0); expect(l.count('balm')).toBe(1); }, 60000);
  it('parcel: paid once, whoever is asked and however often', () => { const l = fresh(6); l.sim.env.hour = 9; l.settle(); l.accept('deliver'); expect(l.jobs.deliver.who).toBe('boatman'); const c = l.coins; for (let k = 0; k < 3; k++) { l.open('boatman'); let n = 0; while (l.talk && n++ < 40) l.talk.view.opts.length ? l.pick(l.talk.view.opts.length - 1) : l.advance(); } expect(l.coins - c).toBe(JOBS.deliver.pay); expect(l.jobs.deliver.st).toBe('done'); });
  for (const skill of [0.9]) it('cart, camp and duel can all be finished by a fighter', () => {
    let won = 0; for (const id of ['cart', 'camp', 'duel'] as const) for (const seed of [1, 2]) { const l = fresh(seed); l.raid.day = 999; if (id === 'cart') l.pass(20); l.sim.gear.armour = 1; l.accept(id); const b = bot(l.sim, skill, 0); const go = id === 'camp' ? [59, -52] : id === 'cart' ? [-0.6, -39] : null; if (go) walk(l, go[0], go[1], id === 'camp' ? 9 : 2.4); if (id === 'cart') { run(l, 0.1); const e = idle(); e.go = true; l.step(e); expect(l.cart?.go).toBe(true); }
      for (let t = 0; t < 60 * 170 && l.jobs[id].st === 'on' && l.fell === 0; t++) { let i = b(); if (id === 'duel' && l.duel) { const f = l.sim.byId(l.duel.id); if (!f) break; } if (l.cart && !l.sim.foes().length) { const c = l.cart, d = Math.hypot(c.x - l.player.x, c.z - l.player.z); i = idle(); if (d > 2.5) { i.mx = (c.x - l.player.x) / d; i.mz = (c.z - l.player.z) / d; } } l.step(i); l.sim.events.length = 0; l.events.length = 0; } if (['ready', 'rest', 'done'].includes(l.jobs[id].st) && l.fell === 0) won++; } expect(won).toBeGreaterThanOrEqual(5);
  }, 60000);
  it('dropping any job leaves the village in order', () => { for (const id of JOB_IDS.filter((j) => j !== 'duel')) { const l = fresh(2); l.raid.day = 999; l.accept(id); run(l, 1); l.drop(id); run(l, 1); expect(l.jobs[id].st).toBe('open'); expect(l.cows.filter((c) => c.st !== 'home').length).toBe(0); expect(l.track).toBe(''); } });
});

describe('raids', () => {
  const raid = (seed: number, fight: boolean) => { const l = fresh(seed); l.sim.env.hour = 18; l.settle(); l.raid.day = 1; l.raid.hour = 18.3; const p = l.player; p.x = -38; p.z = 10; const b = bot(l.sim, 0.9, 0); const n = l.cattle; let t = 0; for (; t < 60 * 260 && !l.last; t++) { const near = l.sim.foes().some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 26); l.step(fight && near ? b() : idle()); if (!fight) { p.hp = p.max; p.x = 60; p.z = 25; } l.sim.events.length = 0; l.events.length = 0; } return { l, n, t }; };
  it('a defended herd stays home and the village pays', () => { let held = 0; for (const s of [1, 2, 3]) { const { l } = raid(s, true); expect(l.last).toBeTruthy(); if (l.last!.held) held++; expect(l.raid.on).toBe(false); expect(l.raidIn).toBeGreaterThan(20); } expect(held).toBeGreaterThanOrEqual(2); }, 60000);
  it('an undefended herd is robbed, and it ends', () => { const { l, n, t } = raid(4, false); expect(l.last).toBeTruthy(); expect(l.last!.held).toBe(false); expect(l.cattle).toBeLessThan(n); expect(l.cattle).toBe(n - l.last!.lost); expect(t / 60).toBeLessThan(240); }, 60000);
  it('a fall costs coins, not progress', () => { const l = fresh(7); l.sim.env.hour = 18; l.raid.day = 1; l.raid.hour = 18.2; l.coins = 200; l.held = 2; run(l, 25); expect(l.raid.on).toBe(true); l.player.hp = 0; (l.sim as any).kill(l.player, 0, 1); run(l, 4); expect(l.sim.mode).toBe('life'); expect(l.player.hp).toBeGreaterThan(50); expect(l.coins).toBe(170); expect(l.held).toBe(2); expect(l.fell).toBe(1); expect(l.raid.on).toBe(false); expect(l.cattle).toBeLessThan(8); run(l, 3); expect(l.sim.foes().length).toBe(0); });
  it('sleep cannot skip a raid', () => { const l = fresh(1); l.raid.day = 1; l.raid.hour = 20; l.sim.env.hour = 17; l.sleep(6.5); expect(l.hour).toBeLessThan(20); expect(l.day).toBe(1); run(l, 5); expect(l.raid.alarm).toBe(true); l.sleep(6.5); expect(l.day).toBe(1); });
});

describe('saving', () => {
  it('brings everything back', () => { const l = fresh(9); l.name = 'Arka'; run(l, 30); l.coins = 321; l.give('balm', 3); l.sim.gear.tier = [2, 1, 3, 1]; l.armours = 2; l.sim.gear.armour = 1; l.accept('cattle'); l.accept('camp'); l.accept('herbs'); l.give('herb', 2); run(l, 1); l.player.x = 5; l.player.z = 6; const d = l.save(), m = Life.load(JSON.parse(JSON.stringify(d))); const a: any = m.save(), b: any = d; for (const k of ['name', 'day', 'coins', 'bag', 'ammo', 'tier', 'armour', 'armours', 'shops', 'jobs', 'track', 'held', 'story', 'sheath', 'camp', 'x', 'z', 'picked']) expect(a[k], k).toEqual(b[k]); expect(m.cows.filter((c) => c.st === 'lost').length).toBe(2); expect(m.cattle).toBe(l.cattle); run(m, 5); expect(finite(m)).toBe(true); });
  it('survives a damaged save', () => { const good: any = fresh(3).save(); const junk = [null, undefined, NaN, -5, 1e99, 'x', [], {}, { a: 1 }, true]; expect(() => Life.load(null)).not.toThrow(); for (const k of Object.keys(good)) for (const j of junk) { const m = Life.load({ ...good, [k]: j }); expect(finite(m), `${k} ${String(j)}`).toBe(true); m.step(idle()); expect(m.coins).toBeGreaterThanOrEqual(0); expect(m.player.hp).toBeGreaterThan(0); } }, 60000);
  it('cannot be used to dodge a raid for good', () => { const l = fresh(3); l.raid.day = 1; l.raid.hour = 18.5; l.sim.env.hour = 18.4; const m = Life.load(l.save()); expect(m.raid.day).toBe(2); expect(m.raidIn).toBeLessThan(30); });
});

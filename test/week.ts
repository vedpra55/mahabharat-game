// A virtual villager's friend: plays whole days through the same inputs and buttons a person has.
import { Life } from '../src/sim/life';
import { idle } from '../src/sim/sim';
import { JOBS, JOB_IDS, type JobId } from '../src/sim/jobs';
import { HOUSES, PEN } from '../src/sim/world';
import { clear, route } from '../src/sim/nav';
import { GRADES, ARMOURS } from '../src/sim/goods';
import { bot } from './bot';
export interface Report { log: string[]; done: Record<string, number>; days: { day: number; coins: number; gear: string; cows: number; held: number; fell: number }[]; stuck: string[]; life: Life }
export function week(seed: number, skill: number, days: number): Report {
  let l = new Life(seed); l.start(false); let fight = bot(l.sim, skill, 0); const log: string[] = [], done: Record<string, number> = {}, out: Report['days'] = [], stuck: string[] = []; let day = l.day, still = 0, lx = 0, lz = 0, wait = 0, path: [number, number][] = [], pathT = 0, slept = 0;
  const say = (s: string) => log.push(`d${l.day} ${l.hour.toFixed(1)} ${s}`);
  for (let t = 0; t < days * 900 * 60 && l.day <= days; t++) {
    let k = idle(); const p = l.player; const go = (x: number, z: number) => { let q: [number, number] = [x, z]; if (!clear(p.x, p.z, x, z)) { if (pathT-- <= 0) { path = route(p.x, p.z, x, z); pathT = 20; } while (path.length > 1 && Math.hypot(path[0][0] - p.x, path[0][1] - p.z) < 0.6) path.shift(); q = path[0] ?? q; } else pathT = 0; const d = Math.hypot(q[0] - p.x, q[1] - p.z) || 1; k.mx = (q[0] - p.x) / d; k.mz = (q[1] - p.z) / d; return Math.hypot(x - p.x, z - p.z); };
    let want = ''; const foe = l.sim.foes().some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 26);
    if (l.talk) { if (wait-- <= 0) { wait = 20; const o = l.talk.view.opts.map((q) => q.id), who = l.talk.who; const next = ['parcel', 'done', 'heal', 'yes', 'work', 'dawn'].find((q) => o.includes(q) && !(q === 'heal' && l.coins < 15)); const pick = next ?? 'bye'; const before = JOB_IDS.map((j) => l.jobs[j].st).join(); l.pick(pick); if (['yes', 'done', 'parcel'].includes(pick) && before !== JOB_IDS.map((j) => l.jobs[j].st).join()) { say(`${pick} ${who} coins ${l.coins}`); if (pick !== 'yes') done[who] = (done[who] ?? 0) + 1; } if (who === 'bed' && pick === 'dawn') { slept = l.day; say('slept'); } if (pick === 'bye') l.hush(); } }
    else if (foe || l.duel) { k = fight(); if (p.hp < 45) l.eat(); }
    else if (l.raid.on || l.raid.alarm) { want = 'guard'; go(PEN.x + PEN.w + 3, PEN.z - 3); const f = l.sim.foes()[0]; if (f && l.raid.on) go(f.x, f.z); }
    else {
      if (l.sim.mode === 'life' && t % 300 === 0) { if (l.isOpen('smith')) { const w = 0, g = GRADES[(l.sim.gear.tier[w] + 1) as 2 | 3]; if (g && l.coins > g.coins + 120) { while (l.count('iron') < g.iron && l.buy('trader', 'iron')); if (l.upgrade(w)) say(`forged ${l.sim.gear.tier[w]}`); } const a = l.armours + 1; if (a <= 3 && l.coins > ARMOURS[a].coins + 60 && l.armour(a)) say(`armour ${a}`); } if (l.isOpen('mother') && l.coins > 30 && l.count('mango') < 4) l.buy('mother', 'mango'); }
      let g: [number, number] | undefined; const on = JOB_IDS.find((j) => l.jobs[j].st === 'ready') ?? JOB_IDS.find((j) => l.jobs[j].st === 'on' && !(j === 'cart' && !l.cart));
      if (l.guide === 1) { g = l.goal().at; want = 'headman'; } else if (l.guide === 2 && l.isOpen('mother')) { l.buy('mother', 'roti'); }
      else if (on) { l.track = on; want = on; g = JOBS[on].goal(l, l.jobs[on]).at; }
      else { const o = JOB_IDS.find((j) => l.jobs[j].st === 'open' && (j !== 'cart' || l.hour > 14) && (j !== 'camp' || l.sim.gear.tier[0] > 1 || l.sim.gear.armour > 0) && (j === 'duel' || !l.person(JOBS[j].giver).inside)); if (o && l.hour > 5.5 && l.hour < 21) { want = 'ask ' + o; g = o === 'duel' ? [-7.4, 4] : [l.person(JOBS[o].giver).x, l.person(JOBS[o].giver).z]; } }
      if ((l.hour > 21 || l.hour < 5) && !on && slept < l.day && l.raidIn > 9) { want = 'bed'; g = [HOUSES[0].x - 1, HOUSES[0].z + 0.2]; }
      if (g) { const d = go(g[0], g[1]), n = l.near; const mine = n && (n.kind === 'cow' || n.kind === 'herb' || n.kind === 'cart' || n.kind === 'bed' ? want === n.kind || (n.kind === 'cow' && want === 'cattle') || (n.kind === 'herb' && want === 'herbs') || (n.kind === 'bed' && want === 'bed') : true) && (d < 2.4); if (d < 1) k.mx = k.mz = 0; if (mine && t % 20 === 0) { k.go = true; wait = 20; } if (want === 'cart' && l.cart?.go && d < 3) k.mx = k.mz = 0; }
      const moved = Math.hypot(p.x - lx, p.z - lz); if (Math.hypot(k.mx, k.mz) > 0.5) { if (moved < 1.5) still++; else { still = 0; lx = p.x; lz = p.z; } } if (still === 360) stuck.push(`d${l.day} ${l.hour.toFixed(1)} ${want} at ${p.x.toFixed(1)},${p.z.toFixed(1)} to ${g}`);
    }
    l.step(k); for (const e of l.events.splice(0)) { if (e.k === 'raidend') say(`raid ${e.held ? 'held' : 'lost'} ${e.lost ?? 0}`); if (e.k === 'toast' && !e.good) say('! ' + e.t); } l.sim.events.length = 0;
    if (!Number.isFinite(p.x + p.z + l.coins + l.food)) throw new Error('not a number on day ' + l.day);
    if (l.day !== day) { day = l.day; out.push({ day, coins: l.coins, gear: l.sim.gear.tier[0] + '/' + l.sim.gear.armour, cows: l.cows.length, held: l.held, fell: l.fell }); if (!l.danger && l.sim.mode === 'life' && !l.duel) { const s = JSON.parse(JSON.stringify(l.save())); const m = Life.load(s); const b = JSON.stringify(m.save()), a = JSON.stringify(s); if (a.length !== b.length) say(`save differs ${a.length} ${b.length}`); l = m; fight = bot(l.sim, skill, 0); } }
  }
  return { log, done, days: out, stuck, life: l };
}

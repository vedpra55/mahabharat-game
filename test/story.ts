// Plays the five chapters from beginning to end through the same inputs a person has, taking whatever choices it is told to.
import { Life } from '../src/sim/life';
import { idle } from '../src/sim/sim';
import { clear, route } from '../src/sim/nav';
import { PEN } from '../src/sim/world';
import { bot } from './bot';
import type { Rng } from '../src/sim/rng';
export interface Way { /** which answer to give: index into the choices on screen */ pick: (opts: string[], step: string, l: Life) => number; skill?: number; /** walk straight up to people one should hide from */ loud?: boolean; /** never fight back */ meek?: boolean; reload?: boolean; idlers?: Rng }
export interface Told { life: Life; steps: string[]; stuck: string; log: string[]; falls: number; secs: number; seen: Set<string> }
export function tell(seed: number, way: Way, maxSecs = 3000): Told {
  let l = new Life(seed); l.start(false); let fight = bot(l.sim, way.skill ?? 0.95, 0); const steps: string[] = [], log: string[] = [], seen = new Set<string>(); let step = '', since = 0, wait = 0, path: [number, number][] = [], pathT = 0, t = 0, asked = new Set<string>(), away = 0, side = 1, lx = 0, lz = 0, dodge = 0;
  for (; t < maxSecs * 60; t++) {
    const s = l.story, p = l.player; if (s.step !== step) { step = s.step; steps.push(step); since = t; asked = new Set(); log.push(`d${l.day} ${l.hour.toFixed(1)} ${step} hp${Math.round(p.hp)} ${l.coins}m`); if (way.reload && !l.talk && !step.endsWith('raid') && !l.danger && l.sim.mode === 'life') { const a = JSON.parse(JSON.stringify(l.save())); l = Life.load(a); fight = bot(l.sim, way.skill ?? 0.95, 0); if (l.story.step !== step && l.story.def.back === undefined) throw new Error(`reload moved ${step} to ${l.story.step}`); step = l.story.step; } }
    if (step === 'ant' && !l.talk) break; if (t - since > 60 * 1500) return { life: l, steps, stuck: `${step} at ${p.x.toFixed(1)},${p.z.toFixed(1)} day ${l.day} ${l.hour.toFixed(1)} goal ${JSON.stringify(l.goal())}`, log, falls: l.fell, secs: t / 60, seen };
    let k = idle(); const go = (x: number, z: number, stop = 1) => { const far = Math.hypot(x - p.x, z - p.z); if (far < stop) return far; let q: [number, number] = [x, z]; if (!clear(p.x, p.z, x, z)) { if (pathT-- <= 0) { path = route(p.x, p.z, x, z); pathT = 20; } while (path.length > 1 && Math.hypot(path[0][0] - p.x, path[0][1] - p.z) < 0.6) path.shift(); q = path[0] ?? q; } else pathT = 0; const d = Math.hypot(q[0] - p.x, q[1] - p.z) || 1; k.mx = (q[0] - p.x) / d; k.mz = (q[1] - p.z) / d; return far; };
    const talkTo = (id: string) => { const q = id === 'guru' ? { x: -7.2, z: 1.2, inside: false } : l.person(id); if (q.inside) return false; const d = go(q.x, q.z, 1.3); if (d < 3.4 && l.near && l.near.id === id && t % 15 === 0) k.go = true; return true; };
    const foes = l.sim.foes(), near = foes.filter((f) => Math.hypot(f.x - p.x, f.z - p.z) < 26), hot = near.some((f) => f.ai!.alert);
    if (l.talk) { if (wait-- <= 0) { wait = 2; const o = l.talk.view.opts; seen.add(`${step}|${l.talk.view.by}|${l.talk.view.text}`); if (!o.length) l.advance(); else { const ids = o.map((q) => q.id), who = l.talk.who; const a = ids.findIndex((q) => q.startsWith('ask')); if (ids.includes('bye')) { asked.add(who); l.pick(a >= 0 && !asked.has(who + o[a].t) ? (asked.add(who + o[a].t), a) : 'bye'); } else l.pick(way.pick(o.map((q) => q.t), step, l)); } } }
    else if (l.raid.on || l.raid.alarm || step === 'c1_raid' || step === 'c5_raid') { const sp = s.spots().find((q) => q.id === 'bindu'); if (near.length && !way.meek) { k = fight(); if (p.hp < 50) l.eat(); } else if (sp && s.t > 0) { go(sp.x, sp.z, 0.8); if (l.near?.id === 'bindu' && t % 15 === 0) k.go = true; } else if (foes[0] && l.raid.on && !way.meek) go(foes[0].x, foes[0].z); else go(PEN.x + PEN.w + 3, PEN.z - 3); }
    else if (hot && !way.meek) { k = fight(); if (p.hp < 50) l.eat(); }
    else if (step === 'c1_myaan') { if (t % 30 === 0) k.sheath = true; }
    else if (step === 'c2_raat' && s.w.on) { const f = foes[0]; if (f) { const d = Math.hypot(f.x - p.x, f.z - p.z); if (way.loud || way.meek) go(f.x, f.z, 0.5); else { const c = s.covers()[2]; go(c[0], c[1], 0.5); } } }
    else if (step === 'c3_raat' && s.w.on) { const v = l.person('trader'), d = Math.hypot(v.x - p.x, v.z - p.z); if (way.loud) go(v.x, v.z, 0.5); else if (s.w.look <= 0 && d > 10) go(v.x, v.z, 9); }
    else if (step === 'c3_jaanch' || step === 'c4_vyuh' || step === 'c5_saath') {
      if (t % (60 * 40) === 0) asked = new Set([...asked].filter((q) => !q.includes(' ') && step === 'c5_saath')); const order = step === 'c3_jaanch' ? ['smith', 'potter', 'boatman', 'child', 'guard'] : step === 'c4_vyuh' ? ['farmer', 'boatman', 'smith'] : ['cowherd', 'smith', 'farmer', 'boatman', 'trader', 'guru', 'yatri'];
      const who = order.find((w) => s.asks(w).length && !asked.has(w) && (w === 'guru' || !l.person(w).inside)); const sp = s.spots().find((q) => q.label); if (sp && !(sp.id === 'kapbandhi' && step !== 'c3_jaanch')) { go(sp.x, sp.z, 0.6); if (l.near?.kind === 'spot' && t % 15 === 0) k.go = true; } else if (who && l.hour > 5.5 && l.hour < 21) talkTo(who); else { const g = l.goal(); if (g.at) { go(g.at[0], g.at[1], 1); if (l.near && t % 15 === 0) k.go = true; } else if (t % 60 === 0) { if (!l.rest()) go(-18, -8); asked.clear(); } } }
    else {
      const g = s.goal(), mine = l.near && (l.near.kind === 'spot' || l.near.kind === 'herb' || (l.near.kind === 'person' && s.scene(l.near.id)) || (l.near.kind === 'guru' && s.scene('guru'))); if (mine && t % 15 === 0) k.go = true;
      if (step === 'c1_laut') { talkTo('cowherd'); } else if (g.at) { const far = go(g.at[0], g.at[1], 0.9); if (far < 1.2 && !l.near) { if (away++ > 600) { away = 0; side = -side; } k.mx = side * 0.2; } if (t % 600 === 599 && l.goal().at === undefined) l.rest(); } else if (t % 60 === 0) l.rest();
    }
    if (Math.hypot(k.mx, k.mz) > 0.5) { if (t % 60 === 0) { if (Math.hypot(p.x - lx, p.z - lz) < 0.4) { dodge = 40; side = -side; } lx = p.x; lz = p.z; } if (dodge-- > 0) { const a = t * 0.004 * side; k.mx = Math.sin(a); k.mz = Math.cos(a); } }
    if (way.idlers && !l.talk && !l.danger && !l.raid.alarm && l.sim.mode === 'life' && way.idlers.next() < 0.002) { const d = l.save(); l = Life.load(JSON.parse(JSON.stringify(d))); fight = bot(l.sim, way.skill ?? 0.95, 0); }
    l.step(k); for (const e of l.events) if (e.k === 'toast' && !e.good) log.push('  ! ' + e.t); l.events.length = 0; l.sim.events.length = 0; if (!Number.isFinite(p.x + p.z + l.coins)) throw new Error('not a number in ' + step);
  }
  return { life: l, steps, stuck: step === 'ant' ? '' : 'ran out of time in ' + step, log, falls: l.fell, secs: t / 60, seen };
}

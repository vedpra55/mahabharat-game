import { Sim, idle, type Input } from '../src/sim/sim';
import { route, clear } from '../src/sim/nav';
import { WEAPONS } from '../src/sim/data';
/** A plain but competent player, used to prove the game can be finished. skill 0..1 */
export function bot(sim: Sim, skill = 0.8, weapon = 0) {
  let hold = 0, n = 0, block = 0, think = 0, dodgeCd = 0;
  return (): Input => {
    const i = idle(), p = sim.player; n++; dodgeCd--; i.ax = p.x + Math.sin(p.face) * 5; i.az = p.z + Math.cos(p.face) * 5; i.weapon = weapon;
    const go = (x: number, z: number) => { let t: [number, number] = [x, z]; if (!clear(p.x, p.z, x, z)) t = route(p.x, p.z, x, z)[0] ?? t; const d = Math.hypot(t[0] - p.x, t[1] - p.z) || 1; i.mx = (t[0] - p.x) / d; i.mz = (t[1] - p.z) / d; };
    if (sim.mode === 'rest') { i.go = false; const f = sim.fruit[0]; if (f && p.hp < p.max) go(f.x, f.z); return i; }
    const foes = sim.foes().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)), f = foes[0]; if (!f) return i;
    const threat = foes.find((o) => o.st === 'wind' && o.kind !== 'archer' && Math.hypot(o.x - p.x, o.z - p.z) < 4 && o.t > o.dur - 0.12), arrow = sim.arrows.find((a) => a.team === 1 && Math.hypot(a.x - p.x, a.z - p.z) < 5);
    const d = Math.hypot(f.x - p.x, f.z - p.z); i.ax = f.x; i.az = f.z;
    if ((threat || arrow) && dodgeCd <= 0) { dodgeCd = 25; think = sim.rng.next() < skill ? 1 : 0; if (think && p.stam > 20) { if (weapon === 0 && threat && sim.rng.next() < 0.5) block = 14; else { i.dodge = true; const t = threat ?? { x: p.x - arrow!.vx, z: p.z - arrow!.vz }; const a = Math.atan2(t.x - p.x, t.z - p.z) + 1.7; i.mx = Math.sin(a); i.mz = Math.cos(a); return i; } } }
    if (block-- > 0) { i.block = true; if (threat) { i.ax = threat.x; i.az = threat.z; } return i; }
    if (WEAPONS[weapon].id === 'bow') { if (d > 16) go(f.x, f.z); else if (d < 6) { i.mx = -(f.x - p.x) / d; i.mz = -(f.z - p.z) / d; } if (d < 24) { hold++; i.press = hold === 1; i.attack = hold < 56; if (hold > 78) hold = 0; } return i; }
    const reach = WEAPONS[weapon].light[0].reach; if (d > reach * 0.92) go(f.x, f.z); if (d < reach + 0.6 && p.stam > 24) { if (f.kind === 'shield' && f.st === 'block' && weapon !== 1) { const a = Math.atan2(f.x - p.x, f.z - p.z) + 1.2; i.mx = Math.sin(a); i.mz = Math.cos(a); } if (n % 9 === 0) { i.press = true; } i.attack = false; }
    return i;
  };
}
export function play(seed: number, skill: number, weapon: number, max = 600) { const s = new Sim(seed); s.begin(false); s.player.x = -5; s.startRaid(0); const b = bot(s, skill, weapon); const hp: number[] = []; let ev = 0, last = -1; for (let t = 0; t < max * 60 && s.mode !== 'won' && s.mode !== 'lost'; t++) { s.step(b()); if (s.raid !== last) { last = s.raid; hp.push(Math.round(s.player.hp)); } ev += s.events.length; s.events.length = 0; } return { s, hp, ev }; }

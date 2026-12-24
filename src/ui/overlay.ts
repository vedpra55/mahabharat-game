import * as THREE from 'three';
import type { View } from '../render/view'; import type { Virat } from '../sim/virat'; import { FOES } from '../sim/data'; import { clamp } from '../sim/rng'; import { t } from '../text';
const DARK = 'rgba(36,10,8,.85)';
/** Things that float over the world: health bars, numbers, warnings, and the way to the goal. */
export class Overlay {
  c: CanvasRenderingContext2D; v = new THREE.Vector3(); shown = new Map<number, number>(); alerts = new Map<number, number>();
  constructor(private el: HTMLCanvasElement, private view: View, private g: Virat) { this.c = el.getContext('2d')!; }
  reset(g: Virat) { this.g = g; this.shown.clear(); this.alerts.clear(); }
  private word(s: string, x: number, y: number, px: number, col: string, line = 5, font = '"Yatra One", serif') { const c = this.c; c.font = `${px}px ${font}`; c.strokeStyle = DARK; c.lineWidth = line; c.fillStyle = col; c.strokeText(s, x, y); c.fillText(s, x, y); }
  private dart(x: number, y: number, a: number, col: string, k = 1) { const c = this.c; c.save(); c.translate(x, y); c.rotate(a); c.scale(k, k); c.fillStyle = col; c.strokeStyle = DARK; c.lineWidth = 3; c.beginPath(); c.moveTo(14, 0); c.lineTo(-8, -10); c.lineTo(-3, 0); c.lineTo(-8, 10); c.closePath(); c.stroke(); c.fill(); c.restore(); }
  /** Dots on the ground along the way, for someone who is lost. */
  private dots(way: [number, number][]) { const { c, view, v, g } = this; let x = g.me.x, z = g.me.z, left = 1.6 - ((view.time * 1.6) % 1.6), all = 0; c.fillStyle = '#ffcf3a'; c.strokeStyle = DARK; c.lineWidth = 2; for (const [a, b] of way) { let d = Math.hypot(a - x, b - z); while (d > left) { x += ((a - x) * left) / d; z += ((b - z) * left) / d; d -= left; all += left; left = 1.6; if (all > 26) return; if (all < 1.4) continue; view.project(x, view.ground(x, z) + 0.05, z, v); if (v.z > 1) continue; c.beginPath(); c.ellipse(v.x, v.y, 7, 4.5, 0, 0, 7); c.stroke(); c.fill(); } left -= d; x = a; z = b; } }
  /** Arrows to where the player should go. Only the places that matter now. */
  private goals(w: number, h: number) {
    const { c, view, v, g } = this, goal = g.goal(), at = goal?.at ?? [], m = g.me, T = view.time; if ('way' in g && g.way.length) this.dots(g.way); const put: [number, number][] = []; for (const [k, [x, z]] of at.entries()) { const name = goal?.names?.[k] ?? goal?.w;
      const d = Math.hypot(x - m.x, z - m.z); if (d < 2.6) continue; view.project(x, view.ground(x, z) + (d < 9 ? 3 : 3.4), z, v); let sx = v.x, sy = v.y; if (v.z > 1) { sx = w - sx; sy = h + 100; } const ex = clamp(sx, 60, w - 60), ey = clamp(sy, Math.min(130, h * 0.12), h - Math.min(130, h * 0.2));
      if (Math.abs(ex - sx) + Math.abs(ey - sy) < 2) { const b = sy + Math.sin(T * 4) * 5; c.fillStyle = '#ffcf3a'; c.strokeStyle = DARK; c.lineWidth = 4; c.beginPath(); c.moveTo(sx, b + 12); c.lineTo(sx - 13, b - 7); c.lineTo(sx + 13, b - 7); c.closePath(); c.stroke(); c.fill(); if (name) this.word(t(name), sx, b - 14, 21, '#ffd467', 5); continue; }
      const a = Math.atan2((z - m.z) * 0.8, x - m.x); let ax = 0, ay = 0; for (let f = 1; f > 0.35; f -= 0.13) { ax = w / 2 + Math.cos(a) * Math.min(w * 0.36, 430) * f; ay = h / 2 + Math.sin(a) * h * 0.3 * f; if (ax < 385) ay = Math.max(ay, 158); if (!put.some(([px, py]) => Math.abs(px - ax) < 105 && Math.abs(py - ay) < 62)) break; } put.push([ax, ay]); this.dart(ax, ay, a, '#ffcf3a', 1.2); this.word(t('steps_m', { n: Math.round(d) }), ax - Math.cos(a) * 34, ay - Math.sin(a) * 26 + 5, 15, '#fff0d0', 4, 'Mukta, sans-serif'); if (name) this.word(t(name!), ax + Math.cos(a) * 10, ay + (Math.sin(a) < 0 ? -18 : 32), 17, '#ffd467', 4);
    }
  }
  draw(dt: number, clean: boolean) {
    const { c, view, g, v } = this, sim = g.sim, d = Math.min(devicePixelRatio || 1, 2), w = view.w, h = view.h; if (this.el.width !== Math.round(w * d) || this.el.height !== Math.round(h * d)) { this.el.width = Math.round(w * d); this.el.height = Math.round(h * d); } c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); if (clean) return; c.textAlign = 'center'; c.lineJoin = 'round'; if (!g.talk) this.goals(w, h);
    if (!g.course) for (const f of sim.fighters) if (f.team === 1 && f.st !== 'dead') {
      const s = view.was.get(f), x = s?.x ?? f.x, z = s?.z ?? f.z; view.project(x, view.ground(x, z) + 2.45, z, v); const sx = v.x, sy = v.y, off = sx < 20 || sx > w - 20 || sy < 20 || sy > h - 20; if (!f.ai?.alert && f.hp >= f.max) continue; if (g.talk) continue;
      if (off) { this.dart(clamp(sx, 34, w - 34), clamp(sy, 34, h - 34), Math.atan2(sy - h / 2, sx - w / 2), f.st === 'wind' ? '#ffd24a' : '#e8482a'); continue; }
      const lag = this.shown.get(f.id) ?? f.hp, nl = lag + (f.hp - lag) * (1 - Math.exp(-dt * 6)); this.shown.set(f.id, nl); const bw = f.kind === 'sardar' ? 120 : f.kind === 'shield' ? 58 : 46; c.fillStyle = 'rgba(36,10,8,.78)'; c.fillRect(sx - bw / 2 - 2, sy - 2, bw + 4, 9); c.fillStyle = '#ffd9a0'; c.fillRect(sx - bw / 2, sy, (bw * Math.max(0, nl)) / f.max, 5); c.fillStyle = '#e8482a'; c.fillRect(sx - bw / 2, sy, (bw * Math.max(0, f.hp)) / f.max, 5); if (f.kind === 'shield') { c.fillStyle = 'rgba(36,10,8,.78)'; c.fillRect(sx - bw / 2 - 2, sy + 7, bw + 4, 5); c.fillStyle = '#f0b437'; c.fillRect(sx - bw / 2, sy + 7, bw * clamp(f.guard / FOES.shield.guard!, 0, 1), 3); }
      if (f.st === 'stagger' && f.dur > 1) this.word(t('open'), sx, sy - 7, 17, '#ffe08a', 4); const al = (this.alerts.get(f.id) ?? 0) - dt; if (al > 0) { this.alerts.set(f.id, al); this.word('!', sx, sy - 10, Math.round(30 * (al > 0.8 ? (1 - al) / 0.2 : 1)), '#ffcf3a', 6); }
    }
    for (const f of this.g.talk ? [] : view.floats) { view.project(f.x, f.y + f.t * 1.1, f.z, v); if (v.z > 1 || v.x < -20 || v.x > w + 20) continue; const k = f.t < 0.1 ? 0.6 + f.t * 6 : 1.2 - Math.min(0.2, (f.t - 0.1) * 2); c.globalAlpha = f.t > 0.7 ? 1 - (f.t - 0.7) / 0.35 : 1; this.word(f.text, clamp(v.x, 130, w - 130), v.y, (f.big ? 27 : 20) * k, f.col); } c.globalAlpha = 1;
    for (const id of this.alerts.keys()) if (!sim.byId(id)) { this.alerts.delete(id); this.shown.delete(id); }
  }
}

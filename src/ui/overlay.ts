import * as THREE from 'three';
import type { View } from '../render/view'; import type { Sim } from '../sim/sim'; import { GURU } from '../sim/world'; import { FOES } from '../sim/data'; import { clamp } from '../sim/rng';
/** Things that float over the world: health bars, damage numbers, alerts, off-screen pointers. */
export class Overlay {
  c: CanvasRenderingContext2D; v = new THREE.Vector3(); shown = new Map<number, number>(); alerts = new Map<number, number>();
  constructor(private el: HTMLCanvasElement, private view: View, private sim: Sim) { this.c = el.getContext('2d')!; }
  draw(dt: number) {
    const { c, view, sim, v } = this, d = Math.min(devicePixelRatio || 1, 2), w = view.w, h = view.h; if (this.el.width !== Math.round(w * d) || this.el.height !== Math.round(h * d)) { this.el.width = Math.round(w * d); this.el.height = Math.round(h * d); } c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); if (view.intro > 0.2) return; const gy = view.land.clampY; c.textAlign = 'center'; c.lineJoin = 'round';
    for (const f of sim.fighters) if (f.team === 1 && f.kind !== 'student') {
      const s = view.seen.get(f.id), x = s?.x ?? f.x, z = s?.z ?? f.z; view.project(x, gy(x, z) + 2.45, z, v); const sx = v.x, sy = v.y; if (f.st === 'dead') continue; const off = sx < 20 || sx > w - 20 || sy < 20 || sy > h - 20;
      if (off) { const px = clamp(sx, 34, w - 34), py = clamp(sy, 34, h - 34), a = Math.atan2(sy - h / 2, sx - w / 2); c.save(); c.translate(px, py); c.rotate(a); c.fillStyle = f.st === 'wind' ? '#ffd24a' : '#e8482a'; c.strokeStyle = 'rgba(40,10,6,.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(13, 0); c.lineTo(-8, -9); c.lineTo(-3, 0); c.lineTo(-8, 9); c.closePath(); c.stroke(); c.fill(); c.restore(); continue; }
      const lag = this.shown.get(f.id) ?? f.hp, nl = lag + (f.hp - lag) * (1 - Math.exp(-dt * 6)); this.shown.set(f.id, nl); const bw = f.kind === 'shield' ? 58 : 46;
      if (f.hp < f.max || f.ai?.alert) { c.fillStyle = 'rgba(36,10,8,.78)'; c.fillRect(sx - bw / 2 - 2, sy - 2, bw + 4, 9); c.fillStyle = '#ffd9a0'; c.fillRect(sx - bw / 2, sy, (bw * Math.max(0, nl)) / f.max, 5); c.fillStyle = '#e8482a'; c.fillRect(sx - bw / 2, sy, (bw * Math.max(0, f.hp)) / f.max, 5); if (f.kind === 'shield') { c.fillStyle = 'rgba(36,10,8,.78)'; c.fillRect(sx - bw / 2 - 2, sy + 7, bw + 4, 5); c.fillStyle = '#f0b437'; c.fillRect(sx - bw / 2, sy + 7, bw * clamp(f.guard / FOES.shield.guard!, 0, 1), 3); } }
      if (f.st === 'stagger' && f.dur > 1) { c.font = '600 13px Mukta, sans-serif'; c.fillStyle = '#ffe08a'; c.strokeStyle = 'rgba(36,10,8,.85)'; c.lineWidth = 4; c.strokeText('Open', sx, sy - 7); c.fillText('Open', sx, sy - 7); }
      const al = (this.alerts.get(f.id) ?? 0) - dt; if (al > 0) { this.alerts.set(f.id, al); const k = al > 0.8 ? (1 - al) / 0.2 : 1; c.font = `${Math.round(30 * k)}px "Yatra One", serif`; c.strokeStyle = 'rgba(36,10,8,.9)'; c.lineWidth = 6; c.fillStyle = '#ffcf3a'; c.strokeText('!', sx, sy - 10); c.fillText('!', sx, sy - 10); }
    }
    for (const f of view.floats) { view.project(f.x, f.y + f.t * 1.1, f.z, v); const k = f.t < 0.1 ? 0.6 + f.t * 6 : 1.2 - Math.min(0.2, (f.t - 0.1) * 2), px = (f.big ? 27 : 20) * k; c.globalAlpha = f.t > 0.6 ? 1 - (f.t - 0.6) / 0.35 : 1; c.font = `${px}px "Yatra One", serif`; c.strokeStyle = 'rgba(40,10,6,.85)'; c.lineWidth = 5; c.fillStyle = f.col; c.strokeText(f.text, v.x, v.y); c.fillText(f.text, v.x, v.y); } c.globalAlpha = 1;
    if (sim.mode === 'ready') { view.project(GURU[0], 2.75, GURU[1], v); const x = clamp(v.x, 60, w - 60), y = clamp(v.y, 60, h - 60) + Math.sin(view.time * 4) * 4; c.fillStyle = '#ffcf3a'; c.strokeStyle = 'rgba(40,10,6,.85)'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y + 9); c.lineTo(x - 10, y - 6); c.lineTo(x + 10, y - 6); c.closePath(); c.stroke(); c.fill(); }
    for (const id of this.alerts.keys()) if (!sim.byId(id)) { this.alerts.delete(id); this.shown.delete(id); }
  }
}

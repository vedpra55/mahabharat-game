import type { Key } from '../text';
import type { Pitamah as Kuru } from '../sim/pitamah';
import { sweet } from '../sim/grip';
import { hurdle } from '../sim/road';
import { GANGA } from '../sim/hastinamap';
import { RATH } from '../sim/rath';
import { CHARGE } from '../sim/charge';
import { CARRY, LIFT } from '../sim/bout';
/** What the one meter shows now, and which keys do something. Read from the rules, no drawing. */
export interface Meter { /** `mid`: green in the middle, -1..1. `one`: red on the left, green on the right, 0..1 */ kind: 'mid' | 'one'; v: number; k: Key; n?: number; /** a second, thin bar: breath, hands, time held */ v2?: number; k2?: Key; /** the label calls out */ hot?: boolean; bad?: boolean; /** wind: which way and how strong */ wind?: number }
export type Code = 'W' | 'A' | 'S' | 'D' | 'Space' | 'L' | 'R' | 'E' | 'F' | 'Q' | 'C' | /** the letter R; plain R is the right mouse button */ 'KR' | 'Tab' | 'Shift' | 'T';
export type Hint = [Code[], Key];
const pullOf = (k: number, over: number) => (sweet(over) || (k >= 1 && over <= 0) ? 1 : k < 1 ? k * 0.8 : Math.max(0.12, 0.92 - (over - 0.45) * 0.4));
export function meter(g: Kuru): Meter | null {
  const C = g.part === 'cart' && g.stage === 1 ? g.cart : null; if (C) { const a = Math.abs(C.tilt), slow = C.st === 'go' && C.ahead > 0.3 && C.v > 5.6, turn = C.st === 'go' && a > 0.5; return { kind: 'mid', v: C.tilt, k: turn ? (C.tilt < 0 ? 'leftT' : 'rightT') : slow ? 'bend' : C.mired ? 'mudT' : 'tilt', hot: turn || slow, bad: a > 0.62 }; }
  const H = g.hold; if (H && (g.mount || g.me8)) return { kind: 'mid', v: H.tilt, k: 'tilt', v2: H.hands, k2: 'hands3', bad: Math.abs(H.tilt) > 0.72 };
  const M = g.mahout; if (M && g.stage === 4) return { kind: 'one', v: M.calm, k: M.shake && !M.shake.hit ? 'shakes3' : M.hook > 1 ? 'toolong3' : 'anger3', hot: (!!M.shake && !M.shake.hit) || M.hook > 1, v2: M.hands, k2: 'hands3', bad: M.calm < 0.2 };
  const B = g.bout; if (B && B.st !== 'done' && B.st !== 'face' && B.st !== 'throw') { const mine = B.st === 'carry' && B.by === 'me', d = B.him.st === 'dizzy'; return { kind: 'one', v: (B.b + 1) / 2, k: d ? 'dizzy4' : 'bal4', hot: d, bad: B.b < -0.55, ...(mine && !B.lesson ? { v2: 1 - Math.max(0, B.t - LIFT) / CARRY, k2: 'arms4' as Key } : {}) }; }
  const R = g.part === 'ride' && g.stage === 1 ? g.ride : null; if (R) { const n = Math.max(1, Math.round(R.gap)); return { kind: 'one', v: Math.min(1, n / 44), k: 'behindn', n, v2: R.breath, k2: 'wind3', bad: n < 15 }; }
  const D = g.stage === 2 && g.part === 'derby' ? g.derby : null; if (D && D.st !== 'wait') return { kind: 'one', v: D.breath, k: D.lee ? 'lee3' : 'wind3', bad: D.breath < 0.3 };
  const D6 = g.part === 'groom' && g.stage === 2 ? g.derby : null; if (D6) return { kind: 'one', v: D6.breath, k: D6.lee ? 'lee3' : 'breath6', bad: D6.breath < 0.25 }; if (g.part === 'hall' && g.fire && g.stage >= 1 && g.stage <= 3) { const v = Math.max(0, g.fire.hp / g.fire.max); return { kind: 'one', v, k: 'fire6', bad: v < 0.35 }; }
  if (g.part === 'boats' && g.stage > 0 && g.stage < 4 && !g.talk && (g.stage === 2 || g.hull7 < 99)) return { kind: 'one', v: g.hull7 / 100, k: 'hull7', bad: g.hull7 < 45, hot: g.fires7.some((f) => f.st === 'stuck') }; if (g.posts7.length) { const [a, b] = g.posts7; return { kind: 'one', v: a.hp / 100, k: 'w_guard7', bad: Math.min(a.hp, b?.hp ?? 100) < 45, ...(b ? { v2: b.hp / 100, k2: 'w_guard7' as Key } : {}) }; }
  const T = g.part === 'rath' && g.stage === 2 ? g.rath : null; if (T) return { kind: 'one', v: Math.max(0, 1 - T.gap / RATH.far), k: 'gap4', n: Math.max(1, Math.round(T.gap)), v2: T.breath.v, k2: 'wind3', bad: T.gap > 58 };
  const V = g.stage < 4 ? g.charge : null; if (V) return { kind: 'one', v: Math.max(0, V.hp / CHARGE.hp), k: 'chariot5', bad: V.hp / CHARGE.hp < 0.35 };
  if (g.part === 'stable' && g.stage === 1 && g.mare) { const v = Math.max(0, g.mare.hp / g.mare.max); return { kind: 'one', v, k: 'marebar', bad: v < 0.35 }; }
  if (g.part === 'king5' && g.stage === 3 && g.helper) return { kind: 'one', v: g.chain, k: 'chains5' };
  if ((g.part === 'archery' && g.stage <= 2) || (g.part === 'work' && g.job === 'bet')) { const b = g.sim.bow; return { kind: 'one', v: b.on ? pullOf(b.k, b.over) : 0, k: b.on && b.k >= 1 ? (b.over > 0.85 ? 'shaky' : 'letgo') : 'pull', hot: b.on && b.k >= 1, bad: b.over > 1.5, wind: g.sim.gust }; }
  return null;
}
export function guideOf(g: Kuru): Hint[] {
  const turn: Hint = [['A', 'D'], 'h_turn'], walk: Hint = [['W', 'A', 'S', 'D'], 'h_walk']; if (g.wait) return [];
  if (g.cart && g.part === 'cart') return g.stage === 1 ? [turn, [['W'], 'h_fast'], [['S'], 'h_brake']] : [];
  if (g.hold && (g.mount || g.me8)) return g.hold.st === 'done' ? [[['E'], 'h_use']] : [[['A', 'D'], 'h_lean'], [['Space'], 'h_tight']]; if (g.ring9) return g.ring9.turn || g.ring9.fly > 0 ? [] : [[['L'], 'h_spear9']]; if (g.top9) return [[['Space'], 'h_dodge'], [['R'], 'h_block'], [['L'], 'h_hit']];
  if (g.mahout && g.liftT >= 0 && g.liftT < 2.9) return []; if (g.mahout && g.mount) return g.stage === 4 ? [turn, [['S'], 'h_hook'], [['Space'], 'h_tight']] : [[['W'], 'h_go'], turn, [['S'], 'h_stop'], [['E'], 'h_use']];
  const B = g.bout; if (B) { const all: Hint = [['W', 'A', 'S', 'D'], 'h_walk']; return B.st === 'done' ? [] : B.st === 'carry' ? (B.by === 'me' ? [[['W', 'A', 'S', 'D'], 'h_carry4'], [['L'], 'h_slam4']] : []) : [all, [['L'], B.him.st === 'dizzy' ? 'h_lift4' : 'h_hold4'], [['R'], 'h_block'], [['Space'], 'h_aside4']]; }
  if (g.derby && g.part === 'derby' && g.stage === 2) return [turn, [['Space'], 'h_jump2'], [['L'], 'h_push'], [['S'], 'h_slow']];
  if (g.derby && g.part === 'groom') return g.stage === 2 ? [turn, [['Shift'], 'h_dash'], [['Space'], 'h_jump2'], [['S'], 'h_slow']] : [];
  if (g.ride && g.part === 'ride' && g.stage === 1) return [turn, [['Space'], 'h_jump2'], [['L'], 'h_hit1'], [['S'], 'h_slow']];
  if (g.run && g.course) return g.part === 'thief' || g.part === 'roofs' ? (g.stage === 2 ? [turn, [['Space'], 'h_dodge'], [['S'], 'h_slide']] : []) : [[['W', 'A', 'S', 'D'], 'h_run'], [['Space'], 'h_jump']];
  if (g.rath && g.course) return g.stage === 2 ? [turn, [['W'], 'h_urge'], [['S'], 'h_back'], [['L'], 'h_bow']] : [];
  if (g.charge && g.course) return g.charge.st === 'go' ? [turn, [['L'], 'h_bow']] : [];
  if (g.course || g.feat >= 0 || g.car?.on) return [];
  if (g.part === 'archery' && g.stage <= 2) return [[['A', 'D'], 'h_step'], [['L'], 'h_bow'], [['R'], 'h_lower']];
  if (g.job === 'bet') return [walk, [['L'], 'h_bow'], [['R'], 'h_lower']];
  if (g.act6 === 'lamps') return [[['A', 'D'], 'h_step'], [['L'], 'h_bow'], [['R'], 'h_lower']]; if (g.part === 'yard' && g.stage >= 1 && g.stage <= 4) return [[], [[['Tab'], 'h_lock']], [[['KR'], 'h_kick']], [[['L'], 'h_hit']], [[['R'], 'h_block'], [['L'], 'h_hit']]][g.stage] as Hint[];
  if (g.act7 === 'dice') return [[['E'], 'h_catch7']]; if (g.chapter === 7 && !g.armed) return g.part === 'gate7' || g.part === 'boats' ? [] : [walk, [['Shift'], 'h_run'], [['E'], 'h_use']];
  if (g.chapter >= 8) { if (g.conch8 || (g.eye && !g.near) || (g.part === 'walk8' && g.stage === 3)) return []; if (g.me8) { const L: Hint[] = [[['W', 'A', 'S', 'D'], g.me8.k === 2 ? 'h_drive8' : g.me8.k === 4 ? 'h_walk' : 'h_ride8'], [['Shift'], 'h_fast8']]; if (g.armed) L.push([['L'], g.me8.k === 4 ? 'h_throw9' : g.sim.player.weapon === 3 ? 'h_bow' : g.me8.k === 3 ? 'h_tusk9' : 'h_hit']); if (g.arms.length > 1 && g.me8.k !== 4) L.push([['F'], 'h_swap']); if (g.near?.k === 'down8') L.push([['E'], 'h_off8']); return L; } if (g.armed && (g.near?.k.startsWith('up8') || g.near?.k === 'climb9')) return [[['E'], 'h_on8'], [['L'], 'h_hit'], [['R'], 'h_block'], [['Space'], 'h_dodge'], [['F'], 'h_swap']]; }
  if (g.chapter >= 6 && g.armed && !g.sim.sheath) { const L: Hint[] = [[['L'], 'h_hit'], [['R'], 'h_block'], [['Space'], 'h_dodge'], [['KR'], 'h_kick'], [['Tab'], 'h_lock']]; if (g.arms.length === 2) L.push([['F'], 'h_swap']); if (g.orders) L.push([['T'], 'h_order']); if (g.near) L.push([['E'], 'h_use']); return L; }
  if (g.armed && !g.sim.sheath && (g.fights || g.duel || g.part === 'camp')) { const p = g.sim.player, L: Hint[] = p.weapon === 3 ? [walk, [['L'], 'h_bow'], [['Space'], 'h_dodge']] : [walk, [['L'], 'h_hit'], [['R'], 'h_block'], [['Space'], 'h_dodge']]; if (g.arms.length > 1) L.push([['F'], 'h_swap']); if (g.med) L.push([['Q'], 'med']); return L; }
  return [walk, [['E'], 'h_use']];
}
/** One short order at the moment a key is needed. `left`: how much of the time is gone. */
export function order(g: Kuru): { k: Key; hot: boolean; left: number } | null {
  const lv = g.level, R = g.stage === 2 || g.part !== 'thief' ? g.run : null, D = g.stage === 2 ? g.derby : null;
  if (R && !R.done && g.part !== 'over') { const v = Math.max(3, R.vd), c = R.c, o = c.low.find((q) => !q.hit && q.d > R.d && q.d - R.d < v * 0.95 && q.t >= 1.05 && Math.abs(q.u - R.u) < q.w), e = c.roofs.find(([, b], i) => i < c.roofs.length - 1 && b > R.d - 0.4 && b - R.d < v * 0.75 && !c.slides.some(([a]) => a === b)), dd = o ? o.d - R.d : 99, de = e ? e[1] - R.d : 99, m = Math.min(dd, de); if (R.y > 0 && !R.kicked && c.walls.some(([a, b]) => R.d > a - 0.6 && R.d < b)) return { k: 'p_wall6', hot: true, left: 0 }; const low = !!o && (o.k === 'cloth' || o.k === 'teer'); if (m < 90 && R.y <= 0.2 && R.st === 'run' && !(dd < de && low && R.slide > 0)) return { k: dd < de && low ? 'p_slide' : 'p_jump', hot: m < v * 0.42, left: 0 }; }
  const Q = g.part === 'ride' && g.stage === 1 && g.ride?.st === 'ride' ? g.ride : null, S = D && D.st === 'ride' ? D : Q; if (S) { const n = hurdle(S.c, S.d, S.u, S.v * 1.1), foe = D ? D.rivals.some((q) => q.st === 'warn') : Q!.riders.some((q) => q.st === 'along' || q.st === 'warn'); if (foe) return { k: D ? 'p_push' : 'p_hit', hot: true, left: 0 }; if (n !== null && S.y <= 0.2) return { k: 'p_jump', hot: n - S.d < S.v * 0.7, left: 0 }; }
  if (g.part === 'groom' && D && D.st === 'ride' && !D.dash && D.breath > 0.7 && D.d < 260 && D.d > 14) return { k: 'p_dash6', hot: false, left: 0 };
  if (g.chapter === 7 && !g.talk && g.failT < 0 && g.sim.mode !== 'lost') { const o = order7(g); if (o) return o; }
  if (g.chapter >= 8 && !g.talk && g.failT < 0 && g.sim.mode !== 'lost') { const o = order8(g); if (o) return o; }
  const s = g.sim, p = s.player; if (g.chapter >= 6 && g.armed && !s.sheath && !g.course && s.mode !== 'lost' && !g.talk) { if (s.answer > 0) return { k: 'p_answer6', hot: true, left: 0 }; if (g.part === 'yard') { const f = g.duel; if (g.stage === 1) return { k: 'p_lock6', hot: true, left: 0 }; if (g.stage === 2 && f && Math.hypot(f.x - p.x, f.z - p.z) < 2.6) return { k: 'p_kick6', hot: true, left: 0 }; if (g.stage === 4 && f?.st === 'wind' && f.t > f.dur - 0.34) return { k: 'p_block6', hot: true, left: 0 }; } if (g.giant?.ai?.stuck) return { k: 'p_back6', hot: true, left: 0 }; if (g.part === 'river' && g.stage === 1 && g.knows >= 0 && p.weapon === g.knows) return { k: 'p_swap6', hot: true, left: 0 }; if (g.part === 'gate7' && g.stage === 4 && p.weapon === g.knows) return { k: 'p_swap6', hot: true, left: 0 }; if (lv === 0 && s.foes().some((f) => f.st === 'wind' && f.t > f.dur - 0.32 && !f.atk?.red && Math.hypot(f.x - p.x, f.z - p.z) < 3)) return { k: 'p_block6', hot: true, left: 0 }; }
  const H = g.hold, c = H && H.st === 'on' ? H.kick : null; if (c && !c.hit) return { k: c.dir ? (c.dir > 0 ? 'p_left' : 'p_right') : 'p_tight', hot: true, left: 1 - c.t / H!.warn };
  const M = g.mahout; if (M && g.mount && M.st === 'wild') { if (M.shake && !M.shake.hit) return { k: 'p_tight', hot: true, left: Math.max(0, 1 - M.shake.t / 0.85) }; if (M.hook > 1) return { k: 'p_leth', hot: true, left: 0 }; if (M.goal && lv < 2) { const a = Math.atan2(M.goal.x - M.x, M.goal.z - M.z) - M.face, w = Math.atan2(Math.sin(a), Math.cos(a)); return { k: w > 0 ? 'p_turnr' : 'p_turnl', hot: Math.hypot(M.goal.x - M.x, M.goal.z - M.z) < 9, left: 0 }; } }
  const B = g.bout; if (B) { const T = B.tell, h = B.him, say = (k: Key, hot = true, left = 0) => ({ k, hot, left }); if (B.st === 'carry' && B.by === 'me' && B.t > LIFT) return B.edge || B.lesson || B.t > LIFT + CARRY * 0.7 ? say('p_slam4', true, B.lesson ? 0 : (B.t - LIFT) / CARRY) : say('p_carry4', false); if (B.st !== 'fight') return null; if (h.st === 'dizzy') return say(B.gap < 2.1 ? 'p_lift4' : 'p_near4', true, B.lesson ? 0 : h.t / h.dur);
    if (lv < 2 || B.lesson) { if (T && T.mv === 'slap') { if (T.k > (lv ? 0.35 : 0.2)) return say('p_blk4', true, T.k); } else if (T && T.k > (lv && !B.lesson ? 0.45 : 0.3)) return say('p_aside4', true, T.k < 1 ? T.k : 0); if (h.st === 'stumble') return say('p_hit4', true, h.t / h.dur); if (h.st === 'guard') return say('p_ram4', true, h.t / h.dur); } }
  const V = g.charge, C = g.part === 'rath' && g.stage === 2 ? g.rath : null; if (C && C.st === 'go' && C.spears.some((q) => !q.hit && q.t < q.full && Math.abs(q.u - C.u) < 1.7)) return { k: 'p_dodge4', hot: true, left: 0 }; if (V && V.st === 'go' && V.spears.some((q) => !q.hit && q.t < q.full && Math.abs(q.u - V.u) < 1.7)) return { k: 'p_dodge4', hot: true, left: 0 };
  if (C && C.st === 'go' && C.phase && Math.abs(C.gap) < 6) return { k: C.foe.u < C.u ? 'p_raml' : 'p_ramr', hot: true, left: 0 };
  return null;
}

/** What to do on the field of the great war. */
function order8(g: Kuru): { k: Key; hot: boolean; left: number } | null {
  const p = g.sim.player, say = (k: Key, hot = true, left = 0) => ({ k, hot, left }), b = g.boss8; if (g.part === 'walk8' && g.stage === 3) return say('p_still8', false, 1 - Math.min(1, g.calm8 / 3.4));
  const o9 = g.me8 ?? p; if (g.top9) { const u = g.top9; return u.st === 'low' ? say('p_low9', true, u.t / u.full) : u.st === 'high' ? say('p_high9', true, u.t / u.full) : u.st === 'open' ? say('p_open9', true, u.t / u.full) : null; } if (g.hold) return null; for (const r of g.rains9) if (r.t < r.full && Math.hypot(r.x - o9.x, r.z - o9.z) < r.r + 0.8) return say('p_rain9', true, r.t / r.full); for (const q of g.gaj9) { if (q.m === g.me8) continue; const d = Math.hypot(q.m.x - o9.x, q.m.z - o9.z); if (q.st === 'aim' && d < 30) return say('p_aim9', true, Math.min(1, q.t / 1.3)); if (q.st === 'charge' && d < 24) return say('p_run9'); if (q.st === 'daze' && d < 16) return say('p_daze9', true, Math.min(1, q.t / 4)); } if (!b || g.stage !== 40 || b.away) return null; const D = (o: { x: number; z: number }) => Math.hypot(o.x - p.x, o.z - p.z), q = g.storm8, u = g.burst8;
  if (q && q.st !== 'open' && D(q) > q.r) return say('p_light8', true, q.st === 'gather' ? Math.min(1, q.t / 3) : 0); if (u && D(u) < u.r + 1.5) return say('p_red8', true, u.t / u.full); for (const l of g.lanes8) { if (l.t > l.full) continue; const dx = p.x - l.x, dz = p.z - l.z, fw = dx * Math.sin(l.f) + dz * Math.cos(l.f), sd = dx * Math.cos(l.f) - dz * Math.sin(l.f); if (fw > 0 && fw < l.len + 1 && Math.abs(sd) < l.w / 2 + 0.6) return say('p_line8', true, l.t / l.full); }
  if (b.step === 1 && b.m) { if (b.st === 'aim' || (b.st === 'charge' && !b.hit && D(b.m) < 20)) return say('p_charge8'); if (b.st === 'turn' && D(b.m) < 16) return say('p_turn8'); } return b.step === 3 && q?.st === 'open' && q.t < 2 ? say('p_open8', true, q.t / 2) : null;
}
/** What to press in the enemy city. */
function order7(g: Kuru): { k: Key; hot: boolean; left: number } | null {
  const s = g.sim, p = s.player, say = (k: Key, hot = true, left = 0) => ({ k, hot, left });
  if (g.part === 'boats' && g.armed) { if (!g.onBoat) for (const f of g.fires7) if (f.st !== 'off' && (f.st === 'stuck' || f.t > f.full * 0.62) && Math.hypot(p.x - f.side * GANGA.w, p.z - (f.st === 'stuck' ? f.z : f.tz)) < 2.9 && Math.abs(f.x) < GANGA.rail + 1.7) return say('p_kickoff7'); const r = g.goal()?.r; if ((r === 'r_jump7' || (r === 'r_back7' && g.onBoat)) && !s.foes().some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 2)) return say('p_jump7', r === 'r_jump7' ? Math.abs(p.x) > 1.1 : true); return null; }
  const d = g.dice7; if (d) return d.st === 'turn' && (g.level === 0 || (g.level === 1 && !d.caught)) ? say('p_turned7', true, Math.min(1, d.t / 1.4)) : null;
  if (g.part === 'father7' && g.stage === 12) { const f = s.fighters.find((o) => o.tag === 'teach' && o.st === 'wind'); return f && Math.hypot(f.x - p.x, f.z - p.z) < 3.4 ? (f.t > f.dur - s.vaultT ? say('p_now7') : say('p_late7', false, f.t / f.dur)) : null; }
  if (g.part === 'five7' && g.act7 && g.t < 9) { if (g.act7 === 'steps') return g.order7 === 'hold' ? say('p_order7b', false) : null; if (g.act7 === 'ends' && g.order7 === 'attack') return say('p_order7', false); }
  const c = g.part === 'gate7' && g.stage === 2 ? g.rath7 : null; if (c) { const D = Math.hypot(c.x - p.x, c.z - p.z); if (c.st === 'stuck') return say('p_wheel7', true, Math.min(1, c.t / c.long)); if ((c.st === 'run' && D < 13 && !c.hit) || (c.st === 'aim' && c.t > 1 && D < 15)) return say('p_dodge7'); }
  return null;
}

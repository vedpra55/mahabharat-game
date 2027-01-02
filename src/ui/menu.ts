/** The look of the menus: the words and buttons for each screen, the loading screen and its sparks. */
import { ALL, PARTS, PARTS2, PARTS3, PARTS4, PARTS5, PARTS6, PARTS7, PARTS8, PARTS9, PARTS10, type Part } from '../sim/agni';
import { capHtml, t, th, type Key } from '../text';
const $ = (id: string) => document.getElementById(id)!;
export const BOOKS = [PARTS, PARTS2, PARTS3, PARTS4, PARTS5, PARTS6, PARTS7, PARTS8, PARTS9, PARTS10] as readonly (readonly Part[])[];
export const bookOf = (p?: string | null) => Math.max(0, BOOKS.findIndex((b) => (b as readonly string[]).includes(p ?? '')));
const cx = (n: number, k: 'a' | 'b') => t(`c${n + 1}${k}` as Key), part = (p: string) => t(('p_' + p) as Key);
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V8a5 5 0 0 1 10 0v2h1.5v11h-13V10zm2.4 0h5.2V8a2.6 2.6 0 0 0-5.2 0z"/></svg>';
/** One line of a big menu: a name, and a small line under it. */
export const item = (act: string, name: string, main = false, under = '') => `<button class="big${main ? ' main' : ''}" data-do="${act}"><span>${name}</span>${under ? `<small>${under}</small>` : ''}</button>`;
/** The five chapters as pictures, and the parts of the one that is open. */
export function chaptersHtml(far: number, open: number) {
  let o = 0; const at = BOOKS.map((b) => { const s = o; o += b.length; return s; }), done = far >= ALL.length - 1;
  return `<div class="chaps">${BOOKS.map((b, n) => { const free = at[n] <= far, k = Math.max(0, Math.min(b.length, far - at[n] + (done ? 1 : 0))); return `<button class="chap${n === open ? ' on' : ''}" data-chap="${n}" aria-pressed="${n === open}" ${free ? '' : 'disabled'} style="--pic:var(--c${n + 1})"><i></i><span><small>${cx(n, 'a')}</small><b>${cx(n, 'b')}</b><em>${free ? `<u style="width:${(100 * k) / b.length}%"></u>` : `${LOCK}${t('shut').replace('#', String(n))}`}</em></span></button>`; }).join('')}</div>
  <h3>${cx(open, 'a')}: ${cx(open, 'b')}</h3><div class="parts">${BOOKS[open].map((p, i) => `<button data-part="${p}" ${i + at[open] <= far ? '' : 'disabled'}><b>${i + 1}</b>${part(p)}</button>`).join('')}</div>`;
}
/** Paused: what to do on the left, where you are in the story on the right. */
export function pauseHtml(p: string, goal: { g: Key; r: Key } | null) {
  const n = bookOf(p); return `<nav class="list">${item('resume', t('resume'), true)}${item('retry', t('restart'))}${item('settings', t('settings'))}${item('title', t('quit'))}</nav><aside class="now" style="--pic:var(--c${n + 1})"><i></i><div><small>${cx(n, 'a')} · ${cx(n, 'b')}</small><h3>${part(p)}</h3>${goal ? `<p><b>${t(goal.g)}</b></p><p>${th(goal.r)}</p>` : ''}</div></aside>`;
}
// ---------- the loading screen ----------
let tip = Math.floor(Math.random() * 100), tipT = 0, from = 0;
const nextTip = () => { const L = t('tips').split('|'), e = $('loadTip'); e.classList.remove('in'); void e.offsetWidth; e.innerHTML = L[tip++ % L.length].replace(/\[(.*?)\]/g, (_, q) => capHtml(q)); e.classList.add('in'); };
/** Shows the loading screen: the first one with the name of the game, or one chapter with its picture and part. */
export function showLoad(p: Part | null) {
  const e = $('load'), n = p ? bookOf(p) : -1; e.className = p ? 'chapter' : 'first'; e.style.setProperty('--pic', p ? `var(--c${n + 1})` : 'var(--c0)'); $('loadA').textContent = p ? cx(n, 'a') : ''; $('loadB').textContent = p ? cx(n, 'b') : ''; $('loadC').textContent = p ? part(p) : ''; $('loadT').textContent = t('loading'); e.hidden = false; progress(0); nextTip(); clearInterval(tipT); tipT = window.setInterval(nextTip, 7000); from = performance.now(); sparks(true);
}
export const progress = (f: number) => { $('loadBar').style.transform = `scaleX(${f})`; $('loadN').textContent = `${Math.round(f * 100)}%`; };
export const loadAge = () => (performance.now() - from) / 1000;
/** Something went wrong: the reason takes the place of the tip. */
export const hideTips = (why: string) => { clearInterval(tipT); $('loadTip').textContent = why; $('load').classList.add('fail'); };
/** Everything is ready: "press any key". */
export const askKey = () => { progress(1); $('load').classList.add('ready'); $('loadGo').textContent = t('anykey'); };
export function hideLoad(soft = true) { const e = $('load'); clearInterval(tipT); if (!soft) { e.hidden = true; sparks(false); return; } e.classList.add('gone'); setTimeout(() => { if (e.classList.contains('gone')) { e.hidden = true; if ($('title').classList.contains('off')) sparks(false); } }, 900); }
// ---------- sparks of a fire that drift over the loading screen and the start screen ----------
interface Spark { x: number; y: number; v: number; s: number; a: number; w: number }
let on = false, L: Spark[] = [], was = 0;
export function sparks(k: boolean) { const c = $('sparks') as HTMLCanvasElement; if (k === on) return; on = k; c.hidden = !k; if (k) { was = performance.now(); if (!L.length) L = Array.from({ length: 46 }, () => born(Math.random())); requestAnimationFrame(drift); } }
const born = (y = 1.04): Spark => ({ x: Math.random() * 1.1 - 0.05, y, v: 0.025 + Math.random() * 0.06, s: 0.8 + Math.random() * 2.1, a: 0.35 + Math.random() * 0.65, w: Math.random() * 6.28 });
function drift(now: number) {
  if (!on) return; requestAnimationFrame(drift); if (document.hidden) return; const c = $('sparks') as HTMLCanvasElement, W = innerWidth, H = innerHeight, dt = Math.min(0.05, (now - was) / 1000); was = now; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const x = c.getContext('2d')!; x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < L.length; i++) { const p = L[i]; p.y -= p.v * dt; p.x += (0.014 + Math.sin(now / 900 + p.w) * 0.012) * dt; if (p.y < -0.03) { L[i] = born(); continue; } const a = p.a * Math.min(1, p.y * 2.2) * (0.65 + 0.35 * Math.sin(now / 170 + p.w * 5)), X = p.x * W, Y = p.y * H; x.fillStyle = `rgba(255,120,30,${a * 0.22})`; x.beginPath(); x.arc(X, Y, p.s * 3.2, 0, 6.3); x.fill(); x.fillStyle = `rgba(255,214,130,${a})`; x.beginPath(); x.arc(X, Y, p.s, 0, 6.3); x.fill(); }
}
// ---------- arrow keys ----------
/** Moves to the button that lies in the given direction. */
export function steer(root: HTMLElement, dx: number, dy: number): boolean {
  const all = [...root.querySelectorAll<HTMLElement>('button:not(:disabled),input')].filter((e) => e.offsetParent !== null), me = document.activeElement as HTMLElement | null; if (!all.length) return false;
  if (!me || !all.includes(me)) { (root.querySelector<HTMLElement>('button.main') ?? all[0]).focus(); return true; }
  if (dx && me.tagName === 'INPUT') return false; const a = me.getBoundingClientRect(), mx = a.left + a.width / 2, my = a.top + a.height / 2; let best: HTMLElement | null = null, bk = 1e9;
  for (const e of all) { if (e === me) continue; const r = e.getBoundingClientRect(), x = r.left + r.width / 2 - mx, y = r.top + r.height / 2 - my, gapX = Math.max(0, r.left - a.right, a.left - r.right), gapY = Math.max(0, r.top - a.bottom, a.top - r.bottom); const f = dx ? x * dx : y * dy; if (f < 6 || (dx && gapY > 0)) continue; const k = dx ? f : gapY * 3 + gapX * 2 + Math.abs(x) * 0.25 + f; if (k < bk) { bk = k; best = e; } }
  if (!best) return false; best.focus(); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); return true;
}

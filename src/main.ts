import { DT, idle, type Ev } from './sim/sim';
import { Agni, PARTS, type ChEv, type Part, type Who } from './sim/agni';
import { PIECES, readLook, toggle, type Piece, type Trait } from './sim/look';
import { bank } from './sim/world';
import { setLang, t, th, type Key, type Lang } from './text';
import { QUALITY, View, loadModels } from './render/view';
import { Overlay } from './ui/overlay';
import { clothesHtml, faceHtml, type Pics } from './ui/wardrobe';
import { Sound } from './audio/audio';
const $ = (id: string) => document.getElementById(id)!, KEY = 'kurukshetra.v2', GAME = 'kurukshetra.v2.game';
// ---------- what is remembered ----------
interface Settings { lang: Lang | ''; quality: string; sfx: number; music: number; shake: boolean; easy: boolean; far: number }
const set: Settings = { lang: '', quality: 'auto', sfx: 0.8, music: 0.6, shake: true, easy: false, far: 0 };
const read = (k: string) => { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) : null; } catch { return null; } }, write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
{ const s = read(KEY) ?? {}; for (const k of Object.keys(set) as (keyof Settings)[]) if (typeof s[k] === typeof set[k]) (set as any)[k] = s[k]; if (set.quality !== 'auto' && !QUALITY[set.quality]) set.quality = 'auto'; if (set.lang !== 'hi' && set.lang !== 'en') set.lang = ''; set.far = Math.min(PARTS.length - 1, Math.max(0, Math.floor(set.far) || 0)); }
const store = () => write(KEY, set), old = () => { const d = read(GAME); return d && typeof d === 'object' && PARTS.includes(d.part) ? d : null; }; setLang(set.lang || 'en');
const params = new URLSearchParams(location.search), test = params.has('test');
// ---------- state ----------
let g = new Agni(seed()), view: View, over: Overlay, sound: Sound | null = null, playing = false, paused = false, acc = 0, last = 0, lagHp = 100, hero: Pics = {}, wear: Pics = {}, ward: '' | 'face' | 'clothes' = '', sel: Piece | '' = '', lookWas = '', turning = false; const news = new Set<Piece>();
function seed() { return test ? 5 : (Date.now() % 1e6) + 1; }
const keys = new Set<string>(), mouse = { x: innerWidth / 2, y: innerHeight / 2, l: false, r: false }, aim = { x: 0, z: 0 }; let press = false, dodge = false, go = false, skip = false;
const release = () => { keys.clear(); mouse.l = mouse.r = press = dodge = go = skip = false; };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), show = (id: string, on: boolean) => { const e = $(id); if (e.hidden === on) e.hidden = !on; }, put = (id: string, html: string) => { const e = $(id); if ((e as any)._h !== html) { (e as any)._h = html; e.innerHTML = html; } };
let bannerT = 0; const banner = (a: string, b = '', s = 1.7) => { const e = $('banner'); e.children[0].textContent = a; e.children[1].textContent = b; e.classList.add('on'); bannerT = s; };
const toast = (s: string, good = true) => { const box = $('toasts'), e = document.createElement('p'); e.innerHTML = s; if (!good) e.className = 'bad'; box.append(e); while (box.children.length > 4) box.firstChild!.remove(); setTimeout(() => e.classList.add('go'), 4600); setTimeout(() => e.remove(), 5100); };
const far = (x: number, z: number, r = 30) => Math.max(0, 1 - Math.hypot(x - g.me.x, z - g.me.z) / r);
// ---------- events from the rules ----------
function onFight(e: Ev) {
  view.event(e); const sim = g.sim, me = sim.player.id, S = sound, vol = (f: number) => { const o = sim.byId(f); return o ? Math.max(0.12, 1 - Math.hypot(o.x - sim.player.x, o.z - sim.player.z) / 26) : 0.5; }; switch (e.k) {
    case 'swing': S?.play(/H$/.test(e.a) ? 'heavy' : 'swing', vol(e.f)); break; case 'hit': S?.play(e.f === me ? 'hurt' : e.heavy ? 'crush' : 'hit', e.by === me || e.f === me ? 1 : 0.5); break; case 'block': case 'parry': case 'dodge': case 'charged': case 'slam': case 'die': case 'heal': S?.play(e.k); break; case 'guardbreak': S?.play('break'); break;
    case 'alert': over.alerts.set(e.f, 1); S?.play('alert'); break; case 'loot': S?.play('coin'); view.say(e.x, e.z, `+${e.n}`, '#ffd24a', false, 1.4); break; case 'lost': S?.play('lost'); banner(t('fell'), '', 1.4); break; case 'tired': S?.play('tired'); break;
  }
}
const ROAD: Record<string, string> = { jump: 'jump', land: 'land', stumble: 'stumble', thud: 'slam', swing: 'swing', bump: 'stumble', ouch: 'hurt', ram: 'crush', pushed: 'crush', down: 'neigh', tip: 'break', creak: 'creak', pour: 'douse', roof: 'slam' };
function onChapter(e: ChEv) {
  view.chapter(e); const S = sound; if (e.k === 'roof') S?.voice('crack', far(e.x, e.z, 50) * 1.4); switch (e.k) {
    case 'banner': banner(t(e.a), e.b ? t(e.b) : '', e.a === 'go' ? 1.1 : 1.7); break; case 'line': cry = 0; cries = 0; break; case 'wardrobe': openWard('clothes'); break; case 'save': keep(); break; case 'over': finish(); break; case 'gift': toast(t(e.t)); S?.play('pick'); break;
    case 'found': news.add(e.p); S?.play('step_done'); toast(`${t('found')}: <b>${t(('w_' + e.p) as Key)}</b><br>${th('wear')}`); break; case 'sound': S?.play(e.s, Math.max(0.25, far(e.x, e.z, 45))); break; case 'door': S?.play(e.broke ? 'break' : 'stumble'); break; case 'gallop': S?.play('hoof', far(e.x, e.z, 42)); break;
    case 'tip': banner(t('tipped'), '', 1.4); S?.play('break'); break; case 'cut': break; case 'tick': if (e.left <= 20) S?.play('tock', e.left <= 10 ? 1 : 0.6); break; case 'drop': S?.play('crush', 0.8); S?.voice('crack', 1); break; case 'pour': S?.play('douse', far(e.x, e.z, 24)); break; default: if (e.k in ROAD) S?.play(ROAD[e.k], 'x' in e ? Math.max(0.2, far(e.x, e.z, 34)) : 0.8);
  }
}
// ---------- saving ----------
function keep() { if (!playing || g.part === 'create') return; if (g.part === 'over') { set.far = PARTS.length - 1; try { localStorage.removeItem(GAME); } catch { /* fine */ } write(GAME + '.done', g.data()); } else { set.far = Math.max(set.far, PARTS.indexOf(g.part)); write(GAME, g.data()); } store(); }
// ---------- spoken lines ----------
/** How high each voice is pitched. */
const PITCH: Record<Who, number> = { me: 0.95, aruna: 1.6, maa: 1.35, durjaya: 0.78, ugrajit: 0.56, guru: 0.68, smith: 0.64, healer: 1.3, cowherd: 1.02, child: 1.7, old: 0.7 }; let cry = 0, cries = 0;
function talkUi(dt: number) {
  const k = g.talk, l = k?.lines[k.i]; document.body.classList.toggle('talking', !!l); show('talk', !!l); if (!l) return; put('talkN', t(l.by)); put('talkT', esc(t(l.k))); put('talkK', th('next')); $('talkK').classList.toggle('on', k!.t > (k!.i ? 0.25 : 0.6)); $('talk').classList.toggle('mine', l.by === 'me'); if ((cry -= dt) <= 0 && cries < t(l.k).length / 5) { cry = 0.085; cries++; sound?.play('blip', PITCH[l.by]); }
}
// ---------- head-up display ----------
let leanK = 0; function hud(dt: number) {
  const G = g.goal(), fight = !g.course && (g.part === 'fight' || g.part === 'rescue' || g.part === 'square'), on = !g.talk && !ward; show('goal', !!G && !ward); if (G) { put('goalT', t(G.g)); put('goalP', th(G.r)); put('pips', G.of > 1 ? Array.from({ length: G.of }, (_, i) => `<i class="${i < G.n ? 'on' : ''}"></i>`).join('') : ''); show('chips', !!G.chips); if (G.chips) put('chips', t('steps').split('|').map((s, i) => `<span class="${G.chips![i] ? 'on' : ''}">${s}</span>`).join('')); }
  const C = g.part === 'rescue' && !g.course && (g.stage === 1 || g.stage === 8) && !g.talk && !ward && g.savedN < 5; show('clock', C); if (C) { const s = Math.ceil(g.clock); put('clockT', t('time')); put('clockN', `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); $('clockB').style.transform = `scaleX(${g.clock / g.full})`; $('clock').classList.toggle('hot', s <= 20); }
  show('me', fight && on && g.armed); const p = g.sim.player; lagHp += (p.hp - lagHp) * (1 - Math.exp(-dt * (p.hp > lagHp ? 14 : 3))); $('hp').style.transform = `scaleX(${Math.max(0, p.hp) / p.max})`; $('hpL').style.transform = `scaleX(${Math.max(0, lagHp) / p.max})`; put('hpN', String(Math.max(0, Math.ceil(p.hp)))); $('st').style.transform = `scaleX(${p.stam / 100})`; $('st').parentElement!.classList.toggle('low', p.stam < 20); put('bag', (g.med ? `<span><kbd>Q</kbd> ${t('k_med')}: ${g.med}</span>` : '') + (g.coins ? `<span class="coin">${g.coins}</span>` : ''));
  show('prompt', !!g.near && on); if (g.near) put('prompt', `<kbd>E</kbd> ${t(g.near.k)}${g.near.of ? `<span class="tap">${Array.from({ length: g.near.of }, (_, i) => `<i class="${i < g.near!.n! ? 'on' : ''}"></i>`).join('')}</span>` : ''}`);
  // the race and the chase: who is where
  const race = g.part === 'race' && g.stage === 1, chase = g.part === 'chase' && g.stage === 0, r = g.run, P = g.pace; show('run', (race || chase) && !!r && !!P); if (r && P && (race || chase)) { const len = g.course!.len, at = (d: number) => `${Math.min(1, Math.max(0, d / len)) * 100}%`; $('runA').style.left = at(r.d); $('runB').style.left = at(P.d); put('runA', t('me')); put('runB', race ? t('aruna') : t('ugrajit')); put('runN', chase ? t('steps_m', { n: Math.max(1, Math.round(P.d - r.d)) }) : ''); }
  // the cart: one needle to keep in the middle
  const K = g.part === 'cart' && g.stage === 1 ? g.cart : null; show('lean', !!K); if (K) { leanK += (K.tilt - leanK) * (1 - Math.exp(-dt * 18)); const a = Math.min(1, Math.abs(leanK)); $('leanN').style.transform = `rotate(${Math.max(-1, Math.min(1, leanK)) * 62}deg)`; const lvl = a > 0.62 ? 'bad' : a > 0.36 ? 'mid' : ''; $('lean').className = lvl; const hint = K.st !== 'go' ? '' : a > 0.5 ? t(leanK < 0 ? 'leftT' : 'rightT') : K.ahead > 0.3 && K.v > 5.6 ? t('bend') : t('tilt'); put('leanT', hint); $('leanT').classList.toggle('hot', a > 0.5 || hint === t('bend')); }
  if (bannerT > 0 && (bannerT -= dt) <= 0) $('banner').classList.remove('on');
}
// ---------- hero screens ----------
function openWard(w: 'face' | 'clothes') { ward = w; release(); if (w === 'clothes') { paused = true; sel = g.look.wear.dhoti as Piece; if (!Object.keys(wear).length) wear = view.icons(); } view.ward.on = true; view.ward.yaw = 0.35; view.ward.near = w === 'face' ? 1 : 0; $('ward').className = w; show('ward', true); show('turn', true); drawWard(); $('wardB').scrollTop = 0; (sound?.ctx as AudioContext | undefined)?.resume?.(); }
function drawWard() {
  const f = document.activeElement as HTMLElement | null, key = f?.closest('#ward') ? Object.entries(f.dataset)[0] : null, y = $('wardB').scrollTop; $('turn').textContent = t('turnm'); $('wardT').textContent = t(ward === 'face' ? 'make' : 'clothes');
  if (ward === 'face') { const k = `${g.look.skin}${g.look.hairc}${g.look.face}${g.look.hair}${g.look.beard}${g.look.tilak}`; if (k !== lookWas) { lookWas = k; hero = view.heads(g.look); } } $('wardB').innerHTML = ward === 'face' ? faceHtml(g.look, hero) : clothesHtml(g.look, wear, sel, news);
  $('wardF').innerHTML = ward === 'face' ? `<button class="main" data-do="begin">${t('begin')}</button><button data-do="ready">${t('ready')}</button>` : `<button class="main" data-do="dressed">${t('ok')}</button>`; $('wardB').scrollTop = y; if (key) ($('ward').querySelector(`[data-${key[0]}="${key[1]}"]`) as HTMLElement | null)?.focus();
}
function closeWard() { const w = ward; ward = ''; view.ward.on = false; show('ward', false); show('turn', false); if (w === 'clothes') { paused = false; news.clear(); g.dressed(); keep(); } last = performance.now(); }
const canDress = () => !g.course && !g.talk && g.cutT < 0 && g.sim.mode !== 'lost' && !g.sim.foes().some((f) => f.ai!.alert && f.st !== 'dead');
// ---------- menus ----------
let open = ''; function sheet(what: string, title: string, html: string) { const y = open === what ? $('panel').scrollTop : 0; open = what; paused = true; release(); $('sheetT').textContent = title; $('sheetB').innerHTML = html; $('sheet').hidden = false; $('panel').scrollTop = y; const f = $('sheetB').querySelector<HTMLElement>('button.main') ?? $('panel'); f.focus({ preventScroll: true }); }
function closeSheet() { $('sheet').hidden = true; open = ''; paused = ward === 'clothes'; last = performance.now(); if (!playing) titleMenu(); }
const pick = (id: string, opts: [string, string][], v: string) => `<div class="row" data-set="${id}">${opts.map(([k, s]) => `<button data-v="${k}" class="${k === v ? 'on' : ''}" aria-pressed="${k === v}">${s}</button>`).join('')}</div>`;
const LANGS: [string, string][] = [['en', 'English'], ['hi', 'हिन्दी']], yn = (): [string, string][] => [['1', t('on')], ['0', t('off')]];
const settings = () => `<div class="set"><label>${t('lang')}</label>${pick('lang', LANGS, set.lang || 'en')}<label>${t('hard')}</label>${pick('easy', [['1', t('easy')], ['0', t('normal')]], set.easy ? '1' : '0')}<label for="sfx">${t('sfx')}</label><input id="sfx" type="range" min="0" max="1" step="0.05" value="${set.sfx}"><label for="mus">${t('music')}</label><input id="mus" type="range" min="0" max="1" step="0.05" value="${set.music}"><label>${t('quality')}</label>${pick('quality', [['auto', t('auto')], ['low', t('low')], ['medium', t('medium')], ['high', t('high')]], set.quality)}<label>${t('shake')}</label>${pick('shake', yn(), set.shake ? '1' : '0')}</div>
  <h3>${t('keys')}</h3><div class="keys">${([['<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>', 'k_move'], [th('r_fight').match(/<kbd>.*?<\/kbd>/)![0], 'k_hit'], [th('r_fight').match(/<kbd>.*?<\/kbd>/g)![1], 'k_block'], ['<kbd>Space</kbd>', 'k_space'], ['<kbd>E</kbd>', 'k_use'], ['<kbd>Q</kbd>', 'k_med'], ['<kbd>C</kbd>', 'k_wear'], ['<kbd>Esc</kbd>', 'k_esc']] as [string, Key][]).map(([k, s]) => `<span>${k} ${t(s)}</span>`).join('')}</div>`;
function menu() { sheet('menu', t('paused'), `<div class="row"><button class="main" data-do="resume">${t('resume')}</button><button data-do="retry">${t('restart')}</button><button data-do="title">${t('quit')}</button></div><h3>${t('settings')}</h3>${settings()}`); }
const partsHtml = () => `<div class="parts">${PARTS.map((p, i) => `<button data-part="${p}" ${i <= set.far ? '' : 'disabled'}><b>${i + 1}</b>${t(('p_' + p) as Key)}</button>`).join('')}</div>`;
function words() { document.documentElement.lang = set.lang || 'en'; $('gameT').textContent = t('game'); $('gameS').textContent = t('sub'); $('touch').textContent = t('touch'); $('load').querySelector('em')!.textContent = t('loading'); }
function titleMenu() { words(); $('menu').innerHTML = `${old() ? `<button class="main" data-do="cont">${t('cont')}</button>` : ''}<button class="${old() ? '' : 'main'}" data-do="new">${t('new')}</button>${set.far > 0 ? `<button data-do="parts">${t('replay')}</button>` : ''}<button data-do="settings">${t('settings')}</button><div class="row lang" data-set="lang">${LANGS.map(([k, s]) => `<button data-v="${k}" class="${(set.lang || 'en') === k ? 'on' : ''}" aria-pressed="${(set.lang || 'en') === k}">${s}</button>`).join('')}</div>`; }
function title() { keep(); playing = false; paused = false; ward = ''; $('sheet').hidden = true; open = ''; adopt(new Agni(seed())); view.title = true; view.ward.on = false; for (const i of ['hud', 'talk', 'ward', 'turn', 'card']) show(i, false); document.body.classList.remove('play', 'talking'); $('title').classList.remove('off'); titleMenu(); }
function adopt(n: Agni) { g = n; g.easy = set.easy; view.reset(g); over.reset(g); acc = 0; lagHp = 100; release(); $('banner').classList.remove('on'); $('toasts').innerHTML = ''; }
function enter() { if (!sound) { sound = safeSound(); void sound?.load('./assets/voices.json'); } (sound?.ctx as AudioContext | undefined)?.resume?.(); sound?.volumes(set.sfx, set.music); if (!set.lang) { set.lang = 'en'; store(); } playing = true; paused = false; $('sheet').hidden = true; open = ''; view.title = false; show('hud', true); show('card', false); $('title').classList.add('off'); document.body.classList.add('play'); last = performance.now(); }
const safeSound = () => { try { return new Sound(); } catch { return null; } };
function newGame() { adopt(new Agni(seed())); lookWas = ''; enter(); openWard('face'); }
function begin() { closeWard(); g.start('race'); flush(); banner(t('c1a'), t('c1b'), 2.4); sound?.play('conch', 0.8); }
/** Starts any part with the hero, clothes and results of the last save. */
function from(p: Part, stage = 0, d = old() ?? read(GAME + '.done')) { adopt(new Agni(seed(), d ?? undefined)); enter(); g.start(p, stage); flush(); }
function finish() { set.far = PARTS.length - 1; store(); const c = $('card'); c.children[0].textContent = t('c2a'); c.children[1].textContent = t('c2b'); c.children[2].textContent = t('soon'); c.children[3].innerHTML = `<button class="main" data-do="title">${t('quit')}</button><button data-do="parts">${t('replay')}</button>`; show('card', true); sound?.play('conch'); (c.querySelector('button') as HTMLElement).focus(); }
function relang(l: Lang) { set.lang = l; setLang(l); store(); document.documentElement.lang = l; }
// ---------- clicks ----------
document.addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest('button'); if (!b || b.disabled) return; const d = b.dataset; sound?.play('ui');
  if (ward) { const l = g.look; for (const k of ['face', 'skin', 'hair', 'hairc', 'beard', 'tilak'] as Trait[]) if (d[k] !== undefined) { l[k] = +d[k]!; return drawWard(); } if (d.wear) { sel = d.wear as Piece; news.delete(sel); toggle(l, sel); sound?.play('weapon'); return drawWard(); } if (d.dye !== undefined && sel) { l.dye[sel] = +d.dye; if (l.wear[PIECES[sel].slot] !== sel) l.wear[PIECES[sel].slot] = sel; return drawWard(); } }
  if (d.part) return from(d.part as Part);
  switch (d.do) {
    case 'new': if (old()) sheet('sure', t('new'), `<p>${t('sure')}</p><div class="row end"><button data-do="back">${t('no')}</button><button class="main" data-do="fresh">${t('yes')}</button></div>`); else newGame(); return; case 'fresh': newGame(); return; case 'cont': { const o = old(); if (o) from(o.part, o.stage, o); return; } case 'parts': sheet('parts', t('replay'), partsHtml() + `<div class="row end"><button data-do="back">${t('back2')}</button></div>`); return; case 'settings': sheet('settings', t('settings'), settings() + `<div class="row end"><button class="main" data-do="back">${t('ok')}</button></div>`); return;
    case 'resume': case 'back': closeSheet(); return; case 'retry': closeSheet(); if (g.part === 'end') g.start('end'); else g.retry(); flush(); return; case 'title': title(); return; case 'begin': begin(); return; case 'dressed': closeWard(); return; case 'ready': g.look = readLook({ face: 0, skin: 2, hair: 4, hairc: 0, beard: 1, tilak: 1 }); begin(); return;
  }
  const s = b.parentElement?.dataset.set, v = d.v!; if (!s) return; if (s === 'lang') relang(v as Lang); if (s === 'easy') { set.easy = g.easy = v === '1'; g.sim.hurt = set.easy ? 0.4 : 0.7; } if (s === 'shake') { set.shake = v === '1'; view.shakeOn = set.shake ? 1 : 0; } if (s === 'quality') { set.quality = v; applyQuality(); } store();
  if (open === 'menu') menu(); else if (open === 'settings') { sheet('settings', t('settings'), settings() + `<div class="row end"><button class="main" data-do="back">${t('ok')}</button></div>`); titleMenu(); } else if (!playing) titleMenu(); ($(open ? 'sheetB' : 'menu').querySelector(`[data-set="${s}"] [data-v="${v}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
});
document.addEventListener('input', (ev) => { const e = ev.target as HTMLInputElement; if (e.id === 'sfx') set.sfx = +e.value; if (e.id === 'mus') set.music = +e.value; sound?.volumes(set.sfx, set.music); store(); });
function applyQuality() { const q = QUALITY[set.quality === 'auto' ? 'medium' : set.quality]; view.q = { ...view.q, dpr: q.dpr, bloom: q.bloom }; view.scale = 1; view.few = q.grass < 0.6; view.fx.amount = q.fx; const s = view.sky.sun.shadow; if (s.mapSize.x !== q.shadow) { s.mapSize.set(q.shadow, q.shadow); s.map?.dispose(); (s as any).map = null; } view.post.bloom = q.bloom; view.resize(); }
// ---------- input ----------
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const focus = document.activeElement?.tagName === 'BUTTON' || document.activeElement?.tagName === 'INPUT';
  if (e.code === 'Escape') { e.preventDefault(); if (!$('sheet').hidden) closeSheet(); else if (ward === 'clothes') closeWard(); else if (playing && !ward && g.part !== 'over') menu(); return; } if (e.code === 'KeyC' && playing && !e.repeat) { if (ward === 'clothes') { closeWard(); return; } if (!paused && !ward && canDress()) { sound?.play('ui'); openWard('clothes'); return; } }
  if (!playing || paused || ward || g.part === 'over') return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Tab'].includes(e.code)) e.preventDefault(); if (focus) (document.activeElement as HTMLElement).blur(); if (e.repeat) return; keys.add(e.code); if (e.code === 'Space') dodge = true; if (e.code === 'KeyE') go = true; if (e.code === 'Enter') skip = true; if (e.code === 'KeyQ' && !g.heal() && g.med && !g.course) sound?.play('tired');
});
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { release(); turning = false; if (playing && !paused && !ward && !test && g.part !== 'over') menu(); }); addEventListener('pagehide', keep);
addEventListener('pointermove', (e) => { if (turning) view.ward.yaw += (e.clientX - mouse.x) * 0.011; mouse.x = e.clientX; mouse.y = e.clientY; }); addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') show('touch', true); mouse.x = e.clientX; mouse.y = e.clientY; if (ward) { turning = !(e.target as HTMLElement).closest('#ward,#sheet'); return; } }); addEventListener('mousedown', (e) => { if (!playing || paused || ward || (e.target as HTMLElement).closest('button')) return; if (e.button === 2) mouse.r = true; if (e.button === 0 && !mouse.l) { mouse.l = true; press = true; } });
addEventListener('mouseup', (e) => { turning = false; if (e.button === 0) mouse.l = false; if (e.button === 2) mouse.r = false; }); addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('wheel', (e) => { if (playing && !paused && !ward) view.zoomTo = Math.min(22, Math.max(9.5, view.zoomTo * (1 + Math.sign(e.deltaY) * 0.09))); }, { passive: true });
// ---------- loop ----------
const D = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0); const flush = () => { for (const e of g.sim.events.splice(0)) onFight(e); for (const e of g.events.splice(0)) onChapter(e); };
function tick() { if (g.talk && (press || go || skip)) { const e = $('talkK'); e.classList.remove('nudge'); void e.offsetWidth; e.classList.add('nudge'); } const i = idle(); i.mx = D('KeyD', 'ArrowRight') - D('KeyA', 'ArrowLeft'); i.mz = D('KeyS', 'ArrowDown') - D('KeyW', 'ArrowUp'); view.mouse(mouse.x, mouse.y, aim); i.ax = aim.x; i.az = aim.z; i.attack = mouse.l; i.press = press; i.block = mouse.r; i.dodge = dodge; i.go = go; i.skip = skip; view.mark(); (window as any).__in?.(i); g.step(i); press = dodge = go = skip = false; flush(); }
function advance(real: number) {
  const run = playing && !paused && ward !== 'face' && g.part !== 'over', sim = g.sim; if (run) { let sp = 1; if (sim.slow > 0) { sim.slow -= real; sp = 0.32; } acc += real * sp; let n = 0; while (acc >= DT && n++ < 6 && !paused) { acc -= DT; tick(); } if (acc > DT) acc = 0; } else if (!playing || ward === 'face') view.mark();
  view.frame(paused && !ward ? 0 : real * (sim.slow > 0 && run ? 0.32 : 1), run ? acc / DT : 1, aim); over.draw(paused ? 0 : real, !playing || !!ward); if (playing) { hud(real); talkUi(run ? real : 0); } const c = g.cutT, a = c < 0 ? 0 : c < 0.45 ? Math.min(1, c / 0.35) : Math.max(0, 1 - (c - 0.5) / 0.45); $('fade').style.opacity = String(a);
  chaos(real, run); if (sound) { const m = g.me, blaze = view.fires.reduce((k, f) => Math.max(k, f[3] * Math.max(0, 1 - Math.hypot(f[0] - m.x, f[2] - m.z) / 22)), 0); sound.fire(playing && !paused ? Math.min(1, blaze / 2) : 0); const wet = g.course?.stream ? Math.max(0, Math.abs(-m.z - (g.course.stream[0] + g.course.stream[1]) / 2) - 10) : g.course ? 99 : bank(m.x) - m.z; sound.update(sim.env, run && (g.part === 'chase' && g.stage === 0 || (!g.course && sim.foes().some((f) => f.ai!.alert)) || (g.part === 'cart' && g.cart!.riders.some((r) => r.st !== 'gone' && r.st !== 'down'))), wet); }
}
/** The noise of the burning village: who shouts, how often, how near. */
let shoutT = 1, gongT = 0; const KIND: Record<string, string> = { mother: 'woman', potter: 'woman', yatri: 'woman', child: 'kid', vanik: 'cough' };
function chaos(dt: number, run: boolean) {
  const S = sound; if (!S) return; const C = !g.course && g.crowd ? g.crowd : null, busy = C && !C.calm && g.part === 'rescue', m = g.me, soft = g.talk ? 0.3 : 1; S.tense = busy && run && g.stage === 1 && !g.talk ? Math.max(0.05, Math.min(1, Math.max(g.savedN / 4, 1 - g.clock / g.full))) : 0; S.bed('crowd', busy && run ? 0.13 * soft : 0); S.bed('fire', C && run ? 0.5 * soft : 0); if (!C || !run) return;
  if (busy && (gongT -= dt) <= 0) { gongT = g.clock < 30 ? 0.95 : 1.7; S.play('gong', 1); }
  if ((shoutT -= dt) <= 0) { shoutT = busy ? 0.35 + Math.random() * 0.85 : 2.5 + Math.random() * 3; const near = [...C.list, ...C.cows.filter((c) => c.v > 1)].filter((f) => Math.hypot(f.x - m.x, f.z - m.z) < 28), f = near[Math.floor(Math.random() * near.length)]; if (f) { const id = String((f as any).id), k = 'job' in f ? (f.job === 'hurt' ? 'cough' : id === 'mother1' && Math.random() < 0.3 ? 'baby' : KIND[id.replace(/\d+$/, '')] ?? 'man') : 'cow'; S.voice(C.calm && k !== 'cow' ? 'cough' : k, far(f.x, f.z, 30) * soft * (k === 'cow' ? 1.2 : 0.8), (f.x - m.x) / 13); } }
  const T = busy && !g.talk ? g.houses.filter((h) => h.st === 'in').sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))[0] : null; if (T && (helpT -= dt) <= 0) { helpT = 2.2 + Math.random() * 1.4; S.voice(T.who === 'child' ? 'kid' : T.who === 'healer' ? 'woman' : T.who === 'old' ? 'cough' : 'man', far(T.x, T.z, 34) * 1.2, (T.x - m.x) / 13); }
} let helpT = 1;
let slowAvg = 16, slowT = 0; function frame(now: number) {
  requestAnimationFrame(frame); const real = Math.min(0.1, (now - last) / 1000 || 0.016); last = now; if (document.hidden) return; advance(real);
  if (set.quality === 'auto' && playing && !paused) { slowAvg += (real * 1000 - slowAvg) * 0.03; slowT += real; if (slowT > 3 && slowAvg > 23 && view.scale > 0.55) { view.scale *= 0.84; view.resize(); slowT = 0; slowAvg = 17; if (view.scale < 0.75 && view.sky.sun.shadow.mapSize.x > 1024) { const s = view.sky.sun.shadow; s.mapSize.set(1024, 1024); s.map?.dispose(); (s as any).map = null; } } }
}
addEventListener('resize', () => view?.resize());
(async () => {
  try {
    words(); if (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches) show('touch', true); const bar = $('load').querySelector('i')!, models = await loadModels('./assets/', (f) => { bar.style.transform = `scaleX(${f})`; }); await Promise.all(['20px "Yatra One"', '600 16px Mukta', '16px Mukta'].flatMap((f) => [document.fonts?.load(f), document.fonts?.load(f, 'अ')])).catch(() => {});
    view = new View($('view') as HTMLCanvasElement, models, g, QUALITY[params.get('q') ?? (set.quality === 'auto' ? 'medium' : set.quality)] ?? QUALITY.medium); view.few = view.q.grass < 0.6; view.shakeOn = set.shake ? 1 : 0; over = new Overlay($('over') as HTMLCanvasElement, view, g); view.stepSound = (wet) => sound?.play(wet > 0.5 ? 'splash' : 'step'); $('load').hidden = true; title();
    $('view').addEventListener('webglcontextlost', (e) => { e.preventDefault(); keep(); sheet('lost', t('game'), `<p>${t('lostgl')}</p>`); });
    if (test) { Object.assign(window, { G: { get sound() { return sound; }, get g() { return g; }, get sim() { return g.sim; }, get paused() { return paused; }, get ward() { return ward; }, view, set, from, newGame, begin, title, openWard, relang, mouse, keys, advance, run: (s: number) => { for (let i = 0; i < s * 60; i++) tick(); }, shot: (n = 1, dt = 1 / 30) => { for (let i = 0; i < n; i++) advance(dt); } } }); (window as any).ready = true; } else requestAnimationFrame(frame);
  } catch (err) { console.error(err); $('load').hidden = false; $('load').querySelector('em')!.textContent = t(/webgl/i.test(String(err)) ? 'failgl' : 'failload'); }
})();

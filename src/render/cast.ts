import * as THREE from 'three';
import { DYES, HAIRS, PIECES, SKINS, dyeOf, type Look, type Piece } from '../sim/look';
/** The colours of one person. Parts are modelled near white; these codes sit in the alpha of their paint and say which colour goes where. */
export interface Tints { skin: string; hair: string; cloth: string; trim: string; extra: string; leath: string; plate: string }
const CODE: [number, keyof Tints][] = [[0.97, 'skin'], [0.94, 'hair'], [0.91, 'cloth'], [0.88, 'trim'], [0.85, 'extra'], [0.82, 'leath'], [0.03, 'plate']];
/** How a body differs from the plain one. 1 is plain. w: shoulders and chest, m: arms and legs, b: belly, h: head. */
export interface Build { w?: number; m?: number; b?: number; h?: number }
export type Part = string | [string, Partial<Tints>];
export interface Person { tall: number; build?: Build; parts: Part[]; tints: Partial<Tints> }
const BASE: Tints = { skin: '#a5714e', hair: '#1a100c', cloth: '#f3e6c8', trim: '#c5321f', extra: '#d8481f', leath: '#7a3d1c', plate: '#a8692f' };
/** What hides what: clothes that cover the skin under them, so it can be left out. [from, to] in height, for legs and trunk. */
const HIDE: Record<string, [number, number]> = { dhoti_long: [0.16, 0.99], dhoti: [0.35, 0.99], dhoti_short: [0.53, 0.99], dhoti_torn: [0.55, 0.99], dhoti_zari: [0.21, 0.99], skirt: [0.13, 1.0], skirt_short: [0.5, 1.0], kavach: [1.07, 1.41], leather: [1.07, 1.41], blouse: [1.17, 1.38] };
/** Hats that sit over the hair: only what hangs below them is kept. */
const HATS = new Set(['turban', 'pagdi', 'helm', 'shira', 'raj', 'hood']);
export interface Body { geo: THREE.BufferGeometry; /** how far the shoulders moved out */ dx: number }
const cache = new Map<string, Body>(), lin = new THREE.Color();
/** Puts one person together from the parts: one mesh, their own colours, build and clothes that fit. */
export function compose(p: Person, parts: Map<string, THREE.SkinnedMesh>): Body {
  const key = JSON.stringify([p.parts, p.tints, p.build]), old = cache.get(key); if (old) return old;
  const { w = 1, m = 1, b = 0, h = 1 } = p.build ?? {}, names = p.parts.map((q) => (typeof q === 'string' ? q : q[0])), woman = names.includes('body_f'), hat = names.some((n) => HATS.has(n)), hide = names.map((n) => HIDE[n]).filter(Boolean);
  const first = parts.get('body_m')!, bones = first.skeleton.bones.map((q) => q.name), arm = bones.map((n) => /^(arm|fore|hand)/.test(n)), head = bones.map((n) => n === 'head'); const dx = 0.21 * (w - 1);
  const P: number[] = [], N: number[] = [], C: number[] = [], J: number[] = [], W: number[] = [], I: number[] = [];
  for (const q of p.parts) {
    const name = typeof q === 'string' ? q : q[0], src = parts.get(name); if (!src) throw new Error('missing part ' + name); const T: Tints = { ...BASE, ...p.tints, ...(typeof q === 'string' ? {} : q[1]) }, tint = CODE.map(([c, k]) => { lin.set(T[k]); return [c, lin.r, lin.g, lin.b]; });
    const g = src.geometry, a = g.attributes, ix = g.index!, n = a.position.count, to = src.skeleton.bones.map((o) => bones.indexOf(o.name)), at = new Int32Array(n).fill(-1), main = new Uint8Array(n), arms = new Float32Array(n);
    for (let i = 0; i < n; i++) { let best = -1; for (let k = 0; k < 4; k++) { const v = a.skinWeight.getComponent(i, k), j = to[a.skinIndex.getComponent(i, k)]; if (v > best) { best = v; main[i] = j; } if (arm[j]) arms[i] += v; } }
    const skin = name.startsWith('body'), hairy = hat && name.startsWith('hair'), /* its side plates cover the ears */ closed = names.includes('shira');
    const gone = (i: number) => { const y = a.position.getY(i), z = a.position.getZ(i); if (skin) return arms[i] < 0.35 && hide.some(([lo, hi]) => y > lo && y < hi); return hairy && (y > 1.725 + z * 0.5 - (z > 0.02 ? 0.02 : 0) || (closed && z > -0.075)); };
    const put = (i: number) => {
      if (at[i] >= 0) return at[i]; const id = (at[i] = P.length / 3); let x = a.position.getX(i), y = a.position.getY(i), z = a.position.getZ(i), nx = a.normal.getX(i), nz = a.normal.getZ(i); const s = x < 0 ? -1 : 1, A = Math.min(1, arms[i]), rise = (lo: number, hi: number) => { const t = Math.min(1, Math.max(0, (y - lo) / (hi - lo))); return t * t * (3 - 2 * t); }, off = woman ? 0.032 : 0;
      const up = rise(1.5, 1.62); // the head keeps its own size
      if (A > 0) { const ax = (y > 1.15 ? 0.222 + ((1.41 - y) / 0.26) * 0.028 : 0.25 + ((1.15 - y) / 0.235) * 0.015) - off, k = 1 + (m - 1) * A * (y < 0.93 ? 0.45 : 1); x = s * (ax + (Math.abs(x) - ax) * k + dx * A) + x * 0; z *= k; }
      const body = 1 - A; if (body > 0) { const t = rise(0.98, 1.36) * (1 - up), k = 1 + (w - 1) * t; if (A === 0) x *= k; else x += s * (Math.min(0.21, Math.abs(x)) * (k - 1)) * body; z *= 1 + (w - 1) * 0.75 * t * body; const g0 = Math.exp(-(((y - 1.05) / 0.15) ** 2)) * body; z += b * g0 * (z > 0 ? 0.62 * z + 0.012 : 0.1 * z); x *= 1 + b * 0.42 * g0;
        if (y < 0.98) { const k2 = 1 + (m - 1) * 0.8 * (1 - rise(0.86, 1)) * (y < 0.1 ? 0.3 : 1), cx = 0.108 * s, legs = Math.abs(x) > 0.02 ? 1 : 0; x = cx * legs + (x - cx * legs) * k2; z *= k2; } }
      if (h !== 1 && up > 0) { const k = 1 + (h - 1) * up; x *= k; y = 1.56 + (y - 1.56) * k; z *= k; }
      P.push(x, y, z); N.push(nx, a.normal.getY(i), nz); let r = a.color.getX(i), gg = a.color.getY(i), bb = a.color.getZ(i); const al = a.color.itemSize > 3 ? a.color.getW(i) : 1; let near = 0.0151, t = -1; for (let k = 0; k < tint.length; k++) { const d = Math.abs(tint[k][0] - al); if (d < near) { near = d; t = k; } } if (t >= 0) { r *= tint[t][1]; gg *= tint[t][2]; bb *= tint[t][3]; }
      C.push(r, gg, bb, al); for (let k = 0; k < 4; k++) { J.push(to[a.skinIndex.getComponent(i, k)]); W.push(a.skinWeight.getComponent(i, k)); } return id;
    };
    for (let f = 0; f < ix.count; f += 3) { const i = ix.getX(f), j = ix.getX(f + 1), k = ix.getX(f + 2); if ((skin || hairy) && gone(i) && gone(j) && gone(k)) continue; I.push(put(i), put(j), put(k)); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(J, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4)); geo.setIndex(I);
  const out = { geo, dx: dx - (woman ? 0.032 : 0) }; cache.set(key, out); return out;
}
/** What each of the hero's pieces is made of. */
export const WORN: Record<Piece, (dye: string) => Part[]> = {
  torn: (c) => [['dhoti_torn', { cloth: c, extra: '#7a6448' }]], dhoti: (c) => [['dhoti', { cloth: c, trim: '#c4261a', extra: '#d8481f' }]], zari: (c) => [['dhoti_zari', { cloth: c, trim: '#f0ad2c', extra: '#c4261a' }]],
  upper: (c) => [['upper', { cloth: c, trim: '#f0ad2c' }]], silk: (c) => [['shawl', { cloth: c, trim: '#ffc23a' }]], patka: (c) => [['upper', { cloth: c, trim: '#ffc23a' }], 'jewels'], cloak: () => [['cloak', { cloth: '#2b2430', trim: '#1a161c' }]],
  leather: () => [['leather', { leath: '#7a3d1c' }]], vest: (c) => [['leather', { leath: c }]], kavach: () => [['kavach', { plate: '#e0a032' }]], varma: () => [['kavach', { plate: '#8a96a4' }], ['greaves', { plate: '#8a96a4' }]],
  band: (c) => [['band', { extra: c }]], turban: (c) => [['turban', { cloth: c, trim: '#f0ad2c' }]], pagdi: (c) => [['pagdi', { cloth: c, trim: '#f0ad2c' }]], mukut: () => ['mukut'], shira: () => [['shira', { plate: '#8a96a4' }]],
  wraps: (c) => [['bracer', { leath: c }]], bracers: () => [['bracer', { leath: '#5c3018' }]], armlet: () => [['cords', { extra: '#f0ad2c' }]], kada: () => [['bracer_metal', { plate: '#e0a032' }], ['cords', { extra: '#f0ad2c' }]], bajuband: () => [['cords', { extra: '#ffc23a' }], ['bracer_metal', { plate: '#e8b23a' }]], sandals: () => [['sandal', { leath: '#6b3a1c' }]], juti: () => [['shoe', { leath: '#8a2a1c', trim: '#f0ad2c' }]],
};
const HEADS = [1, 2, 3, 10, 9], CUTS = [0, 1, 2, 3, 4, 7, 11];
/** The hero, from the choices made on the face and clothes screens. */
export function hero(l: Look): Person {
  const parts: Part[] = ['body_m', `f${HEADS[l.face] ?? 1}`]; if (l.hair) parts.push(`hair${CUTS[l.hair]}`); if (l.beard) parts.push(`beard${l.beard}`); if (l.tilak) parts.push(`tilak${l.tilak}`); for (const p of Object.values(l.wear)) if (p) parts.push(...WORN[p](PIECES[p].dye ? DYES[dyeOf(l, p)] : ''));
  return { tall: 1.12, build: { w: 1.03, m: 1.06, h: 1.07 }, parts, tints: { skin: SKINS[l.skin], hair: HAIRS[l.hairc] } };
}
type C = Partial<Tints>; const man = (tall: number, build: Build, skin: string, face: number, hair: number, beard: number, parts: Part[], tints: C = {}): Person => ({ tall, build: { h: 1.07, ...build }, parts: ['body_m', `f${face}`, ...(hair ? [`hair${hair}`] : []), ...(beard ? [`beard${beard}`] : []), ...parts], tints: { skin, ...tints } });
const woman = (tall: number, build: Build, skin: string, face: number, hair: number, sari: string, trim: string, blouse: string, belt: string, parts: Part[], c: C = {}, skirt = 'skirt'): Person => ({ tall, build: { h: 1.06, ...build }, parts: ['body_f', `f${face}`, `hair${hair}`, [skirt, { extra: belt }], ['blouse', { cloth: blouse }], ...parts], tints: { skin, cloth: sari, trim, ...c } });
const GREY = '#8f857a', WHITE = '#efe9dc', BRZ = '#a8692f', STL = '#59616e', GOLD = '#d99a2c';
/** Everyone in the story. Heights follow the person: a wrestler fills the door, a child looks up at everybody. */
export const CAST: Record<string, Person> = {
  bandit: man(1.1, { w: 1.02, m: 1.04 }, '#8a5230', 9, 0, 2, ['dhoti_short', 'turban', 'bracer'], { cloth: '#5c4a3a', trim: '#3a2a22', extra: '#2f6a5c', leath: '#4a2a18' }),
  shield: man(1.2, { w: 1.12, m: 1.14 }, '#9c5f39', 2, 0, 2, ['dhoti_short', 'kavach', 'helm', 'bracer_metal', 'sandal'], { cloth: '#8c2a22', trim: '#d9a02a', extra: '#3a2430' }),
  archer: man(1.1, { w: 0.95, m: 0.94 }, '#96593a', 3, 11, 0, ['dhoti_short', 'band', 'bracer', 'quiver'], { cloth: '#3f5a34', trim: '#c9a545', extra: '#c9a02c', leath: '#5c3018' }),
  student: man(1.06, { w: 0.95, m: 0.94 }, '#b5774a', 10, 7, 0, ['dhoti', 'thread'], { cloth: '#efb24a', trim: '#c5571f', extra: '#f3e3bd' }),
  guru: man(1.1, { w: 0.98, m: 0.9 }, '#b27a50', 6, 5, 4, ['dhoti_long', 'upper', 'beads', 'tilak3'], { hair: WHITE, cloth: '#f7f1e2', trim: '#e58a1f', extra: '#e8932a' }),
  farmer: man(1.09, { w: 1.0, m: 1.05 }, '#80492a', 3, 0, 1, ['dhoti_short', 'turban'], { cloth: '#dcc79a', trim: '#8a5a2a', extra: '#4f7a34' }),
  smith: man(1.13, { w: 1.16, m: 1.24, b: 0.5 }, '#75412a', 2, 11, 2, ['dhoti_short', 'band', 'bracer', 'apron'], { cloth: '#5a4334', trim: '#2e211c', extra: '#a8501f', leath: '#5c3420' }),
  trader: man(1.08, { w: 1.08, m: 1.05, b: 1.3 }, '#b27a4c', 7, 0, 1, ['dhoti_long', ['shawl', { cloth: '#8a3aa8', trim: '#f0ad2c' }], ['turban', { cloth: '#6a2a8a' }], 'jewels', 'shoe'], { cloth: '#fff1d2', trim: '#b3261c', extra: '#6a2a8a' }),
  healer: woman(1.05, { w: 1.02, m: 1.02 }, '#a8693f', 5, 6, '#2f8a5c', '#f0c23c', '#e0701f', '#f0c23c', ['pallu', 'jewels_f', 'bindi']),
  cowherd: man(1.08, { w: 0.98, m: 0.98 }, '#8a5230', 1, 2, 0, ['dhoti', 'band'], { cloth: '#f0b83c', trim: '#c5571f', extra: '#2f6fa8' }),
  priest: man(1.09, { w: 1.0, m: 0.94, b: 0.8 }, '#b98256', 7, 8, 1, ['dhoti_long', 'upper', 'thread', 'beads', 'tilak3'], { hair: '#cfc8ba', cloth: '#fff6e6', trim: '#e0701f', extra: '#ffb52a' }),
  potter: woman(1.05, { w: 1.0 }, '#94572f', 4, 6, '#c9562a', '#f6dfae', '#5c2a6a', '#f6dfae', ['pallu_short', 'bindi']),
  boatman: man(1.12, { w: 1.1, m: 1.12 }, '#6d3d24', 2, 11, 2, ['dhoti_short', 'band'], { cloth: '#3d6f8a', trim: '#d8e0d0', extra: '#d8c39a' }),
  headman: man(1.1, { w: 1.06, b: 0.9 }, '#a56a42', 6, 0, 3, ['dhoti_long', ['shawl', { cloth: '#f0ad2c', trim: '#c4261a' }], ['turban', { cloth: '#c4261a', trim: '#f0ad2c' }], 'sandal'], { hair: WHITE, cloth: '#fff4da', trim: '#c4261a', extra: '#c4261a' }),
  guard: man(1.14, { w: 1.07, m: 1.08 }, '#8f5634', 2, 0, 1, ['dhoti_short', 'kavach', 'helm', 'bracer_metal', 'sandal'], { cloth: '#a83a24', trim: '#f0ad2c', extra: '#f0ad2c', plate: '#9a6430' }),
  mother: woman(1.06, { w: 1.03, m: 1.04, b: 0.4 }, '#9c5f39', 5, 12, '#c8285a', '#ffd467', '#7a1f5a', '#ffd467', ['pallu_veil', 'jewels_f', 'bindi'], { hair: '#2a201c' }),
  yatri: woman(1.05, {}, '#b27a50', 4, 10, '#8f9bb8', '#5a2030', '#4a3a5e', '#d9d2c0', ['pallu']),
  vanik: man(1.1, { w: 1.02, b: 0.7 }, '#a86d44', 1, 0, 2, ['dhoti_long', ['shawl', { cloth: '#1f7a78', trim: '#f0ad2c' }], ['pagdi', { cloth: '#d99a1c', trim: '#1f7a78' }], 'shoe'], { cloth: '#fff1d2', trim: '#1f7a78', extra: '#d99a1c' }),
  nayak: man(1.27, { w: 1.14, m: 1.16 }, '#8a5432', 9, 2, 3, ['dhoti', 'kavach', 'helm', 'bracer_metal', 'greaves', 'sandal'], { cloth: '#2e2436', trim: '#c9a545', extra: '#b3261c', plate: '#5a6472' }),
  vanya: woman(1.06, { w: 1.02, m: 1.04 }, '#7d4a2c', 4, 10, '#5a7a34', '#d98a2c', '#e0701f', '#f0b83c', [['pallu_short', { cloth: '#f0b83c' }], 'quiver', 'bracer', 'sandal'], { leath: '#5c3018' }, 'skirt_short'),
  father: man(1.13, { w: 1.04, m: 1.04 }, '#86512f', 1, 2, 3, ['dhoti', 'upper', 'sun'], { hair: GREY, cloth: '#8a7a56', trim: '#4a3a26', extra: '#6b7a3a' }),
  sardar: man(1.38, { w: 1.24, m: 1.3, b: 0.8 }, '#7a4628', 9, 2, 5, ['dhoti', 'leather', 'bracer_metal', 'jewels', 'tilak1', 'greaves'], { cloth: '#4a1a1c', trim: '#d9a02a', extra: '#d9a02a', leath: '#6a3418' }),
  aruna: man(0.83, { w: 0.93, m: 0.94, h: 1.2 }, '#b06f42', 8, 4, 0, ['dhoti_short', 'sun', ['cords', { extra: '#c5321f' }]], { cloth: '#f2c14a', trim: '#c5321f', extra: '#d8481f' }),
  king: man(1.13, { w: 1.06, b: 0.8 }, '#b9804f', 6, 0, 3, ['dhoti_zari', ['shawl', { cloth: '#c4261a', trim: '#f0ad2c' }], 'jewels', 'raj', 'bracer_metal', 'shoe', 'tilak1'], { hair: GREY, cloth: '#fff1d2', trim: '#f0ad2c', extra: '#c4261a', plate: GOLD, leath: '#8a1f1c' }),
  granthik: man(1.11, { w: 1.05, m: 1.06 }, '#8f5632', 10, 7, 0, ['dhoti', 'upper', 'bracer', 'sandal'], { cloth: '#4f7a6a', trim: '#e0b84a', extra: '#e8d8b0', leath: '#5c3018' }),
  ballav: man(1.31, { w: 1.3, m: 1.42, b: 0.7, h: 1.03 }, '#9a5f38', 2, 3, 2, ['dhoti', 'upper', 'band', 'cords'], { cloth: '#fff1d2', trim: '#c4261a', extra: '#c4261a' }),
  chor: man(1.05, { w: 0.92, m: 0.88 }, '#7a4628', 3, 11, 0, ['dhoti_short', ['upper', { cloth: '#8a3aa8' }], 'band'], { cloth: '#4a4438', trim: '#2a2420', extra: '#7a2a2a' }),
  savar: man(1.16, { w: 1.08, m: 1.06 }, '#7d4a2c', 9, 0, 2, ['dhoti', 'kavach', ['turban', { cloth: '#1f1a26', trim: '#c4261a' }], 'bracer_metal', 'greaves', 'shoe'], { cloth: '#1f1a26', trim: '#c4261a', extra: '#c4261a', plate: '#4a3a48', leath: '#2a1a16' }),
  seth: man(1.1, { w: 1.12, m: 1.08, b: 1.5 }, '#8a5432', 7, 0, 2, ['dhoti_long', ['shawl', { cloth: '#6a2a4a', trim: '#f0ad2c' }], ['pagdi', { cloth: '#b3261c' }], 'jewels', 'shoe'], { cloth: '#3a2a5a', trim: '#f0ad2c', extra: '#f0ad2c' }),
  jimuta: man(1.48, { w: 1.36, m: 1.5, b: 1.2, h: 1.0 }, '#6b3a22', 9, 3, 2, ['langot', ['cords', { extra: '#14100e' }], 'beads', 'tilak3', ['bracer_metal', { plate: '#b8772e' }]], { cloth: '#b3202c', trim: '#f0ad2c', extra: '#f0ad2c' }),
  malla: man(1.17, { w: 1.2, m: 1.28, b: 0.4 }, '#8a5230', 2, 11, 1, ['langot', 'band', ['cords', { extra: '#a8321f' }]], { cloth: '#e0701f', trim: '#fff1d2', extra: '#fff1d2' }),
  mallb: man(1.2, { w: 1.22, m: 1.3, b: 0.8 }, '#9c5f39', 7, 3, 2, ['langot', ['cords', { extra: '#14100e' }]], { cloth: '#26408f', trim: '#f0ad2c', extra: '#f0ad2c' }),
  drummer: man(1.08, { w: 1.04, b: 0.5 }, '#8f5634', 7, 0, 1, ['dhoti', ['upper', { cloth: '#c4261a', trim: '#f0ad2c' }], ['turban', { cloth: '#ffb52a', trim: '#c4261a' }]], { cloth: '#fff1d2', trim: '#c4261a', extra: '#ffb52a' }),
  acharya: man(1.14, { w: 1.05, m: 0.98 }, '#b98256', 6, 5, 4, ['dhoti_long', 'shawl', 'thread', 'beads', 'tilak3', 'sandal'], { hair: '#f6f2ea', cloth: '#fffaf0', trim: '#e8d8b0', extra: '#fffaf0' }),
  chapal: man(1.09, { w: 0.98, m: 0.98 }, '#a8693f', 3, 7, 0, ['dhoti_short', 'band', 'jewels', 'bracer', 'sandal'], { cloth: '#1f7a78', trim: '#ffd467', extra: '#ffb52a', leath: '#a8713c' }),
  dhaal: man(1.23, { w: 1.2, m: 1.24, b: 0.4 }, '#7d4a2c', 2, 0, 3, ['dhoti', 'kavach', 'helm', 'bracer_metal', 'greaves', 'sandal'], { cloth: '#5a2a6a', trim: '#f0ad2c', extra: '#2a1a3a', plate: '#c8963c' }),
  bhaal: man(1.17, { w: 1.05, m: 1.06 }, '#96593a', 10, 0, 1, ['dhoti', 'leather', ['turban', { cloth: '#d86a1c' }], 'jewels', 'bracer', 'sandal'], { cloth: '#d86a1c', trim: '#7a1f2c', extra: '#7a1f2c', leath: '#6a2f18' }),
  yodha: man(1.15, { w: 1.08, m: 1.08 }, '#a8663c', 10, 0, 1, ['dhoti_short', 'kavach', 'helm', 'bracer_metal', 'greaves', 'sandal'], { cloth: '#2f62b8', trim: '#f0ad2c', extra: '#ff9a1f', plate: GOLD }),
  trig: man(1.13, { w: 1.06, m: 1.06 }, '#8a5230', 9, 0, 2, ['dhoti_short', 'kavach', 'helm', 'bracer_metal', 'sandal'], { cloth: '#8c1a1f', trim: '#b8772e', extra: '#2a2026', plate: STL }),
  trigs: man(1.21, { w: 1.14, m: 1.18 }, '#9c5f39', 2, 0, 3, ['dhoti_short', 'kavach', 'helm', 'bracer_metal', 'greaves', 'sandal'], { cloth: '#2a2026', trim: '#c4261a', extra: '#c4261a', plate: '#6e3a2a' }),
  trigb: man(1.09, { w: 0.98, m: 0.96 }, '#96593a', 3, 0, 1, ['dhoti_short', 'turban', 'bracer', 'quiver'], { cloth: '#5a1a24', trim: '#b8772e', extra: '#c4261a', leath: '#2a2026' }),
  trigart: man(1.27, { w: 1.18, m: 1.2, b: 0.5 }, '#8a5432', 9, 2, 5, ['dhoti', 'kavach', 'kiri', 'jewels', 'bracer_metal', 'greaves', 'shoe', 'tilak1'], { hair: '#2a201c', cloth: '#5a0f1a', trim: '#f0ad2c', extra: '#2a2026', plate: '#4a4450' }),
  child: woman(0.72, { w: 0.92, m: 0.94, h: 1.24 }, '#a8693f', 8, 9, '#ffb02e', '#d62b5a', '#d62b5a', '#d62b5a', ['bindi'], {}, 'skirt_short'),
  // Part 2
  abhimanyu: man(1.14, { w: 1.1, m: 1.12 }, '#b5774a', 10, 7, 0, ['dhoti_zari', ['upper', { cloth: '#d8281f', trim: '#ffc23a' }], 'jewels', ['mukut', {}], 'bracer_metal', 'shoe', 'tilak1'], { cloth: '#fff1d2', trim: '#ffc23a', extra: '#ff8f1f', plate: GOLD, leath: '#a8281c' }),
  uttara: woman(1.05, {}, '#c08a5e', 4, 10, '#d01a24', '#ffc23a', '#f0ad2c', '#ffc23a', ['pallu_veil', 'jewels_bride']),
  uttar: man(1.09, { w: 0.97, m: 0.94 }, '#bd8658', 7, 7, 1, ['dhoti_zari', ['shawl', { cloth: '#2f8a5c', trim: '#ffc23a' }], ['pagdi', { cloth: '#2f8a5c' }], 'jewels', 'shoe'], { cloth: '#fff1d2', trim: '#2f8a5c', extra: '#ffc23a' }),
  krishna: man(1.14, { w: 1.05, m: 1.04 }, '#66809f', 10, 7, 0, ['dhoti_zari', ['upper', { cloth: '#ffb81f', trim: '#c4261a' }], 'jewels', 'mor', 'bracer_metal', 'sandal', 'tilak2'], { cloth: '#ffc52e', trim: '#c4261a', extra: '#ff8f1f', plate: GOLD }),
  kaalketu: man(1.3, { w: 1.14, m: 1.12 }, '#7a4a30', 9, 2, 0, ['dhoti', 'kavach', ['cloak', { cloth: '#a3121c', trim: '#e0a032' }], 'mask_kaal', 'bracer_metal', 'greaves', 'shoe'], { hair: '#0f0b0a', cloth: '#1b171f', trim: '#e0a032', extra: '#a3121c', plate: '#2f323c', leath: '#1a1416' }),
  kaalface: man(1.3, { w: 1.14, m: 1.12 }, '#7a4a30', 9, 2, 1, ['dhoti', 'kavach', ['cloak', { cloth: '#a3121c', trim: '#e0a032' }], 'bracer_metal', 'greaves', 'shoe'], { hair: '#0f0b0a', cloth: '#1b171f', trim: '#e0a032', extra: '#a3121c', plate: '#2f323c', leath: '#1a1416' }),
  kaalguest: man(1.3, { w: 1.12, m: 1.1 }, '#7a4a30', 9, 2, 1, ['dhoti_long', ['shawl', { cloth: '#a3121c', trim: '#e0a032' }], 'jewels', 'shoe'], { hair: '#0f0b0a', cloth: '#2a2030', trim: '#e0a032', extra: '#a3121c' }),
  pita: man(1.13, { w: 1.06, m: 1.06 }, '#86512f', 1, 0, 0, ['dhoti', 'leather', 'hood', 'mask_plain', 'bracer', 'sandal'], { hair: GREY, cloth: '#26222a', trim: '#3a3440', extra: '#4a4038', leath: '#2f241e' }),
  naqab: man(1.1, { w: 1.02, m: 1.03 }, '#7d4a2c', 3, 0, 0, ['dhoti_short', 'hood', 'mask_plain', 'bracer', 'sandal'], { cloth: '#1e1b24', trim: '#3a3440', extra: '#7a1018', leath: '#2f241e' }),
  gadadhar: man(1.52, { w: 1.38, m: 1.52, b: 1.0, h: 0.98 }, '#6b3a22', 9, 0, 0, ['dhoti_short', 'kavach', 'hood', 'mask_plain', 'bracer_metal', 'greaves', 'sandal'], { cloth: '#1e1b24', trim: '#7a1018', extra: '#7a1018', plate: '#34363f', leath: '#2f241e' }),
  // Part 2, Chapter 2: Hastinapur
  kuru: man(1.15, { w: 1.08, m: 1.08 }, '#8f5634', 10, 0, 2, ['dhoti_short', 'kavach', 'helm', 'bracer_metal', 'greaves', 'sandal'], { cloth: '#2c3f86', trim: '#e6e0d0', extra: '#e6e0d0', plate: '#8a93a0' }),
  kurus: man(1.24, { w: 1.14, m: 1.14 }, '#9c5f39', 2, 0, 3, ['dhoti', 'kavach', ['cloak', { cloth: '#23336e', trim: '#d9a02a' }], 'helm', 'bracer_metal', 'greaves', 'shoe'], { cloth: '#23336e', trim: '#d9a02a', extra: '#d9a02a', plate: '#b8862e', leath: '#2a2026' }),
  gadhar: man(1.36, { w: 1.28, m: 1.36, b: 0.9 }, '#6f3f26', 2, 3, 2, ['dhoti_short', ['cords', { extra: '#d9a02a' }], 'beads', 'bracer_metal', 'tilak1', 'sandal'], { cloth: '#2c3f86', trim: '#f0ad2c', extra: '#f0ad2c', plate: BRZ }),
  mashal7: man(1.12, { w: 1.04, m: 1.04 }, '#7d4a2c', 3, 0, 0, ['dhoti_short', 'hood', 'mask_plain', 'bracer', 'sandal'], { cloth: '#2a1f22', trim: '#5a2a1c', extra: '#7a1018', leath: '#2f241e' }),
  raja7: man(1.12, { w: 1.06, b: 0.7 }, '#b9804f', 6, 5, 4, ['dhoti_zari', ['shawl', { cloth: '#5a2a6a', trim: '#f0ad2c' }], 'jewels', 'raj', 'bracer_metal', 'shoe'], { hair: '#f2ede2', cloth: '#f3e6c8', trim: '#f0ad2c', extra: '#5a2a6a', plate: GOLD, leath: '#4a1f1c' }),
  karna: man(1.27, { w: 1.16, m: 1.14 }, '#b98050', 1, 7, 1, ['dhoti_zari', ['kavach', { plate: '#ffb52a' }], ['cloak', { cloth: '#e2571a', trim: '#ffd467' }], 'jewels', ['mukut', {}], ['bracer_metal', { plate: '#ffb52a' }], ['greaves', { plate: '#ffb52a' }], 'shoe', 'tilak2'], { hair: '#1f130c', cloth: '#fff0cc', trim: '#ffb52a', extra: '#e2571a', plate: '#ffb52a', leath: '#8a2a1c' }),
  duryodhan: man(1.3, { w: 1.24, m: 1.22, b: 0.3 }, '#94572f', 9, 2, 5, ['dhoti_zari', 'kavach', ['cloak', { cloth: '#5c0f2a', trim: '#f0ad2c' }], 'jewels', 'raj', 'bracer_metal', 'greaves', 'shoe', 'tilak1'], { hair: '#120c0a', cloth: '#7a1433', trim: '#f0ad2c', extra: '#f0ad2c', plate: '#c98a24', leath: '#2a1016' }),
  vidura: man(1.12, { w: 0.98, m: 0.94 }, '#a56a42', 6, 8, 3, ['dhoti_long', ['shawl', { cloth: '#f7f1e2', trim: '#7a8a5a' }], 'beads', 'thread', 'tilak3', 'sandal'], { hair: '#e8e2d6', cloth: '#fffaf0', trim: '#7a8a5a', extra: '#c9b98a' }),
  dharan: man(1.13, { w: 1.06, m: 1.06 }, '#86512f', 1, 2, 3, ['dhoti', ['upper', { cloth: '#a8713c', trim: '#5a3a20' }], 'cords', 'sandal'], { hair: GREY, cloth: '#c9b68a', trim: '#6b4a2a', extra: '#a8321f', leath: '#4a3020' }),
  dharan0: man(1.14, { w: 1.06, m: 1.07 }, '#86512f', 1, 2, 2, ['dhoti', 'leather', ['band', { extra: '#a8321f' }], 'bracer', 'sandal', 'sun'], { hair: '#1c120d', cloth: '#6b4a38', trim: '#c9702a', extra: '#a8321f', leath: '#5a2f1a' }),
  cheat: man(1.07, { w: 1.0, m: 0.96, b: 0.9 }, '#a86d44', 3, 0, 2, ['dhoti_long', ['shawl', { cloth: '#1f7a5c', trim: '#ffc23a' }], ['pagdi', { cloth: '#a8286a', trim: '#ffc23a' }], 'jewels', 'shoe'], { cloth: '#ffe9bd', trim: '#a8286a', extra: '#ffc23a' }),
  // Part 3: the great war
  yudhishthir: man(1.15, { w: 1.05, m: 1.02 }, '#c08a5e', 7, 7, 3, ['dhoti_zari', ['shawl', { cloth: '#fffaf0', trim: '#ffc23a' }], 'jewels', ['mukut', {}], 'sandal', 'tilak1'], { cloth: '#fff6e2', trim: '#ffc23a', extra: '#ffc23a', plate: GOLD }),
  arjun: man(1.2, { w: 1.13, m: 1.14 }, '#7a5a4c', 10, 7, 0, ['dhoti_zari', ['kavach', { plate: '#f0ad2c' }], 'jewels', ['mukut', {}], 'quiver', 'bracer_metal', 'greaves', 'shoe', 'tilak2'], { cloth: '#fff6e2', trim: '#ffc23a', extra: '#2f7ad8', plate: '#f0ad2c', leath: '#2f5a9a' }),
  bhishma: man(1.36, { w: 1.17, m: 1.12 }, '#c08a62', 6, 7, 4, ['dhoti_zari', ['kavach', { plate: '#d9dee6' }], ['cloak', { cloth: '#fbf8f0', trim: '#b9c2d0' }], 'jewels', ['mukut', { plate: '#e6e9ee' }], ['bracer_metal', { plate: '#d9dee6' }], ['greaves', { plate: '#d9dee6' }], 'shoe', 'tilak3'], { hair: '#fbf8f2', cloth: '#fffdf6', trim: '#b9c2d0', extra: '#dfe5ee', plate: '#d9dee6', leath: '#8a8f9c' }),
  drona: man(1.16, { w: 1.06, m: 1.0 }, '#a8663c', 6, 5, 4, ['dhoti_long', ['kavach', { plate: '#8a5a34' }], 'thread', 'beads', 'quiver', 'bracer', 'tilak3', 'sandal'], { hair: '#ddd6c8', cloth: '#fff1d2', trim: '#a8321f', extra: '#e8d8b0', plate: '#8a5a34', leath: '#5c3018' }),
  shalya: man(1.38, { w: 1.3, m: 1.32, b: 0.5 }, '#9c6238', 9, 2, 5, ['dhoti_zari', ['kavach', { plate: '#c98a3a' }], ['cloak', { cloth: '#14523a', trim: '#ffc23a' }], 'jewels', 'raj', ['bracer_metal', { plate: '#c98a3a' }], ['greaves', { plate: '#c98a3a' }], 'shoe', 'tilak1'], { hair: '#3a3430', cloth: '#1f6a4a', trim: '#ffc23a', extra: '#ffc23a', plate: '#c98a3a', leath: '#123828' }),
  yuyutsu: man(1.17, { w: 1.08, m: 1.08 }, '#a8663c', 1, 7, 1, ['dhoti_zari', ['kavach', { plate: '#8a93a0' }], ['shawl', { cloth: '#4a6fa8', trim: '#e6e0d0' }], 'bracer_metal', 'greaves', 'shoe', 'tilak2'], { cloth: '#e6e0d0', trim: '#4a6fa8', extra: '#4a6fa8', plate: '#8a93a0' }),
  satyaki: man(1.21, { w: 1.14, m: 1.16 }, '#8a5a3c', 10, 7, 1, ['dhoti_zari', ['kavach', { plate: '#e6e9ee' }], ['cloak', { cloth: '#1f5fc4', trim: '#ffc23a' }], 'jewels', ['mukut', {}], 'bracer_metal', 'greaves', 'shoe', 'tilak1'], { cloth: '#fff6e2', trim: '#ffc23a', extra: '#2f7ad8', plate: '#e6e9ee', leath: '#2f5a9a' }),
  kritavarma: man(1.22, { w: 1.16, m: 1.16, b: 0.2 }, '#9c6238', 9, 2, 3, ['dhoti_zari', ['kavach', { plate: '#6f7684' }], ['cloak', { cloth: '#8a1a14', trim: '#d9dee6' }], 'jewels', 'raj', 'bracer_metal', 'greaves', 'shoe', 'tilak3'], { hair: '#1a1210', cloth: '#6a1410', trim: '#d9dee6', extra: '#b8402a', plate: '#6f7684', leath: '#2a1016' }),
  dhrishta: man(1.24, { w: 1.16, m: 1.18 }, '#a8663c', 10, 2, 5, ['dhoti_zari', ['kavach', { plate: '#f0ad2c' }], ['cloak', { cloth: '#e8741c', trim: '#ffd467' }], 'jewels', ['mukut', {}], 'quiver', 'bracer_metal', 'greaves', 'shoe', 'tilak1'], { hair: '#2a1410', cloth: '#f0902a', trim: '#ffd467', extra: '#e8541c', plate: '#f0ad2c', leath: '#7a2a10' }),
  // Chapter 2: the kings of the elephants, the fast sword, the giant, and ten brothers
  kalinga: man(1.34, { w: 1.3, m: 1.3, b: 0.9 }, '#5f3a28', 2, 3, 5, ['dhoti_zari', ['kavach', { plate: '#e0a032' }], ['cloak', { cloth: '#6a1f7a', trim: '#ffc23a' }], 'jewels', 'raj', ['bracer_metal', { plate: '#e0a032' }], 'greaves', 'shoe', 'tilak1'], { hair: '#120c0a', cloth: '#7a2a8a', trim: '#ffc23a', extra: '#ffc23a', plate: '#e0a032', leath: '#33103a' }),
  bhagadatta: man(1.33, { w: 1.24, m: 1.2, b: 0.4 }, '#c49a6a', 6, 5, 4, ['dhoti_zari', ['kavach', { plate: '#b98a3a' }], ['cloak', { cloth: '#1f5a5a', trim: '#f7f1e2' }], 'jewels', 'raj', ['bracer_metal', { plate: '#b98a3a' }], 'greaves', 'shoe', 'tilak3'], { hair: '#f4efe6', cloth: '#f3e6c8', trim: '#1f7a7a', extra: '#1f7a7a', plate: '#b98a3a', leath: '#123a3a' }),
  bhurishrava: man(1.26, { w: 1.14, m: 1.16 }, '#a8704a', 9, 7, 3, ['dhoti_zari', ['kavach', { plate: '#3f4656' }], ['cloak', { cloth: '#d8a01c', trim: '#5a0f1a' }], 'jewels', ['mukut', {}], ['bracer_metal', { plate: '#3f4656' }], 'greaves', 'shoe', 'tilak2'], { hair: '#1a1210', cloth: '#f0c23a', trim: '#5a0f1a', extra: '#a3161c', plate: '#3f4656', leath: '#2a1016' }),
  ghatotkach: man(1.5, { w: 1.42, m: 1.6, b: 0.5, h: 1.06 }, '#8a6248', 9, 0, 5, ['dhoti_short', ['cords', { extra: '#ffc23a' }], 'beads', ['bracer_metal', { plate: '#e0a032' }], 'jewels', 'tilak1'], { hair: '#a8461c', cloth: '#8a1a14', trim: '#ffc23a', extra: '#ffc23a', plate: '#e0a032', leath: '#4a1f14' }),
  jaya: man(1.2, { w: 1.1, m: 1.12 }, '#96603e', 10, 7, 1, ['dhoti_zari', 'kavach', ['cloak', { cloth: '#2f7ad8', trim: '#ffc23a' }], 'bracer_metal', 'greaves', 'shoe', 'tilak1'], { cloth: '#fff6e2', trim: '#2f7ad8', extra: '#ffc23a', plate: '#c9d2dc' }),
  chitra: man(1.04, { w: 0.96, m: 0.94 }, '#a06a46', 3, 10, 0, ['dhoti_zari', 'kavach', ['band', { extra: '#ffc23a' }], 'bracer_metal', 'greaves', 'sandal'], { cloth: '#fff6e2', trim: '#2f7ad8', extra: '#2f7ad8', plate: '#c9d2dc' }),
  bhai0: man(1.16, { w: 1.06, m: 1.08 }, '#96603e', 1, 2, 2, ['dhoti_zari', 'kavach', 'bracer_metal', 'greaves', 'shoe'], { cloth: '#dbe8fa', trim: '#2f7ad8', extra: '#2f7ad8', plate: '#c9d2dc' }),
  bhai1: man(1.12, { w: 1.02, m: 1.02 }, '#8a5a3c', 10, 7, 0, ['dhoti_zari', 'kavach', ['cloak', { cloth: '#1f5fc4', trim: '#ffc23a' }], 'bracer_metal', 'greaves', 'sandal'], { cloth: '#fff6e2', trim: '#ffc23a', extra: '#ffc23a', plate: '#d9c08a' }),
  bhai2: man(1.2, { w: 1.12, m: 1.16, b: 0.5 }, '#7d4a30', 2, 3, 3, ['dhoti_short', 'kavach', ['turban', { cloth: '#1f5fc4' }], 'bracer_metal', 'greaves', 'sandal'], { cloth: '#2f7ad8', trim: '#ffc23a', extra: '#ffc23a', plate: '#c9d2dc' }),
  shweta: man(1.16, { w: 1.08, m: 1.1 }, '#c08a5e', 10, 7, 1, ['dhoti_zari', 'kavach', ['cloak', { cloth: '#fbf8f0', trim: '#2f8a5c' }], 'jewels', 'bracer_metal', 'greaves', 'shoe'], { cloth: '#fffdf6', trim: '#2f8a5c', extra: '#2f8a5c', plate: '#e6e9ee' }),
  // Chapter 3: the ones who copy, the snake prince, the teacher of Bhishma's war, the king's son, and men of the last five days
  alambusha: man(1.36, { w: 1.24, m: 1.34, b: 0.3 }, '#55665a', 9, 5, 5, ['dhoti_torn', 'leather', ['cords', { extra: '#c8d05a' }], 'beads', 'bracer', 'tilak3'], { hair: '#cfd0c0', cloth: '#2a3326', trim: '#8a1a14', extra: '#c8d05a', plate: '#5a6a4a', leath: '#2a2018' }),
  iravan: man(1.14, { w: 1.02, m: 1.06 }, '#8f6a4c', 10, 7, 0, ['dhoti_zari', ['kavach', { plate: '#2f9a86' }], ['cloak', { cloth: '#1f7a6a', trim: '#ffd467' }], 'jewels', ['band', { extra: '#ffd467' }], ['bracer_metal', { plate: '#2f9a86' }], 'greaves', 'sandal', 'tilak2'], { hair: '#16110f', cloth: '#e8fff2', trim: '#2f9a86', extra: '#ffd467', plate: '#2f9a86', leath: '#14483e' }),
  shikhandi: man(1.16, { w: 1.02, m: 1.02 }, '#a8704a', 3, 10, 0, ['dhoti_zari', ['kavach', { plate: '#e8c46a' }], ['cloak', { cloth: '#d8364a', trim: '#ffd467' }], 'jewels', ['mukut', {}], 'quiver', 'bracer_metal', 'greaves', 'shoe', 'tilak1'], { hair: '#1f130c', cloth: '#fff0d8', trim: '#d8364a', extra: '#ffd467', plate: '#e8c46a', leath: '#7a1a26' }),
  shankh: man(1.13, { w: 1.03, m: 1.04 }, '#b9804f', 10, 7, 1, ['dhoti_zari', 'kavach', ['cloak', { cloth: '#c4261a', trim: '#f0ad2c' }], 'jewels', 'bracer_metal', 'greaves', 'shoe', 'tilak1'], { cloth: '#fff1d2', trim: '#c4261a', extra: '#f0ad2c', plate: '#e6b04a' }),
  dushasan: man(1.31, { w: 1.28, m: 1.28, b: 0.4 }, '#8a4f2c', 2, 3, 3, ['dhoti_zari', ['kavach', { plate: '#8a8f9c' }], ['cloak', { cloth: '#3a1a4a', trim: '#f0ad2c' }], 'jewels', 'raj', 'bracer_metal', 'greaves', 'shoe', 'tilak1'], { hair: '#120c0a', cloth: '#4a1f5a', trim: '#f0ad2c', extra: '#b8402a', plate: '#8a8f9c', leath: '#1f1026' }),
  kripa: man(1.15, { w: 1.05, m: 1.0 }, '#b07a4e', 6, 5, 4, ['dhoti_long', ['kavach', { plate: '#a8763a' }], 'thread', ['shawl', { cloth: '#7a2a1c', trim: '#f0ad2c' }], 'quiver', 'bracer', 'tilak3', 'sandal'], { hair: '#8a8078', cloth: '#f3e6c8', trim: '#7a2a1c', extra: '#c9a86a', plate: '#a8763a', leath: '#4a2618' }),
  kavachi10: man(1.17, { w: 1.12, m: 1.14, b: 0.3 }, '#8a5230', 2, 0, 3, ['dhoti', 'kavach', 'helm', 'bracer_metal', 'greaves', 'shoe'], { cloth: '#fff6e2', trim: '#2a62c4', extra: '#2a62c4', plate: '#d9a83a', leath: '#2f4a8a' }),
  ashva10: man(1.15, { w: 1.06, m: 1.06 }, '#96603e', 1, 2, 2, ['dhoti_short', 'kavach', ['cloak', { cloth: '#a3161c', trim: '#c07a2e' }], 'helm', 'bracer_metal', 'greaves', 'shoe'], { cloth: '#2b1c22', trim: '#c07a2e', extra: '#d8301c', plate: '#6b6f7c', leath: '#2a1016' }),
  draupadi: woman(1.12, { w: 1.02, m: 1.02 }, '#83503a', 4, 10, '#a8121f', '#ffc23a', '#5a0f1a', '#ffc23a', ['pallu', 'jewels_f', 'bindi'], { hair: '#0f0a09' }),
  senani: man(1.24, { w: 1.16, m: 1.16 }, '#8a5230', 9, 0, 3, ['dhoti', 'kavach', ['cloak', { cloth: '#c4261a', trim: '#f0ad2c' }], 'helm', 'jewels', 'bracer_metal', 'greaves', 'shoe'], { cloth: '#5a0f1a', trim: '#f0ad2c', extra: '#f0ad2c', plate: '#6b6f7c', leath: '#2a1016' }),
  senanib: man(1.42, { w: 1.28, m: 1.34, b: 0.7 }, '#6f3f26', 2, 2, 5, ['dhoti_short', 'leather', ['cloak', { cloth: '#8a1a1f', trim: '#c07a2e' }], 'raj', 'jewels', 'bracer_metal', 'greaves', 'shoe', 'tilak1'], { cloth: '#2b1c22', trim: '#f0ad2c', extra: '#c4261a', plate: '#c07a2e', leath: '#5a1a16' }),
};
/** The model a name stands for; anyone unknown is drawn as a bandit. */
export const castOf = (k: string) => CAST[k] ?? CAST.bandit;

const light = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** The same body with few triangles, for someone far away: points that lie close together, look the same way and have the same colour become one. */
export function coarse(g: THREE.BufferGeometry, cell = 0.05): THREE.BufferGeometry {
  const old = light.get(g); if (old) return old; const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, ix = g.index!, first = new Map<string, number>(), to = new Uint32Array(p.count); for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) / cell)},${Math.round(p.getY(i) / cell)},${Math.round(p.getZ(i) / cell)},${n.getX(i) > 0 ? 1 : 0}${n.getZ(i) > 0 ? 1 : 0},${c ? `${Math.round(c.getX(i) * 4)}${Math.round(c.getY(i) * 4)}${Math.round(c.getZ(i) * 4)}` : ''}`; const q = first.get(k); if (q === undefined) first.set(k, i); to[i] = q ?? i; }
  const I: number[] = [], had = new Set<string>(); for (let i = 0; i < ix.count; i += 3) { const a = to[ix.getX(i)], b = to[ix.getX(i + 1)], d = to[ix.getX(i + 2)]; if (a === b || b === d || a === d) continue; const k = [a, b, d].sort((x, y) => x - y).join(); if (had.has(k)) continue; had.add(k); I.push(a, b, d); } const out = new THREE.BufferGeometry(); for (const k in g.attributes) out.setAttribute(k, g.attributes[k]); out.setIndex(I); light.set(g, out); return out;
}

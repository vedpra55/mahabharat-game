/** What the hero looks like and owns. Pure data: the same object is saved, tested and drawn. */
export const SLOTS = ['head', 'upper', 'armour', 'dhoti', 'arms', 'feet'] as const; export type Slot = (typeof SLOTS)[number];
export type Piece = 'torn' | 'dhoti' | 'upper' | 'leather' | 'band' | 'turban' | 'wraps' | 'bracers' | 'sandals' | 'cloak';
/** Where each piece goes, whether it can be dyed, and its first colour. */
export const PIECES: Record<Piece, { slot: Slot; dye: boolean; col: number }> = { torn: { slot: 'dhoti', dye: true, col: 1 }, dhoti: { slot: 'dhoti', dye: true, col: 0 }, upper: { slot: 'upper', dye: true, col: 2 }, leather: { slot: 'armour', dye: false, col: 0 }, band: { slot: 'head', dye: true, col: 3 }, turban: { slot: 'head', dye: true, col: 2 }, wraps: { slot: 'arms', dye: true, col: 1 }, bracers: { slot: 'arms', dye: false, col: 0 }, sandals: { slot: 'feet', dye: false, col: 0 }, /** a raider's cloak: guards must come close to know you */ cloak: { slot: 'upper', dye: false, col: 0 } };
export const DYES = ['#f3e6c8', '#b9a37e', '#e8761e', '#b3261c', '#e5aa2b', '#3f7a3a', '#1f6f86', '#2c4488', '#6a2f7a', '#3a2c28'];
export const SKINS = ['#d3a583', '#bd8a66', '#a5714e', '#86583b', '#67422c', '#4b3022'], HAIRS = ['#1a100c', '#38200f', '#6a4526', '#8c8378'];
export const COUNT = { face: 3, skin: SKINS.length, hair: 5, hairc: HAIRS.length, beard: 4, tilak: 4 }; export type Trait = keyof typeof COUNT;
export interface Look { face: number; skin: number; hair: number; hairc: number; beard: number; tilak: number; own: Piece[]; wear: Record<Slot, Piece | ''>; dye: Partial<Record<Piece, number>> }
export const fresh = (): Look => ({ face: 0, skin: 2, hair: 4, hairc: 0, beard: 0, tilak: 0, own: ['torn'], wear: { head: '', upper: '', armour: '', dhoti: 'torn', arms: '', feet: '' }, dye: {} });
/** Adds a piece. Puts it on when asked. Returns false if it was owned already. */
export function gain(l: Look, p: Piece, on = false) { const isNew = !l.own.includes(p); if (isNew) l.own.push(p); if (on) l.wear[PIECES[p].slot] = p; return isNew; }
export const dyeOf = (l: Look, p: Piece) => l.dye[p] ?? PIECES[p].col;
/** Puts on a piece, or takes it off. The dhoti can only be swapped. */
export function toggle(l: Look, p: Piece) { if (!l.own.includes(p)) return false; const s = PIECES[p].slot; if (l.wear[s] === p) { if (s === 'dhoti') return false; l.wear[s] = ''; } else l.wear[s] = p; return true; }
/** Reads a look from a save, ignoring anything broken. */
export function readLook(d: any): Look { const l = fresh(), o = d && typeof d === 'object' ? d : {}; for (const k of Object.keys(COUNT) as Trait[]) if (Number.isInteger(o[k]) && o[k] >= 0 && o[k] < COUNT[k]) l[k] = o[k]; if (Array.isArray(o.own)) for (const p of o.own) if (p in PIECES) gain(l, p); for (const s of SLOTS) { const p = o.wear?.[s]; if (p in PIECES && l.own.includes(p) && PIECES[p as Piece].slot === s) l.wear[s] = p; else if (p === '' && s !== 'dhoti') l.wear[s] = ''; } for (const p of l.own) { const c = o.dye?.[p]; if (Number.isInteger(c) && c >= 0 && c < DYES.length) l.dye[p] = c; } return l; }

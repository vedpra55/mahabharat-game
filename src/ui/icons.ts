/** Small pictures for the touch buttons, drawn in one colour on a 48 by 48 field. The same picture stands in the help texts, so a word and its button always match. */
const S = (d: string) => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`, P = (d: string, x = '') => `<path d="${d}" ${x}/>`, L = (d: string, w = 3.6) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const chev = (y: number, up: boolean) => (up ? `M12 ${y + 9}L24 ${y}L36 ${y + 9}` : `M12 ${y}L24 ${y + 9}L36 ${y}`);
export const ICON = {
  sword: S(P('M41 5L38.6 15.5 20 34 14 28 32.5 9.4z') + P('M9.5 25.5l13 13-3 3-13-13z') + P('M11.5 33.5l3 3L9 42a2.6 2.6 0 0 1-3.8 0 2.6 2.6 0 0 1 0-3.8z')),
  mace: S(P('M31 4.5a12.5 12.5 0 1 1-6.5 23L10.5 41.5a3 3 0 0 1-4.2-4.2L20.3 23.3A12.5 12.5 0 0 1 31 4.5z') + L('M24.5 11.5q7 1 12 12', 2)),
  spear: S(P('M43 5l-4 13.5-4.5-1-1.5 1.5-4-4 1.5-1.5-1-4.5z') + L('M30 18L7 41', 4)),
  bow: S(L('M14 5Q37 11 35 24T14 43') + L('M14 5L14 43', 1.7) + L('M6 24H38', 2.7) + P('M45 24l-9-5v10z')),
  hurl: S(P('M30 6l9 3 3 9-6 7-9-1-4-8z') + L('M7 41Q8 22 19 18M7 41L4 31M7 41L15 34', 4)),
  stick: S(L('M40 8L8 40', 6.5)),
  axe: S(L('M31 9L10 42', 4.4) + P('M24 6q-9 1-13 8 1 9 7 13l6-6 8-13z') + P('M33.5 8l7 5q-1 9-8 12l-5-5z')),
  twin: S(P('M42 5l-2 9L15 39l-5-5L35 7z') + P('M6 5l2 9 9 9 5-5L13 7z') + P('M29 26l-5 5 9 9 5-5z') + P('M7 31l11 11-2.5 2.5-11-11zM41 31L30 42l2.5 2.5 11-11z')),
  roof: S(P('M4 26C6 12 14 6 24 6s18 6 20 20z') + P('M24 29l9 11h-6v5h-6v-5h-6z') + '<path d="M14 24c1-8 4-13 10-15M34 24c-1-8-4-13-10-15" stroke="#2a0a07" stroke-width="2.6" fill="none" opacity=".5"/>'),
  flame: S(P('M25 4c3 8 11 12 11 23 0 8-5 15-12 15s-12-6-12-14c0-6 4-9 6-14 2 3 3 5 3 8 4-5 6-10 4-18z') + '<path d="M24 38c-4 0-6-3-6-6 0-4 4-6 6-10 2 4 6 6 6 10 0 3-2 6-6 6z" fill="#2a0a07" opacity=".4"/>'),
  shield: S(P('M24 4l16 6v12c0 11-7 18-16 22C15 40 8 33 8 22V10z') + '<path d="M24 11v26M14 20h20" stroke="#2a0a07" stroke-width="3" opacity=".55"/>'),
  roll: S(L('M12 34A15 15 0 1 1 27 39', 4.2) + P('M20 28l-9 15-5-13z') + `<circle cx="26" cy="24" r="5"/>`),
  jump: S(L(chev(7, true), 5) + L(chev(18, true), 5) + L('M14 40H34', 4.5)),
  slide: S(`<circle cx="13" cy="15" r="5"/>` + L('M16 24L26 31 41 33', 6) + L('M17 23L28 20', 4) + L('M8 41H42', 3)),
  kick: S(`<circle cx="17" cy="8" r="5"/>` + L('M17 16L19 29', 6.5) + L('M19 28L33 22 42 25', 5.5) + L('M19 29L14 43', 5.5) + L('M17 18L8 25', 4)),
  eye: S(L('M24 4V13M24 35V44M4 24H13M35 24H44', 4) + L('M24 11A13 13 0 1 1 23.9 11', 3.4) + `<circle cx="24" cy="24" r="4.5"/>`),
  use: S(P('M16 24V11a2.8 2.8 0 0 1 5.6 0V7.5a2.8 2.8 0 0 1 5.6 0V11a2.8 2.8 0 0 1 5.6 0v4a2.6 2.6 0 0 1 5.2 0V30c0 8-5 14-13 14-7 0-10-4-16-15-1.6-3.2 2-5.6 4.6-3z')),
  flag: S(L('M12 5V44', 4) + P('M14 7q8-5 14 0t14 0v19q-8 5-14 0t-14 0z')),
  run: S(`<circle cx="30" cy="8" r="5"/>` + L('M27 16L20 28 29 34 26 44', 5.5) + L('M20 28L16 36 6 36', 5) + L('M14 22L24 15 32 22 40 20', 4)),
  fast: S(L(chev(8, true), 5) + L(chev(19, true), 5) + L(chev(30, true), 5)),
  brake: S(L(chev(12, false), 5) + L(chev(24, false), 5) + L('M12 41H36', 4.5)),
  grip: S(P('M10 21q0-4 4-4h21q5 0 5 5v9q0 11-11 11H22q-12 0-12-12z') + '<path d="M17.5 18v11M24.5 18v11M31.5 18v11" stroke="#2a0a07" stroke-width="2.4" opacity=".6"/>' + L('M4 11H44', 5)),
  hook: S(L('M16 44V14', 5) + L('M16 22Q34 24 35 9', 5) + P('M16 3l5 11H11z')),
  fist: S(P('M8 18q0-5 5-5h20q8 0 8 8v8q0 10-10 10H20q-12 0-12-12z') + '<path d="M16 14v11M23 14v11M30 14v11M14 27h15" stroke="#2a0a07" stroke-width="2.4" opacity=".6"/>'),
  lift: S(`<circle cx="24" cy="25" r="5"/>` + L('M24 32V38M16 45L24 37 32 45', 5) + L('M10 13L15 28 24 32 33 28 38 13', 4) + L('M7 9H41', 6)),
  slam: S(L('M24 4V25', 6) + P('M12 21h24L24 35z') + L('M7 42H41M9 33L5 28M39 33L43 28', 4)),
  no: S(L('M12 12L36 36M36 12L12 36', 6)),
  pot: S(P('M17 5h14v5l-3 3v4q12 4 12 14 0 13-16 13T8 31q0-10 12-14v-4l-3-3z') + '<path d="M24 23v14M17 30h14" stroke="#2a0a07" stroke-width="4"/>'),
  cloth: S(P('M17 6q7 6 14 0l12 7-5 10-5-2v21H15V21l-5 2-5-10z')),
  pause: S(P('M13 8h8v32h-8zM27 8h8v32h-8z')),
  look: S(L('M24 14A10 10 0 1 1 23.9 14', 3) + P('M24 3l5 7H19zM24 45l5-7H19zM3 24l7-5v10zM45 24l-7-5v10z')),
  stickU: S(L('M24 6A18 18 0 1 1 23.9 6', 2.6) + `<circle cx="24" cy="24" r="8"/>` + P('M24 8.5l4 5h-8z')),
  stickX: S(L('M24 6A18 18 0 1 1 23.9 6', 2.6) + `<circle cx="24" cy="24" r="8"/>` + P('M8.5 24l5-4v8zM39.5 24l-5-4v8z')),
  stickA: S(L('M24 6A18 18 0 1 1 23.9 6', 2.6) + `<circle cx="24" cy="24" r="8"/>` + P('M8.5 24l5-4v8zM39.5 24l-5-4v8zM24 8.5l4 5h-8zM24 39.5l4-5h-8z')),
  menu: S(L('M9 13H39M9 24H39M9 35H39', 5)),
} as const;
export type Icon = keyof typeof ICON;
/** Sword, mace, spear, bow, stick, axe, two swords: in the order of the rules. */ export const ARM: Icon[] = ['sword', 'mace', 'spear', 'bow', 'stick', 'axe', 'twin'];
/** The picture for a key name in a text. */
const CAP: Record<string, Icon> = { 'Left click': 'sword', 'Right click': 'shield', Space: 'roll', E: 'use', R: 'kick', Tab: 'eye', T: 'flag', F: 'twin', Q: 'pot', C: 'cloth', S: 'brake', W: 'fast', Shift: 'run', A: 'stickX', D: 'stickX', 'A D': 'stickX', 'W A S D': 'stickA', Esc: 'pause', Mouse: 'look' };
export const cap = (k: string, as?: Icon) => `<kbd class="ic">${ICON[as ?? CAP[k] ?? 'use']}</kbd>`;

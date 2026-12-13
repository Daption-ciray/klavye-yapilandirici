// What is printed on each key of the Keychron Q65 Max (US layout), and
// which colour group of a keycap set the key belongs to:
//   alpha  – letters, numbers and punctuation
//   mod    – modifiers, macros, navigation and arrows
//   accent – the one or two highlight keys
//
// Rows run from the back of the keyboard to the front, keys left to right.

const alpha = (legend) => ({ legend, role: 'alpha' });
const mod = (legend) => ({ legend, role: 'mod' });
const accent = (legend) => ({ legend, role: 'accent' });
const alphas = (characters) => [...characters].map(alpha);

const SPACEBAR = alpha('');

export const Q65_MAX_LEGEND_ROWS = [
  [accent('Esc'), ...alphas('1234567890-='), mod('Backspace'), mod('Del')],
  [mod('M1'), mod('Tab'), ...alphas('QWERTYUIOP[]\\'), mod('PgUp')],
  [mod('M2'), mod('Caps'), ...alphas("ASDFGHJKL;'"), accent('Enter'), mod('PgDn')],
  [mod('M3'), mod('Shift'), ...alphas('ZXCVBNM,./'), mod('Shift'), mod('↑'), mod('Home')],
  [mod('M4'), mod('Ctrl'), mod('Opt'), mod('Cmd'), SPACEBAR, mod('Cmd'), mod('Fn'), mod('Ctrl'), mod('←'), mod('↓'), mod('→')],
];

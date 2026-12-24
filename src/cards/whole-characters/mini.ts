import { CURSOR } from '../mini-parts';

const adult = (x: number) =>
  `M${x + 0.4} 5a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0-6.4 0ZM${x} 12.8a3.6 3.6 0 0 1 7.2 0V20.6a1.4 1.4 0 0 1-1.4 1.4H${x + 1.4}a1.4 1.4 0 0 1-1.4-1.4Z`;
const child = (x: number) =>
  `M${x + 0.2} 11a2.3 2.3 0 1 0 4.6 0a2.3 2.3 0 1 0-4.6 0ZM${x} 16.8a2.5 2.5 0 0 1 5 0V20.8a1.2 1.2 0 0 1-1.2 1.2H${x + 1.2}a1.2 1.2 0 0 1-1.2-1.2Z`;

/** Two adults and two children: four drawn parts, one character. */
const FAMILY = `<svg viewBox="0 0 28 23"><path d="${adult(0.3)}${child(8.7)}${child(14.9)}${adult(20.5)}"/></svg>`;

const icon = (path: string) => `<svg class="ln" viewBox="0 0 24 24"><path d="${path}"/></svg>`;
const SMILE = icon('M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0M9 9.6v.2M15 9.6v.2M8.2 14.2a4.6 4.6 0 0 0 7.6 0');
const HEART = icon('M12 19.6C6.4 15.8 3.6 12.8 3.6 9.3a4.3 4.3 0 0 1 8.4-1.3a4.3 4.3 0 0 1 8.4 1.3c0 3.5-2.8 6.5-8.4 10.3Z');
const FLAG = icon('M6 20.5V4.2c4.4-2 7.6 2 12.4 0v9c-4.8 2-8-2-12.4 0');
const SUN = icon('M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 3.4v1.8M12 18.8v1.8M3.4 12h1.8M18.8 12h1.8M5.9 5.9l1.3 1.3M16.8 16.8l1.3 1.3M5.9 18.1l1.3-1.3M16.8 7.2l1.3-1.3');
const ERASE = icon('M8.6 5.5h11.4v13H8.6L3.4 12Z M11.8 9.4l5.2 5.2M17 9.4l-5.2 5.2');

const letters = '<u class="ch"><b></b><b></b></u>'.repeat(5);
const slots = '<b></b>'.repeat(8);

export const mini = `<div class="sur fld">${letters}</div><i class="slots">${slots}</i><div class="sur keys"><u></u><b class="k">${SMILE}</b><b class="k">${HEART}</b><b class="k">${FLAG}</b><b class="k">${SUN}</b></div><i class="fld"><u class="ch fam">${FAMILY}<b></b></u><i class="caret"></i></i><i class="slots"><b class="on"></b></i><i class="keys"><b class="k k1">${FAMILY}</b><b class="k k6">${ERASE}</b><i class="lit"><u><b class="k">${FAMILY}</b><b class="k">${ERASE}</b></u></i></i>${CURSOR}`;

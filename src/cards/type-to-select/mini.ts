import { icon } from '../mini-parts';

/** How long each name in the list is. */
const NAMES = [6.2, 4.6, 5.6, 7.4, 4.6, 5.6, 6.2, 7.4, 5.6, 6.2, 4.6, 5.4, 6.2, 4.6];

/** What the list shows at rest and after each key: its first name, the one it marks, and how much of that has been typed. */
const PAGES = ([[0, 0, 0], [6, 2, 0.9], [8, 2, 1.55], [9, 2, 2.2]] as const)
  .map(([first, marked, typed], page) => {
    const rows = NAMES.slice(first, first + 5).map((length, i) => {
      const found = i === marked && typed > 0;
      return `<b class="nm${found && page === 3 ? ' on' : ''}" style="top:${(0.99 + i * 1.9).toFixed(2)}em;width:${length}em">${found ? `<u style="width:${typed}em"></u>` : ''}</b>`;
    });
    return `<i class="pg" style="top:${page * 10}em"><i class="hl" style="top:${0.35 + marked * 1.9}em"></i>${rows.join('')}</i>`;
  })
  .join('');

const key = (n: number, letter: string) => `<b class="sur k k${n}">${icon(letter)}<u>${icon(letter)}</u></b>`;

export const mini =
  `<div class="sur fld"><i class="ph"></i>${icon('M6 15l6-6 6 6', 'chev')}</div><div class="sur pop"><i class="strip">${PAGES}</i></div>${key(1, 'M8 8v13M8 12.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0')}${key(2, 'M7.5 12.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0')}${key(3, 'M9.5 8v9M9.5 12.5a4.5 4.5 0 0 1 6-4.2')}`;

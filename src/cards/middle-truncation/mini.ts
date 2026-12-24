import { CURSOR } from '../mini-parts';

/** What tells the names apart: a version, as one, two or three blocks, and a word after it. */
const ROWS = [
  ['r1', 1, 2.9],
  ['r2', 2, 2],
  ['r3', 3, 1.2],
] as const;

const FILE = '<svg class="fi" viewBox="0 0 16 16"><path d="M9 2.25H4.25v11.5h7.5V5ZM9 2.25V5h2.75"/></svg>';
const TICK = '<b class="ok"><svg viewBox="0 0 16 16"><path d="M4 8.4 6.9 11.2 12 5.4"/></svg></b>';

const row = (cls: string) => `<i class="row ${cls}">${FILE}<b class="hd"></b></i>`;
const rows = ROWS.map(([cls]) => row(cls)).join('');
const cuts = ROWS.map(([cls]) => `<i class="at ${cls}"><b class="hd"></b><u class="dots"><b></b><b></b><b></b></u></i>`).join('');
const ends = ROWS.map(
  ([cls, blocks, word]) =>
    `<i class="at ${cls}"><u class="end">${'<b class="ch"></b>'.repeat(blocks)}<b class="wd" style="width:${word}em"></b></u></i>`,
).join('');

export const mini = `<div class="sur pnl"><i class="tt"></i>${rows}${row('r2 lit')}<u class="cut"><u>${cuts}</u></u><u class="ends">${ends}</u><i class="at r2">${TICK}</i></div>${CURSOR}`;

import { CURSOR, icon } from '../mini-parts';

/** The rows: a lesson's word, its number as one or two digits, and its title. */
const ROWS = [
  ['n1', 1, 4],
  ['n2', 1, 3.2],
  ['n3', 1, 3.6],
  ['n4', 1, 2.8],
  ['n10', 2, 3],
  ['n11', 2, 3.4],
] as const;
const LESSONS = ROWS.map(
  ([cls, digits, title]) => `<i class="row ${cls}"><b class="tx"></b>${'<b class="d"></b>'.repeat(digits)}<b class="ti" style="width:${title}em"></b></i>`,
);
const FLAG = '<i class="flag"><b></b></i>';
/** Lessons 2 to 4 move as one, and so do 10 and 11 with their flags. */
const LIST = `${LESSONS[0]}<i class="low">${LESSONS.slice(1, 4).join('')}</i><i class="high">${LESSONS.slice(4).join('')}<i class="flags">${FLAG}${FLAG}</i></i>`;

const SORT = '<svg viewBox="0 0 16 16"><path d="M4.5 2.5v11M2 11l2.5 2.5L7 11M9.5 4h4.5M9.5 8h3.5M9.5 12h2"/></svg><i></i>';

export const mini =
  `<div class="sur pnl"><i class="hd"></i><b class="bt">${SORT}</b>${LIST}<b class="bt on">${SORT}</b><i class="ok">${icon('M5 12.5l4.5 4.5L19 7.5')}</i></div>${CURSOR}`;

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
  ([cls, digits, title]) =>
    `<i class="row ${cls}"><b class="tx"></b>${'<b class="d"></b>'.repeat(digits)}<b class="ti" style="width:${title}em"></b>${digits === 2 ? '<i class="flag"><b></b></i>' : ''}</i>`,
).join('');

export const mini =
  `<div class="sur pnl"><i class="hd"></i><i class="ok"></i><b class="bt"><svg viewBox="0 0 16 16"><path d="M4.5 2.5v11M2 11l2.5 2.5L7 11M9.5 4h4.5M9.5 8h3.5M9.5 12h2"/></svg><i></i></b>${LESSONS}</div><div class="cur"></div>`;

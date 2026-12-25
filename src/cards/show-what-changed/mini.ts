import { CURSOR, icon } from '../mini-parts';

const UP = 'M12 19V6M6.5 11.5 12 6l5.5 5.5';
const DOWN = 'M12 5v13M6.5 12.5 12 18l5.5-5.5';

/** The budget from the top, the total last. Each row: how long its name and its number are, in em, then the number it changes to and which way. */
const ROWS: readonly (readonly [name: number, n: number, to?: number, way?: string])[] = [
  [4.2, 2.1],
  [5.6, 1.7, 2.3, UP],
  [3.6, 1.7],
  [4.8, 2.3, 1.9, DOWN],
  [3.2, 2.5, 2.9, UP],
];

const rows = ROWS.map(([name, n, to, way], i) => {
  const number = `<b class="n${to ? ' old' : ''}" style="width:${n}em"></b>`;
  const mark = to && way ? `<b class="glow"></b>${icon(way, 'way')}<b class="n new"></b>` : '';
  return `<i class="row r${i + 1}"${to ? ` style="--to:${to}em"` : ''}><b class="nm" style="width:${name}em"></b>${number}${mark}</i>`;
}).join('');

export const mini = `<div class="sur pg"><i class="hd"></i><i class="bt"></i><i class="rows">${rows}</i></div>${CURSOR}`;

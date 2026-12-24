import { CURSOR } from '../mini-parts';

/** Each message: the length of its line, and what it is. The second one holds the door code. */
const ROWS: readonly (readonly [number, ('key' | 'new')?])[] = [
  [6.4],
  [3.6, 'key'],
  [7.6],
  [4.8],
  [8.6],
  [5.6],
  [7],
  [5.2, 'new'],
  [8.2, 'new'],
  [6.2, 'new'],
];

const CODE = '<b class="k k1"></b><b class="k k2"></b><b class="k k3"></b><b class="k k4"></b>';

const LIST = ROWS.map(
  ([length, kind = ''], index) =>
    `<i class="row ${kind}" style="top:${(0.6 + index * 2.9).toFixed(1)}em"><b class="av"></b><b class="nm"></b><b class="ln" style="width:${length}em"></b>${kind === 'key' ? CODE : ''}</i>`,
).join('');

export const mini =
  `<div class="sur chat"><i class="hd"></i><i class="dv dv1"></i><i class="dv dv2"></i><i class="lt"></i><i class="log"><i class="list">${LIST}</i><i class="bar"><i class="th"></i></i></i><i class="jump"><svg viewBox="0 0 16 16"><path d="M8 3v10M3.75 8.75 8 13l4.25-4.25"/></svg><b class="jl"></b><b class="n n1"></b><b class="n n2"></b><b class="n n3"></b></i></div>${CURSOR}`;

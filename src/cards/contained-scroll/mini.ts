import { CURSOR, icon } from '../mini-parts';

const line = (top: number, width: number, kind = '') => `<i class="${kind}" style="top:${top}em;width:${width}em"></i>`;

const rows = Array.from({ length: 8 }, (_, i) => `<i style="top:${0.95 + i * 1.7}em;width:${[3.4, 4, 2.8, 3.6, 3, 4.1, 3.3, 3.7][i]}em"></i>`).join('');

export const mini =
  `<div class="sur pg"><b class="bar"></b><b class="btn"></b><div class="tx">${[
    line(0, 3.6, 'h'),
    line(1.5, 12.4),
    line(2.8, 11.6),
    line(4.1, 7.4),
    line(6.3, 4.4, 'h'),
    line(7.8, 12),
    line(9.1, 12.6),
    line(10.4, 6.2),
  ].join('')}</div></div><div class="sur ls"><div class="rw">${rows}</div><b class="th"></b></div><b class="eg"></b><b class="whl">${icon('M8 2a5 5 0 0 1 5 5v10a5 5 0 0 1-10 0V7a5 5 0 0 1 5-5zM8 6.2v3.6', '', '0 0 16 24')}</b>${CURSOR}`;

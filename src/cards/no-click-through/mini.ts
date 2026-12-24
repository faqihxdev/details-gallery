import { CURSOR } from '../mini-parts';

const row = (n: number, width: number, lit = '') =>
  `<i class="row r${n}${lit}"><b class="av"></b><b class="tx" style="width:${width}em"></b><b class="st"></b></i>`;

export const mini = `<div class="sur list"><i class="hd"></i><i class="btn"></i><i class="btn on"></i>${row(1, 6)}${row(2, 4.6)}${row(3, 5.2)}${row(4, 6.6)}${row(3, 5.2, ' lit')}</div><u class="gone"><i class="was"></i><i class="ring"></i></u><div class="sur menu"><i class="m1"></i><i class="m2"></i><i class="m3"></i></div>${CURSOR}`;

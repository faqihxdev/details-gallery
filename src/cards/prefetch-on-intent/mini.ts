import { CURSOR } from '../mini-parts';

const ROWS = [3.4, 2.6, 3.8, 3, 2.4]
  .map((length, i) => `<i class="row r${i}">${i === 3 ? '<b class="hv"></b>' : ''}<b class="nm" style="width:${length}em"></b>${i === 3 ? '<b class="ld"><u></u></b>' : ''}</i>`)
  .join('');

const page = (cls: string, widths: number[]) =>
  `<div class="pg ${cls}"><i class="ttl"></i><i class="pic"></i>${widths.map((w, i) => `<i class="ln" style="top:${8.6 + i * 1.4}em;width:${w}em"></i>`).join('')}</div>`;

export const mini = `<div class="sur site"><i class="bar"></i><i class="tab"></i><div class="nav"><i class="on"></i>${ROWS}</div>${page('a', [7.2, 6.2, 6.8, 4])}${page('b', [6.6, 7.2, 5.4, 6.2])}</div>${CURSOR}`;

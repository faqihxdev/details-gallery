import { CURSOR } from '../mini-parts';

/** The board from the top, before the press. Each row: its class, and how long its name and its count are. */
const ROWS = [
  ['a', 3.6, 1.9],
  ['b', 2.7, 1.9],
  ['c', 4.1, 1.6],
  ['d', 3.1, 1.6],
  ['me', 2.4, 1.6],
] as const;

const rows = ROWS.map(
  ([cls, name, count]) =>
    `<i class="row ${cls}"><b class="face"></b><b class="name" style="width:${name}em"></b><b class="n" style="width:${count}em"></b></i>`,
).join('');

export const mini = `<div class="sur list"><i class="hd"></i><i class="bt b1"></i><i class="bt b2"></i><i class="bt on b1"></i><i class="bt on b2"></i><svg class="way" viewBox="0 0 12 90"><path d="M6 86V10"/><path class="tip" d="M2 13.5 6 9l4 4.5"/></svg>${rows}</div>${CURSOR}`;

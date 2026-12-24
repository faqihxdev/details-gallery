import { CURSOR } from '../mini-parts';

const row = (n: number, width: number) =>
  `<div class="rw r${n}"><i class="nm" style="width:${width}em"></i><i class="pl"></i><i class="pl on"></i></div>`;

export const mini = `<div class="sur ls">${row(1, 5.2)}${row(2, 4.2)}${row(3, 5.8)}${row(4, 4.6)}</div><div class="sur mn"><i class="hl"></i><i class="it"></i><i class="it"></i><i class="it"></i></div><div class="ok"><i></i></div>${CURSOR}`;

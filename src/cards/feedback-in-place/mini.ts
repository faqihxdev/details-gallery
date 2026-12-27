import { CURSOR, icon } from '../mini-parts';

const TICK = icon('M4.5 12.8 9.6 17.9 19.5 6.6');
const row = (cls: string) =>
  `<i class="sur row ${cls}"><b class="btn"><u class="said"><i class="tk">${TICK}</i></u></b></i>`;

export const mini = `${row('r1')}${row('r2')}${row('r3')}${row('r4')}<i class="rip"></i>${CURSOR}`;

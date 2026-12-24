import { icon } from '../mini-parts';

const BEFORE = [0.9, 1.72, 2.54, 4.35, 5.17, 5.99, 7.6, 8.42, 9.95, 10.77];
const AFTER = [1, 1.86, 2.72, 4.28, 5.14, 6, 7.56, 8.42, 9.28, 10.14];

const DIGITS = BEFORE.map(
  (a, i) => `<i class="d" style="--a:${a}em;--b:${AFTER[i]}em"></i>`,
).join('');

export const mini =
  `<i class="lab"></i><div class="sur fld"><div class="typed">${DIGITS}<i class="j j1"></i><i class="j j2"></i><i class="j j3"></i></div><i class="cover"></i><i class="ok">${icon('M6.5 12.5l3.6 3.6 7.4-8')}</i><i class="ringfx"></i></div>`;

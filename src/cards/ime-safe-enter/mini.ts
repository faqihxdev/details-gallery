import { blocks, icon } from '../mini-parts';

const ENTER = icon('M19 5.5V11a2.5 2.5 0 0 1-2.5 2.5H5.5M9.5 9.5l-4 4 4 4');

export const mini =
  `<div class="sur thr"><i class="in"></i><i class="in in2"></i><i class="out">${blocks('', 550, 80, [62, 62, 14])}</i></div><div class="sur fld"><i class="hl"></i><i class="k1">${blocks('', 390, 100, [78, 90, 16])}</i>${blocks('j1', 345, 115, [100, 110, 18])}<i class="u1"></i><i class="k2">${blocks('', 190, 100, [78, 90, 16])}</i><i class="u2"></i><i class="caret"></i></div><b class="snd">${icon('M12 19.5V4.5M5.5 11 12 4.5l6.5 6.5')}</b><b class="sur key">${ENTER}<u>${ENTER}</u></b>`;

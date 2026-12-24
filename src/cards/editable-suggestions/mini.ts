import { blocks, icon } from '../mini-parts';

const LETTER = [36, 60, 11] as const;
const DOWN = icon('M12 4.5v15M6 13.5l6 6 6-6');

export const mini =
  `<div class="sur fld">${icon('M10.5 17a6.5 6.5 0 1 1 0-13 6.5 6.5 0 0 1 0 13zM15.6 15.6 20 20', 'gl')}<i class="tx">${blocks('', 168, 56, LETTER)}</i><i class="cp">${blocks('', 616, 56, LETTER)}</i><i class="wm">${blocks('', 280, 56, LETTER)}</i><i class="caret"></i></div><div class="sur lst"><i class="r r1"></i><i class="r r2"></i><i class="r r3"></i><i class="r r4"></i><i class="r r1 on"></i><i class="r r2 on"></i></div><i class="ok">${icon('M5 12.5 10 17.5 19 7')}</i><b class="sur key">${DOWN}<u>${DOWN}</u></b>`;

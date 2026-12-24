import { CURSOR, icon } from '../mini-parts';

/** Nine password dots drawn as one path. */
const DOTS = icon(`M42.5 30${Array(9).fill('h0').join('m85 0')}`, 'tx', '0 0 765 60');

export const mini =
  `<i class="lab"></i><div class="sur fld">${DOTS}<i class="in"><i class="cover"></i></i><i class="bad"></i></div><svg class="ico room" viewBox="0 0 142 36"><rect x="1.2" y="1.2" width="139.6" height="33.6" rx="6"/></svg><i class="msg"><i class="r r1"><svg viewBox="0 0 16 16"><path d="M4.8 4.8l6.4 6.4M11.2 4.8l-6.4 6.4"/></svg><b></b></i><i class="r r2"><svg viewBox="0 0 16 16"><path d="M4.8 4.8l6.4 6.4M11.2 4.8l-6.4 6.4"/></svg><b></b></i></i><b class="btn"></b><i class="ring"></i><i class="dot"></i>${CURSOR}`;

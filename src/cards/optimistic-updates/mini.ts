import { CURSOR, icon } from '../mini-parts';

const HEART =
  'M12 20.4C6.6 16.6 3.6 13.6 3.6 9.9 3.6 7.4 5.5 5.6 7.9 5.6c1.6 0 3.1.8 4.1 2.2 1-1.4 2.5-2.2 4.1-2.2 2.4 0 4.3 1.8 4.3 4.3 0 3.7-3 6.7-8.4 10.5z';

export const mini =
  `<div class="sur post"><i class="av"></i><i class="l1"></i><i class="l2"></i><i class="img"></i><div class="heart"><svg viewBox="0 0 24 24"><path d="${HEART}" fill="none" stroke="#1d2733" stroke-width="1.9" stroke-linejoin="round"/></svg><i class="fill"><svg viewBox="0 0 24 24"><path d="${HEART}" fill="var(--card-c)" stroke="var(--card-c)" stroke-width="1.9" stroke-linejoin="round"/></svg></i></div><i class="n0"></i><i class="n1"></i><i class="ring"></i><i class="hide"></i><i class="ok">${icon('M6.5 12.5l3.6 3.6 7.4-8')}</i></div>${CURSOR}`;

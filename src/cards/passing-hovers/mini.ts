import { CURSOR, icon } from '../mini-parts';

const dots = Array.from({ length: 6 }, (_, i) => `<b class="d d${i + 1}"></b>`).join('');

/** The article, the preview of the link the pointer stops on, and the dots of its path across the link it only crosses. */
export const mini =
  `<div class="sur art"><i class="hd"></i><i class="l1"></i><i class="k1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i><i class="l5"></i><i class="k2"></i><i class="sv"><b></b>${icon('M5 12.5l4.5 4.5L19 7.5', 'tk')}</i></div>` +
  `<div class="sur pop"><i class="pt"></i><i class="p1"></i><i class="p2"></i></div><b class="st"></b>${dots}${CURSOR}`;

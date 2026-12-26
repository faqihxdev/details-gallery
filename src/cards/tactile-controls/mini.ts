import { CURSOR, icon } from '../mini-parts';

const HEART = 'M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z';
const BURST = 'M36 9V4M59.4 22.5l4.3-2.5M59.4 49.5l4.3 2.5M36 63v5M12.6 49.5l-4.3 2.5M12.6 22.5l-4.3-2.5';

const heart = `<b class="like">${icon(HEART)}<i class="on">${icon(HEART)}</i></b><i class="burst">${icon(BURST, '', '0 0 72 72')}</i>`;
const box = `<b class="box"><i class="on">${icon('M6.5 12.5l3.6 3.6 7.4-8')}</i></b>`;
const track = '<b class="track"><i class="on"></i><i class="thumb"></i></b>';
const button = `<b class="btn"><i></i><u class="ar">${icon('M4 12h15M13 6l6 6-6 6')}</u></b>`;

export const mini =
  `<div class="sur sc"><i class="t1"></i><i class="t2"></i>${heart}<i class="ln l1"></i>${box}<i class="ln l2"></i>${track}${button}</div>${CURSOR}`;

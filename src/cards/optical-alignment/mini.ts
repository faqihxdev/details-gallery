import { icon } from '../mini-parts';

const DISC = 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5Z';
const ARROW = 'M12 3.500v11M7.500 10.500 12 15l4.500-4.500M4.500 20h15';

const row = (cls: string, d: string) =>
  `<u class="row ${cls}"><i class="line"></i><i class="title"></i><i class="more"></i><i class="more last"></i><u class="slide">${icon(d, 'off')}${icon(d, 'on')}</u></u>`;

export const mini = `<div class="sur"></div>${row('one', ARROW)}<i class="rule"></i>${row('two', DISC)}`;

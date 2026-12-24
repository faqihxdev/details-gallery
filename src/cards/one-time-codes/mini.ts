import { CURSOR } from '../mini-parts';

const boxes = [0, 1, 2, 3, 4, 5].map((k) => `<u style="--k:${k}"></u>`).join('');
export const mini =
  `<div class="sur msg"><i class="a"></i><i class="code"></i></div><div class="boxes">${boxes}<i class="in"><i class="on">${boxes}</i></i>${'<b class="two"></b>'.repeat(3)}<i class="lit"></i></div><i class="ok"></i>${CURSOR}`;

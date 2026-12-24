import { CURSOR, blocks, icon } from '../mini-parts';

const line = (cls: string, width: number) => blocks(`tx ${cls}`, width, 90, [56, 60, 14]);

export const mini =
  `<i class="lab"></i><i class="lim"></i><div class="sur fld"><i class="over"><i class="mk"></i><i class="cut"></i></i><i class="txt"><i class="caret"></i><i class="pg">${line('t1', 1166)}${line('t2', 1076)}${line('t3', 356)}${line('t4', 776)}</i><i class="pg p2">${line('t1', 1166)}${line('t2', 1076)}${line('t3', 356)}</i></i><i class="end"><i class="caret"></i></i></div><i class="ring"></i><i class="count"><i class="dot"></i><i class="cnt"></i></i><i class="count lit"><i class="dot"></i><i class="cnt"></i><i class="ok">${icon('M7 12.5l3.2 3.2L17 8.8')}</i></i><b class="btn"></b>${CURSOR}`;

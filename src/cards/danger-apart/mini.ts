import { CURSOR, icon } from '../mini-parts';

const ARCHIVE = icon('M4 5h16v4.5H4zM5.5 9.5V19h13V9.5M10 13.5h4');
const CLOCK = icon('M12 4a8 8 0 1 1 0 16a8 8 0 0 1 0-16M12 7.8V12l3 2');
const BIN = icon('M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.9 12.5h9.2L17.5 7');

export const mini =
  `<div class="sur msg"><i class="face"></i><i class="ln who"></i><i class="ln sub"></i><i class="ln a"></i><i class="ln b"></i></div><div class="sur bar"><i class="t t1">${ARCHIVE}</i><i class="t t2">${CLOCK}</i><i class="rule"></i><i class="t t3">${BIN}</i></div><i class="aim"></i><i class="path"></i><i class="land"></i>${CURSOR}`;

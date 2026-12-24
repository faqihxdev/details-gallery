import { CURSOR, icon } from '../mini-parts';

const PIN = icon('M6 2.5h4M7 2.5v4L4.5 9.5h7L9 6.5v-4M8 9.5v4', '', '0 0 16 16');
const BIN = icon('M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5M6.9 7v3.8M9.1 7v3.8', '', '0 0 16 16');

export const mini =
  `<div class="sur lst"><i class="lit"></i><i class="lit l2"></i><i class="row r1"><b class="nm"></b><b class="sb"></b><u class="ac"><b class="pin">${PIN}</b><b class="bin">${BIN}</b></u></i><i class="row r2"><b class="nm"></b><b class="sb"></b><u class="ac"><b class="pin">${PIN}</b><b class="bin">${BIN}</b></u></i><i class="row r3"><b class="nm"></b><b class="sb"></b><u class="ac"><b class="pin">${PIN}</b><b class="bin">${BIN}<u>${BIN}</u></b></u></i><i class="row r4"><b class="nm"></b><b class="sb"></b><u class="ac"><b class="pin">${PIN}</b><b class="bin">${BIN}</b></u></i><i class="ring g1"></i><i class="ring g2"></i></div><b class="sur key">${icon('M3.5 12h14M13.5 7.5l4.5 4.5-4.5 4.5M20.5 6v12')}</b><i class="tip"></i>${CURSOR}`;

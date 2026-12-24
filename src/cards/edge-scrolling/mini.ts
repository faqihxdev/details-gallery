import { CURSOR, icon } from '../mini-parts';

/** Six dots drawn as one path. */
const HANDLE = icon('M9 6h0M15 6h0M9 12h0M15 12h0M9 18h0M15 18h0');

export const mini =
  `<div class="sur lst"><i class="hd"></i><div class="win"><div class="strip"><i class="row r1">${HANDLE}</i><div class="rest"><i class="row r2">${HANDLE}</i><i class="row r3">${HANDLE}</i><i class="row r4">${HANDLE}</i><i class="row r5">${HANDLE}</i><i class="row r6">${HANDLE}</i><i class="row r7">${HANDLE}</i><i class="row r8">${HANDLE}</i></div></div><b class="band"></b><b class="row held">${HANDLE}<u></u></b><i class="bar"></i></div></div>${CURSOR}`;

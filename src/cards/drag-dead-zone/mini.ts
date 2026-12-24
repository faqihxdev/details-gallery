import { CURSOR, icon } from '../mini-parts';

/** Six dots drawn as one path. */
const HANDLE = icon('M12 12h0M62 12h0M12 67h0M62 67h0M12 122h0M62 122h0', '', '0 0 74 134');

export const mini =
  `<i class="sur row r1">${HANDLE}</i><i class="sur row r3">${HANDLE}</i><div class="gap"></div><i class="sur row r2">${HANDLE}</i><div class="dz"></div>${CURSOR}`;

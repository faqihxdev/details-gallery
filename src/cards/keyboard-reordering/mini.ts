import { icon } from '../mini-parts';

/** Six dots drawn as one path. */
const HANDLE = icon('M9 6h0M15 6h0M9 12h0M15 12h0M9 18h0M15 18h0');
const SPACE = icon('M5 10v4h14v-4');
const UP = icon('M12 19V5M6.5 10.5 12 5l5.5 5.5');

export const mini =
  `<div class="sur lst"><i class="hd"></i><i class="row r1">${HANDLE}</i><i class="row r2">${HANDLE}</i><i class="row r3">${HANDLE}</i><i class="row r4">${HANDLE}<u class="lift"></u><b class="fr">${HANDLE}</b></i></div><b class="sur k sp">${SPACE}<u>${SPACE}</u></b><b class="sur k up">${UP}<u>${UP}</u></b><div class="sur say">${icon('M4 9.5h3.5L12 5.5v13l-4.5-4H4ZM15.5 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11', 'spk')}<i class="ln"></i></div>`;

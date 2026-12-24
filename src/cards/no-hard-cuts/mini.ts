import { CURSOR, icon } from '../mini-parts';

const PEAKS = 'M3 19 9.5 9l4 6 2.5-3.5L21 19Z';
const tile = (place: string) => `<i class="tl ${place}">${icon(PEAKS)}</i>`;

export const mini =
  `<div class="sur scr"><b class="hd"></b>${['a1', 'b1', 'a2', 'a3', 'b3'].map(tile).join('')}<i class="tl b2 gap"></i>` +
  `<i class="page"><b class="bk">${icon('M14 6l-6 6 6 6')}</b></i><i class="words"><u class="w1"></u><u class="w2"></u><u class="w3"></u></i>` +
  `<i class="pic">${icon(PEAKS)}<b class="sun"></b></i></div>${CURSOR}`;

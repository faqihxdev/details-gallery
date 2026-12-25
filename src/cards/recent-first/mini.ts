import { CURSOR } from '../mini-parts';

const ROW = '<i><u></u><b></b></i>';

export const mini =
  `<div class="sur pk"><div class="lst"><div class="rows"><b class="hd"></b>${ROW.repeat(6)}<i class="on"><u></u><b></b></i>${ROW.repeat(3)}</div><div class="rec"><b class="hd"></b><i class="on"><u></u><b></b></i></div></div></div>${CURSOR}`;

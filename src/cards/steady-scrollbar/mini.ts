import { CURSOR } from '../mini-parts';

/** A class: the length of its two lines, and how far down it sits. */
const row = (name: number, meta: number, top: number) =>
  `<i class="row" style="top:${top}em"><b class="n" style="width:${name}em"></b><b class="m" style="width:${meta}em"></b><b class="btn"></b></i>`;

export const mini =
  `<div class="sur pg"><i class="hd"><b class="n"></b><b class="btn on"></b></i><i class="t"></i><i class="s"></i>${row(5, 3.4, 6.8)}${row(6.2, 4.2, 9.8)}${row(4.2, 5, 12.8)}${row(5.6, 3, 15.8)}<i class="bar"><b class="thumb"></b></i><i class="gut"></i><i class="sh"></i><div class="sur dlg"><b class="n"></b><b class="m m1"></b><b class="m m2"></b><b class="ok"></b></div></div>${CURSOR}`;

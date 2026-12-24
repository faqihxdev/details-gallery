import { CURSOR } from '../mini-parts';

/** Twelve characters in three groups of four. */
const FOUR = Array(4).fill('h4v44h-4z').join('m26 0');
const CODE = `<svg class="typ code" viewBox="0 0 360 60" preserveAspectRatio="none"><path d="M8 8${Array(3).fill(FOUR).join('m42 0')}"/></svg>`;

export const mini =
  `<div class="sur pg"><i class="hd"></i><i class="ln l1"></i><i class="ln l2"></i><i class="ln l3"></i><i class="ln l4"></i></div><i class="sh"></i><div class="sur dlg"><i class="t"></i><i class="n"></i><i class="well"><b class="sel"></b>${CODE}</i><b class="ok"></b></div><i class="dot"></i>${CURSOR}`;

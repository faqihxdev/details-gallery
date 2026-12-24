import { CURSOR } from '../mini-parts';

const E = '<svg viewBox="0 0 16 16"><path d="M11 3.2H5v9.6h6M5 8h5"/></svg>';

export const mini =
  `<div class="sur lst"><i class="sel"></i><i class="sel on"></i><i class="row r1"></i><u class="rest"><i class="row r2"></i><i class="row r3"></i><i class="row r4"></i></u></div><div class="sur fld"><i class="foc"></i><i class="tx"><u><i class="c"></i><i class="c"></i><i class="c"></i><i class="caret"></i></u></i></div><b class="sur key">${E}<u class="lit">${E}</u></b>${CURSOR}`;

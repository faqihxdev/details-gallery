import { blocks } from '../mini-parts';

const KEY = [112, 160, 28] as const;

export const mini =
  `<div class="sur fld f1"><svg class="lens" viewBox="0 0 16 16"><path d="M11 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M10 10l3.2 3.2"/></svg><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i></div><div class="sur fld f2"><i class="lab"></i><i class="c"></i><i class="c"></i><i class="c"></i></div><div class="sur fld f3"></div><div class="sur kb">${blocks('row r1', 1300, 132, KEY)}${blocks('row r2', 1168, 132, KEY)}<b class="key nb"></b><b class="key sp"></b></div><u class="fld f3 msg"><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i><i class="c"></i></u><i class="ring n1"><b class="caret"></b></i><i class="ring n2"><b class="caret"></b></i><i class="ring n3"></i><b class="caret"></b><b class="key enter"><i class="icon"><u><svg viewBox="0 0 16 16"><path d="M11 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M10 10l3.2 3.2"/></svg><svg viewBox="0 0 16 16"><path d="M2.5 8h8M7.3 4.8 10.5 8l-3.2 3.2M13.3 4v8"/></svg><svg viewBox="0 0 16 16"><path d="M2.8 3.2 13.6 8 2.8 12.8 4.4 8ZM4.4 8h4.4"/></svg></u></i></b>`;

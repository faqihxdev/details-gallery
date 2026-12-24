import { blocks, icon } from '../mini-parts';

const NOTE = blocks('tx', 776, 90, [56, 55, 13]);

export const mini =
  `<i class="sur pg"></i><i class="shade"></i><div class="sur dlg"><i class="t"></i><i class="f"><i class="in"><i class="ty">${NOTE}<i class="caret"></i></i></i><i class="off">${NOTE}</i></i><b class="no"></b><b class="ok"></b><div class="ask"><i class="qt"></i><b class="dis"></b><b class="keep"></b></div></div><i class="edge"></i><b class="key">${icon('M4 12h13a6.5 6.5 0 1 0-2.1 4.8M34.6 7.4c-1-1.3-2.6-1.9-4.4-1.9-2.6 0-4.4 1.2-4.4 3.1 0 4.4 9.2 2 9.2 6.6 0 2-2 3.3-4.7 3.3-2.1 0-3.9-.8-5-2.3M54.6 8a6.5 6.5 0 1 0 0 8', '', '0 0 60 24')}</b>`;

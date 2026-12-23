const row = (cls = '') => `<i class="row ${cls}"><i class="face"><b class="pic"></b><b class="nm"></b><b class="ln"></b></i></i>`;

export const mini =
  `<div class="sur lst"><i class="strip">${row('a')}${row('b')}${row('a')}${row('b')}${row('sw')}${row('b')}${row('a')}${row('b')}</i></div>` +
  `<svg viewBox="0 0 178 202"><path class="ax ay" d="M72 20V182"/><path class="tr ty" pathLength="1" d="M72 150C73 126 84 104 104 84"/><path class="ax ah" d="M22 100H156"/><path class="tr th" pathLength="1" d="M126 100C104 99 78 92 62 78"/></svg>` +
  `<i class="tip"></i>`;

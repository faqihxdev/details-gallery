const row = (n: number, width: number) =>
  `<i class="row r${n}"><b class="bx"><svg viewBox="0 0 14 14"><path d="M3 7.3 5.7 10 11 4.4"/></svg></b><b class="tx" style="width:${width}em"><u></u></b></i>`;

export const mini = `<div class="sur list"><i class="hd"></i><i class="ct"><b class="dot d1"></b><b class="dot d2"></b><b class="dot d3"></b><b class="dot d4"></b><b class="dot d5"></b></i>${row(1, 6.6)}${row(2, 5)}${row(3, 7.4)}${row(4, 5.8)}${row(5, 8)}</div><div class="cur"></div>`;

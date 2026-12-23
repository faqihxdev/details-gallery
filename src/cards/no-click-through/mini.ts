const row = (n: number, width: number) =>
  `<i class="row r${n}"><b class="av"></b><b class="tx" style="width:${width}em"></b><b class="st"></b></i>`;

export const mini = `<div class="sur list"><i class="hd"></i><i class="btn"></i>${row(1, 6)}${row(2, 4.6)}${row(3, 5.2)}${row(4, 6.6)}</div><i class="gone"></i><div class="sur menu"><i class="m1"></i><i class="m2"></i><i class="m3"></i></div><i class="ring"></i><div class="cur"></div>`;

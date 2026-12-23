const rows = (cls: string, widths: number[]) =>
  `<div class="rows ${cls}">${widths.map((w) => `<i style="--w:${w}em"></i>`).join('')}</div>`;

export const mini = `<div class="sur pg"><i class="hd"></i><i class="ln l1"></i><i class="ln l2"></i><i class="ln l3"></i><i class="ln l4"></i><i class="ln l5"></i></div><div class="sur mn"><i class="glass"></i><i class="tx"></i><i class="caret"></i><i class="rule"></i><i class="hl"></i>${rows('s1', [4.4, 5.6, 4.2, 5.2, 3.8])}${rows('s2', [5.4, 4, 4.6, 5.2, 3.6])}</div><i class="ring"></i><div class="cur"></div>`;

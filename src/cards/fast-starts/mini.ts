const screen = (cls: string) =>
  `<div class="sur scr ${cls}"><i class="l1"></i><b class="btn"></b><i class="l2"></i><i class="l3"></i><i class="l4"></i><div class="pan"><i></i><i></i><i></i></div></div>`;

export const mini = `${screen('slow')}${screen('fast')}`;

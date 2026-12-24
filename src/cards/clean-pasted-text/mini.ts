const ITEM = '<b class="dt"></b><b class="ln"></b>';

/** The piece of text under its title: on its page, pasted, and in the message's own style. */
const TEXT = `<b class="ln l1"></b><b class="ln lk"></b><b class="it i1">${ITEM}</b><b class="it i2">${ITEM}</b>`;

export const mini =
  `<i class="src"><b class="pg"></b><b class="tt"></b>${TEXT}</i><div class="sur msg"><i class="ln lead"></i><i class="crt"></i><i class="pp"><b class="own">${TEXT}</b><b class="raw"><b class="pg"></b>${TEXT}</b><b class="tt fit"></b><b class="tt"></b></i></div>`;

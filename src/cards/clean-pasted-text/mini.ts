const ITEM = '<b class="dt"></b><b class="ln"></b>';

/** The same piece of text twice: on its page, and pasted. */
const TEXT = `<b class="ln tt"></b><b class="ln l1"></b><b class="ln lk"></b><b class="it i1">${ITEM}</b><b class="it i2">${ITEM}</b>`;

export const mini =
  `<i class="src"><b class="pg"></b>${TEXT}</i><div class="sur msg"><i class="ln own"></i><i class="crt"></i><i class="pp"><b class="pg"></b>${TEXT}</i></div>`;

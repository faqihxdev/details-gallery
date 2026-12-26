import { CURSOR } from '../mini-parts';

const ROWS = [4.6, 5.8, 3.9, 5.2, 4.4]
  .map((length, i) => `<i class="row"><b class="nm" style="width:${length}em"></b><b class="st"><u></u></b>${i === 2 ? '<b class="st nw"><u></u></b>' : ''}</i>`)
  .join('');

export const mini =
  `<div class="sur ls"><i class="ttl"></i>${ROWS}<i class="upd"><svg viewBox="0 0 16 16"><path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8"/></svg></i></div><div class="sur od"><i class="bk"><svg viewBox="0 0 16 16"><path d="M9.75 3.5 5.25 8l4.5 4.5"/></svg></i><i class="a"></i><i class="b"></i><i class="c"></i><i class="d"></i></div>${CURSOR}`;

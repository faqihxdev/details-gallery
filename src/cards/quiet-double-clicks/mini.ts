import { CURSOR } from '../mini-parts';

const button = (cls: string, path: string) => `<i class="b ${cls}"><svg viewBox="0 0 16 16"><path d="${path}"/></svg></i>`;

export const mini = `<div class="sur pan"><i class="tile"></i><i class="t"></i><i class="w"></i><i class="area"></i>${button('minus', 'M3.5 8h9')}<i class="sel"></i><i class="num"></i>${button('plus', 'M8 3.5v9M3.5 8h9')}<i class="sep"></i><i class="tl"></i><i class="tv"></i></div><i class="ring"></i>${CURSOR}`;

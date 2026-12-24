import { CURSOR } from '../mini-parts';

const code = '<u class="code"><b></b><b></b><b></b><b></b><b></b><b></b></u>';

const card = (cls: string, title: number, when: number) =>
  {
  const parts = `<i class="tile"></i><i class="t" style="width:${title}em"></i><i class="w" style="width:${when}em"></i>`;
  return `<div class="sur card ${cls}">${parts}${cls === 'one' ? `<u class="lit">${parts}</u><i class="sel"></i>` : ''}${code}</div>`;
};

export const mini = `${card('one', 4.4, 3.2)}${card('two', 3.4, 4)}${card('three', 4, 3)}<div class="sur page"><i class="t"></i><i class="w"></i><i class="r r1"><b></b><b></b></i><i class="r r2"><b></b><b></b></i><i class="r r3"><b></b><b></b></i></div>${CURSOR}`;

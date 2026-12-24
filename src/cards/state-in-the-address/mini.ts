import { CURSOR } from '../mini-parts';

/** The walks: whether the filter keeps each one, and how long it is. */
const ROWS = [
  ['a', true, 8.6],
  ['x1', false, 6.8],
  ['b', true, 5.8],
  ['x2', false, 9.6],
  ['c', true, 3.2],
] as const;
const walks = (kept: boolean) =>
  ROWS.filter(([, easy]) => easy === kept)
    .map(([cls, easy, length]) => `<i class="row ${cls}"><b class="lv${easy ? ' ez' : ''}"></b><b class="km" style="width:${length}em"></b></i>`)
    .join('');

const RELOAD = '<svg class="rl" viewBox="0 0 16 16"><path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.6v2.8h-2.8"/></svg>';
const sort = (cls = '') =>
  `<i class="ch sort${cls}"><svg viewBox="0 0 16 16"><path d="M4.5 2.5v11M2 11l2.5 2.5L7 11M9.5 4h2M9.5 8h3.5M9.5 12h5"/></svg></i>`;

export const mini =
  `<div class="sur win"><i class="bar"></i>${RELOAD}<i class="ch all"><b></b></i><i class="ch easy lit"><b></b></i>${sort()}<i class="url"><b class="h"></b><b class="q q1"></b><b class="q q2"></b></i><i class="one"><i class="under"></i><i class="ch all lit"><b></b></i><i class="ch easy"><b></b></i><i class="turn">${RELOAD}</i></i><i class="two">${walks(false)}<i class="under"></i>${sort(' lit')}</i><i class="list">${walks(true)}</i></div>${CURSOR}`;

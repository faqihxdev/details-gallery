import { CURSOR } from '../mini-parts';

const CHEVRON = '<i class="ch"><svg viewBox="0 0 16 16"><path d="M4 6 8 10l4-4"/></svg></i>';

/** A question: the length of its line, and how far down it sits. */
const question = (length: number, top: number, kind = '') =>
  `<i class="q ${kind}" style="top:${top}em"><b style="width:${length}em"></b>${CHEVRON}</i>`;

const lines = (lengths: readonly number[], top: number) =>
  lengths.map((length, i) => `<b class="ln" style="width:${length}em;top:${(top + i * 1.15).toFixed(2)}em"></b>`).join('');

const ABOVE = `<i class="hd"></i>${lines([8.4, 6.2], 2.3)}${question(5.8, 4.6, 'was')}${lines([11.6, 9.8, 11, 7.4, 10.8, 9, 6.4], 7.4)}`;

export const mini =
  `<div class="sur pg"><i class="up"><i class="in">${ABOVE}</i></i>${question(6.8, 6.9)}<i class="dn">${lines([11.2, 8.4], 0.7)}<i class="rest">${question(5.4, 0)}${question(7.4, 2.4)}${question(6.2, 4.8)}</i></i>${question(7.2, 9.3, 'on')}</div>${CURSOR}`;

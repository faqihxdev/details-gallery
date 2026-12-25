import { CURSOR, icon } from '../mini-parts';

const ENVELOPE = 'M3 6h18v12H3ZM3.4 6.5 12 13l8.6-6.5';

const lines = '<b class="l1"></b><b class="l2"></b>';

const part = (name: string, on: boolean, inner: string) => `<i class="pt ${name}${on ? ' on' : ''}">${inner}</i>`;

/** The four parts of the screen: as placeholders, or as what fills them. */
const parts = (on: boolean) =>
  part('m', on, `${lines}<b class="bt">${on ? '<u class="dn"></u><u class="lb"></u>' : ''}</b>`) +
  part('w', on, `<b class="ic"></b>${lines}`) +
  part('g', on, `<b class="ic">${on ? icon(ENVELOPE) : ''}</b>${lines}`) +
  part('k', on, lines + '<b class="br"></b>'.repeat(5));

export const mini =
  `<div class="sur pg"><b class="hd"></b>${parts(false)}${parts(true)}` +
  `<u class="dv"></u><u class="dv"></u><u class="dv"></u><u class="dv up"></u></div>${CURSOR}`;

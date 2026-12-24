import { icon } from '../mini-parts';

const row = (cls = '') => `<i class="row ${cls}">${cls === 'sw' ? `<u>${icon('M2.5 3h11v3h-11ZM3.5 6v7h9V6M6.5 8.75h3', '', '0 0 16 16')}</u>` : ''}<i class="face"><b class="pic"></b><b class="nm"></b><b class="ln"></b></i></i>`;

export const mini =
  `<div class="sur lst"><i class="strip">${row('a')}${row('b')}${row('a')}${row('b')}${row('sw')}${row('b')}${row('a')}${row('b')}</i></div>` +
  `<svg class="ax" viewBox="0 0 178 202"><path d="M72 20V182M222 100H356"/></svg>` +
  `<i class="win"><svg class="tr" viewBox="0 0 178 202"><path d="M72 150C73 126 84 104 104 84M326 100C304 99 278 92 262 78"/></svg></i>` +
  `<i class="tip"></i>`;

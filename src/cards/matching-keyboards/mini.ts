import { blocks } from '../mini-parts';

/** The digits of the amount, as the keypad draws them. */
const ONE = 'M23.8 12.1l2.3-1.6v9';
const TWO = 'M67.2 12.8a2.8 2.5 0 1 1 4.9 1.7l-5 5h6';
const FIVE = 'M72.4 32.5h-4.5l-.5 4.1a2.9 2.8 0 1 1-.3 3.4';
const ZERO = 'M67.3 81a2.7 4.5 0 1 1 5.4 0 2.7 4.5 0 0 1-5.4 0';

const KEY = [112, 185, 28] as const;

export const mini =
  `<i class="lab"></i><div class="sur kb"><i class="abc">${blocks('row r1', 1300, 132, KEY)}${blocks('row r2', 1168, 132, KEY)}${blocks('row r3', 904, 132, KEY)}<b class="key sh"></b><b class="key bk"></b><b class="key nb"></b><b class="key sp"></b><b class="key nx"></b><i class="tap"></i></i><i class="pad"><svg class="keys" viewBox="0 0 140 96"><rect x="5" y="5.5" width="41" height="19" rx="3.2"/><rect x="49.5" y="5.5" width="41" height="19" rx="3.2"/><rect x="94" y="5.5" width="41" height="19" rx="3.2"/><rect x="5" y="27.5" width="41" height="19" rx="3.2"/><rect x="49.5" y="27.5" width="41" height="19" rx="3.2"/><rect x="94" y="27.5" width="41" height="19" rx="3.2"/><rect x="5" y="49.5" width="41" height="19" rx="3.2"/><rect x="49.5" y="49.5" width="41" height="19" rx="3.2"/><rect x="94" y="49.5" width="41" height="19" rx="3.2"/><rect x="5" y="71.5" width="41" height="19" rx="3.2"/><rect x="49.5" y="71.5" width="41" height="19" rx="3.2"/><rect x="94" y="71.5" width="41" height="19" rx="3.2"/></svg><svg class="nums" viewBox="0 0 140 96"><path d="${ONE}${TWO}M111.9 10.5h5.2l-2.9 3.5a2.8 2.8 0 1 1-2.6 3.9M26.7 41.5v-9l-4.3 6.4h6.2${FIVE}M116 32.5l-3.9 4.8M117.3 38.7a2.8 2.8 0 1 1-5.6 0 2.8 2.8 0 0 1 5.6 0M22.7 54.5h5.6l-3.7 9M72.1 56.6a2.1 2.1 0 1 1-4.2 0 2.1 2.1 0 0 1 4.2 0M72.6 61a2.6 2.5 0 1 1-5.2 0 2.6 2.5 0 0 1 5.2 0M113 63.5l3.9-4.8M111.7 57.3a2.8 2.8 0 1 1 5.6 0 2.8 2.8 0 0 1-5.6 0M25.5 84.6h.01${ZERO}M113 77h6.5v8h-6.5l-4-4ZM115.3 79.6l2.6 2.8M117.9 79.6l-2.6 2.8"/></svg><i class="hit"><i class="on"><svg class="nums" viewBox="0 0 140 96"><path d="${ONE}${TWO}${FIVE}${ZERO}"/></svg></i></i></i></div><div class="sur fld"><i class="ring"></i><i class="num"><i class="typed"><b class="c"></b><b class="c done"></b><i class="caret"></i></i></i><b class="badge"><svg viewBox="0 0 16 16"><path d="M4.4 8.3l2.4 2.4 4.8-5"/></svg></b></div>`;

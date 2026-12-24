import { CURSOR, icon } from '../mini-parts';

/** Where each pair's price sits along the spaced track, from 0 to 1, as in its shop.ts. */
const AT = [0.046, 0.074, 0.108, 0.151, 0.182, 0.222, 0.262, 0.292, 0.397, 0.551, 0.769, 0.994];
const PAIRS = AT.map(
  (at, i) =>
    `<i class="dot" style="left:${(at * 12.4 + 1.2 - 0.21).toFixed(2)}em"></i>` +
    `<i class="tile" style="left:${(1.1 + (i % 4) * 3.15).toFixed(2)}em;top:${(6.3 + Math.floor(i / 4) * 2.4).toFixed(2)}em"><b></b><b></b></i>`,
);
/** The pairs past $100 fade with their dots, highest price first, as the thumb passes. */
const SHOP = PAIRS.map((pair, i) => (i >= 8 ? `<i class="o${12 - i}">${pair}</i>` : pair)).join('');

export const mini =
  `<div class="sur pnl"><i class="lab"></i><i class="fld"><b class="c c1"></b><b class="c c2"></b><b class="c c3"></b><b class="c c4"></b></i><i class="trk"><b class="fill"></b></i>${SHOP}<i class="run"><i class="drag"><b></b><i class="thumb"></i></i></i><i class="ok">${icon('M5 12.5l4.5 4.5L19 7.5')}</i></div>${CURSOR}`;

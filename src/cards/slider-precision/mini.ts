/** Where each pair's price sits along the spaced track, from 0 to 1, as in its shop.ts. */
const AT = [0.046, 0.074, 0.108, 0.151, 0.182, 0.222, 0.262, 0.292, 0.397, 0.551, 0.769, 0.994];
/** The pairs past $100 fade, highest price first, as the thumb passes their dots. */
const out = (i: number): string => (i >= 8 ? ` o${12 - i}` : '');
const DOTS = AT.map((at, i) => `<i class="dot${out(i)}" style="left:${(at * 12.4 + 1.2 - 0.21).toFixed(2)}em"></i>`).join('');
const TILES = AT.map(
  (_, i) => `<i class="tile${out(i)}" style="left:${(1.1 + (i % 4) * 3.15).toFixed(2)}em;top:${(6.3 + Math.floor(i / 4) * 2.4).toFixed(2)}em"><b></b><b></b></i>`,
).join('');

export const mini =
  `<div class="sur pnl"><i class="lab"></i><i class="ok"></i><i class="fld"><b class="c c1"></b><b class="c c2"></b><b class="c c3"></b><b class="c c4"></b></i><i class="trk"><b class="fill"></b></i>${DOTS}<i class="thumb"></i>${TILES}</div><div class="cur"></div>`;

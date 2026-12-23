/** The words of the heading: which line each starts on, where, and how wide it is, in em. */
const WORDS = [
  ['a', 0, 2.4],
  ['b', 3, 1.8],
  ['c', 5.4, 2.6],
  ['d', 8.6, 4.2],
  ['e', 0, 3.2],
] as const;

const heading = WORDS.map(([cls, left, width]) => `<b class="w ${cls}" style="left:${left}em;width:${width}em"></b>`).join('');
const body = [12.8, 11.6, 12.4, 7.2].map((width) => `<b style="width:${width}em"></b>`).join('');

export const mini = `<div class="sur pg"><svg class="pic" viewBox="0 0 128 42"><circle cx="98" cy="13" r="5.5"/><path d="M8 38 38 14 60 32 76 20 100 38Z"/></svg><i class="hd">${heading}<u class="ln l1"></u><u class="ln l2"></u></i><i class="tx">${body}</i></div>`;

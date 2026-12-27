import { CURSOR } from '../mini-parts';

/** Typed characters, 0.86em apart. A space leaves its place empty. */
const typed = (words: string) =>
  [...words].map((char, i) => (char === ' ' ? '' : `<u style="left:${(i * 0.86).toFixed(2)}em"></u>`)).join('');

const CLIP =
  '<svg class="clip" viewBox="0 0 136 68"><path class="sun" d="M112 18a9 9 0 1 1-18 0a9 9 0 0 1 18 0Z"/><path class="sea" d="M0 38H136V68H0Z"/><path class="deep" d="M0 55Q8.5 49 17 55T34 55T51 55T68 55T85 55T102 55T119 55T136 55V68H0Z"/><circle class="disc" cx="68" cy="34" r="14"/><path class="play" d="M64 27.5V40.5L75 34Z"/></svg>';

const TICK = '<svg viewBox="0 0 16 16"><path d="M4 8.4 6.8 11.2 12 5.4"/></svg>';

export const mini = `<div class="sur post">${CLIP}<b class="ok">${TICK}</b><i class="bar"><b class="fill"></b></i><u class="words"><i class="ln l1">${typed('first swim of')}</i><i class="ln l2">${typed('the year')}</i></u><i class="type"><u><b></b><b></b><i class="caret"></i></u></i><b class="send"><u class="lb"></u><i class="sent">${TICK}</i></b></div>${CURSOR}`;

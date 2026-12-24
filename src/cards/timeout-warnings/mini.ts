import { CURSOR } from '../mini-parts';

/** A line of a letter: a long word and a short one in turn, in hundredths of an em. */
const words = (cls: string, width: number) =>
  `<svg class="ico l ${cls}" viewBox="0 0 ${width} 50"><path d="M25 25${Array.from({ length: Math.round(width / 162.5) }, (_, i) => (i % 2 ? 'h35' : 'h120')).join('m85 0')}"/></svg>`;

/** The time left, 0:00. */
const DIGIT = 'h46a16 16 0 0 1 16 16v98a16 16 0 0 1-16 16h-46a16 16 0 0 1-16-16v-98a16 16 0 0 1 16-16z';
const DOT = 'a13 13 0 1 0 26 0 13 13 0 1 0-26 0z';

export const mini =
  `<div class="sur frm"><i class="t"></i>${words('l1', 1145)}${words('l2', 940)}${words('l3', 615)}<b class="snd"></b><i class="scr"></i></div><i class="trk"><b class="fill"></b></i><div class="sur dlg"><i class="h"></i><svg class="cd" viewBox="0 0 410 130"><path d="M16 0${DIGIT}M171 0${DIGIT}M271 0${DIGIT}M104 43${DOT}M104 93${DOT}"/></svg><b class="ok"></b><b class="no"></b></div>${CURSOR}`;

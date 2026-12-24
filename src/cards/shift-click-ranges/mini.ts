import { CURSOR } from '../mini-parts';

const FIRST = 2;
const LAST = 12;

const SCENES = {
  sea: '<circle cx="15" cy="8" r="3" class="lt"/><path class="md" d="M0 14Q5.5 11 11 14T22 14V22H0Z"/><path class="dk" d="M0 18Q5.5 15.5 11 18T22 18V22H0Z"/>',
  hills: '<circle cx="6" cy="6" r="2.4" class="lt"/><path class="md" d="M3 22 14 7 25 22Z"/><path class="dk" d="M-3 22 6 12 16 22Z"/>',
} as const;

/** The two drawings take turns, except across the screenshots. */
const scene = (index: number) => (index % 2 ? SCENES.hills : SCENES.sea);
const LINES = '<path class="ln" d="M5.5 9h11M5.5 13h11M5.5 17h6.5"/>';

const tiles = Array.from({ length: 16 }, (_, index) => {
  const screen = index >= FIRST && index <= LAST;
  const cls = index === FIRST ? ' one' : screen ? ' run' : '';
  const place = `left:${(0.75 + (index % 4) * 3.6).toFixed(2)}em;top:${(2.4 + Math.floor(index / 4) * 3.6).toFixed(1)}em`;
  return `<i class="tl${cls}" style="${place}"><b class="on"></b><b class="pc${screen ? ' sc' : ''}"><svg viewBox="0 0 22 22">${screen ? LINES : scene(index)}</svg></b>${screen ? '<b class="ck"><svg viewBox="0 0 16 16"><path d="M4 8.4 6.8 11.2 12 5.4"/></svg></b>' : ''}</i>`;
}).join('');

export const mini = `<div class="sur album"><i class="hd"></i>${tiles}</div><i class="hand">${CURSOR}<i class="key"><svg viewBox="0 0 16 16"><path d="M8 2.6 13.4 8H10.8V13H5.2V8H2.6Z"/></svg></i></i>`;

import { CURSOR, icon } from '../mini-parts';

/** Five lines over five rounds, each by its place after every round. The first is the one pointed at. */
const LINES = [
  ['me', [4, 5, 3, 2, 1]],
  ['a', [1, 2, 1, 3, 2]],
  ['b', [2, 1, 4, 5, 4]],
  ['c', [3, 4, 5, 4, 5]],
  ['d', [5, 3, 2, 1, 3]],
] as const;

const BOX = '0 0 88 136';
const x = (round: number) => 4 + round * 20;
const y = (place: number) => 6 + (place - 1) * 31;

const line = (places: readonly number[]) =>
  places
    .map((place, round) => (round ? `C${x(round) - 10} ${y(places[round - 1])} ${x(round) - 10} ${y(place)} ${x(round)} ${y(place)}` : `M${x(0)} ${y(place)}`))
    .join('');

const drawn = (cls: string, places: readonly number[]) => icon(line(places), `l ${cls}`, BOX);
const name = (cls: string, places: readonly number[]) => `<b class="nm ${cls}" style="top:${(y(places[4]) / 10 + 2.15).toFixed(2)}em"></b>`;

const [me, ...rest] = LINES;

export const mini = `<div class="sur ch"><i class="hd"></i><u class="rest">${rest.map(([cls, places]) => drawn(cls, places)).join('')}</u><u class="nms">${rest.map(([cls, places]) => name(cls, places)).join('')}</u>${drawn(...me)}<i class="chip"></i>${name(...me)}</div>${CURSOR}`;
